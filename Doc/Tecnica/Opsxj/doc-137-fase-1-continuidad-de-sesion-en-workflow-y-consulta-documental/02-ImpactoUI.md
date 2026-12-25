# DOC-137 — Interfaz

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

## Superficies UI

El principal y el contenedor independiente cargan el mismo componente; Webworkflow y WebFormDaPrincipal delegan cuando están alojados. El aviso de sesión utiliza el modal Bootstrap existente cuando está disponible o un diálogo accesible con botón de reingreso. Una falla de red/503 conserva el documento. La etiqueta SII ya no afirma conexión permanente: muestra Integración SII, SII consultado o Consulta SII no disponible según evidencia.

Al reabrir con IntentId conocido se ofrece consultar el estado anterior sin volver a ejecutar. El error conserva código, mensaje, significado y trazabilidad. No cambian BootstrapTable, Scoop, masters globales ni el visor de almacenamiento.

## Validacion visual

Chromium aislado: dos pruebas PASS de temporización/ventanas/401/logout. DOM con markup real del modal SII: PASS de consulta de referencia y error completo. La regresión existente de consulta UI también pasó en el conjunto de 657. No confundir estos resultados con aceptación manual o E2E autenticada en IIS, que permanece pendiente.
