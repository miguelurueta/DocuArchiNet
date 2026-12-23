# DOC-136 — Matriz de recuperación

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Estado de la matriz

Las capacidades siguientes corresponden a bloques 1–11 implementados o conservados. La evidencia nativa/sintética y SQL se distingue en cada fase y en las secciones posteriores. No equivale a instalación, aceptación manual ni E2E autenticada.

| Fase / situación | Métodos implementados y decisión | Evidencia y límite | Origen |
|---|---|---|---|
| Preparación local, recarga o vencimiento | ServicioPreparacionSegmentadaImportacion y action consultar-preparacion: consultar, retomar controlador vigente o seleccionar nueva revisión | Nativo y Chrome sintético; no reconstruye originales ni envía PDF por consultar | D-02, RQ-02 |
| Confirmación sin respuesta | ServicioConsultaImportacion.ConsultarConfirmacion / ProyectarDecisionConfirmacion: CONSULTAR_LOTE, REINTENTAR_CONFIRMACION, PREPARAR_REVISION o DIAGNOSTICO | Nativo, UI y SQL MySQL 5.7; decisión negativa exige lectura serializada | D-03, RQ-03 |
| Recepción pendiente o rechazo elegible | ServicioRecepcionImportacion.Recibir: reselección y reclamación nueva | Nativo/UI/SQL; nombre, tamaño y fecha coincidentes; envío requiere otra decisión | D-04, RQ-04 |
| Recepción incierta con completo | ConsultarRecuperacionRecepcion / RecuperarRecepcion: verificar el mismo intento | Nativo/UI/SQL; formato, hash, pertenencia y exclusión comprobados | D-05, RQ-05 |
| Parcial o ausencia con protocolo acreditado | RecuperarRecepcion CERRAR_SIN_EFECTOS: cierre auditado sin nuevo envío | Nativo/UI/SQL; ausencia sola no basta; conserva parcial y pausa | D-06, RQ-06 |
| Escritor activo / histórico sin protocolo | Consulta de capacidad devuelve ocupado o PROTOCOLO_NO_ACREDITADO | Nativo/UI/SQL; no liberar por timeout; resolución histórica 5.8–5.21 fuera de alcance | D-04, RQ-04 |
| Creación: reserva sin inicio, identidad observada o insuficiente | ConsultarRecuperacionCreacion: actualizar, verificar por ReconciliarRecurso o resolución asistida | 11 casos nativos y 8 Chrome; RetomarCreacion conserva predicado auditado; SQL integral pendiente | D-07, RQ-07 |
| Índices fijados o rechazo VALORES_INCOMPATIBLES | MaterializarValoresArchivo conserva fijados; ReevaluarValoresArchivo resuelve dependencias diferidas del snapshot | 14 casos nativos, 11 UI y 6 SQL MySQL 5.7; sin historia documental, sin almacenamiento | D-08, RQ-08 |
| Reserva documental sin inicio | CerrarReservaSinInicio existente | Regresión nativa/UI; no confirma documento ni solicita guardar | D-09, RQ-09 |
| PREPARADO / AUTORIZADO / RETORNO_OBSERVADO | ConsultarRecuperacionDocumentoV2 diferencia cierre, bloqueo y confirmación; RecuperarDocumento conserva guardias existentes | 8 nativos y 13 UI; SQL V2 real pendiente; mismos IDs, sin escritor | D-09, RQ-09 |
| Metadatos divergentes | Revisión/restauración existentes con sus capacidades | Regresión nativa y 9 UI; no sustituye PDF; SQL integral pendiente | D-09, RQ-09 |
| Continuar otros recursos | ServicioContinuidadSeguraImportacion: consultar observación y levantar pausa sin alterar excluidos | Nativo/NTFS y 8 UI; observación vencida o escritor vivo rechazan; SQL integral pendiente | D-13, RQ-13 |
| Cierre sin respuesta o con impedimento | ServicioCierreLoteImportacion.VerificarCerrar / ConsultarResultado: consulta por misma clave o conserva estado y causa/recurso | Nativo y 9 UI; límites 10000/128/300s; SQL integral pendiente | D-10, RQ-10 |

## Evidencia y dependencias

96 pruebas de navegador/cliente aprobadas en la corrida conjunta final de verify-matriz.ps1 -SkipNative; la regresión nativa completa se ejecutó previamente y pasó sus dos pruebas Node. Los números por bloque no se suman a los 96: algunos recorridos y suites se solapan. 12.1 sigue parcial y 12.3 permanece pendiente después de la revisión manual solicitada. El caso histórico se conserva sin mutación.

