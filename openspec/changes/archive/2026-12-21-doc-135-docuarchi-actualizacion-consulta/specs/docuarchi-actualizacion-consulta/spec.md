<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16 -->
## Purpose

Definir la consulta y navegacion autorizada de Gabinetes a gran volumen, la pertenencia de resultados y acciones al contexto vigente y la aceptacion funcional y de rendimiento verificable sin romper consumidores existentes.

## ADDED Requirements

### Requirement: RQ-01 — Contexto autorizado y origen de datos

El sistema SHALL cumplir D-01: Resolver identidad, permisos, gabinete, tabla y conexion en servidor por solicitud; listado y autocomplete comparten el origen DA autorizado.

#### Scenario: Contexto manipulado
- **WHEN** se alteran gabinete, nombre de tabla, proveedor o campos enviados por el navegador
- **THEN** se rechaza el acceso o se usan exclusivamente metadatos autorizados; no se ejecuta SQL sobre el destino manipulado

#### Scenario: Permisos por gabinete
- **WHEN** un usuario tiene permiso en A y carece de permiso en B, incluso tras abrir A o en otra pestana
- **THEN** cada consulta, sugerencia, accion y exportacion valida B independientemente de los permisos guardados al abrir A

#### Scenario: Origen coherente
- **WHEN** el usuario consulta y solicita sugerencias sobre el mismo gabinete
- **THEN** ambos recorridos usan el origen de datos resuelto en servidor y no una seleccion RA/WF enviada por el cliente

#### Scenario: Lecturas concurrentes con sesion ReadOnly y permisos vigentes
- **WHEN** listado y sugerencias usan GabineteQueryRead.ashx de la misma sesion
- **THEN** el handler solicita IReadOnlySessionState y reutiliza Resolve/Service sin cache de permisos ni escritura de sesion; ausencia de identidad, gabinete ajeno y revocacion siguen denegados, mientras ASMX de mutacion/exportacion y configuracion global conservan su contrato

### Requirement: RQ-02 — SQL parametrizado y DBT global

El sistema SHALL cumplir D-02: Construir consultas con parametros tipados, identificadores permitidos y DBT <= 1 AND (predicados); cubrir general, avanzada y sugerencias.

#### Scenario: DBT en todas las ramas
- **WHEN** un termino coincide con distintos campos y existen filas fuera de DBT <= 1
- **THEN** ninguna rama OR permite devolver esas filas

#### Scenario: Valores adversos
- **WHEN** se consultan apostrofes, Unicode, porcentajes, guiones bajos o una cadena de intento de inyeccion
- **THEN** los valores se procesan mediante parametros y semantica de literales definida, sin alterar la estructura ni ampliar permisos

#### Scenario: Identificadores invalidos
- **WHEN** se manipulan columnas, operadores, orden o valores de cursor
- **THEN** el servidor valida el contrato y no concatena identificadores arbitrarios ni ejecuta SQL invalido

### Requirement: RQ-03 — Semantica de busqueda explicita

El sistema SHALL cumplir D-03: Iniciar el selector Coincidencia en Exacto (Es igual a), conservar Contiene como modo general disponible y ofrecer Exacto/Prefijo por campo con criterios numericos/fechas tipados; validar vacios y extremos de rango. La eleccion posterior del usuario se conserva al reabrir el modal en la misma pagina.

#### Scenario: Contiene y modos explicitos
- **WHEN** se usa el modo general Contiene o se elige Exacto/Prefijo para un campo autorizado
- **THEN** se conserva la subcadena en el primer caso y el modo elegido en el segundo, con acentos/caja conforme a collation

#### Scenario: Rangos inclusivos
- **WHEN** se proporcionan solo desde, solo hasta o ambos para numeros o fechas
- **THEN** cada extremo se aplica sobre su tipo y los limites invertidos o invalidos producen validacion visible

#### Scenario: Vacio y tipado
- **WHEN** se envia termino vacio, mas de 256 caracteres o un criterio que contradice el tipo real
- **THEN** se rechaza sin busqueda universal ni conversion implicita que cambie los identificadores

#### Scenario: Operadores explicitos en cada campo avanzado
- **WHEN** se selecciona Igual, Contiene textual o Rango numerico/fecha en un campo autorizado
- **THEN** el servidor aplica el operador elegido mediante parametros, rechaza Contiene sobre tipos no textuales y conserva DBT global; el extremo Hasta solo participa en Rango

#### Scenario: Prefijo entero con metadatos fisicos confiables
- **WHEN** General/Prefijo selecciona un TINYINT/SMALLINT/MEDIUMINT/INT fisico sin ZEROFILL
- **THEN** el plan puede usar intervalos numericos parametrizados equivalentes al prefijo decimal canonico por cada longitud, respetando signed/unsigned, cero, negativos, ceros iniciales y limites; DBT global, orden, proyeccion y limite de pagina permanecen iguales

