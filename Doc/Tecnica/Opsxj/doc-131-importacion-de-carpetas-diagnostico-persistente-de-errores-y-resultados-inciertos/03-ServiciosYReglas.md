# DOC-131 — Diagnóstico persistente, refinamiento

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

Buffer tipado por operacionId y contexto servidor comprobado; captura en puntos existentes de ASMX/recepción/coordinador/adaptadores. Finalizar una vez después de disponer transacciones, conexión propia y espera acotada. Consultas excluidas de escritura. Código y certeza se distinguen; el registrador no cambia estado/diario/revisión/resultado. Los nombres/ubicaciones propuestos se enumeran en design.md; no son funciones implementadas. Una recepción confirmada no se presenta como documento almacenado o lote completo.
