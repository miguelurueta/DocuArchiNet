<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# DOC-130 — Corrección del nombre recibido

## Purpose

Permitir que un usuario autorizado corrija el nombre de almacenamiento de un PDF recibido en el mismo archivo y lote antes del inicio documental, conservando el original, los bytes, las identidades y la auditoría. La recuperación y la continuación permanecen como acciones explícitas separadas.

## ADDED Requirements

### Requirement: RQ-01 Identidad e historia inmutables

El sistema SHALL cumplir D-01: Cambiar el nombre conserva ArchivoId, RaizId, LoteId, ClienteArchivoId, RutaRelativa/RutaHash, NombreOriginal, staging, bytes, hash, expediente e inventario original.

#### Scenario: Corrección persistida

- **WHEN** se aplica una corrección válida y se vuelve a consultar el mismo archivo
- **THEN** se muestran original y nombre efectivo; todas las identidades, huellas y bytes anteriores se conservan

#### Scenario: Sin corrección

- **WHEN** se consulta o procesa un archivo histórico sin corrección
- **THEN** se utiliza su nombre original y se conservan las representaciones históricas del plan y de las evidencias

### Requirement: RQ-02 Autoridad operativa

El sistema SHALL cumplir D-02: Una sesión caducada o un recurso ajeno se rechaza sin datos del archivo ni cambios; empresa proviene del contexto servidor aunque la instalación use una sola empresa.

#### Scenario: Rechazo de acceso

- **WHEN** falta sesión, token, permiso o pertenencia al propietario/empresa/destino
- **THEN** se rechaza la consulta o mutación sin exponer el recurso ni producir efectos

#### Scenario: Revocación concurrente

- **WHEN** la autoridad o destino dejan de coincidir entre la consulta y la confirmación
- **THEN** la corrección no se confirma y no se inicia ningún escritor

### Requirement: RQ-03 Elegibilidad antes del guardado

El sistema SHALL cumplir D-03: RESERVADO requiere Recuperar archivo primero. EN_CURSO, INCIERTO, CONFIRMADO, un efecto previo incompatible o evidencia insuficiente impiden corregir; la antigüedad y escritorVivo no demuestran ausencia de efecto.

#### Scenario: Reserva recuperada

- **WHEN** un archivo tiene una reserva sin inicio
- **THEN** la corrección se rechaza hasta completar la recuperación existente y consultar sus revisiones actuales

#### Scenario: Efecto incompatible

- **WHEN** hay intento activo, incertidumbre, documento confirmado o antecedente sin prueba de ausencia de inicio
- **THEN** se rechaza sin cambiar nombre, resultado ni evidencias

#### Scenario: Lote detenido

- **WHEN** el archivo es elegible y el lote está DETENIDO con detencionSolicitada
- **THEN** puede corregirse manteniendo estado y detención; no se llama al almacenamiento ni a la reanudación

### Requirement: RQ-04 Persistencia y concurrencia

El sistema SHALL cumplir D-04: Una carrera deja una sola versión nueva; una repetición idéntica devuelve su resultado duradero incluso si una corrección posterior ya existe, sin sobrescribirla. Reusar clave con otro payload se rechaza.

#### Scenario: Dos correcciones

- **WHEN** dos solicitudes diferentes usan las mismas revisiones de archivo y lote
- **THEN** solo una confirma; la otra recibe CONFLICTO_REVISION y no añade versión ni evento

#### Scenario: Respuesta perdida

- **WHEN** se repite la misma clave, identidad y payload tras perder el acuse de una corrección confirmada
- **THEN** se devuelve el resultado original sin nueva escritura; se informa la versión vigente mediante consulta posterior

#### Scenario: Fallo de transacción

- **WHEN** fallan auditoría o actualización de revisiones antes del commit
- **THEN** se revierte la corrección completa y no se presenta éxito

### Requirement: RQ-05 Nombre fijado por intento

El sistema SHALL cumplir D-05: Preflight, reserva y checkpoints usan la misma revisión. Recuperar o verificar usa el vínculo del intento; un vínculo requerido ausente o discrepante produce rechazo o incertidumbre, nunca fallback silencioso al nombre actual.

