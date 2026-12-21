# DOC-135 — Impacto UI

> Estado vigente 2026-12-21: cierre local del alcance probado aceptado por el usuario; [38-CierreDoc135.md](38-CierreDoc135.md). Las siete verificaciones integrales no ejecutadas se conservan en [37](37-VerificacionesFueraDelCierre.md) y la recuperacion SII aplazada en [36](36-RecuperacionSiiAplazada.md). Los cortes historicos no acreditan una nueva E2E integral, piloto/retorno productivo o despliegue.

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Superficies UI

WebFormDaPrincipal mantiene tabla table_consulta_gabinete, consulta general/avanzada, modales, visor, iframe, versiones y acciones. Cambios visibles: modos de texto explicitos, siguiente/anterior con paginas 50/100, seleccion de pagina y alcance de exportacion. Mostrar estados loading/ready/empty/error y fin de resultados sin inventar totales. Limpiar seleccion al cambiar consulta/pagina/orden/gabinete y preservar foco/teclado.

Controles sensibles: textBox_buequeda_general_gabinete, consulta_gabinete, modal_option_search_gabinete, botones de actualizar/eliminar, btn_dow_load_gabonete y clases de operateEvents. Confirmar IDs del HTML renderizado; los 74 IDs unicos del ASPX estatico no certifican controles dinamicos.

## Validacion visual

La evidencia de aceptacion requiere navegador real, capturas saneadas y version candidata identificada: carga, modales, respuestas tardias, paginacion, errores, detalle, descarga XLSX y acciones de fixtures. No ejecutada: B-01. La suite local ejerce los modulos productivos con JSDOM, promesas retrasadas y transporte doblado; verifica vigencia, detalle como texto, inicializacion diez veces con un solo Enter, debounce 1/3/10, seleccion y cancelacion/doble clic/fallo parcial de eliminacion. No acredita HTML renderizado por IIS, navegacion real ni mutaciones de base.

El adaptador de tabla exporta pagina actual con columnas visibles permitidas y prepara filtrados con IdGabinete capturado del contexto, criterios completos y Cursor=null. Una respuesta de exportacion de otro contexto no modifica el mensaje vigente. Se verifica la matriz enviada a XLSX; el archivo descargado por navegador y sus formatos aun requieren E13. Revisar especialmente DATE/DATETIME serializados por ASMX, consola, red, Enter/postback parcial, resize, foco, spinner y fallos de dependencias.

La segunda continuacion comprueba tabla→estado→transporte con botones siguiente/anterior, orden y tamano de pagina. Una fixture de servicio en memoria entrega 5001 filas en 101 paginas de 50: el adaptador recorre todos sus IDs y conserva solo la pagina vigente y tokens acotados. Esto acredita el cliente; no sustituye la prueba MySQL/keyset de 3.2. El callback de orden de una tabla destruida compara gabinete/generacion antes de iniciar otra consulta.

JSIndiceGabinete confirma una sola vez por accion DOCUARCHI, captura IDs antes de esperar y preserva el contrato anterior de otros NameModulo. Cancelar y doble clic producen cero solicitudes adicionales. Una seleccion unica usa el ID capturado, aunque difiera del documento usado al abrir el formulario. Los campos actualizados se copian al estado vigente despues de actualizar Bootstrap; los exitos se desmarcan y el error parcial identifica el ID pendiente. La respuesta tardia no modifica tabla invalidada. Estas pruebas usan el componente productivo y los helpers compartidos reales con un doble de Bootstrap/transporte.

El corte inicial usaba v=20261215-doc135-2 para los siete scripts locales de js/Docuarchi; las versiones actuales se precisan en las continuaciones de esta evidencia. La version del componente compartido gestion_version_documento.js permanece en doc135-1 para sus siete paginas. El paquete comprueba exactamente una referencia por script local y una entrada Content por asset.

## Consumidores compartidos

