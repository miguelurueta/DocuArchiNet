Imports System
Imports System.Collections.Generic
Imports System.Diagnostics
Imports System.Globalization
Imports System.IO
Imports System.Linq
Imports System.Security.Cryptography
Imports System.Text
Imports System.Text.RegularExpressions
Imports System.Threading
Imports MySql.Data.MySqlClient
Imports Newtonsoft.Json

Public Interface IImportDiagnosticSink
    Function TryWrite(ByVal json As String) As Boolean
End Interface

' No exception messages, parameters, provider bodies or filesystem paths are serialized verbatim.
Public NotInheritable Class ImportExecutionDiagnostics
    Public Const MaximumEventBytes As Integer = 16384
    Private Const StageKey As String = "Doc135.SiiDiagnosticStage"
    Private Sub New()
    End Sub

    Public Shared Function Stage(ByVal value As String) As String
        Select Case value
            Case "CONTEXT", "COMPOSE", "EXECUTE", "SNAPSHOT", "PROJECT_RESULT", "WORKFLOW_SNAPSHOT", "DOCUARCHI_RELATION", "DOCUARCHI_DOCUMENT", "DOCUARCHI_NAME", "RELATED_EFFECTS", "PROJECT_ITEMS", "PROJECT_EFFECTS"
                Return value
            Case Else
                Return "UNKNOWN"
        End Select
    End Function

    Public Shared Function Mark(ByVal errorValue As Exception, ByVal stageValue As String) As Exception
        Try
            If errorValue IsNot Nothing AndAlso Not errorValue.Data.Contains(StageKey) Then errorValue.Data(StageKey) = Stage(stageValue)
        Catch
            ' Diagnostics must not replace the original exception.
        End Try
        Return errorValue
    End Function

    Public Shared Function AtStage(Of T)(ByVal stageValue As String, ByVal action As Func(Of T)) As T
        Try
            Return action()
        Catch ex As Exception
            Mark(ex, stageValue)
            Throw
        End Try
    End Function

    Private Shared Function Symbol(ByVal value As String) As String
        Dim safe = Regex.Replace(If(value, ""), "[^A-Za-z0-9_.$+`<>-]", "_")
        Return safe.Substring(0, Math.Min(safe.Length, 160))
    End Function

    Private Shared Function TechnicalMessage(ByVal ex As Exception) As String
        Dim databaseError = TryCast(ex, MySqlException)
        If databaseError IsNot Nothing Then Return "MYSQL_" & databaseError.Number.ToString(CultureInfo.InvariantCulture)
        If TypeOf ex Is TimeoutException Then Return "TIMEOUT"
        If TypeOf ex Is UnauthorizedAccessException Then Return "ACCESS_DENIED"
        If TypeOf ex Is IOException Then Return "IO_ERROR"
        Dim code = ImportExecutionErrorCatalog.CodigoExcepcion(ex.Message)
        If code <> "IMPORT_UNAVAILABLE" OrElse ex.Message = "IMPORT_UNAVAILABLE" Then Return code
        Return "DETAIL_REDACTED"
    End Function

    Public Shared Function Serialize(ByVal operation As String, ByVal reference As String, ByVal intentId As String,
                                     ByVal taskId As Long, ByVal stageValue As String, ByVal elapsedMs As Long,
                                     ByVal errorValue As Exception) As String
        Dim exceptions As New List(Of Dictionary(Of String, Object))()
        Dim seen As New HashSet(Of Exception)()
        Dim current = errorValue, effectiveStage = Stage(stageValue)
        While current IsNot Nothing AndAlso exceptions.Count < 8 AndAlso seen.Add(current)
            If current.Data.Contains(StageKey) Then effectiveStage = Stage(Convert.ToString(current.Data(StageKey), CultureInfo.InvariantCulture))
            Dim frames As New List(Of String)()
            For Each frame In If(New StackTrace(current, False).GetFrames(), New StackFrame() {})
                Dim method = frame.GetMethod()
                If method IsNot Nothing Then frames.Add(Symbol(If(method.DeclaringType Is Nothing, "", method.DeclaringType.FullName) & "." & method.Name))
                If frames.Count = 8 Then Exit For
            Next
            Dim entry As New Dictionary(Of String, Object) From {{"Type", Symbol(current.GetType().FullName)}, {"HResult", current.HResult}, {"Message", TechnicalMessage(current)}, {"Methods", frames}}
            Dim sqlError = TryCast(current, MySqlException)
            If sqlError IsNot Nothing Then entry.Add("MySqlNumber", sqlError.Number)
            exceptions.Add(entry) : current = current.InnerException
        End While
        Dim record As New Dictionary(Of String, Object) From {
            {"Version", 1}, {"Utc", DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture)},
            {"Operation", If(operation = "ExecuteImportIntent" OrElse operation = "GetImportIntent", operation, "UNKNOWN")},
            {"Reference", If(Regex.IsMatch(If(reference, ""), "\A[A-Za-z0-9_.:-]{1,128}\z"), reference, "INVALID")},
            {"IntentId", If(Regex.IsMatch(If(intentId, ""), "\A[a-fA-F0-9]{32}\z"), intentId, Nothing)},
            {"TaskId", Math.Max(0L, taskId)}, {"Stage", effectiveStage}, {"ElapsedMs", Math.Max(0L, elapsedMs)},
            {"Exceptions", exceptions}, {"Truncated", current IsNot Nothing}}
        Dim json = JsonConvert.SerializeObject(record)
        While Encoding.UTF8.GetByteCount(json) > MaximumEventBytes AndAlso exceptions.Count > 0
            exceptions.RemoveAt(exceptions.Count - 1) : record("Truncated") = True
            json = JsonConvert.SerializeObject(record)
        End While
        Return json
    End Function