#### Scenario: Reserva contra corrección

- **WHEN** una reserva compite con una corrección del mismo archivo
- **THEN** el mutex y CAS permiten una sola operación sobre la revisión; el intento conserva la versión que reservó

#### Scenario: Recuperación de versión

- **WHEN** se verifica o recupera un intento con corrección
- **THEN** se reconstruye el nombre y valores desde su vínculo duradero y se comprueban sus huellas

#### Scenario: Evidencia histórica

- **WHEN** se lee un intento anterior sin corrección o una evidencia V2 histórica
- **THEN** se utiliza el contrato histórico sin reserializar ni reescribir sus huellas o diario

### Requirement: RQ-06 Validación del nombre

El sistema SHALL cumplir D-06: No quitar la restricción de comillas ni truncar/normalizar silenciosamente. Igual nombre en archivos distintos no prueba duplicidad: se conservan IDs, expediente y las reglas reales del destino.

#### Scenario: Nombre incompatible

- **WHEN** se propone nombre con comilla, ruta, extensión distinta, dispositivo Windows o longitud/representación incompatible
- **THEN** se explica el rechazo sin versión, reserva ni efecto documental nuevos

#### Scenario: Capacidad del destino

- **WHEN** el nombre pasa la sintaxis pero excede la columna o colisiona con un recurso de trabajo/destino incompatible
- **THEN** la validación rechaza sin sobrescribir archivos ni atribuir documentos por su nombre

### Requirement: RQ-07 Índices y tipología

El sistema SHALL cumplir D-07: Una proyección requiere correspondencia única de metadatos y revalidación del catálogo vigente. Si otro índice derivado sigue siendo inválido o se pretende cambiar clasificación, rechazar sin alterar su procedencia.

#### Scenario: NOMBRE automático

- **WHEN** el gabinete posee un campo automático NOMBRE comprobado y se corrige el nombre
- **THEN** la proyección documental contiene el nombre efectivo y deja valores históricos y procedencias intactos

#### Scenario: Tipología conservada

- **WHEN** la corrección cambia un segmento que el perfil usa como tipología u otro índice
- **THEN** la tipología e índices conservan lo fijado desde el nombre original; la interfaz explica ese alcance

#### Scenario: Gabinete sin NOMBRE

- **WHEN** el destino no posee NOMBRE visible/físico o el mapeo es ambiguo
- **THEN** la ausencia válida conserva el recorrido existente; la ambigüedad se rechaza y no se inventa un índice

### Requirement: RQ-08 Consumo documental coherente

El sistema SHALL cumplir D-08: Los checkpoints V2 vinculan ValoresHash con la proyección fijada y conservan RecepcionHash/Original. Confirmación y consolidación actualizan el mismo archivo; no se reutiliza una carga externa como prueba.

#### Scenario: Guardado del mismo archivo

- **WHEN** una continuación explícita almacena el archivo corregido
- **THEN** se confirma un único documento del mismo ArchivoId con nombre efectivo coherente en todos los destinos y totales originales

#### Scenario: Prueba física distinta

- **WHEN** la copia, retorno, inventario o incorporación discrepan de nombre, identidad o bytes esperados
- **THEN** no se confirma el archivo ni se repite automáticamente el escritor; se conserva la evidencia y certeza aplicables

### Requirement: RQ-09 Interfaz y continuación explícita

El sistema SHALL cumplir D-09: Doble clic bloqueado, respuesta tardía descartada por lote/archivo/revisión/operación. Con acuse incierto consultar por clave; sin auto retry. Conservar Recuperar archivo, Reanudar importación y Continuar importación y resolución fuera de filtros.

#### Scenario: Recarga y filtros

- **WHEN** se confirma una corrección y se recarga o cambia la página/filtro
- **THEN** la consulta recupera ambos nombres y revisión del mismo recurso y conserva el resultado confirmado

#### Scenario: Continuación separada

- **WHEN** se guarda la corrección en un lote detenido o pausado
- **THEN** se mantiene la pausa/detención y se ofrece la continuación existente solo cuando el servidor la habilita

#### Scenario: Respuesta antigua

