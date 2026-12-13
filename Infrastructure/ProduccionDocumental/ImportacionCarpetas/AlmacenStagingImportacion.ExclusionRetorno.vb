Option Strict On
Option Compare Binary
Imports System

Friend Interface IExclusionRetornoDocumentoImportacion
    Inherits IDisposable
    ReadOnly Property PruebaActualHash As String
    Sub Validar()
    Sub ConservarDurante(operacion As Action)
End Interface

Public NotInheritable Partial Class AlmacenStagingImportacion
    'Puerto distinto de recuperación: excluye un ejecutor sobre el objeto NTFS
    'original acreditado; no concede una autorización ni confirma documentos.
    Friend Function AbrirExclusionRetorno(contexto As ContextoImportacionCarpetas, documento As DocumentoAlmacenamientoV2Importacion) As IExclusionRetornoDocumentoImportacion
        Return AbrirExclusionRetornoNucleo(contexto, documento, False)
    End Function
    Friend Function AbrirExclusionRestauracion(contexto As ContextoImportacionCarpetas, documento As DocumentoAlmacenamientoV2Importacion) As IExclusionRetornoDocumentoImportacion
        Return AbrirExclusionRetornoNucleo(contexto, documento, True)
    End Function
    Private Function AbrirExclusionRetornoNucleo(contexto As ContextoImportacionCarpetas, documento As DocumentoAlmacenamientoV2Importacion, restauracion As Boolean) As IExclusionRetornoDocumentoImportacion
        Dim copia = DocumentosAlmacenamientoV2Importacion.Leer(DocumentosAlmacenamientoV2Importacion.Escribir(documento))
        If copia.Fase <> "RETORNO_OBSERVADO" OrElse copia.Retorno Is Nothing OrElse Not (copia.Retorno.Estado = "CONFIRMADO" OrElse (restauracion AndAlso copia.Retorno.Estado = "INCIERTO")) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(copia.Retorno.DocumentoId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(copia.Retorno.InventarioId) Then Throw Conflicto()
        ValidarContextoGuardiaV2(contexto, copia)
        If _archivo.Resultado Is Nothing OrElse _archivo.Resultado.Estado <> "INCIERTO" OrElse _archivo.Resultado.DocumentoId <> copia.Retorno.DocumentoId OrElse _archivo.Resultado.InventarioId <> copia.Retorno.InventarioId Then Throw Conflicto()
        Return New ExclusionRetorno(AbrirOriginalV2(contexto, copia.Inicio.Original, copia.Inicio.Original.NodoRef, permitirRetornoIncierto:=True))
    End Function

    Private NotInheritable Class ExclusionRetorno
        Implements IExclusionRetornoDocumentoImportacion
        Private ReadOnly _actual As IGuardiaOriginalV2Importacion
        Public Sub New(actual As IGuardiaOriginalV2Importacion)
            _actual = actual
        End Sub
        Public ReadOnly Property PruebaActualHash As String Implements IExclusionRetornoDocumentoImportacion.PruebaActualHash
            Get
                Validar()
                Return CorreccionNombreImportacion.Huella(_actual.Original)
            End Get
        End Property
        Public Sub Validar() Implements IExclusionRetornoDocumentoImportacion.Validar
            _actual.Validar()
        End Sub
        Public Sub ConservarDurante(operacion As Action) Implements IExclusionRetornoDocumentoImportacion.ConservarDurante
            _actual.ConservarDurante(operacion)
        End Sub
        Public Sub Dispose() Implements IDisposable.Dispose
            _actual.Dispose()
        End Sub
    End Class
End Class