## Verificación de pantalla de recepción

| Caso | Evidencia ejecutable | Límite |
|---|---|---|
| Capacidad ligada a revisiones y original exacto | doc136-recuperacion.browser.test.cjs, validadores y navegador | Autoridad y SQL se validan separadamente |
| Verificación de completo / cierre de parcial | Mismo archivo, XHR sintético y decisión explícita | No representa una ejecución en IIS |
| Respuesta perdida, inválida o 403 | Referencia mínima, consulta posterior y remonte | Sin nueva mutación automática |
| Servidor anterior y rollback del protocolo | Sin RPC nuevo; referencia pendiente conservada | No se desplegó un binario |
| Teclado y móvil/escritorio | Chrome 390/1280 px y capturas locales | Datos sintéticos |
| Regresión documental | doc133-recuperacion-browser.test.cjs | No acredita SQL ni SII |

## Preparación y confirmación

| Situación | Acción implementada | Evidencia / límite |
|---|---|---|
| Preparación local pausada | Continuación explícita del mismo controlador | Regresión segmentada, 41 pruebas sintéticas |
| Inventario local perdido | Consulta informativa y reselección; no transfiere PDF | Chrome sintético |
| Preparación conserva plan | ConsultarConfirmacionLote, incluso si está vencida | Chrome sintético |
| Plan con lote | Consultar el mismo lote | Servicio/proyector y navegador |
| Plan revisable vigente sin lote bajo exclusión | Ofrecer Confirmar la misma revisión | Proyección nativa y SQL concurrente MySQL 5.7; E2E autenticada pendiente |
| Plan vencido sin lote bajo exclusión | Nueva selección por decisión explícita | Proyección nativa y SQL concurrente MySQL 5.7; E2E autenticada pendiente |
| Lectura negativa anterior o no serializada | Diagnóstico; sin repetir ni preparar | Contrato y navegador |

## Integración SQL de recepción y confirmación

| Caso | Evidencia real del laboratorio |
|---|---|
| Dos confirmadores y consulta durante commit | Un lote; consulta espera y devuelve el lote confirmado |
| Cierre y auditoría | Una transacción; un parcial conservado |
| Fallo de auditoría antes de commit | Cierre completo revertido |
| Completo y respuesta de verificación perdida | Mismo PDF, recepción y clave; una auditoría |
| Ausencia con protocolo / histórico sin protocolo | Cierre acreditado / resolución asistida |
| Escritor activo y reclamación tardía | Sin cierre concurrente ni escritura con reclamación cerrada |
| Recuperaciones solapadas | Una auditoría; resultado histórico consultable |
| Nuevo envío y rechazo conocido | Reenvío explícito; otro intento, sin repetir el anterior |
| Plan vencido | Otra revisión como decisión; ningún lote creado por confirmación vencida |

La E2E autenticada permanece sin ejecutar hasta después de la revisión manual solicitada.

## Actualización de creación implementada

| Evidencia del intento de creación | Decisión de consulta | Efecto al consultar |
| --- | --- | --- |
| Reserva estructural sin inicio | Actualizar lote para comprobar Retomar creación auditado | Ninguno |
| Identidad y prueba de creación observadas | Verificar el expediente existente | Ninguno |
| Confirmación persistida | Consultar el mismo lote/expediente | Ninguno |
| Identidad o prueba insuficiente | Resolución asistida con referencias | Conserva bloqueo |

La consulta no crea ni comprueba físicamente el expediente. La acción posterior reautoriza y usa las reglas actuales. Resolución histórica de recepción 5.8–5.21 cancelada por exclusión de alcance.

## Índices rechazados implementados

| Condición | Acción disponible | Resultado |
| --- | --- | --- |
| VALORES_INCOMPATIBLES, recepción confirmada, expediente válido y sin historia documental | Consultar capacidad y reevaluar con confirmación | Fijar conjunto completo o conservar rechazo auditado |
| Resultado ya confirmado para la misma clave | Consultar resultado | Mismo resultado, sin nuevo proveedor ni evento |
| Respuesta no confirmable | Consultar resultado por referencias | Conserva bloqueo hasta evidencia; sin replay |
| Otro rechazo, valores ya fijados o historia ALMACENAR | Diagnóstico | Sin reevaluación |

