# DOC-135 — Revisión UX de documentos y maqueta responsive

Fecha: 2026-12-17. Base de producto: `97373478` (`feature/DOC-135`).

Entrega: [maqueta HTML interactiva](mockups/consulta-documentos-responsive.html), autocontenida y sin dependencias de red. Abrir el archivo directamente en un navegador. Incluye lista, consulta general, avanzada, selección, ordenación, paginación y detalle. Los datos son ficticios. No se modifican archivos de la aplicación, servicios, permisos, base de datos, almacenamiento ni configuración.

## Hallazgos comprobados

| Prioridad | Hallazgo y evidencia | Tratamiento de la propuesta |
| --- | --- | --- |
| P0 | `Styles/Aplicaction.css`, selector global `.modal` alrededor de la línea 1228: `z-index:99`, fondo negro y `opacity:0.8`. `consulta-gabinete-detail.js::showDetail` abre `#doc135_detail` con `.modal('show')`; el markup no desactiva backdrop. Chromium reproduce modal en 99 y backdrop en 1040. `elementFromPoint` sobre la X devuelve `modal-backdrop fade show`, no el botón. | El detalle tiene una única capa de fondo y un cierre alcanzable. La integración deberá aislar capas/estilos en los IDs de Gabinetes; no cambiar el selector global compartido. |
| P1 | El detalle hereda el estilo de oscurecimiento de `.modal`, además del backdrop de Bootstrap. El cuadro y su texto también quedan atenuados. | Superficie blanca opaca y oscurecimiento solo alrededor. |
| P1 | `Doc135EnsureApp` restaura foco y estado del padre al cerrar **avanzada**, pero no define el mismo tratamiento específico para **detalle**. `showDetail` tampoco conserva el disparador de la fila. | La maqueta devuelve el foco al botón exacto que abrió el detalle; Escape y ambos cierres funcionan. La restauración en la aplicación requiere comprobar padre aún abierto, contexto vigente y elemento conectado. Es una carencia de cobertura/cableado, no una afirmación de que todas las sesiones IIS fallen de la misma manera. |
| P1 | `AutoZiseConsultaModal` resta altura de cabecera/barra, pero asigna al contenedor de tabla una altura que no descuenta `doc135_pager`; `QueryTable.render` aplica además una resta fija de 70 px. Hay dos responsables del tamaño. | Contenedor con altura disponible/scroll propio; paginación y estado fuera del área desplazable. En integración, conservar el resize del plugin y eliminar únicamente la aritmética redundante local que se demuestre incorrecta. |
| P1 | El ASPX no incluye `meta viewport`. `.search-input` tiene ancho fijo de 350 px; la barra mezcla navegación, tres controles de consulta, avanzada y acciones masivas. | Viewport, consulta en grid adaptable y acciones separadas. El texto escrito nunca determina el ancho de la página. |
| P2 | Los selectores de modo/campo tienen etiquetas para lectores de pantalla, pero no etiquetas visibles; el disparador general es un `span` de icono sin semántica nativa de botón. | Etiquetas visibles Campo/Coincidencia/Valor y botón Buscar que admite teclado. Se conservan los IDs y el contrato del envío. |
| P2 | Acciones por fila escondidas en un menú, icono principal sin texto y formato con cierres de ancla sobrantes. «Eliminar documento» usa un icono de descarga. | Ver y Detalle visibles; Versiones, Índice y Eliminar en Más acciones. Iconos y nombres coherentes. No cambiar qué permiso habilita cada opción. |
| P2 | `QueryTable.updateControls` habilita Índice/Eliminar cuando existen filas, aunque todavía no haya selección. Las validaciones de negocio están en las acciones. | La maqueta deshabilita las acciones masivas hasta seleccionar filas; esto es claridad visual, no reemplazo de las guardas de negocio. |

El bloqueo P0 se reprodujo sin credenciales, con HTML, CSS, jQuery, Bootstrap y `showDetail` productivos. Se suministra una fila ficticia y un estado autorizado mínimo. Esto acredita la colisión de capas; no es una E2E autenticada ni una comprobación de permisos del servidor. Las pruebas previas de texto/contexto del detalle no acreditaban hit testing del botón bajo los estilos reales.

## Recorrido de la maqueta

