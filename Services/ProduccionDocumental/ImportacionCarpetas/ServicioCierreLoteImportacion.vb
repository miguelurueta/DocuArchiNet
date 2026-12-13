Option Strict On
Option Compare Binary
Imports System

Public NotInheritable Class ServicioCierreLoteImportacion
    Private ReadOnly _identidad As Func(Of ContextoImportacionCarpetas)
    Private ReadOnly _referencia As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas)
    Private ReadOnly _destino As Func(Of String, ContextoImportacionCarpetas)
    Private ReadOnly _ejecutar As Func(Of ContextoImportacionCarpetas, VerificarCerrarLoteSolicitud, CierreLoteImportacionResultado)
    Private ReadOnly _historial As Func(Of ContextoImportacionCarpetas, String, String, CierreLoteImportacionResultado)
    Public Sub New(identidad As Func(Of ContextoImportacionCarpetas), referencia As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas), destino As Func(Of String, ContextoImportacionCarpetas), ejecutar As Func(Of ContextoImportacionCarpetas, VerificarCerrarLoteSolicitud, CierreLoteImportacionResultado), historial As Func(Of ContextoImportacionCarpetas, String, String, CierreLoteImportacionResultado))
        If identidad Is Nothing OrElse referencia Is Nothing OrElse destino Is Nothing OrElse ejecutar Is Nothing OrElse historial Is Nothing Then Throw New ArgumentNullException()
        _identidad = identidad : _referencia = referencia : _destino = destino : _ejecutar = ejecutar : _historial = historial
    End Sub
    Private Function Autorizar(loteId As String) As ContextoImportacionCarpetas
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw CierreLoteImportacion.Fallo("ACCESO_DENEGADO")
        Dim referencia = _referencia(identidad, loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw CierreLoteImportacion.Fallo("ACCESO_DENEGADO")
        Dim contexto = _destino(referencia.NivelRef)
        If contexto Is Nothing OrElse Not contexto.PuedeImportar OrElse Not CoordinadorImportacionCarpetas.MismoContextoControl(contexto, referencia) Then Throw CierreLoteImportacion.Fallo("ACCESO_DENEGADO")
        Return contexto
    End Function
    Public Function VerificarCerrar(s As VerificarCerrarLoteSolicitud) As CierreLoteImportacionResultado
        If s Is Nothing OrElse s.revisionEsperada = 0 OrElse s.revisionEsperada >= UInteger.MaxValue - 1UI Then Throw CierreLoteImportacion.Fallo("SOLICITUD_INVALIDA")
        CierreLoteImportacion.Validar(s.loteId, s.claveOperacion)
        Return _ejecutar(Autorizar(s.loteId), s)
    End Function
    Public Function ConsultarResultado(s As ConsultarResultadoCierreLoteSolicitud) As CierreLoteImportacionResultado
        If s Is Nothing Then Throw CierreLoteImportacion.Fallo("SOLICITUD_INVALIDA")
        CierreLoteImportacion.Validar(s.loteId, s.claveOperacion)
        Return _historial(Autorizar(s.loteId), s.loteId, s.claveOperacion)
    End Function
End Class
