<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
## Context

DOC-137 / legacy-webforms-vb. Fuente: prompt de fase 1 actualizado el 2026-12-24 y código inspeccionado en la rama feature/DOC-137. Tras revisar el plan, el usuario autorizó implementar exclusivamente DOC-137. Este diseño acompaña la implementación y sus pruebas locales; no acredita aceptación manual, E2E autenticada ni despliegue. DOC-138 permanece fuera del alcance.

## Goals / Non-Goals

Mantener sesión todavía válida durante lectura y detectar pérdida real al operar. Conservar flujo Workflow/consulta/SII. Excluir incorporación general de DOC-138, cambios de política global y reconstrucción de estado InProc.

## PRECONDICIONES DE RUTAS

| Área | Archivo / responsabilidad |
|---|---|
| Servicio común nuevo | Services/Seguridad/Sesion/SessionContinuityService.vb: evaluación desde HttpContext/Session confiables, sin SQL ni compilación de scripts. |
| Handler existente | workflow/refresh_session.ashx.vb: ProcessRequest y active JSON. |
| Cliente común | js/workflow/session-workflow.js: programación, eventos de regreso, estado y aviso compartidos. |
| Contenedores | Defaul/WebFormInicioDocuarchiGestion.aspx y js/inicio/WebFormInicioDocuarchiGestion.js; workflow/WebFormContenedorPageWF.aspx y su script. |
| Puente legacy | js/sesion/js_sesion_gestor.js: callbacks conservados y delegación sin otro timer. |
| Contexto/operaciones | workflow/Webworkflow.aspx.vb, webservice/WebServiceImportarServicioWebModern.asmx.vb, catálogos ImportQueryPresentationCatalog/ImportExecutionErrorCatalog y cliente SII existente. |
| Cierre | Defaul/WebFormInicioDocuarchiGestion.aspx.vb y WebServiceInicioGestor.web_service_sesion_end; inventariar sus llamadores y conservar auditoría. |
| Pruebas nuevas previstas | tests/SessionContinuityBehaviorTests.cs; tests/session-continuity-client.test.cjs; tests/session-continuity-hosts.test.cjs. Reutilizar fixture compilada y tools/e2e existentes. |

Registrar el único archivo VB nuevo en GestionDocumental-Docuarchi.net.vbproj. No crear modelos/DTOs, repositorios o infraestructura adicionales si los contratos existentes bastan; cualquier necesidad descubierta se devuelve al diseño antes de implementarla. Las pruebas futuras no se declaran existentes.

## Decisions

### D-01: Sesión general válida desde autenticación y las identidades reales de módulo, sin SQL ni reconstrucción

Origen: RQ-01. Evidencia: workflow/refresh_session.ashx.vb: ProcessRequest; SessionPendingSecondFactorContextStore. Resultado observable: Los cuatro módulos legítimos son aceptados y anonimato/2FA incompleto rechazados.

### D-02: Renovación HTTP única y compatible; 401, 403 y 503 tienen significados distintos

Origen: RQ-02. Evidencia: workflow/refresh_session.ashx.vb; WebServiceInicioGestor.web_service_validate_sesion_active. Resultado observable: Se conserva active y YES/FALSE legacy; indisponibilidad no se convierte en caducidad.

### D-03: Un ciclo nominal de 60000 ms por contenedor superior; iframes delegan y no existe testigo

Origen: RQ-03. Evidencia: WebFormInicioDocuarchiGestion.aspx; WebFormContenedorPageWF.aspx; session-workflow.js. Resultado observable: Un contenedor tiene un timer y control en vuelo como máximo; N contenedores permiten N ciclos.

### D-04: Recuperar red, foco y bfcache sin logout supuesto ni ráfagas

Origen: RQ-04. Evidencia: session-workflow.js: registrarInterrupcionServidor, validarSesionWorkflow, pagehide. Resultado observable: Status 0/503 seguido de active=true conserva sesión y documento; pageshow reanuda una sola vez.

### D-05: Conservar el ciclo real de ventanas y sustituir sólo sondeos de sesión migrados

Origen: RQ-05. Evidencia: WebFormInicioDocuarchiGestion.js: detener_polling_contadores_inicio; WebFormContenedorPageWF.js; WebFormContendorPage.js. Resultado observable: Cambiar de opción no detiene el control; cerrar padre destruye iframe; respuesta conserva sus guardas.

### D-06: Rechazar inmediatamente sesión perdida en los ocho métodos SII y preservar error estructurado

Origen: RQ-06. Evidencia: WebServiceImportarServicioWebModern.TryBuildImportContext; importar-servicio-web-api.js; sii-adapter.js. Resultado observable: Una operación entre sondeos recibe rechazo conocido antes de composición y lo presenta sin esperar otro minuto.

### D-07: Separar contexto Workflow/tarea y permiso de la autenticación general

Origen: RQ-07. Evidencia: WorkflowPreviewSessionContextGate; TryBuildImportContext; GabineteQueryRead.ashx.vb. Resultado observable: Sesión general válida con contexto insuficiente no provoca logout global; permisos y tarea se verifican por acción.

El adaptador existente de consulta también utiliza GAB_QUERY_SESSION_EXPIRED cuando falta identidad o grupo Docuarchi. Un DTO HTTP 200 con ese código solicita check(true) al responsable y conserva el error de consulta: active:true mantiene la sesión general; 401 la finaliza. Un HTTP 401 real o SESSION_AUTHENTICATION_REQUIRED sí produce aviso inmediato sin esa comprobación adicional. No se modifica el adaptador ni los handlers protegidos para reinterpretar permisos.