#### Scenario: Representacion no apta para optimizacion por intervalos
- **WHEN** faltan metadatos fisicos, existe ZEROFILL, el tipo es BIGINT/BIT/no entero o el termino depende de caracteres no ASCII
- **THEN** se mantiene el predicado LIKE y su escape previo sin cambiar collation ni rechazar un criterio antes valido; Contiene y Exacto no se convierten en Prefijo

#### Scenario: Cursor ante cambio de representacion fisica
- **WHEN** cambia COLUMN_TYPE del contexto autorizado entre paginas
- **THEN** la huella de esquema impide reutilizar el cursor de la representacion anterior y comunica el error catalogado para reiniciar el recorrido

#### Scenario: Contiene con candidatos de indice y consulta inicial acotada
- **WHEN** la consulta usa ID ASC y campos/tipos/indices completos aptos del contrato SQL-CONTAINS-COVER-01
- **THEN** una ventana inicial con N+1 coincidencias puede devolver la primera pagina; una ventana parcial se descarta antes de la consulta completa por candidatos, que revalida LIKE/DBT, deduplica IDs y conserva subcadena, orden y cursor sin usar valores de otra lectura para restringir filas nuevas

### Requirement: RQ-04 — Paginacion de servidor por cursor

El sistema SHALL cumplir D-04: Endpoint aditivo con 50 filas por defecto, opciones 50/100, maximo 100, orden estable por campo permitido e ID; N+1 y cursores protegidos sin COUNT por pagina.

#### Scenario: Conjunto superior al lote antiguo
- **WHEN** existen 5001 coincidencias estables y el usuario navega por ellas
- **THEN** puede recorrerlas sin truncamiento silencioso, duplicados u omisiones y cada respuesta contiene como maximo 100 filas

#### Scenario: Orden estable
- **WHEN** se ordena por un campo permitido con valores repetidos o NULL en ambas direcciones
- **THEN** ID desempata consistentemente y la navegacion respeta el orden y tipo de comparacion

#### Scenario: Cursor ligado a contexto
- **WHEN** vence, se manipula o se reutiliza un cursor con otra identidad, gabinete, filtro, orden o tamano
- **THEN** se rechaza con mensaje seguro y posibilidad de reiniciar; nunca se usa como autorizacion

#### Scenario: Datos vivos
- **WHEN** hay cambios concurrentes entre paginas
- **THEN** la interfaz no promete una fotografia transaccional y permite reiniciar el recorrido sin mantener una transaccion de usuario abierta

### Requirement: RQ-05 — Vigencia y ciclo de vida de interfaz

El sistema SHALL cumplir D-05: Estado unico para general/avanzada/paginacion y una generacion por consulta; autocomplete lleva secuencia independiente y contexto padre; descartar callbacks antiguos.

#### Scenario: Respuesta anterior tras cambio
- **WHEN** A responde despues de cambiar a B, cerrar o reabrir
- **THEN** A no cambia filas, titulo, gabinete, mensajes, spinner ni acciones

#### Scenario: Orden de finalizacion invertido
- **WHEN** una consulta antigua termina despues de la nueva en el mismo gabinete, con exito o error
- **THEN** solo la generacion nueva permanece visible

#### Scenario: Invalidacion de acciones
- **WHEN** se cambia filtro, orden o pagina mientras existen referencias a filas previas
- **THEN** esas referencias no pueden habilitar ni ejecutar acciones del contexto nuevo

#### Scenario: Orientacion explicita de alcance de consulta
- **WHEN** el usuario prepara una consulta general
- **THEN** el hint asociado al campo explica que elegir un campo acota la busqueda y que Todos puede tardar mas, conservando el valor previo, Todos explicito, modos, DTO y solicitudes existentes

#### Scenario: Panel de busqueda colapsable
- **WHEN** el usuario oculta o muestra Buscar documentos mediante puntero o teclado
- **THEN** conserva valores, criterio aplicado visible, filas y seleccion; actualiza aria-expanded y recalcula la tabla sin consultar ni provocar postback; al abrir un gabinete comienza expandido

#### Scenario: Contraer con sugerencias y borrador
- **WHEN** el usuario contrae el panel con un borrador y vuelve a expandirlo varias veces
- **THEN** cancela y limpia sugerencias antes del cambio de foco sin consultar el borrador; al expandir mantiene una sola suscripcion y la busqueda explicita continua disponible

#### Scenario: General pendiente con resultado avanzado aplicado
- **WHEN** una consulta avanzada Igual, Rango o Contiene termina y el selector general conserva Prefijo como borrador
- **THEN** el resumen identifica la avanzada y sus operadores ejecutados; la ayuda general indica que esos controles no se aplicaron sin convertir el request ni cambiar el borrador para aparentar coincidencia

