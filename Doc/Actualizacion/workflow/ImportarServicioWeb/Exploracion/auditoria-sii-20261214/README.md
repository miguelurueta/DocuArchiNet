# Auditoría de integración SII: Docuarchi y Workflow Registro

Fecha: 2026-12-14. Revisión de código sobre `main`, commit `d64af72afb2164b7195fca9f9ec8d36d864fdd4d`. Lectura de las bases `docuarchi` y `workflowdocument`; última comprobación a las 11:46:50 UTC, 06:46:50 de Colombia.

**Resultado:** existen las tablas modernas de importación y los registros principales de conexión, proveedor, gabinetes y autorregistro. Hay bloqueos por configuración en trámites específicos y ambigüedades que deben corregirse de forma focalizada. La existencia de las tablas no permite declarar toda la integración operativa.

Se consultaron metadatos, configuración sin secretos y agregados. No se ejecutaron importaciones, llamadas HTTP a SII, DDL, DML, bloqueos con `GET_LOCK`, reconciliaciones ni pruebas autenticadas. No se modificaron datos ni código del producto. Los resultados detallados de ejecución permanecen en `.tmp/sii-audit-20261214/`, excluidos de Git. Este informe conserva únicamente configuración funcional y agregados, sin credenciales, conexiones, documentos ni identificaciones de personas.

## Hallazgos que afectan el funcionamiento

| Prioridad | Evidencia comprobada | Consecuencia y alcance |
| --- | --- | --- |
| Alta | Trámites locales **282 `inscripciondocumentos`** y **287 `anotlibeleregesadl`**: `OBLIGA_LISTA_CHEQUEO=1`, sin ninguna tipología válida en el enlace de lista de chequeo con `tipo_doc_series`. | El preflight exige seleccionar tipología, pero no hay una admisible. Sin selección devuelve `DOCUMENT_TYPE_REQUIRED`; una tipología ajena falla la resolución. Bloquea esos trámites, tanto en constancias como en ENLASE cuando se utiliza esta política. |
| Alta | Mapeo SII **64**: `nombre_tramite='solicitudcancelacionpjur'`. El registro local **261** tiene ese `nombre_tramite`, pero `Descripcion_Doc='csolicitudcancelacionpjur'`. | La resolución utilizada por `Class_tipo_doc_entrante.RetornaIdTipoTramitePorNombreTipo` busca por **`Descripcion_Doc`**. No encuentra el trámite al resolver ese nombre; un enlace por `nombre_tramite` ocultaría el problema. Afecta las entradas que resuelven el trámite desde los datos de la tarea. |
| Alta | Mapeo SII **60**, `actualizacioncircular3`: gabinete Workflow **MERCANTIL**, trámite local **257** con **CONTABIL**. Mapeo **65**, `solicitudcancelacionesadl`: Workflow **MERCANTIL**, trámite local **262** con **ESAL**. | El registro/destino de la tarea y la configuración de expediente pueden determinar gabinetes diferentes. Es un riesgo concreto de destino incoherente; no se ejecutó una importación para materializar el fallo. Requiere definir el destino correcto de cada trámite antes de actualizar datos. |
| Media | Actividad **86 `ESCANEO RUE`**, ruta 8: dos filas de `ws_sedes_workflow`, con **dos códigos SII distintos**. | La consulta de registro por recibo filtra por actividad, sin discriminar usuario ni ordenar, y toma la primera fila. El código de sede no queda determinado por una regla inequívoca. No se debe borrar una fila sin revisar si representa una sede legítima de otro usuario. |
| Condicional | Hay **13 referencias con formato de recibo SII** relacionadas con más de un expediente; no hay duplicados del par `(RadicadoExterno, expediente)`. | La importación admite relaciones con múltiples expedientes. El gateway de registro por recibo exige una sola relación para ese recibo: si encuentra caché aplicable y varias relaciones, devuelve `RELATION_CONFLICT`. La multiplicidad no demuestra por sí sola corrupción; hay que revisar el caso antes de deduplicar. |
| Seguimiento | Un usuario tiene dos filas de permisos. En las dos banderas revisadas, importar y registrar tarea por ruta, sus valores coinciden. | Duplicidad real, sin conflicto demostrado en estas dos operaciones. Los repositorios usan `LIMIT 1`; no extender esta conclusión al resto de permisos. |

