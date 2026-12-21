<!-- opsxj:refinement version=1 state=approved -->

# Refinamiento tecnico DOC-135

## Fuente y alcance

- Ticket: DOC-135 — DOCUARCHI-ACTUALIZACION-CONSULTA.
- Cambio: doc-135-docuarchi-actualizacion-consulta; perfil legacy-webforms-vb; .NET Framework 4.6.1 y MySql.Data referenciados por el proyecto, sin migracion de plataforma.
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1; codigo de las consultas sin diferencias respecto de la exploracion 117d55e3.
- Fuente funcional: specs/docuarchi-actualizacion-consulta/jira-context.md; diagnostico, revision HTML/JS y prompt en Doc/Diagnostico/DocuArchi/Prompt/.
- Aprobacion tecnica del plan por Codex tras inspeccion de codigo y contratos. El estado approved corresponde al refinamiento, no a aceptacion del producto, autorizacion de ambientes ni aprobacion de presupuestos de carga.

## Contexto inspeccionado

Se revisaron DTO legado, endpoints, construccion SQL, proveedores DA/RA, permisos por usuario/grupo, handlers de consulta/acciones, helpers de tabla/exportacion y proyecto. Se repitieron las reproducciones JavaScript: tres reaperturas producen tres solicitudes; respuesta de A puede aplicarse en B; una consulta vieja puede ganar a la nueva; detalle aislado falla por dependencia ausente. No hubo red real en esas reproducciones. Se repitio la suite global: 4 PASS, 0 FAIL, 0 skip.

El autocomplete decide DA/RA a partir de parametros y usa nombre de tabla del cliente, mientras el listado resuelve nombre por ID y usa DA. Es una divergencia comprobada de codigo; no demuestra que las conexiones efectivas apunten a bases distintas. Los permisos de acciones guardados globalmente en sesion requieren validacion por gabinete en cada accion; la pertenencia no se infiere de lo que muestra la tabla.

## Decisiones aprobadas