#### Scenario: Editar y cancelar no aplica filtros
- **WHEN** se edita, limpia, cierra o reabre el formulario avanzado sin pulsar Buscar
- **THEN** se mantienen las reglas existentes de invalidacion de filas/seleccion/generacion y no se muestra ese borrador como consulta ejecutada; al paginar se usa el criterio aplicado y colapsar no consulta

### Requirement: RQ-06 — Autocomplete idempotente y acotado

El sistema SHALL cumplir D-06: Una suscripcion activa por input, debounce de 300 ms, minimo 4 caracteres y maximo 15 sugerencias unicas; cancelar y descartar solicitudes reemplazadas.

#### Scenario: Reaperturas
- **WHEN** se abre el buscador 1, 3 o 10 veces y se escribe una vez tras el debounce
- **THEN** existe una sola suscripcion activa y una solicitud estabilizada prevista

#### Scenario: Limite real
- **WHEN** se solicita autocomplete con menos de 4 caracteres o hay mas de 15 sugerencias
- **THEN** no se consulta por terminos cortos y se devuelven como maximo 15 valores unicos con limite de backend

#### Scenario: Respuesta tardia y limpieza
- **WHEN** se borra el termino, cambia gabinete o cierra el modal antes de responder
- **THEN** no se muestran sugerencias antiguas ni quedan timers/listeners que produzcan solicitudes adicionales

#### Scenario: Autocomplete avanzado y borrador delegado
- **WHEN** escribir cuatro caracteres invalida el borrador a traves del modal antes de solicitar sugerencias
- **THEN** la solicitud usa la generacion vigente y muestra hasta quince opciones del campo; una respuesta del gabinete o termino anterior sigue descartada

#### Scenario: Seleccion accesible y estados de sugerencias
- **WHEN** se escribe, navega con flechas, acepta con Enter/raton, cancela con Escape o se cierra avanzada
- **THEN** las opciones y estados buscando/vacio/error son visibles, la seleccion no dispara postback, no quedan opciones antiguas y los listeners se limpian al reemplazar el formulario

#### Scenario: Sugerencias por lotes con elegibilidad y presupuesto
- **WHEN** los primeros candidatos de un campo textual indexado son inactivos y hay mas valores
- **THEN** se continua hasta 15 sugerencias elegibles o el fin real, con verificacion final y orden/DISTINCT de servidor; agotarse el presupuesto produce Error/TIMEOUT sin presentar candidatos internos ni un lote parcial como vacio valido

#### Scenario: Selector general de autocomplete cambia durante una respuesta
- **WHEN** cambia campo o modo con una sugerencia pendiente
- **THEN** la siguiente peticion usa el CampoTexto vigente y la anterior no repinta ni dispara busqueda; limpiar/reabrir no duplica listeners y Todos conserva alcance explicito

#### Scenario: Sugerencias por inicio con compatibilidad anterior
- **WHEN** la interfaz de Gabinetes solicita sugerencias con un campo elegido
- **THEN** envia Prefijo independientemente de Coincidencia documental, aplica rangos numericos equivalentes de 16.4 o predicado textual directo, conserva literales/DBT/permisos/15 valores y no consulta sugerencias generales sin campo; clientes anteriores sin modo conservan Contiene

#### Scenario: Consulta documental sustituye el estado de sugerencias
- **WHEN** empieza una consulta mientras hay timer, respuesta o aviso anterior de autocomplete
- **THEN** se invalidan y limpian esas sugerencias sin reintento ni repintado tardio; el resultado/error documental conserva su propio mensaje y referencia

### Requirement: RQ-07 — Seleccion y acciones seguras

El sistema SHALL cumplir D-07: Seleccion explicita de pagina actual; limpiar al paginar, ordenar, filtrar o cambiar gabinete; validar permiso y pertenencia de cada ID en servidor y prevenir doble envio.

#### Scenario: Seleccion de pagina
- **WHEN** se seleccionan filas y despues se cambia pagina, filtro, orden o gabinete
- **THEN** la seleccion se limpia y nunca significa todos los resultados

#### Scenario: Confirmacion cancelada o doble clic
- **WHEN** se cancela una edicion/eliminacion o se repite el clic de confirmar durante la operacion
- **THEN** cancelar causa cero mutaciones y el doble clic no repite la operacion

#### Scenario: Permiso y lote parcial
- **WHEN** se envia un ID ajeno o falla parte de una accion de lote
- **THEN** el servidor protege pertenencia/permisos e identifica resultados por ID sin reejecutar exitos

### Requirement: RQ-08 — Visor, versiones y detalle con identidad estable

El sistema SHALL cumplir D-08: Conservar ID, DBT y ESTADO_FIRMA_DIGITAL; todas las acciones reciben gabinete e ID explicitos; implementar detalle aislado sin importar controladores completos de Migracion.

#### Scenario: Documento correcto
- **WHEN** se abren visor, versiones o detalle tras ordenar y paginar
- **THEN** se usa el ID y gabinete de la fila vigente y se conserva la autorizacion y URL esperadas