1. Elegir gabinete y consultar con Campo + Coincidencia + Valor. Los modos conservan Contiene, Exacto y Prefijo. Enter realiza la búsqueda; un criterio menor de cuatro caracteres informa el motivo.
2. Abrir Búsqueda avanzada. Se conservan Igual/Contiene para texto y Igual/Entre para tipos compatibles. Hasta aparece solo al seleccionar Entre y se vacía al abandonar el rango. Fechas usan controles de fecha; los identificadores siguen siendo texto.
3. Escribir cuatro caracteres para ver sugerencias. Seleccionar con ratón o flechas/Enter no dispara la consulta avanzada. Se muestran estados y se descartan sugerencias al limpiar/cerrar.
4. Consultar y revisar la página. Se informa el número de filas de la página, no un total global que el contrato de cursores no entrega. La ordenación, el tamaño 50/100 y los botones Inicio/Anterior/Siguiente se conservan.
5. Seleccionar filas de la página. Cambiar criterio, página, orden o gabinete elimina la selección; no conserva acciones sobre filas anteriores. Exportar distingue Página actual de Todos los resultados filtrados.
6. Abrir Detalle de una fila. Muestra sus valores, distingue Sin dato de cero y no permite editar. La X, Cerrar detalle y Escape cierran y devuelven el foco; Tab permanece dentro mientras está abierto. Al cambiar gabinete se descarta el contexto anterior.

La sección plegable «Recorrido de la maqueta» permite comprobar varias páginas, vacío, error y reintento. Estas herramientas pertenecen al prototipo y no se trasladan a la pantalla de producción.

## Composición y adaptación

- Escritorio: selector de gabinete lateral, consulta con etiquetas visibles, tabla con acciones separadas y detalle centrado. Tablas anchas desplazan su propio contenido.
- Tableta: selector de gabinete compacto y barra de consulta que distribuye controles en filas según el espacio. Las columnas no empujan la página hacia los lados.
- Hasta 680 px: tarjetas con los mismos datos de cada fila de ejemplo, selección, Ver, Detalle y Más acciones. Ordenar por/dirección continúan disponibles. El cierre de consulta se conserva como botón accesible, incluso en móvil.
- Detalle: dos columnas de pares campo/valor en escritorio y una en móvil; cabecera/pie quedan visibles y solo se desplaza el contenido. El texto puede partirse sin invadir el ancho de la pantalla.
- Avanzada: dos columnas en escritorio y una en móvil, con pie Buscar/Limpiar filtros/Cerrar. Altura limitada por el viewport disponible.

La paleta azul/gris y las funciones proceden del módulo existente. El encabezado reducido del prototipo da contexto al archivo independiente; no propone reemplazar la cabecera Workflow ni su navegación.

## Contratos que deben conservarse en la implementación

| Área real | Continuidad exigida |
| --- | --- |
| `Doc135EnsureApp`, `QueryState` | Una instancia, gabinete/generación vigentes, invalidación de borrador y selección de página. No almacenar una copia de negocio independiente para las tarjetas. |
| `EventSolicitaConsultaGeneralGabinete`, `JSPopupBusquedaGabinete._ConsultaOpcionesGabinete` | Mismos DTO y filtros tipados; mismo debounce/contexto del autocomplete ya corregido. La presentación no autoriza nuevas columnas ni omite validaciones del servidor. |
| `QueryTable.render` / `onSort` | Mantener Bootstrap Table y su ciclo destroy/render. Para el modo móvil, reutilizar primero su vista de tarjetas y los eventos actuales, verificando los IDs/selección; no duplicar listeners o peticiones con una segunda tabla productiva. |
| `operateEvents`, `Doc135CurrentDocument`, `EventExtenOperateEvent` | Cada acción conserva documento/gabinete/generación, comprobaciones `owns`, confirmaciones, leases y tratamiento de errores. Un cambio visual no habilita acciones que estaban prohibidas. |
| `showDetail` | Conservar el filtro `viisble_sql === 1 && visible && field !== 'operate'` y renderizar valores mediante `textContent`. No imprimir HTML recibido ni hacer una consulta nueva para el detalle actual. |
| `Doc135CloseRelatedViews` | Cerrar vistas del contexto invalidado, incluyendo apertura aún en transición. Restaurar foco solo si el padre y el disparador siguen vigentes. |
| Exportación | Separar página actual de filtrados completos y conservar sus permisos, campos visibles, preparación, cancelación y errores. |
| Configuración dinámica | Los seis campos ilustrativos de avanzada/detalle no son una nueva configuración fija. En producto, los campos/alias/visibilidad/tipos provienen de los metadatos autorizados de cada gabinete, incluidos los campos fuera del ejemplo. |