End Class

Public NotInheritable Class ImportDiagnosticScope
    Private ReadOnly _clock As Stopwatch = Stopwatch.StartNew()
    Private ReadOnly _operation As String
    Private ReadOnly _intentId As String
    Private ReadOnly _taskId As Long
    Private ReadOnly _sink As IImportDiagnosticSink
    Public ReadOnly Property Reference As String
    Public Property CurrentStage As String

    Public Sub New(ByVal operation As String, ByVal intentId As String, ByVal taskId As Long, ByVal correlation As String,
                   Optional ByVal sink As IImportDiagnosticSink = Nothing)
        _operation = operation : _intentId = intentId : _taskId = taskId : _sink = sink
        Reference = If(Regex.IsMatch(If(correlation, ""), "\A[A-Za-z0-9_.:-]{1,128}\z"), correlation, Guid.NewGuid().ToString("N"))
        CurrentStage = "CONTEXT"
    End Sub

    Public Function Run(Of T)(ByVal action As Func(Of T), ByVal failure As Func(Of Exception, T)) As T
        Try
            Return action()
        Catch ex As Exception
            Try
                Dim sink = _sink
                If sink Is Nothing Then sink = New ImportDiagnosticFileSink(System.Web.HttpRuntime.AppDomainAppPath)
                sink.TryWrite(ImportExecutionDiagnostics.Serialize(_operation, Reference, _intentId, _taskId, CurrentStage, _clock.ElapsedMilliseconds, ex))
            Catch
                ' Best effort only. File/serialization failures never change the operation outcome.
            End Try
            Return failure(ex)
        End Try
    End Function
End Class

