## Why

DOC-137 corrige continuidad y diagnóstico de sesión durante estudio documental y trabajo prolongado en SII. El código ya sondea, pero rechaza ciertas identidades directas y puede convertir una recuperación de red en logout. Agregar llamadas no corrige esas decisiones.

## What Changes

- Unificar evaluación de sesión autenticada y su contrato HTTP ligero.
- Consolidar renovación nominal por minuto en contenedores; iframes delegan sin testigo global.
- Preservar rechazo de sesión en las ocho operaciones SII y avisar inmediatamente entre sondeos.
- Separar cierre de pestaña, logout, permiso, contexto insuficiente y resultado incierto.

## Capabilities

### New Capabilities
- fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental: continuidad y rechazo de sesión coherentes en el recorrido prioritario.

### Modified Capabilities
- Ninguna especificación archivada se modifica; los contratos existentes se conservan según design.md.

## Impact

ASP.NET Web Forms/VB.NET y JavaScript existentes. No hay tablas, cambios de framework/proveedor Session, writer o despliegue implícito. DOC-138 permanece separado. Diseño y tareas se preparan para revisión; la implementación no se considera iniciada por generar estos artefactos.

## Source

Jira DOC-137 y su contexto capturado en specs/fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/jira-context.md; prompt actualizado en Doc/Actualizacion/Sesion/Prompt/Fase01-Workflow-Consulta/02-PromptImplementacion.md.