No hay evidencia en esta revisión para atribuir esos hallazgos a DOC-133 ni a una regresión reciente. Para establecer su origen se necesita comparar una configuración anterior y una operación afectada reproducible.

## Conexiones y relaciones que deben conservarse

El módulo **14, WORKFLOW REGISTRO**, está activo y apunta a `workflowdocument`. Radicación, módulo **9**, apunta a `docuarchi`; la conexión de Docuarchi también utiliza `docuarchi`. La selección del módulo en sesión importa: los repositorios usan las conexiones del módulo autenticado.

Los identificadores de gabinete pertenecen a catálogos diferentes. **No deben igualarse directamente**:

| Gabinete | `workflowdocument.configuracion_gabinete.id_Gabinete` | `docuarchi.system1.id_gabinete` | Autorregistro Docuarchi |
| --- | --- | --- | --- |
| MERCANTIL | 10 | 30 | 1 |
| ESAL | 11 | 40 | 2 |
| RUP | 12 | 39 | 3 |

La tarea enlaza su `ID_GABINETE` con el catálogo Workflow; el nombre resuelto identifica el gabinete físico en Docuarchi. Una imagen se identifica por **gabinete más ID**, no por ID global.

## Registros previos necesarios

Estas filas configuran el sistema. No se sustituyen creando registros ficticios de caché o de intención.

| Base y tabla | Registro o condición necesaria | Cuándo se necesita / comprobación real |
| --- | --- | --- |
| `docuarchi.gestor_modulos` | Módulos y bases correctos, conexiones disponibles en sesión. | Contexto de entrada. Módulo Registro 14 activo; destino `workflowdocument`. No se publican las credenciales de conexión. |
| `workflowdocument.ws_usuarioworkflowsii` | Una configuración inequívoca; `usuariows`, `clavews`, `codigoempresa` no vacíos. Cliente moderno: usuario hasta 20 caracteres, clave hasta 64, código de empresa hasta 2. | Autenticación SII. **1 fila**, con longitudes admitidas. La clase toma la primera fila sin filtro/orden; esto verifica forma, no validez remota de las credenciales. |
| `workflowdocument.ws_url_restfull` | Una fila `nombre_funcion_url='solicitarToken'`, con URL base absoluta HTTP(S). | Cliente moderno. **1 fila**, con forma HTTP(S), sin sufijo `/solicitarToken`. El cliente agrega el nombre del método a esa base. No insertar una fila por cada endpoint moderno. |
| `docuarchi.ra_ser_serviciointegracion` | Proveedor `NombreServicio='INTEGRACIONSII'`, `EstadoServicio=1`. Referencia desde el trámite. | Activación y telemetría. **ID 1**, único registro observado y activo. La inserción de telemetría espera exactamente un proveedor activo coincidente. |
| `docuarchi.tipo_doc_entrante` | Una fila por trámite local; `Descripcion_Doc` debe resolver el nombre de la tarea; `Id_ser_servicioIntegracion=1` para SII; gabinete coherente. | Activación por trámite. **80 filas** referencian el proveedor. No confundir el ID local con `id_tipotramiteSII`. |
| `workflowdocument.rutas_workflow` | Ruta activa y nombre válido para las tablas dinámicas. | **ID 8, `REGISTROPUBLICO`, activa**. El registro por recibo busca específicamente este nombre. |
| `workflowdocument.configuracion_listado_ruta` | Para ruta 8: `DATOS_RECIBO` con `campo_radicado=1`; `CODIGO_BARRAS` con `campo_codigo_barras=1`; `TRAMITE` con `campo_tramite=1`. | Resolución de recibo, código de barras y trámite desde la tarea. Las tres asignaciones están presentes, una por función. |
| `workflowdocument.configuracion_gabinete` | Filas de gabinete, conexión/destino y ruta de almacenamiento coherentes. | Los tres gabinetes indicados arriba existen y tienen ruta configurada no vacía. No se probaron acceso ni permisos del filesystem. |
| `workflowdocument.usuario_workflow`, `grupos_workflow`, `permisos_usuario_workflow` | Usuario y grupo de sesión válidos. Importación: `Adjuntar_Imagenes_predeterminada=1`; registro por recibo: `UTIL_SII_REGISTRO_TAREA_RUTA=1`. | Son permisos distintos. Se contaron **86 filas** habilitadas para importar y **16** para registrar por ruta, de **196** filas de permisos; no son conteos de usuarios distintos. No se certificó la asociación personal de una cuenta concreta. |
| `docuarchi.remit_dest_interno`, `empresa_gestion_documental` y vínculo del usuario | Usuario de gestión y empresa válidos, resueltos en sesión como `GA_IDUSUARIOGESTION` y `GA_IDEMPRESA`. | Almacenamiento y producción documental. No basta un usuario Workflow sin asociación de gestión. Se constató presencia de tablas, sin auditar una cuenta particular. |
| `docuarchi.ra_dig_config_digitalizacion` | Política `OBLIGA_LISTA_CHEQUEO` del trámite. Ausencia de fila resulta en política no obligatoria en el repositorio moderno. | Decide si se debe elegir tipología. No tratar toda ausencia de lista como bloqueo. |
| `docuarchi.ra_dig_tipos_docum_lista_chequeo` y `tipo_doc_series` | Si se selecciona tipología, debe existir **exactamente un** enlace `(trámite local, tipo documental)` y coincidir su nombre. Si la lista es obligatoria, debe existir al menos una opción válida. | **14 de los 80** trámites SII tienen opciones válidas; **66** no tienen. De estos últimos, **solo 282 y 287 contradicen la política obligatoria** comprobada. Sin enlaces duplicados ni tipos huérfanos en el conjunto SII revisado. |