| ID | Decision verificable | Evidencia de codigo | Design | Requirement | Tasks |
| --- | --- | --- | --- | --- | --- |
| D-01 | Contexto autorizado y origen de datos: Resolver identidad, permisos, gabinete, tabla y conexion en servidor por solicitud; listado y autocomplete comparten el origen DA autorizado. | webservice/WebServiceDocuarchi.asmx.vb::ServiceSolicitaPermisosSessionGabinete; Docuarchi/ClassDaGabinete.vb::SolicitaPermisosGeneralesGabinete; Defaul/conect.vb::Dbase_Conction_Mysql_DA | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | SQL parametrizado y DBT global: Construir consultas con parametros tipados, identificadores permitidos y DBT <= 1 AND (predicados); cubrir general, avanzada y sugerencias. | Docuarchi/ClassDaGabinete.vb::SolicitasqlConsultaGabinete; SolicitaDatosAutoCompleteConsultaGabinete | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Semantica de busqueda explicita: Conservar Contiene como modo general; ofrecer Exacto/Prefijo de texto por campo y criterios numericos/fechas tipados; validar vacios y extremos de rango. | Docuarchi/ClassDaGabinete.vb::SolicitasqlConsultaGabinete; js/Docuarchi/JSOptionConsultaGabinete.js::_SolicitaDatosConsulta | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Paginacion de servidor por cursor: Endpoint aditivo con 50 filas por defecto, opciones 50/100, maximo 100, orden estable por campo permitido e ID; N+1 y cursores protegidos sin COUNT por pagina. | Docuarchi/ClassDaGabinete.vb::CDParamenterGabinete; js/java_general/BootstrapTable.js; Docuarchi/WebFormDaPrincipal.aspx::table_consulta_gabinete | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Vigencia y ciclo de vida de interfaz: Estado unico para general/avanzada/paginacion y una generacion por consulta; autocomplete lleva secuencia independiente y contexto padre; descartar callbacks antiguos. | js/Docuarchi/WebFormDaPrincipal.js::EventSolicitaConsultaGeneralGabinete; JSOptionConsultaGabinete.js::_ConsultaOpcionesGabinete | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Autocomplete idempotente y acotado: Una suscripcion activa por input, debounce de 300 ms, minimo 4 caracteres y maximo 15 sugerencias unicas; cancelar y descartar solicitudes reemplazadas. | js/java_general/ASMXClient.js::autoCompleteNative; js/Docuarchi/WebFormDaPrincipal.js::EventSolicitiaFormularioConsulta | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Seleccion y acciones seguras: Seleccion explicita de pagina actual; limpiar al paginar, ordenar, filtrar o cambiar gabinete; validar permiso y pertenencia de cada ID en servidor y prevenir doble envio. | js/Docuarchi/WebFormDaPrincipal.js::EventActivaEliminarMultiplexRegistros; JSIndiceGabinete.js; webservice/WebServiceDocuarchi.asmx.vb::ServiceEliminaDocumentoGabinete | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Visor, versiones y detalle con identidad estable: Conservar ID, DBT y ESTADO_FIRMA_DIGITAL; todas las acciones reciben gabinete e ID explicitos; implementar detalle aislado sin importar controladores completos de Migracion. | js/Docuarchi/WebFormDaPrincipal.js::operateFormattertablebootmig; window.operateEvents; js/versiondocumento/gestion_version_documento.js | D-08 | RQ-08 | Origen: D-08, RQ-08 |
| D-09 | Exportacion con alcance declarado: Ofrecer pagina actual y resultados filtrados; conservar XLSX y columnas permitidas; exportacion filtrada por servidor en bloques, con permisos y limites explicitos, separada del listado. | js/table_boo/table_boot_config.js::exportTableToExcelHybrid; js/Docuarchi/WebFormDaPrincipal.js::btn_dow_load_gabonete | D-09 | RQ-09 | Origen: D-09, RQ-09 |
| D-10 | Compatibilidad HTML y bibliotecas: Adaptadores locales y opciones por instancia; preservar API ASMX antigua, helpers/globales y consumidores; retirar imports duplicados solo con prueba de dependencia y versionar assets afectados. | Docuarchi/WebFormDaPrincipal.aspx; ASMXClient.js; BootstrapTable.js; table_boot_config.js | D-10 | RQ-10 | Origen: D-10, RQ-10 |
| D-11 | Plazos, sesion, errores y observabilidad: Conservar autenticacion/sesion; comandos con timeout explicito y resultado publico catalogado; medir esperas, SQL, serializacion y render por separado sin datos sensibles. | webservice/WebServiceDocuarchi.asmx.vb::EnableSession; Defaul/conect.vb::MYSQL_SELECT_FIELD; ASMXClient.js | D-11 | RQ-11 | Origen: D-11, RQ-11 |
| D-12 | Optimizacion demostrada e indices reversibles: Medir planes reales y 4,5 millones de filas representativas antes de aceptar escala; proponer DDL por consulta/selectividad y version comprobadas, separado de producto y con reversa. | Doc/Diagnostico/DocuArchi/Prompt/diagnostico.md; Defaul/conect.vb; metadatos locales mercantil | D-12 | RQ-12 | Origen: D-12, RQ-12 |
| D-13 | Regresion, integracion y E2E reales: Casos negativos con codigo productivo, ASMX/base de prueba reales y recorridos de navegador; fixtures aisladas, autorizacion por ambiente/cuenta y controles SELECT por intervalo. | tests/bootstrap-table-global-contract.test.cjs; tools/e2e/package.json; AGENTS.md; informes de diagnostico | D-13 | RQ-13 | Origen: D-13, RQ-13 |
| D-14 | Publicacion, reversion y cierre verificables: Registrar nuevos archivos en el vbproj, compilar/publicar aislado y versionar JS; documentar despliegue y retorno a version previa por capacidad; cerrar solo con evidencia de todos los niveles. | GestionDocumental-Docuarchi.net.vbproj; Docuarchi/WebFormDaPrincipal.aspx; tools/opsxj/scripts/lib/refinementService.js | D-14 | RQ-14 | Origen: D-14, RQ-14 |
| D-15 | Criterios genericos de relacion de expediente por unico/obligatorio configurados, sin excepcion fija para NIT. | ImportExpedientCoordinator; ModernSiiExpedientSubjectResolver; informe 08 | D-15 | RQ-15 | Origen: D-15, RQ-15 |
| D-16 | Error publico completo de importacion con significado seguro y referencia de trazabilidad. | ImportExecutionErrorCatalog; ImportarServicioWebApi; ProgressView; informe 08 | D-16 | RQ-16 | Origen: D-16, RQ-16 |

