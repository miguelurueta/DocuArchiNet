# DOC-135: campos de expediente y errores de importacion SII

La importacion rechazaba sujetos sin identificacion o razon social mediante una condicion fija, aunque el campo fuera opcional. La ejecucion ahora obtiene todos los campos de `ra_auto_campo_unico_expediente` y aplica sus banderas `estado_obligatorio` y `estado_unico`.

| Unico | Obligatorio | Comportamiento |
|---|---|---|
| 0 | 0 | Opcional; no identifica el expediente. |
| 0 | 1 | Exige valor; no participa en la busqueda. |
| 1 | 0 | Participa si trae valor; vacio se omite. |
| 1 | 1 | Exige valor y participa en la busqueda. |

La busqueda combina los valores unicos presentes mediante AND y conserva el gabinete. Exige al menos un criterio efectivo y rechaza dos coincidencias. Cada inscripcion conserva sus propios valores; se confirma la consulta configurada y el indice XML fisico antes de relacionar. Los vacios opcionales se conservan, sin reemplazarlos por cero. La creacion comparte exclusion por base y gabinete para evitar carreras entre criterios parciales. El preflight incluye todas las banderas y la creacion contrasta los metadatos vigentes. No hay migracion ni cambios automaticos a la configuracion de datos.

El error publico conserva codigo, mensaje completo, significado, reintentabilidad y referencia. La ejecucion conserva la intencion/version autorizadas antes de resolver el expediente. El modal representa esos datos mediante texto seguro, sin truncar ni ejecutar reintentos automaticos. Los errores internos se traducen a codigos publicos y no publican SQL, excepciones ni credenciales.

Verificacion del 2026-12-16: compilacion completa 0 errores/310 advertencias; 96 comprobaciones compiladas, 125 regresiones y 20 pruebas Chromium correctas. Los escenarios HTTP de estas comprobaciones son controlados: no acreditan almacenamiento real ni sustituyen 10.8. Comandos reproducibles:

`node --test tests/doc135-sii-configured-fields.behavior.test.cjs`

`npm.cmd --prefix tools/e2e exec -- playwright test tests/doc135-sii-execution-errors.spec.cjs --reporter=line`

La E2E negativa anterior de tarea 220611 se conserva aparte y sigue siendo evidencia del defecto original. No se ha desplegado esta correccion en produccion. Se conservan los cambios previos de Gabinetes.

Ensayo autenticado posterior del 2026-12-16, tarea LOCAL 220611: el runner existente rechazo el recurso durante su preflight con `E2E_RESOURCE_CONSUMED`, antes de invocar la importacion. No acredita la correccion real. La DLL original (SHA256 `548924ede1f7384404ae7d2f6d2d495ea8b932579280334928727422f562a82a`) y Web.config quedaron restaurados/verificados. La evidencia nueva se conserva separada en el workspace local, `_build/doc135-sii-implementacion/real-220611-1797424683117/real-evidence-220611.json`. No se eliminaron antecedentes ni se altero el recurso consumido. 10.8 sigue pendiente de otro recurso LOCAL asignado a la cuenta autorizada.

Los cinco scripts modificados de API, intencion, adaptador/vista de progreso y UI tienen version de cache renovada en Webworkflow.aspx.vb.

Flujo tecnico solicitado el 2026-12-16: `09-FlujoTecnicoRecuperacionSii.txt` simula la correccion de recuperacion por intencion/item/efecto sobre las clases y metodos reales. Distingue [A] implementado, [P] propuesto y [D] contratos pendientes, incluye ramas normal/ENLASE, filtros, permisos y el HTTP 200 funcional real de ASMX. La recuperacion adicional aun no esta implementada. Este archivo debe actualizarse contra las firmas, decisiones, errores HTTP y pruebas finales, y entregarse dentro del mismo DOC-135; no acredita cierre de 10.8 ni E2E.

## Evidencia manual parcial del 2026-12-16