No se propone cambiar `workflow/ClassAlmacenamiento.vb`, endpoints, `Web.config`, CSS global, scripts compartidos, bibliotecas, reglas de importación SII ni el modelo de autorización.

## Corrección a integrar después de revisar la maqueta

La maqueta usa `<dialog>` nativo para ser autocontenida y probar el diseño sin cargar estilos globales. **Esto no es un parche listo para sustituir los modales Bootstrap de la aplicación.** Copiar su script encima de la pantalla productiva duplicaría estado y eventos.

La corrección productiva P0 debe mantener Bootstrap y sus contratos actuales. En `#doc135_detail`, configurar de forma consistente la propiedad de su fondo: o bien una capa propia sin backdrop adicional, o bien un backdrop de la instancia con su orden correcto. En ambos casos el cuadro y su X deben quedar por encima, con opacidad propia de 1. No basta con aumentar el z-index del cuadro y dejar el fondo global interceptando otra ventana. No seleccionar/eliminar todos los `.modal-backdrop` ni retirar globalmente `modal-open`/`focusin`.

Orden propuesto de integración, sin tareas de producto marcadas como hechas:

1. Corregir las capas del detalle con estilos/configuración limitados a Gabinetes; comprobar el fallo reproducido antes/después y el clic real en X.
2. Completar su ciclo de foco, cierre durante transición y convivencia con consulta, avanzada, visor, versiones e índice, sin cambiar los handlers de otros módulos.
3. Aplicar viewport y composición local de consulta/lista; consolidar el cálculo de altura con Bootstrap Table.
4. Adaptar filas a móvil usando los metadatos, las acciones y la selección existentes, incluyendo ordenación y todos los campos autorizados.
5. Reutilizar la E2E real autorizada de Gabinetes y cubrir foco/capas, respuesta tardía, controles, anchos y acciones con permisos. Comprobar que cambiar presentación no genera solicitudes nuevas ni eventos duplicados.

La revisión visual del prototipo y el diagnóstico son esta entrega. La corrección de la aplicación y su E2E posterior continúan pendientes; no se declara resuelto el bloqueo en producción.

## Verificación reproducible

Desde la raíz del repositorio, usando Playwright/JSDOM ya instalados:

```powershell
node Doc/Tecnica/Opsxj/doc-135-docuarchi-actualizacion-consulta/mockups/verificar-maqueta.cjs --out C:\Users\maum_\source\repos\_build\doc135-uix-review
```

Resultado local: **130 comprobaciones PASS**, cero errores JavaScript, cero solicitudes HTTP externas. Incluye diez ciclos de detalle con cierre alternado X/Escape, foco/Tab, acción secundaria del detalle, límites de página, selección/orden, consulta por Enter, ceros iniciales, autocomplete, rango abierto, vacío/error/reintento, cambio de gabinete y controles accesibles. Prueba anchos 1440, 1280, 1024, 800, 768, 680, 600, 390, 360 y 320 px; además avanzada en 320×568, 390×844, 768×1024 y 1280×900.

La evidencia y las capturas se escriben fuera de Git en `_build/doc135-uix-review` del workspace local: `revision-uix-result.json`, `actual-bloqueo-detalle.png`, `maqueta-escritorio.png`, `maqueta-movil.png`, `maqueta-detalle-escritorio.png`, `maqueta-detalle-movil.png`, `maqueta-avanzada-escritorio.png` y `maqueta-avanzada-movil.png`. Los hashes del HTML y archivos productivos examinados quedan en el resultado.

Límites: búsqueda/orden/paginación del HTML se simulan en memoria; no acreditan SQL, cursores protegidos, servicios, permisos ni exportación reales. Las acciones de visor/versiones/índice/eliminación/exportación explican su destino sin ejecutarlo. Las tarjetas no constituyen una migración ya realizada de Bootstrap Table. La verificación de la maqueta no sustituye la suite de producto ni garantiza por sí sola ausencia de regresiones al integrarla.


## Integracion responsive de la interfaz — 2026-12-17

