Option Strict On
Imports System
Imports System.Text
Imports System.Web
Imports System.Web.Security

Public NotInheritable Class ComposicionRestauracionDocumentoImportacion
    Public Shared Function Crear(http As HttpContext, accion As String) As ServicioRestauracionDocumentoImportacion
        If Not {"CONSULTAR", "RECONCILIAR"}.Contains(accion) Then Throw RestauracionDocumentoImportacion.Fallo("SOLICITUD_INVALIDA")
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim origen = ComposicionReconciliacionImportacion.GuardiaOrigenRecuperacionV2(http, ra, da)
        Dim autoridad As New ImportacionCarpetasContextAdapter(), repo As New MySqlImportacionCarpetasRepository(ra)
        Dim raiz = http.Server.MapPath("~/"), limites = LimitesImportacionCarpetas.DesdeContexto(http)
        Dim autorizar As Action(Of ContextoImportacionCarpetas, ConfiguracionPerfilImportacion) = Sub(c, cfg)
                                                                                                  origen() : autoridad.AutorizarRecursos(http, c, cfg, accion)
                                                                                              End Sub
        Return New ServicioRestauracionDocumentoImportacion(
            Function()
                origen() : Return autoridad.Resolver(http)
            End Function, AddressOf repo.ObtenerContextoLote,
            Function(nivel)
                origen() : Return autoridad.ResolverDestino(http, nivel, accion)
            End Function, autorizar,
            Function(c, lote, intento) repo.ConsultarRestauracionDocumento(c, lote, intento, da, Sub(cfg) autorizar(c, cfg)),
            Function(c, lote, clave, hash) repo.HistorialRestauracionDocumento(c, lote, clave, hash, Sub(cfg) autorizar(c, cfg)),
            Function(v)
                origen()
                Dim d = MySqlImportacionCarpetasRepository.ClasificarRetornoInciertoRestauracion(v.Protocolo), o = v.Protocolo.Operacion
                Dim almacen As New AlmacenStagingImportacion(raiz, limites, o.Lote, o.Archivo)
                Return New GuardiaRestauracionDocumentoImportacion(almacen.AbrirExclusionRestauracion(o.Lote.Contexto, d), Function() AlmacenStagingImportacion.AbrirOriginalDocumental(v.RutaDocumento, o.Archivo.BytesRecibidos, o.Archivo.ContenidoHash))
            End Function,
            Function(c, v, s, hash, guarda, reautorizar) repo.GuardarRestauracionDocumento(c, v, s, hash, guarda, reautorizar, da),
            Function(texto) Convert.ToBase64String(MachineKey.Protect(Encoding.UTF8.GetBytes(texto), "DOC133_RESTAURACION_DOCUMENTO_V1")),
            Function(token) Encoding.UTF8.GetString(MachineKey.Unprotect(Convert.FromBase64String(token), "DOC133_RESTAURACION_DOCUMENTO_V1")))
    End Function
End Class