- **WHEN** cambia el recurso o se recibe una respuesta anterior tras otra operación
- **THEN** no se aplica al nuevo recurso ni se inicia otra mutación

### Requirement: RQ-10 Pruebas reutilizadas y E2E

El sistema SHALL cumplir D-10: Mocks y build no sustituyen la evidencia operativa de cambios específicos. La evidencia real de otro ticket puede acreditar una garantía compartida cuando se comprueba la equivalencia del componente y se documentan procedencia y límites, sin presentarla como una nueva E2E DOC130. Primer fallo inesperado detiene, sin retry; controles antes/después exclusivamente SELECT y secretos efímeros fuera de Git.

#### Scenario: Cobertura local

- **WHEN** se verifica la nueva implementación
- **THEN** las suites ejercitan originales intactos, elegibilidad, carreras, idempotencia, proyección, recuperación y regresiones sin corrección

#### Scenario: Aceptación operativa

- **WHEN** se pretende cerrar DOC-130
- **THEN** la matriz vigente registra evidencia DOC130, garantías comunes reutilizadas con equivalencia comprobada, exclusiones expresas y QA visual aplicable; una comprobación específica sin recorrido real conjunto mantiene abierto el cierre hasta su ejecución o aceptación expresa de esa limitación por el usuario, sin convertirla en E2E PASS

#### Scenario: Aceptación acumulada de recuperación

- **GIVEN** hay cierre real previo, corrección/guardado reales DOC130 y encadenamiento actual nativo, con diferencias de recuperación y lector SQL no ejecutado documentados
- **WHEN** el usuario acepta expresamente cerrar N04 sin repetir el recorrido conjunto en IIS
- **THEN** se registra la aceptación limitada con sus evidencias; se completa el criterio revisado sin afirmar equivalencia completa, nueva E2E aprobada ni autorización de efectos futuros

#### Scenario: Reutilización sin repetir garantías comunes

- **GIVEN** existe una ejecución real previa y la ruta común de autorización o exclusión conserva sus contratos comprobados
- **WHEN** se revisa el alcance de aceptación solicitado por el usuario
- **THEN** se vinculan ticket, corrida, código equivalente y pruebas del cambio específico, sin heredar sesiones/presupuestos ni convertir un STOPPED en PASS

#### Scenario: Exclusión expresa de una repetición real

- **WHEN** el usuario excluye la E2E sobre lotes antiguos sin corrección
- **THEN** N05 queda excluida de la repetición real sin marcarla PASS, conservando las pruebas locales de contratos históricos y la compatibilidad del producto

### Requirement: RQ-11 Esquema y retorno

El sistema SHALL cumplir D-11: Instalar lectores antes de habilitar escrituras. Retorno a binarios antiguos queda impedido si hay correcciones o vínculos no compatibles; deshabilitar entradas nuevas conservando lectores/recuperación y aplicar corrección hacia adelante. DDL no se ejecuta en esta etapa.

#### Scenario: Instalación parcial

- **WHEN** falta una tabla, índice o definición requerida de la corrección
- **THEN** la capacidad nueva no escribe y comunica ESQUEMA_NO_DISPONIBLE; los lotes sin corrección conservan su contrato

#### Scenario: Retorno conservador

- **WHEN** se necesita retirar la capacidad tras registrar correcciones
- **THEN** se impiden nuevas correcciones y se conservan tablas, auditoría, lectores y vínculos de intentos; no se borran datos ni se vuelve ciegamente al binario anterior

### Requirement: RQ-12 Entrega y límites

El sistema SHALL cumplir D-12: Registrar en Git lo verificado y comunicar sincronización; separar planificación, pruebas locales y ejecución real, sin utilizar el caso histórico como autorización.

#### Scenario: Documentación verificable

- **WHEN** se entrega el cambio
- **THEN** la guía explica recuperar, corregir y continuar, con funciones/rutas/parámetros, limitaciones y resultados reales por escenario

#### Scenario: Alcance independiente

- **WHEN** no está implementado el diagnóstico general DOC-131 o se solicita cambiar bytes
- **THEN** DOC-130 conserva sus contratos de nombre y errores públicos; reemplazar/eliminar o ampliar comillas exige otro alcance
