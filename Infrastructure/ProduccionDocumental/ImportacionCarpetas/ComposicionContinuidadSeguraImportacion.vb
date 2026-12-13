Option Strict On
Imports System
Imports System.Text
Imports System.Web
Imports System.Web.Security

Public NotInheritable Class ComposicionContinuidadSeguraImportacion
    Friend Shared Sub ConfigurarExclusion(repositorio As MySqlImportacionCarpetasRepository, http As HttpContext)
        Dim raiz = http.Server.MapPath("~/"), limites = LimitesImportacionCarpetas.DesdeContexto(http)
        repositorio.AbrirExclusionContinuidad = Function(v, d) New AlmacenStagingImportacion(raiz, limites, v.Operacion.Lote, v.Operacion.Archivo).AbrirExclusionRetorno(v.Operacion.Lote.Contexto, d)
    End Sub
    Public Shared Function Crear(http As HttpContext, accion As String) As ServicioContinuidadSeguraImportacion
        If Not {"CONSULTAR", "REANUDAR_LOTE"}.Contains(accion) Then Throw ContinuidadSeguraImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim origen = ComposicionReconciliacionImportacion.GuardiaOrigenRecuperacionV2(http, ra, da), autoridad As New ImportacionCarpetasContextAdapter(), repositorio As New MySqlImportacionCarpetasRepository(ra)
        ConfigurarExclusion(repositorio, http)
        Dim autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion) = Sub(c, cfg)
                                                                                                  origen()
                                                                                                  autoridad.AutorizarRecursos(http, c, cfg, accion)
                                                                                              End Sub
        Return New ServicioContinuidadSeguraImportacion(
            Function()
                origen() : Return autoridad.Resolver(http)
            End Function, AddressOf repositorio.ObtenerContextoLote,
            Function(nivel)
                origen() : Return autoridad.ResolverDestino(http, nivel, accion)
            End Function, autorizar, AddressOf repositorio.ConsultarContinuidadSegura,
            Function(c, lote, clave, hash) repositorio.HistorialContinuidad(c, lote, clave, hash, Sub(cfg) autorizar(c, cfg)),
            repositorio.AbrirExclusionContinuidad, AddressOf repositorio.GuardarContinuidadSegura,
            Function(texto) Convert.ToBase64String(MachineKey.Protect(Encoding.UTF8.GetBytes(texto), "DOC133_CONTINUIDAD_SEGURA_V1")),
            Function(token) Encoding.UTF8.GetString(MachineKey.Unprotect(Convert.FromBase64String(token), "DOC133_CONTINUIDAD_SEGURA_V1")))
    End Function
End Class
