# DOC-135 / UI-TIF-HANDLER-01: generador TIF en la raiz de la aplicacion

## Resultado

Se corrige la referencia HTTP de ImageDraw en los tres visores de Gabinetes: WebFormDaVisorVersionPublico.aspx, WebFormDaVisorDocuarchi.aspx y WebFormDaVisorVersion.aspx. HttpHandlerName pasa de ImageGenerator.axd a ../ImageGenerator.axd. Los tres ASPX estan bajo Docuarchi/ y el handler Neodynamic existente esta registrado en la raiz de la aplicacion. No se fija dominio, esquema o nombre de directorio virtual.

La entrega incluye esos ASPX en productAssets del empaquetador; sus entradas Content ya existian en el proyecto. No requiere una DLL nueva para aplicar esta correccion de ruta. El binario activo, Web.config, ClassAlmacenamiento, SQL, permisos y configuracion de ImageDraw permanecen intactos; no se agrega una cache.

## Reproduccion real previa

Ambiente LOCAL, https://localhost/GestionDocumental-Docuarchi.net/, cuenta VILLAVICENCIO, documento MERCANTIL 9790 indicado por el usuario. Se reutilizan los selectores de login y las reglas de lectura del arnes existente en un conductor temporal restringido a esa referencia; la contrasena se introduce manualmente y no se registra. Se bloquean POST de negocio ajenos al diagnostico.

- ServiceSolicitaUrlVisorConsulta devuelve HTTP 200, Error_result=YES, tipo_file=.TIF y la pagina WebFormDaVisorVersionPublico.aspx.
- El visor responde HTTP 200 y presenta contador 1/8, sin mensaje en Label_estado.
- La imagen solicita /GestionDocumental-Docuarchi.net/Docuarchi/ImageGenerator.axd: HTTP 404, text/html, 3061 bytes; naturalWidth/naturalHeight=0.
- La configuracion efectiva de IIS local y la sonda HTTP confirman que el handler existe en /GestionDocumental-Docuarchi.net/ImageGenerator.axd. La sonda sin parametros devuelve 200 vacio: comprueba la ruta, no la visualizacion de un documento.

La geometria del modal se comprobo separadamente con contenido sintetico en 1280x800, 390x844 y 844x390. No reprodujo un area de imagen colapsada. Ese ensayo no decodifica archivos TIF y no sustituye el resultado real.

## Cambios y recorrido implementado

```text
Fila vigente / EventActivaVisualizaDocumento(Idmagen)
  -> asmxClient.use("Docuarchi").call("ServiceSolicitaUrlVisorConsulta", Parameter)
     Parameter[0] = {IdGabinete, NombreGabinete, IdImagen}
  -> WebServiceDocuarchi.ServiceSolicitaUrlVisorConsulta(Parameter)
  -> ClassDaGabinete.SolicitaUrlVisorConsulta(IdImagenGabinete, Gabinete, ByRef dto)
     -> SolicitaIdTipoImagen -> Class_da_extension.SolicitaExtensionArchivoGabineteTipoImagen
     -> .TIF/.JPG/.BMP: url_iframe = ../Docuarchi/WebFormDaVisorVersionPublico.aspx
     -> Session DA_IMAGEN / DA_GABINETE_CONSULTA conservan el documento seleccionado
  -> iframe / WebFormDaVisorVersionPublico.Page_Load
  -> Class_ra_con_registros_publicos.Load_visor_tiff_consulta_publica(...)
     -> ClassDaGabinete.Solicita_matriz_documentos_almacenados_gabinete(...)
     -> Class_ra_ver_version_documento.Show_visor_tif_version_documento(...)
     -> ImageDraw noaming: ImageElement.SourceFile de la pagina vigente
  -> RenderingMethod=HttpHandler, HttpHandlerName=../ImageGenerator.axd
  -> navegador resuelve la URL contra la pagina bajo Docuarchi/
  -> /<raiz-virtual>/ImageGenerator.axd?<parametros-del-componente>
  -> handler Neodynamic.WebControls.ImageDraw.ImageDraw ya registrado
  -> respuesta image/png -> imagen decodificada en el navegador

Siguiente / Anterior
  -> controles existentes de la pagina -> postback asincrono
  -> mismo Show_visor_tif_version_documento con "+1" / "-1"
  -> generador en la raiz -> contador e imagen cargada
```

