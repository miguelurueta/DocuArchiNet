# DOC-137 — Servicios y reglas

- Ticket: DOC-137
- Cambio OpenSpec: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental
- Clasificacion: cross_cutting

## Servicios y reglas

SessionContinuityService.IsActive requiere User.Identity.IsAuthenticated, Session, ausencia de 2FA pendiente y una identidad de módulo positiva, sin SQL. refresh_session.ProcessRequest conserva 200/active:true, 401/active:false o 503/active:false. Las operaciones SII conservan su gate de contexto, tarea y permisos; TryBuildImportContext añade el rechazo general conocido antes de componer proveedores/repositorios.

SignOut invalida Forms y finalmente limpia/abandona Session. Las entradas de logout incorporadas conservan auditoría. Contexto parcial, denegación de permiso y token SII no equivalen a sesión general perdida. Los Repositories y el almacenamiento no se modificaron. El [flujo técnico de texto](../../../Actualizacion/Sesion/Validacion/Fase01/02-FlujoTecnico.txt) detalla clases, métodos, parámetros, decisiones y respuestas reales de esta actualización.
