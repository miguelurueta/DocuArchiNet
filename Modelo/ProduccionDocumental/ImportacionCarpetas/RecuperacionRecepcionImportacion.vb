Option Strict On
Option Compare Binary
Imports System
Imports System.Security.Cryptography
Imports System.Text
Imports System.Text.RegularExpressions

Public NotInheritable Class RecuperacionRecepcionImportacion
    Public Const AccionVerificar As String = "VERIFICAR"
    Public Const AccionCerrar As String = "CERRAR_SIN_EFECTOS"
    Public Const Evento As String = "RECUPERACION_RECEPCION"
    Private Sub New()
    End Sub

    Public Shared Sub ValidarConsulta(solicitud As ConsultarRecuperacionRecepcionSolicitud)
        If solicitud Is Nothing Then Throw Invalida()
        ExigirReferencias(solicitud.loteId, solicitud.archivoId)
        If solicitud.intentoId IsNot Nothing AndAlso Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.intentoId) Then Throw Invalida()
    End Sub

    Public Shared Sub ValidarRecuperacion(solicitud As RecuperarRecepcionSolicitud)
        If solicitud Is Nothing Then Throw Invalida()
        ExigirReferencias(solicitud.loteId, solicitud.archivoId)
        If Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.intentoId) OrElse solicitud.revisionLoteEsperada = 0UI OrElse solicitud.revisionArchivoEsperada = 0UI OrElse Not ClaveValida(solicitud.claveOperacion) Then Throw Invalida()
        If solicitud.accion <> AccionVerificar AndAlso solicitud.accion <> AccionCerrar Then Throw Invalida()
    End Sub

    Public Shared Sub ValidarConsultaResultado(solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud)
        If solicitud Is Nothing Then Throw Invalida()
        ExigirReferencias(solicitud.loteId, solicitud.archivoId)
        If Not ClaveValida(solicitud.claveOperacion) Then Throw Invalida()
    End Sub

    Public Shared Function ClaveValida(clave As String) As Boolean
        Return clave IsNot Nothing AndAlso Regex.IsMatch(clave, "\A[A-Za-z0-9_-]{1,64}\z", RegexOptions.CultureInvariant)
    End Function

    Public Shared Function PuedeVerificar(vista As VistaRecuperacionRecepcionImportacion, prueba As PruebaTemporalRecepcionImportacion) As Boolean
        If Not BaseActiva(vista) OrElse prueba Is Nothing OrElse prueba.Clase <> ClaseTemporalRecepcionImportacion.COMPLETO_VERIFICADO OrElse prueba.Recepcion Is Nothing Then Return False
        Dim archivo = vista.Archivo, recepcion = prueba.Recepcion
        If String.IsNullOrEmpty(archivo.StagingRef) AndAlso String.IsNullOrEmpty(archivo.ContenidoHash) AndAlso String.IsNullOrEmpty(archivo.BytesRecibidos) Then Return True
        Return archivo.StagingRef = recepcion.StagingRef AndAlso archivo.ContenidoHash = recepcion.ContenidoHash AndAlso archivo.BytesRecibidos = recepcion.BytesRecibidos
    End Function

    Public Shared Function PuedeCerrar(vista As VistaRecuperacionRecepcionImportacion, prueba As PruebaTemporalRecepcionImportacion) As Boolean
        Return BaseActiva(vista) AndAlso ProtocoloRecepcionProtegidaImportacion.EsCompatible(vista.Intento) AndAlso SinRecepcionRegistrada(vista.Archivo) AndAlso
            prueba IsNot Nothing AndAlso (prueba.Clase = ClaseTemporalRecepcionImportacion.AUSENTE OrElse prueba.Clase = ClaseTemporalRecepcionImportacion.PARCIAL)
    End Function

    Public Shared Function PuedeReenviar(vista As VistaRecuperacionRecepcionImportacion, prueba As PruebaTemporalRecepcionImportacion) As Boolean
        If Not SinActividadDocumental(vista) OrElse vista.Intento Is Nothing OrElse Not vista.EsUltimoIntento OrElse Not IdentidadCoincide(vista) OrElse prueba Is Nothing Then Return False
        If prueba.Clase <> ClaseTemporalRecepcionImportacion.AUSENTE AndAlso prueba.Clase <> ClaseTemporalRecepcionImportacion.PARCIAL Then Return False
        If vista.Lote.DetencionSolicitada OrElse vista.Lote.Estado = "DETENIDO" Then Return False
        Dim archivo = vista.Archivo, intento = vista.Intento
        If archivo.EstadoRecepcion <> "RECHAZADO" OrElse Not String.IsNullOrEmpty(archivo.IntentoActivoId) OrElse Not SinRecepcionRegistrada(archivo) OrElse intento.Estado <> "RECHAZADO" OrElse String.IsNullOrEmpty(intento.FinUtc) OrElse intento.Resultado Is Nothing Then Return False
        Select Case intento.Resultado.Codigo
            Case "ARCHIVO_RECHAZADO", "LIMITE_EXCEDIDO", "FORMATO_NO_SOPORTADO", "SOLICITUD_INVALIDA", "RECEPCION_OCUPADA"
                Return True
            Case "RECEPCION_CERRADA_SIN_EFECTOS"
                Return ProtocoloRecepcionProtegidaImportacion.EsCompatible(intento)
            Case Else
                Return False
        End Select
    End Function

    Public Shared Sub ExigirDecision(vista As VistaRecuperacionRecepcionImportacion, solicitud As RecuperarRecepcionSolicitud, prueba As PruebaTemporalRecepcionImportacion)
        ValidarRecuperacion(solicitud)
        If vista Is Nothing OrElse vista.Lote Is Nothing OrElse vista.Archivo Is Nothing OrElse vista.Intento Is Nothing OrElse vista.Lote.LoteId <> solicitud.loteId OrElse vista.Archivo.ArchivoId <> solicitud.archivoId OrElse vista.Intento.IntentoId <> solicitud.intentoId OrElse vista.Lote.Revision <> solicitud.revisionLoteEsperada OrElse vista.Archivo.Revision <> solicitud.revisionArchivoEsperada Then Throw Conflicto()
        If solicitud.accion = AccionVerificar Then
            If Not PuedeVerificar(vista, prueba) Then Throw Conflicto()
        ElseIf Not PuedeCerrar(vista, prueba) Then
            Throw Conflicto()
        End If
    End Sub

    Private Shared Function BaseActiva(vista As VistaRecuperacionRecepcionImportacion) As Boolean
        If Not SinActividadDocumental(vista) OrElse Not IdentidadCoincide(vista) Then Return False
        Dim archivo = vista.Archivo, intento = vista.Intento
        Return archivo.IntentoActivoId = intento.IntentoId AndAlso (archivo.EstadoRecepcion = "RECIBIENDO" OrElse archivo.EstadoRecepcion = "INCIERTO") AndAlso
            (intento.Estado = "EN_CURSO" OrElse intento.Estado = "INCIERTO") AndAlso String.IsNullOrEmpty(intento.FinUtc)
    End Function

    Private Shared Function SinActividadDocumental(vista As VistaRecuperacionRecepcionImportacion) As Boolean
        Return vista IsNot Nothing AndAlso vista.Lote IsNot Nothing AndAlso vista.Archivo IsNot Nothing AndAlso vista.ActividadDocumentalComprobada AndAlso Not vista.TieneActividadDocumental AndAlso
            vista.Lote.Estado <> "COMPLETADO" AndAlso vista.Lote.Revision > 0UI AndAlso vista.Lote.Revision < UInteger.MaxValue AndAlso vista.Archivo.Revision > 0UI AndAlso vista.Archivo.Revision < UInteger.MaxValue AndAlso
            vista.Archivo.EstadoEfecto = "NO_INICIADO" AndAlso Not TieneDocumento(vista.Archivo.Resultado) AndAlso (vista.Intento Is Nothing OrElse Not TieneDocumento(vista.Intento.Resultado))
    End Function

    Private Shared Function IdentidadCoincide(vista As VistaRecuperacionRecepcionImportacion) As Boolean
        If vista.Intento Is Nothing Then Return False
        Return vista.Intento.Fase = "RECEPCION" AndAlso ValidadorPerfilImportacion.ReferenciaValida(vista.Intento.IntentoId) AndAlso vista.Intento.LoteId = vista.Lote.LoteId AndAlso vista.Intento.ArchivoId = vista.Archivo.ArchivoId AndAlso vista.Intento.RaizId = vista.Archivo.RaizId
    End Function

    Private Shared Function SinRecepcionRegistrada(archivo As ArchivoImportacionCarpetas) As Boolean
        Return archivo.StagingRef Is Nothing AndAlso archivo.ContenidoHash Is Nothing AndAlso archivo.BytesRecibidos Is Nothing
    End Function

    Private Shared Function TieneDocumento(resultado As ResultadoEfectoImportacion) As Boolean
        Return resultado IsNot Nothing AndAlso (Not String.IsNullOrEmpty(resultado.DocumentoId) OrElse Not String.IsNullOrEmpty(resultado.InventarioId))
    End Function

    Private Shared Function Conflicto() As PerfilImportacionException
        Return New PerfilImportacionException("CONFLICTO_REVISION", "La recepción cambió o no tiene evidencia suficiente para esta acción. Actualiza su estado.")
    End Function

    Friend Shared Function Huella(valor As Object) As String
        Using sha = SHA256.Create()
            Return BitConverter.ToString(sha.ComputeHash(Encoding.ASCII.GetBytes(PerfilImportacionJson.Escribir(valor)))).Replace("-", "").ToLowerInvariant()
        End Using
    End Function

    Private Shared Sub ExigirReferencias(loteId As String, archivoId As String)
        If Not ValidadorPerfilImportacion.ReferenciaValida(loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(archivoId) Then Throw Invalida()
    End Sub

    Private Shared Function Invalida() As PerfilImportacionException
        Return New PerfilImportacionException("SOLICITUD_INVALIDA", "Las referencias, revisiones o la acción de recuperación no son válidas.")
    End Function
End Class

'Documento privado de auditoría, distinto del DTO público de resultado.
Public Class RegistroRecuperacionRecepcionImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property ArchivoId As String
    Public Property IntentoId As String
    Public Property ClaveOperacion As String
    Public Property SolicitudHash As String
    Public Property ContextoHash As String
    Public Property SnapshotHash As String
    Public Property Accion As String
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionLoteNueva As UInteger
    Public Property RevisionArchivoAnterior As UInteger
    Public Property RevisionArchivoNueva As UInteger
    Public Property Resultado As RecuperacionRecepcionResultado
End Class

Public Class VistaRecuperacionRecepcionImportacion
    Public Property Lote As LoteImportacionCarpetas
    Public Property Archivo As ArchivoImportacionCarpetas
    Public Property Intento As IntentoImportacionCarpetas
    Public Property EsUltimoIntento As Boolean
    Public Property ActividadDocumentalComprobada As Boolean
    Public Property TieneActividadDocumental As Boolean
End Class

Public Interface IRecuperacionRecepcionRepository
    Inherits IResultadoRecuperacionRecepcionRepository
    Function ObtenerVistaRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As ConsultarRecuperacionRecepcionSolicitud) As VistaRecuperacionRecepcionImportacion
    Function ObtenerResultadoRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As RecuperarRecepcionSolicitud) As RecuperacionRecepcionResultado
    Function GuardarRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As RecuperarRecepcionSolicitud, exclusion As IExclusionRecepcionImportacion, prueba As PruebaTemporalRecepcionImportacion) As RecuperacionRecepcionResultado
End Interface

Public Interface IResultadoRecuperacionRecepcionRepository
    Function ConsultarResultadoRecuperacionRecepcion(contexto As ContextoImportacionCarpetas, solicitud As ConsultarResultadoRecuperacionRecepcionSolicitud) As ConsultaResultadoRecuperacionRecepcionResultado
End Interface
