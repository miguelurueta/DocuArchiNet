# DOC-130 — Implementación local

Estado documental vigente2026-12-01: **archivado**,33/33 tareas;12 requisitos/32 escenarios sincronizados y18 enlaces documentales comprobados. [Archivo y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-aceptacion-cierre-20261201.md#archivo-openspec-posterior). No hay nuevas pruebas de producto: N04 conserva su aceptación acumulada limitada y N05 su exclusión real sin PASS. Los resultados anteriores se conservan.

Estado vigente2026-12-01: aceptación acumulada expresa del usuario,33/33 tareas completas. Cierre real previo + corrección/guardado reales DOC130 + encadenamiento actual nativo15 casos/harness2/2; N04 conjunto IIS y lector SQL actual no ejecutados, limitación aceptada. N05 real excluida sin PASS; STOPPED originales conservados. [Acta de cierre](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-aceptacion-cierre-20261201.md). Los cortes siguientes son históricos. Publicación/merge y archivo se informan aparte.

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)

## Evidencia requerida

Cliente final dirigido42/42, harness nativo2/2 con12 casos DOC130 y9 estados de esquema incompatibles, MSBuild net461 sin errores. La regresión amplia inicial263/264 detectó un fallo del catálogo; quedó corregido y verificado. Se preservan los logs fallidos. Resultados vinculados mediante huellas de fuentes en el resumen local excluido.

## QA/E2E WebForms

N04 actual: [cierre sin inicio→corrección→guardado único local](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-recuperacion-encadenamiento-local-20261201.md).15 casos nativos y2/2 envolventes PASS, staging real/persistencia y escritor dobles. El lector MySQL de historial y el recorrido IIS conjunto no se ejecutaron. DOC111 confirma cierre real5; tres métodos actuales difieren de6fc5d343, por lo que no se declara equivalencia completa ni una nueva E2E aprobada. Estado31/33 a la espera de aceptar el alcance de evidencia o autorizar otra ventana;0 datos nuevos, producto/DLL sin cambios.

Revisión vigente2026-12-01: [N01/N03 reutilizados, N05 real excluida por el usuario](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-reutilizacion-evidencia-20261201.md). QA DOC1205f7af8f5 cerrada aporta dos sesiones/un ganador y privacidad real; métodos compartidos idénticos frente a2c37beef y native tests actuales de otro propietario/misma empresa y CAS de versión1→2. Harness2/2 y14 casos DOC130 PASS sin nueva E2E/SQL. No se marca lo excluido o los STOPPED como PASS.5.6 mantiene únicamente recuperación sin inicio→corregir→continuar;5.10 sigue abierta31/33. Las cifras/resultados siguientes son históricos.

Último resultado: [documento19272 único en lote64](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-resultado-real-lote64-20261130.md). Ventana2285a487 CONSUMED_STOPPED por timeout30s de ALMACENAR/IIS200 en94639ms; controlfc832bc7 CONSUMED_READ_PASS,21 SELECT/0 HTTP/escrituras, lote/archivo completados y comprobador físico DOC117 PASS. Corrección versión3/final y originales conservados, presupuesto original agotado sin otro lote. Ajuste180s para guardar el recurso existente y diagnóstico saneado por operación/fase,202/202 locales PASS; sin reejecutar la E2E,5.6/5.10 abiertas31/33. A continuación se conservan cortes anteriores.

Resultado vigente: [N03 lote64/archivo4130](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-n03-lote64-timeout-20261130.md) CONSUMED_STOPPED y control independiente10 SELECT PASS. Una corrección de carrera persistida, sin almacenamiento. IIS200/409 en32/42s corroboran timeout30s del conductor; espera90s acotada a corrección de ventana ampliada y diagnóstico OWNER/PEER saneado,189/189 locales PASS. Sin nueva E2E ni cambios de producto/DLL; no se da cierre integral. Se conservan a continuación las evidencias anteriores.

QA visual local por Codex con fixtures/API sintéticos; no firma humana. Recorrido real de un PDF ejecutado en lote63: el guion terminó STOPPED y un control independiente de21 SELECT confirmó lote/archivo completados, documento19271 único, nombre corregido y original conservado. No se repitieron escrituras. Otra cuenta, concurrencia/acuse perdido, recuperación y lote histórico permanecen sin acreditar; E2E integral abierta. Se conserva el fallo del ejecutor y su causa concreta no retenida. [Resultado real](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-resultado-real-lote63-20261130.md). Última regresión local del soporte:132/132.

[Evidencia y funciones](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-implementacion-local-20261130.md).

Preparación posterior de N03:148/148 pruebas locales PASS, CLI `--check` PASS y spec con sintaxis válida. Manifiesto versión2 reutiliza el mismo ejecutor, dos sesiones de cuenta141/empresa2, carrera con conflicto previsto y resolución de entrega de acuse suprimida mediante consulta. Ventana nueva PENDING_AUTHORIZATION con un lote/documento y tres correcciones; sin nuevas conexiones reales, DDL ni despliegue. [Recorrido y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-n03-preparacion-20261130.md). La cifra132 anterior corresponde al soporte antes de esta extensión.

## Continuación del conductor existente

129/129 pruebas locales del soporte DOC111/114/117, ODBC y leases; entrada name-profile en el spec/CLI anteriores. El subconjunto de un PDF no cubre otra cuenta, carrera/acuse perdido, recuperación ni regresión histórica real. [Evidencia de reutilización](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-e2e-reutilizacion-20261130.md). E2E autenticada aún NO_EJECUTADA.
