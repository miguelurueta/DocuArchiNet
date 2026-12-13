Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.IO
Imports System.Security.Cryptography
Imports System.Text
Imports System.Web

'Generated laboratory overlay only; never included in the product project.
Friend NotInheritable Class Doc133RestorationFixtureBinding
    Implements IDisposable
    Private Const Window As String = "__WINDOW__"
    Private Const FixtureRoot As String = "__ROOT__"
    Private Const RuntimeRoot As String = "__RUNTIME__"
    Private Const ExpectedName As String = "DOC111 Órdenes 0007.pdf"
    Private Const FaultName As String = "DOC133 Diferencia controlada.pdf"
    Private Const ContentHash As String = "a5f1924afbae4bd631de893c49a56d9f09219075113e6da2ec983602cff84c6c"
    Private Const ExpiresUtc As String = "__EXPIRY__"

    Private ReadOnly _ruta As String
    Private ReadOnly _carpeta As String
    Private _retenido As FileStream
    Private _payloadCreado As Boolean
    Private _disposed As Boolean

    Private Sub New(ruta As String, Optional carpeta As String = Nothing, Optional retenido As FileStream = Nothing)
        _ruta = ruta : _carpeta = carpeta : _retenido = retenido
    End Sub

    Friend ReadOnly Property Ruta As String
        Get
            Return _ruta
        End Get
    End Property

    Friend Shared Function Abrir(c As ComandoAlmacenamientoCarpetas, copia As String) As Doc133RestorationFixtureBinding
        Return Seleccionar(c, copia, HttpRuntime.AppDomainAppPath, DateTime.UtcNow)
    End Function

    Friend Shared Function Seleccionar(c As ComandoAlmacenamientoCarpetas, copia As String, appRoot As String, instant As DateTime) As Doc133RestorationFixtureBinding
        If c Is Nothing Then Throw New InvalidOperationException("DOC133_FIXTURE_COMMAND_REQUIRED")
        If c.Raiz.NombreOriginal <> FixtureRoot OrElse c.Archivo.NombreOriginal <> ExpectedName Then Return New Doc133RestorationFixtureBinding(copia)
        If c.EsVerificacion OrElse c.Contexto.UsuarioRef <> "141" OrElse c.Contexto.AmbitoRef <> "2" OrElse c.Contexto.NivelRef <> "7" OrElse Not c.Contexto.PuedeImportar OrElse c.Snapshot.PerfilId <> "24" OrElse c.Snapshot.VersionId <> "38" OrElse c.Raiz.ClienteRaizId <> "r1" OrElse c.Archivo.ClienteArchivoId <> "a1" OrElse c.NombreEfectivo <> ExpectedName OrElse c.Archivo.ContenidoHash <> ContentHash OrElse c.Archivo.BytesRecibidos <> "677" OrElse c.Archivo.BytesPrevistos <> "677" Then Throw New InvalidOperationException("DOC133_FIXTURE_SCOPE_CHANGED")
        If instant.Kind <> DateTimeKind.Utc OrElse instant > DateTime.ParseExact(ExpiresUtc, "o", CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind) Then Throw New InvalidOperationException("DOC133_FIXTURE_EXPIRED")
        If String.IsNullOrEmpty(appRoot) OrElse Not String.Equals(Path.GetFullPath(appRoot).TrimEnd(Path.DirectorySeparatorChar), RuntimeRoot, StringComparison.OrdinalIgnoreCase) Then Throw New InvalidOperationException("DOC133_FIXTURE_RUNTIME_CHANGED")
        For Each value In New String() {c.Intento.LoteId, c.Raiz.RaizId, c.Archivo.ArchivoId, c.Intento.IntentoId}
            Dim parsed As UInteger
            If Not UInteger.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, parsed) OrElse parsed = 0 Then Throw New InvalidOperationException("DOC133_FIXTURE_IDENTITY_CHANGED")
        Next
        If String.IsNullOrEmpty(copia) OrElse Not Path.IsPathRooted(copia) OrElse copia <> Path.GetFullPath(copia) OrElse Path.GetFileName(copia) <> ExpectedName Then Throw New InvalidOperationException("DOC133_FIXTURE_COPY_CHANGED")
        Dim work = Path.GetDirectoryName(copia), owner As Guid
        If Path.GetDirectoryName(work) <> Path.Combine(RuntimeRoot, "App_Data", "ICWork") OrElse Not Guid.TryParseExact(Path.GetFileName(work), "N", owner) Then Throw New InvalidOperationException("DOC133_FIXTURE_COPY_CHANGED")
        SinEnlaces(copia)
        Dim marker = Path.Combine(RuntimeRoot, "App_Data", "DOC133RestorationFixture")
        System.IO.Directory.CreateDirectory(marker)
        SinEnlaces(marker)
        Dim folder = Path.Combine(marker, Guid.NewGuid().ToString("N")), payload = Path.Combine(folder, FaultName)
        Dim lease As Doc133RestorationFixtureBinding = Nothing
        Try
            Using source As New FileStream(copia, FileMode.Open, FileAccess.Read, FileShare.Read)
                VerificarBytes(source)
                Using claim As New FileStream(Path.Combine(marker, "fault.claim.json"), FileMode.CreateNew, FileAccess.Write, FileShare.None)
                    If Directory.Exists(folder) OrElse File.Exists(folder) Then Throw New IOException("DOC133_FIXTURE_FOLDER_EXISTS")
                    Directory.CreateDirectory(folder) : SinEnlaces(folder)
                    lease = New Doc133RestorationFixtureBinding(payload, folder)
                    Using output As New FileStream(payload, FileMode.CreateNew, FileAccess.Write, FileShare.None)
                        lease._payloadCreado = True
                        source.CopyTo(output) : output.Flush(True)
                    End Using
                    lease._retenido = New FileStream(payload, FileMode.Open, FileAccess.Read, FileShare.Read Or FileShare.Delete)
                    VerificarBytes(lease._retenido)
                    Dim body = Encoding.UTF8.GetBytes(PerfilImportacionJson.Escribir(New With {.version = 1, .windowId = Window, .loteId = c.Intento.LoteId, .raizId = c.Raiz.RaizId, .archivoId = c.Archivo.ArchivoId, .intentoId = c.Intento.IntentoId, .status = "ARGUMENT_SELECTED", .writerCompleted = False, .argumentType = "RutaArchivoAlmacenar", .copySha256 = ContentHash}))
                    claim.Write(body, 0, body.Length) : claim.Flush(True)
                End Using
            End Using
            Return lease
        Catch
            If lease IsNot Nothing Then lease.Dispose()
            Throw
        End Try
    End Function

    Private Shared Sub VerificarBytes(stream As FileStream)
        Using hash = SHA256.Create()
            If stream.Length <> 677 OrElse BitConverter.ToString(hash.ComputeHash(stream)).Replace("-", "").ToLowerInvariant() <> ContentHash Then Throw New InvalidOperationException("DOC133_FIXTURE_COPY_CHANGED")
        End Using
        stream.Position = 0
    End Sub

    Private Shared Sub SinEnlaces(item As String)
        Dim current = Path.GetFullPath(item), stopAt = Path.GetDirectoryName(Path.GetDirectoryName(RuntimeRoot))
        If Not current.StartsWith(RuntimeRoot & Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) Then Throw New InvalidOperationException("DOC133_FIXTURE_COPY_CHANGED")
        Do
            If (File.GetAttributes(current) And FileAttributes.ReparsePoint) <> 0 Then Throw New InvalidOperationException("DOC133_FIXTURE_REPARSE_PATH")
            If String.Equals(current, stopAt, StringComparison.OrdinalIgnoreCase) Then Exit Do
            current = Path.GetDirectoryName(current)
        Loop
    End Sub

    Public Sub Dispose() Implements IDisposable.Dispose
        If _disposed Then Return
        _disposed = True
        If _retenido IsNot Nothing Then _retenido.Dispose()
        If _carpeta Is Nothing Then Return
        If Directory.Exists(_carpeta) Then
            SinEnlaces(_carpeta)
            If _payloadCreado AndAlso File.Exists(_ruta) Then
                SinEnlaces(_ruta) : File.Delete(_ruta)
            End If
            Directory.Delete(_carpeta, False)
        End If
    End Sub
End Class