Actualizacion del estado: las secciones anteriores documentan la entrega de la maqueta en c7aaa504, antes de implementar. Ahora se integra la interfaz en los archivos locales de Gabinetes. Se conserva WebForms/jQuery/Bootstrap/Bootstrap Table, sin copiar el dialog nativo ni el motor simulado del HTML. El cambio de gabinete vuelve al selector existente; la cabecera Workflow no se reemplaza por el encabezado ilustrativo del prototipo.

Se implementan consulta etiquetada y criterio aplicado, acciones/paginador separados, cardView por instancia hasta 680 px con orden y seleccion de pagina, detalle de columnas autorizadas con fondo/foco/cierre corregidos, y menus que no quedan recortados por el scroll. Se mantienen los endpoints, validaciones de general/avanzada, campos dinamicos, callbacks, confirmaciones y alcances de exportacion. No cambian helpers ni CSS globales, configuracion o almacenamiento.

Comprobacion: suite productiva 61 PASS, 337 backend y 46 lector XLSX; Chrome/IIS LOCAL 64 PASS con consultas y detalle reales. Se distinguen los limites y la aceptacion pendiente de los grupos 13/14 en 05-PruebasEvidencia y 06-MatrizValidacion. Las pruebas positivas de escritura/descarga y la regresion transversal completa no se adjudican a la corrida de lectura. La maqueta queda como referencia historica; las capturas productivas con datos ficticios estan en _build/doc135-interface-preview y las de IIS saneadas en _build/doc135-interface-iis-final, fuera de Git.


## Verificacion posterior de la interfaz — 2026-12-17

Se conserva la maqueta integrada y el componente compartido. La regresion adicional verifica navegacion 50/100, seleccion de pagina, orden movil, diez anchos, visor/versiones y apertura/cancelacion de indice sobre IIS LOCAL autorizado. 65 pruebas productivas y 65 comprobaciones de lectura pasan; son niveles distintos. Se corrige la perdida de referencia de error al usar Enter y se invalida solo la cache del JS principal. Las capturas vigentes ocultan tambien la lista y los criterios detras del detalle. 14.5/14.6 quedan verificadas; limites y pendientes de aceptacion en 05/06, incluidos zoom/orientacion, otros consumidores, exportacion y fixtures mutantes. Almacenamiento, DLL, configuracion y helpers/CSS globales permanecen iguales.


## Retorno desde visor, Versiones e indice — 2026-12-17

Se corrige el retorno de scroll y foco de las ventanas hijas al listado. Ver devuelve foco a su boton; Versiones/indice al boton Mas visible, conservando la consulta. Los cierres de otro contexto no restauran una fila antigua. El enlace reside solo en el documento de Gabinetes con IDs/namespace propios y respeta que los modales estaticos estan fuera de parent_workflow. Bootstrap, tabla compartida y Versiones no cambian. 69 pruebas PASS y 102 comprobaciones IIS en el ultimo intento asistido; estados y limites en 05/06. 14.2/14.9/14.10 verificadas; responsive ampliado y pruebas con efectos siguen abiertos.


## Avanzada/autocomplete verificados — 2026-12-17

La primera flecha arriba ya recorre correctamente la lista desde la ultima sugerencia. Se acreditan diez reaperturas sin duplicar controles/solicitudes, seleccion sin envio de consulta y controles reales de los 26 campos de MERCANTIL, conservando Bootstrap y los controles actuales. 74 pruebas PASS y 223 comprobaciones IIS en un intento documental; 14.3/14.4 completas en ese alcance. No modifica componentes compartidos ni almacenamiento. Matriz, fronteras de transporte, popup nativo y pendientes de zoom/orientacion/mutaciones en 05/06.


## Ajuste al espacio visible del contenedor — 2026-12-17

El listado, detalle y avanzada se limitan ahora al espacio visible real, aunque Workflow conserve una altura de iframe mayor. La avanzada compacta sus margenes en contenedores bajos sin ocultar campos o acciones; menus locales flotan dentro del area visible y Escape cierra primero el menu. Flujo: resize/scroll del contexto -> Doc135EnsureApp.app.fitViewport -> variables CSS locales -> QueryTable.resize (toggleView/resetView/updateControls), sin Controller/Service/Repository ni solicitud nueva. Mostrar dropdown -> QueryTable.positionMenu -> coordenadas locales limitadas; Escape -> dropdown.toggle; contexto/limpieza -> restauracion del menu.

