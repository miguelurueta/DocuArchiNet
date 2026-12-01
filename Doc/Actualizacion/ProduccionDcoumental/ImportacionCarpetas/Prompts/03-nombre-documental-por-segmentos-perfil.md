# Prompt 03 — Configurar Nombre documental por segmentos en el perfil

## Rol esperado

Actúa como arquitecto y desarrollador de DocuArchiNet, con experiencia en ASP.NET WebForms, VB.NET, JavaScript, .NET Framework 4.6.1 y MySQL 5.1.

## Objetivo y alcance aprobado

Implementa una configuración opcional del perfil de importación de carpetas para construir el valor de `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` del registro creado por el escritor documental, a partir del nombre completo del archivo o de uno o varios segmentos. Incluye la opción **Quitar extensión** y una previsualización del resultado. El escritor inspeccionado utiliza una conexión DA; no fijes RA como destino de esta escritura ni deduzcas la base física por el nombre de las tablas.

Este campo alimenta la columna **NOMBRE** del listado de documentos de Producción Documental mostrado en la grabación del usuario. La consulta `Lista_documentos_relacionados_expediente_producion` de `Gestion/ClassGaProducionDocumental.vb` lo proyecta como `SEGUNDO_NOMBRE_DOCUMENTO AS NOMBRE`.

La instrucción final del usuario delimita el efecto: **solo modificar ese campo; el resto queda igual**. No propagues el nombre compuesto al gabinete, al índice del expediente ni al nombre técnico del archivo. La propuesta anterior de mantener iguales los nombres en todos los destinos queda descartada para esta funcionalidad.

Restricción adicional del usuario: **no modificar la función de almacenamiento**. Conserva intacto `workflow/ClassAlmacenamiento.vb`, incluidas las firmas, parámetros y lógica de `AlmacenamientoDocumentoProduccionDocumental` y `Almacenamiento`. La composición y asignación del Nombre del listado documental deben resolverse desde el módulo de importación.

Este documento especifica una implementación futura. Su creación no implementa la función ni autoriza operaciones sobre ambientes o datos reales.

## Contexto y lectura inicial

