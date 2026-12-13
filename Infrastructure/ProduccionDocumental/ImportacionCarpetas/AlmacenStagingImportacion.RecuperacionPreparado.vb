Option Strict On
Option Compare Binary
Imports System

Public NotInheritable Partial Class AlmacenStagingImportacion
    Implements IAlmacenStagingRecuperacionPreparadoImportacion

    Private Function AbrirGuardiaPreparado(contexto As ContextoImportacionCarpetas, documento As DocumentoAlmacenamientoV2Importacion) As IGuardiaPreparadoImportacion Implements IAlmacenStagingRecuperacionPreparadoImportacion.AbrirGuardiaPreparado
        Dim copia = DocumentosAlmacenamientoV2Importacion.Leer(DocumentosAlmacenamientoV2Importacion.Escribir(documento))
        If copia.Fase <> "PREPARADO" OrElse copia.Autorizacion IsNot Nothing OrElse copia.Retorno IsNot Nothing Then Throw Conflicto()
        ValidarContextoGuardiaV2(contexto, copia)
        Dim actual = AbrirOriginalV2(contexto, copia.Inicio.Original, copia.Inicio.Original.NodoRef)
        Return New GuardiaPreparado(actual, copia.Inicio.Original)
    End Function

    Private NotInheritable Class GuardiaPreparado
        Implements IGuardiaPreparadoImportacion
        Private ReadOnly _actual As IGuardiaOriginalV2Importacion
        Private ReadOnly _historica As String
        Public Sub New(actual As IGuardiaOriginalV2Importacion, historica As OriginalAlmacenamientoV2Importacion)
            _actual = actual : _historica = PerfilImportacionJson.Escribir(historica)
        End Sub
        Public ReadOnly Property Original As OriginalAlmacenamientoV2Importacion Implements IRetencionOriginalV2Importacion.Original
            Get
                Validar()
                Return PerfilImportacionJson.Leer(Of OriginalAlmacenamientoV2Importacion)(_historica)
            End Get
        End Property
        Public ReadOnly Property ObservacionActual As OriginalAlmacenamientoV2Importacion Implements IGuardiaPreparadoImportacion.ObservacionActual
            Get
                Validar()
                Return _actual.Original
            End Get
        End Property
        Public Sub Validar() Implements IRetencionOriginalV2Importacion.Validar
            _actual.Validar()
        End Sub
        Public Sub ConservarDurante(operacion As Action) Implements IGuardiaOriginalV2Importacion.ConservarDurante
            _actual.ConservarDurante(operacion)
        End Sub
        Public Sub Dispose() Implements IDisposable.Dispose
            _actual.Dispose()
        End Sub
    End Class
End Class