Public NotInheritable Class ImportDiagnosticFileSink
    Implements IImportDiagnosticSink
    Public Const MaximumFileBytes As Long = 1048576
    Public Const MaximumTotalBytes As Long = 16777216
    Public Const MaximumFiles As Integer = 32
    Public Const RetentionDays As Integer = 14
    Private ReadOnly _appRoot As String
    Private Shared ReadOnly OwnedName As New Regex("\Asii-errors-\d{8}-p\d+-[a-f0-9]{32}\.jsonl\z", RegexOptions.CultureInvariant)

    ' appRoot is supplied by the server host, never from a request.
    Public Sub New(ByVal appRoot As String)
        If String.IsNullOrWhiteSpace(appRoot) OrElse Not Regex.IsMatch(appRoot, "\A[A-Za-z]:[\\/]") OrElse appRoot.StartsWith("\\", StringComparison.Ordinal) Then Throw New ArgumentException("DIAGNOSTIC_ROOT_INVALID")
        _appRoot = Path.GetFullPath(appRoot).TrimEnd(Path.DirectorySeparatorChar) & Path.DirectorySeparatorChar
    End Sub

    Private Shared Function Regular(ByVal file As String) As Boolean
        Return (IO.File.GetAttributes(file) And FileAttributes.ReparsePoint) = 0
    End Function

    Private Shared Function CompleteLastLine(ByVal file As FileInfo) As Boolean
        If file.Length = 0 Then Return True
        Using stream As New FileStream(file.FullName, FileMode.Open, FileAccess.Read, FileShare.Read)
            stream.Seek(-1, SeekOrigin.End)
            Return stream.ReadByte() = 10
        End Using
    End Function

    Private Function DirectoryPath() As String
        Dim data = Path.Combine(_appRoot, "App_Data"), directory = Path.Combine(data, "SiiImportDiagnostics")
        Dim ancestor As String = _appRoot
        While Not String.IsNullOrEmpty(ancestor)
            If Not Regular(ancestor) Then Throw New IOException("DIAGNOSTIC_LINK_REJECTED")
            ancestor = Path.GetDirectoryName(ancestor.TrimEnd(Path.DirectorySeparatorChar))
        End While
        If IO.Directory.Exists(data) AndAlso Not Regular(data) Then Throw New IOException("DIAGNOSTIC_LINK_REJECTED")
        IO.Directory.CreateDirectory(data)
        If IO.Directory.Exists(directory) AndAlso Not Regular(directory) Then Throw New IOException("DIAGNOSTIC_LINK_REJECTED")
        IO.Directory.CreateDirectory(directory)
        Return directory
    End Function

    Public Function TryWrite(ByVal json As String) As Boolean Implements IImportDiagnosticSink.TryWrite
        Dim acquired As Boolean = False, gate As Mutex = Nothing
        Dim clock = Stopwatch.StartNew()
        Try
            If String.IsNullOrEmpty(json) OrElse json.IndexOfAny(New Char() {ChrW(13), ChrW(10)}) >= 0 Then Return False
            Dim bytes = New UTF8Encoding(False).GetBytes(json & vbLf)
            If bytes.Length - 1 > ImportExecutionDiagnostics.MaximumEventBytes Then Return False
            Dim key As String
            Using algorithm = SHA256.Create()
                key = BitConverter.ToString(algorithm.ComputeHash(Encoding.UTF8.GetBytes(_appRoot.ToUpperInvariant()))).Replace("-", "")
            End Using
            gate = New Mutex(False, "Local\Doc135SiiDiag-" & key)
            Try
                acquired = gate.WaitOne(50)
            Catch ex As AbandonedMutexException
                acquired = True
            End Try
            If Not acquired OrElse clock.ElapsedMilliseconds >= 100 Then Return False
            Dim directory = DirectoryPath(), now = DateTime.UtcNow
            Dim files As New List(Of FileInfo)()
            For Each file In IO.Directory.EnumerateFiles(directory, "sii-errors-*.jsonl", SearchOption.TopDirectoryOnly)
                If Not OwnedName.IsMatch(Path.GetFileName(file)) OrElse Not Regular(file) Then Continue For
                If clock.ElapsedMilliseconds >= 100 OrElse files.Count >= MaximumFiles + 1 Then Return False
                Dim info As New FileInfo(file)
                If info.LastWriteTimeUtc < now.AddDays(-RetentionDays) Then
                    info.Delete()
                Else
                    files.Add(info)
                End If
            Next
            files = files.OrderBy(Function(info) info.LastWriteTimeUtc).ToList()
            Dim prefix = "sii-errors-" & now.ToString("yyyyMMdd", CultureInfo.InvariantCulture) & "-p" & Process.GetCurrentProcess().Id.ToString(CultureInfo.InvariantCulture) & "-"
            Dim target = files.LastOrDefault(Function(info) info.Name.StartsWith(prefix, StringComparison.Ordinal) AndAlso info.Length + bytes.Length <= MaximumFileBytes AndAlso CompleteLastLine(info))
            Dim total = files.Sum(Function(info) info.Length)
            While files.Count > 0 AndAlso (total + bytes.Length > MaximumTotalBytes OrElse (target Is Nothing AndAlso files.Count >= MaximumFiles))
                If clock.ElapsedMilliseconds >= 100 Then Return False
                Dim oldest = files(0)
                If target IsNot Nothing AndAlso oldest.FullName = target.FullName Then target = Nothing
                total -= oldest.Length : oldest.Delete() : files.RemoveAt(0)
            End While
            If clock.ElapsedMilliseconds >= 100 Then Return False
            Dim destination = If(target Is Nothing, Path.Combine(directory, prefix & Guid.NewGuid().ToString("N") & ".jsonl"), target.FullName)
            If File.Exists(destination) AndAlso Not Regular(destination) Then Return False
            Using stream As New FileStream(destination, If(target Is Nothing, FileMode.CreateNew, FileMode.Append), FileAccess.Write, FileShare.Read)
                stream.Write(bytes, 0, bytes.Length)
            End Using
            Return True
        Catch
            Return False
        Finally
            If acquired Then
                Try
                    gate.ReleaseMutex()
                Catch
                End Try
            End If
            If gate IsNot Nothing Then gate.Dispose()
        End Try
    End Function
End Class
