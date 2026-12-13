Option Strict On
Imports System
Imports System.Text
Imports System.Web
Imports System.Web.Security

Public NotInheritable Class ComposicionRevisionDocumentoImportacion
    Public Shared Function Crear(http As HttpContext) As ServicioRevisionDocumentoImportacion
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim origen = ComposicionReconciliacionImportacion.GuardiaOrigenRecuperacionV2(http, ra, da)
        Dim autoridad As New ImportacionCarpetasContextAdapter(), repositorio As New MySqlImportacionCarpetasRepository(ra), catalogos As New PerfilImportacionCatalogAdapter(ra, da)
        Return New ServicioRevisionDocumentoImportacion(
            Function()
                origen()
                Return autoridad.Resolver(http)
            End Function, AddressOf repositorio.ObtenerContextoLote,
            Function(nivel)
                origen()
                Return autoridad.ResolverDestino(http, nivel, "CONSULTAR")
            End Function,
            Sub(contexto, configuracion)
                origen()
                autoridad.AutorizarRecursos(http, contexto, configuracion, "CONSULTAR")
            End Sub,
            AddressOf repositorio.ObtenerVistaReconciliacion, AddressOf catalogos.PrepararDatosAlmacenamiento, AddressOf catalogos.RevisarAlmacenamiento, AddressOf catalogos.ConsultarCapacidadRevision,
            Function(texto) Convert.ToBase64String(MachineKey.Protect(Encoding.UTF8.GetBytes(texto), "DOC133_REVISION_DOCUMENTO_V1")))
    End Function
End Class
