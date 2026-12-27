# DOC-137 — Contratos e integración

- Ticket: DOC-137
- Cambio OpenSpec: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental
- Clasificacion: cross_cutting

## Contratos e integraciones

Se conservan active JSON y YES/FALSE legacy. SESSION_AUTHENTICATION_REQUIRED identifica pérdida general; HTTP 401 no se redirige a HTML en la frontera incorporada. SESSION_WORKFLOW_*, tarea y FORBIDDEN conservan su sentido. QueryClient conserva HTTP 401 para aviso inmediato. Un DTO HTTP 200 con GAB_QUERY_SESSION_EXPIRED solicita verificar sesión general antes de un logout global, pues también significa contexto Docuarchi insuficiente; 403/503 mantienen su clasificación. Los ocho ASMX SII conservan su contexto y permisos antes de negocio.

La referencia mínima de importación contiene IntentId/TaskId/ProviderId/Capability y se consulta con GetImportIntent; no incluye autenticación ni autoriza Execute. Forms, Session y token SII tienen ciclos independientes. DOC-138 recibe este contrato y la regla de un ciclo por contenedor superior; no se incorpora por masters ni se amplía a las 141 páginas automáticamente.

Reversión: restaurar como conjunto los archivos de producto de DOC-137 y retirar el nuevo servicio/Compile item; recompilar en una ventana autorizada. No borrar documentos, intenciones o auditorías ni cambiar tablas/configuración. Conservar contratos legacy. Antes de usar ese retorno tras cambios posteriores, revisar sus dependencias; no hacer reset global de la rama.

Contrato final de recuperación: readPending retira la referencia únicamente ante Completada o Completado autoritativos sin Error; conserva estados inciertos/Recuperable. La reapertura adapta el DTO con progressAdapter.adapt antes de progressView.renderResult. No se ejecuta Create/Execute automáticamente. La consulta Get perdida se probó de forma controlada sobre una intención real existente; no se interrumpió una nueva ejecución.