### Configuración adicional para expedientes

Constancias/inscripciones y anexos ENLASE comparten proveedor, pero tienen efectos distintos. ENLASE configura `SinExpediente` y no compone ejecución de creación/vinculación automática de expedientes. No exigirle los registros de creación de expediente para habilitar un anexo.

| Tabla en `docuarchi` | Registro mínimo / regla |
| --- | --- |
| `tipo_doc_entrante` | Gabinete no vacío y `ra_auto_registro_expediente_id_auto_registro>0`. El repositorio de configuración de constancias los exige incluso si `util_Estado_Crea_ExpedienteSII=0`. `util_Estado_Crea_ExpedienteSII=1` habilita creación; `util_Estado_Multiple_expedienteSII=1` habilita multiplicidad según la planificación. |
| `ra_auto_registro_expediente` | Autorregistros **1 MERCANTIL**, **2 ESAL**, **3 RUP**, todos con `funcion_servicio_datos='ConsultarRadicado'`. Los 80 trámites vinculados al proveedor tienen autorregistro existente. |
| `ra_auto_campo_unico_expediente` | Campos de identidad con `estado_unico=1`, nombres de columna válidos y valores resolubles. En cada autorregistro 1–3 están `CODIGO_SERIE_TRD`, `CODIGO_SUB_SERIE_TRD`, `CODIGO_UNICO`, los tres obligatorios. |
| `ra_auto_campos_gestion_expediente` | Una configuración por autorregistro. Comprobado: fondo **1**, instrumento **3**, área **50**, serie **15**; subseries **19/20/21** para MERCANTIL/ESAL/RUP respectivamente. |
| `ra_de_fondo_documental`, `ra_registro_instrumento_archivistico`, `areas_depart_radicacion`, `series_documentales`, `subseries_documentales` | Deben existir los registros referenciados. Los IDs anteriores existen. El área se consulta por **`Codigo_Area`**, no por un supuesto ID de fila. No se auditó exhaustivamente toda la jerarquía de clasificación. |
| `tipo_unidad_conservacion`, `ra_tipo_expediente` | El puente de creación busca `NOMBRE_TIPO_UNIDAD='CARPETA CUATRO ALETAS' AND TIPO_UNIDAD=2`, y `NOMBRE_TIPO_EXPEDIENTE='HIBRIDO'`. Se encontró **una fila** para cada condición. El instrumento remite además al organigrama correspondiente; su jerarquía completa no fue validada. |
| `ra_dig_tipos_docum_lista_chequeo` | `UtilExpedienteRelacionado=1` identifica tipos secundarios cuando aplica la planificación de documentos relacionados. No es obligatorio que todos los tipos tengan esta bandera. |

