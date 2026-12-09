Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq

Public NotInheritable Class ServicioContinuidadSeguraImportacion
    Private ReadOnly _identidad As Func(Of ContextoImportacionCarpetas)
    Private ReadOnly _contexto As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas)
    Private ReadOnly _destino As Func(Of String, ContextoImportacionCarpetas)
    Private ReadOnly _autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion)
    Private ReadOnly _consultar As Func(Of ContextoImportacionCarpetas, ConsultarContinuidadSeguraSolicitud, VistaContinuidadSeguraImportacion)
    Private ReadOnly _historial As Func(Of ContextoImportacionCarpetas, String, String, String, ContinuidadSeguraOperacionResultado)
    Private ReadOnly _excluir As Func(Of VistaRecuperacionDocumentoV2Importacion, DocumentoAlmacenamientoV2Importacion, IExclusionRetornoDocumentoImportacion)
    Private ReadOnly _guardar As Func(Of ContextoImportacionCarpetas, VistaContinuidadSeguraImportacion, ContinuarPendientesSegurosSolicitud, String, List(Of String), Action, ContinuidadSeguraOperacionResultado)
    Private ReadOnly _proteger As Func(Of String, String)
    Private ReadOnly _leerProtegido As Func(Of String, String)
    Private ReadOnly _ahora As Func(Of DateTime)
    Friend Sub New(identidad As Func(Of ContextoImportacionCarpetas), contexto As Func(Of ContextoImportacionCarpetas, String, ContextoImportacionCarpetas), destino As Func(Of String, ContextoImportacionCarpetas), autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion), consultar As Func(Of ContextoImportacionCarpetas, ConsultarContinuidadSeguraSolicitud, VistaContinuidadSeguraImportacion), historial As Func(Of ContextoImportacionCarpetas, String, String, String, ContinuidadSeguraOperacionResultado), excluir As Func(Of VistaRecuperacionDocumentoV2Importacion, DocumentoAlmacenamientoV2Importacion, IExclusionRetornoDocumentoImportacion), guardar As Func(Of ContextoImportacionCarpetas, VistaContinuidadSeguraImportacion, ContinuarPendientesSegurosSolicitud, String, List(Of String), Action, ContinuidadSeguraOperacionResultado), proteger As Func(Of String, String), leerProtegido As Func(Of String, String), Optional ahora As Func(Of DateTime) = Nothing)
        If identidad Is Nothing OrElse contexto Is Nothing OrElse destino Is Nothing OrElse autorizar Is Nothing OrElse consultar Is Nothing OrElse historial Is Nothing OrElse excluir Is Nothing OrElse guardar Is Nothing OrElse proteger Is Nothing OrElse leerProtegido Is Nothing Then Throw New ArgumentNullException()
        _identidad = identidad : _contexto = contexto : _destino = destino : _autorizar = autorizar : _consultar = consultar : _historial = historial : _excluir = excluir : _guardar = guardar : _proteger = proteger : _leerProtegido = leerProtegido : _ahora = If(ahora, Function() DateTime.UtcNow)
    End Sub
    Private Function Autorizar(loteId As String) As ContextoImportacionCarpetas
        If Not ValidadorPerfilImportacion.ReferenciaValida(loteId) Then Throw ContinuidadSeguraImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim identidad = _identidad()
        If identidad Is Nothing OrElse Not identidad.PuedeImportar Then Throw ContinuidadSeguraImportacion.Fallo("ACCESO_DENEGADO")
        Dim referencia = _contexto(identidad, loteId)
        If referencia Is Nothing OrElse referencia.UsuarioRef <> identidad.UsuarioRef OrElse referencia.AmbitoRef <> identidad.AmbitoRef Then Throw ContinuidadSeguraImportacion.Fallo("ACCESO_DENEGADO")
        Dim contexto = _destino(referencia.NivelRef)
        If Not CoordinadorImportacionCarpetas.MismoContextoControl(contexto, referencia) OrElse Not contexto.PuedeImportar Then Throw ContinuidadSeguraImportacion.Fallo("ACCESO_DENEGADO")
        Return contexto
    End Function
    Private Function Leer(contexto As ContextoImportacionCarpetas, s As ConsultarContinuidadSeguraSolicitud) As VistaContinuidadSeguraImportacion
        Dim v = _consultar(contexto, s)
        If v Is Nothing OrElse v.Lote Is Nothing OrElse v.Lote.Snapshot Is Nothing OrElse v.Lote.Snapshot.Configuracion Is Nothing OrElse v.Lote.LoteId <> s.loteId OrElse Not CoordinadorImportacionCarpetas.MismoContextoControl(v.Lote.Contexto, contexto) Then Throw ContinuidadSeguraImportacion.Fallo("ACCESO_DENEGADO")
        _autorizar(contexto, v.Lote.Snapshot.Configuracion)
        If v.Pagina <> s.pagina OrElse v.TamanoPagina <> s.tamanoPagina OrElse v.ArchivoId <> s.archivoId OrElse v.Recursos.Count > s.tamanoPagina OrElse v.Exclusiones.Count > ContinuidadSeguraImportacion.MaximoExclusiones Then Throw ContinuidadSeguraImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
        If v.Lote.Revision <> s.revisionEsperada Then Throw ContinuidadSeguraImportacion.Fallo("CONFLICTO_REVISION")
        Return v
    End Function
    Public Function Consultar(s As ConsultarContinuidadSeguraSolicitud) As ContinuidadSeguraConsultaResultado
        ContinuidadSeguraImportacion.ValidarConsulta(s)
        Dim contexto = Autorizar(s.loteId), v = Leer(contexto, s), caduca = _ahora().ToUniversalTime().AddMinutes(5).ToString("o", CultureInfo.InvariantCulture)
        Dim observacion As New ObservacionContinuidadSeguraImportacion With {.LoteId = s.loteId, .ContextoHash = CorreccionNombreImportacion.Huella(contexto), .RevisionLote = v.Lote.Revision, .VistaHash = ContinuidadSeguraImportacion.Huella(v), .Pagina = s.pagina, .TamanoPagina = s.tamanoPagina, .CaducaUtc = caduca, .ArchivoId = s.archivoId}
        Dim motivo = ContinuidadSeguraImportacion.Motivo(v)
        Return New ContinuidadSeguraConsultaResultado With {.loteId = s.loteId, .revisionLote = v.Lote.Revision, .estado = v.Lote.Estado, .detencionSolicitada = v.Lote.DetencionSolicitada, .pagina = s.pagina, .tamanoPagina = s.tamanoPagina, .hayMas = v.HayMas, .puedeContinuar = motivo Is Nothing, .motivo = motivo, .recursos = v.Recursos, .excluidos = v.Exclusiones.Select(Function(e) e.Operacion.Archivo.ArchivoId).ToList(), .observacion = _proteger(PerfilImportacionJson.Escribir(observacion)), .caducaUtc = caduca}
    End Function
    Public Function ConsultarResultado(s As ConsultarResultadoContinuidadSolicitud) As ContinuidadSeguraOperacionResultado
        If s Is Nothing OrElse Not ContinuidadSeguraImportacion.ClaveValida(s.claveOperacion) Then Throw ContinuidadSeguraImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim contexto = Autorizar(s.loteId)
        'La composición reautoriza recursos al leer el historial; no usa un
        'token vencido para repetir un efecto ni para levantar una pausa nueva.
        Return _historial(contexto, s.loteId, s.claveOperacion, Nothing)
    End Function
    Public Function Continuar(s As ContinuarPendientesSegurosSolicitud) As ContinuidadSeguraOperacionResultado
        ContinuidadSeguraImportacion.ValidarConsulta(s)
        If Not ContinuidadSeguraImportacion.ClaveValida(s.claveOperacion) OrElse String.IsNullOrEmpty(s.observacion) OrElse s.observacion.Length > 8192 Then Throw ContinuidadSeguraImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim contexto = Autorizar(s.loteId), hash = CorreccionNombreImportacion.Huella(New With {.solicitud = s, .contexto = contexto})
        Dim historico = _historial(contexto, s.loteId, s.claveOperacion, hash)
        If historico IsNot Nothing Then Return historico
        Dim o As ObservacionContinuidadSeguraImportacion
        Try
            Dim texto = _leerProtegido(s.observacion)
            o = PerfilImportacionJson.Leer(Of ObservacionContinuidadSeguraImportacion)(texto)
            If PerfilImportacionJson.Escribir(o) <> texto Then Throw ContinuidadSeguraImportacion.Fallo("OBSERVACION_NO_VALIDA")
        Catch ex As Exception
            Throw ContinuidadSeguraImportacion.Fallo("OBSERVACION_NO_VALIDA")
        End Try
        Dim caduca As DateTimeOffset
        If o Is Nothing OrElse o.Version <> 1 OrElse o.LoteId <> s.loteId OrElse o.RevisionLote <> s.revisionEsperada OrElse o.ContextoHash <> CorreccionNombreImportacion.Huella(contexto) OrElse o.Pagina <> s.pagina OrElse o.TamanoPagina <> s.tamanoPagina OrElse o.ArchivoId <> s.archivoId OrElse Not DateTimeOffset.TryParseExact(o.CaducaUtc, "o", CultureInfo.InvariantCulture, DateTimeStyles.None, caduca) OrElse caduca.UtcDateTime <= _ahora().ToUniversalTime() OrElse caduca.UtcDateTime > _ahora().ToUniversalTime().AddMinutes(5) Then Throw ContinuidadSeguraImportacion.Fallo("OBSERVACION_NO_VALIDA")
        Dim vista = Leer(contexto, s)
        If ContinuidadSeguraImportacion.Motivo(vista) IsNot Nothing OrElse o.VistaHash <> ContinuidadSeguraImportacion.Huella(vista) Then Throw ContinuidadSeguraImportacion.Fallo("CONFLICTO_REVISION")
        Using exclusiones As New ExclusionesContinuidadSeguraImportacion(vista.Exclusiones, _excluir)
            Dim resultado As ContinuidadSeguraOperacionResultado = Nothing
            exclusiones.ConservarDurante(Sub()
                                            resultado = _guardar(contexto, vista, s, hash, exclusiones.Pruebas(),
                                                Sub()
                                                    _autorizar(contexto, vista.Lote.Snapshot.Configuracion)
                                                    exclusiones.Validar()
                                                End Sub)
                                        End Sub)
            Return resultado
        End Using
    End Function
