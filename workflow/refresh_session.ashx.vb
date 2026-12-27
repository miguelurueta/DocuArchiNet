Imports System.Web
Imports System.Web.Services

Public Class refresh_session
    Implements System.Web.IHttpHandler
    Implements IRequiresSessionState

    Sub ProcessRequest(ByVal context As HttpContext) Implements IHttpHandler.ProcessRequest
        Try
            context.Response.ContentType = "application/json"
            context.Response.Cache.SetCacheability(HttpCacheability.NoCache)
            context.Response.Cache.SetNoStore()

            If SessionContinuityService.IsActive(New HttpContextWrapper(context)) Then
                context.Response.StatusCode = 200
                context.Response.Write("{""active"":true}")
                Return
            End If

            context.Response.StatusCode = 401
            context.Response.TrySkipIisCustomErrors = True
            context.Response.SuppressFormsAuthenticationRedirect = True
            context.Response.Write("{""active"":false}")
        Catch ex As Exception
            context.Response.StatusCode = 503
            context.Response.TrySkipIisCustomErrors = True
            context.Response.Write("{""active"":false}")
        End Try

    End Sub

    ReadOnly Property IsReusable() As Boolean Implements IHttpHandler.IsReusable
        Get
            Return False
        End Get
    End Property

End Class
