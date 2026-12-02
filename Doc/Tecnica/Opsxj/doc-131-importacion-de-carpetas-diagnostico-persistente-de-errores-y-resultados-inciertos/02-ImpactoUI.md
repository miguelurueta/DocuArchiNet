# DOC-131 — Diagnóstico persistente

- Ticket: DOC-131
- Cambio OpenSpec: doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos
- Clasificacion: cross_cutting (Transversal)

## Superficies UI

Ventana moderna, panel Historial de diagnóstico, botón por archivo/carpeta y cursor de anteriores. Muestra fecha UTC, referencia, fase, causa pública y certeza histórica separadas de acciones actuales. No expone mensaje/SQL/ruta privada ni ejecuta recuperación.

## Validacion visual

Cinco pruebas Chromium DOC131 PASS, reapertura y teclado; capturas390/1280 revisadas con scroll y foco hacia el historial. API controlada, sin autenticación ni red. Ausencia de registros y servidor indisponible se distinguen. Respuestas tardías no cambian el lote actual. [Implementación, funciones, evidencias y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-implementacion-local-20261201.md).
