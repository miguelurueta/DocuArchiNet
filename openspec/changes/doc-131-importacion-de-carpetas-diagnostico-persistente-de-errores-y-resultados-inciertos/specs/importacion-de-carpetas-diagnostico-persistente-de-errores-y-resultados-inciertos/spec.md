<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# DOC-131 — Diagnóstico persistente

## Purpose

Conservar y consultar el diagnóstico seguro de una operación de importación después de recargar o iniciar otra sesión autorizada, distinguiendo observación histórica, certeza del resultado y estado vigente sin repetir efectos.

## ADDED Requirements

### Requirement: RQ-01 Identidad y observación histórica

El sistema SHALL cumplir D-01: El historial no sustituye plan, intento, bytes, nombre corregido, IDs, revisiones ni acciones vigentes.

#### Scenario: Historia y presente

- **WHEN** un diagnóstico de fallo precede a una comprobación que confirma el guardado
- **THEN** se conserva el fallo histórico y se presenta el guardado actual como confirmado sin ofrecer otro escritor

#### Scenario: Referencia no disponible

- **WHEN** la solicitud no llegó a crear un intento o un lote
- **THEN** no se fabrica ese identificador; solo se vinculan referencias comprobadas y se indica cualquier límite de registro

#### Scenario: Estado actual no legible

- **WHEN** se recupera el historial pero falla la lectura actual
- **THEN** el historial sigue visible y el estado actual se declara no disponible, sin reactivar acciones

### Requirement: RQ-02 Clasificación y certeza

El sistema SHALL cumplir D-02: Una espera sin evidencia de error no se presenta como fallo demostrado; un acuse perdido no permite repetir un efecto.

#### Scenario: Rechazo sin inicio

- **WHEN** se demuestra rechazo anterior a reservar o iniciar
- **THEN** se presenta rechazo conocido y ausencia de inicio comprobada, sin crear un intento

#### Scenario: Espera y respuesta perdida

- **WHEN** la comunicación se interrumpe o el intento sigue pendiente
- **THEN** se informa la incertidumbre disponible sin atribuir una causa interna no observada

#### Scenario: Fallo sin causa exacta

- **WHEN** hay evidencia de fallo pero el código no identifica su causa
- **THEN** se muestra Error no clasificado con referencia y certeza, sin publicar el mensaje privado

### Requirement: RQ-03 Captura en los límites existentes

El sistema SHALL cumplir D-03: La captura cubre ASMX operativo y recepción multipart autorizadas; las consultas no generan registros ni recursión diagnóstica.

#### Scenario: Error absorbido

- **WHEN** un adaptador registra un fallo y el coordinador devuelve después un resultado
- **THEN** la consulta posterior conserva la observación y distingue el resultado de negocio finalmente comprobado

#### Scenario: Recepción rechazada

- **WHEN** la recepción autorizada rechaza el contenido antes del guardado
- **THEN** se conserva la fase de recepción y su causa pública, sin almacenar el PDF como documento

#### Scenario: Lectura sin efectos

- **WHEN** se consulta un diagnóstico o se repite esa consulta
- **THEN** no se registran nuevas operaciones, cambian revisiones, se recuperan reservas ni se ejecuta almacenamiento

### Requirement: RQ-04 Persistencia aislada y una fila por operación

El sistema SHALL cumplir D-04: Un rollback de negocio no borra el diagnóstico que pudo registrarse; no se añaden eventos al diario de control ni se reescriben evidencias.

#### Scenario: Rollback principal

- **WHEN** la operación revierte y el registro separado consigue confirmar
- **THEN** el diagnóstico sigue consultable y no atribuye un efecto que se revirtió

#### Scenario: Capturas repetidas

- **WHEN** varios puntos observan la misma operación
- **THEN** se consolida una sola fila por operación sin reemplazar un registro durable anterior

#### Scenario: Diario intacto

- **WHEN** se registra o consulta un diagnóstico de una reserva recuperable
- **THEN** los eventos y evidencias del control conservan exactamente su contenido y la recuperación mantiene sus predicados

### Requirement: RQ-05 Fallo del registrador sin compensación

El sistema SHALL cumplir D-05: Una falla o un acuse incierto del diagnóstico no cambia ok/codigo/HTTP/datos del negocio y nunca repite un escritor ni libera una reserva.

#### Scenario: Documento confirmado y registrador caído

- **WHEN** el documento queda confirmado pero falla la persistencia diagnóstica
- **THEN** se conserva la confirmación y se informa el límite del diagnóstico

#### Scenario: Acuse del registro perdido

- **WHEN** no puede comprobarse si el INSERT diagnóstico confirmó
- **THEN** se informa persistencia no confirmada; una consulta posterior puede encontrar la fila sin reenviar la operación

#### Scenario: Límite de espera

- **WHEN** se agota la espera admitida del registrador
- **THEN** la petición termina con la certeza de negocio disponible sin un segundo intento diagnóstico ni escritor adicional

### Requirement: RQ-06 Consulta autorizada y paginada

El sistema SHALL cumplir D-06: Una referencia de operación no otorga acceso; otra cuenta incluso en la misma empresa no lee el diagnóstico ajeno.

#### Scenario: Nueva sesión autorizada

- **WHEN** el mismo propietario abre una sesión nueva con permiso y destino vigentes
- **THEN** recupera el diagnóstico persistido sin depender de la memoria o referencia de sesión anterior

#### Scenario: Acceso ajeno o revocado

- **WHEN** la cuenta, empresa, destino, permiso o recurso no cumplen la autoridad vigente
- **THEN** se deniega sin revelar existencia, contenido o correlación del recurso