#### Scenario: Detalle disponible
- **WHEN** se pulsa la accion de detalle desde el HTML real
- **THEN** el detalle funciona sin dependencias globales ausentes ni controladores completos de otro modulo

#### Scenario: Metadatos internos
- **WHEN** se ocultan columnas o reduce proyeccion
- **THEN** se conservan los campos necesarios para formato, firma, estado y acciones sin exponer columnas no autorizadas

#### Scenario: Estados de Versiones del documento
- **WHEN** el usuario abre Versiones desde una fila vigente de Gabinetes
- **THEN** ve carga inmediata y luego lista/visor, ausencia de versiones o error dentro del mismo modal; puede cerrar con puntero o Escape y recuperar foco/scroll del padre en escritorio y movil

#### Scenario: Cierre con lectura o preview pendientes
- **WHEN** cierra Versiones o cambia el documento/gabinete/generacion antes de terminar una lectura
- **THEN** cancela su transporte y descarta respuestas antiguas, sin reabrir el modal ni reemplazar el visor de una apertura posterior; no afirma cancelacion SQL

#### Scenario: Presentacion de calendario tipado
- **WHEN** la respuesta contiene Fechas por documento/campo proyectado de tipo fisico date, datetime o timestamp
- **THEN** lista y detalle muestran dd/MM/yyyy y hora/fraccion cuando corresponde sin convertir zonas del navegador ni reinterpretar texto ordinario, cero o false; Filas, cursor y datos de edicion no se transforman

#### Scenario: Fecha ausente o invalida del proveedor
- **WHEN** llega un descriptor temporal con valor null o vacio
- **THEN** la interfaz distingue Sin dato de Fecha no valida; si el proveedor no puede leer/serializar una zero-date, se mantiene el fallo de transporte/lectura existente y no se configura ni reemplaza silenciosamente ese valor

### Requirement: RQ-09 — Exportacion con alcance declarado

El sistema SHALL cumplir D-09: Ofrecer pagina actual y resultados filtrados; conservar XLSX y columnas permitidas; exportacion filtrada por servidor en bloques, con permisos y limites explicitos, separada del listado.

#### Scenario: Alcance del archivo
- **WHEN** se elige pagina actual o resultados filtrados
- **THEN** el archivo XLSX descargado contiene el alcance y las columnas declarados y no solo una cache tomada por el total

#### Scenario: Conjunto amplio
- **WHEN** la exportacion filtrada requiere varios bloques u hojas
- **THEN** se generan partes completas con memoria acotada, conteos explicitos y tratamiento correcto del limite de formato

#### Scenario: Error o permiso
- **WHEN** falta permiso de exportar, cambia el contexto antes de iniciar o se agota la cuota/presupuesto
- **THEN** se rechaza o comunica el error sin entregar un archivo parcial como completo ni revelar datos ajenos

#### Scenario: Fechas de presentacion no alteran exportaciones
- **WHEN** se exporta la pagina o el conjunto filtrado despues de mostrar fechas formateadas
- **THEN** se conservan los valores y tipos del contrato de exportacion existente, sin incluir Fechas como columna o convertir el formato visual en el valor de la fila

### Requirement: RQ-10 — Compatibilidad HTML y bibliotecas

El sistema SHALL cumplir D-10: Adaptadores locales y opciones por instancia; preservar API ASMX antigua, helpers/globales y consumidores; retirar imports duplicados solo con prueba de dependencia y versionar assets afectados.

#### Scenario: Clientes anteriores
- **WHEN** otros modulos llaman sus endpoints y helpers compartidos tras desplegar DOC-135
- **THEN** mantienen firmas, valores predeterminados, columnas y envoltorios ASMX anteriores

#### Scenario: HTML y ciclo de pagina
- **WHEN** se carga, reabre, redimensiona, pulsa Enter o ocurre postback parcial
- **THEN** no aparecen excepciones, doble envio, listeners acumulados, modales bloqueados ni spinners permanentes

#### Scenario: Assets y dependencias
- **WHEN** se actualiza un script compartido o se retira una inclusion duplicada
- **THEN** todos los consumidores afectados cargan la version coherente y sus funciones caracterizadas siguen operativas

#### Scenario: Codificacion coherente de la interfaz local
- **WHEN** se sirven los textos locales de Gabinetes, se reabre o se refresca su panel asincrono
- **THEN** fuente UTF-8, respuesta HTML declarada y DOM conservan Busqueda/Pagina/cierre con sus caracteres correctos; literales con acento, ene, apostrofe, porcentaje y subrayado no se rechazan por una recodificacion estatica ni se transforman valores de base para corregir etiquetas

