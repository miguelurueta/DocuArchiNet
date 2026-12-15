# Aceptación ENLASE y verificación final DOC-134

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting

El usuario indicó tarea220609 y cuenta villavicencio para completar el recorrido positivo pendiente, dentro del laboratorio local previamente autorizado. Dos SELECT confirmaron usuario67, actividad93 de tipo ENLASE, estado1 y asignación67. No se reutilizó220587 ni la ventana consumida de las pruebas anteriores.

## Recorrido positivo observado

Laboratorio nuevo: `https://localhost/GestorIA/doc134-ce7c0f40/`, pool propio, ingreso manual privado y cuenta verificada por el servicio oficial. La selección utilizó `selectWorkflowTask` de la plataforma existente: candidato visible, controles oficiales y HiddenIdFlujo terminado en ENLASE; no se fabricó sesión ni se omitió autorización.

Corrida2026-12-15 15:26:02–15:27:42 UTC: **1PASS/0FAIL/0skip**, salida0, retries=0. El modal se abrió, cerró y volvió a abrir:

| Apertura | Tarea | Recibo confirmado | Resultado | Correlación |
| --- | --- | --- | --- | --- |
|Primera|220609|S002470260|0000;1anexo sintético|ui-1797348450277|
|Reapertura|220609|S002470260|0000;1anexo sintético|ui-1797348456899|

Se comprobaron título/capacidad de anexos, tarea/recibo, tabla ENLASE, un botón de preview, cierre con cero filas y reapertura sin resultado anterior. No se convirtió el código0000 de anexos en semántica de inscripciones. Dos tokens y dos llamadas consultarRadicado, cuatro intentos exitosos y correlaciones distintas por apertura. Las rutas de preview/preparación/intención/ejecución permanecieron bloqueadas y no fueron invocadas.

Dos pares de nueve controles SELECT dieron18 comparaciones iguales durante apertura/consulta/cierre. El SELECT posterior mantuvo tarea220609 en estado1, usuario67 y actividad ENLASE93. Los efectos de navegación se distinguen del intervalo de consulta, igual que en07/08. No hubo importación ni envío/asignación de documentos.

La comprobación independiente inicialmente esperaba CodigoDependencia=0000 también en la telemetría legacy de anexos. Los cuatro registros reales tienen ese campo nulo y Exitoso=True; token usa SOLICITAR_TOKEN_SUJETO. Se corrigió la expectativa del verificador para reconocer ese comportamiento preservado, sin cambiar producto, registros, DTO ni repetir la E2E. Los0000 están acreditados por DTO y stub; no se inventó un código ausente en la bitácora. El verificador inicial no fue un fallo funcional de la corrida.

Evidencia privada excluida: `.tmp/doc134-controlled-ce7c0f406cb54da78364c1ad2d8f9684/evidence/enlase-positive/` y `positive-audit.json`; dos capturas PNG y cero trazas. El laboratorio/pool fueron retirados conservando archivos. GestorIA mantiene su publicación f71 y los cinco hashes anteriores.

## Matriz integral y regresión

Los IDs01..09 y rechazo10b están acreditados en08; el ID10 positivo queda PASS aquí. Son20 variantes únicas aprobadas en tres corridas:18PASS/1FAIL inicial,1PASS dirigido tras corregir10b y1PASS de ENLASE válido. No se presenta esa historia como una única corrida sin fallos. Se conservan el fallo inicial y ambas correcciones de expectativas del arnés. Total:414 comparaciones de control iguales en los intervalos medidos; sin importaciones.

Regresión final:554/554,130 archivos,0FAIL/0skip. Incluye cinco pruebas nuevas que ejecutan el lector PowerShell y rechazan, antes de ODBC, laboratorio retirado, ruta ajena, tareas duplicadas, recurso fuera del manifiesto y tarea no numérica. Se preservan101 aserciones .NET y HTTP loopback; frontend28/28 y Chromium local18/18 del producto sin cambios posteriores; DOC-83 volvió a pasar191/191 después de exportar el selector compartido. No se suman suites superpuestas.

El generador admite `--account` y `--enlase-task`; el lector limita los SELECT a recursos positivos y únicos del manifiesto autorizado. `--enlase-positive` selecciona solo el recorrido10a y exige su recurso. Las fuentes de producto y la fixture compilada siguen iguales a5dd4a2d0; cambian únicamente composición/lanzamiento/control de pruebas y documentación. Los nuevos archivos de pruebas no se agregan al proyecto ni se publican en GestorIA.

## Verificación OpenSpec de completitud, corrección y coherencia

| Requisito | Implementación y prueba revisadas | Resultado |
| --- | --- | --- |
|RQ-01|SiiQueryResultClassifier y mapper;28fixtures, harness compilado y E01..03/06/07|PASS|
|RQ-02|SiiExternalImportProviderClient; deadline/cancelación nativos y conteos E04/05|PASS|
|RQ-03|ImportQueryPresentationCatalog, DTO, ASMX, mapper/adapter; E02/03/05/06 y revisión visual|PASS|
|RQ-04|core/UI por generación y handlers; E08 completo, reconsulta y respuesta tardía|PASS|
|RQ-05|telemetría/fallback; nativos,49intentos del primer laboratorio y E09; códigos originales del smoke real|PASS|
|RQ-06|gate/contexto, preview/almacenamiento/idempotencia/ENLASE;554regresiones,191vecinos y E10positivo/negativo|PASS|
|RQ-07|B-01 resuelto por procedencia estricta;554PASS/0FAIL/0skip; detalle05|PASS|
|RQ-08|Navegador→IIS→ASMX→cliente/transporte→stub, IDs01..10; smoke SII real; controles y autorizaciones|PASS|
|RQ-09|Tres Compile, cuatro assets versionados, build/publicación y verificaciones de integridad; gobierno por SHA|PASS|

Revisión visual de las capturas reales de renovación rechazada y reapertura ENLASE: texto legible, referencia humana visible, tabla/contador correctos y ningún listado anterior en error. Es QA técnico realizado por Codex; no se atribuye una firma manual de aceptación al usuario.

B-01 y B-02 resueltos. Sin requisitos o escenarios omitidos, cambios productivos ajenos al diseño, activación por usuarios ni alteraciones de ClassAlmacenamiento. Las puertas OPSXJ se ejecutan con unit/build/documentation/e2e/manual_qa ligadas al commit de entrega, más revisión OpenSpec confirmada; su reporte local conserva el SHA. El archivo del cambio y cualquier transición Jira son operaciones posteriores distintas de esta verificación.

## Coherencia documental detectada en CI

La primera validación remota del PR149 detectó que el contrato AST de DOC-72 aún declaraba Core.open(providerId), mientras DOC-134 captura el contexto con Core.open(providerId, request). Se reprodujo localmente3PASS/1FAIL. Se sincronizaron el contrato exacto, secuencia Mermaid, inventario y tabla de estados; no se cambió el test ni se relajó la comprobación por AST. El comportamiento productivo y las E2E aprobadas permanecen iguales. El primer log remoto queda conservado en la evidencia privada y en GitHub Actions.

Verificación de esa corrección:16/16 pruebas documentales DOC-72/80/81/82 y104/104 elementos OpenSpec estrictos. La validación remota del PR es una puerta adicional antes de integrar; no se sustituye por esos resultados locales.
