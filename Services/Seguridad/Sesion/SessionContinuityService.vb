Imports System
Imports System.Globalization
Imports System.Web
Imports System.Web.Security

' Control general: no carga permisos, conexiones ni contexto operativo de una tarea.
Public NotInheritable Class SessionContinuityService
    Public Const AuthenticationRequired As String = "SESSION_AUTHENTICATION_REQUIRED"
    Private Sub New()
    End Sub

    Public Shared Function IsActive(ByVal context As HttpContextBase) As Boolean
        If context Is Nothing OrElse context.Session Is Nothing OrElse context.User Is Nothing OrElse
           context.User.Identity Is Nothing OrElse Not context.User.Identity.IsAuthenticated Then Return False
        If context.Session.Item("LOGIN_SECOND_FACTOR_PENDING_V1") IsNot Nothing Then Return False
        For Each key As String In {"GA_IDUSUARIOGESTION", "ID_USUARIO_DOCUARCHI", "Id_Usuario_Workflow", "RA_ID_USUARIO"}
            Dim identifier As Long
            If Long.TryParse(Convert.ToString(context.Session.Item(key), CultureInfo.InvariantCulture),
                             NumberStyles.Integer, CultureInfo.InvariantCulture, identifier) AndAlso identifier > 0 Then Return True
        Next
        Return False
    End Function

    Public Shared Sub Reject(ByVal context As HttpContext)
        If context Is Nothing Then Return
        context.Response.StatusCode = 401
        context.Response.TrySkipIisCustomErrors = True
        context.Response.SuppressFormsAuthenticationRedirect = True
        context.Response.Cache.SetNoStore()
    End Sub

    Public Shared Sub SignOut(ByVal context As HttpContext)
        If context Is Nothing Then Return
        Try
            FormsAuthentication.SignOut()
        Finally
            If context.Session IsNot Nothing Then
                context.Session.Clear()
                context.Session.Abandon()
            End If
        End Try
    End Sub
End Class