Entre los 80 trámites SII, **16** habilitan creación y **2** habilitan multiplicidad: locales **213 y 288**. Otros dos trámites, **303 y 304**, tienen bandera de creación pero `Id_ser_servicioIntegracion=0` y carecen de autorregistro; se detectaron por el filtro amplio de inspección y **no se contabilizan como trámites SII habilitados**.

### Requisitos para crear un expediente nuevo desde SII

La creación automática corresponde al recorrido de **constancias/inscripciones**. Los anexos **ENLASE no crean expedientes automáticamente**. Para crear uno nuevo deben cumplirse todas estas condiciones:

1. **Trámite habilitado para crear expedientes.** En `docuarchi.tipo_doc_entrante`, el trámite local debe tener `Id_ser_servicioIntegracion=1`, asociado al proveedor SII activo, y **`util_Estado_Crea_ExpedienteSII=1`**. Su `nombre_gabinete_workflow` debe ser coherente con el destino de la tarea y su `ra_auto_registro_expediente_id_auto_registro` debe corresponder al gabinete: **1 MERCANTIL, 2 ESAL o 3 RUP**, según los registros comprobados en esta instalación.
2. **Autorregistro completo.** Debe existir en `ra_auto_registro_expediente` con función `ConsultarRadicado`; sus campos de identidad deben estar definidos en `ra_auto_campo_unico_expediente` y ser resolubles. La identidad configurada utiliza `CODIGO_SERIE_TRD`, `CODIGO_SUB_SERIE_TRD` y `CODIGO_UNICO`. Además, `ra_auto_campos_gestion_expediente` debe referenciar fondo, instrumento, área, serie y subserie válidos, junto con los catálogos de creación indicados en la tabla anterior.
3. **Datos suficientes de SII.** La inscripción y la consulta del sujeto deben permitir resolver una **matrícula válida para MERCANTIL/ESAL**, o un **número de proponente válido para RUP**, además de identificación y razón social. Esos datos permiten materializar los valores de identidad y los datos del expediente.
4. **Importación autorizada y destino disponible.** La tarea debe cumplir las validaciones de contexto y permisos, los documentos deben tener una tipología válida para la planificación y el almacenamiento debe estar disponible. También deben estar resueltos el usuario de gestión y la empresa de la sesión. Activar la bandera de creación no reemplaza estas validaciones.
5. **Ausencia de expediente con la misma identidad.** El sistema primero verifica la caché y busca el expediente físico. Si encuentra uno válido, **lo reutiliza**; si encuentra coincidencias ambiguas o conflictos, bloquea la operación. Solo crea cuando la búsqueda confirma que no existe un expediente correspondiente.

Si el trámite requiere manejar varios expedientes, también debe tener **`util_Estado_Multiple_expedienteSII=1`**. Esta bandera no es necesaria para crear un único expediente ni sustituye la habilitación de creación.

**No se debe insertar previamente el expediente ni sembrar la caché.** La aplicación crea el registro físico en `docuarchi.expediente_archivo` y persiste la caché y las relaciones correspondientes durante la ejecución. Configurar estos requisitos no crea por sí solo un expediente: la creación ocurre al ejecutar una importación válida.

