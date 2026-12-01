# Prompt 03 — Configurar Nombre documental por segmentos en el perfil

## Rol esperado

Actúa como arquitecto y desarrollador de DocuArchiNet, con experiencia en ASP.NET WebForms, VB.NET, JavaScript, .NET Framework 4.6.1 y MySQL 5.1.

## Objetivo y alcance aprobado

Implementa una configuración opcional del perfil de importación de carpetas para construir el valor de `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` del registro creado por el escritor documental, a partir del nombre completo del archivo o de uno o varios segmentos. Incluye la opción **Quitar extensión** y una previsualización del resultado. El escritor inspeccionado utiliza una conexión DA; no fijes RA como destino de esta escritura ni deduzcas la base física por el nombre de las tablas.

Este campo alimenta la columna **NOMBRE** del listado de documentos de Producción Documental mostrado en la grabación del usuario. La consulta `Lista_documentos_relacionados_expediente_producion` de `Gestion/ClassGaProducionDocumental.vb` lo proyecta como `SEGUNDO_NOMBRE_DOCUMENTO AS NOMBRE`.

La instrucción final del usuario delimita el efecto: **solo modificar ese campo; el resto queda igual**. No propagues el nombre compuesto al gabinete, al índice del expediente ni al nombre técnico del archivo. La propuesta anterior de mantener iguales los nombres en todos los destinos queda descartada para esta funcionalidad.

Restricción adicional del usuario: **no modificar la función de almacenamiento**. Conserva intacto `workflow/ClassAlmacenamiento.vb`, incluidas las firmas, parámetros y lógica de `AlmacenamientoDocumentoProduccionDocumental` y `Almacenamiento`. La composición y asignación del Nombre del listado documental deben resolverse desde el módulo de importación.

Este documento especifica una implementación futura. Su creación no implementa la función ni autoriza operaciones sobre ambientes o datos reales.

El diseño y el desglose de tareas se mantienen en este mismo prompt. Completar o revisar este documento no requiere crear un cambio OpenSpec ni otros archivos de planificación. No implementes código por una instrucción de continuar trabajando en el prompt; la implementación requiere una instrucción explícita posterior.

Cuando se autorice implementar, diseña las pruebas y ejecuta primero la línea base y las pruebas de caracterización descritas en este documento. No modifiques código de producto hasta acreditar esa base. Las pruebas de la función nueva se preparan antes de su comportamiento correspondiente y pueden fallar inicialmente por su ausencia; después deben pasar junto con toda la regresión seleccionada. Este procedimiento reduce el riesgo y permite detectar regresiones, pero no garantiza su ausencia absoluta.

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

Antes de editar código, contrasta el diseño y las tareas de este prompt con las rutas vigentes y concreta únicamente los ajustes necesarios. Incluye expresamente la asignación aislada, la adaptación del comprobador, la recuperación y la correspondencia DA/RA. Mantén separados los hallazgos ya comprobados y los comportamientos nuevos que todavía requieren implementación y pruebas.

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

## Diseño técnico propuesto

Las decisiones D-01 a D-08 concretan una solución para implementar posteriormente. Los nombres de propiedades y componentes nuevos que se citan son propuestas de contrato, no elementos ya presentes en el producto. La selección múltiple y Quitar extensión están dentro del alcance aprobado; conservar el orden original y el separador de entrada sigue siendo el criterio inicial propuesto para la composición.

### D-01 — Configuración opcional específica

Propón una propiedad opcional `NombreListadoDocumental` en `ConfiguracionPerfilImportacion`. Su ausencia conserva la ruta histórica completa; no añadas un indicador global de activación ni crees una regla de índice ficticia. Al estar dentro de la configuración del perfil, se guarda en el documento JSON de configuración y en el snapshot ya existentes.

La configuración propuesta contiene modo `COMPLETO` o `SEGMENTOS`, separador literal, posiciones seleccionadas y Quitar extensión. Un segmento es una selección de una posición; varios segmentos utilizan la misma estructura. La interfaz distingue ambas opciones para facilitar su uso. El contrato interno conserva posiciones de base cero y la interfaz muestra base uno. Para `COMPLETO`, el separador y las posiciones no aplican. Para `SEGMENTOS`, exige un separador de 1 a 16 caracteres y de 1 a 128 posiciones distintas entre 0 y 127, conforme a los límites históricos de extracción.

