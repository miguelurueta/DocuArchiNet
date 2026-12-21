# DOC-136 — Servicios y reglas

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Servicios y reglas

ServicioRecepcionImportacion es la frontera para verificar un PDF temporal; ConfirmarRecepcion acredita bytes, contenido, pertenencia y el mismo intento. El cierre negativo propuesto requiere exclusión y comprobación de reclamación antes de liberar la referencia. Los históricos sin protocolo no se cierran por antigüedad ni falta de archivo. ConfirmarPlan conserva serialización por plan; MaterializarArchivo conserva el snapshot y solo se ampliará con reevaluación de un rechazo conocido sin inicio documental. RetomarCreacion y la recuperación V2 conservan sus condiciones de evidencia. La consulta no muta ni reanuda, y el cierre no corrige recursos pendientes. D-03 a D-10/D-13 y sus RQ describen los requisitos; los nombres nuevos del diseño son propuestas, no métodos existentes.
