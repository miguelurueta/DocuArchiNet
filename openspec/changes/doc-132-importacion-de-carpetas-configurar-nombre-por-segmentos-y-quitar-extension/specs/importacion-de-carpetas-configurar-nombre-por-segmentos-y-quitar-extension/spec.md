<!-- opsxj:refinement-traceability version=1 artifact=spec decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11 -->
# Nombre del listado documental por perfil

## Purpose

Permitir que la importación de carpetas configure el nombre del listado documental desde el archivo original, conserve diagnósticos verificables, reciba archivos independientes sin alterar intentos inciertos ajenos y confirme correcciones explícitas de nombre e índices elegibles, preservando el PDF, la evidencia de cada intento y la compatibilidad de perfiles históricos.

## ADDED Requirements

### Requirement: Configuración opcional del nombre

El sistema SHALL permitir configurar el nombre del listado en el perfil sin cambiar el JSON, huellas o ejecución de perfiles que no tengan la configuración. Origen: D-01, RQ-01.

#### Scenario: Ausencia compatible
- **WHEN** se lee, copia o publica un perfil histórico sin NombreListadoDocumental
- **THEN** la propiedad permanece ausente y se conservan bytes JSON y huellas históricos

#### Scenario: Modos y posiciones
- **WHEN** se configura COMPLETO o SEGMENTOS desde el editor
- **THEN** se validan límites 1..16 del separador, 1..128 posiciones únicas 0..127 internas y conversión desde base uno, sin índices ficticios

#### Scenario: Estructura inválida
- **WHEN** se envían modo desconocido, posiciones repetidas/fuera de rango o parámetros de segmentos en COMPLETO
- **THEN** guardar y publicar rechazan con incidencia asociada al campo

#### Scenario: Persistencia del editor
- **WHEN** se guarda y reabre una configuración con QuitarExtension
- **THEN** se conservan sus campos y una configuración nueva comienza con la opción desactivada

### Requirement: Composición del nombre original

El sistema SHALL resolver desde NombreOriginal el nombre completo o los segmentos seleccionados mediante un único resolvedor puro usado en ensayo y preparación. Origen: D-02, RQ-02.

#### Scenario: Seis ejemplos
- **WHEN** se ensaya 001-FACTURA-2026-CLIENTE.pdf con separador -
- **THEN** COMPLETO con/sin extensión produce 001-FACTURA-2026-CLIENTE.pdf/001-FACTURA-2026-CLIENTE, posición UI 2 produce FACTURA.pdf/FACTURA y posiciones UI 2,4 producen FACTURA-CLIENTE.pdf/FACTURA-CLIENTE

#### Scenario: Orden y separador literal
- **WHEN** se seleccionan posiciones no consecutivas en orden de entrada distinto y separador con caracteres especiales
- **THEN** se compone en orden de aparición con el mismo separador literal, sin expresión regular ni conversión numérica

#### Scenario: Vacíos sin renumerar
- **WHEN** se selecciona posición UI 2 de 001--CLIENTE.pdf o una posición inexistente
- **THEN** se informa archivo/posición y no se elimina el vacío ni se usa CLIENTE como sustituto

#### Scenario: Extensión y puntos
- **WHEN** se ensaya una entrada con puntos interiores, extensión en mayúsculas o sin extensión
- **THEN** se separa solo la última extensión, se conserva su texto una vez cuando procede y no se inventa extensión

#### Scenario: Límites de resultado
- **WHEN** el resultado no cabe o tiene caracteres no representables en el destino documental
- **THEN** se rechaza antes del escritor sin truncamiento ni saneamiento silencioso

#### Scenario: Ensayo sin efectos
- **WHEN** se previsualiza un resultado o incidencia con texto HTML
- **THEN** se muestra como texto escapado, asociado a sus controles, sin escrituras ni almacenamiento

### Requirement: Objetivo persistido y sellado por archivo

El sistema SHALL fijar el nombre resuelto por archivo en el plan y preservar su procedencia hasta reserva, almacenamiento y recuperación. Origen: D-03, RQ-03.

