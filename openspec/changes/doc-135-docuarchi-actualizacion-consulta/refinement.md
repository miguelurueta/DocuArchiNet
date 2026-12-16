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