#### Scenario: Texto estatico bajo otra codificacion heredada
- **WHEN** ASP.NET interpreta el ASPX de Gabinetes con una configuracion heredada distinta de UTF-8
- **THEN** la firma UTF-8 del archivo y la respuesta UTF-8 explicita de la pagina conservan acentos y simbolos; se verifica con cabecera/DOM reales sin cambiar datos o configuracion global

### Requirement: RQ-11 — Plazos, sesion, errores y observabilidad

El sistema SHALL cumplir D-11: Conservar autenticacion/sesion; comandos con timeout explicito y resultado publico catalogado; medir esperas, SQL, serializacion y render por separado sin datos sensibles.

#### Scenario: Estados distinguibles
- **WHEN** una consulta queda vacia, expira sesion, se deniega acceso, vence plazo o falla red/backend
- **THEN** la interfaz distingue el resultado, muestra mensaje accionable/correlacion y finaliza solo su carga vigente

#### Scenario: Diagnostico publico completo en listado y sugerencias
- **WHEN** el servicio devuelve un error funcional vigente con Codigo, MensajeVisible y Correlacion
- **THEN** listado y autocomplete general/avanzada presentan completos los campos disponibles como texto literal, anuncian el estado y permiten otra consulta explicita sin recargar ni reintentar automaticamente

#### Scenario: Sugerencias invalidas, canceladas o antiguas
- **WHEN** la respuesta de sugerencias es invalida, la lectura se cancela localmente o termina despues de cambiar el criterio
- **THEN** la respuesta invalida se identifica como GAB_QUERY_INVALID_RESPONSE conservando la referencia segura, la cancelacion no se muestra como fallo y el callback antiguo no sustituye el estado actual; fallos de sugerencias no se presentan como cero coincidencias

#### Scenario: Sesion y cancelacion
- **WHEN** coinciden peticiones de la misma sesion o el navegador aborta una
- **THEN** la medicion separa espera y ejecucion y no declara SQL cancelado sin comprobarlo ni desactiva autenticacion

#### Scenario: Diagnostico seguro
- **WHEN** ocurre una excepcion con SQL, configuracion o datos sensibles
- **THEN** ni respuesta publica ni evidencia compartida incluyen esos datos; la telemetria usa categorias y referencias

#### Scenario: Destino privado GAB acotado e independiente
- **WHEN** el componente de diagnostico recibe un evento de consulta autorizado por el servidor
- **THEN** escribe solo UTC, operacion/etapa permitidas, referencia segura, duracion y tipos/codigos/metodos acotados bajo App_Data/GabineteQueryDiagnostics, con limite de evento 16 KiB, segmento 1 MiB, total 16 MiB/32 archivos y retencion UTC 14 dias; no almacena SQL, valores buscados o mensajes arbitrarios ni toca los archivos SII

#### Scenario: Destino de diagnostico indisponible
- **WHEN** el mutex, archivo, limpieza, permisos o serializacion impiden registrar el evento
- **THEN** TryRecord devuelve False sin sustituir la excepcion ni resultado de negocio, sin cola ilimitada, seguir enlaces o ampliar plazos de SQL; la falta de archivo no prueba ausencia de error

#### Scenario: Referencia privada coincide con el fallo funcional
- **WHEN** Query, Suggestions o la validacion de entrada del handler capturan una excepcion dentro de su recorrido protegido
- **THEN** el evento usa la misma Correlacion del DTO y la etapa mas precisa disponible, sin cambiar Codigo/MensajeVisible/HTTP ni filtrar valores al registro; el handler no duplica un error ya contenido por el servicio

#### Scenario: Error primario y cierre de recursos
- **WHEN** falla una lectura y tambien Dispose, o solo falla Dispose despues de una lectura valida
- **THEN** se liberan los propietarios exteriores; en el primer caso se conserva la causa/etapa primaria y en el segundo se marca DISPOSE, sin reejecutar operaciones ni ocultar el fallo mediante el logger

#### Scenario: Presupuesto de lectura agotado
- **WHEN** el presupuesto vence antes de ejecutar el comando o al comprobar el resultado
- **THEN** se conserva GAB_QUERY_TIMEOUT y el registro usa BUDGET; el tiempo interno no se presenta como SQL ejecutado, espera previa de Session o tiempo de transferencia/render

#### Scenario: Timeout real del proveedor
- **WHEN** CommandTimeout vence en un SELECT de la fixture autorizada y el conector devuelve MySqlException con TimeoutException interno
- **THEN** Query y Suggestions conservan GAB_QUERY_TIMEOUT, mensaje/reintentabilidad y referencia/etapa coincidentes con el evento privado, liberan recursos y permiten otra consulta explicita sin retry automatico

#### Scenario: Error SQL no catalogado y registro indisponible
- **WHEN** el proveedor devuelve un error no reconocido como timeout o el destino falla durante un timeout real
- **THEN** el primer caso sigue GAB_QUERY_UNAVAILABLE sin detalles SQL, y el segundo conserva la respuesta original aunque no haya evento; la aceptacion distingue pruebas de proveedor, transporte y navegador

