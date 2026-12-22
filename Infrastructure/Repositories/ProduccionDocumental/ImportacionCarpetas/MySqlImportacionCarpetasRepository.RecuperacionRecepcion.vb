Option Strict On
Option Compare Binary
Imports System
Imports System.Data
Imports System.Globalization
Imports MySql.Data.MySqlClient

Public Partial Class MySqlImportacionCarpetasRepository
    Implements IRecuperacionRecepcionRepository

    Public Function ObtenerVistaRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As ConsultarRecuperacionRecepcionSolicitud) As VistaRecuperacionRecepcionImportacion Implements IRecuperacionRecepcionRepository.ObtenerVistaRecuperacionRecepcion
        RecuperacionRecepcionImportacion.ValidarConsulta(solicitud) : AutorizarOperacion(contexto)
        Return Operar(Function(cn, tx)
                          Dim lote = BuscarLote(cn, tx, contexto, "lote_id", IdOperacion(solicitud.loteId))
                          If lote Is Nothing Then Throw AccesoDenegado()
                          Dim archivo = CargarArchivoRecepcion(cn, tx, contexto, lote.LoteId, solicitud.archivoId, False)
                          Return CargarVistaRecuperacionRecepcion(cn, tx, contexto, lote, archivo, solicitud.intentoId)
                      End Function)
    End Function

    Public Function ObtenerResultadoRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As RecuperarRecepcionSolicitud) As RecuperacionRecepcionResultado Implements IRecuperacionRecepcionRepository.ObtenerResultadoRecuperacionRecepcion
        RecuperacionRecepcionImportacion.ValidarRecuperacion(solicitud) : AutorizarOperacion(contexto)
        Return Operar(Function(cn, tx)
                          Dim lote = BuscarLote(cn, tx, contexto, "lote_id", IdOperacion(solicitud.loteId))
                          If lote Is Nothing Then Throw AccesoDenegado()
                          Dim archivo = CargarArchivoRecepcion(cn, tx, contexto, lote.LoteId, solicitud.archivoId, False)
                          Dim anterior = LeerHistorialRecuperacionRecepcion(lote, archivo, solicitud.claveOperacion, RecuperacionRecepcionImportacion.Huella(solicitud), Function(sql, parametros) LeerTablaConsulta(cn, tx, sql, parametros))
                          Return If(anterior Is Nothing, Nothing, CopiarResultadoRecuperacionRecepcion(anterior.Resultado))
                      End Function)
    End Function

    Private Shared Function CargarVistaRecuperacionRecepcion(cn As MySqlConnection, tx As MySqlTransaction, contexto As ContextoImportacionCarpetas, lote As LoteImportacionCarpetas, archivo As ArchivoImportacionCarpetas, intentoId As String) As VistaRecuperacionRecepcionImportacion
        If lote.ControlArchivos IsNot Nothing Then VerificarArchivoFocal(cn, tx, lote, CargarRaizControl(cn, tx, lote.LoteId, archivo.RaizId), archivo)
        Dim ultimoId As String = Nothing
        Using cmd = ComandoOperacion(cn, tx, "SELECT intento_id FROM ra_integracion_intento WHERE lote_id=@lote AND archivo_id=@archivo AND fase='RECEPCION' ORDER BY intento_id DESC LIMIT 1", "@lote", IdOperacion(lote.LoteId), "@archivo", IdOperacion(archivo.ArchivoId))
            Dim valor = EjecutarEscalarControl(cmd)
            If valor IsNot Nothing AndAlso valor IsNot DBNull.Value Then ultimoId = Convert.ToString(valor, CultureInfo.InvariantCulture)
        End Using
        Dim referencia = If(intentoId, If(String.IsNullOrEmpty(archivo.IntentoActivoId), ultimoId, archivo.IntentoActivoId))
        Dim intento As IntentoImportacionCarpetas = Nothing
        If referencia IsNot Nothing Then intento = CargarIntentoRecepcion(cn, tx, contexto, lote.LoteId, archivo.ArchivoId, referencia, Nothing)
        If intentoId IsNot Nothing AndAlso intento Is Nothing Then Throw ConflictoOperacion()
        Dim actividad As Boolean
        Using cmd = ComandoOperacion(cn, tx, "SELECT intento_id FROM ra_integracion_intento WHERE lote_id=@lote AND archivo_id=@archivo AND fase='ALMACENAR' LIMIT 1", "@lote", IdOperacion(lote.LoteId), "@archivo", IdOperacion(archivo.ArchivoId))
            actividad = EjecutarEscalarControl(cmd) IsNot Nothing
        End Using
        Return New VistaRecuperacionRecepcionImportacion With {.Lote = lote, .Archivo = archivo, .Intento = intento, .EsUltimoIntento = intento IsNot Nothing AndAlso intento.IntentoId = ultimoId, .ActividadDocumentalComprobada = True, .TieneActividadDocumental = actividad}
    End Function

    Public Function GuardarRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As RecuperarRecepcionSolicitud, exclusion As IExclusionRecepcionImportacion, prueba As PruebaTemporalRecepcionImportacion) As RecuperacionRecepcionResultado Implements IRecuperacionRecepcionRepository.GuardarRecuperacionRecepcion
        RecuperacionRecepcionImportacion.ValidarRecuperacion(solicitud) : AutorizarOperacion(contexto)
        If exclusion Is Nothing OrElse prueba Is Nothing Then Throw ConflictoOperacion()
        'El PDF ya fue comprobado sin retener filas. La misma guardia continúa
        'vigente durante esta transacción, incluida su confirmación/rollback.
        Return Operar(Function(cn, tx)
                          Dim lote = BloquearLoteRecepcion(cn, tx, contexto, solicitud.loteId)
                          Dim archivo = CargarArchivoRecepcion(cn, tx, contexto, lote.LoteId, solicitud.archivoId, True)
                          Dim hash = RecuperacionRecepcionImportacion.Huella(solicitud)
                          Dim anterior = LeerHistorialRecuperacionRecepcion(lote, archivo, solicitud.claveOperacion, hash, Function(sql, parametros) LeerTablaConsulta(cn, tx, sql, parametros))
                          If anterior IsNot Nothing Then Return CopiarResultadoRecuperacionRecepcion(anterior.Resultado)
                          Dim vista = CargarVistaRecuperacionRecepcion(cn, tx, contexto, lote, archivo, solicitud.intentoId)
                          If vista.Intento Is Nothing Then Throw ConflictoOperacion()
                          exclusion.ValidarPrueba(contexto, vista.Intento, prueba)
                          RecuperacionRecepcionImportacion.ExigirDecision(vista, solicitud, prueba)
                          Dim revisionLote = lote.Revision, revisionArchivo = archivo.Revision, instante = Ahora()
                          Dim confirmado As ArchivoImportacionCarpetas
                          If solicitud.accion = RecuperacionRecepcionImportacion.AccionVerificar Then
                              confirmado = ConfirmarRecepcionNucleo(cn, tx, contexto, lote.LoteId, archivo.ArchivoId, vista.Intento.IntentoId, vista.Intento.TokenReclamacion, prueba.Recepcion)
                          Else
                              CoordinadorImportacionCarpetas.ValidarTransicion("RECEPCION", archivo.EstadoRecepcion, "RECHAZADO")
                              CoordinadorImportacionCarpetas.ValidarTransicion("INTENTO", vista.Intento.Estado, "RECHAZADO")
                              Dim cerrado As New ResultadoEfectoImportacion With {.Estado = "RECHAZADO", .Codigo = "RECEPCION_CERRADA_SIN_EFECTOS", .Mensaje = "Intento cerrado sin efectos documentales; el nuevo envío requiere una selección y acción separadas."}
                              Using cmd = ComandoOperacion(cn, tx, "UPDATE ra_integracion_intento SET estado='RECHAZADO',evidencia_doc=@evidencia,fin_utc=@ahora,ultimo_contacto_utc=@ahora WHERE intento_id=@intento AND token_reclamacion=@token AND estado IN ('EN_CURSO','INCIERTO') AND fin_utc IS NULL", "@evidencia", PerfilImportacionJson.Escribir(cerrado), "@ahora", instante, "@intento", IdOperacion(vista.Intento.IntentoId), "@token", vista.Intento.TokenReclamacion)
                                  UnaFila(cmd.ExecuteNonQuery())
                              End Using
                              Using cmd = ComandoOperacion(cn, tx, "UPDATE ra_integracion_archivo SET estado_recepcion='RECHAZADO',intento_activo_id=NULL,revision=revision+1,actualizado_utc=@ahora WHERE archivo_id=@archivo AND revision=@revision AND intento_activo_id=@intento AND estado_recepcion IN ('RECIBIENDO','INCIERTO') AND estado_efecto='NO_INICIADO' AND bytes_recibidos IS NULL AND contenido_hash IS NULL AND staging_ref IS NULL", "@ahora", instante, "@archivo", IdOperacion(archivo.ArchivoId), "@revision", archivo.Revision, "@intento", IdOperacion(vista.Intento.IntentoId))
                                  UnaFila(cmd.ExecuteNonQuery())
                              End Using
                              ActualizarRevisionRecepcion(cn, tx, lote.LoteId, instante)
                              confirmado = CargarArchivoRecepcion(cn, tx, contexto, lote.LoteId, archivo.ArchivoId, False)
                          End If
                          exclusion.ValidarPrueba(contexto, vista.Intento, prueba)
                          Dim actual = BuscarLote(cn, tx, contexto, "lote_id", IdOperacion(lote.LoteId))
                          Dim resultado As New RecuperacionRecepcionResultado With {.loteId = lote.LoteId, .archivoId = archivo.ArchivoId, .intentoId = vista.Intento.IntentoId, .claveOperacion = solicitud.claveOperacion, .accion = solicitud.accion,
                              .estado = If(solicitud.accion = RecuperacionRecepcionImportacion.AccionVerificar, "VERIFICADA", "CERRADA_SIN_EFECTOS"), .codigo = If(solicitud.accion = RecuperacionRecepcionImportacion.AccionVerificar, "ARCHIVO_RECIBIDO", "RECEPCION_CERRADA_SIN_EFECTOS"),
                              .estadoRecepcion = confirmado.EstadoRecepcion, .estadoEfecto = confirmado.EstadoEfecto, .revisionLote = actual.Revision, .revisionArchivo = confirmado.Revision}
                          Dim registro As New RegistroRecuperacionRecepcionImportacion With {.LoteId = lote.LoteId, .ArchivoId = archivo.ArchivoId, .IntentoId = vista.Intento.IntentoId, .ClaveOperacion = solicitud.claveOperacion, .SolicitudHash = hash, .ContextoHash = RecuperacionRecepcionImportacion.Huella(lote.Contexto), .SnapshotHash = lote.Snapshot.Huella, .Accion = solicitud.accion,
                              .RevisionLoteAnterior = revisionLote, .RevisionLoteNueva = actual.Revision, .RevisionArchivoAnterior = revisionArchivo, .RevisionArchivoNueva = confirmado.Revision, .Resultado = resultado}
                          ValidarRegistroRecuperacionRecepcion(registro, actual, confirmado, solicitud.claveOperacion, hash)
                          Using cmd = ComandoOperacion(cn, tx, "INSERT INTO ra_integracion_evento (lote_id,intento_id,recurso_tipo,recurso_id,accion,codigo,actor_ref,ocurrido_utc,detalle_doc) VALUES (@lote,@intento,'ARCHIVO',@archivo,@accion,@codigo,@actor,@ahora,@detalle)",
                              "@lote", IdOperacion(lote.LoteId), "@intento", IdOperacion(vista.Intento.IntentoId), "@archivo", IdOperacion(archivo.ArchivoId), "@accion", RecuperacionRecepcionImportacion.Evento, "@codigo", resultado.codigo, "@actor", contexto.UsuarioRef, "@ahora", instante, "@detalle", PerfilImportacionJson.Escribir(registro))
                              UnaFila(cmd.ExecuteNonQuery())
                          End Using
                          If _observadorConfirmacion IsNot Nothing Then _observadorConfirmacion("RECUPERACION_RECEPCION_AUDITADA", cn, tx)
                          Return CopiarResultadoRecuperacionRecepcion(resultado)
                      End Function)
    End Function

    Private Shared Function CopiarResultadoRecuperacionRecepcion(resultado As RecuperacionRecepcionResultado) As RecuperacionRecepcionResultado
        Return PerfilImportacionJson.Leer(Of RecuperacionRecepcionResultado)(PerfilImportacionJson.Escribir(resultado))
    End Function
End Class
