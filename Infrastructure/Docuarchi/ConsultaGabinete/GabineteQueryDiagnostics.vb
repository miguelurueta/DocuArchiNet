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

Public Interface IGabineteQueryDiagnosticSink
    Function TryWrite(json As String) As Boolean
End Interface

' Independent of the SII contract. Never serialize messages, SQL, parameters or searched values.
Public NotInheritable Class GabineteQueryDiagnostics
    Public Const MaximumEventBytes As Integer = 16384
    Private Const StageKey As String = "Doc135.GabineteDiagnosticStage"
    Private Sub New()
    End Sub

    Public Shared Function Stage(value As String) As String
        Select Case value
            Case "REQUEST", "AUTHORIZE", "METADATA", "CONNECTION", "COMMAND", "EXECUTE", "READ", "DISPOSE", "BUILD", "CURSOR", "PROJECT", "SERIALIZE", "BUDGET"
                Return value
            Case Else
                Return "UNKNOWN"
        End Select
    End Function

    Public Shared Function Mark(errorValue As Exception, stageValue As String) As Exception
        Try
            If errorValue IsNot Nothing AndAlso Not errorValue.Data.Contains(StageKey) Then errorValue.Data(StageKey) = Stage(stageValue)
        Catch
            ' Best effort only; the original exception remains authoritative.
        End Try
        Return errorValue
    End Function

    Public Shared Function AtStage(Of T)(stageValue As String, action As Func(Of T)) As T
        Try
            Return action()
        Catch ex As Exception
            Mark(ex, stageValue)
            Throw
        End Try
    End Function

    ' Nested ownership releases every outer resource and never masks a primary read failure.
    Public Shared Function WithResource(Of T As {Class, IDisposable}, TResult)(factory As Func(Of T), action As Func(Of T, TResult)) As TResult
        Dim resource = factory()
        Dim primary As Exception = Nothing
        Try
            Return action(resource)
        Catch ex As Exception
            primary = ex
            Throw
        Finally
            If resource IsNot Nothing Then
                Try
                    resource.Dispose()
                Catch ex As Exception
                    If primary Is Nothing Then
                        Mark(ex, "DISPOSE")
                        Throw
                    End If
                End Try
            End If
        End Try
    End Function

    Private Shared Function Symbol(value As String) As String
        Dim safe = Regex.Replace(If(value, ""), "[^A-Za-z0-9_.$+`<>-]", "_")
        Return safe.Substring(0, Math.Min(safe.Length, 160))
    End Function

    Private Shared Function TechnicalMessage(errorValue As Exception) As String
        Dim sql = TryCast(errorValue, MySqlException)
        If sql IsNot Nothing Then Return "MYSQL_" & sql.Number.ToString(CultureInfo.InvariantCulture)
        If TypeOf errorValue Is TimeoutException Then Return "TIMEOUT"
        If TypeOf errorValue Is UnauthorizedAccessException Then Return "ACCESS_DENIED"
        If TypeOf errorValue Is IOException Then Return "IO_ERROR"
        Dim known = TryCast(errorValue, GabineteQueryException)
        If known IsNot Nothing Then
            Select Case known.Code
                Case "GAB_QUERY_INVALID", "GAB_QUERY_FORBIDDEN", "GAB_QUERY_SESSION_EXPIRED", "GAB_QUERY_CURSOR_EXPIRED", "GAB_QUERY_TIMEOUT", "GAB_QUERY_INVALID_RESPONSE", "GAB_QUERY_UNAVAILABLE", "GAB_EXPORT_LIMIT", "GAB_EXPORT_BUSY", "GAB_EXPORT_EXPIRED", "GAB_EXPORT_UNAVAILABLE"
                    Return known.Code
            End Select
        End If
        Return "DETAIL_REDACTED"
    End Function

    Public Shared Function Serialize(operation As String, reference As String, stageValue As String, elapsedMs As Long, errorValue As Exception) As String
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
            Dim sql = TryCast(current, MySqlException)
            If sql IsNot Nothing Then entry.Add("MySqlNumber", sql.Number)
            exceptions.Add(entry) : current = current.InnerException
        End While
        Dim allowedOperation = If(operation = "Query" OrElse operation = "Suggestions" OrElse operation = "ReadRequest", operation, "UNKNOWN")
        Dim record As New Dictionary(Of String, Object) From {
            {"Version", 1}, {"Utc", DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture)}, {"Operation", allowedOperation},
            {"Reference", If(Regex.IsMatch(If(reference, ""), "\A[A-Za-z0-9_.:-]{1,128}\z"), reference, "INVALID")},
            {"Stage", effectiveStage}, {"ElapsedMs", Math.Max(0L, elapsedMs)}, {"Exceptions", exceptions}, {"Truncated", current IsNot Nothing}}
        Dim json = JsonConvert.SerializeObject(record)
        While Encoding.UTF8.GetByteCount(json) > MaximumEventBytes AndAlso exceptions.Count > 0
            exceptions.RemoveAt(exceptions.Count - 1) : record("Truncated") = True
            json = JsonConvert.SerializeObject(record)
        End While
        Return json
    End Function

    Public Shared Function TryRecord(operation As String, reference As String, stageValue As String, elapsedMs As Long, errorValue As Exception, Optional sink As IGabineteQueryDiagnosticSink = Nothing) As Boolean
        Try
            If sink Is Nothing Then sink = New GabineteQueryDiagnosticFileSink(System.Web.HttpRuntime.AppDomainAppPath)
            Return sink.TryWrite(Serialize(operation, reference, stageValue, elapsedMs, errorValue))
        Catch
            Return False
        End Try
    End Function
