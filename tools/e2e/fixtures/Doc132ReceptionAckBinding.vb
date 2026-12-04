Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.IO
Imports System.Linq
Imports System.Text

'Sólo overlay de laboratorio; nunca incluir en el vbproj productivo.
'El decorador DOC118 ejecuta el puerto nativo y valida su acuse antes de perderlo.
Friend NotInheritable Class Doc132ReceptionAckBinding
    Implements IDisposable
    Private Const Run As String = "__RUN__"
    Private Const Root As String = "__ROOT__"
    Private Const Name As String = "__NAME__"
    Private Const Content As String = "__CONTENT__"
    Private Const Bytes As String = "__BYTES__"
    Private Const Directory As String = "__DIRECTORY__"
    Private Const Expiry As String = "__EXPIRY__"
    Private ReadOnly _control As Doc118PerdidaAcuseV2
    Private ReadOnly _lot As String, _file As String, _attempt As String
    Private _disposed As Boolean

    Private Sub New(c As ComandoAlmacenamientoCarpetas, revision As UInteger)
        _control = New Doc118PerdidaAcuseV2("DOC118-V2-" & Run, "OBSERVAR", c, revision)
        _lot = c.Intento.LoteId : _file = c.Archivo.ArchivoId : _attempt = c.Intento.IntentoId
        'Claim durable de un solo uso, adquirido antes del primer callback/escritor.
        Using f As New FileStream(Path.Combine(Directory, "fault.claim"), FileMode.CreateNew, FileAccess.Write, FileShare.None)
            Dim data = Encoding.UTF8.GetBytes(Run)
            f.Write(data, 0, data.Length) : f.Flush(True)
        End Using
    End Sub

    Friend Shared Function Abrir(c As ComandoAlmacenamientoCarpetas, revision As UInteger) As Doc132ReceptionAckBinding
        If c Is Nothing Then Throw New ArgumentNullException()
        If c.Raiz.NombreOriginal <> Root OrElse c.Archivo.NombreOriginal <> Name Then Return Nothing
        If c.EsVerificacion OrElse c.Contexto.UsuarioRef <> "141" OrElse c.Contexto.AmbitoRef <> "2" OrElse c.Contexto.NivelRef <> "7" OrElse c.Snapshot.PerfilId <> "35" OrElse c.Snapshot.VersionId <> "56" OrElse c.Raiz.ClienteRaizId <> "r1" OrElse c.Archivo.ClienteArchivoId <> "a1" OrElse c.Archivo.ContenidoHash <> Content OrElse c.Archivo.BytesRecibidos <> Bytes OrElse c.Archivo.BytesPrevistos <> Bytes OrElse c.NombreEfectivo <> Name OrElse c.TipologiaId <> "225" OrElse {"68", "70"}.Contains(c.Intento.LoteId) OrElse {"4134", "4135", "5156"}.Contains(c.Archivo.ArchivoId) Then Throw New InvalidOperationException("DOC132_RECEPTION_SCOPE_CHANGED")
        If DateTime.UtcNow > DateTime.ParseExact(Expiry, "o", CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind) Then Throw New InvalidOperationException("DOC132_RECEPTION_EXPIRED")
        Return New Doc132ReceptionAckBinding(c, revision)
    End Function

    Friend Function Decorar(p As PersistenciaDocumentoV2Importacion) As PersistenciaDocumentoV2Importacion
        Return _control.Decorar(p)
    End Function

    Public Sub Dispose() Implements IDisposable.Dispose
        If _disposed Then Return
        _disposed = True
        _control.Dispose()
        Dim data = Encoding.UTF8.GetBytes(PerfilImportacionJson.Escribir(New With {.windowId = Run, .loteId = _lot, .archivoId = _file, .intentoId = _attempt, .acuse = _control.Observacion()}))
        Using f As New FileStream(Path.Combine(Directory, "fault-result.json"), FileMode.CreateNew, FileAccess.Write, FileShare.None)
            f.Write(data, 0, data.Length) : f.Flush(True)
        End Using
    End Sub
End Class
