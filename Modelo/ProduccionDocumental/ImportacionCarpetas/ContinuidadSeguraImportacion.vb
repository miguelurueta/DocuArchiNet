Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq
Imports System.Text.RegularExpressions

Public Class ConsultarContinuidadSeguraSolicitud
    Public Property loteId As String
    Public Property revisionEsperada As UInteger
    Public Property pagina As Integer
    Public Property tamanoPagina As Integer
    Public Property archivoId As String
End Class
Public Class ContinuarPendientesSegurosSolicitud
    Inherits ConsultarContinuidadSeguraSolicitud
    Public Property observacion As String
    Public Property claveOperacion As String
End Class
Public Class ConsultarResultadoContinuidadSolicitud
    Public Property loteId As String
    Public Property claveOperacion As String
End Class
Public Class RecursoContinuidadSeguraResultado
    Public Property archivoId As String
    Public Property raizId As String
    Public Property revisionArchivo As UInteger
    Public Property revisionRaiz As UInteger
    Public Property elegible As Boolean
    Public Property motivo As String
End Class
Public Class ContinuidadSeguraConsultaResultado
    Public Property loteId As String
    Public Property revisionLote As UInteger
    Public Property estado As String
    Public Property detencionSolicitada As Boolean
    Public Property pagina As Integer
    Public Property tamanoPagina As Integer
    Public Property hayMas As Boolean
    Public Property puedeContinuar As Boolean
    Public Property motivo As String
    Public Property excluidos As New List(Of String)
    Public Property recursos As New List(Of RecursoContinuidadSeguraResultado)
    Public Property observacion As String
    Public Property caducaUtc As String
End Class
Public Class ContinuidadSeguraOperacionResultado
    Public Property loteId As String
    Public Property claveOperacion As String
    Public Property revisionLote As UInteger
    Public Property estado As String
    Public Property detencionSolicitada As Boolean
    Public Property repeticion As Boolean
End Class

Friend Class VistaContinuidadSeguraImportacion
    Public Property Lote As LoteImportacionCarpetas
    Public Property Motivo As String
    Public Property Pagina As Integer
    Public Property TamanoPagina As Integer
    Public Property HayMas As Boolean
    Public Property ArchivoId As String
    Public Property Recursos As New List(Of RecursoContinuidadSeguraResultado)
    Public Property Exclusiones As New List(Of VistaRecuperacionDocumentoV2Importacion)
End Class
Friend Class ObservacionContinuidadSeguraImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property ContextoHash As String
    Public Property VistaHash As String
    Public Property RevisionLote As UInteger
    Public Property Pagina As Integer
    Public Property TamanoPagina As Integer
    Public Property CaducaUtc As String
    Public Property ArchivoId As String
End Class
Friend Class AuditoriaContinuidadSeguraImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property ClaveOperacion As String
    Public Property SolicitudHash As String
    Public Property ContextoHash As String
    Public Property VistaHash As String
    Public Property RevisionAnterior As UInteger
    Public Property RevisionNueva As UInteger
    Public Property Estado As String
    Public Property Excluidos As New List(Of String)
    Public Property PruebasActuales As New List(Of String)
End Class