Prueba manual LOCAL aportada por el usuario el 2026-12-16 (grabacion 09:27:14). Fuente local: `C:\Users\maum_\Downloads\Grabación 2026-12-16 092714-vista-error-codigo.mp4`; SHA-256 `798dacd3f2b06118bb42cabdf1acd5e480811c1f3626172478a54ac68edcc406`; duracion 48 s, imagen 1904 x 986. Se inspeccionaron fotogramas, sin evaluacion de audio ni nuevas peticiones al ambiente. El video permanece local y no se incorpora a Git.

Contexto visible: localhost, tarea `220611`, radicado `S002553629`, usuario `YADIRA.DUQUE-ABO`.

| Momento | Observacion verificable |
|---|---|
| 00:00 | Tres sellos listados; el primero ya presenta Preparar deshabilitado. Los otros dos estan seleccionados. |
| 00:05 | Se preparan SITUACION DE CONTROL SUBORDINADA y MATRICULA DE PERSONA JURIDICA, con tipologia Constancia De Inscripcion. |
| 00:09..00:15 | Resultado muestra `EXPEDIENT_REQUIRED_FIELDS_MISSING`. El mensaje identifica `IDENTIFICACION_PERSONA_EXPEDIENTE`, pide revisar origen/configuracion del autorregistro y explica que falta un campo marcado obligatorio. Son visibles referencia `ui-1797431186371` e intencion `e5516986b42644ef82c6052435316894`. |
| 00:20 | Modal cerrado; la tarea muestra dos documentos previos. Este listado por si solo no verifica persistencia ni ausencia de efectos del intento. |
| 00:25..00:45 | Al reabrir, los tres sellos tienen Preparar deshabilitado; Preparar seleccionados tambien esta deshabilitado. No se muestra una accion de recuperacion ni el diagnostico anterior en ese listado. |

Resultado: acredita manualmente la presentacion de codigo, campo faltante, mensaje, significado y referencia en el modal, y reproduce el bloqueo tras el rechazo. El codigo corresponde a validacion de campos obligatorios del expediente; la grabacion no demuestra una tabla faltante ni autoriza cambiar su obligatoriedad. La recuperacion permanece pendiente en el bloque 11; no se borra la intencion para resolverla.

10.8 sigue abierta: falta demostrar relacion correcta con opcionales ausentes, almacenamiento/relacion/indices confirmados y ausencia de duplicados mediante controles reales y la E2E existente. Esta evidencia manual se conserva separada de la corrida anterior rechazada por `E2E_RESOURCE_CONSUMED`; no modifica ni invalida su resultado. El video no identifica el SHA de la DLL ejecutada ni aporta respuestas HTTP/consultas SQL para inferirlos. No se modifica codigo productivo ni almacenamiento compartido.

## Cierre acotado de 10.8: E2E LOCAL positiva del 2026-12-16

El usuario confirmo la preparacion de la tarea local `220611`, con `IDENTIFICACION_PERSONA_EXPEDIENTE` opcional, y el borrado de la intencion previa realizado por el mismo. Esta corrida reutiliza la E2E existente, no crea otro login ni modifica el producto. No hubo borrados, UPDATE de configuracion, alteracion de leases ni instalacion de DLL por parte del agente.

| Verificacion | Resultado observado |
|---|---|
| Escenario / recurso | `import-sii-execution`, LOCAL, tarea 220611, cuenta autorizada yadira.duque-abo; muestra de un sello. |
| Resultado global | `success=true`, `failureCode=null`, salida 0; fin UTC `2026-12-16T14:45:47.4898562Z`. |
| Idempotencia | Dos CreateImportIntent con la misma clave devuelven la misma intencion/version: `idempotentCreate=CONFIRMED`; una ejecucion de almacenamiento. No se acredita repeticion de ExecuteImportIntent ni carrera concurrente. |
| Documento | El adaptador exige exactamente un documento Disponible con ID positivo y PersistenceKnown=true tanto en Execute como en Get. |
| Expediente y efectos | Modo `with-expedient`; relacion, cache, indice de gabinete, indice electronico SQL/XML, fase final y reconciliacion confirmadas por las aserciones 07/08/09/10. |
| Controles reales | Siete SELECT registrados: intencion, item, transiciones, inscripciones, relaciones, cache e indices; todos cambiaron segun el contrato del escenario. Las huellas Workflow no sustituyen por si solas la prueba fisica: la confirmacion SQL/XML procede tambien de la reconciliacion productiva. |
| Ciclo de recurso | READY -> RESERVED -> CONSUMED, observado por el contrato existente para esta generacion preparada, sin editar su historial. |
| Integridad | dllUnchanged=true, webConfigUnchanged=true, storageSourceUnchanged=true. |