Inventario de referencias explicitas obtenido con git grep el 2026-12-15. Las rutas se expresan respecto a la raiz. ASMXClient.js tiene tres paginas consumidoras: Docuarchi/WebFormDaPrincipal.aspx, radicador/WebFormRadicacionEntrante.aspx y workflow/Webworkflow.aspx.

BootstrapTable.js tiene 13 paginas; table_boot_config.js carga en las mismas y agrega una pagina, para 14:

| Pagina | BootstrapTable | table_boot_config |
| --- | --- | --- |
| Docuarchi/WebFormDaPrincipal.aspx | si | si |
| Gestion/WebFormProducionDocumental.aspx | si | si |
| Gestion_correspondencia/WebForm_interface_gestion_tramite.aspx | si | si |
| Gestion_migracion/Web_form_consulta_documentos_migrados.aspx | si | si |
| Gestion_migracion/Web_form_gestion_migracion_documento.aspx | si | si |
| Publico/web_form_consulta_publica.aspx | si | si |
| RadicadorSimplificado/Web_form_radicacion_simpilificada.aspx | si | si |
| Rues/WebFormListadoConsultaRue.aspx | si | si |
| radicador/WebFormConsultaRadicacion.aspx | si | si |
| radicador/WebFormRadicacionEntrante.aspx | si | si |
| radicador/WebFormRadicacionEntranteInterna.aspx | si | si |
| workflow/WebFormGestionFlujoTrabajoCamaras.aspx | si | si |
| workflow/Webworkflow.aspx | si | si |
| workflow/WebFormConsultaTareasWorkflow.aspx | no | si |

gestion_version_documento.js es el componente compartido modificado: agrega un predicado opcional de vigencia, con valor predeterminado compatible. Sus siete consumidores son Gabinetes, las tres paginas radicador anteriores, RadicadorSimplificado, Gestion_migracion/Web_form_gestion_migracion_documento.aspx y Workflow/Webworkflow.aspx; todos invalidan cache con v=20261215-doc135-1. La suite local compara el callback anterior y el predicado falso antes de escribir DOM/globales. La regresion real de las siete paginas sigue en E16.

Las coincidencias dentro de JSIndiceGabinete.js y gestion_version_documento.js son ejemplos comentados de dependencias. WebFormEscan.js contiene un import comentado del componente de versiones; no acredita carga dinamica activa. La busqueda focal de getScript/import/createElement(script) en js/Docuarchi y js/versiondocumento no encontro cargas activas. No se declara inventario exhaustivo de scripts construidos en servidor; verificar HTML real en E14/E16. Las bibliotecas ASMXClient, BootstrapTable y table_boot_config conservan sus hashes respecto a HEAD. La inclusion duplicada de general_code_java y versiones jQuery UI se caracterizan y corrigen en la novena continuacion; 6.4 sigue abierta para el recorrido real pendiente.

## Dependencias y postback — novena continuacion, 2026-12-16

WebFormDaPrincipal.aspx deja una sola referencia a general_code_java.js y conserva la biblioteca jQuery UI 1.12.1 que ya cargaba; retira las referencias a jquery-ui-1.8.22.custom.js y jquery.ui.core.js. No actualiza versiones de jQuery/jQuery UI ni modifica sus archivos o los helpers compartidos. La doble carga de UI envolvia cleanData dos veces y emitia dos eventos remove para un solo nodo; la doble carga del helper registraba dos listeners de documento. Los estilos existentes permanecen, sujetos a la QA visual pendiente.

ApplicationLoadHandler usa remove_endRequest(CheckStatus) antes de add_endRequest(CheckStatus). CheckStatus admite el elemento nulo de un postback programatico y elimina el elemento retenido en finally antes de ocultar progreso. Mantiene el resize general y la condicion anterior ButtonConsultar para el popup, sin reutilizar ese elemento en una finalizacion posterior. No modifica ScriptManager, UpdatePanel, servidor ni la API global.

QueryTable.render detecta bootstrapTable ausente antes de intentar renderizar y lanza un mensaje publico de recarga. El manejo existente de QueryState pasa a error, elimina filas, libera aria-busy y muestra el mensaje; no queda una pagina operable ni se publica un nombre de funcion interna. La prueba representa una dependencia no disponible, no una caida real de un CDN o del backend.