#### Scenario: Preparación clásica y segmentada
- **WHEN** se prepara y recupera el mismo inventario por ambos recorridos
- **THEN** el objetivo coincide y permanece fuera de los valores de índices, incluido fragmento ELEMENTOS y huella

#### Scenario: Manipulación detectada
- **WHEN** se altera el objetivo o su vínculo a archivo/plan/hash
- **THEN** confirmación o ejecución lo rechaza antes de un efecto documental

#### Scenario: Lectura focal
- **WHEN** se reserva o recupera un archivo configurado
- **THEN** se obtiene una prueba unívoca por lote/archivo y referencias selladas sin reconstrucción completa del plan por cada archivo

#### Scenario: Fuente inmutable
- **WHEN** cambia la publicación actual o el cliente envía otro nombre al almacenar
- **THEN** se utiliza solo el objetivo sellado, sin recalcular proveedores ni aceptar un nombre libre

#### Scenario: Falta o duplicidad de prueba
- **WHEN** una unidad configurada carece de prueba o tiene dos pruebas incompatibles
- **THEN** la unidad no ejecuta ni confirma la nueva fase

### Requirement: Independencia de destinos documentales

La configuración del nombre del listado SHALL transformar exclusivamente registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO y conservar los demás nombres, índices y contenido del mismo intento; las correcciones manuales explícitas conservan su contrato independiente. Origen: D-04, RQ-04.

#### Scenario: Campo exclusivo
- **WHEN** se aplica una composición válida
- **THEN** solo cambia la columna documental autorizada, junto al control y auditoría internos de esa importación

#### Scenario: Convivencia DOC130
- **WHEN** el archivo tiene una corrección manual de nombre de almacenamiento
- **THEN** la composición parte del original y NombreEfectivo, versiones DOC130, gabinete e índice siguen el nombre efectivo vigente

#### Scenario: Gabinete sin NOMBRE
- **WHEN** se importa a un gabinete sin esa columna o con ella no visible
- **THEN** la composición no exige crear/reutilizar NOMBRE ni NOMBRETITULAR y mantiene las comprobaciones vigentes

#### Scenario: Archivo y escritor intactos
- **WHEN** se almacena con el listado sin extensión
- **THEN** el escritor conserva código/firmas, la copia y salida.NombreArchivo usan nombre técnico, y formato/bytes/hash/IDs/rutas no se derivan del listado

### Requirement: Asignación durable e idempotente

El sistema SHALL asignar el objetivo mediante una operación explícita DA por IDs y evidencia del mismo intento, con intención durable previa y sin simular atomicidad entre RA y DA. Origen: D-05, RQ-05.

#### Scenario: Intención antes de escritura
- **WHEN** hay retorno durable y relaciones originales acreditadas
- **THEN** se confirma una intención por intento/objetivo antes de permitir la asignación DA

#### Scenario: Asignación condicional
- **WHEN** el nombre actual coincide exactamente con el anterior esperado y la autoridad sigue vigente
- **THEN** se actualiza únicamente SEGUNDO_NOMBRE_DOCUMENTO con parámetros dentro de transacción DA y comparación exacta por IDs

#### Scenario: Ya satisfecho
- **WHEN** anterior y objetivo coinciden o el objetivo ya consta con intención acreditada
- **THEN** se verifica el estado sin segundo UPDATE ni eventos duplicados; no se atribuye autoría que la evidencia no prueba

#### Scenario: Conflicto o revocación
- **WHEN** cambia la empresa/relación/autoridad, se encuentran dos relaciones o el nombre es ajeno
- **THEN** no se sobrescribe y la fase no se confirma

#### Scenario: Comparación binaria
- **WHEN** el nombre ajeno difiere solo en mayúsculas o espacios finales
- **THEN** se detecta la diferencia y no se aprovecha una colación tolerante para escribir

### Requirement: Recuperación por fase sin duplicar escritor

