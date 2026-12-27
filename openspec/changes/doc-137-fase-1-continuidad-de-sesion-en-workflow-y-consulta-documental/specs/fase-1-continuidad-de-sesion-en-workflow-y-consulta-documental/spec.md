<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
## Purpose

Mantener la continuidad de la sesión autenticada durante el estudio documental en Workflow y consulta de documentos, y comunicar su pérdida al operar sin repetir importaciones de SII ni ampliar permisos.

## ADDED Requirements

### Requirement: RQ-01 - Sesión general válida desde autenticación y las identidades reales de módulo, sin SQL ni reconstrucción

El sistema SHALL cumplir D-01: Los cuatro módulos legítimos son aceptados y anonimato/2FA incompleto rechazados.

#### Scenario: Identidad directa válida RQ-01
- **WHEN** un usuario ya autenticado tiene en Session una identidad operativa válida de Gestión, Docuarchi, Workflow o Radicación
- **THEN** el control general reconoce la sesión sin exigir una relación opcional con otro módulo ni consultar SQL

#### Scenario: Autenticación o segundo factor incompletos RQ-01
- **WHEN** el contexto es anónimo, carece de identidad válida o sólo está preautenticado con 2FA sin finalizar
- **THEN** el control no concede una sesión operativa ni crea identidad/permisos

### Requirement: RQ-02 - Renovación HTTP única y compatible; 401, 403 y 503 tienen significados distintos

El sistema SHALL cumplir D-02: Se conserva active y YES/FALSE legacy; indisponibilidad no se convierte en caducidad.

#### Scenario: Estados HTTP del handler RQ-02
- **WHEN** se consulta el handler con sesión válida, perdida o dependencia interna indisponible, respectivamente
- **THEN** se conservan los contratos 200/active:true, 401/active:false sin HTML de login y 503 de indisponibilidad, sin reinterpretar el último como logout

#### Scenario: Consumidor legacy no migrado RQ-02
- **WHEN** un consumidor existente usa web_service_validate_sesion_active
- **THEN** se preservan firma y respuestas YES/FALSE según su contrato; la incorporación no elimina el servicio ni habilita otro heartbeat periódico en un host migrado

### Requirement: RQ-03 - Un ciclo nominal de 60000 ms por contenedor superior; iframes delegan y no existe testigo

El sistema SHALL cumplir D-03: Un contenedor tiene un timer y control en vuelo como máximo; N contenedores permiten N ciclos.

#### Scenario: Contenedores y páginas alojadas RQ-03
- **WHEN** están abiertos dos contenedores superiores incorporados, cada uno con varios iframes/modales
- **THEN** cada contenedor tiene como máximo un timer periódico y una petición de control en curso; sus páginas alojadas no agregan renovaciones y no existe testigo global

#### Scenario: Solicitud de control pendiente RQ-03
- **WHEN** llega otro disparo del temporizador o varios eventos de regreso antes de finalizar el control anterior
- **THEN** se agrupan/posponen las comprobaciones sin solapar otra solicitud local ni repetir una operación de negocio

### Requirement: RQ-04 - Recuperar red, foco y bfcache sin logout supuesto ni ráfagas

El sistema SHALL cumplir D-04: Status 0/503 seguido de active=true conserva sesión y documento; pageshow reanuda una sola vez.

#### Scenario: Red recuperada con sesión válida RQ-04
- **WHEN** un fallo status 0 o HTTP503 es seguido de una comprobación 200/active:true
- **THEN** se mantiene el documento y la sesión, sin afirmar reciclaje IIS ni forzar reautenticación

#### Scenario: Regreso desde bfcache o segundo plano RQ-04
- **WHEN** pageshow, foco, visibilidad u online reactivan un contenedor incorporado
- **THEN** el ciclo se reanuda una sola vez y se comprueba la sesión; HTTP403 mantiene su significado de permiso

### Requirement: RQ-05 - Conservar el ciclo real de ventanas y sustituir sólo sondeos de sesión migrados

El sistema SHALL cumplir D-05: Cambiar de opción no detiene el control; cerrar padre destruye iframe; respuesta conserva sus guardas.

#### Scenario: Cambio de opción del menú RQ-05
- **WHEN** el contenedor principal cambia desde inicio a Workflow u otra página alojada
- **THEN** el ciclo común del host permanece activo, sin que detener contadores del inicio lo cancele ni la página hija cree otro

