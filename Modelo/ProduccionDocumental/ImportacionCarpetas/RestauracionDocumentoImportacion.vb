Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq

Public Class ConsultarRestauracionDocumentoSolicitud
    Public Property loteId As String
    Public Property intentoId As String
    Public Property revisionEsperada As UInteger
End Class
Public Class RestaurarMetadatosDocumentoSolicitud
    Inherits ConsultarRestauracionDocumentoSolicitud
    Public Property observacion As String
    Public Property claveOperacion As String
End Class
Public Class ConsultarResultadoRestauracionSolicitud
    Public Property loteId As String
    Public Property claveOperacion As String
End Class
Public Class ConsultaRestauracionDocumentoResultado
    Public Property loteId As String
    Public Property raizId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property documentoId As String
    Public Property inventarioId As String
    Public Property revisionLote As UInteger
    Public Property revisionArchivo As UInteger
    Public Property puedeRestaurar As Boolean
    Public Property motivo As String
    Public Property diferencias As New List(Of DiferenciaRevisionDocumentoImportacion)
    Public Property observacion As String
    Public Property caducaUtc As String
End Class
Public Class RestauracionDocumentoOperacionResultado
    Public Property loteId As String
    Public Property archivoId As String
    Public Property intentoId As String
    Public Property documentoId As String
    Public Property inventarioId As String
    Public Property revisionLote As UInteger
    Public Property revisionArchivo As UInteger
    Public Property claveOperacion As String
    Public Property repeticion As Boolean
    Public Property verificado As Boolean
End Class
Friend Class VistaRestauracionDocumentoImportacion
    Public Property Control As VistaReconciliacionImportacion
    Public Property Protocolo As VistaRecuperacionDocumentoV2Importacion
    Public Property Datos As DatosAlmacenamientoImportacion
    Public Property Revision As RevisionDocumentoImportacion
    Public Property Capacidad As CapacidadRevisionDocumentoImportacion
    Public Property RutaDocumento As String
End Class
Friend Interface IGuardiaRestauracionDocumentoImportacion
    Inherits IDisposable
    ReadOnly Property PruebaHash As String
    Sub Validar()
    Sub ConservarDurante(accion As Action)
End Interface
Friend Class ObservacionRestauracionDocumentoImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property IntentoId As String
    Public Property ContextoHash As String
    Public Property VistaHash As String
    Public Property PruebaHash As String
    Public Property Revision As UInteger
    Public Property CaducaUtc As String
End Class
Friend Class AuditoriaRestauracionDocumentoImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property RaizId As String
    Public Property ArchivoId As String
    Public Property IntentoId As String
    Public Property DocumentoId As String
    Public Property InventarioId As String
    Public Property ClaveOperacion As String
    Public Property ContextoHash As String
    Public Property SolicitudHash As String
    Public Property VistaHash As String
    Public Property PruebaHash As String
    Public Property EsquemaHash As String
    Public Property SnapshotHash As String
    Public Property ResultadoHash As String
    Public Property ObjetivoListadoHash As String
    Public Property RevisionLoteAnterior As UInteger
    Public Property RevisionArchivoAnterior As UInteger
    Public Property RevisionLoteNueva As UInteger
    Public Property RevisionArchivoNueva As UInteger
    Public Property Cambios As New List(Of DiferenciaRevisionDocumentoImportacion)
