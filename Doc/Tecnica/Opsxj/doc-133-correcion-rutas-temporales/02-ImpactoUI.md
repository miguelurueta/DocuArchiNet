# DOC-133 — Impacto de interfaz

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: diseño de interfaz, sin cambios de producto.

## Superficies UI

D-07/RQ-07 y D-08/RQ-08 afectan js/gestion/ImportacionCarpetas/ImportacionCarpetas.js, ImportacionCarpetasVista.js e ImportacionCarpetasApi.js. Reutilizar los estilos de ImportacionCarpetas.css y sus diálogos. No introducir otra pantalla, importador o mecanismo de activación.

La fase del bloqueo deriva del intento y de la creación acreditada. Una raíz INCIERTO con expediente confirmado puede contener un bloqueo de guardado; no se etiqueta automáticamente como creación fallida. La consulta focal nueva devuelve una capacidad indicativa del archivo con motivo cerrado, no autoridad para ejecutar.

Agregar Cerrar intento sin guardado con confirmación clara y estados de solicitud pendiente. La cancelación no envía; doble clic envía una vez; cierre espera respuesta; resultado ajeno/perdido impone consulta antes de otro efecto. Tras cierre mostrar que no se ha guardado un documento.

Recuperar, reanudar y guardar son tres decisiones. En este recorrido ReanudarLote no llama a la coordinación masiva; un guardado posterior despacha sólo el archivo elegido con revisión vigente. Otros bloqueos mantienen consulta solamente. La reanudación general y CerrarReservaSinInicio conservan su función anterior.

## Validacion visual

Extender los arneses Chromium DOC120 y diagnóstico DOC131 con raíz incierta/creación acreditada, expediente poblado, pausa, 409, respuesta perdida, revisión cambiada, teclado, foco del diálogo y anchos móvil/escritorio. No exponer rutas internas ni campos del checkpoint. Las capturas de fixtures sintéticos deben identificarse como laboratorio.

La aceptación real requiere la misma UI publicada y una ventana autorizada; no se acredita aquí. No se tomaron capturas ni se hizo login o clic sobre el lote 76 en este refinamiento.