Trabaja en `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, la [guía de ejecución](../00-guia-ejecucion-prompts.md), el [prompt de perfiles](../02-prompt-implementacion-perfil-importacion.md), el [prompt de almacenamiento](../09-prompt-almacenamiento-incorporacion.md), el [prompt de corrección manual](01-corregir-nombre-recibido.md) y los contratos vigentes de `Diseno/`.

Inspecciona el estado actual de la carpeta principal y conserva los cambios locales. Comprueba qué partes de DOC-130 ya están implementadas, registradas o pendientes; no utilices los estados históricos de esta exploración como evidencia de su estado actual.

El gabinete `ordenreapracion` aportado por el usuario no tiene una columna `NOMBRE`. `NOMBRETITULAR` es un campo de negocio independiente. La función debe operar sin exigir que exista `NOMBRE` en la tabla del gabinete, sin añadir columnas al gabinete y sin reutilizar `NOMBRETITULAR`.

## Hallazgos de la verificación

- En `workflow/ClassAlmacenamiento.vb`, `Almacenamiento` abre una conexión mediante `Dbase_Conction_Mysql_DA`. Con esa conexión escribe `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` cuando aplica inventario y `ra_cert_indice_expediente.segundo_nombre` cuando corresponde la incorporación al expediente electrónico. La asignación nueva se limita a la primera columna y conserva la segunda.
- El listado de `Gestion/ClassGaProducionDocumental.vb` consulta mediante `Dbase_Conction_Mysql_RA`, mientras el comprobador documental de importación lee el inventario y el índice mediante DA. Esto identifica conexiones lógicas; no demuestra que apunten a la misma base física. Antes de habilitar la función, acredita la correspondencia del registro que se escribe con el que presenta el listado usando los mecanismos de autoridad y comprobación existentes. Si esa correspondencia no está acreditada, devuelve una incidencia de capacidad o contexto, sin escribir en otra base como alternativa ni replicar registros para hacer coincidir las vistas. No registres ni expongas cadenas de conexión.
- `PerfilImportacionCatalogAdapter.Documento.vb/LeerAlmacenamiento` compara actualmente el segundo nombre del inventario y el nombre del índice contra `comando.NombreEfectivo`. Cambiar solo el campo del inventario sin adaptar esta comprobación provoca un rechazo que puede mantener el resultado incierto.
- La prueba existente `tests/ImportacionCarpetasBehaviorTests.cs/DocumentVerificationCases` incluye el cambio aislado de `segundo_nombre` y comprueba su rechazo. La ejecución local realizada durante la exploración pasó con datos sintéticos y sin conexión a base de datos. Acredita la restricción actual, no la futura selección de segmentos ni la asignación posterior.
- El campo también interviene en búsquedas de Producción Documental, selección de documentos en radicación y textos precargados por `Genera_Interface_Radicacion_Entrante`. No lo describas como un dato consumido exclusivamente por la columna del video.
- En las rutas de apertura y descarga revisadas, el documento se localiza mediante IDs, gabinete y ruta física; `WebFormDaDescarga.aspx.vb` utiliza el nombre del archivo físico para la descarga individual. La retirada de extensión de este campo no debe trasladarse al nombre técnico ni al formato del documento. Estos hallazgos de código no sustituyen las pruebas de regresión de la implementación.

## Comportamiento funcional

1. Añade al editor del perfil una configuración claramente identificada como **Nombre del listado documental**. Debe distinguirse de Nombre del expediente y de los índices del gabinete.
2. Permite elegir **Nombre completo**, **Un segmento** o **Varios segmentos**. El origen de esta composición es el nombre original del archivo recibido, sin la ruta de carpetas.
3. Para extraer segmentos, configura un separador literal. Presenta las posiciones desde **1** y admite segmentos no consecutivos. Conserva los límites existentes cuando sean aplicables y valida también en servidor.
4. Como comportamiento inicial propuesto, une los segmentos en su orden original con el mismo separador de entrada. Este criterio concreta una decisión todavía no confirmada por el usuario; descríbelo en el diseño antes de implementar y no atribuyas autorización a un orden arbitrario, reordenamiento o separador de salida configurable.
5. Incluye **Quitar extensión** para el nombre completo y para uno o varios segmentos. En una configuración nueva, déjala desactivada de forma predeterminada. La ausencia de esta configuración debe conservar exactamente el comportamiento anterior.
6. Separa la última extensión del nombre antes de dividir el nombre base. Compón el resultado y añade la extensión original una sola vez cuando Quitar extensión esté desactivado. Si está activado, omítela únicamente del valor de `SEGUNDO_NOMBRE_DOCUMENTO`. Conserva los puntos interiores del nombre base.
7. Si el nombre no tiene extensión, no inventes una. La admisión o rechazo del archivo sigue dependiendo de las comprobaciones de formato existentes.
8. Conserva las posiciones de segmentos vacíos causados por separadores repetidos. No filtres segmentos vacíos antes de numerarlos. Rechaza una selección vacía, posiciones repetidas o inválidas, segmentos solicitados inexistentes y segmentos seleccionados sin contenido útil. Informa el archivo y la posición que requieren corrección sin omitir partes silenciosamente.
9. Valida el resultado completo contra las restricciones reales de `SEGUNDO_NOMBRE_DOCUMENTO`: longitud, representación y caracteres admitidos. No trunques, sustituyas caracteres ni retires restricciones existentes sobre comillas para hacer pasar un valor incompatible.
10. Reutiliza el ensayo del perfil y la preparación de la importación para mostrar el nombre resultante antes de confirmar. La previsualización debe concordar con el servidor y no iniciar almacenamiento.

## Ejemplos de aceptación

Entrada: `001-FACTURA-2026-CLIENTE.pdf`. Separador: `-`. Las posiciones de la interfaz empiezan en 1.

| Extracción | Selección | Quitar extensión | SEGUNDO_NOMBRE_DOCUMENTO |
|---|---|---|---|
| Nombre completo | No aplica | No | `001-FACTURA-2026-CLIENTE.pdf` |
| Nombre completo | No aplica | Sí | `001-FACTURA-2026-CLIENTE` |
| Un segmento | 2 | No | `FACTURA.pdf` |
| Un segmento | 2 | Sí | `FACTURA` |
| Varios segmentos | 2 y 4 | No | `FACTURA-CLIENTE.pdf` |
| Varios segmentos | 2 y 4 | Sí | `FACTURA-CLIENTE` |

Para estos casos, los demás valores deben coincidir con los que produciría la misma importación sin esta configuración. El nombre original y la copia técnica no se convierten en `FACTURA-CLIENTE` por activar esta regla.

## Datos y comportamientos que deben conservarse

- `Archivo.NombreOriginal`, ruta relativa, identidades de lote, raíz y archivo, staging, contenido, bytes y huella del archivo recibido.
- Nombre físico o técnico del archivo y su extensión; formato, tipo de archivo, paginación y procesamiento documental.
- `ra_cert_indice_expediente.segundo_nombre` y los demás datos de incorporación al expediente.
- El campo `NOMBRE` de cualquier gabinete que lo tenga, sus índices, campos de negocio, tipología, clasificación y permisos.
- Las transformaciones actuales para otros índices y claves de proveedores.
- Estados, revisiones y coordinación operativa existentes, salvo las extensiones de contrato estrictamente necesarias para fijar y verificar el nuevo valor.
- El comportamiento de las importaciones sin esta configuración y de los documentos ya almacenados. No aplicar actualizaciones masivas ni un renombrado retroactivo.
- La corrección manual de DOC-130, sus reglas de elegibilidad y sus efectos actuales. Esta funcionalidad no la reemplaza ni amplía su alcance.
- Las funciones del escritor compartido en `workflow/ClassAlmacenamiento.vb`: no añadir parámetros, sobrecargas, callbacks, consultas, variables de sesión ni ramas específicas para esta función.

Conservar el resto significa mantener su comportamiento vigente, incluido el de DOC-130 cuando corresponda; no deshacer correcciones manuales existentes. Los consumidores que ya leen `SEGUNDO_NOMBRE_DOCUMENTO` mostrarán o buscarán el nuevo valor por su funcionamiento actual. Ese efecto de lectura es esperado y no autoriza escribirlo en otras columnas ni modificar las funciones de búsquedas o radicación.

## Exploración técnica antes de editar

Verifica las responsabilidades y consumidores reales de estos archivos, relativos a la raíz del repositorio:

| Área | Rutas o puntos iniciales |
|---|---|
| Editor y transporte del perfil | `js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js`, `PerfilImportacionApi.js`, DTOs y ASMX actuales del perfil |
| Contrato y resolución | `Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb`, `Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb`, `ValidadorPerfilImportacion.vb`, `PerfilImportacionJson.vb` |
| Persistencia del perfil | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlPerfilImportacionRepository.vb` |
| Preparación y fijación | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb`, preparación segmentada, materialización de valores y persistencia del plan/lote |
| Composición documental | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb`, adaptadores documentales y `PerfilImportacionCatalogAdapter.Documento.vb` |
| Escritor y consumidores, solo inspección | `workflow/ClassAlmacenamiento.vb`, `Gestion/ClassGaProducionDocumental.vb` y los consumidores de `SEGUNDO_NOMBRE_DOCUMENTO`; no modificar el escritor compartido ni sustituir en el listado la lectura del campo persistido |
| Asignación específica de importación | Coordinador/adaptador de importación y repositorios propios del módulo; localizar el punto posterior al retorno durable del escritor y anterior a la confirmación del mismo intento |
| Corrección y recuperación | Modelos, coordinador y repositorio de corrección de nombre, checkpoints V2, reconciliación y consolidación |
| Consumidores, solo inspección y regresión | Listado y búsquedas en `Gestion/ClassGaProducionDocumental.vb`, selección de documentos en `webservice/WebServiceRadicacion.asmx.vb`, textos precargados de radicación y apertura/descarga por IDs y ruta física |
| Pruebas | Suites actuales de perfil, editor, importación, almacenamiento y recuperación en `tests/` |

