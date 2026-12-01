Option Strict On
Imports System
Imports System.Linq
Imports System.Text.RegularExpressions

Public Partial Class ServicioConsultaImportacion
    Public Shared Sub ValidarConsultaDiagnostico(solicitud As ConsultarDiagnosticosImportacionSolicitud)
        If solicitud Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.nivelRef) OrElse solicitud.tamanoPagina < 1 OrElse solicitud.tamanoPagina > 100 Then Throw Invalida()
        For Each id In {solicitud.loteId, solicitud.planId, solicitud.recursoId, solicitud.antesDeId, solicitud.hastaId}
            If id IsNot Nothing AndAlso Not ValidadorPerfilImportacion.ReferenciaValida(id) Then Throw Invalida()
        Next
        If solicitud.loteId IsNot Nothing AndAlso solicitud.planId IsNot Nothing Then Throw Invalida()
        If (solicitud.recursoId Is Nothing) <> (solicitud.tipoRecurso Is Nothing) Then Throw Invalida()
        If solicitud.tipoRecurso IsNot Nothing AndAlso (Not {"RAIZ", "ARCHIVO"}.Contains(solicitud.tipoRecurso) OrElse solicitud.loteId Is Nothing) Then Throw Invalida()
        If solicitud.operacionId IsNot Nothing AndAlso Not Regex.IsMatch(solicitud.operacionId, "\A[0-9a-f]{32}\z") Then Throw Invalida()
        If solicitud.antesDeId IsNot Nothing AndAlso (solicitud.hastaId Is Nothing OrElse ULong.Parse(solicitud.antesDeId) > ULong.Parse(solicitud.hastaId)) Then Throw Invalida()
    End Sub

    Public Function ConsultarDiagnosticos(solicitud As ConsultarDiagnosticosImportacionSolicitud) As PaginaDiagnosticosImportacion
        ValidarConsultaDiagnostico(solicitud)
        If solicitud.tamanoPagina > _maximoPagina Then Throw Invalida()
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw Denegado()
        Dim contexto = _destino(solicitud.nivelRef)
        If contexto Is Nothing OrElse Not contexto.PuedeImportar OrElse contexto.UsuarioRef <> identidad.UsuarioRef OrElse contexto.AmbitoRef <> identidad.AmbitoRef OrElse contexto.NivelRef <> solicitud.nivelRef Then Throw Denegado()
        If solicitud.loteId IsNot Nothing Then
            Dim lectura = Autorizar(New ConsultarLoteImportacionSolicitud With {.loteId = solicitud.loteId})
            If Not MismoDestino(contexto, lectura.Lote.Contexto) Then Throw Denegado()
        ElseIf solicitud.planId IsNot Nothing Then
            Dim referencia = _repositorio.ObtenerContextoPlan(identidad, solicitud.planId)
            If Not MismoDestino(contexto, referencia) Then Throw Denegado()
            Dim lectura = _repositorio.ConsultarConfirmacion(contexto, solicitud.planId)
            If lectura Is Nothing OrElse lectura.Plan Is Nothing OrElse Not MismoDestino(contexto, lectura.Plan.Contexto) Then Throw Denegado()
            _autorizar(contexto, lectura.Plan.Snapshot.Configuracion)
        End If
        Dim puerto = TryCast(_repositorio, IDiagnosticoImportacionRepository)
        If puerto Is Nothing Then Return New PaginaDiagnosticosImportacion()
        Dim pagina = puerto.ConsultarDiagnosticos(contexto, solicitud)
        If pagina Is Nothing Then Throw NoDisponible()
        pagina.elementos = pagina.elementos.Select(AddressOf DiagnosticoOperacionImportacion.ProyectarDiagnostico).ToList()
        Return pagina
    End Function
End Class