Componentes y corte IIS acreditan los diez anchos, horizontal, tactil/scroll y ausencia de perdida de datos/seleccion. 76 pruebas PASS, 414 comprobaciones previas al zoom; 14.8 sigue pendiente exclusivamente de la comprobacion nativa de 200 % y conserva su gate abierto. Almacenamiento, iframe padre, Bootstrap y tabla compartida intactos; pruebas con efectos permanecen separadas.


## Recuperacion de estados verificada — 2026-12-17

Se completa 14.15 y su dependencia 13.14 para la interfaz: una consulta fallida deja mensaje publico/referencia, termina la carga, retira filas/seleccion anteriores y deshabilita sus acciones; volver a consultar recupera el listado. Cuatro pruebas nuevas atraviesan cliente/estado/tabla productivos con fetch nativo a un servidor HTTP sintetico local y verifican sesion/permiso/error/vacio, timeout, contexto antiguo y biblioteca ausente/restaurada. La red y el reloj tienen fronteras controladas declaradas en 05/06; no acreditan permisos reales de IIS. 80 pruebas PASS, sin nuevos cambios productivos. Se conservan los pendientes de zoom nativo, fixtures con efectos, consumidores vecinos y aceptacion integral.


## Flujo corregido del indice y efecto de las pruebas — 2026-12-17

El clic real ya puede continuar despues de la confirmacion: conserva el boton antes del await. Un error se muestra en el contenedor del formulario y libera la accion. 82 pruebas PASS; tres ediciones reales y tres archivos XLSX acreditados en 05/06. La eliminacion conserva la regla de propietario y no se declara positiva mientras falte su sesion.

Flujo tecnico del cambio implementado (texto, clases/metodos existentes):

```text
[Cliente: clic DOM en btn_indice_Batch_gabinete_001]
  -> JSindiceGabinete._EventElementClickPromiseIndex(e)
     DOCUARCHI: gabinete/generacion vigentes; filas actuales -> QueryState.startAction
     Otra operacion/contexto invalido -> retorna sin solicitud
     trigger=e.currentTarget; IdControl=trigger.id (antes del await)
  -> JSPopupConfirmInit(Actualizar indices, numero de IDs, NameParent)
     NO / lease anterior -> retorna, finally libera lease; cero POST
     YES + actionCurrent -> trigger.disabled=true; spinner
  -> OptionIndice=1? _EventActivaActualizaIndiceBatch : _EventActivaActualizaIndice
     -> _SolicitaDatosControlIndiceBatch: campos, obligatorio, tipo/fecha/correo, casilla
        NO / validacion -> sin POST; mensaje/estado segun resultado existente
     -> una fila: _ActualizaIndiceBatch(Parameter)
        varias: JSProgresBarBoot -> _ActualizaIndiceBatch por cada ID capturado
  -> ASMXClient.use(Docuarchi).call(ServiceActualizaIndiceBatchGabinete,{Parameter})
  -> WebServiceDocuarchi.ServiceActualizaIndiceBatchGabinete(Parameter)
     Parameter.Count=1
     -> GabineteQueryService.AuthorizeAction(Parameter(0),Update)
        identidad/sesion -> permisos actuales -> gabinete/tabla coherente
        -> GabineteQueryRepository.ContainsDocument: ID y DBT<=1
     -> GabineteQueryService.ValidateIndexFields: campo editable y sin duplicados
     -> ClassDaGabinete.ActualizaIndiceDocumentoGabinete(...,queryContext)
  <- HTTP 200: lista Class_config_general_service con error_gestion y campos actualizados
     excepcion -> PublicError(...).MensajeVisible en error_gestion; sin nuevo codigo HTTP
  -> _ActualizaIndiceBatch: lease vigente? NO -> mensaje de contexto anterior, sin tocar fila
     error / resultado distinto de YES -> mensaje existente, exitos no se repiten
     YES -> _ActualizaTableDocumentos -> updateRecordById -> sincroniza QueryState.rows
  -> cerrar modal segun flujo existente; finally libera lease/spinner y reactiva boton
     excepcion cliente -> alert_bot(...,NameContendorError), no contenedor inexistente

Eliminacion: EventExtenOperateEvent / EventActivaEliminarMultiplexRegistros
  -> confirmacion y lease -> ElimnaRegistroDcoumento -> ServiceEliminaDocumentoGabinete
  -> AuthorizeAction(Delete) -> ClassEliminarDocListResult.EliminarDocumentosGabinete
     master_eliminacion=0 y USER distinto de DA_Login_Usuario? SI -> rechazo de propietario
  <- HTTP 200 / AppError con mensaje: fila conservada, sin declararla eliminada
```

