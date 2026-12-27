# DOC-137 — Interfaz

- Ticket: DOC-137
- Cambio OpenSpec: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental
- Clasificacion: cross_cutting

## Superficies UI

El principal y el contenedor independiente cargan el mismo componente; Webworkflow y WebFormDaPrincipal delegan cuando están alojados. El aviso de sesión utiliza el modal Bootstrap existente cuando está disponible o un diálogo accesible con botón de reingreso. Una falla de red/503 conserva el documento. La etiqueta SII ya no afirma conexión permanente: muestra Integración SII, SII consultado o Consulta SII no disponible según evidencia.

Al reabrir con IntentId conocido se ofrece consultar el estado anterior sin volver a ejecutar. El error conserva código, mensaje, significado y trazabilidad. No cambian BootstrapTable, Scoop, masters globales ni el visor de almacenamiento.

## Validacion visual

En el corte inicial, Chromium aislado pasó dos pruebas de temporización/ventanas/401/logout; el DOM con markup real del modal SII pasó consulta de referencia y error completo. La regresión existente de consulta UI también pasó. El corte autenticado posterior de IIS se describe debajo y no sustituye la aceptación manual ni los escenarios aún pendientes.

Corte IIS 2026-12-25: consulta exacta MERCANTIL mostró 5 filas y conservó estado en la confirmación breve, con los assets CDN originales permitidos. La corrida larga sólo acredita continuidad de sesión; el arnés había bloqueado Bootstrap Table. Ver acta 06-E2EIISLocal.md para los límites. No se modificaron CSS, BootstrapTable ni framework para resolver ese bloqueo.

Corte final: consulta/visores autenticados 12/12; PDF y TIF reales, exportaciones y móvil verificados. Recuperación de 5251 aprobada 26/26: etapa Resultado, Guardadas 1, sin undefined; terminales Completado/Completada limpian la referencia y Recuperable la conserva. El usuario aprobó el video manual de Workflow/SII/consulta/PDF. Acceso público NO APLICA por confirmación expresa para esta entrega. Se conservan los cortes históricos anteriores; detalle en 07-RevisionFinal.md.
