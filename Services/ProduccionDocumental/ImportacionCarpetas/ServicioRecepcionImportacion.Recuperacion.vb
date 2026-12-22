Option Strict On
Option Compare Binary
Imports System

Public Partial Class ServicioRecepcionImportacion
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
