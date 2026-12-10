Option Strict On
Option Compare Binary
Imports System
Imports System.Globalization
Imports System.Linq

Public NotInheritable Class ServicioRestauracionDocumentoImportacion
    Private ReadOnly _identidad As Func(Of ContextoImportacionCarpetas)
    Private ReadOnly _referencia As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas)
    Private ReadOnly _destino As Func(Of String, ContextoImportacionCarpetas)
    Private ReadOnly _autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion)
    Private ReadOnly _leer As Func(Of ContextoImportacionCarpetas, String, String, VistaRestauracionDocumentoImportacion)
    Private ReadOnly _historial As Func(Of ContextoImportacionCarpetas, String, String, String, RestauracionDocumentoOperacionResultado)
    Private ReadOnly _abrir As Func(Of VistaRestauracionDocumentoImportacion, IGuardiaRestauracionDocumentoImportacion)
    Private ReadOnly _guardar As Func(Of ContextoImportacionCarpetas, VistaRestauracionDocumentoImportacion, RestaurarMetadatosDocumentoSolicitud, String, IGuardiaRestauracionDocumentoImportacion, Action, RestauracionDocumentoOperacionResultado)
    Private ReadOnly _proteger As Func(Of String, String)
    Private ReadOnly _desproteger As Func(Of String, String)
    Private ReadOnly _ahora As Func(Of DateTime)
    Friend Sub New(identidad As Func(Of ContextoImportacionCarpetas), referencia As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas), destino As Func(Of String, ContextoImportacionCarpetas), autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion), leer As Func(Of ContextoImportacionCarpetas, String, String, VistaRestauracionDocumentoImportacion), historial As Func(Of ContextoImportacionCarpetas, String, String, String, RestauracionDocumentoOperacionResultado), abrir As Func(Of VistaRestauracionDocumentoImportacion, IGuardiaRestauracionDocumentoImportacion), guardar As Func(Of ContextoImportacionCarpetas, VistaRestauracionDocumentoImportacion, RestaurarMetadatosDocumentoSolicitud, String, IGuardiaRestauracionDocumentoImportacion, Action, RestauracionDocumentoOperacionResultado), proteger As Func(Of String, String), desproteger As Func(Of String, String), Optional ahora As Func(Of DateTime) = Nothing)
        If identidad Is Nothing OrElse referencia Is Nothing OrElse destino Is Nothing OrElse autorizar Is Nothing OrElse leer Is Nothing OrElse historial Is Nothing OrElse abrir Is Nothing OrElse guardar Is Nothing OrElse proteger Is Nothing OrElse desproteger Is Nothing Then Throw New ArgumentNullException()
        _identidad = identidad : _referencia = referencia : _destino = destino : _autorizar = autorizar : _leer = leer : _historial = historial : _abrir = abrir : _guardar = guardar : _proteger = proteger : _desproteger = desproteger : _ahora = If(ahora, Function() DateTime.UtcNow)
    End Sub
    Private Function Autorizar(loteId As String) As ContextoImportacionCarpetas
        If Not ValidadorPerfilImportacion.ReferenciaValida(loteId) Then Throw RestauracionDocumentoImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw RestauracionDocumentoImportacion.Fallo("ACCESO_DENEGADO")
        Dim referencia = _referencia(identidad, loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw RestauracionDocumentoImportacion.Fallo("ACCESO_DENEGADO")
        Dim contexto = _destino(referencia.NivelRef)
        If contexto Is Nothing OrElse Not contexto.PuedeImportar OrElse Not CoordinadorImportacionCarpetas.MismoContextoControl(contexto, referencia) Then Throw RestauracionDocumentoImportacion.Fallo("ACCESO_DENEGADO")
        Return contexto
    End Function
    Private Function Leer(contexto As ContextoImportacionCarpetas, s As ConsultarRestauracionDocumentoSolicitud) As VistaRestauracionDocumentoImportacion
        Dim v = _leer(contexto, s.loteId, s.intentoId)
        If v Is Nothing OrElse v.Control Is Nothing Then Throw RestauracionDocumentoImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
        CoordinadorImportacionCarpetas.ValidarVistaReconciliacion(v.Control, contexto, s.loteId, s.intentoId)
        _autorizar(contexto, v.Control.Lote.Snapshot.Configuracion)
        If v.Control.Archivo Is Nothing OrElse v.Control.Intento.Fase <> "ALMACENAR" OrElse Not CoordinadorImportacionCarpetas.PuedeReconciliar(v.Control) Then Throw RestauracionDocumentoImportacion.Fallo("OPERACION_NO_PERMITIDA")
        If v.Control.Lote.Revision <> s.revisionEsperada Then Throw RestauracionDocumentoImportacion.Fallo("CONFLICTO_REVISION")
        MySqlImportacionCarpetasRepository.ClasificarRetornoInciertoRestauracion(v.Protocolo)
        RestauracionDocumentoImportacion.ValidarVinculo(v)
        Return v
    End Function
    Public Function Consultar(s As ConsultarRestauracionDocumentoSolicitud) As ConsultaRestauracionDocumentoResultado
        RestauracionDocumentoImportacion.ValidarSolicitud(s)
        Dim contexto = Autorizar(s.loteId), v = Leer(contexto, s), c = v.Control, r = c.Intento.Resultado
        Dim salida As New ConsultaRestauracionDocumentoResultado With {.loteId = s.loteId, .raizId = c.Raiz.RaizId, .archivoId = c.Archivo.ArchivoId, .intentoId = s.intentoId, .documentoId = r.DocumentoId, .inventarioId = r.InventarioId, .revisionLote = c.Lote.Revision, .revisionArchivo = c.Archivo.Revision, .motivo = RestauracionDocumentoImportacion.Motivo(v)}
        If v.Revision IsNot Nothing AndAlso salida.motivo <> "REVISION_TAMANO_EXCEDIDO" Then salida.diferencias = v.Revision.Diferencias.Select(Function(d) New DiferenciaRevisionDocumentoImportacion With {.clave = d.Clave, .campo = d.Campo, .actual = d.Actual, .esperado = d.Esperado}).ToList()
        If salida.motivo IsNot Nothing Then Return salida
        Try
            Using guarda = _abrir(v)
                If guarda Is Nothing Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_DISPONIBLE")
                guarda.Validar()
                Dim actual = Leer(contexto, s)
                If RestauracionDocumentoImportacion.Huella(v) <> RestauracionDocumentoImportacion.Huella(actual) Then Throw RestauracionDocumentoImportacion.Fallo("CONFLICTO_REVISION")
                Dim o As New ObservacionRestauracionDocumentoImportacion With {.LoteId = s.loteId, .IntentoId = s.intentoId, .Revision = s.revisionEsperada, .ContextoHash = CorreccionNombreImportacion.Huella(contexto), .VistaHash = RestauracionDocumentoImportacion.Huella(v), .PruebaHash = guarda.PruebaHash, .CaducaUtc = _ahora().ToUniversalTime().AddMinutes(5).ToString("o", CultureInfo.InvariantCulture)}
                salida.observacion = _proteger(PerfilImportacionJson.Escribir(o)) : salida.caducaUtc = o.CaducaUtc : salida.puedeRestaurar = True
            End Using
        Catch ex As PerfilImportacionException
            If {"ACCESO_DENEGADO", "SESION_REQUERIDA", "CONFLICTO_REVISION"}.Contains(ex.Codigo) Then Throw
            salida.motivo = "ORIGINAL_DOCUMENTAL_NO_ACREDITADO"
        End Try
        Return salida
    End Function
    Public Function ConsultarResultado(s As ConsultarResultadoRestauracionSolicitud) As RestauracionDocumentoOperacionResultado
        If s Is Nothing OrElse Not ContinuidadSeguraImportacion.ClaveValida(s.claveOperacion) Then Throw RestauracionDocumentoImportacion.Fallo("SOLICITUD_INVALIDA")
        Return _historial(Autorizar(s.loteId), s.loteId, s.claveOperacion, Nothing)
    End Function
    Public Function Restaurar(s As RestaurarMetadatosDocumentoSolicitud) As RestauracionDocumentoOperacionResultado
        RestauracionDocumentoImportacion.ValidarSolicitud(s)
        If Not ContinuidadSeguraImportacion.ClaveValida(s.claveOperacion) OrElse String.IsNullOrEmpty(s.observacion) OrElse s.observacion.Length > 8192 Then Throw RestauracionDocumentoImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim contexto = Autorizar(s.loteId), hash = CorreccionNombreImportacion.Huella(New With {.solicitud = s, .contexto = contexto})
        Dim anterior = _historial(contexto, s.loteId, s.claveOperacion, hash)
        If anterior IsNot Nothing Then Return anterior
        Dim o As ObservacionRestauracionDocumentoImportacion
        Try
            Dim texto = _desproteger(s.observacion)
            o = PerfilImportacionJson.Leer(Of ObservacionRestauracionDocumentoImportacion)(texto)
            If PerfilImportacionJson.Escribir(o) <> texto Then Throw RestauracionDocumentoImportacion.Fallo("OBSERVACION_NO_VALIDA")
        Catch
            Throw RestauracionDocumentoImportacion.Fallo("OBSERVACION_NO_VALIDA")
        End Try
        Dim caduca As DateTimeOffset
        If o Is Nothing OrElse o.Version <> 1 OrElse o.LoteId <> s.loteId OrElse o.IntentoId <> s.intentoId OrElse o.Revision <> s.revisionEsperada OrElse o.ContextoHash <> CorreccionNombreImportacion.Huella(contexto) OrElse Not DateTimeOffset.TryParseExact(o.CaducaUtc, "o", CultureInfo.InvariantCulture, DateTimeStyles.None, caduca) OrElse caduca.UtcDateTime <= _ahora().ToUniversalTime() OrElse caduca.UtcDateTime > _ahora().ToUniversalTime().AddMinutes(5) Then Throw RestauracionDocumentoImportacion.Fallo("OBSERVACION_NO_VALIDA")
        Dim v = Leer(contexto, s)
        If RestauracionDocumentoImportacion.Motivo(v) IsNot Nothing OrElse o.VistaHash <> RestauracionDocumentoImportacion.Huella(v) Then Throw RestauracionDocumentoImportacion.Fallo("CONFLICTO_REVISION")
        Using guarda = _abrir(v)
            If guarda Is Nothing OrElse guarda.PruebaHash <> o.PruebaHash Then Throw RestauracionDocumentoImportacion.Fallo("ORIGINAL_DOCUMENTAL_NO_COINCIDE")
            Dim resultado As RestauracionDocumentoOperacionResultado = Nothing
            guarda.ConservarDurante(Sub()
                                        resultado = _guardar(contexto, v, s, hash, guarda,
                                            Sub()
                                                If caduca.UtcDateTime <= _ahora().ToUniversalTime() Then Throw RestauracionDocumentoImportacion.Fallo("OBSERVACION_NO_VALIDA")
                                                _autorizar(contexto, v.Control.Lote.Snapshot.Configuracion)
                                            End Sub)
                                    End Sub)
            If resultado Is Nothing OrElse Not resultado.verificado OrElse resultado.loteId <> s.loteId OrElse resultado.intentoId <> s.intentoId OrElse resultado.archivoId <> v.Control.Archivo.ArchivoId OrElse resultado.documentoId <> v.Control.Intento.Resultado.DocumentoId OrElse resultado.inventarioId <> v.Control.Intento.Resultado.InventarioId OrElse resultado.claveOperacion <> s.claveOperacion Then Throw RestauracionDocumentoImportacion.Fallo("RESULTADO_NO_CONFIRMADO")
            Return resultado
        End Using
    End Function
End Class
