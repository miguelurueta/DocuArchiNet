Imports System.Collections.Generic
Imports System.Diagnostics
Imports System.IO
Imports System.Text
Imports System.Web
Imports System.Web.Configuration
Imports System.Web.Script.Serialization
Imports System.Web.SessionState

Public NotInheritable Class GabineteQueryReadHandler
    Implements IHttpHandler, IReadOnlySessionState

    Private ReadOnly diagnosticSink As IGabineteQueryDiagnosticSink
    Private ReadOnly service As GabineteQueryService

    Public Sub New()
        Me.New(New GabineteQueryService())
    End Sub

    Public Sub New(service As GabineteQueryService)
        Me.New(service, Nothing)
    End Sub

    Public Sub New(service As GabineteQueryService, diagnosticSink As IGabineteQueryDiagnosticSink)
        If service Is Nothing Then Throw New ArgumentNullException(NameOf(service))
        Me.service = service
        Me.diagnosticSink = diagnosticSink
    End Sub

    Public ReadOnly Property IsReusable As Boolean Implements IHttpHandler.IsReusable
        Get
            Return False
        End Get
    End Property

    Private Shared Function Serializer() As JavaScriptSerializer
        Dim result As New JavaScriptSerializer()
        Dim settings = TryCast(WebConfigurationManager.GetSection("system.web.extensions/scripting/webServices/jsonSerialization"), ScriptingJsonSerializationSection)
        If settings IsNot Nothing Then
            result.MaxJsonLength = settings.MaxJsonLength
            result.RecursionLimit = settings.RecursionLimit
        End If
        Return result
    End Function

    Private Shared Function ReadRequest(context As HttpContext, serializer As JavaScriptSerializer) As GabineteQueryRequestDto
        Const maximumBytes As Integer = 1048576
        If context.Request.ContentLength > maximumBytes Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
        Using buffer As New MemoryStream()
            Dim block(4095) As Byte
            Do
                Dim count = context.Request.InputStream.Read(block, 0, block.Length)
                If count = 0 Then Exit Do
                If buffer.Length + count > maximumBytes Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                buffer.Write(block, 0, count)
            Loop
            Try
                Dim envelope = serializer.Deserialize(Of Dictionary(Of String, Object))(New UTF8Encoding(False, True).GetString(buffer.ToArray()))
                Dim value As Object = Nothing
                If envelope Is Nothing OrElse Not envelope.TryGetValue("request", value) OrElse Not TypeOf value Is Dictionary(Of String, Object) Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
                Return serializer.ConvertToType(Of GabineteQueryRequestDto)(value)
            Catch ex As GabineteQueryException
                Throw
            Catch ex As Exception When TypeOf ex Is ArgumentException OrElse TypeOf ex Is InvalidOperationException OrElse TypeOf ex Is DecoderFallbackException
                Throw New GabineteQueryException("GAB_QUERY_INVALID")
            End Try
        End Using
    End Function

    Public Sub ProcessRequest(context As HttpContext) Implements IHttpHandler.ProcessRequest
        Dim elapsed = Stopwatch.StartNew()
        Dim operation = context.Request.QueryString("operation")
        Dim serializer = GabineteQueryReadHandler.Serializer()
        Dim result As Object
        context.Response.ContentType = "application/json; charset=utf-8"
        context.Response.ContentEncoding = Encoding.UTF8
        context.Response.Cache.SetNoStore()
        context.Response.SuppressFormsAuthenticationRedirect = True
        context.Response.TrySkipIisCustomErrors = True
        Try
            If context.Request.HttpMethod <> "POST" Then
                context.Response.StatusCode = 405
                context.Response.AppendHeader("Allow", "POST")
                Throw New GabineteQueryException("GAB_QUERY_INVALID")
            End If
            If Not String.Equals(context.Request.ContentType.Split(";"c)(0).Trim(), "application/json", StringComparison.OrdinalIgnoreCase) Then
                context.Response.StatusCode = 415
                Throw New GabineteQueryException("GAB_QUERY_INVALID")
            End If
            If operation <> "query" AndAlso operation <> "suggestions" Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim request = ReadRequest(context, serializer)
            If operation = "query" Then
                result = service.Query(request)
            Else
                result = service.Suggestions(request)
            End If
        Catch ex As Exception
            Dim failure = GabineteQueryService.PublicError(ex)
            Dim correlation = Guid.NewGuid().ToString("N")
            GabineteQueryDiagnostics.TryRecord("ReadRequest", correlation, "REQUEST", elapsed.ElapsedMilliseconds, ex, diagnosticSink)
            If operation = "suggestions" Then
                result = New GabineteSuggestionsResponseDto With {.Error = failure, .Correlacion = correlation}
            Else
                result = New GabineteQueryResponseDto With {.Error = failure, .Correlacion = correlation}
            End If
        End Try
        ' Preserve the ASMX envelope, Microsoft date format and functional error DTOs.
        Dim json As String
        Try
            json = serializer.Serialize(New With {.d = result})
        Catch ex As Exception
            Dim correlation = If(TypeOf result Is GabineteQueryResponseDto, DirectCast(result, GabineteQueryResponseDto).Correlacion, DirectCast(result, GabineteSuggestionsResponseDto).Correlacion)
            GabineteQueryDiagnostics.TryRecord("ReadRequest", correlation, "SERIALIZE", elapsed.ElapsedMilliseconds, ex, diagnosticSink)
            Throw
        End Try
        context.Response.Write(json)
    End Sub
End Class