### Configuración adicional para registrar tareas desde recibos

| Tabla en `workflowdocument` | Registro mínimo / regla |
| --- | --- |
| `ws_tipotramitesii_determina_gabinete` | `id_tipotramiteSII` elegido debe resolver `nombre_tramite`, descripción y `tipo_gabinete` existente. El nombre debe coincidir con el subtipo devuelto por SII, o con el tipo del recibo si no hay subtipo. Hay **81 mapeos**, sin gabinete inexistente ni nombre vacío; los desacuerdos con Docuarchi están detallados arriba. |
| `listado_actividades_workflow`, `ws_sedes_workflow` | Actividad válida y código de sede SII inequívoco. **16 filas** de sede, sin actividad huérfana ni código vacío; actividad 86 ambigua. |
| `rutas_workflow`, `configuracion_gabinete` | Ruta `REGISTROPUBLICO` activa y gabinete resuelto. El repositorio genera las filas de tarea en la transacción. |

La solicitud de registro valida recibo con patrón `^[SR][0-9]{9}$`, consulta SII de manera autoritativa y verifica que la respuesta corresponda al mismo recibo. No se reprodujo esa consulta durante la auditoría.

## Tablas de ejecución: filas que genera la aplicación

Estas tablas necesitan existir con su esquema correspondiente; **no necesitan semillas artificiales para activar SII**. No se deben borrar sus registros para intentar desbloquear una operación.

| Base | Tabla | Papel y relación |
| --- | --- | --- |
| Workflow | `inicio_tareas_workflow` | Identidad de la tarea y ruta. Para importar ya debe existir la tarea seleccionada; el registro por recibo la crea. |
| Workflow | `estados_tarea_workflow` | Tarea/actividad/asignación y estado. Importación normal requiere estado pendiente, seleccionado por el usuario de contexto, sin fecha de fin. ENLASE valida la tarea pendiente de la ruta, sin exigir esa misma asignación. |
| Workflow | `dat_adic_tarregistropublico` | Datos adicionales enlazados por `INICIO_TAREAS_WORKFLOW_ID_TAREA`: recibo, barras, trámite, gabinete e imagen. El nombre se construye con la ruta; no existe una tabla genérica `dat_adic_tar` que sustituya estas tablas. |
| Workflow | `f_w_e_registropublico` | Entrada externa del registro por recibo; conserva recibo, barras, gabinete y ruta. Se consulta para evitar recrear tareas existentes. |
| Workflow | `workflow_import_intent` | Cabecera: tarea, usuario/grupo, ruta, trámite local, proveedor, capability, recibo/referencia, estado y huella. Índice único de idempotencia **`(user_id,task_id,idempotency_key)`** presente. |
| Workflow | `workflow_import_intent_requirement` | Requisitos y resultado de validación, por `intent_id`. |
| Workflow | `workflow_import_intent_item` | Elemento externo, destino y resultado persistido: documento, expediente, almacenamiento, relación, índice y caché. No confundir `Completada` con comprobación física suficiente. |
| Workflow | `workflow_import_intent_transition` | Auditoría de cambios de estado/versiones. |
| Workflow | `workflow_import_inscription` | Plan por inscripción, identidad del sujeto, gabinete y expediente. Corresponde al recorrido de constancias/inscripciones. |
| Workflow | `workflow_import_related_document` | Evidencia/plan de relación y actualización de índices por documento. Se vincula por intención y documento/gabinete. |
| Workflow | `workflow_import_document_link_cache` | Caché de relación por tarea, imagen y gabinete; se verifica contra la relación física. |
| Workflow | `workflow_import_preview_descriptor` | Descriptor y contenido temporal de preview con usuario, tarea, recurso y vencimiento. Lo genera el servicio; no se leyó contenido BLOB. |
| Workflow | `workflow_registro_ruta_sii_outbox` | Relación posterior al alta de tarea: operación, ruta, tarea, recibo, gabinete, intentos y resultado. Índices únicos de operación y **`(route_id,receipt)`** presentes. |
| Docuarchi | `mercantil`, `esal`, `rup` | Gabinetes físicos. Campos de identificación y de índices definidos por el gabinete. Incluyen `ID`, `DISC`, `DBT`, `ENLASE`, `ID_EXPEDIENTE`, `MATRICULA`, `LIBRO`, `INSCRIPCION`; el código de barras físico se llama **`CODBARRAS`**, distinto de `CODIGO_BARRAS` en la tarea. |
| Docuarchi | `logdocuarchi` | Auditoría física usada también para reconciliar tarea y gabinete: `id_tran`, `ID_TAREA_WF`, `GABINETE`, operación `Registra`, módulo `WORKFLOW`. Es dependencia funcional de reconciliación, no solo una bitácora prescindible. |
| Docuarchi | `expediente_archivo` | Expediente físico, identidad configurada, clasificación y estado. Se crea o reutiliza según la planificación. |
| Docuarchi | `registro_producion_documental` | Producción del documento almacenado; relación con gabinete/imagen y, cuando aplica, expediente. |
| Docuarchi | `ra_cert_indice_expediente` | Índice electrónico del expediente, junto con su archivo XML. Un registro de caché no reemplaza estos efectos. |
| Docuarchi | `ra_rel_copia_wf_produccion` | Relación entre tarea/documento Workflow, producción e identidad de expediente cuando corresponde. |
| Docuarchi | `ra_sii_cache_exepediente` | Caché de expediente por **`Matricula,NombreGabinete`**, con `IdExpediente` válido. Nombre histórico escrito exactamente así. Índice único de ese par presente. |
| Docuarchi | `ra_relacion_radicado_externo_expediente` | Relación persistida entre referencia SII y expediente. La importación verifica el par; el gateway de recibo exige una relación inequívoca para el recibo. |
| Docuarchi | `ra_ser_intento_serviciointegracion` | Telemetría automática de token, consultas y descarga; enlaza el proveedor activo. |