#### Scenario: Cierre de padre y ventana dependiente RQ-05
- **WHEN** se cierra un contenedor y la ventana de respuesta pierde acceso a su origen según las guardas existentes
- **THEN** desaparecen los iframes de ese contenedor y la respuesta conserva su cierre/dependencia; otro contenedor independiente ya abierto mantiene su ciclo sin relevo

### Requirement: RQ-06 - Rechazar inmediatamente sesión perdida en los ocho métodos SII y preservar error estructurado

El sistema SHALL cumplir D-06: Una operación entre sondeos recibe rechazo conocido antes de composición y lo presenta sin esperar otro minuto.

#### Scenario: Operación antes del siguiente minuto RQ-06
- **WHEN** se perdió realmente la sesión y se solicita uno de los ocho métodos SII antes del próximo sondeo
- **THEN** el servidor rechaza antes de provider/Compose con código conocido y referencias disponibles; la UI muestra el aviso inmediatamente

#### Scenario: Diagnóstico de capacidades preservado RQ-06
- **WHEN** ResolveCapabilities devuelve un rechazo estructurado conocido
- **THEN** el adaptador y API conservan código, mensaje, significado y correlación en lugar de reemplazarlos por SII_CONTEXT_NOT_ALLOWED o IMPORT_TRANSPORT_FAILED genéricos

### Requirement: RQ-07 - Separar contexto Workflow/tarea y permiso de la autenticación general

El sistema SHALL cumplir D-07: Sesión general válida con contexto insuficiente no provoca logout global; permisos y tarea se verifican por acción.

#### Scenario: Contexto parcial con autenticación válida RQ-07
- **WHEN** el control general es válido pero faltan contexto Workflow, tarea, ruta o permiso para una operación
- **THEN** se rechaza esa operación según su contrato y se mantiene la sesión general, sin clasificar por el mero prefijo SESSION_

#### Scenario: Identificadores no autorizados en petición RQ-07
- **WHEN** el navegador envía tarea/ruta/proveedor incompatibles con el contexto confiable del servidor
- **THEN** se conservan las guardas y el rechazo de autorización existente; el heartbeat no otorga permisos

#### Scenario: Código legacy de consulta con sesión general vigente RQ-07
- **GIVEN** el servidor de consulta devuelve HTTP 200 con GAB_QUERY_SESSION_EXPIRED por identidad o grupo Docuarchi insuficiente
- **WHEN** el responsable comprueba inmediatamente la sesión general y recibe active:true
- **THEN** se conserva el error específico de consulta sin expulsar al usuario de Workflow ni reconstruir permisos

#### Scenario: Código legacy de consulta con sesión general perdida RQ-07
- **WHEN** la verificación general provocada por GAB_QUERY_SESSION_EXPIRED devuelve HTTP 401
- **THEN** se activa el aviso común sin esperar el siguiente intervalo nominal; un HTTP 401 de la operación se presenta directamente

### Requirement: RQ-08 - Distinguir cierre de pestaña y logout; invalidar ticket y Session sólo al cierre explícito

El sistema SHALL cumplir D-08: Cerrar pestaña no hace logout; cierre explícito detiene las ventanas incorporadas y no resucita identidad.

#### Scenario: Cerrar pestaña RQ-08
- **WHEN** el usuario cierra una pestaña contenedora mientras otra permanece abierta
- **THEN** se detiene sólo su ciclo y desaparecen sus iframes, sin ejecutar logout global

#### Scenario: Cerrar sesión explícitamente RQ-08
- **WHEN** el usuario ejecuta el logout de una superficie incorporada, incluso con un error de auditoría
- **THEN** se invalidan ticket y Session y se notifica el cierre a las ventanas participantes sin transmitir credenciales ni reconstruir identidad

### Requirement: RQ-09 - Conservar referencias de operaciones inciertas y consultar antes de permitir repetición

El sistema SHALL cumplir D-09: Reconexión o reautenticación nunca invoca Execute automáticamente; la referencia de intención se conserva.

#### Scenario: Resultado de importación incierto RQ-09
- **WHEN** se pierde respuesta o sesión después de que una importación pudo comenzar
- **THEN** se conservan las referencias mínimas de intención/correlación y no se interpreta el fallo como reversión de documentos