Éxito no almacena documentos. Las reglas del plan, la recepción y el expediente se conservan. La evidencia SQL corresponde al laboratorio integral MySQL 5.7; no se declara E2E autenticada.

## V2, cierre y continuidad — estado vigente de tareas 10–11

| Evidencia/estado | Acción vigente | Límite y prueba |
|---|---|---|
| PREPARADO acreditado | Consultar y solicitar cierre sin invocación | Revalida guardia; no confirma documento. Nativo y navegador sintético. |
| AUTORIZADO sin retorno | Consulta y diagnóstico | No habilita cierre ni confirmación. Nativo y navegador sintético. |
| RETORNO_OBSERVADO clasificado, creación acreditada | Confirmar documento observado | Revalida original/relaciones con recuperación existente; no vuelve a escribir PDF. Nativo con dobles + UI. |
| Commit de recuperación positivo sin respuesta | Consultar el mismo intento | Resultado auditado DOCUMENTO_YA_CONFIRMADO; sin replay. Commit representado con doble, no SQL real. |
| Cierre sin invocación auditado | Consultar INTENTO_CERRADO | Se distingue del documento confirmado. Nativo/UI. |
| Relaciones o metadatos divergentes | Revisión/restauración existente elegible | No reemplaza PDF. Regresión sintética de restauración. |
| Lote con documentos pendientes o límite de cierre | Mantener estado e identificar recurso/límite | 10000 archivos, 128 raíces y 300 segundos existentes. Nativo/UI; SQL integral pendiente. |
| Commit de cierre sin respuesta | ConsultarResultadoCierreLote con la misma clave | Consulta la auditoría antes de otra decisión; sin repetir cierre. Nativo/UI. |
| Continuar otros recursos elegibles | Levantar pausa con observación y exclusiones actuales | Excluido conserva estado, IDs e intento. Observación vencida/escritor vivo impiden avanzar. Nativo/NTFS/UI. |

La matriz SQL 12.1 sigue parcial: 15 casos reales de recepción/confirmación y 6 de índices en MySQL 5.7, conservados en sus laboratorios separados. Los casos V2/cierre/continuidad anteriores tienen servicio real, staging/NTFS cuando corresponde y dobles de SQL; no se elevan a prueba SQL. La E2E autenticada 12.3 y la aceptación manual de estas acciones están pendientes.

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.

Seguimiento vigente: 60 tareas ejecutables, 56 completadas y cuatro pendientes (12.1, 12.3, 12.6 y 12.7). Las catorce tareas canceladas no se cuentan como completadas ni bloquean el cierre. Los recuentos y referencias a aplazamiento del 22 de diciembre son evidencia de la decisión anterior, sustituida por esta aclaración. No se han ejecutado nuevas pruebas de producto ni actuaciones en producción en esta actualización documental.

## Evidencia SQL y reversión vigente — 2026-12-23

| Fase | SQL comprobado | Qué sigue fuera de esa prueba |
|---|---|---|
| Preparación | Repositorio: inicio/parte, consulta por clave, replay y rollback real de parte; plan sin lote | Navegación autenticada y recorrido de sellado completo en IIS |
| Confirmación | Mismo plan con dos confirmadores y lectura serializada; vencimiento | E2E autenticada |
| Recepción | Exclusión, reclamación, parcial/completo, rollback, consulta/reenvío separados | E2E autenticada y entorno real |
| Creación | Núcleo de checkpoint: mismos IDs, replay sin escritura y rollback de auditoría | Cargador/contexto completo y creador externos simulados |
| Índices | Repositorio de reevaluación: fijar/rechazar, CAS, auditoría/rollback y replay | Proveedor y E2E real comprobados separadamente con dobles |
| V2 | Núcleos: cuatro acuses perdidos, rollback por escritura y retorno confirmado/consultado sin escritor adicional | Catálogo/vistas/escritor simulados; consolidación agregada no ejecutada en esos callbacks |
| Cierre | Núcleo de cierre y lector de auditoría por clave, rollback; continuidad conserva excluido | Verificación física integral de los documentos e IIS no ejecutados |

Total: 40 casos SQL aprobados, repartidos 15/6/19 en tres laboratorios MySQL 5.7 independientes. No deben describirse como 40 E2E ni como ejecución MySQL 5.1. 12.1 acredita esta matriz aislada; la evidencia anterior de pruebas nativas/UI conserva su nivel.

