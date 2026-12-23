Option Strict On
Option Compare Binary
Imports System

Public Partial Class ServicioRecepcionImportacion
    Public Function ConsultarRecuperacionRecepcion(solicitud As ConsultarRecuperacionRecepcionSolicitud) As ConsultaRecuperacionRecepcionResultado
        RecuperacionRecepcionImportacion.ValidarConsulta(solicitud)
        Dim recurso = ResolverRecursoRecuperacion(solicitud.loteId, solicitud.archivoId)
        Dim repositorio = TryCast(_recepciones, IRecuperacionRecepcionRepository)
        If repositorio Is Nothing Then Throw NoDisponible()
        Dim vista = repositorio.ObtenerVistaRecuperacionRecepcion(recurso.Contexto, solicitud)
        ExigirVistaRecuperacion(vista, recurso)
        Dim respuesta As New ConsultaRecuperacionRecepcionResultado With {.loteId = solicitud.loteId, .archivoId = solicitud.archivoId, .intentoId = If(vista.Intento Is Nothing, Nothing, vista.Intento.IntentoId),
            .revisionLote = vista.Lote.Revision, .revisionArchivo = vista.Archivo.Revision, .estadoRecepcion = vista.Archivo.EstadoRecepcion, .estadoEfecto = vista.Archivo.EstadoEfecto}
        If vista.Intento Is Nothing Then
            respuesta.motivoCodigo = "SIN_INTENTO_RECEPCION" : respuesta.mensaje = "No hay un intento de recepción que recuperar para este archivo."
            Return respuesta
        End If
        If _staging Is Nothing Then Throw NoDisponible()
        Dim almacen = TryCast(_staging(vista.Lote, vista.Archivo), IAlmacenRecepcionProtegidaImportacion)
        If almacen Is Nothing Then Throw NoDisponible()
        Dim prueba = almacen.ConsultarTemporalRecepcion(recurso.Contexto, vista.Intento)
        If prueba Is Nothing Then Throw NoDisponible()
        respuesta.clasificacion = prueba.Clase.ToString()
        If RecuperacionRecepcionImportacion.PuedeVerificar(vista, prueba) Then respuesta.acciones.Add(RecuperacionRecepcionImportacion.AccionVerificar)
        If RecuperacionRecepcionImportacion.PuedeCerrar(vista, prueba) Then respuesta.acciones.Add(RecuperacionRecepcionImportacion.AccionCerrar)
        If RecuperacionRecepcionImportacion.PuedeReenviar(vista, prueba) Then respuesta.acciones.Add("REENVIAR")
        If respuesta.acciones.Contains(RecuperacionRecepcionImportacion.AccionVerificar) Then
            respuesta.motivoCodigo = "COMPLETO_VERIFICABLE" : respuesta.mensaje = "El PDF está completo y puede confirmarse sin volver a enviarlo."
        ElseIf respuesta.acciones.Contains(RecuperacionRecepcionImportacion.AccionCerrar) Then
            respuesta.motivoCodigo = "CIERRE_SIN_EFECTOS_DISPONIBLE" : respuesta.mensaje = "Puedes cerrar este intento sin efectos documentales. Se conserva el parcial y el nuevo envío será una acción separada."
        ElseIf respuesta.acciones.Contains("REENVIAR") Then
            respuesta.motivoCodigo = "REENVIO_DISPONIBLE" : respuesta.mensaje = "El intento terminó sin incorporación documental. Selecciona el original y confirma un nuevo envío por separado."
        ElseIf prueba.Clase = ClaseTemporalRecepcionImportacion.OCUPADO Then
            respuesta.motivoCodigo = "RECEPCION_OCUPADA" : respuesta.mensaje = "La recepción está ocupada. Actualiza el estado antes de continuar."
        ElseIf vista.Archivo.EstadoRecepcion = "RECIBIDO" Then
            respuesta.motivoCodigo = "RECEPCION_YA_CONFIRMADA" : respuesta.mensaje = "El PDF ya figura recibido. Consulta su estado documental sin enviarlo otra vez."
        ElseIf Not ProtocoloRecepcionProtegidaImportacion.EsCompatible(vista.Intento) Then
            respuesta.motivoCodigo = "PROTOCOLO_NO_ACREDITADO" : respuesta.mensaje = "Este intento histórico requiere revisión asistida. Revisa el diagnóstico del archivo y entrega a soporte el lote, el archivo y el intento. Actualizar esta revisión o reanudar el lote no resuelve la incertidumbre del intento."
        ElseIf vista.Lote.DetencionSolicitada OrElse vista.Lote.Estado = "DETENIDO" Then
            respuesta.motivoCodigo = "LOTE_DETENIDO" : respuesta.mensaje = "El lote permanece detenido. Reenviar requiere una reanudación explícita."
        Else
            respuesta.motivoCodigo = "RECUPERACION_SIN_PRUEBA_SUFICIENTE" : respuesta.mensaje = "No hay evidencia suficiente para esta recuperación. Revisa el diagnóstico y actualiza el estado."
        End If
        Return respuesta
    End Function

    Public Function RecuperarRecepcion(solicitud As RecuperarRecepcionSolicitud) As RecuperacionRecepcionResultado
        RecuperacionRecepcionImportacion.ValidarRecuperacion(solicitud)
        Dim recurso = ResolverRecursoRecuperacion(solicitud.loteId, solicitud.archivoId)
        Dim repositorio = TryCast(_recepciones, IRecuperacionRecepcionRepository)
        If repositorio Is Nothing Then Throw NoDisponible()
        Dim anterior = repositorio.ObtenerResultadoRecuperacionRecepcion(recurso.Contexto, solicitud)
        If anterior IsNot Nothing Then
            ExigirResultadoRecuperacion(anterior, solicitud)
            Return anterior
        End If
        Dim vista = repositorio.ObtenerVistaRecuperacionRecepcion(recurso.Contexto, New ConsultarRecuperacionRecepcionSolicitud With {.loteId = solicitud.loteId, .archivoId = solicitud.archivoId, .intentoId = solicitud.intentoId})
        ExigirVistaRecuperacion(vista, recurso)
        If vista.Intento Is Nothing OrElse vista.Intento.IntentoId <> solicitud.intentoId OrElse _staging Is Nothing Then Throw Conflicto()
        Dim almacen = TryCast(_staging(vista.Lote, vista.Archivo), IAlmacenRecepcionProtegidaImportacion)
        If almacen Is Nothing Then Throw NoDisponible()
        Dim persistenciaIniciada As Boolean = False
        Try
            Using exclusion = almacen.AbrirExclusionRecepcion(recurso.Contexto, vista.Intento)
                Dim prueba = exclusion.Examinar()
                _autorizar(recurso.Contexto, vista.Lote.Snapshot.Configuracion)
                persistenciaIniciada = True
                'El repositorio consulta primero la clave bajo serialización por lote,
                'antes de exigir las revisiones o la decisión observadas inicialmente.
                Dim resultado = repositorio.GuardarRecuperacionRecepcion(recurso.Contexto, solicitud, exclusion, prueba)
                ExigirResultadoRecuperacion(resultado, solicitud)
                Return resultado
            End Using
        Catch ex As PerfilImportacionException
            DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="CHECKPOINT_RECONCILIACION")
            If persistenciaIniciada AndAlso (ex.Codigo = "CAPACIDAD_NO_DISPONIBLE" OrElse ex.Codigo = "ERROR_INTERNO" OrElse ex.Codigo = "RESULTADO_INCIERTO") Then Throw RecuperacionSinRespuesta(ex)
            Throw
        Catch ex As Exception
            DiagnosticoOperacionImportacion.Registrar(ex, "RECEPCION", punto:="CHECKPOINT_RECONCILIACION")
            If persistenciaIniciada Then Throw RecuperacionSinRespuesta(ex)
            Throw
        End Try
    End Function

    Private Shared Function RecuperacionSinRespuesta(causa As Exception) As PerfilImportacionException
        Return New PerfilImportacionException("RESULTADO_INCIERTO", "Consulta el resultado de la recuperación por su clave antes de repetir. El original y la evidencia se conservan.", causa)
    End Function

    Private Shared Sub ExigirResultadoRecuperacion(resultado As RecuperacionRecepcionResultado, solicitud As RecuperarRecepcionSolicitud)
        If resultado Is Nothing OrElse resultado.loteId <> solicitud.loteId OrElse resultado.archivoId <> solicitud.archivoId OrElse resultado.intentoId <> solicitud.intentoId OrElse resultado.claveOperacion <> solicitud.claveOperacion OrElse resultado.accion <> solicitud.accion Then Throw NoDisponible()
        If resultado.revisionLote = 0UI OrElse resultado.revisionArchivo = 0UI OrElse resultado.estadoEfecto <> "NO_INICIADO" Then Throw NoDisponible()
        If solicitud.accion = RecuperacionRecepcionImportacion.AccionVerificar Then
            If resultado.estado <> "VERIFICADA" OrElse resultado.codigo <> "ARCHIVO_RECIBIDO" OrElse resultado.estadoRecepcion <> "RECIBIDO" Then Throw NoDisponible()
        ElseIf resultado.estado <> "CERRADA_SIN_EFECTOS" OrElse resultado.codigo <> "RECEPCION_CERRADA_SIN_EFECTOS" OrElse resultado.estadoRecepcion <> "RECHAZADO" Then
            Throw NoDisponible()
        End If
    End Sub

    Private Shared Sub ExigirVistaRecuperacion(vista As VistaRecuperacionRecepcionImportacion, recurso As RecursoRecepcion)
        If vista Is Nothing OrElse vista.Lote Is Nothing OrElse vista.Archivo Is Nothing OrElse vista.Lote.Contexto Is Nothing OrElse vista.Lote.Snapshot Is Nothing OrElse vista.Lote.Snapshot.Configuracion Is Nothing Then Throw NoDisponible()
        Dim c = recurso.Contexto, propio = vista.Lote.Contexto
        If propio.UsuarioRef <> c.UsuarioRef OrElse propio.AmbitoRef <> c.AmbitoRef OrElse propio.NivelRef <> c.NivelRef OrElse propio.SelloDestino <> c.SelloDestino OrElse propio.RutaCanonica <> c.RutaCanonica Then Throw Denegado()
        If vista.Lote.LoteId <> recurso.Lote.LoteId OrElse vista.Archivo.ArchivoId <> recurso.Archivo.ArchivoId OrElse vista.Archivo.RaizId <> recurso.Archivo.RaizId OrElse vista.Lote.Snapshot.Huella <> recurso.Lote.Snapshot.Huella Then Throw Conflicto()
        If vista.Intento IsNot Nothing AndAlso (vista.Intento.LoteId <> vista.Lote.LoteId OrElse vista.Intento.ArchivoId <> vista.Archivo.ArchivoId OrElse vista.Intento.RaizId <> vista.Archivo.RaizId OrElse vista.Intento.Fase <> "RECEPCION") Then Throw NoDisponible()
    End Sub

    Public Function ConsultarResultadoRecuperacionRecepcion(solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud) As ConsultaResultadoRecuperacionRecepcionResultado
        RecuperacionRecepcionImportacion.ValidarConsultaResultado(solicitud)
        Dim recurso = ResolverRecursoRecuperacion(solicitud.loteId, solicitud.archivoId)
        Dim resultados = TryCast(_recepciones, IResultadoRecuperacionRecepcionRepository)
        If resultados Is Nothing Then Throw NoDisponible()
        Dim resultado = resultados.ConsultarResultadoRecuperacionRecepcion(recurso.Contexto, solicitud)
        If resultado Is Nothing OrElse resultado.loteId <> solicitud.loteId OrElse resultado.archivoId <> solicitud.archivoId OrElse resultado.claveOperacion <> solicitud.claveOperacion Then Throw NoDisponible()
        If resultado.estado = "REGISTRADO" Then
            Dim r = resultado.resultado
            If r Is Nothing OrElse r.loteId <> solicitud.loteId OrElse r.archivoId <> solicitud.archivoId OrElse r.claveOperacion <> solicitud.claveOperacion OrElse Not ValidadorPerfilImportacion.ReferenciaValida(r.intentoId) Then Throw NoDisponible()
        ElseIf resultado.estado <> "SIN_RESULTADO_CONFIRMADO" OrElse resultado.resultado IsNot Nothing Then
            Throw NoDisponible()
        End If
        Return resultado
    End Function

    'Lectura de resultado histórico: no exige que el archivo siga pendiente ni
    'accede al filesystem. Mantiene la autorización completa del recurso.
    Private Function ResolverRecursoRecuperacion(loteId As String, archivoId As String) As RecursoRecepcion
        If _recepciones Is Nothing Then Throw NoDisponible()
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar OrElse Not ValidadorPerfilImportacion.ReferenciaValida(identidad.UsuarioRef) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(identidad.AmbitoRef) Then Throw Denegado()
        Dim referencia = _recepciones.ObtenerContextoLote(identidad, loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef OrElse Not ValidadorPerfilImportacion.ReferenciaValida(referencia.NivelRef) Then Throw Denegado()
        Dim contexto = _destino(referencia.NivelRef)
        If contexto Is Nothing OrElse Not contexto.PuedeImportar OrElse contexto.UsuarioRef <> identidad.UsuarioRef OrElse contexto.AmbitoRef <> identidad.AmbitoRef OrElse contexto.NivelRef <> referencia.NivelRef Then Throw Denegado()
        If contexto.SelloDestino <> referencia.SelloDestino OrElse contexto.RutaCanonica <> referencia.RutaCanonica Then Throw Conflicto()
        Dim lote = _recepciones.ObtenerLote(contexto, loteId)
        If lote Is Nothing OrElse lote.LoteId <> loteId OrElse lote.Contexto Is Nothing OrElse lote.Snapshot Is Nothing OrElse lote.Snapshot.Configuracion Is Nothing Then Throw Denegado()
        If lote.Contexto.UsuarioRef <> contexto.UsuarioRef OrElse lote.Contexto.AmbitoRef <> contexto.AmbitoRef OrElse lote.Contexto.NivelRef <> contexto.NivelRef OrElse lote.Contexto.SelloDestino <> contexto.SelloDestino OrElse lote.Contexto.RutaCanonica <> contexto.RutaCanonica Then Throw Denegado()
        _autorizar(contexto, lote.Snapshot.Configuracion)
        Dim archivo = _recepciones.ObtenerArchivo(contexto, loteId, archivoId)
        If archivo Is Nothing OrElse archivo.ArchivoId <> archivoId OrElse Not ValidadorPerfilImportacion.ReferenciaValida(archivo.RaizId) OrElse archivo.Revision = 0UI OrElse Not EstadosImportacionCarpetas.EsRecepcion(archivo.EstadoRecepcion) Then Throw Denegado()
        DiagnosticoOperacionImportacion.VincularDiagnostico(contexto, loteId, archivo.RaizId, archivoId, planId:=lote.PlanId)
        Return New RecursoRecepcion With {.Contexto = contexto, .Lote = lote, .Archivo = archivo}
    End Function
End Class
