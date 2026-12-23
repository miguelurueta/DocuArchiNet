Option Strict On
Imports System
Imports System.IO
Imports System.Web
Imports System.Web.Services
Imports System.Web.Script.Services

<ScriptService(), WebService(Namespace:="http://tempuri.org/"), WebServiceBinding(ConformsTo:=WsiProfiles.BasicProfile1_1)>
Public Partial Class WebServiceImportacionCarpetas
    Inherits WebService

    Private ReadOnly _capturaOperativa As Func(Of HttpContext, String, Object, DiagnosticoOperacionImportacion.Captura)
    Private ReadOnly _autoridadOperativa As ImportacionCarpetasContextAdapter
    Private ReadOnly _politicaOperativa As Func(Of LimitesImportacionCarpetas)
    Private ReadOnly _preparacionOperativa As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioPreparacionImportacion)
    Private ReadOnly _recepcionOperativa As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioRecepcionImportacion)
    Private ReadOnly _consultaOperativa As Func(Of HttpContext, ImportacionCarpetasContextAdapter, ServicioConsultaImportacion)
    Private ReadOnly _coordinacionOperativa As Func(Of HttpContext, ImportacionCarpetasContextAdapter, String, CoordinadorImportacionCarpetas)

    Public Sub New()
        Me.New(New ImportacionCarpetasContextAdapter(),
               Function() LimitesImportacionCarpetas.DesdeContexto(HttpContext.Current),
               AddressOf CrearPreparacionOperativa, Nothing, Nothing, Nothing, AddressOf ComposicionDiagnosticoImportacion.CrearCaptura)
    End Sub

    Friend Sub New(autoridad As ImportacionCarpetasContextAdapter, politica As Func(Of LimitesImportacionCarpetas), preparacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioPreparacionImportacion), Optional recepcion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioRecepcionImportacion) = Nothing, Optional consulta As Func(Of HttpContext, ImportacionCarpetasContextAdapter, ServicioConsultaImportacion) = Nothing, Optional coordinacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, String, CoordinadorImportacionCarpetas) = Nothing)
        Me.New(autoridad, politica, preparacion, recepcion, consulta, coordinacion, Nothing)
    End Sub

    Friend Sub New(autoridad As ImportacionCarpetasContextAdapter, politica As Func(Of LimitesImportacionCarpetas), preparacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioPreparacionImportacion), recepcion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, LimitesImportacionCarpetas, ServicioRecepcionImportacion), consulta As Func(Of HttpContext, ImportacionCarpetasContextAdapter, ServicioConsultaImportacion), coordinacion As Func(Of HttpContext, ImportacionCarpetasContextAdapter, String, CoordinadorImportacionCarpetas), captura As Func(Of HttpContext, String, Object, DiagnosticoOperacionImportacion.Captura))
        _autoridadOperativa = autoridad : _politicaOperativa = politica : _preparacionOperativa = preparacion
        _capturaOperativa = captura
        _recepcionOperativa = If(recepcion, AddressOf CrearRecepcionOperativa)
        _consultaOperativa = If(consulta, AddressOf CrearConsultaOperativa)
        _coordinacionOperativa = If(coordinacion, AddressOf CrearCoordinacionOperativa)
    End Sub

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function AbrirImportacion(solicitud As AbrirImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarOperativo(solicitud, Function(s, r) s.Abrir(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ListarPerfilesImportacion(solicitud As ListarPerfilesImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarOperativo(solicitud, Function(s, r) s.ListarPerfiles(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function PrepararPlan(<System.Xml.Serialization.XmlElement(Type:=GetType(PrepararPlanImportacionSolicitud))> solicitud As Object) As RespuestaPerfilImportacion
        'ASMX no debe convertir valores JSON a String antes del guard cerrado.
        'El atributo conserva XML tipado; solo el cuerpo releído aporta datos.
        Dim presencia As PrepararPlanImportacionSolicitud = If(solicitud Is Nothing, Nothing, New PrepararPlanImportacionSolicitud())
        Return EjecutarOperativo(presencia, Function(s, r) s.Preparar(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConfirmarPlan(solicitud As ConfirmarPlanImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _recepcionOperativa(http, _autoridadOperativa, limites).Confirmar(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarLote(solicitud As ConsultarLoteImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _consultaOperativa(http, _autoridadOperativa).Consultar(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarUltimoLote(solicitud As ConsultarUltimoLoteImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _consultaOperativa(http, _autoridadOperativa).ConsultarUltimo(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarConfirmacionLote(solicitud As ConsultarConfirmacionImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _consultaOperativa(http, _autoridadOperativa).ConsultarConfirmacion(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarRecursosLote(solicitud As ConsultarRecursosImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _consultaOperativa(http, _autoridadOperativa).ConsultarPagina(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ExportarPaginaLote(solicitud As ConsultarRecursosImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _consultaOperativa(http, _autoridadOperativa).ExportarPagina(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function AvanzarLote(solicitud As AvanzarLoteImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) CoordinadorImportacionCarpetas.AvanzarLote(r, Function(fase) _coordinacionOperativa(http, _autoridadOperativa, fase)))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function SolicitarDetencion(solicitud As DetenerLoteImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "DETENER_LOTE").SolicitarDetencion(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ReanudarLote(solicitud As ReanudarLoteImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "REANUDAR_LOTE").ReanudarLote(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarRecuperacionCreacion(solicitud As ConsultarRecuperacionCreacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "RECONCILIAR").ConsultarRecuperacionCreacion(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ReconciliarRecurso(solicitud As ReconciliarRecursoImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "RECONCILIAR").ReconciliarRecurso(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarReevaluacionValoresArchivo(solicitud As ConsultarReevaluacionValoresSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "MATERIALIZAR_VALORES").ConsultarReevaluacionValoresArchivo(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ReevaluarValoresArchivo(solicitud As ReevaluarValoresArchivoSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "MATERIALIZAR_VALORES").ReevaluarValoresArchivo(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarResultadoReevaluacionValoresArchivo(solicitud As ConsultarResultadoReevaluacionValoresSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "MATERIALIZAR_VALORES").ConsultarResultadoReevaluacionValoresArchivo(r))
    End Function

    Friend Property RevisionDocumentoOperativa As Func(Of HttpContext, ServicioRevisionDocumentoImportacion)
    Friend Property CierreLoteOperativo As Func(Of HttpContext, ServicioCierreLoteImportacion)
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function VerificarCerrarLote(solicitud As VerificarCerrarLoteSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r)
                                                           http.Server.ScriptTimeout = 360
                                                           Return If(CierreLoteOperativo, AddressOf ComposicionCierreLoteImportacion.Crear)(http).VerificarCerrar(r)
                                                       End Function, False)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarResultadoCierreLote(solicitud As ConsultarResultadoCierreLoteSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) If(CierreLoteOperativo, AddressOf ComposicionCierreLoteImportacion.Crear)(http).ConsultarResultado(r), False)
    End Function
    Friend Property ContinuidadSeguraOperativa As Func(Of HttpContext, String, ServicioContinuidadSeguraImportacion)
    Friend Property RestauracionDocumentoOperativa As Func(Of HttpContext, String, ServicioRestauracionDocumentoImportacion)
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarRestauracionDocumento(solicitud As ConsultarRestauracionDocumentoSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) If(RestauracionDocumentoOperativa, AddressOf ComposicionRestauracionDocumentoImportacion.Crear)(http, "CONSULTAR").Consultar(r), False)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarResultadoRestauracion(solicitud As ConsultarResultadoRestauracionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) If(RestauracionDocumentoOperativa, AddressOf ComposicionRestauracionDocumentoImportacion.Crear)(http, "CONSULTAR").ConsultarResultado(r), False)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function RestaurarMetadatosDocumento(solicitud As RestaurarMetadatosDocumentoSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) If(RestauracionDocumentoOperativa, AddressOf ComposicionRestauracionDocumentoImportacion.Crear)(http, "RECONCILIAR").Restaurar(r), False)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarContinuidadSegura(solicitud As ConsultarContinuidadSeguraSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) ServicioContinuidad(http, "CONSULTAR").Consultar(r), False)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarResultadoContinuidad(solicitud As ConsultarResultadoContinuidadSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) ServicioContinuidad(http, "CONSULTAR").ConsultarResultado(r), False)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ContinuarPendientesSeguros(solicitud As ContinuarPendientesSegurosSolicitud) As RespuestaPerfilImportacion
        'El control tiene auditoría durable propia en su misma transacción.
        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) ServicioContinuidad(http, "REANUDAR_LOTE").Continuar(r), False)
    End Function
    Private Function ServicioContinuidad(http As HttpContext, accion As String) As ServicioContinuidadSeguraImportacion
        Return If(ContinuidadSeguraOperativa, AddressOf ComposicionContinuidadSeguraImportacion.Crear)(http, accion)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarRevisionDocumento(solicitud As ReconciliarRecursoImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud,
            Function(http, limites, r)
                Dim servicio = If(RevisionDocumentoOperativa, AddressOf ComposicionRevisionDocumentoImportacion.Crear)
                Return servicio(http).Consultar(r)
            End Function, registrarDiagnostico:=False)
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CerrarReservaSinInicio(solicitud As ReconciliarRecursoImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _coordinacionOperativa(http, _autoridadOperativa, "RECONCILIAR").CerrarReservaSinInicio(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarCorreccionNombre(solicitud As ConsultarCorreccionNombreSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) ComposicionCorreccionNombreImportacion.Crear(http).ConsultarCorreccionNombre(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CorregirNombreArchivo(solicitud As CorregirNombreArchivoSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) ComposicionCorreccionNombreImportacion.Crear(http).CorregirNombreArchivo(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarCorreccionIndices(solicitud As ConsultarCorreccionIndicesSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) ComposicionCorreccionIndicesImportacion.Crear(http).ConsultarCorreccionIndices(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CorregirIndicesArchivo(solicitud As CorregirIndicesArchivoSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) ComposicionCorreccionIndicesImportacion.Crear(http).CorregirIndicesArchivo(r))
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function RecuperarDocumentoV2(solicitud As RecuperarDocumentoV2ImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud,
            Function(http, limites, r)
                CoordinadorImportacionCarpetas.ValidarSolicitudRecuperacionV2(r)
                Return _coordinacionOperativa(http, _autoridadOperativa, "RECUPERAR_DOCUMENTO_V2").RecuperarDocumento(r)
            End Function)
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarRecuperacionDocumentoV2(solicitud As RecuperarDocumentoV2ImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud,
            Function(http, limites, r)
                CoordinadorImportacionCarpetas.ValidarSolicitudRecuperacionV2(r)
                Return _coordinacionOperativa(http, _autoridadOperativa, "RECUPERAR_DOCUMENTO_V2").ConsultarRecuperacionDocumentoV2(r)
            End Function)
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarDiagnosticosImportacion(solicitud As ConsultarDiagnosticosImportacionSolicitud) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) _consultaOperativa(http, _autoridadOperativa).ConsultarDiagnosticos(r))
    End Function

    Private Shared Function CrearConsultaOperativa(http As HttpContext, autoridad As ImportacionCarpetasContextAdapter) As ServicioConsultaImportacion
        Dim maximoPagina = ServicioConsultaImportacion.MaximoPagina
        Dim repositorio As New MySqlImportacionCarpetasRepository(ModuleSessionConnectionStringResolver.Resolve(http, "RA_"))
        Return New ServicioConsultaImportacion(Function() autoridad.Resolver(http), repositorio,
            Function(nivel) autoridad.ResolverDestino(http, nivel, "CONSULTAR"),
            Sub(contexto, configuracion) autoridad.AutorizarRecursos(http, contexto, configuracion, "CONSULTAR"), maximoPagina)
    End Function

    Private Shared Function CrearPreparacionOperativa(http As HttpContext, autoridad As ImportacionCarpetasContextAdapter, limites As LimitesImportacionCarpetas) As ServicioPreparacionImportacion
        Dim catalogos As PerfilImportacionCatalogAdapter = Nothing, coordinador As CoordinadorProveedorIndices = Nothing
        Dim perfiles = CrearSeleccionOperativa(http, autoridad, catalogos, coordinador)
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_")
        Dim repositorio As New MySqlImportacionCarpetasRepository(ra)
        Return New ServicioPreparacionImportacion(Function(nivel) autoridad.ResolverDestino(http, nivel, "PREPARAR"), perfiles, limites, AddressOf repositorio.VerificarEsquema, catalogos, coordinador, AddressOf repositorio.ComprobarCoincidencias, AddressOf repositorio.GuardarPlan,
            validarArchivo:=catalogos.CrearValidadorArchivoPreparacion(http.Server.MapPath("~/")))
    End Function

    Private Shared Function CrearSeleccionOperativa(http As HttpContext, autoridad As ImportacionCarpetasContextAdapter, ByRef catalogos As PerfilImportacionCatalogAdapter, ByRef coordinador As CoordinadorProveedorIndices) As AdaptadorPerfilImportacionOperativa
        Return ComposicionPerfilImportacionOperativa.CrearSeleccion(http, autoridad, catalogos, coordinador)
    End Function

    Private Shared Function CrearRecepcionOperativa(http As HttpContext, autoridad As ImportacionCarpetasContextAdapter, limites As LimitesImportacionCarpetas) As ServicioRecepcionImportacion
        Dim catalogos As PerfilImportacionCatalogAdapter = Nothing, coordinador As CoordinadorProveedorIndices = Nothing
        Dim perfiles = CrearSeleccionOperativa(http, autoridad, catalogos, coordinador)
        Dim repositorio As New MySqlImportacionCarpetasRepository(ModuleSessionConnectionStringResolver.Resolve(http, "RA_"))
        Return New ServicioRecepcionImportacion(Function() autoridad.Resolver(http), AddressOf repositorio.ObtenerContextoPlan,
            Function(nivel) autoridad.ResolverDestino(http, nivel, "CONFIRMAR"), AddressOf repositorio.ObtenerPlan,
            Sub(contexto, configuracion) autoridad.AutorizarRecursos(http, contexto, configuracion, "CONFIRMAR"), perfiles,
            AddressOf repositorio.ComprobarCoincidencias, AddressOf repositorio.ConfirmarPlan, limites)
    End Function

    Private Function EjecutarOperativo(Of T As Class)(solicitud As T, accion As Func(Of ServicioPreparacionImportacion, T, Object)) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativa(solicitud, Function(http, limites, r) accion(_preparacionOperativa(http, _autoridadOperativa, limites), r))
    End Function

    Private Function EjecutarEntradaOperativa(Of T As Class)(solicitud As T, accion As Func(Of HttpContext, LimitesImportacionCarpetas, T, Object)) As RespuestaPerfilImportacion
        Return EjecutarEntradaOperativaNucleo(solicitud, accion, True)
    End Function

    Private Function EjecutarEntradaOperativaNucleo(Of T As Class)(solicitud As T, accion As Func(Of HttpContext, LimitesImportacionCarpetas, T, Object), registrarDiagnostico As Boolean) As RespuestaPerfilImportacion
        Dim salida As New RespuestaPerfilImportacion With {.operacionId = Guid.NewGuid().ToString("N")}
        Dim http = HttpContext.Current
        DiagnosticoOperacionImportacion.InstalarCaptura(http, Nothing)
        Dim captura As DiagnosticoOperacionImportacion.Captura = Nothing
        If http IsNot Nothing Then
            http.Items("DOC120_OPERACION") = salida.operacionId
            http.Items.Remove("DOC120_INCIDENCIAS")
        End If
        Dim faseDiagnostico = If(TypeOf solicitud Is PrepararPlanImportacionSolicitud OrElse TypeOf solicitud Is ISolicitudPreparacionSegmentada, "PREPARACION", If(TypeOf solicitud Is ConfirmarPlanImportacionSolicitud, "CONFIRMACION", "OPERATIVA"))
        If TypeOf solicitud Is ConsultarRecuperacionRecepcionSolicitud OrElse TypeOf solicitud Is RecuperarRecepcionSolicitud OrElse TypeOf solicitud Is ConsultarResultadoRecuperacionRecepcionSolicitud Then faseDiagnostico = "RECEPCION"
        Try
            'No comparte Resolver, guard ni Ejecutar de administracion DOC-110.
            Dim contexto = _autoridadOperativa.Resolver(http)
            Dim limites = _politicaOperativa()
            Dim entrada = ImportacionCarpetasRequestGuard.LeerJson(Of T)(http, contexto, limites)
            If registrarDiagnostico AndAlso _capturaOperativa IsNot Nothing Then
                Try
                    captura = _capturaOperativa(http, salida.operacionId, entrada)
                    DiagnosticoOperacionImportacion.InstalarCaptura(http, captura)
                Catch ex As Exception
                    'DIAG-IC-23: canal independiente, sin otra instalacion ni efecto.
                    DiagnosticoOperacionImportacion.RegistrarTecnico(ex, faseDiagnostico, salida.operacionId, "CAPTURA_DIAGNOSTICO")
                    salida.diagnostico = New PersistenciaDiagnosticoImportacionResultado With {.operacionId = salida.operacionId, .estadoPersistencia = "NO_DISPONIBLE"}
                End Try
            End If
            Dim avanceDiagnostico = TryCast(entrada, AvanzarLoteImportacionSolicitud)
            MedicionAlmacenamientoImportacion.Preparar(http, avanceDiagnostico)
            If avanceDiagnostico IsNot Nothing Then faseDiagnostico = If({"CREAR_EXPEDIENTE", "RETOMAR_CREACION"}.Contains(avanceDiagnostico.fase), "CREACION", If(avanceDiagnostico.fase = "MATERIALIZAR_VALORES", "MATERIALIZAR_VALORES", "ALMACENAMIENTO"))
            If solicitud Is Nothing Then Throw New PerfilImportacionException("SOLICITUD_INVALIDA", "La solicitud es obligatoria.")
            salida.datos = ProyectarFechaPreparacion(accion(http, limites, entrada))
            Dim fase = TryCast(salida.datos, AvanceLoteImportacionResultado)
            Dim recuperacion = TryCast(salida.datos, RecuperacionDocumentoImportacionResultado)
            Dim recuperacionRecepcion = TryCast(salida.datos, RecuperacionRecepcionResultado)
            If recuperacionRecepcion IsNot Nothing Then
                salida.ok = True : salida.codigo = "OK"
                salida.mensaje = If(recuperacionRecepcion.accion = RecuperacionRecepcionImportacion.AccionCerrar, "Intento de recepción cerrado sin efectos documentales. El nuevo envío requiere una acción separada.", "Recepción del PDF confirmada sin volver a enviarlo; consulta su estado documental.")
            ElseIf recuperacion IsNot Nothing Then
                salida.ok = True : salida.codigo = recuperacion.codigo
                salida.mensaje = If(recuperacion.cierreSinInvocacion, "Ejecución cerrada sin invocación; no confirma un documento.", "Documento confirmado mediante verificación de la identidad observada.")
            ElseIf fase IsNot Nothing AndAlso fase.estado = "INCIERTO" Then
                salida.codigo = "RESULTADO_INCIERTO" : salida.mensaje = "Consulte la evidencia del intento antes de continuar."
            ElseIf fase IsNot Nothing AndAlso fase.estado = "RECHAZADO" Then
                salida.codigo = "ARCHIVO_RECHAZADO" : salida.mensaje = "El archivo no puede avanzar con los valores disponibles."
            Else
                salida.ok = True : salida.codigo = "OK" : salida.mensaje = "Operación completada."
            End If
        Catch ex As ConfiguracionPerfilImportacionException
            DiagnosticoOperacionImportacion.Publicar(salida, ex)
            DiagnosticoOperacionImportacion.Registrar(ex, faseDiagnostico, salida.operacionId)
        Catch ex As ArchivoNoDisponibleImportacionException
            salida.codigo = ex.Codigo : salida.mensaje = "El original de este archivo no esta disponible; decide si continuar con los demas o pausar."
            salida.datos = New With {.loteId = ex.LoteId, .archivoId = ex.ArchivoId, .raizId = ex.RaizId, .fase = ex.Fase, .causa = ex.Causa, .certeza = "NO_INICIADO"}
            DiagnosticoOperacionImportacion.EstadoDiagnostico("NO_INICIADO")
            DiagnosticoOperacionImportacion.Registrar(ex, faseDiagnostico, salida.operacionId)
        Catch ex As PerfilImportacionException
            DiagnosticoOperacionImportacion.Publicar(salida, ex)
            DiagnosticoOperacionImportacion.Registrar(ex, faseDiagnostico, salida.operacionId)
        Catch ex As Exception
            salida.codigo = "ERROR_INTERNO"
            salida.mensaje = "No se confirmó la operación. Consulte su estado antes de repetir."
            DiagnosticoOperacionImportacion.Registrar(ex, faseDiagnostico, salida.operacionId)
        End Try
        DiagnosticoOperacionImportacion.Adjuntar(salida)
        If captura IsNot Nothing Then salida.diagnostico = captura.Finalizar(salida)
        DiagnosticoOperacionImportacion.InstalarCaptura(http, Nothing)
        MedicionAlmacenamientoImportacion.Adjuntar(http)
        If http IsNot Nothing Then
            http.Response.TrySkipIisCustomErrors = True
            http.Response.SuppressFormsAuthenticationRedirect = True
            http.Response.Cache.SetCacheability(HttpCacheability.NoCache)
            http.Response.Cache.SetNoStore()
            http.Response.StatusCode = EstadoHttp(salida)
        End If
        Return salida
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ListarPerfiles(solicitud As ListarPerfilesSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Listar(c, New FiltroPerfilesImportacion With {.Pagina = r.pagina, .TamanoPagina = r.tamanoPagina, .Codigo = r.codigo, .Nombre = r.nombre, .Activo = r.activo, .Termino = r.termino}))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ObtenerPerfil(solicitud As ObtenerPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Obtener(c, r.perfilId, r.versionId))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarHistorial(solicitud As HistorialPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Historial(c, r.perfilId, r.pagina, r.tamanoPagina))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarCatalogo(solicitud As CatalogoPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) a.Consultar(c, r.catalogo, r.configuracion, r.pagina, r.tamanoPagina, r.referencia))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarProveedores(solicitud As CatalogoProveedoresSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.ListarProveedores(c, r.pagina, r.tamanoPagina, r.proveedorId, r.versionId))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarMetadatosProveedor(solicitud As MetadatosProveedorSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) MetadatosProveedor(c, r))
    End Function
    Private Function MetadatosProveedor(c As ContextoPerfilImportacion, r As MetadatosProveedorSolicitud) As Object
        Dim http = HttpContext.Current
        Dim autorizacion As New PerfilImportacionContextAdapter()
        autorizacion.AutorizarProveedores(http, c)
        Dim politica = PoliticaActual(c)
        Dim consulta As New MetadatosProveedorIndices(politica, Function(aliasOrigen) If(aliasOrigen = "RA", ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), If(aliasOrigen = "DA", ModuleSessionConnectionStringResolver.Resolve(http, "DA_"), Nothing)))
        Return consulta.Consultar(c, r.tipo, r.conexionRef, r.tabla, r.pagina)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CrearPerfil(solicitud As CrearPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Crear(c, r.codigo, r.nombre, r.descripcion))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function GuardarBorrador(solicitud As GuardarPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Guardar(c, r.perfilId, Version(r)))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function EnsayarReglas(solicitud As EnsayarPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Ensayar(c, r.perfilId, Version(r), r.ejemplos))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function PublicarVersion(solicitud As PublicarPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.Publicar(c, r.perfilId, r.versionId, r.revisionPerfilEsperada, r.revisionVersionEsperada))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CrearVersion(solicitud As CrearVersionPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.CrearVersion(c, r.perfilId, r.versionOrigenId, r.revisionPerfilEsperada, r.revisionOrigenEsperada))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ActualizarCabecera(solicitud As CabeceraPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.ActualizarCabecera(c, r.perfilId, r.revisionPerfilEsperada, r.nombre, r.descripcion))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CambiarDisponibilidad(solicitud As DisponibilidadPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) s.CambiarDisponibilidad(c, r.perfilId, r.revisionPerfilEsperada, r.activo))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ValidarSeleccionPerfil(solicitud As SeleccionPerfilSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) New With {.nivelRef = r.nivelRef, .perfil = s.Seleccionar(c, r.perfilId, r.versionId, r.nivelRef, r.proposito)})
    End Function

    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CambiarDisponibilidadProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "DISPONIBILIDAD", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CrearProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "CREAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CrearVersionProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "VERSION", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function EnsayarProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "ENSAYAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function GuardarProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "GUARDAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ListarAdministracionProveedores(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "LISTAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ObtenerAdministracionProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "OBTENER", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function PublicarProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "PUBLICAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ValidarProveedor(solicitud As SolicitudProveedorAdmin) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarProveedor(c, "VALIDAR", r))
    End Function
    Private Function PoliticaActual(c As ContextoPerfilImportacion) As PoliticaFuentesProveedor
        Return New MySqlFuenteImportacionRepository(ModuleSessionConnectionStringResolver.Resolve(HttpContext.Current, "RA_")).CargarPolitica(c, RestriccionTablas())
    End Function
    Private Function RestriccionTablas() As RestriccionTablasFuente
        Return New RestriccionTablasFuente(System.Configuration.ConfigurationManager.AppSettings("Doc110.Fuentes.TablasAdicionales"))
    End Function
    Private Function MetadatosFuente(c As ContextoPerfilImportacion) As MetadatosFuenteImportacion
        Dim http = HttpContext.Current
        Return New MetadatosFuenteImportacion(Function(aliasOrigen) If(aliasOrigen = "RA", ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), If(aliasOrigen = "DA", ModuleSessionConnectionStringResolver.Resolve(http, "DA_"), Nothing)), RestriccionTablas())
    End Function
    Private Function AdministrarFuente(c As ContextoPerfilImportacion, accion As String, r As SolicitudFuenteImportacion) As Object
        Dim autorizacion As New PerfilImportacionContextAdapter()
        autorizacion.AutorizarFuentes(HttpContext.Current, c)
        Dim meta = MetadatosFuente(c)
        Dim servicio As New ServicioFuenteImportacion(New MySqlFuenteImportacionRepository(ModuleSessionConnectionStringResolver.Resolve(HttpContext.Current, "RA_")), AddressOf meta.Validar)
        Return servicio.Ejecutar(c, accion, r)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ConsultarMetadatosFuente(solicitud As MetadatosProveedorSolicitud) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r)
                                      Dim autorizacion As New PerfilImportacionContextAdapter()
                                      autorizacion.AutorizarFuentes(HttpContext.Current, c)
                                      Return MetadatosFuente(c).Consultar(c, r.tipo, r.conexionRef, r.tabla, r.pagina)
                                  End Function)
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ListarFuentes(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "LISTAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ObtenerFuente(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "OBTENER", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function HistorialFuente(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "HISTORIAL", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function CrearFuente(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "ALTA", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function GuardarFuente(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "EDITAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function ActivarFuente(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "ACTIVAR", r))
    End Function
    <WebMethod(EnableSession:=True), ScriptMethod(UseHttpGet:=False, ResponseFormat:=ResponseFormat.Json)>
    Public Function RevocarFuente(solicitud As SolicitudFuenteImportacion) As RespuestaPerfilImportacion
        Return Ejecutar(solicitud, Function(c, s, a, r) AdministrarFuente(c, "REVOCAR", r))
    End Function
    Private Function AdministrarProveedor(c As ContextoPerfilImportacion, accion As String, r As SolicitudProveedorAdmin) As Object
        Dim http = HttpContext.Current
        Dim autorizacion As New PerfilImportacionContextAdapter()
        autorizacion.AutorizarProveedores(http, c)
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_")
        Dim da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim conexiones As Func(Of String, String) = Function(aliasOrigen) If(aliasOrigen = "RA", ra, If(aliasOrigen = "DA", da, Nothing))
        Dim politica = PoliticaActual(c)
        Dim meta As New MetadatosProveedorIndices(politica, conexiones)
        Dim validador As New ValidadorAdministracionProveedor(politica, meta)
        Dim consulta As New MySqlProveedorDatosIndices(conexiones, Nothing, AddressOf politica.Permite)
        Dim servicio As New ServicioAdministracionProveedor(New MySqlAdministracionProveedorRepository(ra), AddressOf validador.Validar, consulta)
        Return servicio.Ejecutar(c, accion, r)
    End Function
    Private Function Ejecutar(Of T As Class)(solicitud As T, accion As Func(Of ContextoPerfilImportacion, ServicioPerfilImportacion, PerfilImportacionCatalogAdapter, T, Object)) As RespuestaPerfilImportacion
        Dim salida As New RespuestaPerfilImportacion With {.operacionId = Guid.NewGuid().ToString("N")}
        Dim http = HttpContext.Current
        Try
            Dim contexto = New PerfilImportacionContextAdapter().Resolver(http)
            PerfilImportacionRequestGuard.Validar(http, contexto)
            If solicitud Is Nothing Then Throw New PerfilImportacionException("SOLICITUD_INVALIDA", "La solicitud es obligatoria.")
            'El runtime ASMX puede omitir propiedades desconocidas. Volver a comprobar el cuerpo
            'cerrado y usar esa representación, sin aceptar coerciones o claves duplicadas.
            Dim stream = http.Request.InputStream
            If Not stream.CanSeek Then Throw New PerfilImportacionException("SOLICITUD_INVALIDA", "No se pudo comprobar la solicitud.")
            stream.Position = 0
            Dim texto As String
            Using reader As New StreamReader(stream, Text.Encoding.UTF8, True, 1024, True)
                texto = reader.ReadToEnd()
            End Using
            Dim sobre = PerfilImportacionJson.Leer(Of SobreSolicitudPerfil(Of T))(texto)
            If sobre.solicitud Is Nothing Then Throw New PerfilImportacionException("SOLICITUD_INVALIDA", "La solicitud es obligatoria.")
            Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_")
            Dim da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
            Dim catalogos As New PerfilImportacionCatalogAdapter(ra, da)
            'Alias cerrados administrados por servidor. No se acepta un prefijo de sesion del cliente.
            Dim politica As New Lazy(Of PoliticaFuentesProveedor)(Function() PoliticaActual(contexto))
            Dim proveedor As New MySqlProveedorDatosIndices(Function(aliasOrigen) If(aliasOrigen = "RA", ra, If(aliasOrigen = "DA", da, Nothing)), Nothing,
                Function(c, v) politica.Value.Permite(c, v))
            Dim coordinador As New CoordinadorProveedorIndices(New MySqlProveedorIndicesRepository(ra), proveedor)
            Dim servicio As New ServicioPerfilImportacion(New MySqlPerfilImportacionRepository(ra), catalogos, coordinador)
            salida.datos = accion(contexto, servicio, catalogos, sobre.solicitud)
            salida.ok = True
            salida.codigo = "OK"
            salida.mensaje = "Operación completada."
        Catch ex As ConfiguracionPerfilImportacionException
            salida.codigo = ex.Codigo
            salida.mensaje = ex.Message
            salida.incidencias = ex.Incidencias
        Catch ex As PerfilImportacionException
            salida.codigo = ex.Codigo
            salida.mensaje = ex.Message
        Catch ex As Exception
            salida.codigo = "ERROR_INTERNO"
            salida.mensaje = "No se confirmó la operación. Consulte su estado antes de repetir."
            DiagnosticoOperacionImportacion.RegistrarTecnico(ex, "OPERATIVA", salida.operacionId, "ENTRADA_ADMINISTRACION")
        End Try
        'DIAG-IC-24: observacion administrativa sin usar captura/autoridad operativa.
        If http IsNot Nothing Then
            http.Response.TrySkipIisCustomErrors = True
            http.Response.SuppressFormsAuthenticationRedirect = True
            http.Response.Cache.SetCacheability(HttpCacheability.NoCache)
            http.Response.Cache.SetNoStore()
            http.Response.StatusCode = EstadoHttp(salida)
        End If
        Return salida
    End Function
    Private Shared Function Version(solicitud As GuardarPerfilSolicitud) As VersionPerfilImportacion
        Return New VersionPerfilImportacion With {.PerfilId = solicitud.perfilId, .VersionId = solicitud.versionId, .Revision = solicitud.revisionVersionEsperada, .Configuracion = solicitud.configuracion, .Reglas = solicitud.reglas}
    End Function
    'Proyección localizada: ASMX no utiliza JsonProperty de Newtonsoft.
    Friend Shared Function ProyectarFechaPreparacion(datos As Object) As Object
        If Not (TypeOf datos Is PreparacionImportacionResultado OrElse TypeOf datos Is EstadoPreparacionPlanResultado OrElse TypeOf datos Is RevisionPlanSegmentadoResultado) Then Return datos
        Dim salida As New System.Collections.Generic.Dictionary(Of String, Object)(StringComparer.Ordinal)
        For Each propiedad In datos.GetType().GetProperties()
            Dim valor = propiedad.GetValue(datos, Nothing)
            If propiedad.Name <> "fechaInicialImportacion" OrElse valor IsNot Nothing Then salida.Add(propiedad.Name, valor)
        Next
        Return salida
    End Function

    Friend Shared Function EstadoHttp(resultado As RespuestaPerfilImportacion) As Integer
        If resultado.ok Then Return 200
        Select Case resultado.codigo
            Case "SESION_REQUERIDA" : Return 401
            Case "ACCESO_DENEGADO", "SOLICITUD_NO_VERIFICADA" : Return 403
            Case "CONFLICTO_REVISION", "CODIGO_PERFIL_EXISTENTE" : Return 409
            Case "RESULTADO_INCIERTO", "OPERACION_EN_CURSO", "CONTENIDO_DISTINTO" : Return 409
            Case "LIMITE_EXCEDIDO" : Return 413
            Case "FORMATO_NO_SOPORTADO" : Return 415
            Case "ARCHIVO_RECHAZADO", "ARCHIVO_NO_DISPONIBLE" : Return 422
            Case "RECEPCION_OCUPADA" : Return 429
            Case "CAPACIDAD_NO_DISPONIBLE", "ESQUEMA_FUENTES_INCOMPLETO", "CONTROL_FOCAL_NO_CONFIGURADO" : Return 503
            Case "ERROR_INTERNO" : Return 500
            Case Else : Return 400
        End Select
    End Function
End Class