Omite la propiedad cuando no esté configurada. No emitas valores predeterminados nuevos al serializar perfiles históricos, porque cambiarían sus huellas. La longitud admitida del resultado se obtiene de la capacidad real del destino documental y no de la columna opcional `NOMBRE` del gabinete.

### D-02 — Resolución pura y ensayo compartido

Concentra la composición en un resolvedor puro específico del nombre del listado, separado de los proveedores y de las reglas de otros campos. Reutiliza validaciones o utilidades existentes que correspondan, sin modificar su semántica global. El resolvedor recibe el nombre original y la configuración; no consulta la sesión, el disco ni la base de datos.

El orden propuesto de transformación es: separar la última extensión, dividir el nombre base por el separador literal conservando segmentos vacíos, validar posiciones, seleccionar en orden de aparición, unir con el mismo separador y añadir u omitir la extensión según la opción. No interpretes el separador como expresión regular ni uses conversiones numéricas que retiren ceros del texto seleccionado. Una entrada como `001--CLIENTE.pdf`, con selección 2, debe producir una incidencia por segmento vacío, no devolver CLIENTE por renumeración.

El ensayo del perfil y la preparación usan ese mismo resolvedor. Valida la estructura al guardar/publicar y el resultado al ensayar/preparar. La previsualización es texto escapado, con etiquetas y mensajes asociados; no escribe el nombre ni inicia almacenamiento.

### D-03 — Valor fijado por archivo en el plan

Propón una propiedad opcional de resultado por archivo, también identificada como `NombreListadoDocumental`, en `ValoresElementoImportacion`. Contiene el texto final resuelto, separado de `Valores`, y solo se emite para archivos con esta configuración válida. Debe formar parte del resultado persistido, la huella del plan y sus fragmentos cuando se use preparación segmentada. No la introduzcas en `ValoresPlan` o `ValoresEfectivos` de los índices como si perteneciera al gabinete.

Al confirmar, conservar el vínculo entre ese resultado y el archivo mediante las referencias del manifiesto, plan, raíz y archivo del lote. Al preparar un intento, recuperar el valor desde ese plan sellado y construir una proyección interna independiente para el comando. No aceptar un nombre objetivo enviado con la solicitud de almacenamiento, no usar la publicación actual del perfil y no recalcular proveedores. Verifica que los lectores y copias por JSON mantengan el valor; una propiedad interna ignorada por JSON no es evidencia persistida por sí sola.

La lectura del valor de un archivo debe ser acotada y respetar el mecanismo existente de referencias/fragmentos; no reconstruir repetidamente un inventario completo por cada documento. La reserva vincula el objetivo y su procedencia al mismo intento, conservando exactamente la preimagen histórica cuando la configuración está ausente.

### D-04 — Dos nombres y una sola columna transformada

Mantén `NombreEfectivo` y `ValoresAlmacenamiento` con su función actual. Añade una proyección interna distinta para el nombre objetivo del listado. Sin configuración, no hay fase adicional. Con configuración, el perfil determina solo el objetivo de `SEGUNDO_NOMBRE_DOCUMENTO`; DOC-130 continúa determinando el nombre efectivo de almacenamiento cuando exista una corrección manual.

El nombre técnico, el campo automático del gabinete y el segundo nombre del índice siguen el comportamiento vigente del mismo intento. La composición continúa tomando `NombreOriginal` aunque se haya corregido el nombre técnico; no modifica la corrección ni sus huellas. Esa precedencia debe quedar visible en el ensayo/detalle y probada en la combinación de ambas funciones.

No cambies la invocación al escritor ni el valor de `salida.NombreArchivo`, que acredita el archivo técnico. El texto sin extensión del listado no debe sustituir ese retorno ni utilizarse para comprobar el hash de contenido.

### D-05 — Asignación posterior con identidad y evidencia

Integra la asignación como operación explícita del repositorio documental propio de importación, utilizando el destino DA del escritor. El punto de entrada propuesto está después de acreditar el retorno durable y las relaciones originales, antes de la comprobación final y confirmación. No agregues un endpoint público para cambiar nombres libres ni introduzcas escrituras dentro de `LeerAlmacenamiento`.

