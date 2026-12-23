<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16 -->
## ADDED Requirements

### Requirement: RQ-01 Aislamiento del alcance y de las superficies protegidas
El sistema SHALL cumplir la decisión D-01: El cambio se limita a importación de carpetas de Gestión Documental, con ASP.NET Web Forms, VB.NET, ASMX/ASHX y JavaScript existente. ClassAlmacenamiento.vb, Web.config, conexiones globales, controles compartidos, SII y DOC-135 quedan fuera de edición.

#### Scenario: RQ-01 Recuperación prevista
- **WHEN** se aplica una recuperación
- **THEN** solo cambia el recurso autorizado de Gestión Documental y las superficies protegidas conservan sus hashes

#### Scenario: RQ-01 Límite y compatibilidad
- **WHEN** se consulta o intenta operar con otro usuario, empresa o destino
- **THEN** el servidor deniega sin publicar evidencia del recurso ajeno

### Requirement: RQ-02 Preparación con referencia persistida y selección local explícita
El sistema SHALL cumplir la decisión D-02: Conservar la continuación segmentada en la misma ventana y la consulta de preparación persistida. Después de recargar, comunicar cuándo se necesita una nueva revisión y reseleccionar originales; no fingir reanudación del inventario local perdido. Una preparación sellada con lote lleva al lote existente.

#### Scenario: RQ-02 Recuperación prevista
- **WHEN** una preparación pierde una respuesta y la ventana conserva inventario
- **THEN** consulta la misma preparación antes de ofrecer continuación explícita

#### Scenario: RQ-02 Límite y compatibilidad
- **WHEN** se recarga la ventana y se perdió la selección local
- **THEN** informa si debe preparar otra revisión y nunca envía PDF ni confirma por consultar

### Requirement: RQ-03 Resolución explícita de confirmación sin duplicar lotes
El sistema SHALL cumplir la decisión D-03: La consulta positiva recupera el lote. Para una respuesta negativa se obtendrá una decisión consistente bajo la misma serialización por plan que ConfirmarPlan: reintentar el mismo plan revisable con revisión/huella verificadas, preparar una nueva revisión si está vencido sin lote, o mantener diagnóstico si no hay prueba suficiente. confirmada=false aislado no autoriza un reinicio. No crear un segundo lote.

#### Scenario: RQ-03 Recuperación prevista
- **WHEN** la confirmación se guardó pero su respuesta se perdió
- **THEN** ConsultarConfirmacionLote devuelve el lote y el cliente no vuelve a preparar ni confirmar

#### Scenario: RQ-03 Límite y compatibilidad
- **WHEN** el servidor acredita un plan revisable sin lote mientras otra confirmación puede competir
- **THEN** un reintento explícito usa el mismo plan y la transacción devuelve como máximo un lote

### Requirement: RQ-04 Recepción clasificada con exclusión y reclamación vigente
El sistema SHALL cumplir la decisión D-04: Separar estado de recepción y efecto documental. Clasificar completo verificable, parcial, ausente, escritor activo, rechazo conocido y evidencia insuficiente. Una comprobación negativa exige exclusión física y validación fresca de intento/token/revisiones; nunca depende de edad o timeout. El nuevo receptor comprobará la vigencia de su reclamación dentro de la exclusión y antes de escribir. No esperar una exclusión física reteniendo una transacción de base de datos.

#### Scenario: RQ-04 Recuperación prevista
- **WHEN** un receptor conserva o espera la exclusión del temporal
- **THEN** la recuperación no cierra una escritura activa y una reclamación invalidada no puede escribir después

#### Scenario: RQ-04 Límite y compatibilidad
- **WHEN** falta el temporal pero no se acredita el protocolo del escritor histórico
- **THEN** se conserva el intento y se ofrece diagnóstico sin declarar ausencia de efectos

### Requirement: RQ-05 Verificación de PDF recibido sin repetir transferencia
El sistema SHALL cumplir la decisión D-05: Conectar la verificación de recepción a un endpoint específico reutilizando las validaciones de ReconciliarRecepcion y ConfirmarRecepcion. El servidor obtiene la identidad del intento, sin pedir token privado al navegador. Confirmar un completo exige contenido, bytes, formato y pertenencia; un commit previo con respuesta perdida devuelve el resultado existente.

#### Scenario: RQ-05 Recuperación prevista
- **WHEN** la recepción está INCIERTO y el efecto NO_INICIADO con un completo verificable
- **THEN** la acción de recepción confirma el mismo intento y permite continuar con las fases siguientes

