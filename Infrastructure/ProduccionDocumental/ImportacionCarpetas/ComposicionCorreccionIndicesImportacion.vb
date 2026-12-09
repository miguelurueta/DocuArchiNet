Option Strict On
Imports System
Imports System.Web

Public NotInheritable Class ComposicionCorreccionIndicesImportacion
    Private Sub New()
    End Sub
    Public Shared Function Crear(http As HttpContext) As CoordinadorImportacionCarpetas
        If http Is Nothing OrElse http.Session Is Nothing OrElse Not Object.ReferenceEquals(http, HttpContext.Current) Then Throw New PerfilImportacionException("SESION_REQUERIDA", "Se requiere una sesión vigente.")
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim validarOrigen = ComposicionReconciliacionImportacion.GuardiaOrigenRecuperacionV2(http, ra, da)
        Dim autoridad As New ImportacionCarpetasContextAdapter(), repositorio As New MySqlImportacionCarpetasRepository(ra), catalogo As New PerfilImportacionCatalogAdapter(ra, da)
        Dim limites = LimitesImportacionCarpetas.DesdeContexto(http), raiz = http.Server.MapPath("~/")
        ComposicionContinuidadSeguraImportacion.ConfigurarExclusion(repositorio, http)
        Return New CoordinadorImportacionCarpetas(
            Function()
                validarOrigen()
                Return autoridad.Resolver(http)
            End Function, repositorio,
            Function(nivel)
                validarOrigen()
                Return autoridad.ResolverDestino(http, nivel, "ALMACENAR_DOCUMENTO")
            End Function,
            Sub(contexto, configuracion)
                validarOrigen()
                autoridad.AutorizarRecursos(http, contexto, configuracion, "ALMACENAR_DOCUMENTO")
            End Sub,
            repositorio, AddressOf catalogo.ValidarNombreCorreccion, AddressOf catalogo.ValidarArchivoNombreCorregido,
            Function(lote, archivo) New AlmacenStagingImportacion(raiz, limites, lote, archivo),
            repositorio, AddressOf catalogo.ConsultarCamposCorreccionIndices, AddressOf catalogo.ValidarArchivoIndicesCorregidos)
    End Function
End Class
