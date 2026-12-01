# DOC-130 — Implementación local

Estado documental vigente2026-12-01: **archivado**,33/33 tareas. Especificación principal sincronizada con12 requisitos/32 escenarios; cuerpo normativo idéntico, contexto Jira íntegro y enlaces ajustados. [Archivo y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-aceptacion-cierre-20261201.md#archivo-openspec-posterior). Sin nueva E2E ni cambios de producto; publicación/merge y Jira separados. Los párrafos siguientes conservan los cortes anteriores.

Estado vigente2026-12-01: aceptación acumulada expresa del usuario,33/33 tareas completas. Cierre real previo + corrección/guardado reales DOC130 + encadenamiento actual nativo15 casos/harness2/2; N04 conjunto IIS y lector SQL actual no ejecutados, limitación aceptada. N05 real excluida sin PASS; STOPPED originales conservados. [Acta de cierre](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-aceptacion-cierre-20261201.md). Los cortes siguientes son históricos. Publicación/merge y archivo se informan aparte.

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Corregir el nombre de almacenamiento de un PDF recibido en el mismo archivo/lote. Implementación local de contratos, esquema manual, coordinador, transacciones, vínculo de intento, adaptadores, recuperación y UI moderna.

## Alcance y compatibilidad

Último avance N04: [encadenamiento de recuperación/corrección/guardado](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-recuperacion-encadenamiento-local-20261201.md),15 casos DOC130 y harness2/2 PASS, sin E2E nueva ni cambios de producto. Se localizó cierre real DOC111 reserva5 con el mismo código, pero los métodos de recuperación difieren del corte previo; aceptación acumulada o nueva ventana real aún por decidir.5.6/5.10 conservan31/33, sin reabrir las pruebas N01/N03/N05 descartadas.

Alcance vigente2026-12-01: [matriz de evidencia reutilizada](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-reutilizacion-evidencia-20261201.md). A petición del usuario no se repiten concurrencia/otra cuenta: QA DOC120 real, equivalencia exacta de tres métodos comunes y dos casos nativos nuevos DOC130; N05 real excluida sin PASS. Harness2/2 y14 casos DOC130 PASS;0 conexiones o efectos nuevos. Solo queda funcionalmente por verificar recuperación sin inicio→corrección→continuación;31/33 con5.6/5.10 abiertas. Los cortes siguientes conservan las evidencias anteriores.

Resultado vigente: [lote64 completado/documento19272 por IDs](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-resultado-real-lote64-20261130.md), intento único7988, versión3 DOC130-final.pdf, originales e historial conservados;21 SELECT independientes PASS. Guion de continuación STOPPED al esperar almacenamiento30s/IIS200 tras94,639s. Ajuste180s del conductor solo para recurso existente coincidente, diagnóstico por operación/fase y202/202 locales PASS, sin repetir el guardado.31/33 y aceptación integral pendientes; los cortes siguientes son históricos.

Último corte: [N03 real detenido por timeout del conductor](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-n03-lote64-timeout-20261130.md), lote64/archivo4130. SELECT confirmó un ganador persistido, ninguna escritura documental; IIS200/409 tardaron32/42s frente al límite30s. Ajustado el guion a90s solo en correcciones de ventana ampliada y mejorado su diagnóstico;189/189 locales PASS. No se repitió E2E;31/33 siguen abiertas5.6/5.10. Los párrafos siguientes conservan el corte anterior.

31/33 tareas completas. Conserva original/plan/bytes/huellas/identidades; proyecta únicamente NOMBRE automático comprobado. Esquema verificado y DLL activa en IIS local. El lote63 quedó completado con un documento y nombre corregido; un control SELECT independiente confirmó el resultado físico después de la parada del guion E2E. E2E integral y cierre siguen abiertos.

[Resultado real y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-resultado-real-lote63-20261130.md).

[N03 preparado con el ejecutor existente](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-n03-preparacion-20261130.md): dos sesiones de la misma cuenta, carrera y acuse perdido;148/148 locales PASS. Ventana nueva pendiente de autorizar un lote y tres correcciones; sin nueva ejecución real ni cambios en producto/DLL.

[Evidencia y funciones](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-implementacion-local-20261130.md).