Antes de la asignación, fija una evidencia de intención vinculada a lote, archivo, intento, origen documental, DocumentoId, InventarioId, nombre anterior esperado y nombre objetivo del plan. Reutiliza el diario y sus documentos JSON cuando permitan persistir esa evidencia sin alterar eventos históricos. Define su identidad idempotente por el mismo intento y el objetivo sellado, no mediante una clave nueva generada en cada repetición.

Dentro de la transacción del destino documental, vuelve a comprobar la fila y sus relaciones por IDs, gabinete, expediente, empresa y autoridad vigente. Compara de forma exacta el nombre actual con el anterior esperado o el objetivo; no dependas únicamente de una colación que ignore mayúsculas o espacios. Si coincide con el anterior y difiere del objetivo, actualiza solo la columna autorizada mediante parámetros. Si anterior y objetivo son iguales, valida el caso sin forzar una escritura. Si el objetivo ya consta por una repetición acreditada, reconoce esa aplicación. Cualquier valor ajeno, relación ambigua o pérdida de autoridad impide sobrescribir.

El diario de importación y la actualización documental pueden pertenecer a bases distintas. No simules una transacción distribuida: persiste la intención antes de la asignación, registra o reconoce su resultado y conserva la información necesaria para resolver la ventana entre ambos. Una respuesta perdida se resuelve consultando el mismo registro y la evidencia del intento, sin repetir el escritor.

### D-06 — Comprobación y recuperación por fase

Separa la comprobación de retorno original de la comprobación final del nombre objetivo. Antes de asignar, el inventario puede contener el nombre que escribió legacy; después, debe contener exactamente el objetivo del plan. El índice y el gabinete mantienen sus comparaciones originales en ambas fases. El nombre original del inventario después de una asignación pendiente no acredita que la nueva función haya terminado.

Con retorno durable pero sin asignación, la recuperación puede completar únicamente esa operación bajo las mismas condiciones de autoridad y concurrencia. Con asignación aplicada y acuse o checkpoint perdidos, reconoce su evidencia y completa la verificación. Sin IDs o prueba suficientes, mantiene el resultado incierto y no escribe. Nunca infieras que procede una segunda llamada al escritor porque falte el nuevo nombre.

Mantén las operaciones de consulta libres de efectos. Reutiliza el flujo explícito de recuperación para las escrituras pendientes; no ejecutarlas al abrir un detalle, exportar o consultar estado. En V1, acredita de forma durable los IDs observados antes de la nueva asignación y documenta su recuperación; no lo conviertas silenciosamente en V2 ni permitas un camino que marque éxito sin completar el nombre. Si un recorrido no puede cumplir estas garantías, rechaza la capacidad antes del efecto documental.

### D-07 — Capacidad y correspondencia DA/RA

La capacidad debe comprobar tanto la columna de destino como la correspondencia del origen de escritura DA con el origen que utiliza el listado RA. Reutiliza los mecanismos de contexto y autoridad existentes. El prefijo lógico de la conexión, el ID numérico del registro o la igualdad de su nombre no demuestran por sí solos que sea el mismo recurso físico.

Cuando no exista correspondencia acreditada o la columna no admita el resultado, informa una incidencia antes del escritor. Revalida el contexto en la asignación; un cambio posterior impide escribir y conserva el intento recuperable. No copies registros, no actualices otra base como fallback y no expongas detalles de conexión. Una instalación necesita validar su correspondencia real con autorización, aunque los dobles locales ya cubran los casos compatibles e incompatibles.

### D-08 — Compatibilidad y entrega acotada

Reutiliza los documentos de configuración, resultado del plan, referencias y diario antes de proponer DDL. Las nuevas propiedades son opcionales y ausentes en la ruta histórica. No modifiques estructuras de evidencias V2 previas ni sus huellas para almacenar el nombre nuevo; cualquier ampliación se vincula de forma explícita y compatible al intento nuevo.

El listado, las búsquedas y los textos de radicación continúan leyendo la columna existente. Apertura y descarga continúan usando sus IDs y nombres técnicos. La verificación de la entrega debe demostrar, por comparación, que el único valor documental distinto es `SEGUNDO_NOMBRE_DOCUMENTO` y que `workflow/ClassAlmacenamiento.vb` permanece idéntico.

## Pruebas antes de modificar código de producto

