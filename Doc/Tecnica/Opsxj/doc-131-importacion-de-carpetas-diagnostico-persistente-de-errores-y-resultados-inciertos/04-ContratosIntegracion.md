# DOC-131 — Diagnóstico persistente

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

ASMX ConsultarDiagnosticosImportacion: nivelRef obligatorio, loteId o planId opcional, tipoRecurso/recursoId solo con lote, operacionId32hex opcional y hastaId/antesDeId canónicos;20 por defecto y máximo100/política vigente. Sobre conserva negocio y añade diagnostico con estadoPersistencia. SQL11 crea solo ra_integracion_diagnostico; manual y no aplicado. Proyecto registra6 Compile/2 Content. Runner DOC111 añade diagnostic-profile de lectura, sin nuevo login. [Implementación, funciones, evidencias y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-implementacion-local-20261201.md).
