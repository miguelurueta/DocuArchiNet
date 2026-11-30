# DOC-130 — Implementación local

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)

## Evidencia requerida

Cliente final dirigido42/42, harness nativo2/2 con12 casos DOC130 y9 estados de esquema incompatibles, MSBuild net461 sin errores. La regresión amplia inicial263/264 detectó un fallo del catálogo; quedó corregido y verificado. Se preservan los logs fallidos. Resultados vinculados mediante huellas de fuentes en el resumen local excluido.

## QA/E2E WebForms

QA visual local por Codex con fixtures/API sintéticos; no firma humana. Herramientas E2E y controles SELECT existentes ampliados; ocho pruebas locales del soporte rechazan autorizaciones anteriores/fuera de alcance y garantizan transporte sin retry. N01–N05 reales NO_EJECUTADO: autorización nueva de ambiente/cuentas/datos/efectos e instalación manual necesarias. No cerrar aceptación operativa con mocks o con autorizaciones consumidas.

[Evidencia y funciones](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-implementacion-local-20261130.md).

## Continuación del conductor existente

129/129 pruebas locales del soporte DOC111/114/117, ODBC y leases; entrada name-profile en el spec/CLI anteriores. El subconjunto de un PDF no cubre otra cuenta, carrera/acuse perdido, recuperación ni regresión histórica real. [Evidencia de reutilización](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-e2e-reutilizacion-20261130.md). E2E autenticada aún NO_EJECUTADA.
