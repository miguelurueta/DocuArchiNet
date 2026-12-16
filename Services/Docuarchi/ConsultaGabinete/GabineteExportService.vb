Imports System.Collections.Concurrent
Imports System.Diagnostics
Imports System.Globalization
Imports System.IO
Imports System.Linq
Imports System.Threading
Imports System.Web
Imports System.Web.Hosting
Imports Newtonsoft.Json

Public NotInheritable Class GabineteExportService
    Private NotInheritable Class ExportJob
        Public Id As String
        Public Owner As Integer
        Public Cabinet As Integer
        Public FilePath As String
        Public CreatedUtc As DateTime = DateTime.UtcNow
        Public State As String = "Working"
        Public Rows As Long
        Public Bytes As Long
        Public Failure As GabineteQueryErrorDto
        Public Correlation As String
    End Class

    Private Shared ReadOnly Jobs As New ConcurrentDictionary(Of String, ExportJob)(StringComparer.Ordinal)
    Private Shared ReadOnly Gate As New Object()
    Private Const MaximumFileBytes As Long = 268435456
    Private Const MaximumTotalBytes As Long = 536870912
    Private ReadOnly authorization As GabineteQueryAuthorizationAdapter
    Private ReadOnly repository As GabineteQueryRepository
    Private ReadOnly directoryFactory As Func(Of String)
    Private ReadOnly schedule As Action(Of Action(Of CancellationToken))

    Public Sub New()
        Me.New(New GabineteQueryAuthorizationAdapter(), New GabineteQueryRepository(), Function() HttpContext.Current.Server.MapPath("~/App_Data/Doc135Exports"), Sub(work) HostingEnvironment.QueueBackgroundWorkItem(work))
    End Sub

    Public Sub New(authorization As GabineteQueryAuthorizationAdapter, repository As GabineteQueryRepository, directoryFactory As Func(Of String), schedule As Action(Of Action(Of CancellationToken)))
        Me.authorization = authorization
        Me.repository = repository
        Me.directoryFactory = directoryFactory
        Me.schedule = schedule
    End Sub

    Public Function Prepare(request As GabineteQueryRequestDto) As GabineteExportResponseDto
        Dim response As New GabineteExportResponseDto With {.Correlacion = Guid.NewGuid().ToString("N")}
        Dim job As ExportJob = Nothing
        Try
            If request Is Nothing Then Throw New GabineteQueryException("GAB_QUERY_INVALID")
            Dim context = authorization.Resolve(request.IdGabinete, "Export")
            Dim normalized = New GabineteQuerySqlBuilder().Normalize(request, context)
            normalized.Cursor = Nothing
            ' Detach mutable request collections before a background item can observe them.
            normalized = JsonConvert.DeserializeObject(Of GabineteQueryRequestDto)(JsonConvert.SerializeObject(normalized))
            Dim root = Path.GetFullPath(directoryFactory())
            Directory.CreateDirectory(root)
            If (File.GetAttributes(root) And FileAttributes.ReparsePoint) <> 0 Then Throw New GabineteQueryException("GAB_EXPORT_UNAVAILABLE")
            Cleanup(root)
            SyncLock Gate
                For Each prior In Jobs.Values.Where(Function(item) item.State = "Error" AndAlso item.Owner = context.UserId).ToArray()
                    Dim removed As ExportJob = Nothing
                    Jobs.TryRemove(prior.Id, removed)
                Next
                If Jobs.Values.Any(Function(item) item.Owner = context.UserId AndAlso item.State = "Working") OrElse Jobs.Values.Where(Function(item) item.State = "Working").Count() >= 2 OrElse Jobs.Count >= 8 Then Throw New GabineteQueryException("GAB_EXPORT_BUSY")
                job = New ExportJob With {.Id = Guid.NewGuid().ToString("N"), .Owner = context.UserId, .Cabinet = context.GabineteId, .Correlation = response.Correlacion}
                job.FilePath = Path.Combine(root, "doc135-" & job.Id & ".xlsx")
                If Not Jobs.TryAdd(job.Id, job) Then Throw New GabineteQueryException("GAB_EXPORT_BUSY")
            End SyncLock
            Dim reader = repository.ForBackgroundRead()
            Dim activeJob = job
            schedule(Sub(cancel) Generate(activeJob, normalized, context, reader, cancel))
            Return Snapshot(job, response.Correlacion)
        Catch ex As Exception
            If job IsNot Nothing Then
                SyncLock Gate
                    job.Failure = GabineteQueryService.PublicError(ex)
                    job.State = "Error"
                    job.Bytes = 0
                End SyncLock
            End If
            response.Error = GabineteQueryService.PublicError(ex)
            Return response
        End Try
    End Function

    Private Shared Sub Generate(job As ExportJob, request As GabineteQueryRequestDto, context As GabineteQueryContext, reader As GabineteQueryRepository, cancel As CancellationToken)
        Dim timer = Stopwatch.StartNew()
        Try
            Dim builder As New GabineteQuerySqlBuilder()
            Dim cursors As New GabineteQueryCursorProtector()
            Dim after As GabineteQueryCursorData = Nothing
            Using output As New FileStream(job.FilePath, FileMode.CreateNew, FileAccess.Write, FileShare.None)
                Using workbook As New GabineteExportWriter(output, context.TableColumns)
                    Do
                        cancel.ThrowIfCancellationRequested()
                        If timer.Elapsed.TotalSeconds >= 120 Then Throw New GabineteQueryException("GAB_EXPORT_LIMIT")
                        Dim plan = builder.Build(request, context, after, 1000)
                        plan.TimeoutSeconds = Math.Max(1, Math.Min(10, CInt(Math.Ceiling(120 - timer.Elapsed.TotalSeconds))))
                        Dim rows = reader.Read(plan, 1000)
                        For Each row In rows
                            cancel.ThrowIfCancellationRequested()
                            workbook.WriteRow(row)
                            If workbook.RowCount > 5000000 Then Throw New GabineteQueryException("GAB_EXPORT_LIMIT")
                        Next
                        SyncLock Gate
                            job.Rows = workbook.RowCount
                            job.Bytes = output.Length
                            If job.Bytes > MaximumFileBytes OrElse Jobs.Values.Sum(Function(item) item.Bytes) > MaximumTotalBytes Then Throw New GabineteQueryException("GAB_EXPORT_LIMIT")
                        End SyncLock
                        If rows.Count < 1000 Then Exit Do
                        after = cursors.FromRow(rows.Last(), request.Orden.Campo, "internal-export")
                    Loop
                End Using
            End Using
            SyncLock Gate
                job.Bytes = New FileInfo(job.FilePath).Length
                If job.Bytes > MaximumFileBytes OrElse Jobs.Values.Sum(Function(item) item.Bytes) > MaximumTotalBytes OrElse timer.Elapsed.TotalSeconds >= 120 Then Throw New GabineteQueryException("GAB_EXPORT_LIMIT")
                job.State = "Ready"
            End SyncLock
        Catch ex As Exception
            SyncLock Gate
                Dim failure As Exception = If(TypeOf ex Is OperationCanceledException, New GabineteQueryException("GAB_EXPORT_EXPIRED"), If(TypeOf ex Is GabineteQueryException, ex, New GabineteQueryException("GAB_EXPORT_UNAVAILABLE")))
                job.Failure = GabineteQueryService.PublicError(failure)
                job.State = "Error"
                job.Bytes = 0
            End SyncLock
            DeleteOwnFile(job.FilePath)
        End Try
    End Sub

    Private Shared Function Snapshot(job As ExportJob, correlation As String) As GabineteExportResponseDto
        SyncLock Gate
            Return New GabineteExportResponseDto With {.Estado = job.State, .ExportId = job.Id, .Correlacion = job.Correlation, .Filas = job.Rows, .Error = job.Failure}
        End SyncLock
    End Function

    Public Function Status(id As String) As GabineteExportResponseDto
        Dim response As New GabineteExportResponseDto With {.Correlacion = Guid.NewGuid().ToString("N")}
        Try
            Dim userId As Integer
            If HttpContext.Current?.Session Is Nothing OrElse Not Integer.TryParse(Convert.ToString(HttpContext.Current.Session("ID_USUARIO_DOCUARCHI"), CultureInfo.InvariantCulture), userId) OrElse userId <= 0 Then Throw New GabineteQueryException("GAB_QUERY_SESSION_EXPIRED")
            Dim job = OwnedJob(id, userId)
            Return Snapshot(job, response.Correlacion)
        Catch ex As Exception
            response.Error = GabineteQueryService.PublicError(ex)
            Return response
        End Try
    End Function

    Private Shared Function OwnedJob(id As String, userId As Integer) As ExportJob
        Dim parsed As Guid
        Dim job As ExportJob = Nothing
        If Not Guid.TryParseExact(id, "N", parsed) OrElse Not Jobs.TryGetValue(id, job) OrElse job.Owner <> userId OrElse job.CreatedUtc.AddMinutes(15) <= DateTime.UtcNow Then Throw New GabineteQueryException("GAB_EXPORT_EXPIRED")
        Return job
    End Function

    Public Sub Download(id As String, context As HttpContext)
        Dim userId As Integer
        If context.Session Is Nothing OrElse Not Integer.TryParse(Convert.ToString(context.Session("ID_USUARIO_DOCUARCHI"), CultureInfo.InvariantCulture), userId) OrElse userId <= 0 Then Throw New GabineteQueryException("GAB_QUERY_SESSION_EXPIRED")
        Dim job = OwnedJob(id, userId)
        authorization.Resolve(job.Cabinet, "Export")
        SyncLock Gate
            If job.State <> "Ready" OrElse Not File.Exists(job.FilePath) Then Throw New GabineteQueryException("GAB_EXPORT_EXPIRED")
        End SyncLock
        context.Response.Clear()
        context.Response.ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        context.Response.AddHeader("Content-Disposition", "attachment; filename=Gabinete-" & job.Id & ".xlsx")
        context.Response.AddHeader("Content-Length", New FileInfo(job.FilePath).Length.ToString(CultureInfo.InvariantCulture))
        context.Response.AddHeader("X-Content-Type-Options", "nosniff")
        context.Response.Cache.SetCacheability(HttpCacheability.NoCache)
        context.Response.Cache.SetNoStore()
        If context.Request.HttpMethod <> "HEAD" Then context.Response.TransmitFile(job.FilePath)
        context.ApplicationInstance.CompleteRequest()
    End Sub

    Private Shared Sub Cleanup(root As String)
        For Each pair In Jobs.ToArray()
            If pair.Value.CreatedUtc.AddMinutes(15) > DateTime.UtcNow Then Continue For
            Dim removed As ExportJob = Nothing
            If Jobs.TryRemove(pair.Key, removed) Then DeleteOwnFile(removed.FilePath)
        Next
        For Each candidate In Directory.EnumerateFiles(root, "doc135-*.xlsx", SearchOption.TopDirectoryOnly)
            If File.GetLastWriteTimeUtc(candidate).AddMinutes(15) <= DateTime.UtcNow Then DeleteOwnFile(candidate)
        Next
    End Sub

    Private Shared Sub DeleteOwnFile(filePath As String)
        Try
            Dim name = Path.GetFileNameWithoutExtension(filePath)
            Dim parsed As Guid
            If Not name.StartsWith("doc135-", StringComparison.Ordinal) OrElse Not Guid.TryParseExact(name.Substring(7), "N", parsed) Then Return
            File.Delete(filePath)
        Catch ex As IOException
            ' A transfer in progress may retain its handle until IIS finishes sending.
        Catch ex As UnauthorizedAccessException
            ' Never propagate filesystem details through a public response.
        End Try
    End Sub
End Class
