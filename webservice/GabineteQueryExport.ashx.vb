Imports System.Web
Imports System.Web.SessionState
Imports Newtonsoft.Json

Public NotInheritable Class GabineteQueryExportHandler
    Implements IHttpHandler, IRequiresSessionState
    Public ReadOnly Property IsReusable As Boolean Implements IHttpHandler.IsReusable
        Get
            Return False
        End Get
    End Property
    Public Sub ProcessRequest(context As HttpContext) Implements IHttpHandler.ProcessRequest
        Try
            If context.Request.HttpMethod <> "GET" AndAlso context.Request.HttpMethod <> "HEAD" Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim service As New GabineteExportService()
            service.Download(context.Request.QueryString("id"), context)
        Catch ex As Exception
            Dim failure = GabineteQueryService.PublicError(ex)
            context.Response.Clear()
            context.Response.StatusCode = If(failure.Codigo = "GAB_QUERY_SESSION_EXPIRED", 401, If(failure.Codigo = "GAB_QUERY_FORBIDDEN", 403, 409))
            context.Response.SuppressFormsAuthenticationRedirect = True
            context.Response.TrySkipIisCustomErrors = True
            context.Response.ContentType = "application/json; charset=utf-8"
            context.Response.Cache.SetNoStore()
            context.Response.Write(JsonConvert.SerializeObject(New With {.Error = failure, .Correlacion = Guid.NewGuid().ToString("N")}))
        End Try
    End Sub
End Class