El sistema SHALL distinguir retorno original, asignación y verificación final y recuperar solo la fase acreditada del mismo intento. Origen: D-06, RQ-06.

#### Scenario: Retorno sin intención acreditada
- **WHEN** se interrumpe después del escritor sin prueba durable suficiente
- **THEN** se mantiene incertidumbre y no se asigna ni vuelve a invocar al escritor

#### Scenario: Interrupción antes de asignar
- **WHEN** el retorno y la intención están confirmados pero DA no aplicó el objetivo
- **THEN** una recuperación explícita reautoriza y completa únicamente esa asignación

#### Scenario: Acuse DA o checkpoint perdido
- **WHEN** el objetivo quedó aplicado pero falta el resultado de control
- **THEN** la recuperación consulta la misma fila/intención, reconoce y comprueba sin otro escritor ni UPDATE innecesario

#### Scenario: Verificación por fase
- **WHEN** el inventario contiene el anterior o el objetivo
- **THEN** preasignación acredita el retorno o el objetivo reconocido; la fase final exige objetivo y conserva comparaciones de índice/gabinete

#### Scenario: V1 durable
- **WHEN** se ejecuta la configuración por V1
- **THEN** se fija checkpoint de IDs/retorno antes de intención y se recupera explícitamente sin migración silenciosa a V2; si no existe ese puerto se rechaza antes del escritor

#### Scenario: Lecturas y consolidación
- **WHEN** se consulta estado/historia, exporta o intenta consolidar con la fase sin acreditar
- **THEN** las lecturas no escriben y la unidad no se declara completa antes de la verificación final

### Requirement: Capacidad y correspondencia del origen

El sistema SHALL acreditar capacidad del campo y correspondencia física del destino DA con la lectura RA antes del escritor, y revalidarlas al asignar. Origen: D-07, RQ-07.

#### Scenario: Capacidad comprobada
- **WHEN** se prepara un archivo configurado
- **THEN** se valida longitud/charset/engine y la identidad física del destino sin depender del campo del gabinete ni de igualdad de nombres/IDs

#### Scenario: Correspondencia no acreditada
- **WHEN** RA y DA no corresponden al mismo recurso demostrable o solo coinciden prefijos/IDs
- **THEN** se devuelve incidencia antes del escritor sin copiar ni actualizar RA como alternativa

#### Scenario: Origen cambia después
- **WHEN** cambia el origen/autoridad entre preflight y asignación
- **THEN** se rechaza la escritura y se conserva la operación recuperable, sin exponer cadenas o credenciales

### Requirement: Compatibilidad y verificación progresiva

El sistema SHALL demostrar compatibilidad mediante línea base, caracterización y comparación antes/después reutilizando pruebas existentes y separando ejecución local de evidencia real. Origen: D-08, RQ-08.

#### Scenario: Base antes del producto
- **WHEN** se inicia la implementación
- **THEN** la matriz, suites actuales y caracterización pasan en el estado previo sin alterar el escritor ni expectativas históricas

#### Scenario: Prueba nueva antes de su unidad
- **WHEN** se aborda un comportamiento nuevo
- **THEN** se identifica su fallo esperado por ausencia o contrato no ejecutable antes de implementarlo, sin confundir errores de entorno con evidencia funcional

#### Scenario: Consumidores y descarga
- **WHEN** se usa el nombre del listado con/sin extensión
- **THEN** listado/búsqueda/radicación leen la columna actual y apertura/descarga mantienen localización, formato, nombre técnico y bytes

#### Scenario: E2E real separada
- **WHEN** se necesita acreditar la integración de la instalación
- **THEN** se prepara el runner existente y se exige autorización propia de ambiente/cuentas/datos; una prueba local o histórica no se declara E2E nueva

#### Scenario: Rollback de configuración
- **WHEN** se publica una versión sin la configuración
- **THEN** solo afecta planes nuevos; se conservan objetivos e intenciones de planes existentes hasta su resolución

### Requirement: Diagnóstico verificable de fallos de importación

