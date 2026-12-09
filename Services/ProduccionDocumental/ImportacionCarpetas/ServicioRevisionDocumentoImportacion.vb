Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq

'Consulta sin puertos de escritura, reserva, reconciliación ni nombre de listado.
Public NotInheritable Class ServicioRevisionDocumentoImportacion
    Private ReadOnly _identidad As Func(Of ContextoImportacionCarpetas)
    Private ReadOnly _referencia As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas)
    Private ReadOnly _destino As Func(Of String, ContextoImportacionCarpetas)
    Private ReadOnly _autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion)
    Private ReadOnly _vista As Func(Of ContextoImportacionCarpetas, String, String, VistaReconciliacionImportacion)
    Private ReadOnly _datos As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion)
    Private ReadOnly _revisar As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, RevisionDocumentoImportacion)
    Private ReadOnly _capacidad As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, RevisionDocumentoImportacion, CapacidadRevisionDocumentoImportacion)
    Private ReadOnly _proteger As Func(Of String, String)
    Private ReadOnly _ahora As Func(Of DateTime)
    Public Sub New(identidad As Func(Of ContextoImportacionCarpetas), referencia As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas), destino As Func(Of String, ContextoImportacionCarpetas), autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion), vista As Func(Of ContextoImportacionCarpetas, String, String, VistaReconciliacionImportacion), datos As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion), revisar As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, ResultadoEfectoImportacion, RevisionDocumentoImportacion), capacidad As Func(Of ComandoAlmacenamientoCarpetas, DatosAlmacenamientoImportacion, RevisionDocumentoImportacion, CapacidadRevisionDocumentoImportacion), proteger As Func(Of String, String), Optional ahora As Func(Of DateTime) = Nothing)
        If identidad Is Nothing OrElse referencia Is Nothing OrElse destino Is Nothing OrElse autorizar Is Nothing OrElse vista Is Nothing OrElse datos Is Nothing OrElse revisar Is Nothing OrElse capacidad Is Nothing OrElse proteger Is Nothing Then Throw New ArgumentNullException()
        _identidad = identidad : _referencia = referencia : _destino = destino : _autorizar = autorizar : _vista = vista : _datos = datos : _revisar = revisar : _capacidad = capacidad : _proteger = proteger : _ahora = If(ahora, Function() DateTime.UtcNow)
    End Sub

    Public Function Consultar(solicitud As ReconciliarRecursoImportacionSolicitud) As RevisionDocumentoImportacionResultado
        If solicitud Is Nothing OrElse Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.loteId) OrElse Not ValidadorPerfilImportacion.ReferenciaValida(solicitud.intentoId) OrElse solicitud.revisionEsperada = 0 Then Throw Fallo("SOLICITUD_INVALIDA")
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw Fallo("ACCESO_DENEGADO")
        Dim referencia = _referencia(identidad, solicitud.loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw Fallo("ACCESO_DENEGADO")
        Dim contexto = _destino(referencia.NivelRef)
        If Not CoordinadorImportacionCarpetas.MismoContextoControl(contexto, referencia) Then Throw Fallo("ACCESO_DENEGADO")
        Dim vista = _vista(contexto, solicitud.loteId, solicitud.intentoId)
        CoordinadorImportacionCarpetas.ValidarVistaReconciliacion(vista, contexto, solicitud.loteId, solicitud.intentoId)
        _autorizar(contexto, vista.Lote.Snapshot.Configuracion)
        If vista.Archivo Is Nothing OrElse vista.Intento.Fase <> "ALMACENAR" OrElse Not CoordinadorImportacionCarpetas.PuedeReconciliar(vista) Then Throw Fallo("OPERACION_NO_PERMITIDA")
        If vista.Lote.Revision <> solicitud.revisionEsperada Then Throw Fallo("CONFLICTO_REVISION")
        Dim huellaVista = PlanSegmentadoImportacionJson.HuellaTexto(PlanSegmentadoImportacionJson.DocumentoReconciliacion(vista))
        Dim comando = ComandoAlmacenamientoCarpetas.PrepararVerificacion(contexto, vista.Raiz, vista.Archivo, vista.Lote.Snapshot, vista.Intento)
        Dim datos = _datos(comando)
        Dim revision = Acotar(_revisar(comando, datos, vista.Intento.Resultado))
        If revision Is Nothing Then Throw Fallo("CAPACIDAD_NO_DISPONIBLE")
        Dim capacidad = _capacidad(comando, datos, revision)
        If capacidad Is Nothing Then Throw Fallo("CAPACIDAD_NO_DISPONIBLE")
        'La observación no acredita un snapshot transaccional ni exclusión.
        'Las lecturas sin caché detectan cambios durante esta consulta; cualquier
        'comando futuro debe volver a comparar bajo locks en su propia tx.
        Dim final = _vista(contexto, solicitud.loteId, solicitud.intentoId)
        CoordinadorImportacionCarpetas.ValidarVistaReconciliacion(final, contexto, solicitud.loteId, solicitud.intentoId)
        _autorizar(contexto, final.Lote.Snapshot.Configuracion)
        If huellaVista <> PlanSegmentadoImportacionJson.HuellaTexto(PlanSegmentadoImportacionJson.DocumentoReconciliacion(final)) OrElse CorreccionNombreImportacion.Huella(revision) <> CorreccionNombreImportacion.Huella(Acotar(_revisar(comando, datos, final.Intento.Resultado))) Then Throw Fallo("CONFLICTO_REVISION")
        Dim instante = _ahora().ToUniversalTime(), caducidad = instante.AddMinutes(5)
        Dim observacion = New With {.version = 1, .loteId = vista.Lote.LoteId, .raizId = vista.Raiz.RaizId, .archivoId = vista.Archivo.ArchivoId, .intentoId = vista.Intento.IntentoId,
            .contextoHash = CorreccionNombreImportacion.Huella(contexto), .snapshotHash = vista.Lote.Snapshot.Huella, .vistaHash = huellaVista, .revisionHash = CorreccionNombreImportacion.Huella(revision), .esquemaHash = capacidad.Huella,
            .emitidaUtc = instante.ToString("o", CultureInfo.InvariantCulture), .caducaUtc = caducidad.ToString("o", CultureInfo.InvariantCulture)}
        Return New RevisionDocumentoImportacionResultado With {.loteId = vista.Lote.LoteId, .raizId = vista.Raiz.RaizId, .archivoId = vista.Archivo.ArchivoId, .intentoId = vista.Intento.IntentoId,
            .revisionLote = vista.Lote.Revision, .revisionRaiz = vista.Raiz.Revision, .revisionArchivo = vista.Archivo.Revision, .completa = revision.Completa, .coincide = revision.Coincide, .codigo = revision.Codigo,
            .capacidadMetadatos = capacidad.Disponible, .motivoCapacidad = capacidad.Codigo, .observacion = _proteger(PerfilImportacionJson.Escribir(observacion)), .caducaUtc = observacion.caducaUtc,
            .diferencias = revision.Diferencias.Select(Function(c) New DiferenciaRevisionDocumentoImportacion With {.clave = c.Clave, .campo = c.Campo, .actual = c.Actual, .esperado = c.Esperado}).ToList()}
    End Function
    Private Shared Function Acotar(revision As RevisionDocumentoImportacion) As RevisionDocumentoImportacion
        If revision Is Nothing Then Return Nothing
        If revision.Campos.Count > 256 OrElse revision.Campos.Any(Function(c) (c.Actual IsNot Nothing AndAlso c.Actual.Length > 4096) OrElse (c.Esperado IsNot Nothing AndAlso c.Esperado.Length > 4096)) Then Return RevisionDocumentoImportacion.Incompleta("REVISION_TAMANO_EXCEDIDO", "DOCUMENTO:INCORPORACION")
        Try
            PerfilImportacionJson.Escribir(revision)
        Catch ex As PerfilImportacionException
            Return RevisionDocumentoImportacion.Incompleta("REVISION_TAMANO_EXCEDIDO", "DOCUMENTO:INCORPORACION")
        End Try
        Return revision
    End Function
    Private Shared Function Fallo(codigo As String) As PerfilImportacionException
        Return New PerfilImportacionException(codigo, "No se pudo completar la revisión. Actualiza el estado y consulta de nuevo.")
    End Function
End Class
