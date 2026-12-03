Option Strict On
Option Compare Binary
Imports System
Imports System.Collections.Generic
Imports System.Globalization
Imports System.Linq
Imports System.Web

Public Partial Class AdaptadorDocumentoImportacion
    Public Sub New(http As HttpContext, staging As IAlmacenStagingImportacion)
        If http Is Nothing OrElse http.Session Is Nothing OrElse staging Is Nothing OrElse Not Object.ReferenceEquals(http, HttpContext.Current) Then Throw New PerfilImportacionException("SESION_REQUERIDA", "Se requiere una sesion de Gestion vigente.")
        _staging = staging
        Dim autoridad As New ImportacionCarpetasContextAdapter()
        Dim ra = ModuleSessionConnectionStringResolver.Resolve(http, "RA_"), da = ModuleSessionConnectionStringResolver.Resolve(http, "DA_")
        Dim repositorio As New MySqlImportacionCarpetasRepository(ra)
        Dim catalogos As New PerfilImportacionCatalogAdapter(ra, da)
        _autorizar = Sub(comando)
                         If Not Object.ReferenceEquals(http, HttpContext.Current) OrElse ModuleSessionConnectionStringResolver.Resolve(http, "RA_") <> ra OrElse ModuleSessionConnectionStringResolver.Resolve(http, "DA_") <> da OrElse String.IsNullOrWhiteSpace(Convert.ToString(http.Session("DA_Login_Usuario"), CultureInfo.InvariantCulture)) Then Throw New PerfilImportacionException("ACCESO_DENEGADO", "El origen documental ha cambiado.")
                         ImportacionCarpetasContextAdapter.ValidarConexionCreacionLegacy(http)
                         ImportacionCarpetasContextAdapter.ValidarConexionCreacionLegacy(http, "DA_")
                         autoridad.AutorizarRecursos(http, comando.Contexto, comando.Snapshot.Configuracion, "ALMACENAR_DOCUMENTO")
                         If Not repositorio.ComprobarClasificacionExpedienteConocido(comando.Contexto, comando.Raiz.IdentidadExpediente, comando.Snapshot.Configuracion) Then Throw New PerfilImportacionException("ACCESO_DENEGADO", "La relacion del expediente ha cambiado.")
                     End Sub
        _datos = Function(comando) MedicionAlmacenamientoImportacion.Medir("DATOS_DOCUMENTALES", comando.Intento.LoteId, comando.Archivo.ArchivoId, Function() catalogos.PrepararDatosAlmacenamiento(comando))
        _nombreListado = AsignacionNombreListadoImportacion.Crear(repositorio, catalogos, _autorizar)
        _iniciar = AddressOf repositorio.IniciarAlmacenamientoDocumento
        _invocar = Sub(comando, datos, copia, salida)
                       MedicionAlmacenamientoImportacion.Medir("ESCRITOR_LEGACY", comando.Intento.LoteId, comando.Archivo.ArchivoId,
                           Function()
                               InvocarAlmacenamiento(comando, datos, copia, salida)
                               Return True
                           End Function)
                   End Sub
        _verificar = Function(comando, datos, resultado) MedicionAlmacenamientoImportacion.Medir("COMPROBACION_POSTERIOR", comando.Intento.LoteId, comando.Archivo.ArchivoId, Function() catalogos.ComprobarAlmacenamiento(comando, datos, resultado))
        _registrar = Function(comando, resultado) MedicionAlmacenamientoImportacion.Medir("CHECKPOINT", comando.Intento.LoteId, comando.Archivo.ArchivoId, Function() repositorio.RegistrarResultadoDocumento(comando, resultado))
    End Sub
    Private Shared Sub InvocarAlmacenamiento(comando As ComandoAlmacenamientoCarpetas, datos As DatosAlmacenamientoImportacion, copia As String, salida As SalidaAlmacenamientoLegacy)
        If comando.EsVerificacion Then Throw New PerfilImportacionException("SOLICITUD_INVALIDA", "Un comando de verificacion no puede ejecutar almacenamiento.")
        comando.ValidarDatos(datos)
        Dim campos = datos.Campos.Where(Function(c) Not ComandoAlmacenamientoCarpetas.EsCampoAutomatico(c.Nombre)).Select(Function(c) New CDcamposAsignaAlmacenamiento With {.NombreCampoGabinete = c.Nombre, .ValorCampoGabinete = c.Valor}).ToList()
        Dim documentoId As Integer = 0, estructura As stru_datos_image_lista = Nothing
        'TODO(DIAG-IC-26): el limite legacy entrega texto/IDs, no una causa estructurada de sus pasos internos.
        'El adaptador ya distingue retorno no confirmado/incompleto; revisar el escritor compartido antes de
        'ampliar ese contrato. No publicar su texto libre ni llamarlo otra vez para obtener un diagnostico.
        Try
            salida.Respuesta = New ClassAlmacenamiento().AlmacenamientoDocumentoProduccionDocumental(
                NombreGabinete:=datos.GabineteNombre, RutaArchivoAlmacenar:=copia, NombreDocumento:=comando.NombreEfectivo,
                IdExpediente:=Integer.Parse(comando.Raiz.IdentidadExpediente.ExpedienteId, CultureInfo.InvariantCulture),
                DescripcionTipo:=datos.TipologiaNombre, IdTipoLogia:=Integer.Parse(comando.TipologiaId, CultureInfo.InvariantCulture),
                TipoAlmacenamiento:=0, CDcamposAsignaAlmacenamiento:=campos, ValorObjeto:="", NombreCaso:="",
                NombreClaseFormatoDocumento:=datos.ClaseDocumentoNombre, IdImagenAlamacenada:=documentoId, EstructuraDatosImagen:=estructura)
        Finally
            salida.DocumentoId = documentoId : salida.InventarioId = estructura.id_registro
            salida.NombreArchivo = estructura.nombre_archivo : salida.GabineteNombre = estructura.nombre_gabinete
        End Try
    End Sub
End Class
