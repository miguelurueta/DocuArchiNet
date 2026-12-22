Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.IO
Imports System.Text
Imports System.Text.RegularExpressions

'Canal privado del módulo: no modifica control, sesión, configuración ni resultado.
'Solo escribe campos técnicos de una lista cerrada; nunca Exception.ToString/Message.
Public NotInheritable Partial Class DiagnosticoOperacionImportacion
    Private Shared ReadOnly ExclusionDiagnosticoTecnico As New Object()
    Private Const MaximoArchivoTecnico As Integer = 262144

    Private Shared Sub RegistrarCanalTecnicoPrivado(ex As Exception, fase As String, operacionId As String, punto As String)
        Dim http = System.Web.HttpContext.Current
        If http Is Nothing Then Return
        Dim disponible As Boolean = False
        Try
            disponible = EscribirTecnicoPrivado(http.Server.MapPath("~/"), ex, fase, operacionId, punto)
        Catch
            'Incluso MapPath puede fallar: observar no concede ni revierte efectos.
        End Try
        http.Items("DOC136_CANAL_TECNICO") = If(disponible, "REGISTRADO", "NO_DISPONIBLE")
    End Sub

    Friend Shared Function EscribirTecnicoPrivado(raizAplicacion As String, ex As Exception, fase As String, operacionId As String, punto As String) As Boolean
        Try
            If ex Is Nothing OrElse operacionId Is Nothing OrElse Not Regex.IsMatch(operacionId, "\A[0-9a-f]{32}\z") Then Return False
            If String.IsNullOrWhiteSpace(raizAplicacion) OrElse Not Path.IsPathRooted(raizAplicacion) OrElse Not Directory.Exists(raizAplicacion) Then Return False
            Dim ahora = DateTime.UtcNow
            Dim causas As New List(Of Object)()
            Dim actual = ex
            For profundidad As Integer = 0 To 7
                If actual Is Nothing Then Exit For
                Dim mysql = TryCast(actual, MySql.Data.MySqlClient.MySqlException)
                Dim odbc = TryCast(actual, System.Data.Odbc.OdbcException)
                Dim nativo As Nullable(Of Integer) = Nothing
                If TypeOf actual Is IOException OrElse TypeOf actual Is UnauthorizedAccessException Then nativo = actual.HResult And &HFFFFI
                If mysql IsNot Nothing Then nativo = mysql.Number
                If odbc IsNot Nothing AndAlso odbc.Errors.Count > 0 Then nativo = odbc.Errors(0).NativeError
                causas.Add(New With {.tipo = TipoTecnicoSeguro(actual), .hresult = actual.HResult, .nativo = nativo})
                actual = actual.InnerException
            Next
            Dim rechazo = TryCast(ex, PerfilImportacionException)
            Dim codigo = If(rechazo Is Nothing, "ERROR_INTERNO", rechazo.Codigo)
            Dim registro = New With {.versionEsquema = 1, .ocurridoUtc = ahora.ToString("o", CultureInfo.InvariantCulture), .operacionId = operacionId,
                .fase = FaseSegura(fase), .punto = PuntoSeguro(punto), .version = GetType(DiagnosticoOperacionImportacion).Assembly.GetName().Version.ToString(),
                .codigo = CodigoSeguro(codigo), .causas = causas, .causasLimitadas = actual IsNot Nothing}
            Dim bytes = New UTF8Encoding(False).GetBytes(PerfilImportacionJson.Escribir(registro) & vbLf)
            If bytes.Length > 8192 Then Return False
            Dim carpeta = Path.Combine(Path.GetFullPath(raizAplicacion), "App_Data", "ImportacionCarpetas", "Diagnosticos", ahora.ToString("yyyyMMdd", CultureInfo.InvariantCulture))
            Dim archivo = Path.Combine(carpeta, "importacion-" & operacionId & ".jsonl")
            SyncLock ExclusionDiagnosticoTecnico
                ExigirRutaTecnicaSinEnlaces(carpeta)
                Directory.CreateDirectory(carpeta)
                ExigirRutaTecnicaSinEnlaces(carpeta)
                ExigirRutaTecnicaSinEnlaces(archivo)
                Using salida As New FileStream(archivo, FileMode.OpenOrCreate, FileAccess.Write, FileShare.Read)
                    If salida.Length > MaximoArchivoTecnico - bytes.Length Then Return False
                    salida.Seek(0, SeekOrigin.End)
                    salida.Write(bytes, 0, bytes.Length)
                    salida.Flush()
                End Using
            End SyncLock
            Return True
        Catch
            Return False
        End Try
    End Function

    Private Shared Function TipoTecnicoSeguro(ex As Exception) As String
        If TypeOf ex Is UnauthorizedAccessException Then Return "UnauthorizedAccessException"
        If TypeOf ex Is System.Security.SecurityException Then Return "SecurityException"
        If TypeOf ex Is FileNotFoundException Then Return "FileNotFoundException"
        If TypeOf ex Is DirectoryNotFoundException Then Return "DirectoryNotFoundException"
        If TypeOf ex Is PathTooLongException Then Return "PathTooLongException"
        If TypeOf ex Is IOException Then Return "IOException"
        If TypeOf ex Is TimeoutException Then Return "TimeoutException"
        If TypeOf ex Is MySql.Data.MySqlClient.MySqlException Then Return "MySqlException"
        If TypeOf ex Is System.Data.Odbc.OdbcException Then Return "OdbcException"
        If TypeOf ex Is PerfilImportacionException Then Return "PerfilImportacionException"
        Return "Exception"
    End Function

    Private Shared Sub ExigirRutaTecnicaSinEnlaces(ruta As String)
        Dim actual = Path.GetFullPath(ruta)
        Do While Not String.IsNullOrEmpty(actual)
            Try
                If (File.GetAttributes(actual) And FileAttributes.ReparsePoint) <> 0 Then Throw New IOException()
            Catch ex As FileNotFoundException
            Catch ex As DirectoryNotFoundException
            End Try
            actual = Path.GetDirectoryName(actual)
        Loop
    End Sub
End Class