Las **ocho tablas `workflow_import_*`** de la tabla anterior y el outbox existen en `workflowdocument`, todas con motor **InnoDB**. También existen las columnas `capability` y `provider_reference` de la cabecera, y las columnas de estado de ejecución y planificación observadas. Esta comprobación no sustituye una comparación exhaustiva de todo el DDL ni una prueba transaccional.

### Almacenamiento compartido que SII también necesita

En `docuarchi` deben existir las tablas y filas de almacenamiento que utiliza `ClassAlmacenamiento`, aunque no sean exclusivas de SII:

| Tabla | Condición comprobada |
| --- | --- |
| `system1` | Una configuración para cada gabinete MERCANTIL/ESAL/RUP, con disco y contadores. |
| `system1rut` | Cada gabinete tiene **una ruta de almacenamiento activa `tipo_rut=1`** y no vacía. MERCANTIL y RUP también tienen ruta tipo 3; esa segunda función no es una duplicidad de la ruta de almacenamiento. |
| `disco_detalle` | Una fila para el disco activo de cada gabinete. Sus contadores los mantiene el almacenamiento. |
| `detalle_gabienete` | Definición de campos del gabinete; el índice moderno cruza esta definición con las columnas físicas de `information_schema`. `ENLASE`, `ID_EXPEDIENTE`, `MATRICULA`, `LIBRO`, `INSCRIPCION` están definidos una vez en cada uno de los tres gabinetes. |
| `da_extension` | Existen `.PDF` y `.TIF` y su configuración de almacenamiento. |
| `ra_tipo_documento` | Existe **ID 16, `DOCUMENTO ELECTRONICO`**, activo. Es la clase que solicita el almacenamiento moderno de documentos SII. |
| `config_gabinete_detalle` | Tabla existente de configuración del acceso físico. No se consultaron autenticaciones ni se verificó el servicio de archivos. |

Los archivos del gabinete y los índices XML deben existir y ser accesibles para la identidad de ejecución de IIS. Un `SELECT` no certifica escritura, ACL, espacio disponible ni autenticación contra SII.

