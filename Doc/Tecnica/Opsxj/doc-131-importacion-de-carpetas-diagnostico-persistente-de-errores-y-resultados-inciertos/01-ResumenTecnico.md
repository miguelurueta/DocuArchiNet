# DOC-131 — Diagnóstico persistente

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Consultar por archivo el diagnóstico histórico de la importación de carpetas después de reabrir. Producto implementado y activado en IIS local después de que el usuario informó SQL11 aplicado; entrada sin autenticación HTTP200. Control SELECT del esquema y aceptación autenticada todavía pendientes.

## Alcance y compatibilidad

Una tabla independiente, buffer por petición y finalización después del negocio. Sin cambios en control/eventos, EvidenciaV2, escritores o recuperación DOC130. Fallo del registrador no modifica la respuesta de negocio.37/39 tareas;5.10/6.3 abiertas. [Implementación, funciones, evidencias y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-implementacion-local-20261201.md).
