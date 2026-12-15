<!-- opsxj:refinement version=1 state=approved -->

# Refinamiento DOC-134

## Fuente y alcance

- Ticket: DOC-134 — IMPORTAR-SELLOS-ACTUALIZA-ERRORRES
- Cambio: doc-134-importar-sellos-actualiza-errorres
- Tecnología: legacy-webforms-vb; ASP.NET WebForms, VB.NET/.NET Framework 4.6.1, ASMX, JavaScript y MySQL.
- Fuente Jira inmutable: `specs/importar-sellos-actualiza-errorres/jira-context.md`.
- Fuente técnica: `Doc/Actualizacion/workflow/ImportarServicioWeb/PromptBackend/14-mensajes-errores-sii-consulta-telemetria.md`.
- Revisión técnica: Codex, 2026-12-15, autorizada por la solicitud de refinamiento del usuario. El marcador approved aprueba este plan técnico; no certifica implementación, aceptación ni un ambiente de pruebas.

## Contexto inspeccionado

- D-01: Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiImportContractMapper.vb::MapQuery; SiiExternalImportProviderClient.vb::QuerySealAsync.
- D-02: Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiExternalImportProviderClient.vb::QueryItemsAsync/QuerySealAsync/ResolveImageAsync.
- D-03: DTOs/Workflow/ImportarServicioWeb/ImportarServicioWebDtos.vb::ErrorImportacionServicioDto/QueryItemsResponseDto; webservice/WebServiceImportarServicioWebModern.asmx.vb::FailureQuery/ErrorDto.
- D-04: js/workflow/importar-servicio-web/importar-servicio-web-ui.js::radicado/render/open/openPreparation; importar-servicio-web-core.js::query; sii/importar-servicio-web-sii-adapter.js::queryItems.
- D-05: Infrastructure/Workflow/ImportarServicioWeb/Http/ExternalServiceAttemptTelemetry.vb::Create; SiiExternalImportProviderClient.vb::ObserveAsync; MySqlExternalServiceTelemetryRepository.vb::Registrar.
- D-06: webservice/WebServiceImportarServicioWebModern.asmx.vb::TryBuildImportContext/TryResolveTrustedSiiReferences; Infrastructure/Workflow/ImportarServicioWeb/Storage/LegacyImportDocumentStorageAdapter.vb.
- D-07: tests/importar-servicio-web-*.test.cjs; tools/validation/Verify-ImportarServicioWebModern.ps1; baseline local 534 pruebas, 530 PASS y 4 FAIL sobre 928e794c.
- D-08: tools/e2e/scripts/run-workflow-e2e-platform.cjs; scripts/adapters/importar-servicio-web-e2e-adapter.cjs; tools/e2e/AGENT-RUNBOOK.md.
- D-09: GestionDocumental-Docuarchi.net.vbproj; workflow/Webworkflow.aspx.vb::RegisterImportarServicioWebModernAssets; Doc/Tecnica/Opsxj/doc-134-importar-sellos-actualiza-errorres.

## Decisiones aprobadas

