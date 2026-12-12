Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.IO
Imports System.Text
Imports System.Web

'Generated laboratory overlay only; never included in the product project.
Friend NotInheritable Class Doc133RestorationFixtureBinding
    Private Const Window As String = "__WINDOW__"
    Private Const FixtureRoot As String = "__ROOT__"
    Private Const RuntimeRoot As String = "__RUNTIME__"
    Private Const ExpectedName As String = "DOC111 Órdenes 0007.pdf"
    Private Const FaultName As String = "DOC133 Diferencia controlada.pdf"
    Private Const ContentHash As String = "a5f1924afbae4bd631de893c49a56d9f09219075113e6da2ec983602cff84c6c"
    Private Const ExpiresUtc As String = "__EXPIRY__"

    Friend Shared Function NombreDocumento(c As ComandoAlmacenamientoCarpetas) As String
        Return Seleccionar(c, HttpRuntime.AppDomainAppPath, DateTime.UtcNow)
    End Function

    Friend Shared Function Seleccionar(c As ComandoAlmacenamientoCarpetas, appRoot As String, instant As DateTime) As String
        If c Is Nothing Then Throw New InvalidOperationException("DOC133_FIXTURE_COMMAND_REQUIRED")
        If c.Raiz.NombreOriginal <> FixtureRoot OrElse c.Archivo.NombreOriginal <> ExpectedName Then Return c.NombreEfectivo
        If c.EsVerificacion OrElse c.Contexto.UsuarioRef <> "141" OrElse c.Contexto.AmbitoRef <> "2" OrElse c.Contexto.NivelRef <> "7" OrElse Not c.Contexto.PuedeImportar OrElse c.Snapshot.PerfilId <> "24" OrElse c.Snapshot.VersionId <> "38" OrElse c.Raiz.ClienteRaizId <> "r1" OrElse c.Archivo.ClienteArchivoId <> "a1" OrElse c.NombreEfectivo <> ExpectedName OrElse c.Archivo.ContenidoHash <> ContentHash OrElse c.Archivo.BytesRecibidos <> "677" OrElse c.Archivo.BytesPrevistos <> "677" Then Throw New InvalidOperationException("DOC133_FIXTURE_SCOPE_CHANGED")
        If instant.Kind <> DateTimeKind.Utc OrElse instant > DateTime.ParseExact(ExpiresUtc, "o", CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind) Then Throw New InvalidOperationException("DOC133_FIXTURE_EXPIRED")
        If String.IsNullOrEmpty(appRoot) OrElse Not String.Equals(Path.GetFullPath(appRoot).TrimEnd(Path.DirectorySeparatorChar), RuntimeRoot, StringComparison.OrdinalIgnoreCase) Then Throw New InvalidOperationException("DOC133_FIXTURE_RUNTIME_CHANGED")
        For Each value In New String() {c.Intento.LoteId, c.Raiz.RaizId, c.Archivo.ArchivoId, c.Intento.IntentoId}
            Dim parsed As UInteger
            If Not UInteger.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, parsed) OrElse parsed = 0 Then Throw New InvalidOperationException("DOC133_FIXTURE_IDENTITY_CHANGED")
        Next
        Dim parent = Path.GetDirectoryName(RuntimeRoot)
        Dim marker = Path.Combine(RuntimeRoot, "App_Data", "DOC133RestorationFixture")
        For Each item In New String() {Path.GetDirectoryName(parent), parent, RuntimeRoot, Path.Combine(RuntimeRoot, "App_Data")}
            If (File.GetAttributes(item) And FileAttributes.ReparsePoint) <> 0 Then Throw New InvalidOperationException("DOC133_FIXTURE_REPARSE_PATH")
        Next
        System.IO.Directory.CreateDirectory(marker)
        If (File.GetAttributes(marker) And FileAttributes.ReparsePoint) <> 0 Then Throw New InvalidOperationException("DOC133_FIXTURE_REPARSE_PATH")
        Dim body = Encoding.UTF8.GetBytes(PerfilImportacionJson.Escribir(New With {.version = 1, .windowId = Window, .loteId = c.Intento.LoteId, .raizId = c.Raiz.RaizId, .archivoId = c.Archivo.ArchivoId, .intentoId = c.Intento.IntentoId, .status = "ARGUMENT_SELECTED", .writerCompleted = False}))
        Using claim As New FileStream(Path.Combine(marker, "fault.claim.json"), FileMode.CreateNew, FileAccess.Write, FileShare.None)
            claim.Write(body, 0, body.Length) : claim.Flush(True)
        End Using
        Return FaultName
    End Function
End Class
