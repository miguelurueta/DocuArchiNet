# Importar sellos: consulta, errores y vigencia de resultados

## Purpose

Definir la consulta segura de sellos SII, la clasificacion de resultados y errores, la renovacion acotada del token y la pertenencia de cada respuesta a su contexto vigente, preservando los contratos y la aceptacion verificable.

## Requirements

### Requirement: RQ-01 — Clasificación estricta de respuestas de sellos

El sistema SHALL cumplir D-01: Clasificar código, mensaje aprobado y estructura en una frontera compartida; distinguir vacío válido de rechazo, contrato inválido y sello faltante/ambiguo.

#### Scenario: Respuesta conocida sin resultados
- **WHEN** SII devuelve 9999, el mensaje aprobado y un array inscripciones vacío
- **THEN** el listado queda vacío e informativo, sin crear intención ni habilitar importación

#### Scenario: Éxito vacío y éxito con documentos
- **WHEN** SII devuelve 0000, mensaje vacío y un array válido con cero, una o varias inscripciones
- **THEN** se devuelve vacío válido o una fila por sello 505 único; los soportes 518 y 519 se excluyen

#### Scenario: Otro rechazo o contrato contradictorio
- **WHEN** 9999 trae otro mensaje, o faltan campos, o inscripciones no es un array, o hay datos junto al rechazo conocido
- **THEN** se conserva un error explícito y nunca se declara ausencia de inscripciones

#### Scenario: Sello ausente o ambiguo
- **WHEN** una inscripción tiene cero o varios anexos 505
- **THEN** se informa falta o ambigüedad sin elegir una imagen silenciosamente

### Requirement: RQ-02 — Renovación de token exclusiva del listado y con límite

El sistema SHALL cumplir D-02: Renovar una sola vez tras 9998 al listar sellos, con un máximo de dos tokens y dos consultas, cancelación y presupuesto total acotado.

#### Scenario: Token vencido recuperado
- **WHEN** la primera consulta devuelve 9998 y la segunda devuelve 0000
- **THEN** existen exactamente dos obtenciones de token y dos consultas con la misma correlación, y se presenta el resultado vigente

#### Scenario: Renovación agotada
- **WHEN** la renovación falla o la segunda consulta vuelve a devolver 9998
- **THEN** termina el listado con mensaje funcional y referencia; no existe una tercera petición de token o consulta

#### Scenario: Sin renovación innecesaria
- **WHEN** el resultado es válido vacío/con datos, otro rechazo, fallo inicial del token o cancelación
- **THEN** no hay renovación automática fuera del caso permitido; una operación normal consume un token y una consulta

#### Scenario: Deadline y ejecución protegida
- **WHEN** se agota el presupuesto común o se usa el helper desde descarga/ejecución
- **THEN** se detiene la consulta y no se repiten almacenamiento, expedientes, relaciones ni ejecución

### Requirement: RQ-03 — Contrato aditivo y mensajes públicos controlados

El sistema SHALL cumplir D-03: Conservar código, mensaje, correlación y retry flag hasta la UI; añadir MensajeVisible a QueryItemsResponseDto para resultados informativos.

#### Scenario: Mensaje y referencia conservados
- **WHEN** el ASMX devuelve error funcional con referencia y EsReintentable
- **THEN** mapper, adaptador, core y render preservan esos campos y muestran texto humano con referencia de soporte

#### Scenario: Consulta vacía explicada
- **WHEN** QueryItems confirma ausencia de inscripciones
- **THEN** la UI informa que SII no encontró inscripciones para el código de barras autorizado, sin prefijo de fallo ni botón de importar

#### Scenario: Compatibilidad de contrato
- **WHEN** un cliente anterior recibe el DTO extendido o una UI nueva recibe el contrato anterior
- **THEN** se conservan nombres/campos publicados, Items se serializa como array y existe fallback seguro

#### Scenario: Datos no confiables
- **WHEN** SII devuelve HTML, una URL firmada, tokens o texto libre no catalogado
- **THEN** no se expone ni ejecuta ese contenido y se usa el catálogo seguro

### Requirement: RQ-04 — Pertenencia de resultados a tarea y generación

El sistema SHALL cumplir D-04: Invalidar lista, recibo, selección y acciones al consultar/cerrar/cambiar contexto; ignorar respuestas y handlers de generaciones antiguas.

#### Scenario: Cambio de tarea con error
- **WHEN** A muestra tres sellos, se cierra y B devuelve error o vacío
- **THEN** desde el inicio de B no queda recibo, contador, fila, selección, catálogo o preview de A; solo B puede aportar resultados

#### Scenario: Reconsulta y respuesta tardía
- **WHEN** una consulta antigua termina después de una consulta nueva, o después de cerrar/reabrir
- **THEN** el callback antiguo se ignora y no altera el estado actual, aunque sea exitoso o sea un error

#### Scenario: Handler invalidado
- **WHEN** se invoca una referencia conservada a un botón o selección de una fila antigua
- **THEN** no se solicitan preview, preflight ni CreateImportIntent y no se habilita importar

#### Scenario: Documentos almacenados conservados
- **WHEN** se invalida una consulta del modal
- **THEN** la lista de documentos almacenados y su auditoría de negocio permanecen intactas