Esta secuencia es obligatoria para la futura implementación. Escribir este prompt no autoriza a crear pruebas ni a modificar código en la etapa documental actual.

### 1. Diseñar la matriz de pruebas

Antes de programar la función, define para cada caso: decisión D-01 a D-08 cubierta, entrada, configuración presente o ausente, estado inicial, resultado esperado, datos que deben conservarse, suite responsable y evidencia observable. Incluye tanto el camino exitoso como cada ventana de interrupción. Diferencia la salida documental permitida de las escrituras internas de control y auditoría necesarias para coordinarla.

La matriz debe cubrir explícitamente: perfiles sin configuración; fixtures/huellas históricos; registro y seguimiento del archivo durante el envío; índices y tipología derivados del original; composición y extensión; gabinete sin `NOMBRE`; asignación de una sola columna; corrección DOC-130; conexiones DA/RA compatibles e incompatibles; apertura/descarga; búsquedas y radicación; acuses perdidos, recuperación y ausencia de documentos duplicados. No uses solo el caso favorable de cambiar un texto en memoria.

### 2. Ejecutar y registrar la línea base

Con el producto todavía sin cambios de esta función, ejecuta las suites locales existentes que cubran los componentes afectados. Identifica el commit, los cambios locales que formen parte del contexto, comandos, entorno local, conteos, códigos de salida y fallos. Conserva los cambios ajenos; no limpies ni restablezcas el repositorio para obtener una base artificialmente verde.

Como puntos iniciales, comprueba los comandos vigentes de `tests/doc110-perfil-importacion-behavior.test.cjs`, `tests/doc110-perfil-importacion-editor.test.cjs` y `tests/doc110-perfil-importacion-client.test.cjs`, y selecciona las suites locales actuales de preparación, recepción, almacenamiento, recuperación y DOC-130. El harness de comportamiento ejecuta código VB.NET con datos sintéticos; no lo sustituyas por pruebas que solo busquen cadenas. Delimita la ejecución para no activar por accidente pruebas de ambiente, SQL real o E2E autenticadas.

Si la línea base falla, identifica y documenta si el fallo es previo, del entorno o de la prueba. No lo presentes como una regresión de una función aún no implementada ni como un éxito. No empieces a modificar producto sobre una base sin resolver; comunica el impedimento y separa cualquier reparación previa que requiera otro alcance. Un resultado histórico de otra revisión no sustituye esta ejecución del estado actual.

### 3. Añadir caracterización que debe pasar antes del cambio

Antes de ampliar los contratos o el flujo, captura los fixtures de la tarea 0.3 y añade únicamente las pruebas de caracterización que falten para expresar el comportamiento vigente que debe preservarse. Ejecútalas contra el producto actual y exige que pasen.

Comprueba de forma observable las identidades de archivo/lote/intento, el nombre original de recepción, rutas, bytes/huellas, índices y tipología; la copia y llamada al escritor con su nombre efectivo; los valores actuales de inventario, índice y gabinete; las consultas sin efectos y el rechazo de recursos ajenos. Incluye el comprobador actual: sin la configuración nueva debe seguir rechazando un segundo nombre diferente del esperado.

Conserva esas expectativas para la ruta histórica después de implementar. No actualices snapshots ni valores esperados antiguos para ocultar una diferencia no autorizada.

### 4. Preparar y ejecutar las pruebas de la función antes de desarrollarla

Por cada comportamiento nuevo, prepara su prueba antes de escribir el código de producto correspondiente y ejecútala para evidenciar que la capacidad todavía falta o no produce el resultado requerido. Empieza por la composición y continúa con la asignación aislada, comprobación y recuperación conforme a las dependencias del diseño. El fallo esperado debe quedar identificado y no mezclarse con los resultados de la regresión histórica.

Las pruebas de la función nueva no tienen por qué pasar antes de implementarla. Se espera un fallo específico por el comportamiento ausente cuando la frontera actual permita ejecutarlas. Un error de sintaxis, dependencias o entorno no es evidencia válida de ese fallo. Si una prueba no puede ejecutarse porque requiere un contrato aún inexistente, registra esa limitación, conserva su caso de aceptación y ejecútala en cuanto exista el contrato; no la cuentes como ejecutada ni aprobada de antemano.