End Class

Friend NotInheritable Class ExclusionesContinuidadSeguraImportacion
    Implements IDisposable
    Private ReadOnly _guardas As New List(Of IExclusionRetornoDocumentoImportacion)
    Friend Sub New(vistas As List(Of VistaRecuperacionDocumentoV2Importacion), abrir As Func(Of VistaRecuperacionDocumentoV2Importacion, DocumentoAlmacenamientoV2Importacion, IExclusionRetornoDocumentoImportacion))
        If vistas Is Nothing OrElse vistas.Count > ContinuidadSeguraImportacion.MaximoExclusiones OrElse abrir Is Nothing Then Throw ContinuidadSeguraImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
        Try
            For Each v In vistas
                Dim guarda = abrir(v, MySqlImportacionCarpetasRepository.ClasificarRetornoInciertoContinuidad(v))
                If guarda Is Nothing Then Throw ContinuidadSeguraImportacion.Fallo("CAPACIDAD_NO_DISPONIBLE")
                _guardas.Add(guarda) : guarda.Validar()
            Next
        Catch
            Dispose() : Throw
        End Try
    End Sub
    Friend Sub Validar()
        For Each guarda In _guardas
            guarda.Validar()
        Next
    End Sub
    Friend Function Pruebas() As List(Of String)
        Validar() : Return _guardas.Select(Function(g) g.PruebaActualHash).ToList()
    End Function
    Friend Sub ConservarDurante(accion As Action)
        Conservar(0, accion)
    End Sub
    Private Sub Conservar(indice As Integer, accion As Action)
        If indice = _guardas.Count Then
            accion() : Return
        End If
        _guardas(indice).ConservarDurante(Sub() Conservar(indice + 1, accion))
    End Sub
    Public Sub Dispose() Implements IDisposable.Dispose
        For indice = _guardas.Count - 1 To 0 Step -1
            _guardas(indice).Dispose()
        Next
        _guardas.Clear()
    End Sub
End Class