## Requisitos verificables

| ID | Resultado observable | Escenario o criterio de aceptacion | Riesgo/compatibilidad |
| --- | --- | --- | --- |
| RQ-01 | Contexto autorizado y origen de datos | Manipular gabinete, tabla, conexion o grupo no permite leer ni modificar documentos ajenos. | No confiar en nombres, DBMS ni permisos globales de otro gabinete. |
| RQ-02 | SQL parametrizado y DBT global | Apostrofes, comodines e intentos de inyeccion se procesan conforme al contrato y DBT restringe todas las ramas. | Mantener permisos y proyeccion requerida; una comilla no cambia la estructura SQL. |
| RQ-03 | Semantica de busqueda explicita | Cada modo y rango produce el conjunto esperado, incluidos solo-desde y solo-hasta. | La mejora no cambia subcadena a igualdad silenciosamente ni elimina campos consultables autorizados. |
| RQ-04 | Paginacion de servidor por cursor | Con datos estables se recorren 5001 coincidencias sin omision ni duplicados y sin truncamiento a 5000. | El adaptador de Gabinetes usa siguiente/anterior; otros paginadores mantienen su contrato. |
| RQ-05 | Vigencia y ciclo de vida de interfaz | Cambiar gabinete, cerrar/reabrir o invertir respuestas nunca aplica filas ni errores de otro contexto. | Un finally antiguo tampoco altera spinner, error o acciones de una consulta nueva. |
| RQ-06 | Autocomplete idempotente y acotado | Tras 1/3/10 reaperturas una entrada produce una sola solicitud estabilizada y ninguna sugerencia antigua. | Opciones por instancia o componente local; consumidores actuales conservan valores por defecto. |
| RQ-07 | Seleccion y acciones seguras | Cancelacion y consulta generan cero mutaciones; una accion afecta exclusivamente IDs autorizados del contexto vigente. | Mantener reglas de edicion/eliminacion y manejar fallo parcial sin repetir operaciones exitosas. |
| RQ-08 | Visor, versiones y detalle con identidad estable | Despues de ordenar/paginar cada accion abre el documento correcto y detalle no arroja ReferenceError. | La dependencia ausente se confirma en navegador y se corrige sin globals de otro modulo. |
| RQ-09 | Exportacion con alcance declarado | El archivo descargado coincide con el alcance elegido; limites de formato/recursos se comunican sin truncamiento silencioso. | No equiparar getData a todas las coincidencias ni agregar exportacion de seleccionados sin necesidad. |
| RQ-10 | Compatibilidad HTML y bibliotecas | Gabinetes y modulos vecinos mantienen arranque, formularios, postback, modales, seleccion y exportacion. | Inventario comprobado de 3/13/14 consumidores explicitos; inspeccionar tambien cargas dinamicas. |
| RQ-11 | Plazos, sesion, errores y observabilidad | Vacio, timeout, sesion expirada, cancelacion, permiso y error se distinguen y finalizan la carga actual. | Cancelar fetch no acredita cancelar SQL ni resuelve la exclusion de sesion; no introducir Task.Run como sustituto. |
| RQ-12 | Optimizacion demostrada e indices reversibles | Las consultas cumplen presupuestos numericos fijados antes de la carga; fallos o falta de insumos bloquean aceptacion. | MySQL local 5.1/InnoDB no acredita version de produccion; no recomendar FULLTEXT ni indices por conjetura. |
| RQ-13 | Regresion, integracion y E2E reales | Matriz completa con evidencia por SHA y sin convertir casos no ejecutados en aprobados. | Las cuatro pruebas globales y reproducciones simuladas no acreditan aceptacion funcional ni rendimiento. |
| RQ-14 | Publicacion, reversion y cierre verificables | Paquete completo, contratos compatibles y puertas tecnicas/aceptacion verificadas sobre la version entregada. | Sin upgrade global, sin activar por listas de usuarios y sin cambios de otros tickets. |
| RQ-15 | Criterios configurables de relacion de expediente | Cuatro combinaciones de unico/obligatorio, valores ausentes y ambiguedad segun spec RQ-15 e informe 08. | Conservar identidad documental y consumidores legacy. |
| RQ-16 | Error publico completo y explicativo | Codigo/mensaje/significado/referencia en el error global de ejecucion conforme a spec RQ-16 e informe 08. | No publicar excepciones crudas; no implica recuperacion automatica. |

