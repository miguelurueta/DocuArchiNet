# DOC-137 — ContratosIntegracion

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

## Contratos e integraciones

Se conserva active del handler y YES/FALSE legacy. El nuevo código de sesión perdida previsto es SESSION_AUTHENTICATION_REQUIRED; los SESSION_WORKFLOW_* existentes conservan diagnóstico de contexto. El cliente fetch debe preservar DTO/correlación/intención y notificar al contenedor. Forms Authentication, token SII e InProc tienen vigencias distintas. No se crea otro endpoint ni se cambia proveedor/política. Estas decisiones requieren verificación real durante implementación.