#### Scenario: Retorno después de autenticación RQ-09
- **WHEN** el usuario reingresa y vuelve a una intención existente
- **THEN** se revalidan permisos y se consulta el estado autoritativo antes de ofrecer repetición; reconectar o abrir el modal no vuelve a ejecutar Execute automáticamente

### Requirement: RQ-10 - Preservar configuración, almacenamiento y política efectiva; medir coste y bloqueos

El sistema SHALL cumplir D-10: No hay modificación de writer/configuración/tablas ni nuevas consultas en heartbeat; se acredita tráfico por contenedor.

#### Scenario: Protecciones de código y política RQ-10
- **WHEN** se prepara o valida el cambio de continuidad
- **THEN** writer, tablas, configuración global, Session provider, lectura ReadOnly y DLL activa permanecen bajo sus límites; la compilación candidata usa salida aislada

#### Scenario: Medición por contenedor RQ-10
- **WHEN** se observan N responsables superiores activos sin fallos de transporte
- **THEN** la referencia nominal es aproximadamente N renovaciones por minuto, separando verificaciones de regreso, reintentos y negocio; no se declara deduplicación global o logout por espera de Session

### Requirement: RQ-11 - Validar por capas sin confundir simulación con E2E autenticada

El sistema SHALL cumplir D-11: Unitarias, compilación aislada y navegador real tienen resultados separados; la autorización de cuenta/efectos es propia.

#### Scenario: Evidencia por capa RQ-11
- **WHEN** se documentan pruebas unitarias, compiladas, navegador aislado y E2E autenticada
- **THEN** cada resultado identifica su capa, ambiente, duración y límites; una simulación no acredita sesión IIS o continuidad de horas

#### Scenario: Autorización de E2E RQ-11
- **WHEN** falta una autorización específica de ambiente/cuenta/efectos de un escenario real
- **THEN** se prepara el escenario revisable y se conserva el bloqueo; no se reutilizan ventanas consumidas, credenciales ni permisos de otro DOC

### Requirement: RQ-12 - Entregar cobertura y reversión propias sin reabrir DOC-135/136 o incorporar DOC-138

El sistema SHALL cumplir D-12: El cambio queda acotado a fase 1, con flujo real, referencias y límites para fase 2.

#### Scenario: Traspaso de fase 1 RQ-12
- **WHEN** se entrega el plan o, mediante una instrucción posterior, resultados de DOC-137
- **THEN** se documentan rutas cubiertas/excluidas, contratos reales, flujo técnico y límites para DOC-138 sin implementar esa segunda fase

#### Scenario: Reversión del cambio propio RQ-12
- **WHEN** se prepara el rollback documental o una futura reversión de archivos autorizada
- **THEN** se conserva evidencia histórica, auditoría, documentos e intenciones y no se reabren artefactos archivados de DOC-135/DOC-136

### Requirement: Operación después de la última renovación

El sistema SHALL rechazar una sesión ya perdida al ejecutar la operación sin esperar al próximo minuto y sin componer escrituras SII. Origen: D-06, RQ-06.

#### Scenario: Caducidad entre dos sondeos
- **GIVEN** un contenedor recibió active:true y después perdió realmente su sesión
- **WHEN** el usuario solicita cualquiera de las ocho operaciones SII antes del siguiente sondeo
- **THEN** el servidor devuelve rechazo de sesión conocido antes de Compose y la UI activa el aviso inmediatamente

#### Scenario: Respuesta perdida con importación iniciada
- **WHEN** una importación pudo ejecutarse antes de perder sesión o transporte
- **THEN** se conserva su IntentId y se consulta estado después del ingreso; nunca se repite Execute automáticamente (D-09, RQ-09)

### Requirement: Ciclo real de contenedores

El sistema SHALL mantener renovación por contenedor superior, sin testigo global. Origen: D-03, RQ-03; D-05, RQ-05.

#### Scenario: Padre cerrado e iframe dependiente
- **WHEN** se cierra el contenedor principal
- **THEN** sus iframes desaparecen y no se intenta transferirles un temporizador

#### Scenario: Consulta independiente abierta
- **WHEN** se cierra el principal dejando abierto el contenedor independiente de consulta
- **THEN** éste conserva su ciclo ya activo sin relevo, sin exigir operaciones dependientes del origen

#### Scenario: Respuesta dependiente del origen
- **WHEN** el control de la ventana de respuesta pierde acceso al origen según sus guardas existentes
- **THEN** mantiene su cierre/dependencia y no asume responsabilidad de renovación