## Dependencias operativas de aceptacion

- B-01: E2E autenticadas e integracion mutante BLOQUEADAS hasta contar con ambiente, cuentas, gabinetes y fixtures autorizados especificamente para DOC-135. Los permisos antiguos de DOC-134 no aplican.
- B-02: Certificacion de rendimiento BLOQUEADA hasta inventariar el servidor objetivo, planes e indices reales y disponer de dataset representativo de 4,5 millones, capacidad y presupuestos numericos acordados antes de ejecutar.
- B-03: Despliegue compartido, DDL y carga reales requieren su alcance autorizado. Estos limites no impiden implementar ni probar de forma aislada los componentes.
- La escala de exportacion tambien debe demostrar consumo acotado, limite de hoja XLSX y ausencia de bloqueo excesivo de sesion antes de habilitar recorridos largos.

## Resultado del refinamiento

Plan tecnico definido con D-01..D-14 y RQ-01..RQ-14, desarrollo en design/spec, tareas atomicas y matriz en Doc/Tecnica/Opsxj/doc-135-docuarchi-actualizacion-consulta/06-MatrizValidacion.md. Las tareas de producto y aceptacion siguen abiertas. Ejecutar opsxj:refine con --sync para comprobar trazabilidad; ese comando no aprueba pruebas por haberlas documentado.

## Ampliacion solicitada el 2026-12-16: SII

El usuario solicita implementar los seguimientos SII-REL-01/SII-ERR-01 de la seccion 10. D-15/RQ-15 formalizan los criterios genericos de unicidad/obligatoriedad, y D-16/RQ-16 el error publico completo y su significado. Su definicion verificable esta en las nuevas secciones de design/spec. Esta autorizacion no cambia las decisiones ni la evidencia previa de Gabinetes.

| Decision | Requisito | Seguimiento | Tareas |
| --- | --- | --- | --- |
| D-15 | RQ-15 | SII-REL-01 | 10.1, 10.2, 10.3, 10.4, 10.7, 10.8 |
| D-16 | RQ-16 | SII-ERR-01 | 10.1, 10.5, 10.6, 10.7, 10.8 |

La reproduccion real de 220611 confirma un fallo previo; no acredita esta correccion. Nuevas pruebas y cualquier instalacion local conservan su alcance y evidencia propios.


## SII-DIAG-01: diagnostico privado permanente — D-11/RQ-11 y D-16/RQ-16

Contrato autorizado para 15.1..15.12. ExecuteImportIntent y GetImportIntent conservan su envoltura ASMX, permisos, autenticacion, efectos y estados. Un scope local a cada solicitud identifica CONTEXT, COMPOSE, EXECUTE, SNAPSHOT o PROJECT_RESULT; el repositorio agrega WORKFLOW_SNAPSHOT, DOCUARCHI_RELATION, DOCUARCHI_DOCUMENT, DOCUARCHI_NAME y RELATED_EFFECTS, y la proyeccion PROJECT_ITEMS/PROJECT_EFFECTS. La pila de metodos permite distinguir Dispose/RELEASE_LOCK sin alterar su semantica. El diagnostico no reejecuta operaciones ni transforma una intencion Completada en fallida o recuperable.

Evento JSONL privado: version 1, fecha UTC, operacion permitida, referencia publica segura, IntentId de formato valido si existe, TaskId positivo, etapa y duracion monotona; cadena de hasta 8 excepciones con tipo, HResult, codigo MySQL si existe, mensaje tecnico de lista permitida y hasta 8 frames de metodos por excepcion. No serializar ex.ToString, SQL, parametros, contenido/documentos, mensajes arbitrarios, rutas de codigo fuente, conexion, cookies o secretos. Mensajes desconocidos se sustituyen por DETAIL_REDACTED conservando tipos, codigos y metodos; mensajes de codigos internos exactos y categorias SQL numericas siguen siendo utiles. Limite UTF-8 de 16 KiB por evento, reduciendo frames/internas con indicador Truncated; nunca truncar o reescribir el mensaje funcional publico por esta politica privada.

