# DOC-137 — ServiciosYReglas

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

## Servicios y reglas

Propuesta: SessionContinuityService nuevo y puro; handler existente conserva active y distingue 200/401/503. La sesión general no sustituye contexto de tarea ni autorización. Ocho métodos SII deben rechazar antes de Compose cuando haya pérdida real de autenticación; contexto insuficiente no implica logout. No hay SQL nuevo, compilación de scripts o reejecución automática. Diseño sin implementación aún.