End Class

Public NotInheritable Class GabineteQueryDiagnosticFileSink
    Implements IGabineteQueryDiagnosticSink
    Public Const MaximumFileBytes As Long = 1048576
    Public Const MaximumTotalBytes As Long = 16777216
    Public Const MaximumFiles As Integer = 32
    Public Const RetentionDays As Integer = 14
    Private ReadOnly _appRoot As String
    Private Shared ReadOnly OwnedName As New Regex("\Agab-errors-\d{8}-p\d+-[a-f0-9]{32}\.jsonl\z", RegexOptions.CultureInvariant)

    ' appRoot is supplied by the server host, never from a request.
    Public Sub New(ByVal appRoot As String)
        If String.IsNullOrWhiteSpace(appRoot) OrElse Not Regex.IsMatch(appRoot, "\A[A-Za-z]:[\\/]") OrElse appRoot.StartsWith("\\", StringComparison.Ordinal) Then Throw New ArgumentException("GAB_DIAGNOSTIC_ROOT_INVALID")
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
        Dim data = Path.Combine(_appRoot, "App_Data"), directory = Path.Combine(data, "GabineteQueryDiagnostics")
        Dim ancestor As String = _appRoot
        While Not String.IsNullOrEmpty(ancestor)
            If Not Regular(ancestor) Then Throw New IOException("GAB_DIAGNOSTIC_LINK_REJECTED")
            ancestor = Path.GetDirectoryName(ancestor.TrimEnd(Path.DirectorySeparatorChar))
        End While
        If IO.Directory.Exists(data) AndAlso Not Regular(data) Then Throw New IOException("GAB_DIAGNOSTIC_LINK_REJECTED")
        IO.Directory.CreateDirectory(data)
        If IO.Directory.Exists(directory) AndAlso Not Regular(directory) Then Throw New IOException("GAB_DIAGNOSTIC_LINK_REJECTED")
        IO.Directory.CreateDirectory(directory)
        Return directory
    End Function

    Public Function TryWrite(ByVal json As String) As Boolean Implements IGabineteQueryDiagnosticSink.TryWrite
        Dim acquired As Boolean = False, gate As Mutex = Nothing
        Dim clock = Stopwatch.StartNew()
        Try
            If String.IsNullOrEmpty(json) OrElse json.IndexOfAny(New Char() {ChrW(13), ChrW(10)}) >= 0 Then Return False
            Dim bytes = New UTF8Encoding(False).GetBytes(json & vbLf)
            If bytes.Length - 1 > GabineteQueryDiagnostics.MaximumEventBytes Then Return False
            Dim key As String
            Using algorithm = SHA256.Create()
                key = BitConverter.ToString(algorithm.ComputeHash(Encoding.UTF8.GetBytes(_appRoot.ToUpperInvariant()))).Replace("-", "")
            End Using
            gate = New Mutex(False, "Local\Doc135GabDiag-" & key)
            Try
                acquired = gate.WaitOne(50)
            Catch ex As AbandonedMutexException
                acquired = True
            End Try
            If Not acquired OrElse clock.ElapsedMilliseconds >= 100 Then Return False
            Dim directory = DirectoryPath(), now = DateTime.UtcNow
            Dim files As New List(Of FileInfo)()
            For Each file In IO.Directory.EnumerateFiles(directory, "gab-errors-*.jsonl", SearchOption.TopDirectoryOnly)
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
            Dim prefix = "gab-errors-" & now.ToString("yyyyMMdd", CultureInfo.InvariantCulture) & "-p" & Process.GetCurrentProcess().Id.ToString(CultureInfo.InvariantCulture) & "-"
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