Destino fijo derivado de la raiz de aplicacion: App_Data/SiiImportDiagnostics, sin ruta del request ni endpoint de descarga. Solo nombres sii-errors-YYYYMMDD-pPID-GUID.jsonl. Rechazar UNC y reparse points del recorrido App_Data/directorio/archivo. Limites: 1 MiB por segmento, 16 MiB y 32 segmentos propios por directorio, retencion 14 dias UTC. Rotacion por fecha/tamano; purga solo archivos propios, sin seguir enlaces ni tocar documentos/historial. Mutex por ruta canonica en la sesion Windows, compartido por workers del mismo pool/servidor, espera maxima 50 ms; presupuesto cooperativo 100 ms comprobado entre operaciones de archivo, sin prometer abortar una llamada de disco ya iniciada. Sin cola ilimitada. Nodos o sesiones Windows diferentes requieren directorios separados; no se certifica coordinacion distribuida. Lectores ignoran una ultima linea incompleta por fallo de disco. Cualquier fallo del sink/rotacion/limpieza retorna sin sustituir el resultado o la excepcion original; ausencia de log no prueba ausencia de error.

WORKFLOW_RECONCILIATION_UNAVAILABLE y DOCUARCHI_RECONCILIATION_UNAVAILABLE permanecen como codigos publicos exactos con significado y referencia; se conserva IMPORT_UNAVAILABLE para el resto. No se publica el evento, sus internas, ubicacion o pila, ni se cambia EsReintentable por haber escrito el log. La referencia del fallo y del evento es la misma, incluso si la correlacion entrante es invalida y debe generarse un GUID seguro.

Pruebas: componentes VB compilados con sink inyectable y archivos privados temporales; fallos controlados en delegados de frontera y repositorios/lease de prueba, sin hooks en ClassAlmacenamiento ni flags de request para forzar excepciones. Verificar escritura concurrente/rotacion/purga, secretos centinela, fallo del sink, proyeccion y Dispose despues de Completada. Para IIS exigir host/fixture aislados autorizados y la misma referencia en respuesta/evento; si no se dispone de ellos 15.10 permanece pendiente, sin convertir pruebas compiladas o la E2E positiva previa en ese caso. Preparar candidato aislado y reversa sin instalarlo en produccion ni sobrescribir DLL/Web.config locales. Soporte da Modify solo al pool sobre esta carpeta privada; el componente no cambia ACL. El log no sustituye el historial funcional de 11.3/11.7/12.19.

## SQL-PREFIJO-32-01: medicion Docker y prefijo entero localizado

Solicitud 2026-12-18: medir las consultas del laboratorio ya cargado y mejorar el SQL. Cobertura D-02/RQ-02, D-03/RQ-03, D-04/RQ-04 y D-12/RQ-12; contrato acotado en design/spec, vinculado a 8.1..8.4 y 16.4/16.16. Solo se autoriza la equivalencia del prefijo de enteros fisicos hasta 32 bits, con metadata servidor, limites nativos y fallback conservador. No se completa por ello el resto del anexo 16.1 ni se acepta Contiene, produccion, sesion/IIS o toda la escala. Las pruebas deben contrastar oraculo de cadenas, SQL productivo compilado, resultados reales MySQL y tiempos acotados; no declarar ganador un timeout ni confundir estimaciones con filas examinadas.


## SQL-CONTAINS-COVER-01

Contrato localizado D-01/RQ-01, D-02/RQ-02, D-03/RQ-03, D-04/RQ-04, D-05/RQ-05, D-06/RQ-06 y D-11/RQ-11 para las tareas 16.19..16.24 y el binding 16.2. Se reutilizan indices completos y semantica de Contiene; se prueban planes, presupuestos cooperativos y devolucion solo de valores elegibles. Las alternativas se miden en Docker sintetico y las solicitudes cliente por pruebas de componente; ninguna implica certificar produccion, reconfigurar sesion o instalar el candidato en IIS. No cierra cache/infraestructura del resto de 16.1 ni los gates 6.3/8/14 pendientes.

