# Revisión HTML/JavaScript y fronteras de regresión

Página: Docuarchi/WebFormDaPrincipal.aspx. Revisión local de código y reproducciones sintéticas, sin modificar producto ni ejecutar acciones sobre producción. Complementa el [diagnóstico arquitectónico](diagnostico.md) y sustenta el [prompt de implementación](prompt-implementacion.md); no acredita todavía una corrección implementada ni E2E autenticadas de este módulo.

## Inventario comprobado

-74 IDs en el ASPX estático, sin IDs duplicados en ese archivo. Esto no sustituye inspeccionar el HTML renderizado por ASP.NET ni controles dinámicos.
-33 etiquetas de scripts,6 externas;26 archivos locales únicos analizados con Acorn, sin errores de sintaxis.
-general_code_java.js se incluye dos veces. Se cargan jQuery UI1.8.22 y1.12.1, además de componentes UI adicionales. Cambiar el orden o retirar dependencias requiere comprobación funcional.
-ASMXClient.js figura explícitamente en3 páginas rastreadas por Git: Docuarchi, Radicación Entrante y Workflow.
-BootstrapTable.js figura en13 páginas; table_boot_config.js en14: incluyen Producción Documental, Correspondencia, Migración, Consulta Pública, Radicación y Workflow. Esos recuentos son referencias explícitas en ASPX rastreados, no un inventario de cargas dinámicas.
-Existe una suite bootstrap-table-global-contract.test.cjs con4 casos. Se ejecutó4PASS/0FAIL/0skip. Verifica colisiones globales, versiones de assets y destrucción de tabla; no es una suite funcional de búsquedas, selección o carga de WebFormDaPrincipal.
-La búsqueda en los tests rastreados no identificó una suite funcional de ServiceConsultaGabinete/JSPopupBusquedaGabinete/autocomplete de esta pantalla.

## Fallos y riesgos adicionales confirmados

### Respuesta antigua aplicada a otro contexto

EventSolicitaConsultaGeneralGabinete captura el gabinete al construir Parameter y, después de await, aplica la respuesta sin comprobar gabinete vigente ni generación. Se ejecutó la función JavaScript real con servicio simulado: solicitudA/gabinete1, cambio aB/gabinete2 y respuestaA. Las filasA fueron aplicadas estando activoB.

También se iniciaron dos consultas para el mismo gabinete y se resolvió primero la nueva y luego la vieja: el render final quedó con las filas viejas. Son reproducciones de comportamiento controlado; no se afirma haber observado esa secuencia de red en producción.

Origen: js/Docuarchi/WebFormDaPrincipal.js:339–366. La interfaz necesita una generación común para búsqueda general/avanzada/autocomplete y un contexto inmutable de gabinete. Cancelar fetch no reemplaza esa comprobación ni garantiza cancelar SQL ya iniciado.

### Acciones destructivas dependen del estado de selección

EventActivaMultplexIndexBatch y EventActivaEliminarMultiplexRegistros consultan bootstrapTable('getSelections'). La actualización usa los IDs seleccionados y la eliminación construye una operación por ID. Al pasar a paginación de servidor, las filas cargadas y su conservación de selección cambian.

Se debe definir y probar la selección entre páginas, ordenaciones, filtros y gabinetes. La corrección no puede convertir implícitamente seleccionar página en seleccionar todos los resultados, conservar IDs de otro gabinete ni permitir handlers de filas invalidadas. Cancelar una confirmación debe generar cero mutaciones. El ID, no el índice visual de fila, determina visor/versión/edición/eliminación.

Origen: WebFormDaPrincipal.js:454,508,538; JSIndiceGabinete.js:471–516. No se ejecutaron operaciones reales de edición o eliminación.

### Acción de detalle con dependencia ausente

El evento active_view_detail_row llama Show_detail_registro_migracion y GABINETE_MIG. El inventario de scripts locales cargados por esta página no declara esos símbolos; las implementaciones encontradas pertenecen a controladores de Migración que el ASPX no incluye. El callback real, aislado con sus dependencias inmediatas simuladas, produjo ReferenceError por Show_detail_registro_migracion.

Origen: WebFormDaPrincipal.js:667–671. Se debe confirmar en el navegador real y resolver mediante un componente de detalle con contexto explícito; importar otro controlador completo de página agregaría inicializaciones y globals ajenos al contrato actual.

### Exportación y paginación están acopladas

exportTableToExcelHybrid obtiene bootstrapTable('getData', {useCurrentPage:false}). Hoy trabaja sobre el lote cargado de hasta5000 filas. Con paginación de servidor, esa llamada no representa por sí misma todas las coincidencias almacenadas en la base.

Debe declararse si exporta página, seleccionados o todos los resultados filtrados y preservar columnas/permisos y valores. La exportación masiva requiere un recorrido de servidor separado del render interactivo. No ampliar el límite del endpoint de pantalla para exportar millones de filas.

### Contratos que deben mantenerse

