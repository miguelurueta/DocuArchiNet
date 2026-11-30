# DOC-130 — Pruebas y evidencia

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)
- Corte: planificación revisada por Codex el 2026-11-30; producto aún sin implementar.

## Evidencia requerida

En esta etapa solo se valida documentación, trazabilidad, rutas y formato. Las pruebas del producto nuevo, harness nativo, compilación y QA están NO_EJECUTADO; 33 tareas siguen abiertas. No se reutilizan los resultados históricos como aceptación de DOC-130. El manifiesto exige unit/manual_qa/build/e2e para reflejar el contrato funcional, incluida integración/E2E-N01–N05 antes del cierre.

Suites previstas: ampliar recuperación cliente existente, nueva suite cliente y suite nativa en el runner vigente. Verificar originales/huellas, permisos, estados, carreras, replay/acuse perdido, mapeo NOMBRE, gabinete sin NOMBRE, coherencia de destino, V2 histórica y continuación separada. La migración requiere pruebas en esquema descartable autorizado; lectura estática no acredita MySQL instalado.

## QA/E2E WebForms

Reutilizar herramientas/fixtures/autenticación/conductor existentes de tools/e2e. N01 consulta/denegación; N02 corrección/recarga/originales; N03 carrera/acuse perdido sin escritor; N04 recuperar→corregir→continuación explícita→un documento del mismo archivo; N05 regresión sin corrección/filtros/resultados confirmados.

Ejecución real NO_EJECUTADO: requiere nueva autorización para ambiente, cuentas, datos descartables y efectos, sin ventanas consumidas. Detener al primer fallo inesperado, sin retry. Controles antes/después solo SELECT; secretos efímeros y logs saneados excluidos de Git. QA visual local no sustituye esa validación. [Registro de refinamiento](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-refinamiento-20261130.md).