El sistema SHALL conservar motivos seguros y verificables para DIAG-IC-01 a DIAG-IC-26 usando el contrato de diagnóstico existente, separando la causa de la certeza del efecto y manteniendo los estados, códigos principales, autoridades y cardinalidad de escrituras existentes. Origen: D-09, RQ-09.

#### Scenario: Verificación de intento no resuelta
- **WHEN** falla completar el nombre, el verificador devuelve Nothing/no confirmado o falla guardar la reconciliación
- **THEN** se conserva la causa/punto acreditados, el mismo intento y la lectura posterior sin escritor adicional ni confirmación por inferencia

#### Scenario: Ramas sin excepción y lectura posterior
- **WHEN** creación/almacenamiento reciben retorno incompleto, comprobación falsa, acuse ausente/distinto o lectura final caída
- **THEN** la incidencia distingue la rama y una lectura caída no invalida un efecto previamente confirmado

#### Scenario: Comprobación física por campo
- **WHEN** no coinciden identidad, clasificación, cardinalidad, metadatos, nombre, formato o índices
- **THEN** se conserva el rechazo booleano y se identifica una subcomprobación/campo lógico seguro sin publicar valores ni escribir durante la lectura

#### Scenario: Recepción, originales y limpieza
- **WHEN** falla confirmar recepción, registrar su fallo, verificar originales parciales o retirar un original
- **THEN** se conserva motivo y referencia autorizada, con Campo ARCHIVO:id cuando corresponda, manteniendo disco, reclamación, política y ausencia de reenvío/borrado repetido

#### Scenario: Clasificación técnica y traducción compatible
- **WHEN** se observa timeout, driver, permiso, IO o documento persistido inválido
- **THEN** la causa acreditada se clasifica por tipo/código y etapa, conservando traducción pública y sin interpretar mensajes arbitrarios ni afirmar rollback de un commit

#### Scenario: Fallo del propio diagnóstico
- **WHEN** falla instalar la captura, persistir la historia o registrar el fallo de recepción
- **THEN** el canal de traza existente conserva observación segura independiente con operación y punto, sin recursión, consulta adicional ni alteración de negocio

#### Scenario: Presentación segura y compatibilidad histórica
- **WHEN** el usuario consulta el diagnóstico de un archivo o lote
- **THEN** ve paso, causa segura, referencia y acción disponible desde catálogo cerrado; historias antiguas vacías y códigos desconocidos conservan fallback sin inventar detalles ni ejecutar comandos

#### Scenario: Causa interna legacy no acreditada
- **WHEN** el escritor compartido no entrega evidencia estructurada suficiente de su fallo interno
- **THEN** se explica la etapa observable y la limitación de identificación, se conserva la referencia para verificar y no se declara una causa exacta sin evidencia; la excepción autorizada en D-09 solo permite la observación protegida siguiente

#### Scenario: Excepción del escritor compartido con captura de importación
- **WHEN** el Catch de AlmacenamientoDocumentoProduccionDocumental recibe una excepción y hay captura de importación activa
- **THEN** observa el tipo/categoría seguros en ESCRITOR_DOCUMENTO antes de devolver el mismo PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO, sin cambiar SQL, firmas, IDs, transacciones o invocaciones; no publica Exception.Message y una causa desconocida conserva clasificación no determinada

#### Scenario: Escritor ajeno a importación o diagnóstico fallido
- **WHEN** no hay captura activa, o falla consultar la captura o registrar la excepción
- **THEN** no se ejecuta diagnóstico sin captura y cualquier fallo de observación queda contenido conservando el retorno histórico del escritor

### Requirement: Recepción coherente con el aislamiento por archivo

El sistema SHALL admitir recibir un archivo pendiente de un lote independiente PENDIENTE_VERIFICACION solo con procedencia focal comprobada y ausencia acreditada de escritor vivo, sin liberar ni repetir el guardado incierto de otro archivo. Origen: D-10, RQ-10.

