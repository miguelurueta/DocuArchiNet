Imports System
Imports System.Diagnostics

Public Interface IExternalServiceTelemetryFallback
    Sub Write(ByVal operation As String, ByVal correlationId As String, ByVal category As String, ByVal databaseCode As Integer)
End Interface

Public NotInheritable Class ExternalServiceTelemetryFallback
    Implements IExternalServiceTelemetryFallback
    Public Sub Write(ByVal operation As String, ByVal correlationId As String, ByVal category As String, ByVal databaseCode As Integer) Implements IExternalServiceTelemetryFallback.Write
        Dim message = "EXTERNAL_TELEMETRY_WRITE_FAILED; operation=" & Safe(operation) & "; correlation=" & Safe(correlationId) &
            "; category=" & Safe(category) & "; databaseCode=" & databaseCode.ToString(Globalization.CultureInfo.InvariantCulture)
        Try
            ' Application ya existe; no crear fuentes con privilegios en ejecución.
            If Not EventLog.SourceExists("Application") Then
                Trace.TraceWarning(message)
                Return
            End If
            EventLog.WriteEntry("Application", message, EventLogEntryType.Warning, 9601)
        Catch
            Try
                Trace.TraceWarning(message)
            Catch
                ' El diagnóstico de mejor esfuerzo no cambia el resultado funcional.
            End Try
        End Try
    End Sub
    Private Shared Function Safe(ByVal value As String) As String
        Dim candidate = If(value, String.Empty)
        If candidate.Length > 128 OrElse Not Text.RegularExpressions.Regex.IsMatch(candidate, "^[A-Za-z0-9_-]*$") Then Return "UNAVAILABLE"
        Return candidate
    End Function
End Class