Los tres casos Chromium nuevos usan el orden de las referencias relevantes extraidas del ASPX y las bibliotecas locales reales. Verifican un remove por nodo, una respuesta por Escape/clic, dialogo con foco, autocomplete, datepicker y arrastre real de 80/35 pixeles. El caso WebForms extrae MicrosoftAjax.js/MicrosoftAjaxWebForms.js del System.Web.Extensions instalado, ejercita sus eventos reales y _endPostBack con executor sin transporte; no reemplaza PageRequestManager por una lista simulada. Resize/progreso son espias para comprobar el cableado; no acreditan dimensiones ni spinner de la pagina completa. Un postback sin elemento no genera alertas y la finalizacion no conserva el elemento anterior.

Los conteos explicitos ASMXClient/BootstrapTable/table_boot_config siguen en 3/13/14 paginas. Ninguno de esos helpers cambia; tampoco general_code_java ni las bibliotecas UI. Se retiran referencias solo de esta pagina; E16 y la aceptacion de 6.5 siguen pendientes. No se declara verificado el arranque completo ni el HTML generado por IIS. El caso de dependencia ausente usa JSDOM/QueryState/QueryTable reales con el plugin no disponible.

Cache actual: consulta-gabinete-table.js=20261216-doc135-6; WebFormDaPrincipal.js y JSIndiceGabinete.js=20261216-doc135-4; detail=20261216-doc135-3; state/client/opciones mantienen 20261215-doc135-2. Versiones compartidas conserva doc135-1. El paquete exige estas referencias.

## Contraste IIS LOCAL autenticado — decima continuacion, 2026-12-16

La navegacion asistida de yadira.duque-abo por WORKFLOW REGISTRO -> grupo Workflow -> Consulta de documentos abre WebFormDaPrincipal.aspx real en el contenedor normal. MERCANTIL esta disponible; la consulta Contiene 510323 retorna 6 filas/36 columnas. El HTML generado carga una sola referencia a general_code_java.js, jQuery UI 1.12.1 sin referencias antiguas, bootstrapTable y Microsoft Ajax disponibles. Enter envia una sola consulta y cero postbacks; apertura/restaurar/cierre de avanzada y dimensiones en 1024x768, 800x600 y 1280x900 pasan sin errores JS.

Se confirma arranque/layout del alcance LOCAL observado, manteniendo pendientes el postback HTTP real, foco y QA integral, fallos reales de dependencias y regresion transversal. 6.4 sigue abierta. No se modifica producto en esta continuacion; DLL, almacenamiento y Web.config intactos. La ejecucion necesitó asistencia para desplegar el grupo contraido del menu; no se considera incorporada al runner repetible 7.3. Evidencia y hashes en 05-PruebasEvidencia.

## Cierre de foco, postback y dependencia ausente — 2026-12-16

6.4 completada en IIS LOCAL (81 comprobaciones). Se agrega tabindex=-1 a consulta_gabinete/modal_option_search_gabinete y, al cerrar la avanzada, se recuperan foco, modal-open y trampa de foco del padre Bootstrap 4 solo si sigue visible. El registro usa el namespace idempotente existente. AutoZiseConsultaModal dimensiona el contenido pero evita llamar al helper de tabla si el plugin falta; el mensaje publico de QueryTable sigue siendo la salida del error. No se cambia el helper compartido ni Bootstrap.

MainJS=20261216-doc135-6; JSIndice permanece doc135-4. Se verifican diez postbacks parciales reales, ciclos/foco/progreso sin duplicados, tres tamanos, perdida/recuperacion de dependencia y reapertura automatica desde el menu normal. Suite 47 PASS. El detalle y los limites estan en 05-PruebasEvidencia; 6.5/E16 siguen pendientes para la regresion integral de otros consumidores.

## Avanzada y autocomplete por campo — 2026-12-16