### Requirement: RQ-05 — Telemetría semántica y fallback seguro

El sistema SHALL cumplir D-05: Registrar resultado funcional y código SII original por llamada; si falla SQL, emitir diagnóstico alternativo seguro sin alterar ni repetir la consulta.

#### Scenario: Ausencia válida registrada
- **WHEN** la consulta conocida no encuentra inscripciones
- **THEN** queda registrada como consulta completada con motivo normalizado y código original; no se contabiliza como indisponibilidad

#### Scenario: Renovación y rechazo rastreables
- **WHEN** se producen intentos 9998 o un rechazo SII
- **THEN** cada llamada conserva operación, código original, causa interna, correlación y duración sin repetir el payload

#### Scenario: SQL y sink fallidos
- **WHEN** el recorder SQL falla y el sink alternativo también puede fallar
- **THEN** el usuario conserva el resultado funcional, no se repite HTTP y el sink funciona como mejor esfuerzo sin errores sensibles

#### Scenario: Diagnóstico sin secretos
- **WHEN** una dependencia emite una excepción con datos sensibles
- **THEN** se registra exclusivamente la categoría/número autorizado y la referencia; no el texto o cuerpo original

### Requirement: RQ-06 — Compatibilidad, seguridad y fronteras de alcance

El sistema SHALL cumplir D-06: Mantener autorizaciones, identidad externa, filtrado 505, ENLASE, almacenamiento y política de duplicados; cero SQL mutante o red real durante el refinamiento.

#### Scenario: Selección o proveedor manipulados
- **WHEN** cambia tarea, permiso, proveedor o referencia enviada por el cliente
- **THEN** se mantiene la autorización del servidor y no se consulta/importa con un contexto no válido

#### Scenario: Flujos vecinos
- **WHEN** se ejecutan consulta ENLASE, preview seguro, preflight, idempotencia y reconciliación
- **THEN** conservan contrato y efectos; preflight no llama SII y el listado no crea intenciones

#### Scenario: Almacenamiento protegido
- **WHEN** se compara el cambio DOC-134 con su base
- **THEN** ClassAlmacenamiento y endpoints legacy están sin modificaciones atribuibles al ticket, y ninguna lógica de duplicados fue ampliada

### Requirement: RQ-07 — Regresión y baseline sin falsos positivos

El sistema SHALL cumplir D-07: Exigir regresión completa, casos negativos y comportamiento compilado; registrar y resolver por evidencia los cuatro fallos históricos sin reescribir huellas para pasar.

#### Scenario: Baseline transparente
- **WHEN** la suite anterior ya tiene fallos
- **THEN** se informa cada fallo con SHA y causa observada, sin atribuirlo a DOC-134 ni declarar PASS global

#### Scenario: Cobertura negativa de la corrección
- **WHEN** se cambian clasificación, renovación, limpieza o propagación de mensajes
- **THEN** existen casos que fallan si 9999 desconocido pasa a vacío, hay tercer intento, se pierde referencia o se acepta contexto antiguo

#### Scenario: Regresión de salida
- **WHEN** se solicita validar o cerrar DOC-134
- **THEN** pasan suites nuevas y regresión completa sin skip; B-01 está resuelto por evidencia y no mediante debilitamiento de pruebas

### Requirement: RQ-08 — Integración y aceptación E2E con pruebas observables

El sistema SHALL cumplir D-08: Exigir integración compilada y 10 E2E con recorrido navegador-ASMX-cliente HTTP-stub, además de smoke real autorizado de lectura y controles SELECT.

#### Scenario: E2E del cambio de tarea
- **WHEN** se reproduce A con tres sellos, B fallida/vacía y callbacks antiguos desde la pantalla
- **THEN** capturas y aserciones prueban contexto correcto, cero filas/acciones antiguas y cero llamadas de handlers invalidados

#### Scenario: E2E de renovación
- **WHEN** el stub SII devuelve 9998 y luego éxito o nuevo 9998
- **THEN** se mide la secuencia backend real, el límite exacto y el resultado visible, sin endpoints de ejecución

#### Scenario: Aceptación real
- **WHEN** hay ambiente, cuentas y recursos explícitamente autorizados
- **THEN** se ejecuta smoke con referencia con sellos y sin resultados, con controles SELECT y evidencia saneada

#### Scenario: Autorización o infraestructura ausente
- **WHEN** falta alguno de los insumos de una corrida autenticada
- **THEN** se informa BLOQUEADO con el alcance faltante y no se marca el ticket ni la matriz como aceptados

### Requirement: RQ-09 — Publicación verificable, documentación y cierre

El sistema SHALL cumplir D-09: Registrar fuentes/assets nuevos, versionar caché y demostrar build/publicación; cerrar solo con evidencia real y documentación consistente con el SHA.

#### Scenario: Paquete publicable
- **WHEN** se compila y prepara la publicación aislada
- **THEN** las fuentes nuevas y assets requeridos están incluidos una sola vez y las versiones de caché son coherentes

#### Scenario: Cierre demostrado
- **WHEN** se solicita finalizar DOC-134
- **THEN** diseño, spec, tareas, matriz, pruebas, build y aceptación remota autorizada tienen evidencia del SHA correspondiente sin casos omitidos
