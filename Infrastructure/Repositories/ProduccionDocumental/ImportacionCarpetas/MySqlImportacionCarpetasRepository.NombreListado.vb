Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Data
Imports System.Globalization
Imports System.Linq
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Friend Shared Function CrearObjetivoArchivoInventario(plan As PlanImportacionCarpetas, loteId As String, raiz As RaizImportacionCarpetas, archivoId As String, original As ArchivoManifiestoImportacion, valor As ValoresElementoImportacion) As ObjetivoNombreListadoDocumental
        Dim archivo As New ArchivoImportacionCarpetas With {.ArchivoId = archivoId, .RaizId = raiz.RaizId, .ClienteArchivoId = original.IdCliente, .NombreOriginal = original.Nombre, .RutaRelativa = original.RutaRelativa, .BytesPrevistos = original.Bytes, .UltimaModificacionLocal = original.UltimaModificacionLocal}
        Return NombreListadoDocumentalImportacion.CrearObjetivoSellado(plan, loteId, raiz, archivo, original, valor)
    End Function

    Friend Function LeerIntencionNombreListado(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion) As IntencionNombreListadoDocumental
        Dim texto = ProcesarNombreListado(comando, resultado, "LEER_INTENCION", Nothing)
        Return If(texto Is Nothing, Nothing, PerfilImportacionJson.Leer(Of IntencionNombreListadoDocumental)(texto))
    End Function
    Friend Function RegistrarIntencionNombreListado(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion, sello As String) As IntencionNombreListadoDocumental
        Return PerfilImportacionJson.Leer(Of IntencionNombreListadoDocumental)(ProcesarNombreListado(comando, resultado, NombreListadoDocumentalImportacion.AccionIntencion, sello))
    End Function
    Friend Function RegistrarResultadoNombreListado(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion, intencion As IntencionNombreListadoDocumental) As Boolean
        NombreListadoDocumentalImportacion.ValidarIntencion(intencion, comando, resultado)
        Return ProcesarNombreListado(comando, resultado, NombreListadoDocumentalImportacion.AccionResultado, intencion.SelloOrigen) = PerfilImportacionJson.Escribir(intencion)
    End Function
    Friend Function ObservarRetornoNombreListadoV1(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion) As Boolean
        Return ProcesarNombreListado(comando, resultado, NombreListadoDocumentalImportacion.AccionRetornoV1, Nothing) IsNot Nothing
    End Function

    Private Function ProcesarNombreListado(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion, accion As String, sello As String) As String
        If comando Is Nothing OrElse comando.NombreListadoDocumental Is Nothing Then Throw SolicitudInvalida()
        AutorizarOperacion(comando.Contexto)
        'Operar entrega el acuse únicamente después del commit RA.
        Return Operar(Function(conexion, tx)
                          Dim vista As New VistaNombreListadoPersistencia With {.Operacion = CargarPersistenciaDocumentoV2(conexion, tx, comando), .Retornos = LeerEventoNombreListado(conexion, tx, comando, NombreListadoDocumentalImportacion.AccionRetornoV1), .Intenciones = LeerEventoNombreListado(conexion, tx, comando, NombreListadoDocumentalImportacion.AccionIntencion), .Resultados = LeerEventoNombreListado(conexion, tx, comando, NombreListadoDocumentalImportacion.AccionResultado)}
                          Dim ejecutar As Func(Of String, Object(), Integer) = Function(sql, parametros)
                                  Using cmd = ComandoOperacion(conexion, tx, sql, parametros)
                                      Return cmd.ExecuteNonQuery()
                                  End Using
                              End Function
                          Dim instante = Ahora()
                          If accion = NombreListadoDocumentalImportacion.AccionRetornoV1 Then
                              Return PersistirRetornoNombreListadoV1(comando, vista, resultado, instante, ejecutar,
                                  Sub(observado) RegistrarEventoControl(conexion, tx, comando.Contexto, comando.Intento.LoteId, "ARCHIVO", comando.Archivo.ArchivoId, comando.Intento.IntentoId, "RESULTADO_ALMACENAMIENTO", "RESULTADO_INCIERTO", instante, observado))
                          End If
                          Return PersistirNombreListado(comando, vista, resultado, accion, sello, instante, ejecutar)
                      End Function)
    End Function

    Friend Shared Function PersistirRetornoNombreListadoV1(comando As ComandoAlmacenamientoCarpetas, vista As VistaNombreListadoPersistencia, resultado As ResultadoEfectoImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), evento As Action(Of ResultadoEfectoImportacion)) As String
        If vista Is Nothing OrElse vista.Retornos Is Nothing OrElse evento Is Nothing Then Throw SolicitudInvalida()
        Dim nuevo = vista.Retornos.Rows.Count = 0
        Dim texto = PersistirNombreListado(comando, vista, resultado, NombreListadoDocumentalImportacion.AccionRetornoV1, Nothing, instante, ejecutar)
        If nuevo Then
            'Retorno y estado recuperable se confirman en la misma transacción.
            Dim observado = PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(PerfilImportacionJson.Escribir(resultado))
            observado.Estado = "INCIERTO" : observado.Codigo = "RESULTADO_INCIERTO"
            Dim o = vista.Operacion
            PersistirResultadoDocumento(comando, o.Lote, o.Raiz, o.Archivo, o.Intento, observado, instante, ejecutar, Sub() evento(observado))
        End If
        Return texto
    End Function

    Friend Shared Function PersistirCierreNombreListadoV1(comando As ComandoAlmacenamientoCarpetas, lote As LoteImportacionCarpetas, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas, intento As IntentoImportacionCarpetas, resultado As ResultadoEfectoImportacion, instante As DateTime, ejecutar As Func(Of String, Object(), Integer), evento As Action) As ResultadoEfectoImportacion
        Dim normal = NormalizarResultadoDocumento(comando, resultado)
        If comando.NombreListadoDocumental Is Nothing OrElse lote Is Nothing OrElse raiz Is Nothing OrElse archivo Is Nothing OrElse intento Is Nothing OrElse ejecutar Is Nothing OrElse evento Is Nothing Then Throw SolicitudInvalida()
        NombreListadoDocumentalImportacion.ValidarObjetivo(archivo.ObjetivoNombreListado, lote, raiz, archivo)
        If Not CorreccionNombreImportacion.MismoNombre(archivo.NombreAlmacenamiento, comando.Archivo.NombreAlmacenamiento) OrElse PerfilImportacionJson.Escribir(ProyeccionValoresAlmacenamientoImportacion.Valores(archivo)) <> PerfilImportacionJson.Escribir(comando.ValoresAlmacenamiento) OrElse archivo.ContenidoHash <> comando.Archivo.ContenidoHash OrElse archivo.StagingRef <> comando.Archivo.StagingRef Then Throw ConflictoOperacion()
        If Not NombreListadoDocumentalImportacion.MismoObjetivo(archivo.ObjetivoNombreListado, comando.Archivo.ObjetivoNombreListado) OrElse PerfilImportacionJson.Escribir(lote.Contexto) <> PerfilImportacionJson.Escribir(comando.Contexto) OrElse PerfilImportacionJson.Escribir(lote.Snapshot) <> PerfilImportacionJson.Escribir(comando.Snapshot) OrElse PerfilImportacionJson.Escribir(raiz.IdentidadExpediente) <> PerfilImportacionJson.Escribir(comando.Raiz.IdentidadExpediente) Then Throw ConflictoOperacion()
        If intento.IntentoId <> comando.Intento.IntentoId OrElse intento.LoteId <> lote.LoteId OrElse intento.RaizId <> raiz.RaizId OrElse intento.ArchivoId <> archivo.ArchivoId OrElse intento.Fase <> "ALMACENAR" OrElse intento.TokenReclamacion <> comando.Intento.TokenReclamacion OrElse intento.SolicitudHash <> comando.Intento.SolicitudHash Then Throw ConflictoOperacion()
        If intento.Resultado Is Nothing OrElse NombreListadoDocumentalImportacion.HuellaRetorno(comando, intento.Resultado) <> NombreListadoDocumentalImportacion.HuellaRetorno(comando, normal) OrElse PerfilImportacionJson.Escribir(archivo.Resultado) <> PerfilImportacionJson.Escribir(intento.Resultado) Then Throw ConflictoOperacion()
        If intento.Estado = "CONFIRMADO" Then
            If intento.FinUtc Is Nothing OrElse archivo.EstadoEfecto <> "COMPLETADO" OrElse archivo.IntentoActivoId IsNot Nothing OrElse normal.Estado <> "CONFIRMADO" OrElse PerfilImportacionJson.Escribir(normal) <> PerfilImportacionJson.Escribir(intento.Resultado) Then Throw ConflictoOperacion()
            Return intento.Resultado
        End If
        If intento.Estado <> "INCIERTO" OrElse intento.FinUtc IsNot Nothing OrElse archivo.EstadoEfecto <> "INCIERTO" OrElse archivo.IntentoActivoId <> intento.IntentoId OrElse Not {"PENDIENTE_VERIFICACION", "EN_CURSO", "DETENIDO"}.Contains(lote.Estado) OrElse archivo.Revision >= UInteger.MaxValue - 1UI OrElse lote.Revision >= UInteger.MaxValue - 1UI Then Throw ConflictoOperacion()
        If normal.Estado = "INCIERTO" Then Return intento.Resultado
        If archivo.Revision <> comando.Archivo.Revision + 1UI Then Throw ConflictoOperacion()
        Dim estadoLote = If(lote.DetencionSolicitada OrElse lote.Estado = "DETENIDO", "DETENIDO", "LISTO")
        UnaFila(ejecutar("UPDATE ra_integracion_intento SET estado='CONFIRMADO',evidencia_doc=@evidencia,fin_utc=@ahora,ultimo_contacto_utc=@ahora WHERE intento_id=@intento AND lote_id=@lote AND raiz_id=@raiz AND archivo_id=@archivo AND fase='ALMACENAR' AND estado='INCIERTO' AND evidencia_doc=@anterior AND fin_utc IS NULL AND token_reclamacion=@token AND solicitud_hash=@hash", New Object() {"@evidencia", PerfilImportacionJson.Escribir(normal), "@anterior", PerfilImportacionJson.Escribir(intento.Resultado), "@ahora", instante, "@intento", IdOperacion(intento.IntentoId), "@lote", IdOperacion(lote.LoteId), "@raiz", IdOperacion(raiz.RaizId), "@archivo", IdOperacion(archivo.ArchivoId), "@token", intento.TokenReclamacion, "@hash", BytesHuella(intento.SolicitudHash)}))
        UnaFila(ejecutar("UPDATE ra_integracion_archivo SET estado_efecto='COMPLETADO',resultado_doc=@resultado,intento_activo_id=NULL,revision=revision+1,actualizado_utc=@ahora WHERE archivo_id=@archivo AND raiz_id=@raiz AND revision=@revision AND estado_efecto='INCIERTO' AND intento_activo_id=@intento AND resultado_doc=@anterior", New Object() {"@resultado", PerfilImportacionJson.Escribir(normal), "@anterior", PerfilImportacionJson.Escribir(archivo.Resultado), "@ahora", instante, "@archivo", IdOperacion(archivo.ArchivoId), "@raiz", IdOperacion(raiz.RaizId), "@revision", archivo.Revision, "@intento", IdOperacion(intento.IntentoId)}))
        UnaFila(ejecutar("UPDATE ra_integracion_lote SET estado=@estado,revision=revision+1,actualizado_utc=@ahora WHERE lote_id=@lote AND revision=@revision AND estado=@anterior AND detencion_solicitada=@detencion", New Object() {"@estado", estadoLote, "@anterior", lote.Estado, "@detencion", lote.DetencionSolicitada, "@ahora", instante, "@lote", IdOperacion(lote.LoteId), "@revision", lote.Revision}))
        evento()
        Return normal
    End Function

    Private Shared Function LeerEventoNombreListado(conexion As MySqlConnection, tx As MySqlTransaction, comando As ComandoAlmacenamientoCarpetas, accion As String) As DataTable
        Return LeerTablaConsulta(conexion, tx, "SELECT detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND intento_id=@intento AND accion=@accion AND actor_ref=@actor ORDER BY evento_id LIMIT 2 FOR UPDATE", New Object() {"@lote", IdOperacion(comando.Intento.LoteId), "@archivo", IdOperacion(comando.Archivo.ArchivoId), "@intento", IdOperacion(comando.Intento.IntentoId), "@accion", accion, "@actor", IdOperacion(comando.Contexto.UsuarioRef)})
    End Function

    Friend Shared Function PersistirNombreListado(comando As ComandoAlmacenamientoCarpetas, vista As VistaNombreListadoPersistencia, resultado As ResultadoEfectoImportacion, accion As String, sello As String, instante As DateTime, ejecutar As Func(Of String, Object(), Integer)) As String
        If comando Is Nothing OrElse vista Is Nothing OrElse vista.Operacion Is Nothing OrElse ejecutar Is Nothing Then Throw SolicitudInvalida()
        Dim o = vista.Operacion, i = o.Intento
        If i Is Nothing OrElse o.Lote Is Nothing OrElse o.Raiz Is Nothing OrElse o.Archivo Is Nothing OrElse i.Fase <> "ALMACENAR" OrElse Not {"EN_CURSO", "INCIERTO", "CONFIRMADO"}.Contains(i.Estado) Then Throw ConflictoOperacion()
        If i.IntentoId <> comando.Intento.IntentoId OrElse i.LoteId <> comando.Intento.LoteId OrElse i.RaizId <> comando.Intento.RaizId OrElse i.ArchivoId <> comando.Archivo.ArchivoId OrElse i.TokenReclamacion <> comando.Intento.TokenReclamacion OrElse i.SolicitudHash <> comando.Intento.SolicitudHash Then Throw ConflictoOperacion()
        If PerfilImportacionJson.Escribir(o.Lote.Contexto) <> PerfilImportacionJson.Escribir(comando.Contexto) OrElse PerfilImportacionJson.Escribir(o.Lote.Snapshot) <> PerfilImportacionJson.Escribir(comando.Snapshot) OrElse PerfilImportacionJson.Escribir(o.Raiz.IdentidadExpediente) <> PerfilImportacionJson.Escribir(comando.Raiz.IdentidadExpediente) OrElse Not NombreListadoDocumentalImportacion.MismoObjetivo(o.Archivo.ObjetivoNombreListado, comando.Archivo.ObjetivoNombreListado) Then Throw ConflictoOperacion()
        NombreListadoDocumentalImportacion.ValidarObjetivo(o.Archivo.ObjetivoNombreListado, o.Lote, o.Raiz, o.Archivo)
        Dim retornoHash = NombreListadoDocumentalImportacion.HuellaRetorno(comando, resultado)
        For Each tabla In New DataTable() {vista.Retornos, vista.Intenciones, vista.Resultados}
            If tabla Is Nothing OrElse tabla.Rows.Count > 1 OrElse Not tabla.Columns.Contains("detalle_doc") Then Throw ConflictoOperacion()
        Next
        Dim tablaPaso As DataTable, contenido As String
        If accion = NombreListadoDocumentalImportacion.AccionRetornoV1 Then
            tablaPaso = vista.Retornos
            Dim retorno As New RetornoNombreListadoDocumental With {.IntentoId = i.IntentoId, .SolicitudHash = i.SolicitudHash, .TokenHash = NombreListadoDocumentalImportacion.Hash(i.TokenReclamacion), .ObjetivoHash = comando.Archivo.ObjetivoNombreListado.Huella, .RetornoHash = retornoHash, .ResultadoOriginal = PerfilImportacionJson.Leer(Of ResultadoEfectoImportacion)(PerfilImportacionJson.Escribir(resultado))}
            contenido = PerfilImportacionJson.Escribir(retorno)
            If tablaPaso.Rows.Count = 0 AndAlso (i.Estado <> "EN_CURSO" OrElse o.Evidencia <> PerfilImportacionJson.Escribir(EvidenciaInicialDocumento(comando))) Then Throw ConflictoOperacion()
        Else
            ExigirRetornoNombreListado(comando, vista, resultado)
            If accion = "LEER_INTENCION" Then
                If vista.Intenciones.Rows.Count = 0 Then Return Nothing
                Dim p = LeerPersistido(Of IntencionNombreListadoDocumental)(Texto(vista.Intenciones.Rows(0)("detalle_doc")))
                NombreListadoDocumentalImportacion.ValidarIntencion(p, comando, resultado)
                Return PerfilImportacionJson.Escribir(p)
            End If
            Dim intencion = NombreListadoDocumentalImportacion.CrearIntencion(comando, resultado, sello)
            contenido = PerfilImportacionJson.Escribir(intencion)
            If accion = NombreListadoDocumentalImportacion.AccionIntencion Then
                tablaPaso = vista.Intenciones
            ElseIf accion = NombreListadoDocumentalImportacion.AccionResultado Then
                If vista.Intenciones.Rows.Count <> 1 OrElse Texto(vista.Intenciones.Rows(0)("detalle_doc")) <> contenido Then Throw ConflictoOperacion()
                tablaPaso = vista.Resultados
            Else
                Throw SolicitudInvalida()
            End If
        End If
        If tablaPaso.Rows.Count = 1 Then
            If Texto(tablaPaso.Rows(0)("detalle_doc")) <> contenido Then Throw ConflictoOperacion()
            Return contenido
        End If
        If i.Estado = "CONFIRMADO" OrElse i.FinUtc IsNot Nothing Then Throw ConflictoOperacion()
        UnaFila(ejecutar("INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,@intento,'ARCHIVO',@archivo,@accion,@codigo,@actor,@ahora,@detalle)", New Object() {"@lote", IdOperacion(i.LoteId), "@intento", IdOperacion(i.IntentoId), "@archivo", IdOperacion(i.ArchivoId), "@accion", accion, "@codigo", "NOMBRE_LISTADO_REGISTRADO", "@actor", IdOperacion(comando.Contexto.UsuarioRef), "@ahora", instante, "@detalle", contenido}))
        Return contenido
    End Function

    Private Shared Sub ExigirRetornoNombreListado(comando As ComandoAlmacenamientoCarpetas, vista As VistaNombreListadoPersistencia, resultado As ResultadoEfectoImportacion)
        Dim o = vista.Operacion
        Dim retornosV2 = If(o.Diario Is Nothing OrElse Not o.Diario.Columns.Contains("accion"), New List(Of DataRow)(), o.Diario.Rows.Cast(Of DataRow)().Where(Function(r) Texto(r, "accion") = RetornoV2).ToList())
        If retornosV2.Count = 1 Then
            Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(Texto(retornosV2(0), "detalle_doc"))
            Dim cantidades = ValidarDiarioDocumentoV2(o, documento, o.Intento.Resultado)
            If cantidades(0) <> 1 OrElse cantidades(1) <> 1 OrElse cantidades(2) <> 1 OrElse cantidades(3) <> 1 OrElse documento.Fase <> "RETORNO_OBSERVADO" OrElse documento.Inicio.IntentoId <> o.Intento.IntentoId OrElse documento.Inicio.SolicitudHash <> o.Intento.SolicitudHash OrElse documento.Retorno.DocumentoId <> resultado.DocumentoId OrElse documento.Retorno.InventarioId <> resultado.InventarioId Then Throw ConflictoOperacion()
            Return
        End If
        If retornosV2.Count <> 0 OrElse vista.Retornos.Rows.Count <> 1 Then Throw ConflictoOperacion()
        Dim retorno = LeerPersistido(Of RetornoNombreListadoDocumental)(Texto(vista.Retornos.Rows(0)("detalle_doc")))
        If retorno.Version <> 1 OrElse retorno.IntentoId <> comando.Intento.IntentoId OrElse retorno.SolicitudHash <> comando.Intento.SolicitudHash OrElse retorno.TokenHash <> NombreListadoDocumentalImportacion.Hash(comando.Intento.TokenReclamacion) OrElse retorno.ObjetivoHash <> comando.Archivo.ObjetivoNombreListado.Huella OrElse retorno.RetornoHash <> NombreListadoDocumentalImportacion.HuellaRetorno(comando, resultado) OrElse retorno.RetornoHash <> NombreListadoDocumentalImportacion.HuellaRetorno(comando, retorno.ResultadoOriginal) Then Throw ConflictoOperacion()
    End Sub

    Private Shared Sub ExigirResultadoNombreListado(conexion As MySqlConnection, tx As MySqlTransaction, comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion)
        If comando.NombreListadoDocumental Is Nothing Then Return
        Dim restaurados = LeerTablaConsulta(conexion, tx, "SELECT codigo,detalle_doc FROM ra_integracion_evento WHERE lote_id=@lote AND recurso_tipo='ARCHIVO' AND recurso_id=@archivo AND intento_id=@intento AND accion=@accion AND actor_ref=@actor ORDER BY evento_id LIMIT 2 FOR UPDATE", New Object() {"@lote", IdOperacion(comando.Intento.LoteId), "@archivo", IdOperacion(comando.Archivo.ArchivoId), "@intento", IdOperacion(comando.Intento.IntentoId), "@accion", RestauracionDocumentoImportacion.Accion, "@actor", comando.Contexto.UsuarioRef})
        If restaurados.Rows.Count > 0 Then
            ValidarNombreListadoRestaurado(comando, resultado, restaurados) : Return
        End If
        Dim intenciones = LeerEventoNombreListado(conexion, tx, comando, NombreListadoDocumentalImportacion.AccionIntencion), resultados = LeerEventoNombreListado(conexion, tx, comando, NombreListadoDocumentalImportacion.AccionResultado)
        ValidarResultadoNombreListado(comando, resultado, intenciones, resultados)
    End Sub
    Friend Shared Sub ValidarNombreListadoRestaurado(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion, filas As DataTable)
        If filas Is Nothing OrElse filas.Rows.Count <> 1 OrElse Not filas.Columns.Contains("codigo") OrElse Not filas.Columns.Contains("detalle_doc") OrElse Texto(filas.Rows(0), "codigo") <> RestauracionDocumentoImportacion.Codigo Then Throw ConflictoOperacion()
        Dim lote As New LoteImportacionCarpetas With {.LoteId = comando.Intento.LoteId, .Contexto = comando.Contexto}
        Dim a = RestauracionDocumentoImportacion.LeerAuditoria(Texto(filas.Rows(0), "detalle_doc"), lote)
        Dim archivo = comando.Archivo
        If resultado Is Nothing OrElse resultado.Estado <> "CONFIRMADO" OrElse a.ArchivoId <> archivo.ArchivoId OrElse a.RaizId <> archivo.RaizId OrElse a.IntentoId <> comando.Intento.IntentoId OrElse a.DocumentoId <> resultado.DocumentoId OrElse a.InventarioId <> resultado.InventarioId OrElse a.SnapshotHash <> comando.Snapshot.Huella OrElse a.ResultadoHash <> CorreccionNombreImportacion.Huella(resultado) OrElse archivo.ObjetivoNombreListado Is Nothing OrElse a.ObjetivoListadoHash <> archivo.ObjetivoNombreListado.Huella Then Throw ConflictoOperacion()
    End Sub
    Friend Shared Sub ValidarResultadoNombreListado(comando As ComandoAlmacenamientoCarpetas, resultado As ResultadoEfectoImportacion, intenciones As DataTable, resultados As DataTable)
        If intenciones Is Nothing OrElse resultados Is Nothing OrElse intenciones.Rows.Count <> 1 OrElse resultados.Rows.Count <> 1 OrElse Not intenciones.Columns.Contains("detalle_doc") OrElse Not resultados.Columns.Contains("detalle_doc") OrElse Texto(intenciones.Rows(0)("detalle_doc")) <> Texto(resultados.Rows(0)("detalle_doc")) Then Throw ConflictoOperacion()
        NombreListadoDocumentalImportacion.ValidarIntencion(LeerPersistido(Of IntencionNombreListadoDocumental)(Texto(resultados.Rows(0)("detalle_doc"))), comando, resultado)
    End Sub
    Private Shared Sub InsertarObjetivoNombreListado(conexion As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, prueba As ObjetivoNombreListadoDocumental, instante As DateTime)
        Using cmd = ComandoOperacion(conexion, tx, "INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,NULL,'ARCHIVO',@archivo,@accion,'OBJETIVO_SELLADO',@actor,@ahora,@doc)", "@lote", IdOperacion(prueba.LoteId), "@archivo", IdOperacion(prueba.ArchivoId), "@accion", NombreListadoDocumentalImportacion.AccionObjetivo, "@actor", IdOperacion(contexto.UsuarioRef), "@ahora", instante, "@doc", PerfilImportacionJson.Escribir(prueba))
            UnaFila(cmd.ExecuteNonQuery())
        End Using
    End Sub

    Private Shared Sub CompletarObjetivoNombreListado(conexion As MySqlConnection, tx As MySqlTransaction, lote As LoteImportacionCarpetas, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas)
        If lote.Snapshot.Configuracion.NombreListadoDocumental Is Nothing OrElse archivo.EstadoRecepcion = "RECHAZADO" OrElse archivo.EstadoEfecto = "RECHAZADO" Then Return
        Dim filas = LeerTablaConsulta(conexion, tx, "SELECT e.detalle_doc,p.plan_hash FROM ra_integracion_evento e INNER JOIN ra_integracion_lote l ON l.lote_id=e.lote_id INNER JOIN ra_integracion_plan p ON p.plan_id=l.plan_id WHERE e.lote_id=@lote AND e.recurso_tipo='ARCHIVO' AND e.recurso_id=@archivo AND e.accion=@accion AND e.actor_ref=@usuario AND e.intento_id IS NULL AND l.solicitante_ref=@usuario AND l.ambito_ref=@ambito AND l.nivel_ref=@nivel ORDER BY e.evento_id LIMIT 2", New Object() {"@lote", IdOperacion(lote.LoteId), "@archivo", IdOperacion(archivo.ArchivoId), "@accion", NombreListadoDocumentalImportacion.AccionObjetivo, "@usuario", IdOperacion(lote.Contexto.UsuarioRef), "@ambito", IdOperacion(lote.Contexto.AmbitoRef), "@nivel", IdOperacion(lote.Contexto.NivelRef)})
        archivo.ObjetivoNombreListado = LeerObjetivoNombreListado(lote, raiz, archivo, filas)
    End Sub

    Friend Shared Function LeerObjetivoNombreListado(lote As LoteImportacionCarpetas, raiz As RaizImportacionCarpetas, archivo As ArchivoImportacionCarpetas, filas As DataTable) As ObjetivoNombreListadoDocumental
        If filas Is Nothing OrElse filas.Rows.Count <> 1 OrElse Not filas.Columns.Contains("detalle_doc") OrElse Not filas.Columns.Contains("plan_hash") OrElse Not TypeOf filas.Rows(0)("plan_hash") Is Byte() Then Throw ConflictoOperacion()
        Dim prueba = LeerPersistido(Of ObjetivoNombreListadoDocumental)(Texto(filas.Rows(0)("detalle_doc")))
        NombreListadoDocumentalImportacion.ValidarObjetivo(prueba, lote, raiz, archivo)
        If prueba.PlanHash <> Hexadecimal(DirectCast(filas.Rows(0)("plan_hash"), Byte())) Then Throw ConflictoOperacion()
        Return prueba
    End Function
End Class

Friend Class VistaNombreListadoPersistencia
    Public Property Operacion As VistaPersistenciaDocumentoV2Importacion
    Public Property Retornos As DataTable
    Public Property Intenciones As DataTable
    Public Property Resultados As DataTable
End Class