#### Scenario: RQ-05 Límite y compatibilidad
- **WHEN** la confirmación ya quedó persistida y se repite la solicitud de recuperación
- **THEN** devuelve la misma recepción sin otra escritura ni otro intento

### Requirement: RQ-06 Cierre acreditado y reenvío explícito de recepción
El sistema SHALL cumplir la decisión D-06: Cerrar solo una recepción acreditada sin completo confirmado, sin invocación documental y sin escritor capaz de continuar. La exclusión y el control de reclamación de D-04 deben mantenerse hasta el commit del cierre. Persistir auditoría y resultado idempotente, finalizar el intento anterior y liberar su referencia. Conservar parciales como evidencia y no reenviar por cerrar. La interfaz permite reselección de un rechazo conocido elegible, sin convertir el tipo de rechazo en permiso universal. Los históricos sin prueba del protocolo permanecen asistidos.

#### Scenario: RQ-06 Recuperación prevista
- **WHEN** se acredita un intento sin efectos y se confirma su cierre
- **THEN** se audita el intento, se conserva evidencia y no se envía ningún PDF hasta una acción posterior

#### Scenario: RQ-06 Límite y compatibilidad
- **WHEN** un rechazo conocido es elegible para reenviar y el usuario reselecciona el original
- **THEN** se validan identidad/metadatos y se crea una nueva reclamación sin reutilizar la cerrada

### Requirement: RQ-07 Recuperación de creación sin duplicar expediente
El sistema SHALL cumplir la decisión D-07: Reutilizar RetomarCreacion exclusivamente para una reserva sin inicio acreditado y ReconciliarIntento para una creación incierta con identidad verificable. Conservar el expediente confirmado. Si no quedaron IDs suficientes o la invocación sigue indeterminada, mostrar la causa y las referencias para resolución asistida; no crear otro expediente ni buscar por nombre para declarar equivalencia.

#### Scenario: RQ-07 Recuperación prevista
- **WHEN** una reserva de creación es retomable según el diario y las revisiones actuales
- **THEN** RetomarCreacion conserva la identidad del intento y revalida originales y permisos

#### Scenario: RQ-07 Límite y compatibilidad
- **WHEN** una creación incierta carece de identificadores verificables
- **THEN** muestra resolución asistida y no vuelve a invocar al creador

#### Scenario: RQ-07 Consulta de creación sin efectos
- **WHEN** se consulta un intento autorizado de creación en una carpeta con revisión vigente
- **THEN** se distingue identidad observada verificable, confirmación persistida, reserva estructural sin inicio o evidencia insuficiente sin invocar creador, verificador ni checkpoint

#### Scenario: RQ-07 Reserva sin inicio no concede reclamación por consulta
- **WHEN** la lectura encuentra una reserva estructural sin inicio
- **THEN** solicita actualizar el lote y mantiene la elegibilidad auditada y la reclamación transaccional existentes de RetomarCreacion como autoridades separadas

#### Scenario: RQ-07 Cliente con servidor anterior
- **WHEN** la consulta del lote no anuncia recuperacionCreacionVersion=1
- **THEN** el cliente conserva las acciones anteriores sin emitir ConsultarRecuperacionCreacion

### Requirement: RQ-08 Reevaluación verificable de materialización rechazada
El sistema SHALL cumplir la decisión D-08: Agregar una reevaluación explícita para el rechazo conocido VALORES_INCOMPATIBLES, con recepción confirmada, expediente vigente, sin valores efectivos fijados y sin historia de inicio documental. Resolver las reglas del snapshot fuera de la transacción; persistir éxito o nuevo rechazo mediante comparación de revisiones y auditoría idempotente. El éxito fija valores y deja NO_INICIADO; no almacena. No habilitar edición genérica de campos ni cambiar el perfil confirmado.

#### Scenario: RQ-08 Recuperación prevista
- **WHEN** se solicita reevaluar un rechazo de valores elegible y las dependencias ya son válidas
- **THEN** fija un conjunto completo, conserva PDF/expediente y permite solicitar almacenamiento por separado

#### Scenario: RQ-08 Límite y compatibilidad
- **WHEN** el archivo tiene otro rechazo, intento documental o valores ya fijados
- **THEN** rechaza la transición o devuelve el resultado idempotente sin recalcular lo confirmado

#### Scenario: RQ-08 Resultado auditado sin repetir proveedor
- **WHEN** se repite una solicitud de reevaluación cuyo resultado ya fue confirmado
- **THEN** el repositorio devuelve el mismo resultado por clave, contexto y recurso sin nueva consulta al proveedor ni otro evento