La reversión 12.6 acredita lectores de dos binarios y restauración offline de siete archivos por un guardián independiente, con evidencias conservadas y rechazo de reclamaciones antiguas/inválidas. No habilita un despliegue ni acredita drenaje real de IIS. Seguimiento actual: 58 de 60 tareas completadas; pendientes 12.3 (E2E después de la revisión manual) y 12.7 (cierre documental al disponer de esa evidencia). Las catorce tareas históricas están canceladas.

## Retorno a DOC-136: lote87 completado — 2026-12-23

Después del paréntesis de diagnóstico SII, el usuario solicita continuar con importación de carpetas. Los cambios de datos de producción SII quedan para su ventana; el agente no los ejecuta. Al retomar se consulta el lote87 mediante el resolvedor local existente y SELECT parametrizados, sin autenticación nueva de navegador ni efectos de importación.

Lectura de preparación a las 16:24:47 UTC: usuario141/empresa2/nivel223, plan149 CONFIRMADO, preparación42 SELLADA, raíz110 COMPLETADA y lote87 COMPLETADO/revisión9431. Los1047archivos están RECIBIDO/COMPLETADO; ya no hay993pendientes. Perfil29/versión54, gabinete DA43, tipo de expediente6, doce reglas/seis con proveedor. Evidencia excluida: .tmp/doc136-seven-readiness-87a8abded35d4525bd3f360811286156/readiness.json en el scratch del agente.

Verificación adicional a las 16:27:41 UTC: PASS_COMPLETE_LOT87_LOGICAL_BASELINE, con1047IDs de documento únicos y1047IDs de inventario únicos. La huella de los primeros54documentos coincide con la prueba anterior: cc8803d8d2c28d5c8438886d1a03c672f6b9c5e7a976bd1b7c855a65eb84954e. La revisión permanece estable entre lecturas; no se modifica estado, archivo ni auditoría. Conserva referencias públicas por archivo/documento/inventario y su SHA-256 en .tmp/doc136-complete87-e641e99c85b542fcb9ec761d4709234d del scratch. Esta comprobación lógica no verifica contenido físico de cada PDF ni demuestra recuperación autenticada ante interrupciones.

El plan de siete fases debe tomar el lote87 completado como referencia de conservación. Preparación, confirmación y creación ya concluyeron y no se retroceden estados para provocar errores. Se solicita autorización concreta para un lote auxiliar mínimo en el mismo sitio/cuenta/nivel: una preparación/plan, un lote, un expediente y un PDF. No se crea ni se importa ese auxiliar sin respuesta; no se reutilizan ventanas o credenciales anteriores. La solicitud de continuar el importador no se presenta como una respuesta a la autorización pendiente del auxiliar.

12.3 y12.7 siguen abiertas;58/60 tareas. La referencia anterior de54completados/993pendientes describe el corte histórico previo, sustituido por esta lectura actual. El repositorio y la aplicación no cambian durante las comprobaciones; solo se actualiza esta evidencia documental. No hay despliegue, cambios de almacenamiento o actuaciones en producción en este retorno.

## Prueba visible solicitada: resultado detenido y corrección del arnés — 2026-12-23

El usuario autoriza un auxiliar mínimo y solicita resultados reales por prueba, preferentemente en Chromium visible. Después precisa que necesita ver la interfaz real en cada parada. El informe HTML inicial no acredita ese recorrido visual: las cuatro ventanas siguientes están STOPPED y no validan ninguna de las siete fases completas.

| Ventana | Resultado observado | Efectos de importación |
|---|---|---|
| aefad522830a8e0c51393f5033326285 | DOC111_SELECT_TABLE_UNAVAILABLE antes de login: el arnés seleccionó el DSN incorrecto para el control DA. | Sin preparación, lote o documento. |
| cac2b5d43ee40618488b8b7ad58655d3 | DOC111_SELECT_FAILED: el control intentó leer la auditoría completa de87 por un lector limitado a10000filas. SELECT independiente cuenta15715eventos. | Sin preparación, lote o documento. |
| 041f1a1a92a634fa66a00d06864abf1d | Preparación43 creada; RegistrarPartePreparacion rechazó la raíz con HTTP400/SOLICITUD_INVALIDA. El perfil54 exige fecha inicial de ejecución, omitida por el arnés. | Solo preparación43; sin lote o documento. |
| f8849af1c3a1e51e43790e99f4db3d58 | Las dos partes quedan VALIDADA/revisión5. El corte de SellarPreparacionPlan no fue acreditado: DOC136_SEVEN_CUT_NOT_CONFIRMED. El arnés había usado una clave de cierre distinta de la clave de preparación. | Preparación43 conservada; sin plan, lote o documento. |