#### Scenario: Incertidumbre ajena aislada
- **WHEN** el control independiente y la procedencia del archivo están verificados, no hay escritor vivo según el comprobador existente y el archivo receptor conserva revisión válida, recepción pendiente y efecto NO_INICIADO
- **THEN** la reserva puede continuar en el mismo lote aunque permanezca PENDIENTE_VERIFICACION, conservando la incertidumbre del otro archivo

#### Scenario: Recepción rechazada con causa concreta
- **WHEN** cambian identidad, revisión, estado, detención, procedencia o disponibilidad del escritor
- **THEN** se conserva el rechazo antes de escribir bytes y se publica un motivo cerrado específico, sin valores privados ni diagnóstico inventado de otro archivo

#### Scenario: Historia anterior incompleta
- **WHEN** un diagnóstico previo no contiene causa ni punto
- **THEN** se conserva la falta de evidencia y no se presenta una causa deducida o un nuevo almacenamiento como recuperación

### Requirement: Corrección explícita de índices antes del almacenamiento

El sistema SHALL permitir confirmar desde el mismo archivo recibido una corrección explícita, auditada y versionada de índices elegibles antes del primer efecto documental. Esta capacidad distingue la acción de Corregir nombre, preserva los valores históricos y liga la proyección efectiva a cada intento. Origen: D-11, RQ-11. Aplicar su DDL o ejecutar una E2E real requiere autorización propia de ambiente, cuentas, recursos y efectos.

#### Scenario: Revalidación de esquema compatible con MySQL5.1 sin caché
- **WHEN** se cargan las relaciones de control de nombre o índices para comprobar capacidad
- **THEN** las lecturas de claves y reglas están acotadas al esquema/tablas, su composición conserva identidad/ordinales/referencias y el mismo validador completo; metadatos ausentes, incompatibles o duplicados no se aceptan, sin cachear ni retirar comprobaciones antes de reservar/confirmar/almacenar

#### Scenario: Elegibilidad acreditada y consulta sin efectos
- **WHEN** el propietario autorizado consulta un PDF íntegro RECIBIDO con valores fijados, expediente confirmado, efecto NO_INICIADO e historial sin inicio acreditado
- **THEN** se presentan campos autorizados, valores históricos/efectivos, revisiones, versiones y causa de inelegibilidad sin escribir negocio, auditoría de corrección, reservas ni recuperaciones

#### Scenario: Índices editables acotados por servidor
- **WHEN** se consulta o propone una corrección
- **THEN** solo son editables referencias INDICE_GABINETE unívocas del snapshot con fuente ARCHIVO, tipo TEXTO, resueltas, sin proveedor y columna física de texto autorizada; se excluyen campos automáticos, NOMBRETITULAR, tipología, clasificación, expediente e identificadores internos

#### Scenario: Autoridad e historia insuficientes
- **WHEN** accede otra cuenta, cambian permisos/catálogo/procedencia, falta integridad o hay intento activo, historia incompleta o efecto iniciado/incierto/confirmado
- **THEN** se rechaza la modificación sin exponer valores ajenos ni inferir ausencia de efecto; una reserva solo puede cerrarse por la recuperación SIN_INICIO existente y una lectura no la ejecuta

#### Scenario: Nombre válido y otro índice incompatible
- **WHEN** se intenta Corregir nombre y MODELO u otro índice histórico sigue siendo incompatible
- **THEN** se conserva el rechazo sin guardar parcialmente el nombre, se identifica campo/causa y se orienta a Corregir índices; no se recalcula MODELO desde el nombre propuesto

#### Scenario: Confirmación conjunta sin bloqueo circular
- **WHEN** tanto el nombre técnico como un índice elegible son incompatibles y el usuario confirma propuestas explícitas válidas para ambos
- **THEN** se valida la proyección final completa y se guardan las dos correcciones en una transacción RA con una revisión nueva de archivo/lote; un campo inválido impide todas las escrituras y no se invoca el escritor