#### Scenario: RQ-08 Respuesta perdida en el cliente
- **WHEN** la reevaluación no devuelve una respuesta confirmable
- **THEN** el cliente conserva solo referencias y consulta el resultado antes de permitir otra decisión sin repetir la reevaluación ni almacenar documentos

#### Scenario: RQ-08 Nuevo rechazo de valores
- **WHEN** el proveedor sigue sin resolver todas las dependencias de los índices
- **THEN** se persiste el rechazo auditado conservando recepción y expediente sin fijar un conjunto parcial

### Requirement: RQ-09 Acciones documentales congruentes con la evidencia V2
El sistema SHALL cumplir la decisión D-09: Reutilizar las capacidades actuales y distinguir reserva sin inicio, PREPARADO, AUTORIZADO sin retorno, RETORNO_OBSERVADO e INCIERTO con identidad. Ampliar la consulta de capacidades y el cliente para confirmar un retorno observado cuando lo acredita RecuperarDocumentoV2; no pasar ese resultado por la rama de cierre PREPARADO. AUTORIZADO sin retorno conserva diagnóstico y bloqueo. La restauración de metadatos mantiene su alcance actual y no reemplaza un PDF.

#### Scenario: RQ-09 Recuperación prevista
- **WHEN** el servidor acredita RETORNO_OBSERVADO con documento e inventario válidos
- **THEN** la acción de recuperación confirma esos IDs sin llamar de nuevo al almacenador

#### Scenario: RQ-09 Límite y compatibilidad
- **WHEN** solo consta AUTORIZADO sin retorno fiable
- **THEN** no ofrece cierre sin invocación ni un nuevo guardado

#### Scenario: RQ-09 Consulta del resultado positivo tras respuesta perdida
- **WHEN** la recuperación confirmó el documento pero el cliente perdió el acuse o la lectura posterior
- **THEN** conserva referencias del mismo intento y consulta su auditoría sin volver a ejecutar el guardado

#### Scenario: RQ-09 Compatibilidad del resultado discriminado
- **WHEN** el resultado de recuperación contiene documento e inventario confirmados
- **THEN** el cliente lo representa como documento aunque hubiera solicitado cerrar una reserva y no exige el resultado negativo de PREPARADO

### Requirement: RQ-10 Cierre recuperable sin cambiar resultados anteriores
El sistema SHALL cumplir la decisión D-10: Conservar VerificarCerrarLote y ConsultarResultadoCierreLote, sus límites y auditoría. El cierre se ofrece solo cuando no hay intentos activos y los documentos son verificables. Una respuesta perdida se consulta por la misma clave; si no existe cierre confirmado, se refresca antes de otra decisión. No convertir recursos pendientes en completados para cerrar.

#### Scenario: RQ-10 Recuperación prevista
- **WHEN** el commit de cierre quedó confirmado y su respuesta se pierde
- **THEN** la consulta por clave recupera el cierre sin volver a ejecutar la verificación

#### Scenario: RQ-10 Límite y compatibilidad
- **WHEN** faltan documentos confirmados o se alcanza el límite de verificación
- **THEN** conserva el lote e identifica el recurso o límite que impide cerrar

### Requirement: RQ-11 Diagnóstico correlacionado sin perder el origen técnico
El sistema SHALL cumplir la decisión D-11: Conservar la excepción original en la cadena interna y registrar tipo, HResult/código nativo permitido, punto de fallo y correlación en un canal privado del módulo. Distinguir directorio, apertura, escritura, validación, renombrado y checkpoint. El canal no depende de que exista un listener de Trace y su fallo no cambia el negocio. La UI recibe código, significado y referencia, sin rutas privadas, SQL ni credenciales. La evidencia pública histórica no se reescribe.

#### Scenario: RQ-11 Recuperación prevista
- **WHEN** fallan permisos, espacio, escritura o renombrado del temporal
- **THEN** el diagnóstico privado distingue operación y excepción original con la misma referencia pública

#### Scenario: RQ-11 Límite y compatibilidad
- **WHEN** el canal de diagnóstico no puede escribir o el error incluye datos sensibles
- **THEN** no cambia estados del negocio y la respuesta pública no filtra esos datos

### Requirement: RQ-12 Interfaz de recuperación explícita y contextual
El sistema SHALL cumplir la decisión D-12: Las acciones se calculan con el estado de la fase, las capacidades devueltas y revisiones actuales, no con una lista global de botones. Consultar, verificar, cerrar, reenviar y continuar son decisiones diferentes. Bloquear doble envío mientras se espera respuesta; después de recargar se consultan referencias, nunca una cola ejecutable. Mantener accesibilidad, foco y diseño responsive del modal existente.