### Requirement: RQ-12 — Optimizacion demostrada e indices reversibles

El sistema SHALL conservar las optimizaciones y evidencias de D-12. Para la entrega actual el usuario acepta el rendimiento observado en produccion y retira nuevas mediciones/indices del alcance; esto no constituye certificacion instrumentada de escala o SLA. Los siguientes escenarios se mantienen como criterios de futuras evaluaciones de escala, sin condicionar este cierre acotado.

#### Scenario: Escala representativa
- **WHEN** se evalua el candidato en el ambiente autorizado con 4,5 millones de registros y distribucion/concurrencia acordadas
- **THEN** cada modo de busqueda se compara contra presupuestos numericos previos con p50/p95, errores y recursos medidos

#### Scenario: DDL sustentado
- **WHEN** se propone un indice para una consulta real
- **THEN** se entregan plan, compatibilidad de motor/version, coste y rollback sin aplicarlo a produccion por inferencia

#### Scenario: Resultado insuficiente
- **WHEN** una subcadena o cualquier recorrido incumple presupuesto o solo se probo la base pequena
- **THEN** se informa el limite y la aceptacion de escala queda bloqueada sin cambiar silenciosamente la semantica

### Requirement: RQ-13 — Regresion, integracion y E2E reales

El sistema SHALL cumplir D-13: Casos negativos con codigo productivo, ASMX/base de prueba reales y recorridos de navegador; fixtures aisladas, autorizacion por ambiente/cuenta y controles SELECT por intervalo.

#### Scenario: Integracion real
- **WHEN** se valida seguridad, paginacion y acciones
- **THEN** se ejercitan componentes compilados, ASMX y base real compatible, con casos positivos/negativos y sin sustituirlos por mocks finales

#### Scenario: E2E de navegador
- **WHEN** se declara aprobada la aceptacion funcional
- **THEN** existen recorridos por navegacion y controles reales, archivo descargado, acciones sobre fixtures y evidencia visual/SELECT por SHA

#### Scenario: Insumos ausentes
- **WHEN** no hay autorizacion, ambiente, cuentas, fixtures o volumen requeridos
- **THEN** los casos correspondientes figuran BLOQUEADO o NO EJECUTADO y no se declara su aprobacion; un cierre de alcance acotado solo procede con decision explicita del usuario, evidencia disponible y traslado trazable de esos criterios a seguimiento

#### Scenario: Regresion de componentes con zoom nativo
- **WHEN** se verifica 16.17 con zoom 200 % en Chrome
- **THEN** se acredita zoom nativo por CDP con scale=1 y controles alcanzables en escritorio/movil/iframe; las fixtures controladas, fechas originales, errores completos y cierre/foco se identifican como evidencia de componente, sin sustituir la aceptacion IIS o diagnostico privado correlacionado de 16.18

### Requirement: RQ-14 — Publicacion, reversion y cierre verificables

El sistema SHALL cumplir D-14 dentro del alcance de cierre aprobado: registrar fuentes/assets, compilar y empaquetar aislado, y versionar JS. La entrega actual se cierra localmente con unit/build/documentation y la evidencia disponible; la E2E/QA integral y piloto/retorno no ejecutados se conservan en seguimiento por decision explicita del usuario, sin declararlos aprobados ni desplegar por inferencia.

#### Scenario: Paquete candidato
- **WHEN** se compila y prepara la publicacion
- **THEN** las fuentes y assets nuevos figuran una sola vez, el paquete conserva contratos y no incluye secretos ni evidencia privada

#### Scenario: Reversion
- **WHEN** el piloto del candidato falla
- **THEN** existe una ruta probada de retorno o contencion segura sin deshacer documentos de negocio ni restituir automaticamente SQL vulnerable

#### Scenario: Cierre
- **WHEN** se solicita finalizar DOC-135
- **THEN** documentacion, trazabilidad, compilacion y evidencia aplicable corresponden a la entrega; las E2E/QA integrales y piloto/retorno no ejecutados se distinguen y trasladan al seguimiento 37 con aceptacion explicita del usuario, rendimiento al alcance aceptado y recuperacion SII al seguimiento 36, sin afirmar aprobacion integral o despliegue


### Requirement: RQ-15 — Criterios genericos de relacion de expediente

El sistema SHALL cumplir D-15 y respetar estado_unico y estado_obligatorio para todos los campos configurados del autorregistro, sin validaciones fijas exclusivas de NIT o razon social.

#### Scenario: Campo no unico opcional
- **WHEN** un campo tiene estado_unico=0 y estado_obligatorio=0 y el proveedor no entrega valor
- **THEN** su ausencia no bloquea la relacion, no se agrega al criterio de identidad y no se inventa un identificador 0