SQL-CONTAINS-COVER-01 implementado y verificado a nivel compilado/MySQL/componente; reportes 13/14. 16.2 y 16.19..16.24 cierran ese alcance, sin cerrar rendimiento de Todos (8.4), sesion, cache o aceptacion productiva. El fallback del UNION global protege collation mixta.

SQL-SESSION-DIAG-01 vincula D-01/RQ-01, D-05/RQ-05, D-10/RQ-10, D-11/RQ-11, D-12/RQ-12 y D-13/RQ-13 a 16.25..16.29. Orientacion visible conservadora, diagnostico local y comparacion de sesion/cache con alcance de fixture; no introduce Session=False ni altera el alcance de las tareas productivas pendientes.

SQL-READONLY-01 concreta D-01/RQ-01, D-10/RQ-10, D-11/RQ-11 y D-13/RQ-13 para 16.7 y 16.30..16.34: handler solo de lectura, reutilizacion de autorizacion vigente sin escrituras de helpers en los caminos inventariados y verificacion IIS con metadatos/permisos sinteticos reales. No cambia almacenamiento, sesion global o contratos de otros consumidores.

Cierre SQL-READONLY-01 localizado: 16.7 y 16.30..16.35 implementadas/probadas; informe16 y flujo14. La parte de medicion de sesion de 6.3/16.6 se acredita para esta decision sin exigir ni cerrar la cache pendiente. 8.4 y aceptacion productiva mantienen su estado; los origenes historicos SII no se reescriben.


## GAB-DIAG-SINK-01: anexo de diagnostico de 16.1/16.12 (2026-12-18)

El contrato concreto se fija en design.md, seccion GAB-DIAG-SINK-01: clases/clave de etapa/directorio/nombres/mutex GAB independientes de SII, evento v1 sin datos de consulta, 16 KiB por evento y cotas/retencion locales. Implementacion y pruebas del destino en informe tecnico 24. Esto completa el destino de 16.12 y su parte del anexo, sin cerrar cache/sesion u otros apartados de 16.1. La captura automatica de la Correlacion de consulta requiere 16.13; su contraste real requiere 16.14/16.18. No basta la existencia del archivo para afirmar instrumentacion activa.


## GAB-DIAG-PIPELINE-01: enlace de 16.13 (2026-12-18)

Query/Suggestions y el handler de lectura conectan el destino ya probado; la misma Correlacion viaja al registro y al DTO funcional. Las etapas mas profundas del adapter/repositorio prevalecen sobre las del servicio. La lista privada incorpora BUDGET para un plazo agotado que no demuestra SQL ejecutado. Disposicion anidada conserva excepcion primaria y libera recursos exteriores; fallos solo de cierre usan DISPOSE. Design.md e informe 25 fijan limites de reloj/captura: no observar espera previa por Session, binding ASMX, ni prometer que un DTO que no pudo serializarse entrego referencia. La DLL principal no se instala en este corte; 16.14/16.18 permanecen parciales.


## GAB-DIAG-PROVIDER-01: verificacion de 16.14 (2026-12-18)

La verificacion versionada de proveedor de informe 26 cierra 16.14 junto a los 229 casos GAB nativos: timeout real, MySQL no catalogado, lectura y recursos, codigos/referencias y fallos del destino. No redefine catalogo o protocolo; PublicError ya reconoce la cadena MySqlException(0)/TimeoutException. El nivel de identidad/permisos es sintetico y Dispose usa un wrapper controlado despues de cerrar la conexion real. La aceptacion ASMX/Chrome/login real no se transforma en PASS por estos resultados y conserva 3.4/7.2/16.18.

## UI-NATIVE-REGRESSIONS-01: evidencia de 16.17 (2026-12-18)

D-05/RQ-05, D-06/RQ-06, D-08/RQ-08, D-10/RQ-10 y D-13/RQ-13 se verifican en los componentes de navegador con zoom nativo real, fixtures existentes y limites del informe 27. 111 regresiones y 117 comprobaciones nativas PASS cierran 16.17. El contraste autentico de UI/red/datos/logs, vecinos y rendimiento conserva 16.18/14.16/14.17 y sus otros gates abiertos; no se suma la evidencia solapada ni se instala un candidato por completar esta regresion.