| Contrato | Dependencia |
| --- | --- |
|ID estable de documento|data-id-field/data-unique-id=ID; visor, versiones y edición/eliminación|
|DBT y ESTADO_FIRMA_DIGITAL|iconos y presentación de filas en operateFormattertablebootmig|
|Tabla table_consulta_gabinete|selector, getSelections, edición, eliminación y exportación|
|Gabinete ID/nombre coherentes|globales actuales, filtros, endpoints y opciones de versiones|
|Clases de acción de fila|window.operateEvents y delegación tras reconstruir la tabla|
|Modales de consulta/avanzada/visor e iframe|apertura/cierre, foco, resize, mensajes y spinners|
|DTO ASMX antiguo|d:[...], Error_result=YES, Obj_ilist_fileds_generic y Obj_ilist_row_generic serializado|
|Controles dinámicos|fechas y enteros desde/hasta, selects dependientes, null/vacío, atributos de campos|
|Metadatos de columna|campos visibles/ocultos, sortable, formatter, events y tipo de dato|

## Estrategia arquitectónica de cambio

1. Adaptador y contrato de consulta paginada específicos de Gabinetes, conservando compatibilidad de los consumidores existentes. Un contrato nuevo no debe cambiar globalmente lo que ASMXClient.call espera de otros servicios.
2. Mantener comportamiento predeterminado de los helpers compartidos; introducir opciones por instancia para la tabla de Gabinetes. Caracterizar consumidores antes de modificar la biblioteca global.
3. Contexto de consulta y selección compuesto por gabinete, filtros, orden y generación. Invalidar filas, selección y acciones al empezar otra consulta o cambiar contexto; descartar respuestas tardías.
4. Paginación/orden de servidor con tamaño máximo, orden determinista e ID de desempate. Validar nombres de campos con metadatos autorizados, parametrizar valores y resolver gabinete en servidor.
5. Contratos de exportación y selección explícitos. Mantener los controles de permisos existentes; las pruebas de búsqueda deben demostrar cero llamadas de edición/eliminación.
6. Corregir los defectos ya caracterizados de forma trazada. Su presencia en la baseline no los convierte en comportamiento deseable que deba conservarse; tampoco autoriza ampliar automáticamente el alcance de la intervención.

## Matriz de aceptación y regresión exigible al prompt

| Área | Casos | Aserciones |
| --- | --- | --- |
|Carga HTML/JS|primera carga, cierre/reapertura, postback parcial, resize, fallo de dependencia externa|sin excepciones, handlers duplicados, spinner permanente ni controles ajenos bloqueados|
|Búsqueda general|vacía, corta, acentos, apóstrofes, %, _, inexistente y resultados frecuentes|validación y escape definidos; SQL parametrizado; DBT aplicado a todos los OR|
|Búsqueda avanzada|texto, igualdad numérica, fechas, límites desde/hasta por separado y juntos, select, restaurar|misma semántica funcional acordada, tipos correctos y sin valores arrastrados entre campos|
|Concurrencia|respuestaA tardía trasB, misma tarea/consulta reabierta, error tardío, cerrar durante petición|solo la generación vigente puede cambiar tabla, título, gabinete o mensajes|
|Autocomplete|abrir1/3/10veces, teclear rápido, borrar y selección de sugerencia|un registro activo por input; peticiones acotadas; respuestas antiguas descartadas|
|Paginación/orden|0/1/50/51/5000/5001coincidencias, primera/intermedia/última página, asc/desc|sin truncamiento silencioso, IDs duplicados u omisiones con conjunto estable; reinicio correcto de cursor|
|Selección|ordenar y cambiar página, filtro o gabinete después de seleccionar|semántica explícita entre páginas; cero IDs ajenos al contexto o acciones de filas viejas|
|Visor/versiones/detalle|acción por fila antes/después de ordenar/paginar; reapertura|ID y gabinete correctos; URL/iframe correctos; errores controlados|
|Índices/eliminación|individual/lote,1/Nselecciones, cancelación, permiso denegado, error parcial|solo IDs autorizados actuales; cero mutaciones por cancelar; no duplicar operación|
|Exportación|página, seleccionados y/o filtrados según contrato|alcance y columnas correctos; no confundir memoria del cliente con universo completo|
|Bibliotecas compartidas|Workflow, Radicación, Producción, Migración y demás consumidores afectados|contrato anterior conservado; sin paginación global accidental, colisiones o cambios en respuestas ASMX|
|Volumen|dataset representativo de4,5millones, términos frecuentes/raros/inexistentes y usuarios concurrentes|medir p50/p95, SQL, filas examinadas, respuesta, memoria y errores contra presupuestos acordados|

Las E2E mutantes deben usar fixtures aisladas y ambiente/cuentas autorizados. Las comprobaciones de consulta comparan controles SELECT antes/después de su intervalo. No ejecutar eliminación ni carga sobre datos reales de producción para acreditar esta matriz.

## Puerta de salida

El prompt puede redactarse con estos contratos y defectos comprobados. La afirmación de ausencia de regresiones requiere implementación, integración backend real, navegador con HTML/JS productivos y E2E representativas. Una prueba sobre la tabla local pequeña, cuatro contratos globales aprobados o un ASMX simulado no acredita rendimiento de producción ni preservación completa de las acciones.

Artefactos de evidencia: html-js-contract.json, page-context-reproduction.json y autocomplete-reproduction.json, conservados localmente en `.tmp/da-principal-diagnostico/` y excluidos de Git. Esta revisión se versiona junto con el diagnóstico y el prompt; código de producto intacto.