#### Scenario: Campo no unico obligatorio
- **WHEN** un campo tiene estado_unico=0 y estado_obligatorio=1 y no se puede materializar
- **THEN** se rechaza antes de escribir o vincular con un error funcional que identifica el campo, aunque no sea NIT

#### Scenario: Campo unico opcional
- **WHEN** un campo tiene estado_unico=1 y estado_obligatorio=0
- **THEN** se usa su valor informado como criterio y se omite si esta vacio, siempre conservando al menos un criterio efectivo y el gabinete autorizado

#### Scenario: Campo unico obligatorio
- **WHEN** un campo tiene estado_unico=1 y estado_obligatorio=1
- **THEN** su ausencia bloquea sin mutaciones y su valor informado participa en la identidad compuesta de localizacion y verificacion

#### Scenario: Configuracion invalida o identidad ambigua
- **WHEN** no queda identidad efectiva, existen campos duplicados/invalidos o aparecen dos expedientes coincidentes
- **THEN** se rechaza sin consulta universal, eleccion arbitraria ni creacion duplicada

#### Scenario: Varias inscripciones y cambio de criterios
- **WHEN** se resuelven sujetos distintos o cambia la configuracion entre preparacion y ejecucion
- **THEN** cada inscripcion conserva sus propios valores y una huella de configuracion obsoleta no autoriza aplicar criterios anteriores

### Requirement: RQ-16 — Error completo y explicativo en la importacion

El sistema SHALL cumplir D-16 y entregar/presentar el codigo, mensaje publico completo, significado, referencia y posibilidad de reintento de los errores de importacion, conservando el contexto conocido.

#### Scenario: Dato obligatorio ausente
- **WHEN** ExecuteImportIntent falla al materializar un campo exigido por la configuracion
- **THEN** la respuesta y el modal explican el criterio incumplido y muestran el mensaje publico completo y referencia sin requerir inspeccion de Network

#### Scenario: Error anterior a la primera transicion
- **WHEN** la intencion ya existe pero falla la resolucion del expediente antes de Validada
- **THEN** se conservan sus identificadores/version y los datos completos del error, sin declarar importacion exitosa ni ejecutar un reintento automatico

#### Scenario: Compatibilidad y representacion segura
- **WHEN** falta Significado en un servidor anterior o el mensaje contiene texto con apariencia HTML
- **THEN** se mantiene un aviso publico comprensible y el texto no ejecuta contenido, no se trunca silenciosamente y no revela detalles internos

#### Scenario: Validacion real posterior a la correccion
- **WHEN** se ejecuta una nueva E2E autorizada con campos opcionales vacios y con un obligatorio incumplido
- **THEN** se demuestra respectivamente relacion/almacenamiento sin duplicados y rechazo explicativo visible, conservando separada la reproduccion fallida previa de 220611

### Requirement: SII-DIAG-01 — Diagnostico privado permanente (RQ-11/RQ-16)
El sistema SHALL conservar la causa tecnica saneada de los fallos ExecuteImportIntent/GetImportIntent en un archivo privado acotado, con la misma referencia publica y etapas del contrato SII-DIAG-01, sin alterar operaciones/documentos ni publicar excepciones internas.

#### Scenario: Excepcion despues de Completada
- **WHEN** falla la liberacion de una reserva o la proyeccion despues de persistir Completada
- **THEN** el evento conserva el sitio y la causa permitida; la respuesta usa su codigo seguro/referencia y no se modifica el estado durable ni se repite el writer

#### Scenario: Lectura final y codigo conocido
- **WHEN** GetImportIntent falla al leer Workflow, Docuarchi, relacionados/cache o proyectar
- **THEN** se registra la etapa con su cadena de excepciones saneada, se preservan los codigos permitidos de reconciliacion y se realizan cero nuevas importaciones

#### Scenario: Privacidad y destino no disponible
- **WHEN** una excepcion contiene datos sensibles o no se puede escribir/rotar el log
- **THEN** no se guardan mensajes arbitrarios/SQL/secretos; el sink no reemplaza el error original, bloquea indefinidamente ni cambia sus efectos o reintentabilidad

#### Scenario: Retencion y concurrencia acotadas
- **WHEN** varios workers del pool registran errores o se alcanza la fecha/cuota del contrato
- **THEN** se conservan eventos legibles hasta los limites acordados y solo se rotan/purgan archivos propios, sin modificar logs ajenos, documentos o historial SQL


### Requirement: UI-SUGGEST-CONTROLLED-01 / 16.43

La busqueda general SHALL mostrar solo la lista de sugerencias controlada por Gabinetes, desactivar el historial del campo y sincronizar el aviso desde que cambia el termino. Conserva campo vigente, minimo cuatro, debounce 300 ms, maximo quince y descarte de respuestas antiguas.