| ID | Decisión verificable | Evidencia de código | Design | Requirement | Tasks |
| --- | --- | --- | --- | --- | --- |
| D-01 | Clasificar código, mensaje aprobado y estructura en una frontera compartida; distinguir vacío válido de rechazo, contrato inválido y sello faltante/ambiguo. | Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiImportContractMapper.vb::MapQuery; SiiExternalImportProviderClient.vb::QuerySealAsync | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | Renovar una sola vez tras 9998 al listar sellos, con un máximo de dos tokens y dos consultas, cancelación y presupuesto total acotado. | Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiExternalImportProviderClient.vb::QueryItemsAsync/QuerySealAsync/ResolveImageAsync | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Conservar código, mensaje, correlación y retry flag hasta la UI; añadir MensajeVisible a QueryItemsResponseDto para resultados informativos. | DTOs/Workflow/ImportarServicioWeb/ImportarServicioWebDtos.vb::ErrorImportacionServicioDto/QueryItemsResponseDto; webservice/WebServiceImportarServicioWebModern.asmx.vb::FailureQuery/ErrorDto | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Invalidar lista, recibo, selección y acciones al consultar/cerrar/cambiar contexto; ignorar respuestas y handlers de generaciones antiguas. | js/workflow/importar-servicio-web/importar-servicio-web-ui.js::radicado/render/open/openPreparation; importar-servicio-web-core.js::query; sii/importar-servicio-web-sii-adapter.js::queryItems | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Registrar resultado funcional y código SII original por llamada; si falla SQL, emitir diagnóstico alternativo seguro sin alterar ni repetir la consulta. | Infrastructure/Workflow/ImportarServicioWeb/Http/ExternalServiceAttemptTelemetry.vb::Create; SiiExternalImportProviderClient.vb::ObserveAsync; MySqlExternalServiceTelemetryRepository.vb::Registrar | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Mantener autorizaciones, identidad externa, filtrado 505, ENLASE, almacenamiento y política de duplicados; cero SQL mutante o red real durante el refinamiento. | webservice/WebServiceImportarServicioWebModern.asmx.vb::TryBuildImportContext/TryResolveTrustedSiiReferences; Infrastructure/Workflow/ImportarServicioWeb/Storage/LegacyImportDocumentStorageAdapter.vb | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Exigir regresión completa, casos negativos y comportamiento compilado; registrar y resolver por evidencia los cuatro fallos históricos sin reescribir huellas para pasar. | tests/importar-servicio-web-*.test.cjs; tools/validation/Verify-ImportarServicioWebModern.ps1; baseline local 534 pruebas, 530 PASS y 4 FAIL sobre 928e794c | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Exigir integración compilada y 10 E2E con recorrido navegador-ASMX-cliente HTTP-stub, además de smoke real autorizado de lectura y controles SELECT. | tools/e2e/scripts/run-workflow-e2e-platform.cjs; scripts/adapters/importar-servicio-web-e2e-adapter.cjs; tools/e2e/AGENT-RUNBOOK.md | D-08 | RQ-08 | Origen: D-08, RQ-08 |
| D-09 | Registrar fuentes/assets nuevos, versionar caché y demostrar build/publicación; cerrar solo con evidencia real y documentación consistente con el SHA. | GestionDocumental-Docuarchi.net.vbproj; workflow/Webworkflow.aspx.vb::RegisterImportarServicioWebModernAssets; Doc/Tecnica/Opsxj/doc-134-importar-sellos-actualiza-errorres | D-09 | RQ-09 | Origen: D-09, RQ-09 |

## Requisitos verificables

| ID | Resultado observable | Escenario/aceptación | Compatibilidad y riesgo |
| --- | --- | --- | --- |
| RQ-01 | Clasificación estricta de respuestas de sellos | Escenarios RQ-01 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |
| RQ-02 | Renovación de token exclusiva del listado y con límite | Escenarios RQ-02 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |
| RQ-03 | Contrato aditivo y mensajes públicos controlados | Escenarios RQ-03 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |
| RQ-04 | Pertenencia de resultados a tarea y generación | Escenarios RQ-04 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |
| RQ-05 | Telemetría semántica y fallback seguro | Escenarios RQ-05 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |
| RQ-06 | Compatibilidad, seguridad y fronteras de alcance | Escenarios RQ-06 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |
| RQ-07 | Regresión y baseline sin falsos positivos | Escenarios RQ-07 en spec.md y casos vinculados en documento 06 | B-01 bloquea cierre; no debilitar huellas |
| RQ-08 | Integración y aceptación E2E con pruebas observables | Escenarios RQ-08 en spec.md y casos vinculados en documento 06 | B-02: autorización e infraestructura de E2E/smoke no identificadas |
| RQ-09 | Publicación verificable, documentación y cierre | Escenarios RQ-09 en spec.md y casos vinculados en documento 06 | Conservar fronteras y probar negativos |

## Estado de evidencia y dependencias

Baseline ejecutada a 2026-12-15 12:32 UTC sobre 928e794ca58e2149a16f4ecfa9303bae341286b4: 126 archivos, 534 pruebas, 530 PASS, 4 FAIL, 0 skip. El blob actual de ClassAlmacenamiento coincide con origin/main; el desacuerdo es con la constante histórica esperada. B-01 identifica este bloqueo de regresión, sin afirmar todavía la causa histórica. No se cambian expectativas ni archivos de producto durante este refinamiento. La comparacion posterior entre blobs muestra 137 inserciones y 19 eliminaciones; el historial de la ruta incluye DOC-90 y DOC-132, sin atribuir a un solo ticket el diff completo. La resolucion de B-01 exige evidencia revisable de la evolucion y de la expectativa correcta.

B-02 identifica la falta de autorización concreta e infraestructura comprobada para E2E autenticadas y smoke SII real. Se pueden preparar e implementar las pruebas locales cuando se autorice la implementación; no existe aceptación real acreditada. El documento 06 define los niveles, recursos y controles exigidos.

## Resultado del refinamiento

Plan técnico consolidado con nueve decisiones, nueve requisitos e inventario de rutas; la aprobación del plan no elimina B-01/B-02. Las tareas de producto, integración y aceptación se conservan sin marcar como ejecutadas. Auditoria `npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-134 --sync`: PASS. Validacion `openspec.cmd validate doc-134-importar-sellos-actualiza-errorres --strict`: PASS. Estos resultados validan el refinamiento y no certifican la correccion funcional.