Utiliza fronteras y harnesses actuales, con dobles de disco/SQL cuando corresponda. No recrees la solución dentro del mock para hacer pasar la prueba ni agregues cambios de producto solo para afirmar que la prueba se ejecutó antes del cambio. La prueba debe alcanzar la implementación real de la responsabilidad evaluada.

### 5. Implementar y cerrar con comparación antes/después

Solo después de una línea base y caracterización aprobadas, implementa la unidad mínima de producto para satisfacer su prueba nueva. Ejecuta las pruebas de esa unidad y la regresión afectada. Antes del cierre, ejecuta juntas la matriz nueva completa y la selección de regresión establecida en la línea base; corrige cualquier fallo nuevo antes de declarar la entrega verificada.

Compara los resultados con la base y demuestra que, con la opción ausente, se conserva el comportamiento anterior; con la opción presente, solo cambia la columna documental autorizada, junto con el estado y auditoría necesarios de la misma importación. Verifica además que el escritor compartido no tiene diferencias de código.

El informe debe separar: pruebas históricas que ya pasaban, caracterización añadida, fallos esperados de capacidades ausentes, pruebas nuevas que pasan tras implementar, fallos preexistentes y comprobaciones de ambiente pendientes. Una prueba no ejecutada, omitida o dependiente de autorización no se presenta como aprobada. No certifiques «cero regresiones» fuera del alcance realmente cubierto.

## Tareas de implementación propuestas

Estas tareas pertenecen a una implementación posterior y se mantienen sin marcar en esta etapa documental. S/M indican complejidad relativa, no duración. Las rutas cortas corresponden a los archivos identificados en el inventario de este prompt. Cuando una tarea requiera un componente nuevo, define su ubicación dentro del módulo existente antes de crearlo; no construyas otro subsistema de importación.

### Diseño de pruebas y línea base previos al producto

- [ ] 0.1 [S] Diseñar la matriz de casos antes de implementar. Área/archivos: sección de pruebas de este prompt y suites existentes de `tests/`. Origen: D-01 a D-08. Verificación: cada caso tiene entrada, expectativa, invariantes, suite y fase de ejecución identificadas.
- [ ] 0.2 [M] Ejecutar las suites actuales y registrar la línea base del estado local. Área/archivos: harness de comportamiento de perfil/importación y suites locales de editor, recepción, almacenamiento, recuperación y DOC-130. Origen: D-01 a D-08. Verificación: hay comandos y resultados reproducibles previos a modificar producto, sin fallos pendientes que invaliden la base.
- [ ] 0.3 [S] Capturar fixtures históricos sin configuración de nombre. Área/archivos: `tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/` y suites actuales de perfil/plan. Origen: D-01, D-03, D-08. Verificación: JSON y huellas de perfil, plan y evidencia previos tienen valores base verificables antes de ampliar modelos; esta captura no modifica código de producto.
- [ ] 0.4 [M] Añadir y ejecutar la caracterización faltante del comportamiento histórico. Área/archivos: fixtures de 0.3 y pruebas actuales de importación. Origen: D-03, D-04, D-06, D-08. Verificación: las pruebas pasan antes de modificar producto y fijan la identidad del archivo en envío, los nombres técnicos y las dependencias que deben conservarse.
- [ ] 0.5 [M] Preparar y ejecutar las pruebas de cada capacidad nueva antes de desarrollarla. Área/archivos: suites existentes del resolvedor, perfil, asignación documental y recuperación. Origen: D-01 a D-08. Verificación: cada unidad tiene su fallo esperado identificado antes de su implementación o una limitación de contrato no ejecutable expresamente registrada, sin hacer pasar esos resultados por regresión histórica aprobada.
- [ ] 0.6 [S] Registrar la comparación de entrada a implementación. Área/archivos: evidencia saneada de validación del módulo. Origen: D-08. Verificación: se distinguen línea base/caracterización aprobadas y capacidades nuevas pendientes; el diff de producto sigue sin cambios hasta superar la base y la caracterización.

### Contrato, resolución y persistencia

