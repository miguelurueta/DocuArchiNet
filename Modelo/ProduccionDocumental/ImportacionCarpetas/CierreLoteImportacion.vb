Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Linq

Friend Class MarcadorCierreLoteImportacion
    Public Property RaizId As String
    Public Property RevisionAnterior As UInteger
    Public Property RevisionNueva As UInteger
    Public Property EventoId As String
End Class
Friend Class AuditoriaCierreLoteImportacion
    Public Property Version As Integer = 1
    Public Property LoteId As String
    Public Property ClaveOperacion As String
    Public Property ContextoHash As String
    Public Property SolicitudHash As String
    Public Property SnapshotHash As String
    Public Property PlanHash As String
    Public Property PlanId As String
    Public Property IntegridadHash As String
    Public Property EventoLoteAnterior As String
    Public Property RevisionAnterior As UInteger
    Public Property RevisionNueva As UInteger
    Public Property TotalArchivos As Integer
    Public Property Raices As New List(Of MarcadorCierreLoteImportacion)
End Class
Friend NotInheritable Class CierreLoteImportacion
    Friend Const Accion As String = "CERRAR_LOTE_VERIFICADO_V1"
    Friend Const Codigo As String = "LOTE_CERRADO_VERIFICADO"
    Friend Const MaximoArchivos As Integer = 10000
    Friend Const MaximoRaices As Integer = 128
    Friend Const MaximoSegundos As Integer = 300
    Friend Shared Sub Validar(lote As String, clave As String)
        If Not ValidadorPerfilImportacion.ReferenciaValida(lote) OrElse Not ContinuidadSeguraImportacion.ClaveValida(clave) Then Throw Fallo("SOLICITUD_INVALIDA")
    End Sub
    Friend Shared Function Leer(texto As String, lote As LoteImportacionCarpetas) As AuditoriaCierreLoteImportacion
        Dim a = PerfilImportacionJson.Leer(Of AuditoriaCierreLoteImportacion)(texto)
        If a Is Nothing OrElse a.Version <> 1 OrElse PerfilImportacionJson.Escribir(a) <> texto OrElse a.LoteId <> lote.LoteId OrElse a.ContextoHash <> CorreccionNombreImportacion.Huella(lote.Contexto) OrElse a.SnapshotHash <> lote.Snapshot.Huella OrElse a.RevisionAnterior = 0 OrElse a.RevisionAnterior >= UInteger.MaxValue - 1UI OrElse a.RevisionNueva <> a.RevisionAnterior + 1UI OrElse a.RevisionNueva <> lote.Revision OrElse lote.Estado <> "COMPLETADO" OrElse a.TotalArchivos <> lote.TotalArchivos OrElse a.TotalArchivos < 1 OrElse a.TotalArchivos > MaximoArchivos OrElse a.Raices Is Nothing OrElse a.Raices.Count <> lote.TotalRaices OrElse a.Raices.Count > MaximoRaices Then Throw Fallo("HISTORIAL_CIERRE_NO_VALIDO")
        Validar(a.LoteId, a.ClaveOperacion)
        If a.Raices.Count = 0 OrElse lote.DetencionSolicitada Then Throw Fallo("HISTORIAL_CIERRE_NO_VALIDO")
        If a.PlanId <> lote.PlanId OrElse Not ValidadorPerfilImportacion.ReferenciaValida(a.PlanId) Then Throw Fallo("HISTORIAL_CIERRE_NO_VALIDO")
        If Not {a.ContextoHash, a.SolicitudHash, a.SnapshotHash, a.PlanHash, a.IntegridadHash}.All(Function(h) ControlArchivoIndependienteImportacion.EsHash(h)) OrElse a.Raices.Any(Function(r) r Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(r.RaizId) OrElse r.RevisionAnterior = 0 OrElse r.RevisionAnterior >= UInteger.MaxValue - 1UI OrElse (r.RevisionNueva <> r.RevisionAnterior AndAlso r.RevisionNueva <> r.RevisionAnterior + 1UI) OrElse (r.EventoId IsNot Nothing AndAlso Not ValidadorPerfilImportacion.ReferenciaValida(r.EventoId))) OrElse a.Raices.Select(Function(r) r.RaizId).Distinct(StringComparer.Ordinal).Count() <> a.Raices.Count OrElse (a.EventoLoteAnterior IsNot Nothing AndAlso Not ValidadorPerfilImportacion.ReferenciaValida(a.EventoLoteAnterior)) Then Throw Fallo("HISTORIAL_CIERRE_NO_VALIDO")
        Return a
    End Function
    Friend Shared Function Proyectar(a As AuditoriaCierreLoteImportacion, repeticion As Boolean) As CierreLoteImportacionResultado
        Return New CierreLoteImportacionResultado With {.loteId = a.LoteId, .claveOperacion = a.ClaveOperacion, .revisionLote = a.RevisionNueva, .estado = "COMPLETADO", .cerrado = True, .repeticion = repeticion, .archivosVerificados = a.TotalArchivos, .totalArchivos = a.TotalArchivos, .codigo = Codigo}
    End Function
    Friend Shared Function Fallo(codigo As String) As PerfilImportacionException
        Return New PerfilImportacionException(codigo, "No se pudo confirmar el cierre. Consulta el resultado del mismo lote.")
    End Function
End Class
