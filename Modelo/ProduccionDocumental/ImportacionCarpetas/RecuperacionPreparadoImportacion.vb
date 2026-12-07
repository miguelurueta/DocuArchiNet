Option Strict On
Imports System
Imports System.Text.RegularExpressions

Friend Interface IAlmacenStagingRecuperacionPreparadoImportacion
    Function AbrirGuardiaPreparado(contexto As ContextoImportacionCarpetas, documento As DocumentoAlmacenamientoV2Importacion) As IGuardiaPreparadoImportacion
End Interface

Friend Interface IGuardiaPreparadoImportacion
    Inherits IGuardiaOriginalV2Importacion
    ReadOnly Property ObservacionActual As OriginalAlmacenamientoV2Importacion
End Interface

Friend NotInheritable Class RecuperacionPreparadoImportacion
    Friend ReadOnly Guardia As Func(Of VistaRecuperacionDocumentoV2Importacion, DocumentoAlmacenamientoV2Importacion, IGuardiaPreparadoImportacion)
    Friend ReadOnly Guardar As Func(Of VistaRecuperacionDocumentoV2Importacion, ResultadoEfectoImportacion, IGuardiaPreparadoImportacion, ResultadoEfectoImportacion)
    Friend Sub New(abrir As Func(Of VistaRecuperacionDocumentoV2Importacion, DocumentoAlmacenamientoV2Importacion, IGuardiaPreparadoImportacion), persistir As Func(Of VistaRecuperacionDocumentoV2Importacion, ResultadoEfectoImportacion, IGuardiaPreparadoImportacion, ResultadoEfectoImportacion))
        If abrir Is Nothing OrElse persistir Is Nothing Then Throw New ArgumentNullException()
        Guardia = abrir : Guardar = persistir
    End Sub
End Class

Friend Class AuditoriaRecuperacionPreparadoImportacion
    Public Property Version As Integer
    Public Property Resultado As ResultadoEfectoImportacion
    Public Property CheckpointHash As String
    Public Property PruebaHistoricaHash As String
    Public Property PruebaActualHash As String
    Public Property ContextoHash As String
    Public Property SnapshotHash As String
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionArchivoAnterior As UInteger
End Class

Friend NotInheritable Class AuditoriaPreparadoImportacion
    Friend Const Accion As String = "RECUPERAR_PREPARADO_V1"
    Friend Shared Function Leer(texto As String) As AuditoriaRecuperacionPreparadoImportacion
        Dim a = PerfilImportacionJson.Leer(Of AuditoriaRecuperacionPreparadoImportacion)(texto)
        If a Is Nothing OrElse a.Version <> 1 OrElse a.Resultado Is Nothing OrElse a.RevisionLoteAnterior = 0 OrElse a.RevisionArchivoAnterior = 0 Then Throw Invalida()
        For Each hash In New String() {a.CheckpointHash, a.PruebaHistoricaHash, a.PruebaActualHash, a.ContextoHash, a.SnapshotHash}
            If Not Regex.IsMatch(If(hash, ""), "\A[0-9a-f]{64}\z") Then Throw Invalida()
        Next
        Dim r = a.Resultado
        If r.Estado <> "RECHAZADO" OrElse r.Codigo <> "EJECUCION_CERRADA_SIN_INVOCACION" OrElse r.DocumentoId IsNot Nothing OrElse r.InventarioId IsNot Nothing OrElse r.Expediente Is Nothing Then Throw Invalida()
        If PerfilImportacionJson.Escribir(a) <> texto Then Throw Invalida()
        Return a
    End Function
    Private Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("EVIDENCIA_DOCUMENTAL_V2_INVALIDA", "La evidencia de cierre no coincide con el protocolo.")
    End Function
End Class
