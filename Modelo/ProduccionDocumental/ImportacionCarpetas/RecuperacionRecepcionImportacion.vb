Option Strict On
Option Compare Binary
Imports System
Imports System.Security.Cryptography
Imports System.Text
Imports System.Text.RegularExpressions

Public NotInheritable Class RecuperacionRecepcionImportacion
    Public Const AccionVerificar As String = "VERIFICAR"
    Public Const AccionCerrar As String = "CERRAR_SIN_EFECTOS"
    Public Const Evento As String = "RECUPERACION_RECEPCION"
    Private Sub New()
    End Sub

    Public Shared Sub ValidarConsulta(solicitud As ConsultarRecuperacionRecepcionSolicitud)
        If solicitud Is Nothing Then Throw Invalida()
        ExigirReferencias(solicitud.loteId, solicitud.archivoId)
        If solicitud.intentoId IsNot Nothing AndAlso Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.intentoId) Then Throw Invalida()
    End Sub

    Public Shared Sub ValidarRecuperacion(solicitud As RecuperarRecepcionSolicitud)
        If solicitud Is Nothing Then Throw Invalida()
        ExigirReferencias(solicitud.loteId, solicitud.archivoId)
        If Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.intentoId) OrElse solicitud.revisionLoteEsperada = 0UI OrElse solicitud.revisionArchivoEsperada = 0UI OrElse Not ClaveValida(solicitud.claveOperacion) Then Throw Invalida()
        If solicitud.accion <> AccionVerificar AndAlso solicitud.accion <> AccionCerrar Then Throw Invalida()
    End Sub

    Public Shared Sub ValidarConsultaResultado(solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud)
        If solicitud Is Nothing Then Throw Invalida()
        ExigirReferencias(solicitud.loteId, solicitud.archivoId)
        If Not ClaveValida(solicitud.claveOperacion) Then Throw Invalida()
    End Sub

    Public Shared Function ClaveValida(clave As String) As Boolean
        Return clave IsNot Nothing AndAlso Regex.IsMatch(clave, "\A[A-Za-z0-9_-]{1,64}\z", RegexOptions.CultureInvariant)
    End Function

    Friend Shared Function Huella(valor As Object) As String
        Using sha = SHA256.Create()
            Return BitConverter.ToString(sha.ComputeHash(Encoding.ASCII.GetBytes(PerfilImportacionJson.Escribir(valor)))).Replace("-", "").ToLowerInvariant()
        End Using
    End Function

    Private Shared Sub ExigirReferencias(loteId As String, archivoId As String)
        If Not ValidadorPerfilImportacion.ReferenciaValida(loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(archivoId) Then Throw Invalida()
    End Sub

    Private Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("SOLICITUD_INVALIDA", "Las referencias, revisiones o la acción de recuperación no son válidas.")
    End Function
End Class

'Documento privado de auditoría, distinto del DTO público de resultado.
Public Class RegistroRecuperacionRecepcionImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property ArchivoId As String
    Public Property IntentoId As String
    Public Property ClaveOperacion As String
    Public Property SolicitudHash As String
    Public Property ContextoHash As String
    Public Property SnapshotHash As String
    Public Property Accion As String
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionLoteNueva As UInteger
    Public Property RevisionArchivoAnterior As UInteger
    Public Property RevisionArchivoNueva As UInteger
    Public Property Resultado As RecuperacionRecepcionResultado
End Class

Public Interface IResultadoRecuperacionRecepcionRepository
    Function ConsultarResultadoRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud) As ConsultaResultadoRecuperacionRecepcionResultado
End Interface