#### Scenario: Confirmacion explicita y texto libre
- WHEN el usuario destaca una sugerencia con flechas y pulsa Enter, o la elige con puntero
- THEN general ejecuta una sola consulta con el valor elegido.
- WHEN pulsa Enter sin opcion destacada, incluso con lista visible o sin coincidencias
- THEN general consulta el texto escrito sin sustituirlo por la primera oferta.
- WHEN sale con Tab/blur, cierra con Escape o contrae el panel
- THEN no se selecciona ni ejecuta una consulta por esa salida; reapertura no duplica binders.

#### Scenario: Aviso durante debounce
- WHEN el termino pasa de menos de cuatro caracteres a un termino valido con campo
- THEN el aviso cambia inmediatamente a Preparando sugerencias antes de enviar la solicitud; no conserva la instruccion o resultado anterior.


### Requirement: UI-QUERY-LAYOUT-01 / 16.44

La presentacion de Gabinetes SHALL mantener los controles generales alineados en escritorio y el diseño responsive existente; el aviso de sugerencias conserva su texto en flujo. La ultima fila y las barras de scroll SHALL permanecer accesibles dentro del host de resultados, antes del paginador, al cambiar resumen/seleccion/mensajes o colapsar la busqueda.

#### Scenario: El contenido cambia el espacio disponible
- WHEN renderiza una consulta o cambia el tamaño del host de resultados
- THEN el adaptador agrupa el recálculo mediante el resize existente, sin consultar ni modificar criterio/IDs/seleccion.
- WHEN el mensaje de estado supera 96 px
- THEN conserva todo su texto con desplazamiento propio accesible por teclado.
- WHEN se dispone la instancia
- THEN se desconecta el observador y se cancela el frame pendiente, sin bucle de recálculo.

### Requirement: UI-TIF-HANDLER-01 / 16.45

Los visores ImageDraw de Gabinetes SHALL solicitar el generador registrado en la raiz virtual de la aplicacion, conservando sus parametros y el contexto documental existente (D-08/RQ-08, D-10/RQ-10, D-13/RQ-13).

#### Scenario: Imagen solicitada desde un visor bajo Docuarchi
- **WHEN** WebFormDaVisorVersionPublico.aspx, WebFormDaVisorDocuarchi.aspx o WebFormDaVisorVersion.aspx generan la imagen mediante ImageDraw
- **THEN** la referencia resuelve a /<raiz-virtual>/ImageGenerator.axd, sin agregar Docuarchi/ ni fijar un nombre de aplicacion, y mantiene los parametros del componente

#### Scenario: Confirmacion de visualizacion real
- **WHEN** se verifica un documento TIF autorizado despues de corregir la ruta
- **THEN** la comprobacion exige contador esperado, ausencia de error documental e imagen decodificada con dimensiones naturales positivas; abrir el iframe o recibir HTTP 200 sin ese contenido no acredita exito

#### Scenario: Compatibilidad de la correccion
- **WHEN** se publica la correccion localizada del generador
- **THEN** el candidato incluye los tres ASPX y conserva el registro global del handler, DLL instalada durante las pruebas locales, permisos, seleccion de versiones y almacenamiento, sin introducir una cache nueva

### Requirement: UI-SHELL-TOGGLE-01 / 16.46

El control de colapso del menu principal SHALL responder en toda su superficie visible y conservar una sola alternancia por activacion, sin recargar el documento del iframe (D-10/RQ-10, D-13/RQ-13).

#### Scenario: Centro, bordes e icono del control
- **WHEN** se pulsa con raton o tactil cualquier punto del rectangulo del control, incluido su icono
- **THEN** la marca no intercepta la pulsacion, el menu alterna una sola vez y aria-expanded/aria-controls reflejan el estado existente

#### Scenario: Teclado y otros controles
- **WHEN** se activa el enlace con Enter o Espacio, o se mantiene Espacio pulsado
- **THEN** la primera activacion alterna una sola vez sin scroll por Espacio; los eventos de otros controles conservan su comportamiento y no cambian el estado local del menu

#### Scenario: Compatibilidad del shell
- **WHEN** se alterna el menu o se cambia de viewport/modulo
- **THEN** se conserva el documento del iframe al alternar y siguen vigentes los breakpoints existentes; se publican juntos los assets propios versionados sin cambiar Scoop, backend o permisos


### Requirement: DOC135-CLOSURE-SCOPE-01 — Cierre del alcance probado

La entrega actual SHALL registrar el cierre local del alcance probado aceptado por el usuario el 2026-12-21, conservando las verificaciones no ejecutadas en seguimiento y sin marcar su ejecucion como aprobada.

#### Scenario: Seguimiento verificable sin aprobacion ficticia
- **WHEN** el usuario acepta cerrar el alcance probado y aplazar las verificaciones integrales restantes
- **THEN** el checklist activo contiene solo trabajo acreditado, los informes 36/37 conservan 38 tareas SII y siete verificaciones, y el informe 38 declara evidencia efectiva, limites, ausencia de nuevo despliegue y de cierre de Jira
