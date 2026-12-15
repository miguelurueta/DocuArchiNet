# Presentación y vigencia del modal SII

Resultado final: E2E IIS01..10 acreditadas en08/09, incluidos anexos de220609/villavicencio y cierre/reapertura sin contexto anterior. La revisión visual técnica de capturas IIS confirma mensajes legibles y referencias visibles. Las pruebas de navegador local descritas después conservan su alcance propio.

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Superficies UI

El modal de workflow/Webworkflow.aspx utiliza importar-servicio-web-ui.js, core.js, sii-contract-mapper.js y sii-adapter.js. D-03 / RQ-03 preservan MensajeVisible, referencia y retry flag. D-04 / RQ-04 vinculan recibo, filas, contador, selección, preparación, preview y handlers al snapshot TaskId/ProviderId/Capability/generationId. Cambiar tarea o reconsultar invalida el modelo antes de la red; cerrar invalida callbacks. No se borra la lista de documentos ya almacenados fuera del modal.

El aviso sin resultados es informativo y no muestra el código técnico como explicación. Un error conserva referencia y acción apropiada. Un recibo no confirmado para el contexto actual se representa con —. Controles de filas invalidadas no pueden abrir preview, preparar ni generar intención.

## Validacion visual

SII-DIAG-E2E-01..10 del documento 06 exigen capturas saneadas, DOM visible y conteo de peticiones. El caso 08 reproduce la grabación de A con tres sellos seguida de B fallida/vacía; se comprueba recibo, contador, ausencia de filas antiguas y handlers inoperantes, además de callbacks tardíos. Casos repetidos para la misma tarea y modal ENLASE. Validación local nueva:18 recorridos Chromium PASS con markup y scripts productivos y transporte ASMX controlado. Incluye botones conservados, respuesta tardía, cambio de tarea, fallback de servidor anterior, HTML como texto y preflight fallido. Son nivel B: no acreditan WebForms/ASMX real ni la renovación E2E. Capturas sintéticas locales excluidas de Git. La grabación es evidencia del defecto, no una aceptación de la corrección.