Documenta primero los archivos concretos que necesitan cambios, su responsabilidad y la separación de valores que se propone. El inventario de rutas es una guía de inspección, no una orden de modificar todos esos componentes.

Antes de editar código, concreta las tareas de implementación con área, archivos, criterio de aceptación y verificación. Incluye expresamente la asignación aislada, la adaptación del comprobador, la recuperación y la correspondencia DA/RA. Mantén separados los hallazgos ya comprobados y los comportamientos nuevos que todavía requieren implementación y pruebas.

## Asignación desde la importación sin modificar el escritor

El flujo actual combina conceptos que esta función debe mantener separados:

- `NombreDocumento` se asigna al campo automático `NOMBRE` del gabinete.
- El nombre de la copia de trabajo se usa como nombre documental al llamar al escritor.
- El escritor construye el valor para `SEGUNDO_NOMBRE_DOCUMENTO` y reutiliza ese dato en la incorporación al índice del expediente.
- Los comprobadores actuales pueden exigir igualdad entre esos nombres.

Conserva estos valores y la llamada actual al escritor. No cambies `NombreEfectivo`, no renombres la copia para esta función ni sustituyas una variable compartida: esas acciones afectarían destinos que el usuario excluyó.

Diseña una fase interna y específica de importación para asignar únicamente `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` al registro recién creado por el mismo intento. Debe ejecutarse en servidor después de acreditar el retorno del escritor y antes de confirmar el documento como completado. No es una edición manual de datos existentes, una reparación administrativa ni una actualización masiva.