#### Scenario: RQ-12 Recuperación prevista
- **WHEN** el usuario consulta, recarga o hace doble clic en una acción de recuperación
- **THEN** la consulta no ejecuta efectos y solo se admite una solicitud de mutación en vuelo

#### Scenario: RQ-12 Límite y compatibilidad
- **WHEN** la fase conserva incertidumbre o cambian sus revisiones
- **THEN** no habilita almacenamiento por un resultado local antiguo y conserva una explicación accionable

### Requirement: RQ-13 Continuidad de recursos seguros preservando pendientes
El sistema SHALL cumplir la decisión D-13: Reutilizar ConsultarContinuidadSegura y ContinuarPendientesSeguros únicamente en los estados ya acreditados por el servidor. Continuar otros recursos conserva sin resolver el recurso afectado y respeta la exclusión de escritores. Una recepción incierta no se declara recuperada porque otros documentos avanzan. Reanudar una pausa no procesa por sí mismo una cola.

#### Scenario: RQ-13 Recuperación prevista
- **WHEN** se autoriza continuar otros recursos elegibles
- **THEN** solo avanzan los autorizados y el archivo excluido conserva estado y referencias

#### Scenario: RQ-13 Límite y compatibilidad
- **WHEN** existe un escritor vivo o cambió la observación de continuidad
- **THEN** el servidor rechaza sin reanudar ni modificar los recursos excluidos

### Requirement: RQ-14 Evidencia de recuperación y ausencia de duplicados
El sistema SHALL cumplir la decisión D-14: Separar pruebas unitarias, integración con almacenamiento/SQL aislados, navegador simulado y E2E autenticada. Probar cortes antes/después de escribir/commit, concurrencia, respuesta perdida, recarga y denegaciones. Las 87 pruebas simuladas y siete comprobaciones anteriores son línea base, no aceptación de código nuevo. E2E real solo con ambiente y cuenta autorizados; el cierre exige evidencia real, no un PASS ficticio.

#### Scenario: RQ-14 Recuperación prevista
- **WHEN** se prueba una respuesta perdida después de persistir
- **THEN** el resultado se recupera y el contador de invocaciones y documentos no aumenta

#### Scenario: RQ-14 Límite y compatibilidad
- **WHEN** solo existen pruebas simuladas o falta autorización para la E2E real
- **THEN** la evidencia identifica su nivel y no declara aceptación integral

### Requirement: RQ-15 Entrega verificable y compatibilidad de despliegue
El sistema SHALL cumplir la decisión D-15: Publicar cliente, endpoints y receptor con control de reclamación como un conjunto compatible. El drenaje de solicitudes antiguas y la identificación del protocolo son condiciones de recuperación negativa, no un timeout implícito. No ejecutar despliegue sin autorización. Actualizar el flujo final desde el código y documentar rollback que preserve intentos/evidencia; si el runtime anterior no comprende nuevas transiciones, no usarlo para procesarlas.

#### Scenario: RQ-15 Recuperación prevista
- **WHEN** se prepara el paquete de actualización
- **THEN** incluye los mismos contratos/activos y acredita que ClassAlmacenamiento.vb y configuración global no cambiaron

#### Scenario: RQ-15 Límite y compatibilidad
- **WHEN** se necesita revertir tras crear evidencia del nuevo protocolo
- **THEN** se conservan registros y se impiden operaciones que el runtime anterior no puede interpretar

### Requirement: RQ-16 Operaciones auditadas y compatibles con el control existente
El sistema SHALL cumplir la decisión D-16: Reutilizar ra_integracion_plan, lote, raiz, archivo, intento, evento y diagnostico. Las recuperaciones escriben mediante repositorio, parámetros y transacciones cortas; comparan contexto, intento/token y revisiones. Un resultado ya persistido se devuelve por clave y recurso; una clave reutilizada con otra decisión se rechaza. No se requiere DDL ni tablas de respaldo en este diseño; no usar funciones JSON o sintaxis de versiones nuevas de MySQL.

#### Scenario: RQ-16 Recuperación prevista
- **WHEN** se repite una recuperación cuya transacción ya se confirmó
- **THEN** devuelve su resultado histórico sin otro evento de negocio ni otra ejecución

#### Scenario: RQ-16 Límite y compatibilidad
- **WHEN** cambian revisión, contexto o el contenido de una clave ya utilizada
- **THEN** rechaza el conflicto y no libera el intento

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.