Los tres recorridos autenticados registran728HTTP,21SELECT instrumentados y tres sesiones, además de preflight y lecturas diagnósticas separados. No se reutilizan sus ventanas ni se modifican sus resultados. Evidencia excluida: carpetas doc136-seven-<ventana> y doc136-seven-attempts-summary.json en el scratch del agente. No se convierten los errores del arnés en errores probados del importador.

SELECT posterior sobre43 confirma BORRADOR/revisión5, dos partes VALIDADA, plan_id nulo y vencimiento2026-12-23T18:19:22UTC. La vigencia venció; no se cambian fechas o estados en SQL para continuarla. No se creó lote, expediente, recepción ni documento mediante estos ensayos.

Arnés corregido: RA/DA usan la base local comprobada docuarchi; la auditoría de87 se pagina en SELECT de5000filas con contadores independientes; la fecha es explícita; se conserva la misma clave entre inicio y sellado; un rechazo conocido se entrega al cliente y no se trata como un corte exitoso. El arnés muestra la ventana nativa del importador, consulta sus referencias públicas y captura la pantalla durante15segundos por parada; el informe HTML se guarda aparte y ya no ocupa la ventana del navegador. Estas correcciones son de pruebas; no cambian la aplicación ni ClassAlmacenamiento.vb.

Verificación local:21pruebas PASS entre doc136-seven-phases.test.cjs y doc136-paused-lot.test.cjs. No acredita ejecución autenticada de las siete paradas ni acciones de recuperación pulsadas en la interfaz. Los comandos del arnés se envían por la API publicada del navegador y las paradas consultan la vista nativa; esa distinción permanece explícita. No se presenta una captura de resultados esperados como pantalla del producto.

Se prepara offline una revisión de reemplazo del mismo PDF, ventana2758f2ec9b8bc98ade48cd52ac61d645; no ejecutada. Se solicita ampliación del alcance inicial de una preparación porque43venció. Hasta recibir respuesta no se inicia esa revisión.12.3 y12.7 continúan abiertas:58/60, con14tareas históricas canceladas. El lote87 sigue siendo referencia de conservación; las lecturas de estos ensayos no importan sus documentos de nuevo. No hay despliegue ni actuación en producción.
## Resultado vigente de la prueba autorizada en Chromium — 2026-12-23, 19:41 UTC

El usuario autoriza expresamente una revisión de reemplazo del mismo PDF después del vencimiento de43. Se ejecuta en LOCAL, LUZ.AGUILERA/141, empresa2, nivel223 y perfil29/versión54. No se modifica la preparación vencida ni los lotes históricos. La vista nativa se consulta y permanece visible15segundos por parada; el informe HTML no ocupa la ventana del navegador.

Resultado final: PASS_APPLICABLE_PHASE_RECOVERY_AND_FINAL_STATE. Son seis recuperaciones de respuesta confirmadas y el estado de cierre normal COMPLETADO; no son siete recuperaciones positivas del cierre especial. El caso crea una preparación44/plan150, lote88, raíz111, archivo18102, expediente730/relación1151, documento17703 e inventario39159.

| Fase técnica | Resultado real | Referencia / evidencia |
|---|---|---|
| 1. Preparación | PASS: sello persistido y consultado tras interrumpir el acuse. | Preparación44 SELLADA, plan150/revisión1; ocho índices del proveedor/reglas disponibles. |
| 2. Confirmación | PASS: el lector serializado devuelve el mismo lote tras el corte. | Lote88; raíz111 y archivo18102; no segunda confirmación. |
| 3. Recepción | PASS: RECIBIDO recuperado por consulta. | Un envío, un intento de recepción confirmado. |
| 4. Creación | PASS: identidad recuperada, sin volver a crear. | Expediente730, relación1151, intento31620. |
| 5. Índices | PASS: nueve valores fijados. | VALORES_YA_FIJADOS; reevaluación no elegible. |
| 6. Almacenamiento | PASS: resultado e índices físicos comprobados sobre los mismos IDs. | Documento17703, inventario39159, intento31621; un solo guardado. |
| 7. Cierre normal | PASS de consulta final: COMPLETADO y carpeta completada en la vista nativa. | No ofrece VERIFICAR_CERRAR_LOTE. Recuperación especial de cierre: NO_APLICA. |