Aserciones aprobadas: `DOC67-E2E-02`, `DOC67-E2E-06`, `DOC67-E2E-07`, `DOC67-E2E-08`, `DOC67-E2E-09`, `DOC67-E2E-10`. Sin evidencia en esta corrida: `DOC67-E2E-01`, `DOC67-E2E-03`, `DOC67-E2E-04`, `DOC67-E2E-05`; conservan `blocked` en el resultado original. El PASS corresponde al escenario positivo de una muestra, no a toda la matriz DOC67 ni a recuperacion/concurrencia/multiples expedientes. Los siete controles comprueban cambios de huellas; no se publican filas, payloads ni IDs documentales privados.

Cierre de 10.8: el recorrido positivo se combina con la prueba manual anterior que mostro el rechazo de obligatorios y su mensaje completo en navegador. Se conserva esa prueba como manual y el ensayo anterior E2E_RESOURCE_CONSUMED como detenido. Los bloques 11 y 12 siguen pendientes; esta ejecucion no demuestra recuperar una intencion bloqueada, pues el usuario preparo el recurso antes. Las notas anteriores conservan el estado pendiente que existia al registrarlas.

Artefactos locales saneados: `_build/sii-e2e-ready-220611-1797432132336/real-evidence-220611.json` (SHA-256 `9de4e446caca1426963e25b7f5987cf950efd9443de2cd5797dd543dd145d8d2`), `estado-real-220611.json` (SHA-256 `e0c946d9eab14e5bc10b4030d5c8eb1122af7225b329ca630f4381ee91f2a47e`) y `scope.json`. El perfil usa sampleSize=1 y el runner existente; no se conservan contrasenas, cookies ni respuestas HTTP en estos artefactos.

DLL probada instalada: SHA-256 `ba19687b425c6987ca32e61b232d0c84c8eda33773448a81e9f99737ee355cbb`; no se atribuye automaticamente su build al HEAD del repositorio. Archivo protegido `workflow/ClassAlmacenamiento.vb`: SHA-256 `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb`, igual antes y despues. No hubo despliegue a produccion.

## Diagnostico postejecucion: LOCAL 220612 — 2026-12-17

Parentesis autorizado por el usuario sobre IMPORT_UNAVAILABLE en produccion. Los controles SQL aportados por el usuario muestran dos intenciones de la tarea 729471 en Completada; en la primera, tres items Completada con efectos Confirmado, registros fisicos existentes y catorce documentos relacionados con reconciliacion Confirmado/cache coherente. La captura del navegador de la segunda ejecucion recibe HTTP 200 con Error.Codigo=IMPORT_UNAVAILABLE en 34618 ms. No se tuvo acceso a produccion ni a su excepcion interna; esos datos no prueban el punto exacto del fallo. El catch de ExecuteImportIntent cubre tanto Orchestrator.Execute (incluida liberacion del lock) como ProjectExecutionResult; el catalogo convierte excepciones no permitidas a IMPORT_UNAVAILABLE. El tiempo observado no demuestra por si solo un timeout. No se recomienda borrar o reimportar esas intenciones completadas.

