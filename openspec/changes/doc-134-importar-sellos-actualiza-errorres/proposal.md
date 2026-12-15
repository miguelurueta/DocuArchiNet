# Why

El listado moderno traduce respuestas distintas de SII a códigos genéricos y pierde mensajes y correlación. El video acredita que, tras cambiar de tarea, un fallo conserva recibo y sellos de la consulta anterior. DOC-134 corrige consulta, presentación y diagnóstico con aceptación demostrable.

- Ticket: DOC-134 — IMPORTAR-SELLOS-ACTUALIZA-ERRORRES
- Cambio: doc-134-importar-sellos-actualiza-errorres
- Tecnología: legacy-webforms-vb; ASP.NET WebForms, VB.NET/.NET Framework 4.6.1, ASMX, JavaScript y MySQL.

## What Changes

- Clasificación estricta, renovación limitada del token y catálogo de mensajes.
- Contrato aditivo y propagación de resultados informativos/errores hasta el DOM.
- Invalidación por generación y limpieza de filas/recibo/acciones al consultar o cerrar.
- Telemetría por llamada con fallback seguro y pruebas rigurosas.

## Capabilities

### New Capabilities

- `importar-sellos-actualiza-errorres`: diagnóstico y vigencia de consultas de sellos.

### Modified Capabilities

No se modifica una especificación base archivada; se preservan las fronteras de consulta, autorización e importación existentes y se verifican mediante regresión.

## Impact

Cliente HTTP SII, mapper, DTO, ASMX, core/UI y telemetría. Detalle e inventario en design.md. La tabla vacía se investiga; no se presupone su causa. No se altera almacenamiento, duplicados, ENLASE, endpoints legacy ni datos del ambiente.

## Validación y alcance autorizado

El usuario autorizó completar el refinamiento con rigor de regresión/integración/aceptación. La instrucción posterior «continua» autoriza la implementación y las verificaciones locales. Despliegue compartido y E2E autenticadas requieren el alcance concreto de ambiente/cuentas/recursos. Fuente inmutable del ticket: specs/importar-sellos-actualiza-errorres/jira-context.md. Evidencia y bloqueos verificables: Doc/Tecnica/Opsxj/doc-134-importar-sellos-actualiza-errorres/06-MatrizValidacion.md.