El video 17:35:46 reproduce ausencia visible de sugerencias en Matrícula (00:00..00:12) y NIT/Cedula (00:16..00:36). La nueva prueba conecta bindAutocomplete con el input delegado real de Doc135EnsureApp y reproduce una solicitud con cero opciones. El callback ahora captura generacion tras la invalidacion del mismo evento; conserva secuencia/gabinete/termino y descarte de respuestas antiguas. General mantiene su datalist; avanzada elige un listbox por instancia, sin modificar ASMXClient ni bibliotecas.

JSPopupBusquedaGabinete._AddModernSearchControls solo se usa si existe DocuArchiGabineteApp. Genera tarjetas, alias mediante textContent, operador etiquetado y controles acorde al tipo. Numeros se muestran como texto/inputmode, fechas tienen calendario; Contiene solo aparece para texto, Entre solo para numeros/fechas. Hasta permanece oculto/vacio fuera de Entre. El colector conserva extremos aislados, agrega segundos a datetime-local cuando faltan y limita entradas de busqueda a 256 aun con metadatos 0/-1. La rama legacy se conserva.

El combobox local muestra buscando/vacio/error, limita a quince opciones, permite flechas/Enter/raton y descartar con Escape, y cancela/limpia al perder foco o reemplazarse. Elegir una opcion avanzada no envia la consulta; Buscar aplica filtros. Los estilos quedan bajo modal_option_search_gabinete, con dos columnas y una bajo 768 px; se corrigen los !important antiguos solo en ese modal. Cliente/opciones usan 20261216-doc135-8; MainJS sigue doc135-6. El arnes espera shown.bs.modal y abre el grupo del menu mediante hover antes de decidir si hace falta clic.

Evidencia real: 20 comprobaciones LOCAL, 26 campos, 1/5 sugerencias de Matrícula/NIT, Contiene y rango con seis filas, sin errores JS/dialogos/postbacks; 1280x900 con dos columnas y 600x800 con una. Capturas de presentacion con datos de prueba en C:/Users/maum_/source/repos/_build/doc135-advanced-preview/. No se presentan esas capturas controladas como datos productivos; detalle de limites en 05.


## Integracion responsive de la interfaz — 2026-12-17

Se implementa la presentacion de la maqueta sobre los componentes existentes: cabecera/consulta etiquetada, boton Buscar nativo, resumen del criterio aplicado, acciones separadas, dos alcances de exportacion y paginador fuera del scroll. El selector de gabinete existente se conserva y Cambiar gabinete devuelve a el; no se copia la cabecera de demostracion ni se duplica el control de contexto dentro del popup. No hay nuevos controles de servidor ni endpoints.

QueryTable mantiene una instancia de Bootstrap Table 1.23.1 (version CDN ya referenciada). cardView se activa hasta 680 px del iframe; resize usa toggleView/resetView sin una consulta nueva ni copia de filas. El control movil de orden comparte la consulta de servidor y Seleccionar pagina/Quitar seleccion usan la misma instancia. Se conservan metadatos, columnas autorizadas, ID/DBT/firma y los callbacks de acciones; el formato de fila muestra Ver/Detalle y un menu para Versiones/Indice/Eliminar. El menu se coloca temporalmente en el contenedor de Gabinetes para evitar recorte por el scroll, conserva sus eventos, maneja teclado y vuelve a su fila al cerrar; clear/resize destruyen solo sus menus y sus Popper propios.

AutoZiseConsultaModal delega el alto al adaptador local, que mide el espacio disponible sin restas duplicadas de 60/70 px. Consulta tiene scroll vertical de contenido en pantallas bajas y la tabla su propio scroll; no se cambia el dimensionado del iframe padre de Workflow. El detalle conserva Bootstrap y su filtro de columnas, ahora con una capa de fondo propia sin backdrop adicional, valores mediante textContent, dos/una columna y cierres accesibles. Tab queda en el detalle, Escape no llega al padre y hidden restaura foco solo al disparador vigente/conectado cuando no existe otro modal activo. No se eliminan fondos ni handlers de otras ventanas.