- [ ] 1.1 [S] Definir el contrato opcional de NombreListadoDocumental del perfil. Área/archivos: `PerfilImportacionModels.vb`, `PerfilImportacionJson.vb` y DTOs actuales del perfil cuando corresponda. Origen: D-01. Verificación: configuración nueva conserva todos sus campos al guardar/leer y un perfil sin ella mantiene su representación histórica exacta.
- [ ] 1.2 [M] Implementar el resolvedor puro de nombre y su validación estructural. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/`, `ValidadorPerfilImportacion.vb` y pruebas del resolvedor en el harness existente. Origen: D-02. Verificación: los seis ejemplos de aceptación y los casos de segmentos vacíos/ausentes devuelven el texto o incidencia esperados sin consultas ni efectos.
- [ ] 1.3 [S] Incorporar la composición al ensayo del perfil. Área/archivos: `ServicioPerfilImportacion.vb`, resultados/DTOs de ensayo y sus pruebas existentes. Origen: D-02. Verificación: el ensayo devuelve el mismo nombre del resolvedor para cada ejemplo y conserva las salidas de las otras reglas.
- [ ] 1.4 [M] Fijar el objetivo por archivo en la preparación. Área/archivos: `ValoresElementoImportacion` en `ImportacionCarpetasModels.vb`, `ServicioPreparacionImportacion.vb` y preparación segmentada. Origen: D-03. Verificación: cada archivo se revisa con su nombre objetivo correcto y una incidencia de nombre bloquea la unidad según su política de integridad vigente.
- [ ] 1.5 [M] Preservar el objetivo en persistencia, fragmentos y confirmación del plan. Área/archivos: `PlanSegmentadoImportacionJson.vb`, parciales `MySqlImportacionCarpetasRepository.Preparacion.vb` y `PlanSegmentado.vb`, y confirmación en `MySqlImportacionCarpetasRepository.vb`. Origen: D-03, D-08. Verificación: recuperar planes de esquemas 1/2 conserva el objetivo y detecta su alteración sin cambiar las huellas históricas de planes sin configuración.
- [ ] 1.6 [M] Construir la proyección del nombre objetivo desde el plan al reservar. Área/archivos: `CoordinadorImportacionCarpetas.Documento.vb`, `ComandoAlmacenamientoCarpetas.vb`, lectura del plan y reserva en el repositorio actual. Origen: D-03, D-04. Verificación: el intento queda vinculado al objetivo sellado y una publicación posterior o un nombre enviado por el cliente no lo reemplazan.

### Editor y revisión de la importación

- [ ] 2.1 [M] Añadir los controles opcionales al editor de perfiles. Área/archivos: `PerfilImportacionEditor.js` y estilos actuales solo si hacen falta. Origen: D-01, D-02. Verificación: abrir, editar, guardar y reabrir conserva modo, posiciones y Quitar extensión con etiquetas accesibles y posiciones desde 1.
- [ ] 2.2 [S] Mostrar la salida del ensayo sin implementar otro algoritmo en el navegador. Área/archivos: resultado de ensayo en `PerfilImportacionEditor.js`. Origen: D-02. Verificación: la vista muestra el resultado del servidor como texto y asocia las incidencias al control correspondiente.
- [ ] 2.3 [S] Mostrar el nombre previsto por archivo en la revisión del plan. Área/archivos: `ImportacionCarpetasVista.js` y proyecciones actuales de preparación. Origen: D-03, D-04. Verificación: antes de confirmar se distinguen nombre original y Nombre del listado documental sin alterar la selección ni iniciar almacenamiento.

### Capacidad y asignación del campo

- [ ] 3.1 [M] Comprobar la capacidad del destino y la correspondencia DA/RA. Área/archivos: catálogos/contexto de importación y composición operativa existentes. Origen: D-07. Verificación: con dobles de origen incompatible o capacidad insuficiente se produce una incidencia antes de cualquier llamada al escritor.
- [ ] 3.2 [M] Persistir la intención de asignación vinculada al retorno observado. Área/archivos: repositorio/diario de importación y `AdaptadorDocumentoImportacion.ProtocoloV2.vb`. Origen: D-05. Verificación: un retorno acreditado fija una sola intención con los IDs y el objetivo del mismo intento; uno sin evidencia suficiente no autoriza la asignación.
- [ ] 3.3 [M] Implementar la asignación condicional de una sola columna en DA. Área/archivos: operación específica del repositorio documental de importación. Origen: D-05, D-07. Verificación: solo cambia `SEGUNDO_NOMBRE_DOCUMENTO` de la fila autorizada; relaciones ajenas, valores inesperados y conflictos no se sobrescriben.
- [ ] 3.4 [S] Resolver la repetición y el caso sin cambio de valor. Área/archivos: la misma operación y sus pruebas con dobles de persistencia. Origen: D-05. Verificación: objetivo ya aplicado con evidencia o anterior igual al objetivo finalizan sin una segunda actualización ni eventos duplicados.
- [ ] 3.5 [M] Integrar la asignación en el camino exitoso V2 antes de confirmar. Área/archivos: adaptador/protocolo V2 y composición documental del módulo. Origen: D-04, D-05, D-06. Verificación: el escritor se invoca una vez, permanece intacto y no se confirma el archivo si la asignación no está acreditada.
- [ ] 3.6 [M] Dar tratamiento durable a la asignación en V1 sin alterar su ruta histórica. Área/archivos: `AdaptadorDocumentoImportacion.vb`, composición y checkpoint del repositorio documental. Origen: D-06, D-08. Verificación: un intento V1 configurado conserva los IDs necesarios antes de asignar; uno sin configuración produce el comportamiento anterior.

### Comprobación y recuperación

- [ ] 4.1 [M] Separar los valores esperados del comprobador por destino y fase. Área/archivos: `PerfilImportacionCatalogAdapter.Documento.vb`. Origen: D-04, D-06. Verificación: acepta el objetivo del inventario junto al nombre técnico anterior del índice/gabinete y sigue rechazando diferencias en IDs, formato, pertenencia u otros valores.
- [ ] 4.2 [M] Recuperar la asignación pendiente después de un retorno durable. Área/archivos: `CoordinadorImportacionCarpetas.RecuperacionV2.vb` y puertos/repositorio de recuperación existentes. Origen: D-05, D-06. Verificación: interrupción antes de asignar completa solo el nombre del mismo documento, sin llamar al escritor.
- [ ] 4.3 [M] Resolver acuses perdidos después de la asignación. Área/archivos: diario de asignación, recuperación V1/V2 y registro de resultado. Origen: D-05, D-06. Verificación: consulta y evidencia distinguen asignación aplicada, pendiente y cambio ajeno sin sobrescribir ni duplicar efectos.
- [ ] 4.4 [M] Incorporar el nombre final a reconciliación y consolidación. Área/archivos: comprobadores, `VerificadorReconciliacionImportacion.vb` y parciales vigentes de reconciliación/consolidación. Origen: D-06. Verificación: una asignación pendiente impide el éxito final y una asignación comprobada permite completar una sola vez el mismo archivo y sus totales.
- [ ] 4.5 [S] Verificar la convivencia con correcciones manuales DOC-130. Área/archivos: suites de corrección de nombre y verificación documental. Origen: D-04, D-08. Verificación: el perfil parte del original y solo cambia el nombre del listado; la corrección conserva sus nombres técnicos, versiones y evidencias.

### Regresión y cierre

- [ ] 5.1 [M] Probar los consumidores del nombre sin modificar su lógica. Área/archivos: pruebas existentes de listado/búsquedas, selección de radicación y textos precargados. Origen: D-08. Verificación: el nombre compuesto con y sin extensión se presenta y busca desde la columna actual sin escribirlo en otras columnas.
- [ ] 5.2 [M] Probar apertura y descarga con el nombre del inventario sin extensión. Área/archivos: harnesses y pruebas de los consumidores actuales. Origen: D-04, D-08. Verificación: IDs, ruta, nombre de descarga, formato y bytes siguen correspondiendo al archivo físico original.
- [ ] 5.3 [M] Ejecutar la regresión local y compararla con la línea base previa. Área/archivos: suites actuales de `tests/` y fixtures históricos. Origen: D-01 a D-08. Verificación: pasan los casos nuevos, la matriz de interrupciones y las regresiones históricas seleccionadas en 0.2, sin cambiar expectativas para ocultar diferencias y sin conexión a ambientes reales.
- [ ] 5.4 [S] Documentar el estado de verificación y la entrega limitada. Área/archivos: evidencia saneada en la documentación existente y diff final. Origen: D-07, D-08. Verificación: se identifica qué está probado localmente, qué requiere ambiente autorizado y que `workflow/ClassAlmacenamiento.vb` no tiene cambios; solo se registran los cambios de esta implementación.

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
