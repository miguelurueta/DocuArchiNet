## Why

La importación de carpetas conserva ciertos resultados inciertos sin una salida ejecutable desde la pantalla. El archivo 14972 del lote 85 fue un caso de prueba de recepción INCIERTO y efecto NO_INICIADO; no representa una necesidad de recuperación histórica de producción. También existen límites en confirmación negativa, índices rechazados y capacidades V2 no representadas por la UI.

## What Changes

- Recuperación por fase con consulta, verificación, cierre acreditado y nuevo envío como acciones separadas.
- Exclusión y comprobación de reclamación para que un receptor invalidado no escriba después del cierre.
- Recuperación de confirmación sobre el mismo plan y reevaluación controlada de valores rechazados.
- Acciones de almacenamiento congruentes con la evidencia V2 y diagnóstico técnico original.
- Matriz de pruebas y flujo técnico final verificables.

## Capabilities

### New Capabilities

- recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases: recuperación condicionada por evidencia en las siete fases del módulo existente.

### Modified Capabilities

Los contratos actuales se mantienen compatibles mediante extensiones aditivas; la consulta no se convierte en ejecución y el almacenamiento definitivo no se modifica.

## Impact

Perfil legacy-webforms-vb e impacto cross_cutting. Alcance: cliente de ImportacionCarpetas, ASMX/ASHX, servicios de recepción/coordinación, staging, repositorios y pruebas del módulo. Sin cambios en ClassAlmacenamiento.vb, Web.config, conexiones o controles globales, ni importación SII. No se requiere DDL. Fuente íntegra preservada en jira-context.md y en el prompt Markdown de Validacion.

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.