No se cambia la funcion de almacenamiento, el componente global de tabla ni el framework. Las comprobaciones de autorizacion/SQL conservan su implementacion anterior; este flujo no inventa un Controller REST ni HTTP 403 para los metodos ASMX legacy.


## Flujo de eliminacion contrastado — 2026-12-17

Sin cambiar producto, se verifica el recorrido real con 9778 individual y 9779/9780 por seleccion; 9781/9782/9783 permanecen iguales. La seleccion multiple se refiere a documentos de la lista, no al modulo de importacion de carpetas o sellos.

```text
Fila: operateEvents -> EventExtenOperateEvent(elimina_registro_documento)
Seleccion: EventActivaEliminarMultiplexRegistros
  -> QueryState.startAction: captura IDs de la pagina/gabinete/generacion vigentes
  -> JSPopupConfirmInit: cancelar/contexto anterior -> cero solicitudes
  -> confirmar -> ElimnaRegistroDcoumento por ID capturado
  -> ASMXClient.use(Docuarchi).call(ServiceEliminaDocumentoGabinete,{Parameter})
  -> WebServiceDocuarchi.ServiceEliminaDocumentoGabinete: un Parameter
  -> GabineteQueryService.AuthorizeAction(Delete)
     identidad/permisos actuales; tabla/gabinete; ContainsDocument(ID,DBT<=1)
  -> ClassEliminarDocListResult.EliminarDocumentosGabinete
     master=0 -> exige propietario USER igual a DA_Login_Usuario
     conserva reglas de produccion, compartidos, firma, expediente e inventario
     inventario habilitado -> Retorna_numero_radicado_inventario
       master=0 y radicado no vacio -> AppError de rechazo; aun sin BeginTransaction
       reglas superadas -> transaccion/limpieza existentes, sin alterar almacenamiento
  <- HTTP 200, lista CDaGabinete con AppError
     YES -> deleteRecordById + retirar fila de QueryState.rows + actualizar controles
     rechazo -> conservar la fila; seleccion multiple identifica IDs pendientes
  -> finally libera accion; una nueva consulta permite verificar el resultado
```

El rechazo de 9773 por radicado y los exitos posteriores se mantienen separados en 05/06. No se inventa HTTP 403 para ese rechazo legacy ni se eliminan validaciones para hacer pasar la prueba. La eliminacion positiva no cierra los pendientes de zoom y aceptacion integral.


## Cierre responsive con zoom nativo — 2026-12-17

La interfaz integrada supera doce medidas y zoom nativo Chrome 200 % en IIS LOCAL/villavicencio/MERCANTIL: 471 comprobaciones de lectura, una consulta y cero errores JS/postbacks/bloqueos. Consulta y detalle conservan scroll propio y controles alcanzables; X y Cerrar reciben clic y permiten volver a la lista. Capturas completas de pagina con valores ocultos complementan las del locator recortadas al ampliar. No se modifica producto en este corte.

```text
Chrome 1280x900, zoom nativo 100 %
  -> menu normal -> Gabinetes -> MERCANTIL -> Enter -> una consulta real
  -> Bootstrap Table vigente -> seleccion de pagina
  -> doce medidas -> tabla/tarjeta sobre las mismas filas
     -> menu fila/Exportar -> cerrar, sin ejecutar operaciones
     -> Avanzada -> recorrer controles/ultimo campo -> Cerrar
     -> Detalle -> recorrer cabecera/pie -> Cerrar -> lista operable
  -> Chrome zoom nativo 200 % -> CDP zoom=2, viewport CSS padre 640x450
     -> repetir comprobaciones con innerWidth/innerHeight reales
     -> sin consultas adicionales ni cambios de seleccion
  -> restaurar zoom y cerrar exclusivamente el navegador del conductor
```

Solo se corrige el calculo de limites del oraculo de prueba: viewportSize emulado no refleja el zoom nativo. Se conservan los flujos de eventos/servicios de producto documentados arriba. 14.8 se completa; controles SELECT de edicion, consumidores vecinos y consolidacion integral mantienen sus pendientes, sin presentar estos recorridos como una aceptacion completa de DOC-135. Evidencia y limites en 05/06.