## Estado observado de los registros generados

- `ra_sii_cache_exepediente`: **56 filas**, sin expediente huérfano, sin identidad vacía y sin duplicidad del par matrícula/gabinete.
- `ra_relacion_radicado_externo_expediente`: **58 filas**, sin expediente huérfano y sin duplicados del par referencia/expediente; **13 referencias** tienen multiplicidad, según el hallazgo condicional.
- Outbox de registro: **9 filas**, todas en `NO_APLICA`; ese estado indica que no se aplicó relación de expediente, no que la tarea no se haya registrado. No se detectaron estados pendientes en este agregado.
- Intenciones ENLASE: **44 `Completada`**, **1 `Parcial`**, **1 `ResultadoIncierto`**. Los dos casos no completados tienen códigos `DOCUMENT_STORAGE_PREPARATION_FAILED` y `ENLASE_STORAGE_UNCERTAIN`. Requieren revisión individual/reconciliación antes de reintentar almacenamiento.
- Hay **73 intenciones con capability vacío**, compatibles con registros anteriores a la persistencia de esta distinción. No se reclasifican automáticamente como una capability concreta. En esa cohorte hay **16 elementos marcados `Completada`** cuyos subestados de almacenamiento o índice no están confirmados; son evidencia histórica insuficiente, no prueba de pérdida de archivo.
- En `workflow_import_related_document` hay **1 índice de gabinete `Fallido` y 8 `ResultadoIncierto`** con relación `Correcta`. La bitácora mezcla recorridos/fechas; el agregado no prueba que una importación actual reproduzca esos estados.

Estos conteos son exactos para las consultas ejecutadas, tomadas en momentos sucesivos, sin snapshot transaccional común. No se usó `TABLE_ROWS` aproximado para estos resultados.

## Caminos heredados y condicionales

`ra_sii_cahche_inscripcion`, `ra_sii_cache_vinculacion` y `ra_sii_cache_actualiza_indice` existen en `docuarchi` y pertenecen al código heredado/cachés auxiliares. No se requiere sembrarlos para iniciar una importación moderna. Se conserva la escritura histórica **`cahche`** en el primer nombre.

`workflowdocument.wf_int_sii_registro_tarea_rue_virtual` es una **tabla**, no una vista, en esta instalación. Corresponde al recorrido heredado RUE/virtual; no es requisito de todas las importaciones.

`docuarchi.sii_migra_registro`, `sii_migra_registro_imagen` e `imp_02_migra_sii_fecha` pertenecen a migración; no son prerrequisitos de constancias ni de ENLASE. `workflowdocument.ws_estado_ruta_documentos_sii` y el endpoint configurado `recibirCambioEstadoRadicado` corresponden a notificación de estados; no deben confundirse con la consulta/descarga del cliente moderno. También existe un endpoint heredado `consultarInformacionSello` en configuración; el cliente moderno construye sus métodos desde la base de `solicitarToken`.

`ra_ser_tipos_serviciointegracion` no aparece entre las tablas de estas dos bases y no se identificó como dependencia del recorrido moderno; no se propone crearla por similitud de nombre. Tampoco se necesita una tabla `gabinete` genérica: los catálogos efectivos y las tablas físicas están identificados arriba.

## Secuencia de corrección propuesta

1. Resolver los catálogos de **282 y 287**: asociar las tipologías de negocio correctas, o cambiar la obligación solo si esa es la política aprobada del trámite. No asignar una tipología arbitraria para superar el preflight.
2. Alinear el nombre utilizado por el mapeo **64** y `Descripcion_Doc` del trámite **261**, revisando las tareas que conservan el nombre histórico. Acordar gabinetes de mapeos **60 y 65** antes de tocar registros.
3. Definir la selección correcta de sede para actividad **86**; si las filas son por usuario, ajustar la resolución para respetar esa dimensión. Limpiar el duplicado de permisos únicamente después de comparar todos sus campos.
4. Revisar individualmente las operaciones inciertas y la convivencia entre recibos con múltiples expedientes y el gateway de registro que exige uno. Conservar evidencias y claves idempotentes.

