Option Strict On
Imports System
Imports System.Web

Public NotInheritable Class ComposicionCierreLoteImportacion
    Public Shared Function Crear(http As HttpContext) As ServicioCierreLoteImportacion
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim origen = ComposicionReconciliacionImportacion.GuardiaOrigenRecuperacionV2(http, ra, da)
        Dim autoridad As New ImportacionCarpetasContextAdapter(), repo As New MySqlImportacionCarpetasRepository(ra)
        Dim autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion) = Sub(c, cfg)
                                                                                                  origen() : autoridad.AutorizarRecursos(http, c, cfg, "RECONCILIAR")
                                                                                              End Sub
        Return New ServicioCierreLoteImportacion(
            Function()
                origen() : Return autoridad.Resolver(http)
            End Function, AddressOf repo.ObtenerContextoLote,
            Function(nivel)
                origen() : Return autoridad.ResolverDestino(http, nivel, "RECONCILIAR")
            End Function,
            Function(c, s) repo.VerificarCerrarLote(c, s, da, Sub(cfg) autorizar(c, cfg), Sub()
                                                                                         origen()
                                                                                         If Not http.Response.IsClientConnected Then Throw CierreLoteImportacion.Fallo("SOLICITUD_CANCELADA")
                                                                                     End Sub),
            Function(c, lote, clave) repo.ConsultarResultadoCierreLote(c, lote, clave, Sub(cfg) autorizar(c, cfg)))
    End Function
End Class