End Class
Friend NotInheritable Class RestauracionDocumentoImportacion
    Friend Const Accion As String = "RESTAURAR_DOC_V1"
    Friend Const Codigo As String = "METADATOS_RESTAURADOS_VERIFICADOS"
    Friend Shared Sub ValidarSolicitud(s As ConsultarRestauracionDocumentoSolicitud)
        If s Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.intentoId) OrElse Not CorreccionNombreImportacion.RevisionValida(s.revisionEsperada) Then Throw Fallo("SOLICITUD_INVALIDA")
    End Sub
    Friend Shared Function Comando(v As VistaRestauracionDocumentoImportacion) As ComandoAlmacenamientoCarpetas
        Dim c = v.Control
        Return ComandoAlmacenamientoCarpetas.PrepararVerificacion(c.Lote.Contexto, c.Raiz, c.Archivo, c.Lote.Snapshot, c.Intento)
    End Function
    Friend Shared Function Huella(v As VistaRestauracionDocumentoImportacion) As String
        Return CorreccionNombreImportacion.Huella(New With {.control = PlanSegmentadoImportacionJson.HuellaTexto(PlanSegmentadoImportacionJson.DocumentoReconciliacion(v.Control)), .protocolo = CoordinadorImportacionCarpetas.HuellaVistaRecuperacionV2(v.Protocolo), v.Datos, .campos = v.Revision.Campos, .completa = v.Revision.Completa, .capacidad = v.Capacidad.Huella, .ruta = CorreccionNombreImportacion.Huella(v.RutaDocumento)})
    End Function
    Friend Shared Function Motivo(v As VistaRestauracionDocumentoImportacion) As String
        If v Is Nothing OrElse v.Control Is Nothing OrElse v.Revision Is Nothing OrElse v.Capacidad Is Nothing Then Return "CAPACIDAD_NO_DISPONIBLE"
        If Not v.Revision.Completa Then Return "REVISION_INCOMPLETA"
        If v.Revision.Campos.Count > 256 OrElse v.Revision.Campos.Any(Function(c) (c.Actual IsNot Nothing AndAlso c.Actual.Length > 4096) OrElse (c.Esperado IsNot Nothing AndAlso c.Esperado.Length > 4096)) Then Return "REVISION_TAMANO_EXCEDIDO"
        If Not v.Capacidad.Disponible Then Return v.Capacidad.Codigo
        If v.Revision.Coincide Then Return "DOCUMENTO_YA_COINCIDE"
        If v.Revision.Diferencias.Count > 3 OrElse v.Revision.Diferencias.Any(Function(c) Not {"nombre", "nombre_indice", "segundo_nombre"}.Contains(c.Clave)) Then Return "DIFERENCIA_NO_REPARABLE"
        If String.IsNullOrEmpty(v.RutaDocumento) Then Return "ORIGINAL_DOCUMENTAL_NO_DISPONIBLE"
        Return Nothing
    End Function
    Friend Shared Sub ValidarVinculo(v As VistaRestauracionDocumentoImportacion)
        If v Is Nothing OrElse v.Control Is Nothing OrElse v.Protocolo Is Nothing OrElse v.Protocolo.Operacion Is Nothing Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        Dim o = v.Protocolo.Operacion, c = v.Control
        Dim paralelo As New VistaReconciliacionImportacion With {.Plan = v.Protocolo.Plan, .Lote = o.Lote, .Raiz = o.Raiz, .Archivo = o.Archivo, .Intento = o.Intento}
        If PlanSegmentadoImportacionJson.DocumentoReconciliacion(c) <> PlanSegmentadoImportacionJson.DocumentoReconciliacion(paralelo) OrElse Not c.Archivo.ProcedenciaVerificada OrElse c.Lote.ControlArchivos Is Nothing OrElse PerfilImportacionJson.Escribir(c.Lote.ControlArchivos) <> PerfilImportacionJson.Escribir(o.Lote.ControlArchivos) OrElse CorreccionNombreImportacion.NombreEfectivo(c.Archivo) <> CorreccionNombreImportacion.NombreEfectivo(o.Archivo) OrElse CorreccionNombreImportacion.Huella(ProyeccionValoresAlmacenamientoImportacion.Valores(c.Archivo)) <> CorreccionNombreImportacion.Huella(ProyeccionValoresAlmacenamientoImportacion.Valores(o.Archivo)) OrElse Not NombreListadoDocumentalImportacion.MismoObjetivo(c.Archivo.ObjetivoNombreListado, o.Archivo.ObjetivoNombreListado) Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
    End Sub
    Friend Shared Function LeerAuditoria(texto As String, lote As LoteImportacionCarpetas) As AuditoriaRestauracionDocumentoImportacion
        Dim a = PerfilImportacionJson.Leer(Of AuditoriaRestauracionDocumentoImportacion)(texto)
        If a Is Nothing OrElse a.Version <> 1 OrElse lote Is Nothing OrElse a.LoteId <> lote.LoteId OrElse Not ContinuidadSeguraImportacion.ClaveValida(a.ClaveOperacion) OrElse a.ContextoHash <> CorreccionNombreImportacion.Huella(lote.Contexto) Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        For Each id In New String() {a.RaizId, a.ArchivoId, a.IntentoId, a.DocumentoId, a.InventarioId}
            If Not ValidadorPerfilImportacion.ReferenciaValida(id) Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        Next
        For Each hash In New String() {a.ContextoHash, a.SolicitudHash, a.VistaHash, a.PruebaHash, a.EsquemaHash, a.SnapshotHash, a.ResultadoHash}
            If Not ControlArchivoIndependienteImportacion.EsHash(hash) Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        Next
        If a.ObjetivoListadoHash IsNot Nothing AndAlso Not ControlArchivoIndependienteImportacion.EsHash(a.ObjetivoListadoHash) Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        If Not CorreccionNombreImportacion.RevisionValida(a.RevisionLoteAnterior) OrElse Not CorreccionNombreImportacion.RevisionValida(a.RevisionArchivoAnterior) OrElse a.RevisionLoteNueva <= a.RevisionLoteAnterior OrElse a.RevisionArchivoNueva <> a.RevisionArchivoAnterior + 1UI OrElse a.Cambios Is Nothing OrElse a.Cambios.Count < 1 OrElse a.Cambios.Count > 3 Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        If a.Cambios.Any(Function(c) c Is Nothing) OrElse a.Cambios.Select(Function(c) c.clave).Distinct(StringComparer.Ordinal).Count() <> a.Cambios.Count Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        For Each c In a.Cambios
            Dim campo = If(c.clave = "nombre", "DOCUMENTO:NOMBRE_TECNICO", If(c.clave = "nombre_indice", "DOCUMENTO:INCORPORACION", If(c.clave = "segundo_nombre", "DOCUMENTO:NOMBRE_LISTADO", Nothing)))
            If campo Is Nothing OrElse c.campo <> campo OrElse String.Equals(c.actual, c.esperado, StringComparison.Ordinal) OrElse (c.actual IsNot Nothing AndAlso c.actual.Length > 4096) OrElse String.IsNullOrEmpty(c.esperado) OrElse c.esperado.Length > 4096 Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        Next
        If PerfilImportacionJson.Escribir(a) <> texto Then Throw Fallo("RESTAURACION_NO_ACREDITADA")
        Return a
    End Function
    Friend Shared Function Proyectar(a As AuditoriaRestauracionDocumentoImportacion, repeticion As Boolean) As RestauracionDocumentoOperacionResultado
        Return New RestauracionDocumentoOperacionResultado With {.loteId = a.LoteId, .archivoId = a.ArchivoId, .intentoId = a.IntentoId, .documentoId = a.DocumentoId, .inventarioId = a.InventarioId, .revisionLote = a.RevisionLoteNueva, .revisionArchivo = a.RevisionArchivoNueva, .claveOperacion = a.ClaveOperacion, .repeticion = repeticion, .verificado = True}
    End Function
    Friend Shared Function Fallo(codigo As String) As PerfilImportacionException
        Return New PerfilImportacionException(codigo, "No se pudo acreditar la restauración. Actualiza el documento y revisa sus diferencias antes de continuar.")
    End Function
End Class
