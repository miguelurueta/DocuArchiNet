# Presentación y vigencia del modal SII

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Superficies UI

El modal de workflow/Webworkflow.aspx utiliza importar-servicio-web-ui.js, core.js, sii-contract-mapper.js y sii-adapter.js. D-03 / RQ-03 preservan MensajeVisible, referencia y retry flag. D-04 / RQ-04 vinculan recibo, filas, contador, selección, preparación, preview y handlers al snapshot TaskId/ProviderId/Capability/generationId. Cambiar tarea o reconsultar invalida el modelo antes de la red; cerrar invalida callbacks. No se borra la lista de documentos ya almacenados fuera del modal.

El aviso sin resultados es informativo y no muestra el código técnico como explicación. Un error conserva referencia y acción apropiada. Un recibo no confirmado para el contexto actual se representa con —. Controles de filas invalidadas no pueden abrir preview, preparar ni generar intención.

## Validacion visual

SII-DIAG-E2E-01..10 del documento 06 exigen capturas saneadas, DOM visible y conteo de peticiones. El caso 08 reproduce la grabación de A con tres sellos seguida de B fallida/vacía; se comprueba recibo, contador, ausencia de filas antiguas y handlers inoperantes, además de callbacks tardíos. Casos repetidos para la misma tarea y modal ENLASE. Validación visual nueva: NO EJECUTADA; se planifica su ejecución después de implementar. La grabación es evidencia del defecto, no una aceptación de la corrección.
