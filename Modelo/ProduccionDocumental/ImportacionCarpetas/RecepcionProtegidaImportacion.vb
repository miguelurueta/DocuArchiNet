Option Strict On
Option Compare Binary
Imports System
Imports System.IO

'Evidencia física transitoria. No autoriza por sí sola una transición de control.
Public Enum ClaseTemporalRecepcionImportacion
    NO_COMPROBADO = 0
    AUSENTE = 1
    PARCIAL = 2
    COMPLETO_VERIFICADO = 3
    AMBIGUO = 4
    OCUPADO = 5
End Enum

Public NotInheritable Class PruebaTemporalRecepcionImportacion
    Public ReadOnly Property Clase As ClaseTemporalRecepcionImportacion
    Private ReadOnly _recepcion As RecepcionVerificadaImportacion
    Friend Sub New(clase As ClaseTemporalRecepcionImportacion, Optional recepcion As RecepcionVerificadaImportacion = Nothing)
        Me.Clase = clase
        If recepcion IsNot Nothing Then _recepcion = New RecepcionVerificadaImportacion With {.StagingRef = recepcion.StagingRef, .BytesRecibidos = recepcion.BytesRecibidos, .ContenidoHash = recepcion.ContenidoHash}
    End Sub
    <Newtonsoft.Json.JsonIgnore>
    Public ReadOnly Property Recepcion As RecepcionVerificadaImportacion
        Get
            If _recepcion Is Nothing Then Return Nothing
            Return New RecepcionVerificadaImportacion With {.StagingRef = _recepcion.StagingRef, .BytesRecibidos = _recepcion.BytesRecibidos, .ContenidoHash = _recepcion.ContenidoHash}
        End Get
    End Property
End Class

'Puerto aditivo: los consumidores anteriores de IAlmacenStaging no cambian.
Public Interface IAlmacenRecepcionProtegidaImportacion
    'Observación sin crear carpetas/lock. Una decisión posterior debe repetirla bajo exclusión.
    Function ConsultarTemporalRecepcion(contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas) As PruebaTemporalRecepcionImportacion
    Function AbrirExclusionRecepcion(contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas) As IExclusionRecepcionImportacion
End Interface

Public Interface IExclusionRecepcionImportacion
    Inherits IDisposable
    Sub Validar()
    Sub ValidarPrueba(contexto As ContextoImportacionCarpetas, intento As IntentoImportacionCarpetas, prueba As PruebaTemporalRecepcionImportacion)
    Function Examinar() As PruebaTemporalRecepcionImportacion
    'El coordinador debe comprobar la reclamación vigente dentro de esta exclusión.
    Function Recibir(contenido As Stream, bytesPrevistos As String, comprobarReclamacion As Action) As RecepcionVerificadaImportacion
    Function Verificar() As RecepcionVerificadaImportacion
    Function VerificarReenvio(contenido As Stream) As RecepcionVerificadaImportacion
End Interface

Public Interface IReclamacionRecepcionProtegidaRepository
    'Solo se llama con la exclusión física conservada; no espera por ella en SQL.
    Sub ComprobarReclamacionRecepcion(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String, intentoId As String, token As String, revisionArchivo As UInteger)
End Interface

Public NotInheritable Class ProtocoloRecepcionProtegidaImportacion
    Public Const PrefijoEjecutor As String = "WEB_R1_"
    Public Const CodigoInicio As String = "RECEPCION_ESCRITOR_V1"
    Private Sub New()
    End Sub
    Public Shared Function EsCompatible(intento As IntentoImportacionCarpetas) As Boolean
        Return intento IsNot Nothing AndAlso intento.Fase = "RECEPCION" AndAlso System.Text.RegularExpressions.Regex.IsMatch(If(intento.EjecutorRef, ""), "\AWEB_R1_[0-9a-f]{32}\z")
    End Function
End Class
