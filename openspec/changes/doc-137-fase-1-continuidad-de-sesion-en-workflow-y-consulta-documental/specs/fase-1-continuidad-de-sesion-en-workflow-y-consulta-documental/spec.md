## ADDED Requirements

### Requirement: RQ-01 - Sesión general válida desde autenticación y las identidades reales de módulo, sin SQL ni reconstrucción

El sistema SHALL cumplir D-01: Los cuatro módulos legítimos son aceptados y anonimato/2FA incompleto rechazados.

#### Scenario: Contrato principal RQ-01
- **WHEN** se ejecuta el recorrido de D-01 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-01
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-01 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-02 - Renovación HTTP única y compatible; 401, 403 y 503 tienen significados distintos

El sistema SHALL cumplir D-02: Se conserva active y YES/FALSE legacy; indisponibilidad no se convierte en caducidad.

#### Scenario: Contrato principal RQ-02
- **WHEN** se ejecuta el recorrido de D-02 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-02
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-02 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-03 - Un ciclo nominal de 60000 ms por contenedor superior; iframes delegan y no existe testigo

El sistema SHALL cumplir D-03: Un contenedor tiene un timer y control en vuelo como máximo; N contenedores permiten N ciclos.

#### Scenario: Contrato principal RQ-03
- **WHEN** se ejecuta el recorrido de D-03 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-03
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-03 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-04 - Recuperar red, foco y bfcache sin logout supuesto ni ráfagas

El sistema SHALL cumplir D-04: Status 0/503 seguido de active=true conserva sesión y documento; pageshow reanuda una sola vez.

#### Scenario: Contrato principal RQ-04
- **WHEN** se ejecuta el recorrido de D-04 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-04
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-04 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-05 - Conservar el ciclo real de ventanas y sustituir sólo sondeos de sesión migrados

El sistema SHALL cumplir D-05: Cambiar de opción no detiene el control; cerrar padre destruye iframe; respuesta conserva sus guardas.

#### Scenario: Contrato principal RQ-05
- **WHEN** se ejecuta el recorrido de D-05 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-05
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-05 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-06 - Rechazar inmediatamente sesión perdida en los ocho métodos SII y preservar error estructurado

El sistema SHALL cumplir D-06: Una operación entre sondeos recibe rechazo conocido antes de composición y lo presenta sin esperar otro minuto.

#### Scenario: Contrato principal RQ-06
- **WHEN** se ejecuta el recorrido de D-06 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-06
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-06 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-07 - Separar contexto Workflow/tarea y permiso de la autenticación general

El sistema SHALL cumplir D-07: Sesión general válida con contexto insuficiente no provoca logout global; permisos y tarea se verifican por acción.

#### Scenario: Contrato principal RQ-07
- **WHEN** se ejecuta el recorrido de D-07 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-07
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-07 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-08 - Distinguir cierre de pestaña y logout; invalidar ticket y Session sólo al cierre explícito

El sistema SHALL cumplir D-08: Cerrar pestaña no hace logout; cierre explícito detiene las ventanas incorporadas y no resucita identidad.

#### Scenario: Contrato principal RQ-08
- **WHEN** se ejecuta el recorrido de D-08 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-08
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-08 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-09 - Conservar referencias de operaciones inciertas y consultar antes de permitir repetición

El sistema SHALL cumplir D-09: Reconexión o reautenticación nunca invoca Execute automáticamente; la referencia de intención se conserva.

#### Scenario: Contrato principal RQ-09
- **WHEN** se ejecuta el recorrido de D-09 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-09
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-09 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-10 - Preservar configuración, almacenamiento y política efectiva; medir coste y bloqueos

El sistema SHALL cumplir D-10: No hay modificación de writer/configuración/tablas ni nuevas consultas en heartbeat; se acredita tráfico por contenedor.

#### Scenario: Contrato principal RQ-10
- **WHEN** se ejecuta el recorrido de D-10 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-10
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-10 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-11 - Validar por capas sin confundir simulación con E2E autenticada

El sistema SHALL cumplir D-11: Unitarias, compilación aislada y navegador real tienen resultados separados; la autorización de cuenta/efectos es propia.

#### Scenario: Contrato principal RQ-11
- **WHEN** se ejecuta el recorrido de D-11 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-11
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-11 y se registra por separado el rechazo o la exclusión

### Requirement: RQ-12 - Entregar cobertura y reversión propias sin reabrir DOC-135/136 o incorporar DOC-138

El sistema SHALL cumplir D-12: El cambio queda acotado a fase 1, con flujo real, referencias y límites para fase 2.

#### Scenario: Contrato principal RQ-12
- **WHEN** se ejecuta el recorrido de D-12 con sus precondiciones legítimas
- **THEN** se observa el resultado definido sin alterar la autorización de negocio

#### Scenario: Regresión RQ-12
- **WHEN** se presenta su camino alternativo o un consumidor legacy no incorporado
- **THEN** se conservan los límites de D-12 y se registra por separado el rechazo o la exclusión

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