El recorrido V2 existente observa de forma durable `DocumentoId` e `InventarioId` mediante `ObservarRetorno` antes de la verificación y el checkpoint finales. Evalúa ese límite para integrar la fase; no supongas que la observación por sí sola demuestra éxito. Comprueba el documento, la relación del inventario con el gabinete y expediente, la pertenencia y el estado del intento mediante las evidencias autorizadas actuales. El flujo V1 y cualquier recuperación habilitada también requieren un tratamiento explícito y compatible.

La asignación debe cumplir estas garantías:

1. Usar el valor fijado en el plan y los IDs conocidos del mismo intento, con autorización del servidor. No admitir un nombre libre ni IDs de inventario aportados por el navegador para ejecutar esta fase.
2. Actualizar solo `SEGUNDO_NOMBRE_DOCUMENTO` en el mismo destino documental DA utilizado por el escritor, mediante parámetros y una condición acotada que compruebe identidad, contexto y valor esperado. No confundir la conexión RA de planes/lotes con la conexión del registro documental. Cero filas, un conflicto o una relación no unívoca deben resolverse sin atribuir éxito; no buscar el documento por nombre.
3. Contemplar que el registro ya contenga el valor objetivo tras una respuesta perdida. Validar la identidad y evidencia antes de reconocer ese caso como repetición; no sobrescribir un cambio ajeno.
4. Registrar la asignación y su evidencia con la coordinación transaccional que corresponda. No declarar una transacción única con el escritor legacy: hay dos efectos separados y una ventana entre ambos que debe quedar documentada y cubierta por recuperación.
5. No confirmar el archivo ni consolidarlo como completado hasta comprobar el nombre final y el resto de los efectos requeridos. Si la fase falla, conservar IDs, evidencias y la situación pendiente o incierta del mismo intento; nunca repetir el escritor para completar solo el nombre.
6. Al recuperar después de una interrupción, resolver la asignación pendiente o reconocer su aplicación previa sobre el mismo registro. No crear otro documento ni omitir la fase porque el escritor ya haya retornado.
7. Mantener las consultas de comprobación y control exclusivamente `SELECT`. La asignación debe ser una operación de escritura explícita del repositorio de importación; no ocultar un `UPDATE` dentro del comprobador ni dentro de una consulta de lectura.