#### Scenario: Inserción entre páginas

- **WHEN** se registran operaciones mientras se recorren páginas de historial
- **THEN** el cursor y el límite superior conservan la ventana de lectura sin duplicar filas por desplazamiento

### Requirement: RQ-07 Interfaz y acciones vigentes

El sistema SHALL cumplir D-07: Respuestas tardías, recarga y filtros no mezclan recursos; solo las acciones actuales del servidor habilitan corregir, verificar, recuperar o continuar.

#### Scenario: Cerrar y reabrir

- **WHEN** el usuario cierra o recarga la ventana y consulta el mismo recurso
- **THEN** ve el diagnóstico durable y su fecha sin tener que volver a provocar el error

#### Scenario: Respuesta antigua

- **WHEN** cambia el recurso mientras llega una página diagnóstica anterior
- **THEN** la respuesta no se aplica al recurso nuevo ni habilita acciones antiguas

#### Scenario: Navegación accesible

- **WHEN** se abre el diagnóstico con teclado o pantalla estrecha
- **THEN** las etiquetas, foco, error y paginación son utilizables y el texto no ejecuta HTML

### Requirement: RQ-08 Compatibilidad y ausencia de detalle

El sistema SHALL cumplir D-08: Sin esquema o diagnóstico previo se informa ausencia o indisponibilidad, sin bloquear el negocio ni inventar un error original.

#### Scenario: Histórico sin diagnóstico

- **WHEN** se consulta un registro anterior sin detalle retenido
- **THEN** se muestra que no hay diagnóstico disponible y se conserva la consulta y recuperación existentes

#### Scenario: Servidor anterior

- **WHEN** el servidor no anuncia la nueva consulta
- **THEN** la ventana conserva su diagnóstico local y las operaciones existentes sin invocar el endpoint nuevo

#### Scenario: Esquema ausente o incompatible

- **WHEN** la tabla diagnóstica no está instalada con la definición esperada
- **THEN** la observabilidad informa indisponibilidad y no modifica el resultado documental

### Requirement: RQ-09 Proyección pública cerrada

El sistema SHALL cumplir D-09: Las respuestas y el historial solo contienen códigos, mensajes controlados, referencias y contexto permitido, con límites explícitos y referencia técnica segura.

#### Scenario: Datos privados en la excepción

- **WHEN** la excepción incluye un SQL, ruta o secreto
- **THEN** esos valores no llegan a la fila diagnóstica ni al HTTP; la traza técnica conserva únicamente sus marcadores cerrados

#### Scenario: Incidencias extensas

- **WHEN** el detalle excede los límites publicados
- **THEN** se conserva la causa principal y se indica detalle limitado, sin truncar una identidad ni aceptar texto arbitrario

#### Scenario: Referencias manipuladas

- **WHEN** el cliente aporta IDs o correlaciones de otro recurso
- **THEN** se comprueba pertenencia y se rechaza la combinación antes de devolver datos

### Requirement: RQ-10 Límites, retención y migración

El sistema SHALL cumplir D-10: DDL y mantenimiento requieren autorización propia; se conservan diagnósticos existentes y la falta de una política diagnóstica aprobada no autoriza borrar.

#### Scenario: Instalación repetida

- **WHEN** se revisa o instala manualmente la extensión en una ventana autorizada
- **THEN** se comprueba definición física real; IF NOT EXISTS no se toma como prueba de compatibilidad

#### Scenario: Costo acotado

- **WHEN** se consulta un lote grande o se acumulan varios fallos en una petición
- **THEN** se respetan tamaños/cursor/límites y no se carga todo el lote ni se hace una consulta por cada fila

#### Scenario: Retirada de la capacidad

- **WHEN** se decide retirar el registro de nuevas observaciones
- **THEN** se conservan tabla e historial y no se borra ni altera control documental para retirar observabilidad

### Requirement: RQ-11 Pruebas específicas y reutilización

El sistema SHALL cumplir D-11: Los dobles no acreditan commit/rollback real; las autorizaciones, datos y excepciones de DOC130 no se transfieren a DOC131.

#### Scenario: Unión nueva comprobada

- **WHEN** se acepta la implementación de persistencia diagnóstica
- **THEN** se registra evidencia específica de captura, consulta tras nueva sesión y conservación del resultado; los fallos locales y reales permanecen visibles

#### Scenario: Reutilización justificada

- **WHEN** existe una prueba anterior de una garantía común
- **THEN** se compara el componente/contrato y se documentan procedencia y pruebas del cambio, sin convertirla en una E2E nueva

#### Scenario: Ventana real no disponible

- **WHEN** faltan autorización, esquema o datos descartables de la nueva corrida
- **THEN** la aceptación real sigue pendiente; no se usan lotes históricos o ventanas consumidas para suplirlos

### Requirement: RQ-12 Entrega verificable

El sistema SHALL cumplir D-12: El refinamiento no acredita implementación, migración, despliegue ni E2E. DOC130 continúa cerrado y sus vínculos/recuperación se preservan.

#### Scenario: Evidencia por etapa

- **WHEN** se entrega una fase del trabajo
- **THEN** se distingue lo diseñado, probado localmente y ejecutado realmente, con referencias verificables

#### Scenario: Límite de captura

- **WHEN** no se alcanza código servidor autorizado, cae el proceso o también falla el almacén diagnóstico
- **THEN** se informa la limitación; no se promete conservar cualquier fallo ni recuperar una causa que nunca se registró
