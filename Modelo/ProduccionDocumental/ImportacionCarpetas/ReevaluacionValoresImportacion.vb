Option Strict On
Option Compare Binary
Imports System
Imports System.Linq

Public Class VistaReevaluacionValoresImportacion
    Public Property Valores As VistaValoresImportacion
    Public Property HistorialSinInicio As Boolean
End Class

Public NotInheritable Class ReevaluacionValoresImportacion
    Public Const Evento As String = "REEVALUAR_VALORES"
    Private Sub New()
    End Sub

    Public Shared Sub ValidarConsulta(s As ConsultarReevaluacionValoresSolicitud)
        If s Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.archivoId) Then Throw Invalida()
    End Sub

    Public Shared Sub ValidarOperacion(s As ReevaluarValoresArchivoSolicitud)
        ValidarConsulta(s)
        If s.revisionLoteEsperada = 0UI OrElse s.revisionLoteEsperada >= UInteger.MaxValue - 2UI OrElse s.revisionArchivoEsperada = 0UI OrElse s.revisionArchivoEsperada >= UInteger.MaxValue - 1UI OrElse Not RecuperacionRecepcionImportacion.ClaveValida(s.claveOperacion) Then Throw Invalida()
    End Sub

    Public Shared Function EsRechazoDeValores(a As ArchivoImportacionCarpetas) As Boolean
        Return a IsNot Nothing AndAlso a.EstadoEfecto = "RECHAZADO" AndAlso a.Resultado IsNot Nothing AndAlso a.Resultado.Estado = "RECHAZADO" AndAlso a.Resultado.Codigo = "VALORES_INCOMPATIBLES" AndAlso a.Resultado.DocumentoId Is Nothing AndAlso a.Resultado.InventarioId Is Nothing AndAlso a.Resultado.Recepcion Is Nothing AndAlso a.Resultado.GabineteId Is Nothing AndAlso a.Resultado.Creacion Is Nothing
    End Function

    Public Shared Function Motivo(v As VistaReevaluacionValoresImportacion) As String
        If v Is Nothing OrElse v.Valores Is Nothing OrElse v.Valores.Lote Is Nothing OrElse v.Valores.Raiz Is Nothing OrElse v.Valores.Archivo Is Nothing Then Return "EVIDENCIA_INSUFICIENTE"
        Dim l = v.Valores.Lote, r = v.Valores.Raiz, a = v.Valores.Archivo
        If l.DetencionSolicitada OrElse l.Estado = "DETENIDO" Then Return "LOTE_DETENIDO"
        If Not ({"EN_CURSO"}.Contains(l.Estado) OrElse (l.ControlArchivos IsNot Nothing AndAlso {"PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(l.Estado))) Then Return "LOTE_NO_DISPONIBLE"
        If a.IntentoActivoId IsNot Nothing OrElse r.IntentoActivoId IsNot Nothing OrElse Not v.HistorialSinInicio Then Return "OPERACION_DOCUMENTAL_REGISTRADA"
        If r.IdentidadExpediente Is Nothing OrElse Not {"EXPEDIENTE_CONFIRMADO", "PARCIAL", "INCIERTO"}.Contains(r.Estado) Then Return "EXPEDIENTE_NO_DISPONIBLE"
        If a.EstadoRecepcion <> "RECIBIDO" OrElse a.BytesPrevistos <> a.BytesRecibidos OrElse String.IsNullOrEmpty(a.StagingRef) OrElse String.IsNullOrEmpty(a.ContenidoHash) Then Return "ORIGINAL_NO_COMPROBADO"
        If a.ValoresEfectivosFijados Then Return "VALORES_YA_FIJADOS"
        If Not EsRechazoDeValores(a) OrElse PerfilImportacionJson.Escribir(a.Resultado.Expediente) <> PerfilImportacionJson.Escribir(r.IdentidadExpediente) Then Return "RECHAZO_NO_REEVALUABLE"
        If l.Revision = 0UI OrElse l.Revision >= UInteger.MaxValue - 2UI OrElse a.Revision = 0UI OrElse a.Revision >= UInteger.MaxValue - 1UI Then Return "REVISION_NO_DISPONIBLE"
        Return Nothing
    End Function

    Public Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("SOLICITUD_INVALIDA", "Las referencias, revisiones o clave de reevaluación no son válidas.")
    End Function
End Class

Public Class RegistroReevaluacionValoresImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property ArchivoId As String
    Public Property RaizId As String
    Public Property ClaveOperacion As String
    Public Property SolicitudHash As String
    Public Property ContextoHash As String
    Public Property SnapshotHash As String
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionArchivoAnterior As UInteger
    Public Property Resultado As ReevaluacionValoresArchivoResultado
End Class

Public Interface IReevaluacionValoresImportacionRepository
    Function ObtenerVistaReevaluacionValores(contexto As ContextoImportacionCarpetas, loteId As String, archivoId As String) As VistaReevaluacionValoresImportacion
    Function ConsultarResultadoReevaluacionValores(contexto As ContextoImportacionCarpetas, solicitud As ConsultarResultadoReevaluacionValoresSolicitud) As ConsultaResultadoReevaluacionValoresResultado
    Function GuardarReevaluacionValores(contexto As ContextoImportacionCarpetas, esperada As VistaReevaluacionValoresImportacion, solicitud As ReevaluarValoresArchivoSolicitud, resultado As ResultadoEnsayoPerfilImportacion) As ReevaluacionValoresArchivoResultado
End Interface