Primera lectura LOCAL: tarea 220611, intencion completada proporcionada por el usuario, GetImportIntent HTTP 200/Completado, tres documentos Disponible, seis efectos y sin error en 167 ms. El conductor queda STOPPED por tres peticiones auxiliares rechazadas durante la preparacion (ObtenerEstado de segundo factor, ListarNotas y ContarNotas); se conserva ese resultado y no se declara E2E integral PASS. Cero Create/Execute/Reconcile y archivos protegidos intactos. Evidencia privada: _build/sii-postexecution-local/result.json y assessment.json. Trece contratos estaticos existentes de ejecucion/reconciliacion pasan, sin confundirlos con comportamiento real.

El usuario aporta otra tarea LOCAL de prueba, 220612 asignada a yadira.duque-abo. Se reutilizan selectWorkflowTask, login, adaptador import-sii-execution, controles SQL y ciclo de recurso del arnes existente. Una preparacion de lectura resuelve desde SII las referencias autoritativas y el tipo documental; encuentra tres sellos pendientes y conserva los datos de negocio solo en memoria. El perfil efectivo se construye con esa informacion. No se modifica el runner productivo ni su registro de contratos. Las autorizaciones de ambiente/cuenta/tarea proceden de esta conversacion; contrasenas capturadas exclusivamente en la consola privada, sin persistirlas. El recurso nuevo conserva su preflight/reserva/consumo real, sin usar el recurso consumido 220611.

| Comprobacion | Resultado LOCAL observado |
| --- | --- |
| Escenario/cierre | import-sii-execution, success=true, failureCode=null, salida 0; fin UTC 2026-12-18T00:05:11.9764057Z (17 de diciembre en Bogota) |
| Creacion idempotente | Dos CreateImportIntent devuelven la misma intencion; una sola llamada ExecuteImportIntent |
| Ejecucion | Tres documentos disponibles, Completado, Error ausente, HTTP 200; 4743 ms |
| Consulta | GetImportIntent: mismos tres documentos Disponible/Completado, Error ausente; 12 ms |
| Reconciliacion | ReconcileImportIntent: mismos tres documentos Disponible/Completado, Error ausente; 16 ms |
| Controles independientes | Siete SELECT/huellas antes y despues cambian segun el contrato existente; fases/relacion/cache/indices SQL/XML confirmados por reconciliacion y aserciones del escenario |
| Recurso | READY -> RESERVED -> CONSUMED; no repetir esta ventana ni reutilizarla para otra importacion |
| Integridad | ClassAlmacenamiento, Web.config y DLL instalados conservan sus hashes; sin SQL de preparacion, borrados, cambios de obligatoriedad o despliegue |

Aserciones DOC67-E2E-02/06/07/08/09/10 passed; 01/03/04/05 blocked por falta de evidencia de esas variantes en este escenario. No acredita toda la matriz DOC67, concurrencia, multiples expedientes ni recuperacion. El caso positivo con tres sellos no reprodujo IMPORT_UNAVAILABLE. Consulta y ejecucion locales usan datos distintos de produccion; no se certifica igualdad de DLL cargada, esquema, permisos, volumen o infraestructura entre ambos ambientes. La causa de produccion sigue pendiente de su traza interna o de aislar GetImportIntent con el contexto autorizado de la tarea afectada. No se atribuye el fallo al almacenamiento ni se implementa una correccion sin excepcion reproducida.

Artefactos privados nuevos: C:/Users/maum_/source/repos/_build/sii-execution-local-220612/platform-evidence.json, running.json, exit.json y proof.json. SHA256 de evidencia=8738b2114afcdb77fe0b5ffac2ac4e059cd53a908e5f883ca72bd83c489f9dd2; resultado=d5cf6e18a65a86158a769d46d35304fa254c5306fe70766280591fc1e5cdee35. DLL local en disco SHA256=2d0a8aa06a187c5adbc437d6e6885e19cdeee48e14595331e9fde7ddccf72702, conservada antes/despues; no acredita por si sola los bytes cargados en IIS o produccion. Las respuestas completas, contrasenas y cookies no se guardan. Este corte no modifica codigo productivo, la interfaz de Gabinetes, estados de tareas 11/12 ni su alcance pendiente.
