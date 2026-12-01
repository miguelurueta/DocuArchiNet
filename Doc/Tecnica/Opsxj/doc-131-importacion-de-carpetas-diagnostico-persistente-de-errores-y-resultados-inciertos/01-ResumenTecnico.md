# DOC-131 — Diagnóstico persistente, refinamiento

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Conservar un diagnóstico seguro consultable después de cerrar/recargar/nueva sesión autorizada. Refinamiento sobre52722329; implementación, SQL y E2E no ejecutados.

## Alcance y compatibilidad

Una tabla independiente, captura final fuera de transacciones de negocio, consulta paginada y panel existente. Conservar control/diario/evidencias/recuperación y DOC130. Fallo del registrador nunca cambia certeza o ejecuta compensación. Doce decisiones/requisitos y39 tareas abiertas. [Dictamen y pruebas propuestas](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-refinamiento-20261201.md).
