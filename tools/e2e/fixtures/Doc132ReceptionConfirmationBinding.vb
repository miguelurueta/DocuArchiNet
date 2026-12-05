Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.IO
Imports System.Text
Imports System.Web

'Sólo compilación de laboratorio: retiene una confirmación, no cambia SQL ni escritor.
Friend NotInheritable Class Doc132ReceptionConfirmationBinding
    Implements IDisposable
    Private Const Run As String = "__RUN__"
    Private Const Root As String = "__ROOT__"
    Private Const Name As String = "__NAME__"
    Private Const Content As String = "__CONTENT__"
    Private Const Bytes As String = "__BYTES__"
    Private Const Directory As String = "__DIRECTORY__"
    Private Const Expiry As String = "__EXPIRY__"
    Private Shared ReadOnly Slot As New Object()
    Private ReadOnly _attempt As String
    Private ReadOnly _http As HttpContext
    Private _calls As Integer, _withheld As Integer
    Private _verified As Boolean, _disposed As Boolean

    Private Sub New(c As ComandoAlmacenamientoCarpetas)
        _http = HttpContext.Current
        If _http Is Nothing OrElse _http.Items(Slot) IsNot Nothing Then Throw New InvalidOperationException("DOC132_RECEPTION_CONTEXT_CHANGED")
        _attempt = c.Intento.IntentoId
        Using f As New FileStream(Path.Combine(Directory, "fault.claim"), FileMode.CreateNew, FileAccess.Write, FileShare.None)
            Dim data = Encoding.UTF8.GetBytes(Run)
            f.Write(data, 0, data.Length) : f.Flush(True)
        End Using
        _http.Items(Slot) = Me
    End Sub

    Friend Shared Function Abrir(c As ComandoAlmacenamientoCarpetas, revision As UInteger) As Doc132ReceptionConfirmationBinding
        If c Is Nothing Then Throw New ArgumentNullException()
        If c.Raiz.NombreOriginal <> Root OrElse c.Archivo.NombreOriginal <> Name Then Return Nothing
        If c.EsVerificacion OrElse c.Contexto.UsuarioRef <> "141" OrElse c.Contexto.AmbitoRef <> "2" OrElse c.Contexto.NivelRef <> "7" OrElse c.Snapshot.PerfilId <> "35" OrElse c.Snapshot.VersionId <> "56" OrElse c.Raiz.RaizId <> "94" OrElse c.Raiz.ClienteRaizId <> "r1" OrElse c.Archivo.ClienteArchivoId <> "a1" OrElse c.Intento.LoteId <> "71" OrElse c.Archivo.ArchivoId <> "5157" OrElse c.Archivo.ContenidoHash <> Content OrElse c.Archivo.BytesRecibidos <> Bytes OrElse c.Archivo.BytesPrevistos <> Bytes OrElse c.NombreEfectivo <> Name OrElse c.TipologiaId <> "225" OrElse revision = 0 Then Throw New InvalidOperationException("DOC132_RECEPTION_SCOPE_CHANGED")
        If DateTime.UtcNow > DateTime.ParseExact(Expiry, "o", CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind) Then Throw New InvalidOperationException("DOC132_RECEPTION_EXPIRED")
        Return New Doc132ReceptionConfirmationBinding(c)
    End Function

    Friend Shared Function Verificar(c As ComandoAlmacenamientoCarpetas, original As Func(Of Boolean)) As Boolean
        Dim http = HttpContext.Current
        Dim active = If(http Is Nothing, Nothing, TryCast(http.Items(Slot), Doc132ReceptionConfirmationBinding))
        If active Is Nothing Then Return original()
        If active._disposed OrElse active._calls <> 0 OrElse c.Intento.LoteId <> "71" OrElse c.Archivo.ArchivoId <> "5157" OrElse c.Intento.IntentoId <> active._attempt Then Throw New InvalidOperationException("DOC132_RECEPTION_VERIFIER_CHANGED")
        active._calls += 1
        active._verified = original()
        If Not active._verified Then Throw New InvalidOperationException("DOC132_RECEPTION_PHYSICAL_NOT_VERIFIED")
        active._withheld += 1
        Return False
    End Function

    Public Sub Dispose() Implements IDisposable.Dispose
        If _disposed Then Return
        _disposed = True
        _http.Items.Remove(Slot)
        Dim data = Encoding.UTF8.GetBytes(PerfilImportacionJson.Escribir(New With {.windowId = Run, .loteId = "71", .archivoId = "5157", .intentoId = _attempt, .confirmacion = New With {.callbacks = _calls, .verificada = _verified, .retenidas = _withheld, .cerrado = True, .ocupado = False}}))
        Using f As New FileStream(Path.Combine(Directory, "fault-result.json"), FileMode.CreateNew, FileAccess.Write, FileShare.None)
            f.Write(data, 0, data.Length) : f.Flush(True)
        End Using
    End Sub
End Class