Se conservan APIs, bibliotecas y helpers globales: BootstrapTable.js, table_boot_config.js, ASMXClient.js y Styles/Aplicaction.css/bootra-person.css no cambian. La copia local antigua Bootstrap Table 1.16.0 tampoco se sustituye. Las pruebas obtienen/cachean una copia verificada por SHA de 1.23.1 y su CSS, exclusivamente como dependencia de test. Cache de WebFormDaPrincipal.js/table/detail: 20261217-doc135-9; cliente/opciones mantienen doc135-8 y los restantes tokens existentes.

No se modifica JSIndiceGabinete, el componente compartido de versiones, ClassAlmacenamiento, Web.config, VB, SQL ni datos documentales. Los ajustes a dobles de pruebas solo incorporan on y el segundo cierre del modal; las aserciones previas de contenido/contexto/XLSX se conservan.


## Correccion del evento de indice observada en IIS — 2026-12-17

Este corte si modifica JSIndiceGabinete: conserva una referencia al boton antes de esperar la confirmacion y dirige catch/default a NameContendorError configurado. El navegador limpia currentTarget al terminar el dispatch; el evento sintetico usado antes no reproducia ese hecho. Dos regresiones DOM/error y tres actualizaciones reales acreditan el arreglo; el contrato de consumidores ajenos a DOCUARCHI sigue pasando en la suite. Helpers ASMXClient/BootstrapTable/table_boot_config, versiones compartidas, estilos globales, almacenamiento, configuracion y DLL no cambian. La regresion autenticada transversal sigue abierta en 14.16.

Cache vigente de esta entrega: JSIndiceGabinete=20261217-doc135-5; principal=20261217-doc135-14; table=20261217-doc135-15; client=20261217-doc135-13; opciones=20261216-doc135-8; detail=20261217-doc135-9. Los cortes anteriores son historicos. Cambio de datos real autorizado solo en las tres DESCRIPCION documentadas en 05; exportaciones privadas y eliminacion rechazada no se confunden con pruebas exclusivamente de lectura.


## Cierre responsive con zoom nativo — 2026-12-17

Cambios de este corte limitados al oraculo responsive E2E y documentacion: tres limites usan las dimensiones CSS reales de la pagina padre al ampliar Chrome. Sin cambios a markup/JS/CSS productivos. Nueva aceptacion de lectura en IIS verifica doce medidas y zoom nativo 200 % con 471 comprobaciones; seis assets servidos coinciden con el checkout y nueve archivos protegidos conservan hash. Capturas de pagina completa saneadas complementan las de locator; detalle en 05/06.

Compatibilidad 14.16: inventario anterior de tres consumidores ASMXClient, trece BootstrapTable, catorce table_boot_config y siete Versiones conservado. Los cuatro contratos globales y tres del runner pasan; helpers, estilos compartidos, Versiones, Web.config y almacenamiento no tienen diff frente a la base UI 97373478. En las paginas actualmente cargadas de la sesion autorizada, solo WebFormDaPrincipal.aspx ejerce los cuatro helpers. La inspeccion no abre ni acepta por inferencia los consumidores vecinos; siguen NO EJECUTADOS sus recorridos de listado, seleccion, formulario/postback, modales y exportacion. 14.16 y su padre 13.16 permanecen abiertas. No se cambian componentes compartidos para facilitar la prueba.


2026-12-18 / UI-VERSIONS-STATES-01: el componente compartido agrega dos puntos opcionales por instancia (LoadReadPresentation y ReadVersionPreview), aportados exclusivamente desde Gabinetes. Sin ellos conserva su recorrido y visor anteriores; prueba de contrato ejecutable PASS. Los siete consumidores inventariados invalidan juntos su cache con 20261218-doc135-versions1; no cambian sus demas controles/markup. CSS y estado nuevos solo en Gabinetes. assertVersionReadState extiende el arnes reutilizable de lectura/vistas hijas. Informe 20 detalla 99 regresiones/40 checks IIS y limites; la regresion autenticada transversal 14.16 no se declara completa por el contrato de defaults.