Ajusta los comprobadores del módulo de importación para contrastar cada destino con su valor correspondiente y distinguir el momento anterior y posterior a la asignación. No desactives verificaciones de integridad ni exijas igualdad del nombre nuevo con el del gabinete o el índice. Las consultas del listado siguen mostrando el campo persistido, sin simular el cambio mediante un alias calculado.

La comprobación final debe usar esta correspondencia:

| Destino comprobado | Valor esperado |
|---|---|
| `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` | Resultado de la composición fijada en el plan, si existe configuración; comportamiento vigente si está ausente |
| `ra_cert_indice_expediente.segundo_nombre` | Nombre que corresponde al almacenamiento vigente del mismo intento, incluida la corrección manual existente cuando aplique; no el resultado nuevo de segmentos |
| Campo físico `NOMBRE` del gabinete | Reglas y nombre efectivo vigentes, conservando el tratamiento actual de campo ausente o no visible |
| Formato, archivo físico, IDs, expediente y demás valores | Evidencias y valores vigentes de almacenamiento, sin derivarlos del texto transformado |

Antes de la asignación, acredita el retorno y las relaciones sin confundir el nombre provisional escrito por legacy con un nombre final ya transformado. Después de la asignación, exige el valor fijado en el plan. La recuperación, reconciliación, comprobación final y consolidación deben reconocer esa misma fase y correspondencia; no basta adaptar únicamente el camino exitoso inmediato.

Toda esta fase pertenece a la misma ejecución de importación. No añadir una segunda operación manual desde el navegador, un trigger de base de datos ni un proceso general de renombrado. Si no puedes satisfacer estas garantías manteniendo intacto el escritor, presenta la limitación y una alternativa de diseño; no elimines la restricción del usuario.

## Persistencia, compatibilidad y recuperación

1. Evalúa una configuración o regla opcional específica para este destino documental. No la disfraces como un índice de un gabinete que carece de `NOMBRE` ni amplíes indiscriminadamente los destinos de las reglas actuales.
2. Reutiliza los documentos JSON y snapshots existentes cuando permitan conservar el alcance. El perfil ya persiste reglas en `regla_doc`; una selección múltiple no justifica por sí sola agregar columnas o tablas.
3. Conserva las representaciones y huellas históricas cuando la nueva configuración esté ausente. Omite las propiedades nuevas cuando no apliquen y mantén el contrato de extracción de un segmento usado por las reglas anteriores.
4. Resuelve y valida el valor durante la preparación; vincúlalo al perfil y al plan confirmados. Al reanudar, verificar o recuperar, utiliza ese mismo valor y no una nueva publicación del perfil ni una modificación enviada por el cliente.
5. Comprueba el transporte de este dato por la preparación segmentada, confirmación, reserva, retorno del escritor, asignación específica y recuperación. No añadas otra invocación documental, una reserva independiente ni una segunda orden del navegador para asignar el nombre.
6. Analiza explícitamente la interacción con DOC-130: la composición se origina en `NombreOriginal`, mientras la corrección manual mantiene su función vigente sobre el almacenamiento. Documenta y prueba la precedencia para que no cambie de forma implícita entre preparación, guardado y recuperación.
7. No debilites las huellas ni los controles de idempotencia. Documenta cómo el nuevo valor queda fijado y verificado sin alterar evidencias históricas.

## Pruebas requeridas

Amplía los harnesses y fixtures existentes con pruebas significativas de:

- Todos los ejemplos de aceptación, incluida la selección no consecutiva 2 y 4.
- Conversión de posiciones de interfaz desde 1 al contrato interno sin desplazamientos.
- Separadores literales de uno o varios caracteres, repetidos y con segmentos vacíos.
- Posiciones ausentes, repetidas, fuera de rango y selección vacía, con mensajes legibles.
- Extensión activada/desactivada, mayúsculas, varios puntos interiores y ausencia de extensión, manteniendo las restricciones actuales de formatos admitidos.
- Límites y caracteres del destino, sin truncamiento ni saneamiento silencioso.
- Persistencia, reapertura del editor, ensayo y revisión del plan con el mismo resultado.
- Compatibilidad de perfiles, planes y evidencias anteriores sin esta configuración.
- Gabinete sin columna `NOMBRE`, como `ordenreapracion`, y gabinete que sí la tenga.
- Guardado que solo cambia `SEGUNDO_NOMBRE_DOCUMENTO`: comprobar expresamente que los valores del gabinete, `ra_cert_indice_expediente.segundo_nombre`, nombres técnicos y contenido conservan su comportamiento.
- El archivo `workflow/ClassAlmacenamiento.vb` permanece sin cambios y las demás llamadas al escritor conservan sus resultados predeterminados.
- Repetición, pérdida de acuse, recuperación y comprobación final del mismo intento, sin nuevos documentos ni valores recalculados.
- Interrupción después del retorno durable y antes de asignar el nombre; asignación aplicada con acuse perdido; fallo antes del checkpoint final; valor cambiado por otra operación. La recuperación debe completar o rechazar con evidencia la fase pendiente sin invocar otra vez el escritor.
- Ausencia o incompatibilidad de IDs/evidencias y filas no pertenecientes al intento: ninguna asignación. Fallo de la asignación: ningún éxito final ni consolidación prematura.
- Las operaciones de lectura y comprobación no producen escrituras; la asignación queda limitada a la operación explícita de importación.
- Convivencia con DOC-130 sin modificar la semántica de la corrección manual.
- Comprobador adaptado: acepta el nombre compuesto del inventario y conserva los nombres anteriores del índice y gabinete; sigue rechazando un valor distinto del plan, IDs ajenos, formatos incompatibles y relaciones incorrectas. Conserva los casos históricos de `DocumentVerificationCases` para importaciones sin configuración.
- Correspondencia del destino: la asignación usa el origen DA del escritor y la lectura del listado corresponde al mismo registro. Con conexiones o recursos incompatibles, no hay asignación ni escritura alternativa en RA. Utiliza dobles de conexiones y datos para verificarlo localmente; una comprobación de ambiente real requiere su alcance autorizado.
- Listado y búsquedas por el nuevo nombre con y sin extensión, incluida la selección de documentos en radicación y sus textos precargados. Verifica que no se propague el cambio a otras columnas ni se modifique la lógica existente de esos consumidores.
- Apertura y descarga individual o múltiple conservan la localización por IDs/gabinete, rutas físicas, formato y contenido cuando el nombre del inventario no tiene extensión. No certifiques estos recorridos únicamente por una búsqueda de cadenas en el código.

Ejecuta las comprobaciones locales pertinentes. La revisión de cadenas de código no sustituye una prueba de comportamiento de la escritura y sus consumidores. Para un cambio exclusivamente documental, no ejecutes pruebas de producto por el mero hecho de crear o editar este prompt.

## Restricciones de ejecución y entrega

- Mantén las tecnologías, fronteras y experiencia moderna oficial existentes.
- No modifiques `workflow/ClassAlmacenamiento.vb` ni las firmas o lógica de sus funciones de almacenamiento. Limita la nueva asignación a la coordinación y persistencia propias de importación.
- No ejecutes E2E autenticadas, carga real ni migraciones sobre un ambiente sin autorización explícita para ese ambiente, cuentas y datos. Lee el runbook correspondiente antes de una ejecución autenticada autorizada; los controles serán exclusivamente `SELECT`.
- Si resulta imprescindible ampliar el esquema, justifícalo y entrega SQL manual compatible con MySQL 5.1. No ejecutes DDL automáticamente ni supongas soporte de JSON nativo.
- No guardes ni imprimas secretos. Conserva staging y evidencias de ejecución en ubicaciones locales excluidas de Git.
- Entrega los cambios en la carpeta principal, registra únicamente los correspondientes a esta implementación y comunica su estado de sincronización con el remoto.
- Informa los archivos afectados, decisiones de composición adoptadas, validaciones ejecutadas y limitaciones pendientes. Demuestra especialmente que solo el nombre del listado documental recibe la transformación del perfil.