La primera ventana2758f2ec9b8bc98ade48cd52ac61d645 acredita las primeras cinco paradas y el acuse perdido del almacenamiento, pero conserva STOPPED/DOC111_DOCUMENT_VALUES_INVALID: el control genérico esperaba el nombre original completo en SEGUNDO_NOMBRE_DOCUMENTO. El snapshot publicado usa SEGMENTOS, posición2, separador «-», sin extensión; el nombre correcto del listado es7004128695. La consulta independiente comprobó que las13comparaciones coinciden al respetar esa regla. Se corrige la expectativa del arnés reutilizando verifyKnownDocument y el objetivo NombreListadoDocumental del plan sellado; no se cambia el documento ni el escritor.

La continuación7812601475cd67c2159526eb059c08f7 acredita la sexta parada y conserva STOPPED tras una suposición incorrecta del arnés: solicitó cierre especial de un lote ya COMPLETADO y no contempló la ausencia de resultado auditado. El código existente solo habilita esa recuperación en PENDIENTE_VERIFICACION. El arnés consulta ahora las capacidades antes de solicitarla y trata una historia nula como no confirmada. No se cambian estados para fabricar un cierre pendiente ni se presenta esa solicitud como una recuperación positiva.

La ventana0aac39fa1d7dc4c5aab88b4a54e77219 es exclusivamente de lectura y acredita la séptima parada. Chromium muestra «Importación finalizada», lote88 COMPLETADO, un archivo recibido/completado y la misma identidad de expediente/documento. Se conserva el resultado PASS con la clasificación NO_APLICA del cierre especial. Cero envíos, guardados o solicitudes de cierre adicionales en esta ventana.

Verificación independiente posterior: PASS_INDEPENDENT_IMPORT_POSTFLIGHT a las19:41:08UTC. Confirma un documento en gabinete, una fila de inventario, un intento confirmado de recepción/creación/almacenamiento y los1047IDs originales del lote87 conservados. Los seis hashes de fuente/runtime ligados a la última ventana coinciden. No efectúa SQL de mutación ni una nueva lectura física de los bytes del PDF.

El caso de reemplazo suma1429HTTP,99SELECT instrumentados y tres sesiones independientes, más cuatro SELECT de preflight y los controles nativos/diagnósticos separados. Se conservan todas las ventanas detenidas y no se reutiliza su presupuesto. Los contadores agregados acreditan un PDF enviado y un documento almacenado; las continuaciones no repiten sus efectos.27pruebas locales del arnés PASS; se mantienen separadas de los40casos MySQL5.7 de12.1 y de las pruebas de navegador con dobles.

Evidencia excluida en el scratch del agente: doc136-seven-2758f2ec9b8bc98ade48cd52ac61d645; doc136-seven-7812601475cd67c2159526eb059c08f7; doc136-seven-0aac39fa1d7dc4c5aab88b4a54e77219. Esta última contiene result.json, independent-postflight.json, evidence-manifest.json y capturas-reales.html. El manifiesto SHA-256 es f3ad2335c932bb54e32a1d40c8e55bb488c9da72e33c0915d1d4938e5ec23aa0 y liga las siete capturas nativas a sus ventanas originales. No contiene credenciales, cookies o respuestas HTTP privadas.

Límites: los comandos usan la API publicada del navegador; las consultas/paradas recorren la interfaz real. No se acredita que se haya pulsado cada acción de recuperación de un recorrido manual completo. Los cortes se realizan después del procesamiento confirmado del servidor, no mediante una caída interna. Los estados PREPARADO/AUTORIZADO/rechazo de índices y el cierre especial positivo conservan su evidencia nativa/SQL/sintética previa; este auxiliar no los fuerza ni los declara probados por E2E. Solo se acredita la cuenta y el contexto autorizados. No hay cambios de producto, ClassAlmacenamiento.vb, esquema, SII o DOC-135, ni despliegue en producción en estos ensayos.

Seguimiento vigente:12.3 completada con los resultados aplicables y las limitaciones anteriores;59/60.12.7 permanece pendiente de la revisión documental final. Las14tareas históricas siguen canceladas.