#### Scenario: Nombre pendiente y formulario conjunto legible
- **WHEN** se propone corregir un índice pero el nombre PDF sigue siendo incompatible, o se propone un nombre inválido dentro del mismo editor
- **THEN** se identifica NOMBRE con la causa cerrada concreta, se explica corregir también el nombre PDF en la misma confirmación y se enfoca su entrada conservando los valores propuestos; índice, nombre y motivo se presentan en bloques separados en escritorio y ancho reducido, sin confundir el nombre vigente mostrado como referencia con una propuesta escrita ni reanudar/almacenar automáticamente

#### Scenario: Validación de valor sin normalización
- **WHEN** el usuario propone texto con tildes, comillas, vacíos o longitudes límite
- **THEN** se comprueban obligatoriedad, tipo y longitud del snapshot, capacidad/charset físicos vigentes, ValorCompatible y TextoLegacy, conservando español representable y rechazando incompatibles con campo explícito sin quitar caracteres, truncar o normalizar

#### Scenario: Versionado y CAS de la propuesta
- **WHEN** se confirma una solicitud con motivo, anterior/nuevo por referencia, versiones de índices/nombre y revisiones esperadas
- **THEN** se reautoriza y compara exactamente bajo bloqueo de lote, se persiste un mapa acumulado nuevo con auditoría y huellas, y un cambio concurrente, referencia duplicada/desconocida o anterior diferente rechaza sin mutación; capacidadEsperada debe coincidir con capacidadHash recalculado de la columna física/tipo/charset/límites del snapshot y metadatos actuales, y ese sello queda ligado a la versión para rechazar cambios posteriores antes del escritor

#### Scenario: Acuse de corrección perdido
- **WHEN** se pierde la respuesta de una corrección que pudo confirmar
- **THEN** se conserva solicitud/clave y se consulta el resultado antes de otra mutación; la misma clave y solicitud canónica reconocen el resultado sin otra versión aun después del almacenamiento, otra propuesta rechaza y no hay reenvío automático

#### Scenario: Fuentes históricas y nombres independientes
- **WHEN** se confirma una corrección de índices o después se corrige el nombre mediante DOC130
- **THEN** se proyectan solo los campos autorizados sobre una copia conservando NombreOriginal, PDF/hash/bytes, plan/snapshot, valores históricos, demás archivos y título DOC132 desde el original; Corregir nombre valida la proyección vigente y conserva la versión de índices

#### Scenario: Reserva y huellas compatibles
- **WHEN** se reserva un archivo con corrección de índices
- **THEN** se liga atómicamente su versión exacta y los valores finales al intento mediante una envoltura adicional después de DOC130/DOC132; recursos sin corrección mantienen JSON/huellas históricos exactos y una evidencia ausente/manipulada o versión distinta rechaza antes del escritor

#### Scenario: Primer almacenamiento y recuperación V1 o V2
- **WHEN** el archivo corregido se almacena o se recupera explícitamente su intento
- **THEN** comando, escritor y comprobador usan la misma proyección ligada, una versión posterior no la sustituye y la recuperación conserva fases/evidencias sin otra invocación del escritor, edición de efecto iniciado ni reparación al consultar

#### Scenario: Esquema nuevo y rollback compatible
- **WHEN** faltan las dos tablas nuevas o se retira un componente
- **THEN** no se ofrece edición sin esquema acreditado, recursos históricos sin marca conservan su ruta y los que ya tienen corrección rechazan sin volver a valores originales; DDL requiere aplicación separada y rollback conserva lector/evidencia para operaciones pendientes

#### Scenario: Interfaz y aceptación separadas
- **WHEN** se usa Corregir índices en un lote de1021 archivos o se publica la capacidad
- **THEN** se conservan filtros/página/foco, errores por campo, confirmación explícita y borrador/clave inciertos, se invalida caché de API/Vista/controlador coherentemente y no se reanuda automáticamente; navegador/build locales y E2E nueva autorizada tienen evidencias separadas, sin usar lote68 para efectos ni cerrar17.4 con un único PDF