## SQL-SUGGEST-PREFIX-01 / UI-SUGGEST-QUERY-01 (2026-12-19)

La continuacion explicita del usuario autoriza conectar el prefijo recomendado en informe 28. D-02/RQ-02, D-03/RQ-03, D-05/RQ-05, D-06/RQ-06, D-11/RQ-11 y D-13/RQ-13 sustentan 16.3/16.41: no se rehace IntegerPrefix de 16.4, se reutiliza desde sugerencias con indice cubierto y DBT. Texto explicito proyecta y filtra la columna nativa para conservar acceso/orden del indice; los clientes sin modo conservan Contiene y su compatibilidad. General exige campo para sugerir; la consulta documental mantiene sus tres modos.

El registro de cancelaciones por QueryState limpia exclusivamente el estado de autocomplete al iniciar QueryTable.loading. Informe 29 acredita rojo/verde, 1474 Gabinetes/175 SII compilados, 113 UI, 117 nativos y 216 oraculos/24 muestras reales de proveedor. No se atribuyen pruebas de componente o sintéticas a login/IIS/produccion; 16.1/16.16/16.18 y gates restantes siguen con sus alcances abiertos.

## UI-ENCODING-PUBLISH-01 (2026-12-19)

16.42 complementa la verificacion local previa de 16.8 con un defecto observado por GET en produccion y una reproduccion de lectura ASP.NET heredada. La respuesta remota contiene mojibake con cabecera UTF-8; el mecanismo concreto de origen remoto sigue sin inspeccion fisica/configuracion. Cambio local de BOM/directiva, diez controles IIS privados y 57 pruebas/build/paquete PASS; sin configuracion global o datos alterados. 16.18 y aceptacion de publicacion permanecen pendientes.

## UI-TIF-HANDLER-01 — 2026-12-20

16.45 vincula D-08/RQ-08, D-10/RQ-10 y D-13/RQ-13 con la ruta del generador de los visores de Gabinetes. El handler registrado en la raiz responde; la URL relativa bajo Docuarchi/ devuelve 404. Se corrige solo HttpHandlerName en tres ASPX y el inventario de entrega, con regresion de resolucion de URL y lectura real local del documento 9790. Informe 33 separa 123 pruebas, compilacion/paquete y captura asistida; no acredita una version historica real, todos los formatos TIF ni despliegue productivo y no reabre la cache retirada del alcance.

## UI-SHELL-TOGGLE-01 — 2026-12-20

16.46 vincula D-10/RQ-10 y D-13/RQ-13 a la solicitud explicita de corregir el area del boton del menu principal. La reproduccion confirma una caja de la marca sobre el control y una superficie de enlace menor que el contenedor. Se corrigen contencion, area de click y teclado mediante el adaptador/CSS propios, sin modificar Scoop o backend. Informe 34 registra los seis casos nuevos dentro de 129 regresiones, compilacion/paquete y limites de la evidencia de componente; no acredita despliegue productivo o E2E autenticada nueva.


## Decision final de alcance aceptada — 2026-12-21

El usuario acepta continuar con el cierre del alcance probado despues de que se le propusiera trasladar siete verificaciones no ejecutadas a seguimiento. D-12/RQ-12 conserva las optimizaciones y mediciones historicas, sin nueva certificacion de escala: el rendimiento se acepto por uso productivo. Para D-13/RQ-13 y D-14/RQ-14, la entrega actual se cierra localmente con la evidencia efectivamente obtenida y limitaciones explicitas; no se declara aceptacion integral autenticada ni piloto/retorno productivo.

Los criterios integrales no ejecutados se conservan con sus IDs/textos en el informe 37, fuera de las condiciones de cierre actuales; la recuperacion SII futura en el informe 36. El manifiesto de gobierno mantiene el impacto cross_cutting, exige unit/build/documentation y registra e2e/manual_qa integrales como deferred, nunca PASS ficticio. Los informes 35/38 contienen pruebas, alcance y decision del usuario. No se cambian contratos de producto, reglas de consulta, permisos, almacenamiento o configuracion por esta decision.