La presente entrega documenta el diagnóstico. No aplica ninguna de estas correcciones ni ejecuta migraciones de esquema.

## Trazabilidad al código y esquema

Rutas relativas a la raíz del repositorio:

| Componente | Archivo y punto de entrada |
| --- | --- |
| Contexto, conexiones y separación ENLASE | `webservice/WebServiceImportarServicioWebModern.asmx.vb`, `TryBuildImportContext`, `Compose`, `ResolveProvider`. |
| Credenciales y URL | `Integracionccv/Class_ws_usuarioworkflowsii.vb`; `Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiExternalImportProviderClient.vb`, `Endpoint`. |
| Activación del servicio | `ServiciosIntegracion/ClassAdjuntaDocumentoServicioIntegracion.vb`; `ServiciosIntegracion/Class_ra_ser_servicioIntegracion.vb`. |
| Nombre del trámite y referencias SII | `radicador/Class_tipo_doc_entrante.vb`, `RetornaIdTipoTramitePorNombreTipo`; `workflow/Class_configuracion_listado_ruta.vb`; `workflow/Class_DAT_ADIC_TAR.vb`, `SolicitaReciboCodigoBarrasSII`. |
| Autorización | `Infrastructure/Workflow/ImportarServicioWeb/MySqlSiiImportAuthorizationRepository.vb`. |
| Preflight y tipología | `Services/Workflow/ImportarServicioWeb/ServicioPreflightImportacion.vb`; `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportDocumentTypeCatalogRepository.vb`; `MySqlImportDocumentTypeResolver.vb`. |
| Expediente e identidad | `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportExpedientConfigurationRepository.vb`, `MySqlPhysicalExpedientIdentityLookup.vb`; `Infrastructure/Workflow/ImportarServicioWeb/Expedients/ModernExpedientMutationBridge.vb`. |
| Persistencia e índices | `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportIntentRepository.vb`, `MySqlImportExpedientCacheRepository.vb`; `Infrastructure/Workflow/ImportarServicioWeb/Expedients/LegacySiiDocumentIndexPhysicalGateway.vb`. |
| Almacenamiento y reconciliación | `Infrastructure/Workflow/ImportarServicioWeb/Storage/LegacyImportDocumentStorageAdapter.vb`, `LegacyEnlaseImportDocumentStorageAdapter.vb`; `workflow/ClassAlmacenamiento.vb`; `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportReconciliationRepository.vb`. |
| Registro por recibo y separación de bases | `webservice/WebServiceWorkflow.asmx.vb`, composición del registro; `Services/Workflow/RegistroTareaRutaSii/ServicioRegistroTareaRutaSii.vb`; `Infrastructure/Repositories/Workflow/RegistroTareaRutaSii/MySqlRegistroTareaRutaSiiRepository.vb`, que incluye `MySqlRelacionRutaSiiGateway`. El repositorio usa Workflow y el gateway de relación **Docuarchi**. |

Los scripts originales están bajo `ImportarServicioWeb/DOC-52-.../Sql`, `DOC-53-.../Sql`, `DOC-56-.../Sql`, `DOC-67-creacion-vinculacion-expediente/Sql`, `DOC-69-lista-preview-incripciones/Sql`; ENLASE agrega `ImportarServiciWebEnlace/DOC-81-preparacion-persistencia-reconciliacion/Sql/001-add-intent-capability.sql`. El outbox corresponde a `RegistroTareaRuta/DOC-87-correccion-registro-recibo-ruta-sii/SQL/01-apply-workflow-outbox.sql`. Se consultaron como referencia, sin ejecutarlos.

El archivo [consultas-control.sql](consultas-control.sql) reproduce comprobaciones seleccionadas de esta auditoría. Contiene únicamente `SELECT`, con bases calificadas y proyecciones que no exponen secretos ni documentos.