### D-08: Distinguir cierre de pestaña y logout; invalidar ticket y Session sólo al cierre explícito

Origen: RQ-08. Evidencia: WebFormInicioDocuarchiGestion.aspx.vb: ImageButtonSesion_Click; WebServiceInicioGestor.web_service_sesion_end. Resultado observable: Cerrar pestaña no hace logout; cierre explícito detiene las ventanas incorporadas y no resucita identidad.

### D-09: Conservar referencias de operaciones inciertas y consultar antes de permitir repetición

Origen: RQ-09. Evidencia: importar-servicio-web-intent-client.js; importar-servicio-web-ui.js; GetImportIntent. Resultado observable: Reconexión o reautenticación nunca invoca Execute automáticamente; la referencia de intención se conserva.

### D-10: Preservar configuración, almacenamiento y política efectiva; medir coste y bloqueos

Origen: RQ-10. Evidencia: Web.config; ClassAlmacenamiento.vb; GabineteQueryRead.ashx.vb: IReadOnlySessionState. Resultado observable: No hay modificación de writer/configuración/tablas ni nuevas consultas en heartbeat; se acredita tráfico por contenedor.

### D-11: Validar por capas sin confundir simulación con E2E autenticada

Origen: RQ-11. Evidencia: tests/; tools/e2e/AGENT-RUNBOOK.md; escenario E01–E09 del prompt. Resultado observable: Unitarias, compilación aislada y navegador real tienen resultados separados; la autorización de cuenta/efectos es propia.

### D-12: Entregar cobertura y reversión propias sin reabrir DOC-135/136 o incorporar DOC-138

Origen: RQ-12. Evidencia: Doc/Actualizacion/Sesion/Prompt/; Doc/Tecnica/Opsxj/; openspec/changes/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Resultado observable: El cambio queda acotado a fase 1, con flujo real, referencias y límites para fase 2.

## Contratos precisos

- Sesión general: autenticación efectiva y al menos identidad operativa positiva de módulo en Session (GA_IDUSUARIOGESTION, ID_USUARIO_DOCUARCHI, Id_Usuario_Workflow, RA_ID_USUARIO); 2FA incompleto no concede actividad. La regla no carga permisos ni conexiones y no materializa usuarios. Verificar compatibilidad de tipos/representaciones existentes con fixtures.
- Handler: conservar 200 con active:true, 401 con active:false y redirección Forms suprimida, 503 de indisponibilidad sin tratar su active:false como autenticación perdida. No agregar consultas ni cambiar EnableSession global.
- SII: concretar en implementación el código de sesión autenticada perdida como SESSION_AUTHENTICATION_REQUIRED, presentado con mensaje y significado seguros; 401 y DTO estructurado antes de Compose. Preservar identificadores de correlación/intención disponibles. Los diagnósticos actuales SESSION_WORKFLOW_*/SESSION_TASK_UNAVAILABLE describen contexto y no se clasifican por mero prefijo SESSION_. Permiso sigue 403 cuando corresponda al contrato; no se relajan gates ni se limpian intenciones.
- Cliente: mismo componente por host, 60000 ms nominales, una petición en vuelo, validación inmediata agrupada al regresar. El puente del iframe invoca a su host de la misma aplicación sin almacenar credenciales ni reconstruir contexto. No hay líder, testigo o servicio en segundo plano.
- Error entre sondeos: la operación valida en servidor; el cliente no necesita un segundo heartbeat previo para autorizarla. La sesión perdida se avisa inmediatamente. El sondeo no sustituye ninguna autorización de negocio.
- Logout explícito: invalidar ticket y Session conservando auditoría; propagación acotada de aviso entre ventanas, sin transportar identidad privada. Cerrar pestaña sólo detiene su ciclo.

## Ventanas y cobertura

Principal -> iframe Workflow -> visores/modales/SII: una renovación del principal.
Principal -> window.open -> WebFormContenedorPageWF -> iframe consulta/reportes: ciclo propio del segundo contenedor.
Cerrar principal destruye sus iframes; el segundo contenedor abierto conserva su ciclo, sin prometer operaciones o recarga sin opener. La ventana radicador/WebFormContendorPage.aspx continúa dependiendo del origen y de la tarea; no toma renovación. Reportes de Gestión/RUES y el resto de módulos se incorporan en DOC-138.

Inventariar entradas directas autenticadas soportadas antes de decidir el registro excepcional del componente cuando se abran como ventana superior. No incorporar el script a visores públicos ni modificar masters de forma global.

## Riesgos y verificaciones

Session usa InProc local y el handler requiere acceso exclusivo: medir esperas sin concluir caducidad. Forms Authentication tiene vigencia separada: leer configuración efectiva, no cambiarla. Un temporizador no garantiza supervivencia ante suspensión/red prolongada/reciclaje. Se mantiene el coste nominal de N responsables por minuto, más regreso/reintentos; no se promete exclusión global.

La caracterización previa de Chromium usa documentos aislados y un callback contador, no IIS autenticado. Las pruebas E01–E09 futuras necesitan su ambiente/cuenta/efectos autorizados; los permisos históricos de otros DOC no los cubren.

## Migration Plan

Revisar diseño/spec y el plan activo de 34 tareas en tasks.md. Una futura implementación requiere instrucción explícita del usuario y se limitará a DOC-137. Compilar a salida aislada; conservar DLL activa y hashes protegidos. Registrar pruebas por capa, matriz CA/E y rollback por archivos. No publicar, desplegar o iniciar E2E autenticada por esta preparación.
