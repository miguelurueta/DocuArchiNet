Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.IO
Imports Microsoft.Win32.SafeHandles

Public NotInheritable Partial Class AlmacenStagingImportacion
    'Sólo recibe un descriptor obtenido por el repositorio autorizado, nunca
    'una URL del visor ni una ruta suministrada por HTTP.
    Friend Shared Function AbrirOriginalDocumental(ruta As String, bytes As String, hash As String) As IGuardiaOriginalV2Importacion
        Dim cantidad As ULong
        If String.IsNullOrEmpty(ruta) OrElse Not ULong.TryParse(bytes, NumberStyles.None, CultureInfo.InvariantCulture, cantidad) OrElse cantidad < 5UL OrElse cantidad.ToString(CultureInfo.InvariantCulture) <> bytes OrElse Not ControlArchivoIndependienteImportacion.EsHash(hash) Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_DISPONIBLE")
        Dim entrada As FileStream = Nothing, directorios As List(Of SafeFileHandle) = Nothing
        Try
            If ruta.Length >= 260 OrElse Not String.Equals(Path.GetFullPath(ruta), ruta, StringComparison.OrdinalIgnoreCase) OrElse Not String.Equals(Path.GetExtension(ruta), ".pdf", StringComparison.OrdinalIgnoreCase) Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_DISPONIBLE")
            ExigirProveedorLocalV2(ruta)
            directorios = FijarDirectoriosV2(Path.GetDirectoryName(ruta))
            entrada = New FileStream(ruta, FileMode.Open, FileAccess.Read, FileShare.None, 4096, FileOptions.SequentialScan)
            ExigirRutaHandleV2(entrada.SafeFileHandle, ruta)
            Dim identidad = InformacionV2(entrada.SafeFileHandle, False)
            If CULng(entrada.Length) <> cantidad Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_COINCIDE")
            Dim cabecera(4) As Byte
            If entrada.Read(cabecera, 0, cabecera.Length) <> cabecera.Length OrElse System.Text.Encoding.ASCII.GetString(cabecera) <> "%PDF-" Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_COINCIDE")
            entrada.Position = 0
            If CopiarAcotado(entrada, Stream.Null, cantidad) <> hash Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_COINCIDE")
            entrada.Position = 0
            Dim prueba As New OriginalAlmacenamientoV2Importacion With {.ProveedorRef = HuellaStagingV2(New With {.protocolo = "DOC133_PDF_EXISTENTE_V1", .ruta = ruta, .directorio = IdentidadNativaV2(InformacionV2(directorios(directorios.Count - 1), True))}).Substring(0, 32), .NodoRef = EpocaStagingV2, .IdentidadFisicaHash = HuellaStagingV2(IdentidadNativaV2(identidad)), .ContenidoHash = hash, .Bytes = bytes}
            Dim guarda As New RetencionStagingV2(entrada, directorios, prueba, True, ruta, cantidad)
            entrada = Nothing : directorios = Nothing
            Return guarda
        Catch ex As IOException
            Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_DISPONIBLE")
        Catch ex As UnauthorizedAccessException
            Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_DISPONIBLE")
        Finally
            If entrada IsNot Nothing Then entrada.Dispose()
            If directorios IsNot Nothing Then
                For Each handle In directorios
                    handle.Dispose()
                Next
            End If
        End Try
    End Function
End Class

Friend NotInheritable Class GuardiaRestauracionDocumentoImportacion
    Implements IGuardiaRestauracionDocumentoImportacion
    Private ReadOnly _exclusion As IExclusionRetornoDocumentoImportacion
    Private _documento As IGuardiaOriginalV2Importacion
    Friend Sub New(exclusion As IExclusionRetornoDocumentoImportacion, documento As Func(Of IGuardiaOriginalV2Importacion))
        If exclusion Is Nothing OrElse documento Is Nothing Then Throw RestauracionDocumentoImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
        _exclusion = exclusion
        Try
            _documento = documento() : Validar()
        Catch
            Dispose() : Throw
        End Try
    End Sub
    Public ReadOnly Property PruebaHash As String Implements IGuardiaRestauracionDocumentoImportacion.PruebaHash
        Get
            Validar() : Return CorreccionNombreImportacion.Huella(New With {.exclusion = _exclusion.PruebaActualHash, .documento = _documento.Original})
        End Get
    End Property
    Public Sub Validar() Implements IGuardiaRestauracionDocumentoImportacion.Validar
        If _documento Is Nothing Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_DISPONIBLE")
        _exclusion.Validar() : _documento.Validar()
    End Sub
    Public Sub ConservarDurante(accion As Action) Implements IGuardiaRestauracionDocumentoImportacion.ConservarDurante
        _exclusion.ConservarDurante(Sub() _documento.ConservarDurante(accion))
    End Sub
    Public Sub Dispose() Implements IDisposable.Dispose
        Try
            If _documento IsNot Nothing Then _documento.Dispose()
        Finally
            _documento = Nothing : _exclusion.Dispose()
        End Try
    End Sub
End Class
