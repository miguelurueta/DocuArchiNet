Option Strict On
Option Compare Binary
Imports System
Imports System.Data
Imports System.Globalization
Imports System.Linq

Public Partial Class MySqlImportacionCarpetasRepository
    'No confirma el documento ni resuelve incertidumbre: identifica únicamente
    'un retorno V2 íntegro para solicitar después una exclusión física actual.
    Friend Shared Function ClasificarRetornoInciertoContinuidad(vista As VistaRecuperacionDocumentoV2Importacion) As DocumentoAlmacenamientoV2Importacion
        If vista Is Nothing OrElse vista.Operacion Is Nothing OrElse Not vista.CreacionVerificada Then Throw ConflictoOperacion()
        Dim o = vista.Operacion, l = o.Lote, r = o.Raiz, a = o.Archivo, i = o.Intento
        CoordinadorImportacionCarpetas.ValidarVistaRecuperacionV2(vista, l.Contexto, l.LoteId, i.IntentoId)
        If l.ControlArchivos Is Nothing OrElse Not a.ProcedenciaVerificada OrElse Not {"EN_CURSO", "PARCIAL", "PENDIENTE_VERIFICACION"}.Contains(l.Estado) OrElse Not {"EXPEDIENTE_CONFIRMADO", "PARCIAL", "INCIERTO"}.Contains(r.Estado) OrElse r.IntentoActivoId IsNot Nothing Then Throw ConflictoOperacion()
        If i.Estado <> "INCIERTO" OrElse i.Fase <> "ALMACENAR" OrElse i.EjecutorRef <> "WEB_DOCUMENTO" OrElse i.FinUtc IsNot Nothing OrElse i.EsNuevaReserva OrElse String.IsNullOrEmpty(i.TokenReclamacion) OrElse a.EstadoEfecto <> "INCIERTO" OrElse a.IntentoActivoId <> i.IntentoId OrElse a.EstadoRecepcion <> "RECIBIDO" OrElse Not a.ValoresEfectivosFijados OrElse a.BytesRecibidos <> a.BytesPrevistos OrElse i.Resultado Is Nothing OrElse a.Resultado Is Nothing Then Throw ConflictoOperacion()
        Dim resultado = i.Resultado
        If resultado.Estado <> "INCIERTO" OrElse o.Evidencia <> PerfilImportacionJson.Escribir(resultado) OrElse PerfilImportacionJson.Escribir(a.Resultado) <> o.Evidencia OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.DocumentoId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(resultado.InventarioId) Then Throw ConflictoOperacion()
        Dim retornos = o.Diario.Rows.Cast(Of DataRow)().Where(Function(f) Texto(f, "accion") = RetornoV2).ToArray()
        If retornos.Length <> 1 Then Throw ConflictoOperacion()
        Dim documento = DocumentosAlmacenamientoV2Importacion.Leer(Texto(retornos(0), "detalle_doc"))
        If documento.Fase <> "RETORNO_OBSERVADO" OrElse documento.Retorno.Estado <> "CONFIRMADO" OrElse documento.Retorno.DocumentoId <> resultado.DocumentoId OrElse documento.Retorno.InventarioId <> resultado.InventarioId OrElse Not ValidarDiarioDocumentoV2(o, documento, resultado).SequenceEqual(New Integer() {1, 1, 1, 1, 1}) Then Throw ConflictoOperacion()
        Dim inicio = documento.Inicio, c = l.Contexto
        If inicio.IntentoId <> i.IntentoId OrElse inicio.LoteId <> l.LoteId OrElse inicio.RaizId <> r.RaizId OrElse inicio.ArchivoId <> a.ArchivoId OrElse inicio.SolicitudHash <> i.SolicitudHash OrElse inicio.UsuarioRef <> c.UsuarioRef OrElse inicio.AmbitoRef <> c.AmbitoRef OrElse inicio.NivelRef <> c.NivelRef OrElse inicio.ContextoHash <> HuellaContenidoRecuperacionV2(New With {c.UsuarioRef, c.AmbitoRef, c.NivelRef, c.RutaCanonica, c.SelloDestino}) OrElse inicio.SnapshotHash <> l.Snapshot.Huella Then Throw ConflictoOperacion()
        If r.IdentidadExpediente Is Nothing OrElse inicio.ExpedienteId <> r.IdentidadExpediente.ExpedienteId OrElse inicio.RelacionNivelId <> r.IdentidadExpediente.RelacionNivelId OrElse inicio.OrigenGabinete <> l.Snapshot.Configuracion.OrigenGabinete OrElse inicio.GabineteId <> l.Snapshot.Configuracion.GabineteId.Value.ToString(CultureInfo.InvariantCulture) OrElse PerfilImportacionJson.Escribir(resultado.Expediente) <> PerfilImportacionJson.Escribir(r.IdentidadExpediente) OrElse resultado.OrigenGabinete <> inicio.OrigenGabinete OrElse resultado.GabineteId <> inicio.GabineteId Then Throw ConflictoOperacion()
        If inicio.RecepcionHash <> HuellaContenidoRecuperacionV2(New With {a.StagingRef, a.BytesRecibidos, a.ContenidoHash}) OrElse inicio.ValoresHash <> HuellaContenidoRecuperacionV2(ProyeccionValoresAlmacenamientoImportacion.Valores(a)) OrElse inicio.ValoresHash <> HuellaContenidoRecuperacionV2(resultado.ValoresEfectivos) OrElse inicio.Original.ContenidoHash <> a.ContenidoHash OrElse inicio.Original.Bytes <> a.BytesRecibidos Then Throw ConflictoOperacion()
        If inicio.RevisionLote >= l.Revision OrElse documento.Autorizacion.RevisionLote >= l.Revision OrElse inicio.RevisionRaiz > r.Revision OrElse inicio.RevisionArchivo >= a.Revision Then Throw ConflictoOperacion()
        Return documento
    End Function
End Class
