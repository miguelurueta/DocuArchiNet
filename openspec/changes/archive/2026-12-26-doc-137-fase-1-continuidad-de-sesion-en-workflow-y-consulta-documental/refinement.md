<!-- opsxj:refinement version=1 state=approved -->

# Refinamiento DOC-137

## Fuente y alcance

Ticket DOC-137; legacy-webforms-vb. Arquitectura de contenedores acordada y enviada a Jira. El usuario revisó el alcance y autorizó implementar DOC-137. Esa aprobación no sustituye la autorización concreta de ambiente/cuentas para una E2E autenticada ni autoriza desplegar.

## Contexto inspeccionado

Handler refresh_session, cliente session-workflow, scripts de contenedores y cierre, gates de contexto Workflow/2FA, frontera SII y sus ocho métodos, API fetch, adaptador, catálogos y handlers de consulta con lectura ReadOnly. Se conservan los artefactos archivados de DOC-135/DOC-136 y la separación de DOC-138.

## Decisiones documentadas para revisión

| ID | Decision verificable | Evidencia de codigo | Design | Requirement | Tasks |
| --- | --- | --- | --- | --- | --- |
| D-01 | Sesión general válida desde autenticación y las identidades reales de módulo, sin SQL ni reconstrucción | workflow/refresh_session.ashx.vb: ProcessRequest; SessionPendingSecondFactorContextStore | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | Renovación HTTP única y compatible; 401, 403 y 503 tienen significados distintos | workflow/refresh_session.ashx.vb; WebServiceInicioGestor.web_service_validate_sesion_active | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Un ciclo nominal de 60000 ms por contenedor superior; iframes delegan y no existe testigo | WebFormInicioDocuarchiGestion.aspx; WebFormContenedorPageWF.aspx; session-workflow.js | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Recuperar red, foco y bfcache sin logout supuesto ni ráfagas | session-workflow.js: registrarInterrupcionServidor, validarSesionWorkflow, pagehide | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Conservar el ciclo real de ventanas y sustituir sólo sondeos de sesión migrados | WebFormInicioDocuarchiGestion.js: detener_polling_contadores_inicio; WebFormContenedorPageWF.js; WebFormContendorPage.js | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Rechazar inmediatamente sesión perdida en los ocho métodos SII y preservar error estructurado | WebServiceImportarServicioWebModern.TryBuildImportContext; importar-servicio-web-api.js; sii-adapter.js | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Separar contexto Workflow/tarea y permiso de la autenticación general | WorkflowPreviewSessionContextGate; TryBuildImportContext; GabineteQueryRead.ashx.vb | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Distinguir cierre de pestaña y logout; invalidar ticket y Session sólo al cierre explícito | WebFormInicioDocuarchiGestion.aspx.vb: ImageButtonSesion_Click; WebServiceInicioGestor.web_service_sesion_end | D-08 | RQ-08 | Origen: D-08, RQ-08 |
| D-09 | Conservar referencias de operaciones inciertas y consultar antes de permitir repetición | importar-servicio-web-intent-client.js; importar-servicio-web-ui.js; GetImportIntent | D-09 | RQ-09 | Origen: D-09, RQ-09 |
| D-10 | Preservar configuración, almacenamiento y política efectiva; medir coste y bloqueos | Web.config; ClassAlmacenamiento.vb; GabineteQueryRead.ashx.vb: IReadOnlySessionState | D-10 | RQ-10 | Origen: D-10, RQ-10 |
| D-11 | Validar por capas sin confundir simulación con E2E autenticada | tests/; tools/e2e/AGENT-RUNBOOK.md; escenario E01–E09 del prompt | D-11 | RQ-11 | Origen: D-11, RQ-11 |
| D-12 | Entregar cobertura y reversión propias sin reabrir DOC-135/136 o incorporar DOC-138 | Doc/Actualizacion/Sesion/Prompt/; Doc/Tecnica/Opsxj/; openspec/changes/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental | D-12 | RQ-12 | Origen: D-12, RQ-12 |

## Requisitos verificables

| ID | Resultado observable | Escenario o criterio de aceptacion | Riesgo/compatibilidad |
| --- | --- | --- | --- |
| RQ-01 | Los cuatro módulos legítimos son aceptados y anonimato/2FA incompleto rechazados. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-02 | Se conserva active y YES/FALSE legacy; indisponibilidad no se convierte en caducidad. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-03 | Un contenedor tiene un timer y control en vuelo como máximo; N contenedores permiten N ciclos. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-04 | Status 0/503 seguido de active=true conserva sesión y documento; pageshow reanuda una sola vez. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-05 | Cambiar de opción no detiene el control; cerrar padre destruye iframe; respuesta conserva sus guardas. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-06 | Una operación entre sondeos recibe rechazo conocido antes de composición y lo presenta sin esperar otro minuto. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-07 | Sesión general válida con contexto insuficiente no provoca logout global; permisos y tarea se verifican por acción. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-08 | Cerrar pestaña no hace logout; cierre explícito detiene las ventanas incorporadas y no resucita identidad. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-09 | Reconexión o reautenticación nunca invoca Execute automáticamente; la referencia de intención se conserva. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-10 | No hay modificación de writer/configuración/tablas ni nuevas consultas en heartbeat; se acredita tráfico por contenedor. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-11 | Unitarias, compilación aislada y navegador real tienen resultados separados; la autorización de cuenta/efectos es propia. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |
| RQ-12 | El cambio queda acotado a fase 1, con flujo real, referencias y límites para fase 2. | Escenarios de spec.md y tarea de verificación asociada | Sin ampliación de permisos ni repetición de negocio |

## Resultado del refinamiento

El usuario autorizo iniciar la implementacion exclusiva de DOC-137 despues de completar la revision documental. El plan activo contiene 34 tareas; las casillas requieren evidencia. La aprobacion del alcance no acredita E2E autenticada, aceptacion manual, publicacion ni despliegue.

## Autorización de implementación

El usuario confirmó explícitamente «autorizado» después de solicitar confirmar la implementación exclusiva de DOC-137. Se revisaron diseño, escenarios y mapa activo antes de iniciar producto. Esta aprobación del alcance no equivale a aceptación manual, publicación, instalación ni autorización de una cuenta/fixture E2E no concretada. DOC-138 queda fuera.
