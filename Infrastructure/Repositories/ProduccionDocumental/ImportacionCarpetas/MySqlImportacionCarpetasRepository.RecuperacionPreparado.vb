Option Strict On
Option Compare Binary
Imports System
Imports System.Data
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Friend Function CrearRecuperacionPreparado(staging As Func(Of LoteImportacionCarpetas, ArchivoImportacionCarpetas, IAlmacenStagingImportacion), autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion)) As RecuperacionPreparadoImportacion
        Return New RecuperacionPreparadoImportacion(
            Function(vista, documento)
                Dim proveedor = TryCast(staging(vista.Operacion.Lote, vista.Operacion.Archivo), IAlmacenStagingRecuperacionPreparadoImportacion)
                If proveedor Is Nothing Then Throw NoDisponible()
                Return proveedor.AbrirGuardiaPreparado(vista.Operacion.Lote.Contexto, documento)
            End Function,
            Function(vista, resultado, guardia)
                Dim copia = CoordinadorImportacionCarpetas.CopiarVistaRecuperacionV2(vista), contexto = copia.Operacion.Lote.Contexto
                AutorizarOperacion(contexto)
                Dim salida As ResultadoEfectoImportacion = Nothing
                guardia.ConservarDurante(Sub()
                                            salida = Operar(Function(conexion, tx)
                                                                Dim actual = CargarRecuperacionDocumentoV2(conexion, tx, contexto, copia.Operacion.Lote.LoteId, copia.Operacion.Intento.IntentoId)
                                                                autorizar(actual.Operacion.Lote.Contexto, actual.Operacion.Lote.Snapshot.Configuracion)
                                                                If Not LeerClasificacionExpedienteConocido(contexto, actual.Operacion.Raiz.IdentidadExpediente, actual.Operacion.Lote.Snapshot.Configuracion, Function(sql, p) LeerTablaConsulta(conexion, tx, sql, p)) Then Throw AccesoDenegado()
                                                                Return PersistirRecuperacionPreparado(copia, actual, resultado, guardia, Ahora(),
                                                                    Function(sql, p)
                                                                        Using cmd = ComandoOperacion(conexion, tx, sql, p)
                                                                            Return cmd.ExecuteNonQuery()
                                                                        End Using
                                                                    End Function,
                                                                    Sub() ConsolidarEnTransaccion(conexion, tx, contexto, actual.Operacion.Lote.LoteId, Ahora()))
                                                            End Function)
                                        End Sub)
                Return salida
            End Function)
    End Function

    Friend Shared Function ClasificarPreparado(vista As VistaRecuperacionDocumentoV2Importacion) As DocumentoAlmacenamientoV2Importacion
        Dim o = vista.Operacion, i = o.Intento
        CoordinadorImportacionCarpetas.ValidarVistaRecuperacionV2(vista, o.Lote.Contexto, o.Lote.LoteId, i.IntentoId)
        If Not vista.CreacionVerificada Then Throw ConflictoOperacion()
        If Not ContinuidadSeguraImportacion.EstadoDocumentalActivo(o.Lote) OrElse (o.Lote.Estado <> "EN_CURSO" AndAlso Not o.Archivo.ProcedenciaVerificada) Then Throw ConflictoOperacion()
        If i.Estado <> "EN_CURSO" OrElse i.Fase <> "ALMACENAR" OrElse i.EjecutorRef <> "WEB_DOCUMENTO" OrElse i.FinUtc IsNot Nothing OrElse i.EsNuevaReserva OrElse o.Archivo.IntentoActivoId <> i.IntentoId OrElse o.Archivo.EstadoEfecto <> "EN_CURSO" OrElse o.Archivo.Resultado IsNot Nothing OrElse o.Archivo.EstadoRecepcion <> "RECIBIDO" OrElse o.Raiz.IntentoActivoId IsNot Nothing Then Throw ConflictoOperacion()
        Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(o.Evidencia)
        If documento.Fase <> "PREPARADO" OrElse o.Evidencia <> DocumentosAlmacenamientoV2Importacion.Escribir(documento) Then Throw ConflictoOperacion()
        VincularRecuperacionV2(vista, documento)
        ComandoAlmacenamientoCarpetas.PrepararCierrePreparado(o.Lote.Contexto, o.Raiz, o.Archivo, o.Lote.Snapshot, i, documento)
        If Not ValidarDiarioDocumentoV2(o, documento, Nothing).SequenceEqual(New Integer() {1, 1, 0, 0, 0}) Then Throw ConflictoOperacion()
        Return documento
    End Function

    Friend Shared Function LeerHistorialPreparado(vista As VistaRecuperacionDocumentoV2Importacion) As ResultadoEfectoImportacion
        Dim o = vista.Operacion, i = o.Intento
        Dim filas = o.Diario.Rows.Cast(Of DataRow)().Where(Function(f) Texto(f, "accion") = AuditoriaPreparadoImportacion.Accion).ToArray()
        If filas.Length = 0 Then Return Nothing
        If filas.Length <> 1 OrElse i.Estado <> "RECHAZADO" OrElse i.FinUtc Is Nothing OrElse i.Resultado Is Nothing OrElse i.EjecutorRef <> "WEB_DOCUMENTO" OrElse o.Evidencia <> PerfilImportacionJson.Escribir(i.Resultado) OrElse o.Diario.Rows(o.Diario.Rows.Count - 1) IsNot filas(0) Then Throw ConflictoOperacion()
        Dim fila = filas(0), auditoria = AuditoriaPreparadoImportacion.Leer(Texto(fila, "detalle_doc"))
        If Texto(fila, "codigo") <> "EJECUCION_CERRADA_SIN_INVOCACION" OrElse Texto(fila, "lote_id") <> o.Lote.LoteId OrElse Texto(fila, "intento_id") <> i.IntentoId OrElse Texto(fila, "actor_ref") <> o.Lote.Contexto.UsuarioRef OrElse Texto(fila, "recurso_tipo") <> "ARCHIVO" OrElse Texto(fila, "recurso_id") <> o.Archivo.ArchivoId OrElse PerfilImportacionJson.Escribir(auditoria.Resultado) <> o.Evidencia Then Throw ConflictoOperacion()
        Dim inicios = o.Diario.Rows.Cast(Of DataRow)().Where(Function(f) Texto(f, "accion") = InicioV2).ToArray()
        If inicios.Length <> 1 Then Throw ConflictoOperacion()
        Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(Texto(inicios(0), "detalle_doc")), inicio = documento.Inicio
        If documento.Fase <> "PREPARADO" OrElse auditoria.CheckpointHash <> HuellaContenidoRecuperacionV2(documento) OrElse auditoria.PruebaHistoricaHash <> HuellaContenidoRecuperacionV2(inicio.Original) OrElse auditoria.ContextoHash <> inicio.ContextoHash OrElse auditoria.SnapshotHash <> inicio.SnapshotHash OrElse auditoria.RevisionLoteAnterior <= inicio.RevisionLote OrElse auditoria.RevisionArchivoAnterior <> inicio.RevisionArchivo Then Throw ConflictoOperacion()
        Dim temporal As New VistaPersistenciaDocumentoV2Importacion With {.Lote = o.Lote, .Raiz = o.Raiz, .Archivo = o.Archivo, .Intento = i, .Evidencia = o.Evidencia, .Diario = o.Diario.Copy()}
        For Each borrar In temporal.Diario.Rows.Cast(Of DataRow)().Where(Function(f) Texto(f, "accion") = AuditoriaPreparadoImportacion.Accion).ToArray()
            temporal.Diario.Rows.Remove(borrar)
        Next
        If Not ValidarDiarioDocumentoV2(temporal, documento, Nothing).SequenceEqual(New Integer() {1, 1, 0, 0, 0}) Then Throw ConflictoOperacion()
        Dim c = o.Lote.Contexto, r = auditoria.Resultado
        If inicio.IntentoId <> i.IntentoId OrElse inicio.LoteId <> o.Lote.LoteId OrElse inicio.RaizId <> o.Raiz.RaizId OrElse inicio.ArchivoId <> o.Archivo.ArchivoId OrElse inicio.SolicitudHash <> i.SolicitudHash OrElse inicio.UsuarioRef <> c.UsuarioRef OrElse inicio.AmbitoRef <> c.AmbitoRef OrElse inicio.NivelRef <> c.NivelRef OrElse inicio.SnapshotHash <> o.Lote.Snapshot.Huella OrElse inicio.ContextoHash <> HuellaContenidoRecuperacionV2(New With {c.UsuarioRef, c.AmbitoRef, c.NivelRef, c.RutaCanonica, c.SelloDestino}) Then Throw ConflictoOperacion()
        If PerfilImportacionJson.Escribir(r.Expediente) <> PerfilImportacionJson.Escribir(o.Raiz.IdentidadExpediente) OrElse r.Expediente.ExpedienteId <> inicio.ExpedienteId OrElse r.Expediente.RelacionNivelId <> inicio.RelacionNivelId OrElse r.OrigenGabinete <> inicio.OrigenGabinete OrElse r.GabineteId <> inicio.GabineteId OrElse HuellaContenidoRecuperacionV2(r.ValoresEfectivos) <> inicio.ValoresHash Then Throw ConflictoOperacion()
        Return PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(o.Evidencia)
    End Function

    Friend Shared Function PersistirRecuperacionPreparado(esperada As VistaRecuperacionDocumentoV2Importacion, actual As VistaRecuperacionDocumentoV2Importacion, resultado As ResultadoEfectoImportacion, guardia As IGuardiaPreparadoImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), consolidar As Action) As ResultadoEfectoImportacion
        If guardia Is Nothing OrElse ejecutar Is Nothing OrElse consolidar Is Nothing Then Throw SolicitudInvalida()
        Dim historico = LeerHistorialPreparado(actual)
        If historico IsNot Nothing Then
            If PerfilImportacionJson.Escribir(historico) <> PerfilImportacionJson.Escribir(resultado) Then Throw ConflictoOperacion()
            Return historico
        End If
        If CoordinadorImportacionCarpetas.HuellaVistaRecuperacionV2(esperada) <> CoordinadorImportacionCarpetas.HuellaVistaRecuperacionV2(actual) Then Throw ConflictoOperacion()
        Dim documento = ClasificarPreparado(actual), o = actual.Operacion, i = o.Intento, a = o.Archivo, l = o.Lote
        guardia.Validar()
        If PerfilImportacionJson.Escribir(guardia.Original) <> PerfilImportacionJson.Escribir(documento.Inicio.Original) Then Throw ConflictoOperacion()
        Dim prueba = guardia.ObservacionActual
        If prueba.IdentidadFisicaHash <> guardia.Original.IdentidadFisicaHash OrElse prueba.ContenidoHash <> guardia.Original.ContenidoHash OrElse prueba.Bytes <> guardia.Original.Bytes Then Throw ConflictoOperacion()
        Dim normal = CoordinadorImportacionCarpetas.ResultadoRecuperacionV2(actual, documento)
        If PerfilImportacionJson.Escribir(resultado) <> PerfilImportacionJson.Escribir(normal) Then Throw ConflictoOperacion()
        Dim audit As New AuditoriaRecuperacionPreparadoImportacion With {.Version = 1, .Resultado = normal, .CheckpointHash = HuellaContenidoRecuperacionV2(documento), .PruebaHistoricaHash = HuellaContenidoRecuperacionV2(guardia.Original), .PruebaActualHash = HuellaContenidoRecuperacionV2(prueba), .ContextoHash = documento.Inicio.ContextoHash, .SnapshotHash = documento.Inicio.SnapshotHash, .RevisionLoteAnterior = l.Revision, .RevisionArchivoAnterior = a.Revision}
        Dim evidencia = PerfilImportacionJson.Escribir(normal), evento = PerfilImportacionJson.Escribir(audit)
        AuditoriaPreparadoImportacion.Leer(evento)
        UnaFila(ejecutar("UPDATE ra_integracion_intento SET estado=@estado,evidencia_doc=@evidencia,fin_utc=@ahora,ultimo_contacto_utc=@ahora WHERE intento_id=@intento AND lote_id=@lote AND raiz_id=@raiz AND archivo_id=@archivo AND fase='ALMACENAR' AND estado='EN_CURSO' AND fin_utc IS NULL AND token_reclamacion=@token AND solicitud_hash=@hash AND evidencia_doc=@anterior", New Object() {"@estado", "RECHAZADO", "@evidencia", evidencia, "@ahora", instante, "@intento", IdOperacion(i.IntentoId), "@lote", IdOperacion(l.LoteId), "@raiz", IdOperacion(o.Raiz.RaizId), "@archivo", IdOperacion(a.ArchivoId), "@token", i.TokenReclamacion, "@hash", BytesHuella(i.SolicitudHash), "@anterior", o.Evidencia}))
        UnaFila(ejecutar("UPDATE ra_integracion_archivo SET estado_efecto=@estado,resultado_doc=@resultado,intento_activo_id=NULL,revision=revision+1,actualizado_utc=@ahora WHERE archivo_id=@archivo AND raiz_id=@raiz AND revision=@revision AND estado_efecto='EN_CURSO' AND intento_activo_id=@intento AND resultado_doc IS NULL", New Object() {"@estado", "NO_INICIADO", "@resultado", DBNull.Value, "@ahora", instante, "@archivo", IdOperacion(a.ArchivoId), "@raiz", IdOperacion(o.Raiz.RaizId), "@revision", a.Revision, "@intento", IdOperacion(i.IntentoId)}))
        UnaFila(ejecutar("UPDATE ra_integracion_lote SET revision=revision+1,actualizado_utc=@ahora WHERE lote_id=@lote AND revision=@revision AND estado=@estado AND detencion_solicitada=@detencion", New Object() {"@ahora", instante, "@lote", IdOperacion(l.LoteId), "@revision", l.Revision, "@estado", l.Estado, "@detencion", l.DetencionSolicitada}))
        UnaFila(ejecutar("INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,@intento,'ARCHIVO',@archivo,'RECUPERAR_PREPARADO_V1',@codigo,@actor,@ahora,@detalle)", New Object() {"@lote", IdOperacion(l.LoteId), "@intento", IdOperacion(i.IntentoId), "@archivo", IdOperacion(a.ArchivoId), "@codigo", "EJECUCION_CERRADA_SIN_INVOCACION", "@actor", l.Contexto.UsuarioRef, "@ahora", instante, "@detalle", evento}))
        guardia.Validar()
        consolidar()
        Return normal
    End Function
End Class