Friend NotInheritable Class ContinuidadSeguraImportacion
    Friend Const Accion As String = "CONTINUAR_SEGURO_V1"
    Friend Const Codigo As String = "PAUSA_LEVANTADA_SEGURA"
    Friend Const MaximoExclusiones As Integer = 32
    Friend Const MaximoPagina As Integer = 25
    Friend Shared Function EstadoDocumentalActivo(lote As LoteImportacionCarpetas) As Boolean
        Return lote IsNot Nothing AndAlso (lote.Estado = "EN_CURSO" OrElse (lote.ControlArchivos IsNot Nothing AndAlso {"PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(lote.Estado)))
    End Function
    Friend Shared Function EstadoTrasReserva(lote As LoteImportacionCarpetas) As String
        If lote.ControlArchivos IsNot Nothing AndAlso {"PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(lote.Estado) Then Return lote.Estado
        Return "EN_CURSO"
    End Function
    Friend Shared Sub ValidarConsulta(s As ConsultarContinuidadSeguraSolicitud)
        If s Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(s.loteId) OrElse Not CorreccionNombreImportacion.RevisionValida(s.revisionEsperada) OrElse s.pagina < 1 OrElse s.tamanoPagina < 1 OrElse s.tamanoPagina > MaximoPagina OrElse (CLng(s.pagina) - 1L) * s.tamanoPagina > UInteger.MaxValue Then Throw Fallo("SOLICITUD_INVALIDA")
        If s.archivoId IsNot Nothing AndAlso (Not ValidadorPerfilImportacion.ReferenciaValida(s.archivoId) OrElse s.pagina <> 1) Then Throw Fallo("SOLICITUD_INVALIDA")
    End Sub
    Friend Shared Function ClaveValida(clave As String) As Boolean
        Return Regex.IsMatch(If(clave, ""), "\A[0-9a-f]{32}\z", RegexOptions.CultureInvariant)
    End Function
    Friend Shared Function Huella(v As VistaContinuidadSeguraImportacion) As String
        Return CorreccionNombreImportacion.Huella(New With {.lote = v.Lote, .control = v.Lote.ControlArchivos, v.Motivo, v.Pagina, v.TamanoPagina, v.HayMas, v.ArchivoId, v.Recursos,
            .exclusiones = v.Exclusiones.Select(Function(e) CoordinadorImportacionCarpetas.HuellaVistaRecuperacionV2(e)).ToArray()})
    End Function
    Friend Shared Function Motivo(v As VistaContinuidadSeguraImportacion) As String
        If v Is Nothing OrElse v.Lote Is Nothing Then Return "RECURSO_NO_DISPONIBLE"
        If v.Motivo IsNot Nothing Then Return v.Motivo
        If v.Lote.ControlArchivos Is Nothing Then Return "CONTROL_INDEPENDIENTE_REQUERIDO"
        If v.Lote.Estado = "DETENIDO" Then Return "REANUDACION_LEGACY_REQUERIDA"
        If Not {"EN_CURSO", "DETENIDO", "PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(v.Lote.Estado) Then Return "LOTE_TERMINAL"
        If Not v.Lote.DetencionSolicitada Then Return "LOTE_NO_PAUSADO"
        If Not v.Recursos.Any(Function(r) r.elegible) Then Return "SIN_PENDIENTES_ELEGIBLES"
        Return Nothing
    End Function
    Friend Shared Function LeerAuditoria(texto As String, lote As LoteImportacionCarpetas) As AuditoriaContinuidadSeguraImportacion
        Dim a = PerfilImportacionJson.Leer(Of AuditoriaContinuidadSeguraImportacion)(texto)
        If a Is Nothing OrElse a.Version <> 1 OrElse a.LoteId <> lote.LoteId OrElse Not ClaveValida(a.ClaveOperacion) OrElse Not CorreccionNombreImportacion.RevisionValida(a.RevisionAnterior) OrElse a.RevisionNueva <> a.RevisionAnterior + 1UI OrElse Not {"EN_CURSO", "PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(a.Estado) Then Throw Fallo("CONTINUIDAD_NO_ACREDITADA")
        For Each hash In New String() {a.SolicitudHash, a.ContextoHash, a.VistaHash}
            If Not Regex.IsMatch(If(hash, ""), "\A[0-9a-f]{64}\z") Then Throw Fallo("CONTINUIDAD_NO_ACREDITADA")
        Next
        If a.ContextoHash <> CorreccionNombreImportacion.Huella(lote.Contexto) OrElse a.Excluidos Is Nothing OrElse a.PruebasActuales Is Nothing OrElse a.Excluidos.Count > MaximoExclusiones OrElse a.PruebasActuales.Count <> a.Excluidos.Count OrElse a.Excluidos.Distinct(StringComparer.Ordinal).Count() <> a.Excluidos.Count OrElse a.Excluidos.Any(Function(id) Not ValidadorPerfilImportacion.ReferenciaValida(id)) OrElse a.PruebasActuales.Any(Function(hash) Not Regex.IsMatch(If(hash, ""), "\A[0-9a-f]{64}\z")) OrElse PerfilImportacionJson.Escribir(a) <> texto Then Throw Fallo("CONTINUIDAD_NO_ACREDITADA")
        Return a
    End Function
    Friend Shared Function Proyectar(a As AuditoriaContinuidadSeguraImportacion, repeticion As Boolean) As ContinuidadSeguraOperacionResultado
        Return New ContinuidadSeguraOperacionResultado With {.loteId = a.LoteId, .claveOperacion = a.ClaveOperacion, .revisionLote = a.RevisionNueva, .estado = a.Estado, .detencionSolicitada = False, .repeticion = repeticion}
    End Function
    Friend Shared Function Fallo(codigo As String) As PerfilImportacionException
        Return New PerfilImportacionException(codigo, "La continuidad requiere consultar y acreditar el estado actual del lote.")
    End Function
End Class