El cambio no sustituye los contratos, controles o clases del recorrido. Tampoco agrega codigos HTTP: se elimina el 404 de la ruta equivocada. Los errores heredados de carga documental pueden seguir presentandose dentro de HTML HTTP 200; por eso HTTP 200 por si solo no acredita un TIF visible.

## Verificacion

### Componente y regresion

- Suite Node/Chromium de consulta, Bootstrap Table, avanzada, ciclo de vida, arnes y visor TIF: 123 PASS, cero fallos/omisiones.
- Las dos pruebas nuevas estan incluidas en esas 123. Para cada uno de los tres ASPX, el navegador resuelve el handler bajo /, /Gestor/ y /GestionDocumental-Docuarchi.net/: nueve combinaciones, nueve respuestas PNG decodificadas, parametros de consulta conservados. El servidor de fixture devuelve 404 para el handler bajo Docuarchi/. Este nivel valida URL/navegador con PNG sintetico; no emula el codec ImageDraw ni una base real.
- El verificador de proyecto exige los tres ASPX en productAssets y comprueba sus entradas Content unicas. Inventario final: 13 Compile y 21 Content del paquete DOC-135.
- Compilacion aislada y pruebas existentes: 1474 comprobaciones Gabinetes, incluidas 229 GAB de diagnostico, y 175 SII PASS. Las 229 estan incluidas en 1474 y no se suman otra vez. Dos pruebas de comportamiento/paquete PASS; candidato aislado de 206 archivos verificado, sin instalar DLL.

### Archivo real

La validacion posterior vuelve a preparar legitimamente el contexto mediante el servicio existente con la sesion local autorizada. Comprueba contador esperado, Label_estado vacio, imagen completa y dimensiones naturales positivas; no se conforma con un HTTP 200 o un iframe abierto.

| Paso | Contador | Imagen | Generador | Resultado |
|---|---|---|---|---|
| Apertura | 1/8 | 1248x1753 | raiz de aplicacion, HTTP 200 image/png | Visible |
| Siguiente | 2/8 | 1248x1753 | raiz de aplicacion, HTTP 200 image/png | Cargada |
| Anterior | 1/8 | 1248x1753 | raiz de aplicacion, HTTP 200 image/png | Cargada |

Se revisa la captura de la imagen real. No se certifica aqui el contenido completo y distinto de las ocho paginas, una version historica real, todos los codecs TIF o la instalacion en produccion. La navegacion acredita el contador y la carga de imagen del recorrido observado.

## Intentos conservados y limites

El primer conductor se detuvo en el clic del menu despues del acceso local. Una recarga intermedia tras editar los ASPX quedo sin contexto documental: mostro el error de matriz y un PNG vacio de 359 bytes. No se cuenta como exito ni se atribuye su causa a un reinicio confirmado. La validacion final reproduce nuevamente la apertura autorizada y entrega PNG de 788976 bytes con dimensiones naturales 1248x1753.

La captura final conserva un dialogo previo de inicio de sesion por modulo/contrasena incorrectos; se completa despues el acceso manual. No se oculta ese intento ni se atribuye al visor: cero pageerror JavaScript, cero POST bloqueados, tres pasos documentales comprobados. No se ejecutan importaciones, edicion o eliminacion de documentos ni SQL de preparacion. El visor puede conservar los efectos de sesion/auditoria propios de sus operaciones existentes.

Las capturas y resultados privados permanecen fuera de Git en el workspace local, bajo .tmp/doc135-tif-9790-1797786374050/ y .tmp/doc135-tif-9790-validation-1797787645913/. No publicar cuerpos documentales, cookies, claves de imagen o contrasenas. Los comandos de reproduccion de componentes estan en tests/doc135-tif-viewer.browser.test.cjs; el ensayo autenticado es una captura asistida local, no una ampliacion silenciosa del alcance del runner compartido ni una aceptacion productiva integral.

## Despliegue y reversa

Publicar los tres ASPX corregidos en Docuarchi/ conservando el handler raiz existente. No modificar Web.config para trasladar o duplicar el handler. Comprobar la imagen real y sus dimensiones en el destino; no dar por verificada la configuracion remota desde este ensayo local. La reversa de esta correccion consiste en restaurar los tres ASPX de la version anterior; recuperaria tambien el defecto de ruta observado en esta configuracion.
