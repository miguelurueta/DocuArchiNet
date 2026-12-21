<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16 -->
## Context

DOC-135 parte del diagnostico versionado en Doc/Diagnostico/DocuArchi/Prompt/ y del contexto Jira preservado en specs/docuarchi-actualizacion-consulta/jira-context.md. Base revisada 91b6523f9922b2d1394f13f1c96e1d896fbd19b1. No hay diferencias de producto en el recorrido estudiado desde 117d55e3. El proyecto declara .NET Framework 4.6.1 y MySql.Data 9.4; la compatibilidad efectiva del binario y MySQL objetivo se verificara en build/integracion, sin cambiar paquetes por suposicion. La base local pequena no representa la carga de produccion.

```mermaid
flowchart LR
    UI[Gabinete y generacion vigentes] --> C[Cliente y tabla locales]
    C --> A[ASMX paginado aditivo]
    A --> S[Servicio de consulta]
    S --> P[Identidad, permisos y metadatos]
    P --> Q[Plan SQL parametrizado]
    Q --> R[Repositorio DA: N mas 1]
    R --> C
    C --> E[Exportacion con alcance explicito]
    E --> X[Handler autorizado y lectura por bloques]
```

## Goals / Non-Goals

El objetivo es una consulta segura, con navegacion acotada y acciones coherentes a escala, preservando filtros, permisos y consumidores. Quedan fuera migrar Web Forms, sustituir motores, reformar globalmente conect.vb, cambiar almacenamiento/documentos o considerar esta entrega realizable y aceptada en una hora sin ejecutar su matriz.

## PRECONDICIONES DE RUTAS

Inventario previo de archivos exactos; los marcados nuevos son una planificacion, no archivos implementados. Las raices existentes son Modelo/, DTOs/, Services/ e Infrastructure/Repositories/; no crear raices paralelas Models/ o Repositories/. Registrar archivos nuevos explicitamente en GestionDocumental-Docuarchi.net.vbproj. Verificar convenciones de namespace y las referencias realmente instaladas antes de compilar. Los servicios web permanecen bajo webservice/.

| Archivo exacto | Estado previsto | Responsabilidad |
| --- | --- | --- |
| Modelo/Docuarchi/ConsultaGabinete/GabineteQueryDefinition.vb | nuevo | Criterios normalizados, tipos, orden y contexto inmutable; sin HTTP ni SQL. |
| DTOs/Docuarchi/ConsultaGabinete/GabineteQueryDtos.vb | nuevo | Contratos request/response de consulta, sugerencias y preparacion de exportacion. |
| Services/Docuarchi/ConsultaGabinete/GabineteQueryService.vb | nuevo | Casos de uso, autorizacion por solicitud, presupuesto, coordinacion y mensajes publicos. |
| Services/Docuarchi/ConsultaGabinete/GabineteExportService.vb | nuevo | Exportacion filtrada autorizada y lectura/escritura por bloques. |
| Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryAuthorizationAdapter.vb | nuevo | Identidad y permisos legados sin guardar permisos de otro gabinete; acceso a metadatos. |
| Infrastructure/Docuarchi/ConsultaGabinete/GabineteQuerySqlBuilder.vb | nuevo | Plan SQL parametrizado, proyeccion, predicados, orden y keyset. |
| Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryCursorProtector.vb | nuevo | Cursor protegido y validacion de identidad, contexto, version y vencimiento. |
| Infrastructure/Docuarchi/ConsultaGabinete/GabineteExportWriter.vb | nuevo | XLSX por escritura progresiva, tipos seguros, hojas/partes y limpieza de temporales. |
| Infrastructure/Repositories/Docuarchi/ConsultaGabinete/GabineteQueryRepository.vb | nuevo | MySqlCommand con MySqlParameter tipado, conex. DA autorizada, timeout y lectura acotada. |
| webservice/WebServiceDocuarchi.asmx | existente | Mantener directiva de clase; no cambiar rutas antiguas. |
| webservice/WebServiceDocuarchi.asmx.vb | modificar | Metodos aditivos ServiceConsultaGabinetePaginada y ServiceAutoCompleteGabinetePaginado; validacion por gabinete para acciones afectadas. |
| webservice/GabineteQueryExport.ashx | nuevo | Directiva del handler de descarga autenticada separado del listado. |
| webservice/GabineteQueryExport.ashx.vb | nuevo | Adaptador HTTP de exportacion con autorizacion vigente, alcance, presupuesto y disposicion de recursos. |
| Docuarchi/ClassDaGabinete.vb | modificar | Adaptar recorridos de consulta de Gabinetes al SQL seguro sin variar DTO antiguo ni flujos ajenos. |
| Docuarchi/Class_DETALLE_GABIENETE.vb | inspeccionar | Metadatos confiables de columnas, tipos, formatos y campos de acciones. |
| Defaul/conect.vb | inspeccionar | Reutilizar apertura DA; no cambiar globalmente firmas, sesion o conexion de otros modulos. |
| Docuarchi/WebFormDaPrincipal.aspx | modificar | Modo de consulta, navegacion siguiente/anterior, alcance de exportacion, dependencias y versiones. |
| Defaul/WebFormInicioDocuarchiGestion.aspx | modificar | Versionar CSS/JS propios del control del menu lateral solicitado por el usuario en 16.46. |
| Styles/menu-vertical-responsivo.css | modificar | Contener la marca y hacer coincidir las superficies del control y enlace sin cambiar Scoop. |
| js/inicio/menu-vertical-responsivo.js | modificar | Activacion local por superficie completa y teclado, conservando estado y breakpoints. |
| Docuarchi/WebFormDaPrincipal.aspx.vb | inspeccionar | Arranque y registro de assets; cambiar solo si el wiring lo requiere. |
| Docuarchi/WebFormDaVisorVersionPublico.aspx | modificar | Referencia relativa al handler ImageDraw en la raiz de aplicacion; conservar visor y contexto existentes. |
| Docuarchi/WebFormDaVisorDocuarchi.aspx | modificar | Misma correccion localizada del generador para el visor original de Gabinetes. |
| Docuarchi/WebFormDaVisorVersion.aspx | modificar | Misma correccion de ruta del generador en versiones; no alterar sus reglas de seleccion. |
| js/Docuarchi/consulta-gabinete-state.js | nuevo | Generacion, contexto, seleccion, cancelacion y cursor/historial. |
| js/Docuarchi/consulta-gabinete-client.js | nuevo | Transporte ASMX local con contrato aditivo, timeout y correlacion. |
| js/Docuarchi/consulta-gabinete-table.js | nuevo | Adaptador de tabla, paginador y exportacion por instancia. |
| js/Docuarchi/consulta-gabinete-detail.js | nuevo | Detalle de fila con gabinete/ID explicitos. |
| js/Docuarchi/WebFormDaPrincipal.js | modificar | Conectar acciones con contexto vigente e inicializacion idempotente. |
| js/Docuarchi/JSOptionConsultaGabinete.js | modificar | Enviar criterios avanzados tipados al mismo estado de consulta. |
| js/Docuarchi/JSIndiceGabinete.js | modificar | Seleccion vigente y accion unica; conservar contratos de edicion. |
| js/versiondocumento/gestion_version_documento.js | modificar | Guarda de vigencia opcional por instancia para callbacks de versiones; predeterminado compatible para otros modulos. |
| Gestion_migracion/Web_form_gestion_migracion_documento.aspx | modificar | Solo version de cache del script de versiones compartido. |
| RadicadorSimplificado/Web_form_radicacion_simpilificada.aspx | modificar | Solo version de cache del script de versiones compartido. |
| radicador/WebFormConsultaRadicacion.aspx | modificar | Solo version de cache del script de versiones compartido. |
| radicador/WebFormRadicacionEntrante.aspx | modificar | Solo version de cache del script de versiones compartido. |
| radicador/WebFormRadicacionEntranteInterna.aspx | modificar | Solo version de cache del script de versiones compartido. |
| workflow/Webworkflow.aspx | modificar | Solo version de cache del script de versiones compartido. |
| js/java_general/ASMXClient.js | inspeccionar | Preferir adaptador local; si hay cambio compartido, opcion por instancia y pruebas de sus tres consumidores. |
| js/java_general/BootstrapTable.js | inspeccionar | Conservar helper publico y predeterminados; no activar modo servidor globalmente. |
| js/table_boo/table_boot_config.js | inspeccionar | Conservar exportador compartido y contrato de otros catorce consumidores. |
| GestionDocumental-Docuarchi.net.vbproj | modificar | Compile explicito una sola vez por cada .vb nuevo; Content por cada JS y handler nuevo; sin incluir evidencia privada. |
| tests/DocuarchiConsultaGabineteBehaviorTests.cs | nuevo | Ejecutor compilado de componentes VB productivos; no copia de logica. |
| tests/doc135-consulta-gabinete.behavior.test.cjs | nuevo | Lanzador de pruebas compiladas de consultas y contratos. |
| tests/doc135-consulta-gabinete-ui.test.cjs | nuevo | Concurrencia, ciclo de vida, seleccion y estados con JS productivo. |
| tools/e2e/scripts/package-doc135-consulta-gabinete.cjs | nuevo | Empaquetado local del ensamblado/dependencias y assets permitidos, ligado a evidencia compilada; verifica hashes e inventario sin HTTP, SQL, configuracion privada o instalacion. |
| tools/e2e/tests/doc135-consulta-gabinete.spec.cjs | nuevo | Recorridos Playwright por interfaz real y aserciones de red/datos. |
| tools/e2e/scripts/run-doc135-consulta-gabinete.cjs | nuevo | Preflight de ambiente autorizado, fixtures, candidato, evidencia y controles. |
| tools/e2e/scripts/run-doc135-consulta-gabinete-load.cjs | nuevo | Carga graduada con configuracion explicita y mediciones. |

Los scripts SQL solo se agregaran tras obtener planes y version del destino; inventariar sus nombres y rollback antes de incorporarlos. No se define DDL especulativo ni una tabla mercantil fija en codigo de producto. Si otra ruta resulta necesaria, actualizar este inventario antes de crearla y volver a revisar contratos.

## Decisions

### D-01: Contexto autorizado y origen de datos

Resolver identidad, permisos, gabinete, tabla y conexion en servidor por solicitud; listado y autocomplete comparten el origen DA autorizado. No confiar en nombres, DBMS ni permisos globales de otro gabinete.

### D-02: SQL parametrizado y DBT global

Construir consultas con parametros tipados, identificadores permitidos y DBT <= 1 AND (predicados); cubrir general, avanzada y sugerencias. Mantener permisos y proyeccion requerida; una comilla no cambia la estructura SQL.

### D-03: Semantica de busqueda explicita

Conservar Contiene como modo general disponible; por solicitud del usuario, Coincidencia inicia en Exacto (Es igual a). Exacto/Prefijo requieren un campo seleccionado y conservan criterios numericos/fechas tipados; validar vacios y extremos de rango. Cambiar manualmente el modo mantiene su valor durante la misma pagina; no se fuerza al reabrir el modal. La mejora no cambia subcadena a igualdad silenciosamente ni elimina campos consultables autorizados.

#### SQL-PREFIJO-32-01: contrato de optimizacion localizada (2026-12-18)

La medicion autorizada de Docker usa 7.100.000 filas sinteticas, MySQL 5.7.44/MyISAM y los once indices del DDL aportado. Este perfil permite comparar SQL del generador, no certificar produccion, ASMX ni esperas ASP.NET. El tiempo del cliente y la duracion reportada por MySQL se registran por separado; no se resta uno del otro para inventar espera de sesion. EXPLAIN son estimaciones, no filas efectivamente examinadas.

Dentro de D-02/D-03 se permite sustituir exclusivamente General/Prefijo sobre TINYINT/SMALLINT/MEDIUMINT/INT fisicos no ZEROFILL por intervalos decimales equivalentes, uno por longitud, con parametros Int64 y limites signed/unsigned reales. ReadPhysicalColumns incorpora COLUMN_TYPE de INFORMATION_SCHEMA y Resolve lo conserva en el contexto inmutable. El cliente no declara este metadato. El constructor anterior de ocho argumentos de GabineteQueryColumn se conserva; una sobrecarga aditiva recibe el tipo fisico. Metadato ausente/desconocido, ZEROFILL, BIGINT, BIT, tipos no enteros y terminos no ASCII siguen usando el LIKE previo con su escape literal. No se incorporan nuevos modos ni DTO/endpoint.

Para representacion decimal canonica se contemplan cero, negativos incluido el prefijo -, ceros iniciales, longitudes distintas y extremos/desbordamiento. Terminos ASCII imposibles producen un predicado falso, no una validacion nueva ni un filtro universal. DBT<=1 envuelve todas las ramas, con el mismo orden ID, proyeccion, N+1, cursores y permisos. La huella D-04 incluye PhysicalColumnType; los cursores de un corte anterior pueden requerir reiniciar con el error catalogado de recorrido vencido.

Contiene, Exacto, rangos avanzados, autocomplete, SQL de almacenamiento y conexiones activas conservan su comportamiento. Quitar CAST de sugerencias textuales es una alternativa medida, no un arreglo aceptado si aun excede el plazo. No forzar indices por nombre ni ejecutar DDL para incorporar esta optimizacion. Las alternativas para Contiene siguen en 8.4/16.3; cache, sesion y diagnostico del resto de 16.1 mantienen sus decisiones y evidencias pendientes.

### D-04: Paginacion de servidor por cursor

Endpoint aditivo con 50 filas por defecto, opciones 50/100, maximo 100, orden estable por campo permitido e ID; N+1 y cursores protegidos sin COUNT por pagina. El adaptador de Gabinetes usa siguiente/anterior; otros paginadores mantienen su contrato.

### D-05: Vigencia y ciclo de vida de interfaz

Estado unico para general/avanzada/paginacion y una generacion por consulta; autocomplete lleva secuencia independiente y contexto padre; descartar callbacks antiguos. Un finally antiguo tampoco altera spinner, error o acciones de una consulta nueva.

### D-06: Autocomplete idempotente y acotado

Una suscripcion activa por input, debounce de 300 ms, minimo 4 caracteres y maximo 15 sugerencias unicas; cancelar y descartar solicitudes reemplazadas. Opciones por instancia o componente local; consumidores actuales conservan valores por defecto.

### D-07: Seleccion y acciones seguras

Seleccion explicita de pagina actual; limpiar al paginar, ordenar, filtrar o cambiar gabinete; validar permiso y pertenencia de cada ID en servidor y prevenir doble envio. Mantener reglas de edicion/eliminacion y manejar fallo parcial sin repetir operaciones exitosas.

Implementacion local de D-07, sexta continuacion (2026-12-16):

La apertura individual y multiple de indices toma gabinete/ID de QueryState y rechaza seleccion retenida. ServiceCreaInterfazindiceGabinete valida un unico parametro y AuthorizeAction(Read) antes de leer valores. ServiceActualizaIndiceBatchGabinete conserva AuthorizeAction(Update), ValidateIndexFields y la lista de campos editables; normaliza nombre/tipo con GabineteQueryColumn.LegacyIndexType. ServiceEliminaDocumentoGabinete conserva AuthorizeAction(Delete) y MasterDelete del contexto servidor.

El endpoint de actualizacion pasa siempre el contexto a la sobrecarga Friend de nueve argumentos de ActualizaIndiceDocumentoGabinete: NombreModulo no permite elegir la ruta sin parametros. La firma publica de ocho argumentos sigue disponible; su rama DOCUARCHI resuelve contexto cuando falta. Las otras ramas legacy conservan sus permisos y comportamiento; no se afirma haber parametrizado todos los consumidores de todos los modulos. La sobrecarga interna verifica tabla/ID, prepara el UPDATE con campos editables y DBT<=1, y canoniza los tipos para las reglas legacy de fechas/cambios.

GabineteQuerySqlBuilder.BuildIndexUpdate, BuildIndexInventory y BuildIndexAudit construyen las tres sentencias con parametros; GabineteQueryRepository.BindCommand clona parametros y limpia los anteriores sin reemplazar conexion/transaccion. El flujo conserva lectura previa, calculo legacy del fulltext, actualizacion opcional de inventario, indice y auditoria, y commit existente. En la ruta autorizada, excepcion o cero filas provoca rollback y error publico; una excepcion al revertir no sustituye el fallo inicial. No se agrega reintento automatico. Se conservan NULL para valor vacio, fechas con ano primero y auditoria de quince columnas; los apostrofes no se eliminan en DOCUARCHI. Se valida longitud fisica y tipo servidor; el limite de filtros de 4096 no se aplica a texto de indices.

La revision no acredita transaccion MySQL real, triggers, collation, rutas/constraints de auditoria ni consumidores autenticados. Los textos devueltos como resultado por helpers legacy y el catalogo integral de errores siguen dentro de 3.4/7.2; no se declara saneamiento universal de todos los errores legacy. Las tres sentencias sin parametros se conservan solo para las otras ramas existentes, fuera de este endpoint protegido. ClassAlmacenamiento no se modifica.

### D-08: Visor, versiones y detalle con identidad estable

Conservar ID, DBT y ESTADO_FIRMA_DIGITAL; todas las acciones reciben gabinete e ID explicitos; implementar detalle aislado sin importar controladores completos de Migracion. La dependencia ausente se confirma en navegador y se corrige sin globals de otro modulo.

### D-09: Exportacion con alcance declarado

Ofrecer pagina actual y resultados filtrados; conservar XLSX y columnas permitidas; exportacion filtrada por servidor en bloques, con permisos y limites explicitos, separada del listado. No equiparar getData a todas las coincidencias ni agregar exportacion de seleccionados sin necesidad.

Implementacion local de D-09, septima continuacion (2026-12-16):

QueryTable.exportPage utiliza solo QueryState.rows de la pagina vigente y columnas con visible=true y viisble_sql=1; no consulta getData ni paginas anteriores. Rechaza fase distinta de ready, ausencia de filas y actionInFlight, incluso cuando se llama directamente al metodo. Si XLSX no esta disponible muestra el aviso de recarga; si no quedan columnas visibles autorizadas informa la causa sin generar un libro vacio. Los controles conservan el alcance Exportar pagina actual frente a resultados filtrados.

La conversion conserva valores de texto literalmente, incluidos cadenas que parecen formulas y codigos con ceros iniciales; numeros y booleanos retienen su tipo y las fechas recibidas como texto no se reinterpretan por heuristica. No se afirma haber validado la serializacion ASMX de DateTime ni la visualizacion de fechas de la aplicacion real. Los controles de permiso/serializacion/descarga autenticada siguen en E13 y 7.2/7.4. El cambio no afecta la exportacion filtrada de servidor ni la funcion de almacenamiento.

Implementacion local de D-09/D-11, octava continuacion (2026-12-16):

GabineteExportService conserva sus constructores publicos anteriores, incluido el de cuatro argumentos. La sobrecarga de seis acepta GabineteExportLimits inmutable y reloj monotono de servidor para ejercitar fronteras sin esperar 120 segundos ni escribir cientos de MiB. No recibe limites del request, no agrega configuracion ni permite superar los techos productivos. El constructor normal usa Stopwatch.GetTimestamp y mantiene 256 MiB/archivo, 512 MiB agregados, 120 s, bloques de 1000 y cuotas activas anteriores.

Generate comprueba cancelacion, plazo, registro activo y expiracion antes de crear el archivo, tras cada lectura, por fila, durante las escrituras y antes de publicar Ready. El timeout SQL se acota al presupuesto restante (maximo 10 s). El plazo es cooperativo: no aborta una lectura SQL o una operacion de disco que ya esta en curso; al regresar se rechaza la publicacion fuera de plazo. No se acredita duracion de pared, rendimiento ni memoria del servidor por usar un reloj de prueba.

BudgetStream es propio de la exportacion, sin seek, y delega al FileStream existente. Cada Write comprueba bytes proyectados de archivo y total bajo Gate antes de escribir; tambien se controla el cierre ZIP. TotalBytes suma trabajos registrados mas archivos doc135-{GUID N}.xlsx recientes que quedaron en el directorio sin trabajo registrado. RefreshUntrackedBytes los reconcilia antes de reservar capacidad. MarkFailed elimina solo el archivo propio y RefreshJobBytes conserva su reserva si aun existe o su tamano no puede leerse; los errores con bytes no se purgan como si estuvieran limpios. Cleanup reintenta esos borrados y elimina solo archivos propios vencidos. Un trabajador retirado/vencido no puede publicar su resultado.

Las cuotas/coordinacion de trabajos y el ledger de bytes son por AppDomain/proceso; el despliegue con varios procesos o nodos escribiendo el mismo directorio requiere coordinacion adicional y sigue dentro de B-03. No se acredita un limite global distribuido. Una generacion fallida conserva codigo/correlacion y no ofrece un XLSX parcial. No se agrega reintento automatico. ClassAlmacenamiento, sus firmas y comportamiento permanecen intactos.

### D-10: Compatibilidad HTML y bibliotecas

Adaptadores locales y opciones por instancia; preservar API ASMX antigua, helpers/globales y consumidores; retirar imports duplicados solo con prueba de dependencia y versionar assets afectados. Inventario comprobado de 3/13/14 consumidores explicitos; inspeccionar tambien cargas dinamicas.

Avance local de D-10, novena continuacion (2026-12-16):

WebFormDaPrincipal.aspx deja una sola referencia a general_code_java.js y conserva la biblioteca jQuery UI 1.12.1 que ya cargaba; retira las referencias a jquery-ui-1.8.22.custom.js y jquery.ui.core.js. No actualiza versiones de jQuery/jQuery UI ni modifica sus archivos o los helpers compartidos. La doble carga de UI envolvia cleanData dos veces y emitia dos eventos remove para un solo nodo; la doble carga del helper registraba dos listeners de documento. Los estilos existentes permanecen, sujetos a la QA visual pendiente.

ApplicationLoadHandler usa remove_endRequest(CheckStatus) antes de add_endRequest(CheckStatus). CheckStatus admite el elemento nulo de un postback programatico y elimina el elemento retenido en finally antes de ocultar progreso. Mantiene el resize general y la condicion anterior ButtonConsultar para el popup, sin reutilizar ese elemento en una finalizacion posterior. No modifica ScriptManager, UpdatePanel, servidor ni la API global.

QueryTable.render detecta bootstrapTable ausente antes de intentar renderizar y lanza un mensaje publico de recarga. El manejo existente de QueryState pasa a error, elimina filas, libera aria-busy y muestra el mensaje; no queda una pagina operable ni se publica un nombre de funcion interna. La prueba representa una dependencia no disponible, no una caida real de un CDN o del backend.

### D-11: Plazos, sesion, errores y observabilidad

Conservar autenticacion/sesion; comandos con timeout explicito y resultado publico catalogado; medir esperas, SQL, serializacion y render por separado sin datos sensibles. Cancelar fetch no acredita cancelar SQL ni resuelve la exclusion de sesion; no introducir Task.Run como sustituto.

### D-12: Optimizacion demostrada e indices reversibles

Medir planes reales y 4,5 millones de filas representativas antes de aceptar escala; proponer DDL por consulta/selectividad y version comprobadas, separado de producto y con reversa. MySQL local 5.1/InnoDB no acredita version de produccion; no recomendar FULLTEXT ni indices por conjetura.

### D-13: Regresion, integracion y E2E reales

Casos negativos con codigo productivo, ASMX/base de prueba reales y recorridos de navegador; fixtures aisladas, autorizacion por ambiente/cuenta y controles SELECT por intervalo. Las cuatro pruebas globales y reproducciones simuladas no acreditan aceptacion funcional ni rendimiento.

### D-14: Publicacion, reversion y cierre verificables

Registrar nuevos archivos en el vbproj, compilar/publicar aislado y versionar JS; documentar despliegue y retorno a version previa por capacidad; cerrar solo con evidencia de todos los niveles. Sin upgrade global, sin activar por listas de usuarios y sin cambios de otros tickets.

### Contrato aditivo de consulta — D-01, D-02, D-03, D-04, D-10

ServiceConsultaGabinetePaginada recibe un objeto request tipado: IdGabinete, TipoConsulta (General/Avanzada), Termino, ModoTexto (Contiene/Exacto/Prefijo), Filtros (Campo, Operador, Desde, Hasta), Orden (Campo, Direccion), TamanoPagina y Cursor opcional. El modo Exacto/Prefijo se aplica sobre un campo elegido autorizado; el modo Contiene mantiene las columnas consultables configuradas y no transforma silenciosamente numeros/fechas en igualdad. Campos y tipos efectivos vienen de metadatos del servidor, no del tipo declarado por el cliente. Rechazar duplicacion incompatible de filtros, operadores desconocidos y limites invertidos.

Respuesta dentro del envoltorio ASMX d: Estado (Ready/Empty/Error), Filas como array real, Columnas, TieneMas, CursorSiguiente, Correlacion y Error opcional (Codigo, MensajeVisible, EsReintentable). No serializar Filas como JSON dentro de una cadena ni reutilizar ASMXClient.call si presupone arrays antiguos. El cliente local interpreta exclusivamente el nuevo contrato. No exponer mensaje crudo SQL. El endpoint antiguo conserva Error_result=YES, sus listas y columnas; su adaptacion interna debe mantener resultados validos y corregir los defectos de seguridad caracterizados.

Termino general: trim, entre 1 y 256 caracteres; vacio rechazado en servidor, sin listado implicito. Autocomplete: entre 4 y 256. Literales % y _ se escapan como caracteres del termino en el modo Contiene/Prefijo; no ofrecer patron SQL libre. Se preserva la collation del campo para comparacion/orden; se prueban acentos y caja sin prometer insensibilidad que la base no proporciona. El cambio de los comodines implicitos queda visible y cubierto como correccion, no como accidente.

Criterios avanzados: igualdad tipada o rango inclusivo >= desde y/o <= hasta, con formatos de fecha inequívocos y normalizacion en servidor. Para DATE se preserva dia completo; para DATETIME se define limite por tipo sin cortar registros del ultimo dia. El extremo superior aislado, ignorado por el constructor actual, se convierte en un caso de correccion explicito. Identificadores con ceros a la izquierda conservan su tipo de metadatos; no parsear como numero todos los textos de aspecto numerico.

### Adaptacion del contrato legado — D-02, D-10

Las firmas publicas antiguas se conservan, pero sus endpoints ya no deben ejecutar SQL construido mediante interpolacion de valores. Adaptar ConsultaGabinete a criterios normalizados y al ejecutor parametrizado, mapeando el resultado al envoltorio legado. Su lote historico de hasta 5000 filas es una politica interna exclusiva de compatibilidad, con timeout y sin promocionarla como paginacion de escala; el endpoint paginado nuevo conserva maximo 100. No pasar 5000 al DTO publico nuevo ni simular un recorrido completo mediante miles de solicitudes encadenadas del cliente antiguo.

El constructor SolicitasqlConsultaGabinete devuelve solo una cadena y no transporta parametros. Por ello, sustituir su uso activo en estos endpoints por un plan que transporte texto y parametros juntos; no generar una cadena con valores escapados para aparentar parametrizacion. Inventariar llamadas antes de retirar o marcar obsoleto el constructor y conservar funciones ajenas que compartan la clase. El autocomplete antiguo mantiene su envoltorio y usa la misma resolucion autorizada y consulta segura; cualquier cambio del numero/semantica de sugerencias se caracteriza por consumidor. La seguridad no queda limitada al endpoint nuevo mientras el antiguo sigue accesible.

### Navegacion y cursor — D-04

Pagina inicial de 50, opciones 50/100 y rechazo de tamanos fuera del contrato; consultar N+1 para saber si hay siguiente. Orden inicial ID ASC; para otro campo permitido usar (campo, ID) con comparacion lexicografica, direccion coherente y tratamiento explicito de NULL. La comparacion del cursor debe coincidir con tipos/collation del ORDER BY. ID es estable dentro del gabinete. No usar OFFSET profundo ni COUNT exacto por interaccion.

Cursor opaco protegido con autenticidad y confidencialidad, preferentemente MachineKey.Protect disponible en el runtime objetivo, con proposito exclusivo de esta capacidad. Contiene version, gabinete, identidad autorizada, hash de filtros/orden/tamano/metadatos, ultimo valor tipado/ID y vencimiento de 15 minutos configurable. Validar longitud maxima de 8 KiB y estructura antes de usarlo; rechazar vencido o de otro contexto sin concatenar sus valores al SQL. No introducir secreto de desarrollo en repositorio. El cursor no sustituye reautorizar la solicitud. Si hay web farm, las claves deben ser compatibles entre nodos; el perfil se comprueba antes de desplegar.

Navegacion siguiente/anterior con historial de cursores por instancia, conservando solo tokens y metadatos acotados, sin cache ilimitada de filas. Filtros, orden, tamano o gabinete reinician historial y seleccion. No simular un total exacto ni mantener numeros de paginas que no se puedan respaldar. Para un conjunto estable se exige recorrido completo sin huecos/duplicados. Entre peticiones los datos son vivos: cambios concurrentes pueden mover filas; no prometer una fotografia transaccional ni mantener una transaccion abierta mientras el usuario navega. Informar actualizacion y permitir reiniciar ante cambios o cursores vencidos.

### Autorizacion y acceso a datos — D-01, D-02, D-07, D-11

Resolver ID_USUARIO_DOCUARCHI y DA_gruposusu desde la sesion autenticada. Conservar la precedencia de permisos de grupo/usuario que implementa SolicitaPermisosGeneralesGabinete, contrastada con SolicitaListaGabinetesPermitidos. Construir contexto inmutable por llamada y no depender exclusivamente de CONSULTA_IMAGEN/ELIMINAR_REGISTRO guardados por la ultima apertura de otro gabinete. Resolver la tabla real por ID, validar columnas contra estructura y comprobar pertenencia de cada documento al gabinete en las acciones afectadas. La UI no es una barrera de acceso.

El repositorio nuevo usa la conexion DA de modulo autorizada, con la apertura existente Dbase_Conction_Mysql_DA como frontera inicial; listado y sugerencias no eligen RA/WF por valores del cliente. Esta unificacion corrige la divergencia de codigo sin afirmar que los destinos actuales sean diferentes. MySqlCommand recibe MySqlParameter explicitos y tipos del esquema; Using dispone reader, command y connection. No se cambia la semantica general de las conexiones de otros modulos ni se registra su configuracion.

Consulta de listado materializa como maximo 101 filas antes de descartar el centinela. Las sugerencias son hasta 15 valores unicos ordenados y verdaderamente coincidentes, obtenidos con consultas parametrizadas por columnas permitidas y limites en SQL antes de materializar; no limitar arbitrariamente a 15 filas originales y perder sugerencias por deduplicacion posterior. Verificar el plan y coste acumulado de multiples campos; una alternativa UNION/UNION DISTINCT requiere la misma autorizacion, tipos y presupuesto global. No devolver todas las columnas de cientos de filas para filtrarlas en navegador.

### Estado, acciones y errores — D-05, D-06, D-07, D-08, D-11

Estados: idle/loading/ready/empty/error/closed, contexto inmutable y contador creciente de generacion. General, avanzada y cambio de pagina comparten propietario de la consulta activa; autocomplete usa su propia secuencia vinculada al padre. Aplicar resultado/error/finally solo si coinciden contexto, generacion e instancia abierta. Deshabilitar acciones y borrar seleccion al invalidar filas; no conservar handlers que capturen filas de generaciones previas. Enter debe efectuar una sola accion y no generar postback adicional.

Debounce 300 ms, minimo 4 y maximo 15 por instancia de autocomplete. Cleanup de listeners, timers y AbortController al reemplazar o cerrar; una respuesta antigua no puede pintar sugerencias ni disparar busqueda. Mantener las APIs compartidas o usar implementacion local. Las acciones capturan gabinete e IDs en el momento de confirmar, vuelven a comprobar contexto y bloquean doble clic. Cancelar causa cero llamadas mutantes; fallos parciales identifican exitos/fallos sin repetir exitos. No se redisenan transacciones ni almacenamiento.

Detalle se implementa como componente propio con gabinete/ID y autorizacion de lectura. Confirmar el ReferenceError en HTML renderizado y no incorporar un controlador de Migracion entero. Visor y versiones mantienen URLs/parametros y reglas de seguridad. Campos internos ID, DBT y ESTADO_FIRMA_DIGITAL permanecen en filas/metadatos aunque no se muestren.

Errores publicos catalogados: GAB_QUERY_INVALID, GAB_QUERY_FORBIDDEN, GAB_QUERY_SESSION_EXPIRED, GAB_QUERY_CURSOR_EXPIRED, GAB_QUERY_TIMEOUT, GAB_QUERY_UNAVAILABLE y GAB_QUERY_INVALID_RESPONSE. Vacios validos son Empty sin error; cancelacion local no muestra fallo. El servidor asigna correlacion y no devuelve ex.Message ni SQL. Propuesta inicial de plazo interactivo: SQL 10 s y cliente 15 s con presupuesto global documentado; apertura de conexion y esperas de sesion se miden aparte. No renovar ni repetir mutaciones automaticamente. Estos limites de abandono no son objetivos de rendimiento. La semantica real de cancelacion del driver debe probarse; abortar navegador no se contabiliza como SQL cancelado.

Conservar EnableSession mientras se depende de identidad y conexion de sesion. No cambiarlo globalmente, no usar Task.Run y no compartir MySqlConnection mutable. La prueba de solicitudes simultaneas con la misma sesion debe separar espera ASP.NET de tiempo SQL; si el presupuesto no se cumple, no declarar solucionada esa contention. Una futura extraccion de contexto para lectura sin bloqueo requiere demostrar identidad/permisos y se revisa antes de ampliar rutas o cambiar hosting.

### Exportacion — D-09, D-11

Decision de implementacion: generar el XLSX completo en una tarea de lectura acotada mediante HostingEnvironment.QueueBackgroundWorkItem y descargarlo solo cuando este completo. La preparacion autentica/autoriza y captura una fabrica privada de conexion exclusivamente en memoria; el trabajo no depende de HttpContext ni de mantener el bloqueo de sesion. La descarga revalida identidad, gabinete y permiso antes de transmitir el archivo. Los trabajos son efimeros: si IIS reinicia, se informa que debe reiniciarse la exportacion, sin simular durabilidad ni alterar datos de negocio. No usar Task.Run para consultas interactivas ni escribir credenciales en el perfil/archivo.

Limites iniciales de contencion: un trabajo activo por usuario y dos globales, bloques de 1000, 120 s de generacion, 256 MiB por archivo, 512 MiB agregados y disponibilidad de 15 minutos. Los limites son de seguridad de recursos, no aceptacion de rendimiento; B-02 exige ratificarlos/medirlos. La cola debe rechazar explicitamente exceso de capacidad y limpiar archivos fallidos/vencidos propios. El handler solo descarga un trabajo completo y reautorizado, nunca bytes parciales de un XLSX fallido. El cliente consulta estado sin almacenar el archivo completo como Blob.

Dos alcances visibles: pagina actual y resultados filtrados; no agregar seleccionados. Pagina usa las filas vigentes y conserva el formato XLSX y encabezados utiles. Filtrados usa handler separado y el mismo criterio normalizado, orden, gabinete y permiso EXPORTAR_LISTA_REGISTRO; no acepta tabla/SQL arbitrarios y nunca llama al endpoint de listado elevando su limite. Inicialmente conserva sesion autenticada conforme a los handlers existentes; esa decision exige medir su espera y prohibe declarar aceptada una descarga que bloquee otras consultas fuera de presupuesto.

Lectura por bloques de hasta 1000 filas y escritura progresiva XLSX con recursos limitados. Verificar FastExcel ya referenciado antes de reutilizarlo: si exige materializar todas las filas, usar partes Open XML con XmlWriter/ZipArchive y probar formato; no instalar una biblioteca nueva por conveniencia. Escapar valores y escribir texto como texto para evitar formulas accidentales. Conservar fechas, numeros, ceros iniciales y columnas autorizadas, excluyendo acciones y seleccion.

Una hoja XLSX no puede exceder su limite de filas, contando encabezados; dividir hojas o archivos y presentar conteos/alcance. Definir cuota, presupuesto de ejecucion y limpieza en el perfil de prueba; si se exceden, devolver error explicito o ruta de exportacion por partes antes de iniciar una descarga invalida. No etiquetar como completo un archivo parcial ni habilitar exportacion masiva hasta demostrar memoria, tiempo y convivencia con sesion. La base viva no garantiza una fotografia consistente entre bloques; documentar el momento/criterio y no sostener transacciones largas sobre la interaccion del usuario.

## Risks / Trade-offs

La implementacion confirma que versiones usa callbacks compartidos que modifican DOM y estado global antes de regresar a Gabinetes. Se agrega un predicado opcional de vigencia a ese componente y a sus dos lecturas HTTP, comprobado antes de publicar resultados; el valor por defecto conserva los siete consumidores. El inventario incluye sus seis paginas adicionales para invalidar cache sin modificar sus flujos. El extremo superior aislado y el arrastre entre controles avanzados se cubren con el colector JavaScript productivo.

- Subcadena inicial en multiples campos puede seguir examinando muchas filas aunque se pagine. Se conserva por compatibilidad, con plazo y mensaje; su rendimiento debe medirse por separado de igualdad/prefijo/rangos. Si no cumple, la aceptacion queda bloqueada y se propone el indice de busqueda compatible o evolucion de infraestructura como decision explicita, sin cambiar silenciosamente la semantica.
- Cursor ofrece coste acotable y orden estable, pero cambia el paginador visual a siguiente/anterior; no proporciona salto aleatorio o total exacto gratuitos. La interfaz comunica su alcance.
- Permisos de sesion por gabinete y conexiones DA/RA pueden ocultar divergencias; pruebas negativas y dos gabinetes/sesiones son obligatorias.
- Dependencias HTML antiguas y helpers compartidos tienen consumidores fuera de Gabinetes. Limitar la superficie de cambio y probar el inventario; no limpiar versiones como tarea cosmetica sin caracterizacion.
- La maquina local puede no representar MySQL, indices, collation, IIS y capacidad de destino. Bloqueos B-01..B-03 distinguen codigo implementable de aceptacion real.

## Migration Plan

Primero caracterizar contratos y seguridad; despues componentes tipados/backend seguro; luego estado/listado y acciones; finalmente exportacion y mediciones. Preparar paquete aislado con vbproj y versiones coherentes, sin secretos ni pruebas. Verificar DLL/assets desplegados contra el SHA del candidato. DDL requiere plan aprobado para el destino y reversa separada.

La reversion usa el paquete anterior por capacidad o una configuracion unica de despliegue validada en servidor, sin listas de usuarios ni cambios de permisos. No reabrir SQL vulnerable como fallback automatico ante errores del endpoint nuevo. Si el paquete anterior conserva una vulnerabilidad, retirar temporalmente el recorrido afectado o aplicar el parche seguro antes de usarlo como rollback. Nunca deshacer datos/documentos de negocio para revertir esta consulta.

## Puertas operativas

### Corte local de implementacion — 2026-12-15

Existe implementacion de las rutas inventariadas de backend, cliente y exportacion; faltan los recorridos DOC-135 de tools/e2e y la aceptacion integral. La suite local compila componentes VB y ejerce el JS productivo con dobles de frontera; no equivale a ASMX/MySQL o navegador reales. La evidencia y la lista exacta de tareas acreditadas estan en Doc/Tecnica/Opsxj/doc-135-docuarchi-actualizacion-consulta/05-PruebasEvidencia.md.

El criterio de exportacion incorpora explicitamente IdGabinete del contexto capturado y elimina Cursor. Los rangos DATETIME/TIMESTAMP validan Hasta de solo fecha contra el dia siguiente exclusivo, consistente con su predicado SQL. Las sugerencias comparan el mismo texto que devuelven, incluida la fecha formateada. El constructor SQL obsoleto mantiene su firma Integer y falla cerrado. Estas precisiones implementan D-02/D-03/D-06/D-09/D-10; no cambian los criterios de cierre ni levantan B-01..B-03.

La continuacion de D-07 captura IDs inmutables antes de confirmar indexacion, vincula la autorizacion de la accion a su lease activa y descarta escrituras de UI tras invalidar el contexto. El indice de una seleccion unica se obtiene del ID capturado, no del primer documento usado al abrir el formulario. Un exito sincroniza Bootstrap y el estado consultado por detalle/exportacion; los errores de lote identifican el documento y los exitos se desmarcan. El onSort de una tabla destruida no puede iniciar otra consulta. El componente conserva su comportamiento previo cuando NameModulo no es DOCUARCHI.

El empaquetado de D-14 usa un directorio unico .tmp/doc135-candidate-* y lista permitida de paginas/JS/ASMX/ASHX mas DLL verificadas de la compilacion aislada. Incluye manifiesto con SHA base, huella de entradas y hashes del contenido; la evidencia privada queda fuera del payload. Es un paquete local de actualizacion para una instalacion compatible, no un sitio completo ni una orden de desplegar. La tarea 9.2 sigue exigiendo SHA final, piloto y retorno autorizados.

No hay decisiones funcionales delegadas a supuestos ocultos. B-01 requiere ambiente/cuentas/fixtures para ejecutar E2E reales; B-02 requiere destino, datos representativos y presupuestos de carga acordados antes de medir; B-03 requiere alcance para despliegue/DDL. El refinamiento puede aprobarse sin ejecutar esas operaciones, pero el cierre funcional no. Matriz detallada y propuesta de presupuestos en 06-MatrizValidacion.md.

Reutilizar exclusivamente el arnes existente de tools/e2e: autenticacion, Playwright, configuracion, preflights, controles y evidencia. Los archivos DOC-135 del inventario son extensiones de capacidad, sin login, proyecto, .env ni arnes paralelos. Leer AGENTS.md y tools/e2e/AGENT-RUNBOOK.md antes de autenticar. La evidencia real y autorizada forma parte del mismo cambio.

OPSXJ admite los tipos de evidencia unit/build/e2e/manual_qa/documentation. Se conservan esos cinco tipos soportados: unit referencia tambien los resultados de integracion y regresion; e2e contiene E01..E16; manual_qa incluye QA y carga/rendimiento de la matriz, con enlaces y presupuesto aprobado. No registrar los tipos no soportados integration/regression/performance ni ampliar tooling para aparentar su validacion. La aprobacion de una categoria requiere acreditar todos sus niveles exigidos; el manifiesto y los documentos no convierten un resultado parcial en aceptacion completa.


## Ampliacion SII solicitada el 2026-12-16

La seccion 10 de tasks.md agrega, por instruccion del usuario, los criterios configurables de relacion de expediente y los errores visibles de importacion SII. Se conserva el alcance y el trabajo previo de Gabinetes; esta ampliacion no declara aceptados los requisitos anteriores ni autoriza desplegar silenciosamente todos sus cambios pendientes.

### D-15: Criterios genericos configurados del expediente

La autoridad funcional es cada fila de ra_auto_campo_unico_expediente del autorregistro resuelto por el tramite en servidor. Cargar todos sus campos y ambos indicadores; el subconjunto estado_unico=1 define una identidad compuesta por conjuncion, no una restriccion SQL UNIQUE individual por columna. El gabinete autorizado delimita siempre la consulta. No imponer una precondicion fija de NIT, identificacion o razon social por encima de estos indicadores. Las claves necesarias para consultar el proveedor SII conservan su contrato tecnico.

| estado_unico | estado_obligatorio | Conducta |
| --- | --- | --- |
| 0 | 0 | Admitir ausencia; no participa en localizacion ni comparacion de identidad. |
| 0 | 1 | Exigir valor antes de escribir o vincular; no participa en los predicados de identidad. |
| 1 | 0 | Si tiene valor, participa en el criterio; si esta vacio, se omite de la identidad efectiva. |
| 1 | 1 | Exigir valor y usarlo en la identidad efectiva. |

Sin campos unicos configurados, sin ningun criterio efectivo, con indicadores invalidos o con campos duplicados/inseguros, rechazar antes de consultar una identidad sin filtro o crear un expediente. Dos coincidencias son conflicto, no autorizacion para elegir la primera. La ausencia opcional no se sustituye por identificadores ficticios como 0. La lectura del expediente debe verificar las columnas configuradas, no limitarse a un DTO historico con nombres fijos.

Usar una copia de configuracion/valores por inscripcion para impedir que el ultimo sujeto sobrescriba los criterios de otra inscripcion. Buscar, verificar cache, crear y comprobar el resultado usan el mismo criterio efectivo. El bloqueo de creacion se acota a base/gabinete para cubrir solicitudes con conjuntos parciales distintos y equivalencias de collation sin permitir creaciones duplicadas; las consultas normales no adquieren ese bloqueo. Los valores opcionales no borran datos ya existentes. La huella del preflight incluye nombres, unicidad y obligatoriedad de todos los campos y el autorregistro/gabinete, de manera que un cambio de criterios invalide una preparacion anterior.

La proyeccion de datos SII y gestion conserva las correspondencias existentes de campos. Esto no habilita nombres arbitrarios del cliente, nuevas fuentes de datos ni cambios globales en funciones legacy compartidas. Un campo obligatorio que no pueda materializarse produce un error funcional que identifica su nombre, sin inventar un valor.

### D-16: Error publico completo, significado y contexto

Conservar el Codigo de error, el MensajeVisible publico completo, EsReintentable y ReferenciaTrazabilidad. Agregar Significado como cadena opcional y aditiva en ErrorImportacionServicioDto; los consumidores anteriores pueden ignorarla. Conservar IntentId, VersionToken, OperationId y CorrelationId cuando ya se conocen, incluso si la ejecucion falla antes de la primera transicion. La ausencia de una intencion todavia inexistente no se suple con un ID inventado.

Los mensajes se construyen a partir de codigos y metadatos de configuracion confiables: explicar que criterio falla y que puede revisar el usuario. No devolver excepciones crudas, SQL, stack traces, credenciales, tokens ni cuerpos completos del proveedor. El error de datos obligatorios no es reintentable automaticamente. Un error desconocido mantiene un mensaje publico seguro y una referencia.

El modal muestra codigo, mensaje completo, significado y referencia, como texto seguro y sin exigir F12. La transformacion ASMX/cliente/progreso conserva estos datos; no los reemplaza por el codigo solamente ni por el mensaje generico de fallo. Mantener compatibilidad con servidores anteriores que aun no entregan Significado, accesibilidad del aviso e invalidacion por contexto/generacion. Mostrar un error no ejecuta reintentos ni elimina antecedentes.

## Ajuste autorizado de avanzada/autocomplete — 2026-12-16

Origen D-02/D-03/D-05/D-06/D-10/D-13, RQ-02/RQ-03/RQ-05/RQ-06/RQ-10/RQ-13; grabacion 17:35:46 y autorizacion de continuar. La generacion de sugerencias se captura despues del evento delegado que invalida el borrador, conservando gabinete/secuencia y descarte de respuestas anteriores. Avanzada usa un combobox local accesible con teclado/raton y estados de espera/vacio/error, conservando debounce 300 ms, minimo 4 y maximo 15. General mantiene su datalist y contratos por defecto. Numeros/identificadores se editan como texto con inputmode numerico, sin convertir ni perder ceros en el navegador; el servidor conserva su tipado real.

Los filtros modernos ofrecen Igual para todos los tipos, Rango solo para numeros/fechas, y Contiene solo para texto. Rango muestra Desde/Hasta y admite extremos aislados; cambiar a igualdad/texto elimina el extremo oculto. Contiene es una ampliacion aditiva del valor Operador del DTO existente: valida columna textual autorizada y usa LIKE parametrizado con comodines literales; no crea endpoint, tabla, campos DTO ni cambia permisos/DBT/cursor. Los campos textuales conservan Igual como predeterminado para no cambiar la semantica anterior silenciosamente.

La presentacion usa tarjetas en dos columnas, una en pantalla estrecha, etiquetas legibles derivadas de alias, operador por campo, mensajes locales y pie Buscar/Limpiar filtros/Cerrar. La clase legacy conserva su rama sin DocuArchiGabineteApp. Estilos y cache se limitan a Gabinetes; ningun helper compartido, almacenamiento, Web.config ni migracion se modifica. Los casos de browser usan la invalidacion delegada real, seleccion de sugerencias, restauracion y payload de cada operador. La ampliacion requiere publicar el ensamblado para habilitar Contiene en IIS; una prueba con transporte controlado no se presenta como SQL/IIS actualizado.


## SII-DIAG-01: diagnostico privado permanente — D-11/RQ-11 y D-16/RQ-16

Contrato autorizado para 15.1..15.12. ExecuteImportIntent y GetImportIntent conservan su envoltura ASMX, permisos, autenticacion, efectos y estados. Un scope local a cada solicitud identifica CONTEXT, COMPOSE, EXECUTE, SNAPSHOT o PROJECT_RESULT; el repositorio agrega WORKFLOW_SNAPSHOT, DOCUARCHI_RELATION, DOCUARCHI_DOCUMENT, DOCUARCHI_NAME y RELATED_EFFECTS, y la proyeccion PROJECT_ITEMS/PROJECT_EFFECTS. La pila de metodos permite distinguir Dispose/RELEASE_LOCK sin alterar su semantica. El diagnostico no reejecuta operaciones ni transforma una intencion Completada en fallida o recuperable.

Evento JSONL privado: version 1, fecha UTC, operacion permitida, referencia publica segura, IntentId de formato valido si existe, TaskId positivo, etapa y duracion monotona; cadena de hasta 8 excepciones con tipo, HResult, codigo MySQL si existe, mensaje tecnico de lista permitida y hasta 8 frames de metodos por excepcion. No serializar ex.ToString, SQL, parametros, contenido/documentos, mensajes arbitrarios, rutas de codigo fuente, conexion, cookies o secretos. Mensajes desconocidos se sustituyen por DETAIL_REDACTED conservando tipos, codigos y metodos; mensajes de codigos internos exactos y categorias SQL numericas siguen siendo utiles. Limite UTF-8 de 16 KiB por evento, reduciendo frames/internas con indicador Truncated; nunca truncar o reescribir el mensaje funcional publico por esta politica privada.

Destino fijo derivado de la raiz de aplicacion: App_Data/SiiImportDiagnostics, sin ruta del request ni endpoint de descarga. Solo nombres sii-errors-YYYYMMDD-pPID-GUID.jsonl. Rechazar UNC y reparse points del recorrido App_Data/directorio/archivo. Limites: 1 MiB por segmento, 16 MiB y 32 segmentos propios por directorio, retencion 14 dias UTC. Rotacion por fecha/tamano; purga solo archivos propios, sin seguir enlaces ni tocar documentos/historial. Mutex por ruta canonica en la sesion Windows, compartido por workers del mismo pool/servidor, espera maxima 50 ms; presupuesto cooperativo 100 ms comprobado entre operaciones de archivo, sin prometer abortar una llamada de disco ya iniciada. Sin cola ilimitada. Nodos o sesiones Windows diferentes requieren directorios separados; no se certifica coordinacion distribuida. Lectores ignoran una ultima linea incompleta por fallo de disco; antes de anexar el escritor comprueba el LF final y abre otro segmento si falta, sin mezclar el siguiente evento con la linea incompleta. Cualquier fallo del sink/rotacion/limpieza retorna sin sustituir el resultado o la excepcion original; ausencia de log no prueba ausencia de error.

WORKFLOW_RECONCILIATION_UNAVAILABLE y DOCUARCHI_RECONCILIATION_UNAVAILABLE permanecen como codigos publicos exactos con significado y referencia; se conserva IMPORT_UNAVAILABLE para el resto. No se publica el evento, sus internas, ubicacion o pila, ni se cambia EsReintentable por haber escrito el log. La referencia del fallo y del evento es la misma, incluso si la correlacion entrante es invalida y debe generarse un GUID seguro.

Pruebas: componentes VB compilados con sink inyectable y archivos privados temporales; fallos controlados en delegados de frontera y repositorios/lease de prueba, sin hooks en ClassAlmacenamiento ni flags de request para forzar excepciones. Verificar escritura concurrente/rotacion/purga, secretos centinela, fallo del sink, proyeccion y Dispose despues de Completada. Para IIS exigir host/fixture aislados autorizados y la misma referencia en respuesta/evento; si no se dispone de ellos 15.10 permanece pendiente, sin convertir pruebas compiladas o la E2E positiva previa en ese caso. Preparar candidato aislado y reversa sin instalarlo en produccion ni sobrescribir DLL/Web.config locales. Soporte da Modify solo al pool sobre esta carpeta privada; el componente no cambia ACL. El log no sustituye el historial funcional de 11.3/11.7/12.19.


### SQL-CONTAINS-COVER-01: lecturas sobre indices completos (2026-12-18)

El seguimiento solicitado autoriza medir y mejorar Contiene y autocomplete del laboratorio, preservando subcadena literal, DBT, permisos y orden. No se cambia el modo a Prefijo ni se exige DDL. ReadPhysicalColumns agrega metadatos confiables de BTREE completo en primera posicion (sin SUB_PART) y coincidencia entre collation del texto y la conexion. El modelo conserva constructores anteriores y agrega una sobrecarga con dos flags; Resolve los propaga. No son campos del request. Son condiciones conservadoras para elegir planes, no permisos nuevos ni una garantia de rendimiento en produccion.

Contiene se adapta solo para General/Contiene y para Avanzada con un unico Contiene textual, orden ID ASC, ID entero fisico hasta 32 bits con indice completo y entre uno y ocho campos consultados aptos: enteros hasta 32 bits sin ZEROFILL o CHAR/VARCHAR de hasta 256 caracteres con indice completo. Primero se ejecuta el plan original restringido a ID <= MIN(ID restante)+8191; si contiene N+1 filas ya son las primeras validas y se devuelve. Si no, se descarta esa pagina parcial y se ejecuta una consulta completa: valores candidatos DISTINCT desde el indice (+0 entero o CONCAT(texto,''), que evita busquedas aleatorias de loose GROUP BY), STRAIGHT_JOIN a las filas por su valor, DBT/LIKE revalidados, cada rama limitada a N+1 IDs en orden ascendente, UNION de IDs cuando hay varios campos, proyeccion y orden originales. El top N+1 global esta contenido en la union de los top N+1 de cada rama. STRAIGHT_JOIN fija el orden de uniones, no un indice por nombre. Cada fallback completo es una sentencia; no usa una lista de valores extraida en otra consulta que pudiera omitir inserciones concurrentes. Para otros ordenes/tipos/indices/metadatos se conserva el plan anterior; exportacion/compatibilidad legacy siguen su camino anterior.

Autocomplete conserva Contiene, 4 caracteres/300 ms/15 sugerencias. Enteros aptos: candidatos DISTINCT valor+0 desde el indice, comprobacion EXISTS con DBT y CAST/orden originales. Texto apto con collation igual a la conexion: candidatos internos de 32 valores en orden nativo, GROUP BY/HAVING COUNT(*)>0 para un recorrido ajustado del indice; comprobar DBT y LIKE mediante IN parametrizado, continuar por valor mientras falten 15 y exista otra pagina, y revalidar juntos los 15 finales antes de devolver. Valores candidatos nunca se exponen directamente. Se conserva la semantica DISTINCT de la collation; la grafia representante de valores equivalentes no era determinista en el SQL anterior. Datos vivos entre consultas no prometen una fotografia; la verificacion final protege la elegibilidad de lo devuelto en ese momento. No retornar un primer lote incompleto como total si todavia existen candidatos. Mezclar campos se hace en MySQL con CAST/DISTINCT/ORDER y hasta 30 valores por paso, no ordenando ordinalmente en JavaScript. El recorrido solo se optimiza si todos los campos del alcance son aptos y su collation es compatible: cualquier campo no apto conserva el plan global anterior, evitando alterar la collation del UNION o ampliar paquetes con textos mayores de 256.

Los recorridos optimizados comparten un presupuesto cooperativo de 10 s desde el comienzo del caso de uso, incluyendo metadatos. Antes de cada lectura se ajusta CommandTimeout a los segundos restantes redondeados (1..10); despues se verifica el plazo y se descartan resultados parciales en favor de GAB_QUERY_TIMEOUT. Abrir conexion o una lectura sincronica ya iniciada no se abortan por este reloj: no se promete un limite exacto de pared. No se reintenta una lectura fallida ni se repite una mutacion. No hay cache persistente ni cambio de Session, framework o almacenamiento.

El binding general de autocomplete transmite CampoTexto del selector vigente; cambiar campo/modo invalida y cancela sugerencias anteriores y limpia listeners al cerrar. Todos conserva alcance multi-campo cuando el selector esta vacio. El transporte/DTO y el autocomplete avanzado estatico mantienen sus firmas. Pruebas deben cubrir inactivos en el primer lote, vacios verdaderos, agotamiento del presupuesto, cursor de documentos, collation no apta, literales/Unicode, limites, campos ocultos y comparacion SQL real; medir comunes/raros/sin coincidencias sin afirmar SLA productivo o esperas ASP.NET a partir de Docker.

El catalogo reconoce TimeoutException en hasta ocho niveles de InnerException y MySqlException 3024/-2 como GAB_QUERY_TIMEOUT, sin inspeccionar mensajes privados. Codigo MySQL 0 sin causa tipada no basta: permanece GAB_QUERY_UNAVAILABLE. Cierre localizado y limites de escala en 13-MedicionContainsYAutocomplete.md y 14-FlujoContainsYAutocomplete.txt.

## SQL-SESSION-DIAG-01: seguimiento medido (2026-12-18)

Se mantiene el alcance de SQL-CONTAINS-COVER-01 y la semantica de Todos. El hint existente de consulta recomienda elegir campo y explica el alcance amplio; se enlaza al selector mediante aria-describedby, sin cambiar valor por defecto, controles, modos, peticiones ni CSS/framework. D-05/RQ-05 y D-10/RQ-10.

D-11/RQ-11 y D-12/RQ-12 autorizan el diagnostico en el Docker sintetico: monitor por IDs de conexion propios, etiquetas fijas en lugar de texto SQL, EXPLAIN y deltas globales Key_reads/Key_read_requests/temporales. No permite KILL, credenciales en salida o asumir que CommandTimeout cancela SQL inmediatamente. Una muestra por polling no demuestra ausencia de consultas mas cortas que su intervalo. Pooling se compara solo en el arnes; no cambia la cadena de conexion del producto.

D-01/RQ-01, D-10/RQ-10 y D-13/RQ-13: fixture IIS Express propia, loopback, configuracion/bin privados y sesiones sinteticas, sin login real. EnableSession=True en ambos metodos. Se comparan misma/distinta sesion con SELECT SLEEP(0.8) y Service compilado; intervalos de servidor/tiempo cliente no se confunden con permisos reales ni con E2E autenticada. Detener solo el proceso creado y conservar el sitio principal/configuracion activa. Esta evidencia alimenta 6.3/16.7 sin cerrar su alcance productivo.

El experimento condicional de key_buffer_size se limita al contenedor etiquetado doc135, valor inicial 256 MiB, candidato temporal 768 MiB y restauracion en finally. No se propone esa cifra para produccion sin capacidad/version/distribucion/carga homologadas; no cambia compose ni tablas. Ninguna de estas pruebas crea un indice de subcadenas, modifica almacenamiento o implementa un endpoint de sesion nuevo. Resultado y limites en informe 15; 16.7/8.4 siguen abiertos.

## SQL-READONLY-01: ruta localizada de lectura (2026-12-18)

D-01/RQ-01, D-10/RQ-10 y D-11/RQ-11. GabineteQueryRead.ashx usa GabineteQueryReadHandler (IHttpHandler, IReadOnlySessionState, IsReusable=False). Solo POST JSON, query operation=query o suggestions, cuerpo {request:GabineteQueryRequestDto}. No operaciones de mutacion/exportacion, SQL/tabla del cliente o nuevo permiso. Reutiliza sin overrides el GabineteQueryService y Resolve; identidad/grupo vigentes, gabinetes y permisos de grupo con fallback a usuario se consultan en cada request. DBT y columnas siguen el mismo builder. La sesion se solicita ReadOnly al proveedor; no se deshabilita ni se clona/reemplaza. Un escritor exclusivo de la misma sesion todavia puede hacer esperar a estas lecturas. No se cambia Session global, ASMX existente ni Web.config.

Inventario real de Resolve/OpenDAConnection: ReadIdentity lee ID_USUARIO_DOCUARCHI y DA_gruposusu; ClassDaGabinete.SolicitaListaGabinetesPermitidos usa Class_permisos_grupos_gabinetes.SolicitaGabinetesPermitidosGrupo y Class_permisos_usuarios_gabinetes.SolicitagabinetesPermitidosUsuario; Class_system1.SolicitaNombreGabinetePorId y SolicitaPermisosGeneralesGabinete/los helpers de grupo/usuario consultan DA. ReadMetadata usa Class_DETALLE_GABIENETE.SolicitaEstructuraCamposGabinetePorId sobre RA y SolicitaEstructuraCamposConsultaGabineteBootStra en memoria. Defaul/conect.vb Returna_Conexion_Mysql y sus SELECT usan valores RA_/DA_ de sesion (TYPE_DBMS_MODULO, DB_NAME_MODULO, IP_SERVER_MODULO, USER_DBMS_MODULO, PASW_DBMS_MODULO, ACTIVA_POOL_DBMS, NUMERO_DBMS_CONEX); crean conexiones/comandos/datasets por instancia. En estos caminos no hay escrituras a Session: no hace falta el adaptador de escrituras condicional de 16.7 y no se modifica el helper. No extrapolar ese hallazgo a otros metodos de esas clases o de la aplicacion.

Contrato HTTP/JSON: conservan envoltura d, DTO, correlacion, errores funcionales HTTP200 como ASMX y fechas Microsoft de JavaScriptSerializer con limites de serializacion de la configuracion existente. Solo errores de protocolo usan 405 (Allow POST) o 415; JSON/envelope/operacion no admitidos producen GAB_QUERY_INVALID. Cuerpo limitado a 1 MiB para lectura acotada; servicio mantiene sus 64 filtros/256 caracteres/50-100 filas. No exponer excepciones/SQL, no-store y supresion de redirect de Forms Auth. No se cambian los errores HTTP externos de IIS ni se promete cancelar SQL al abortar fetch.

QueryClient conserva constructor de dos argumentos y base ASMX para consumidores existentes y exportaciones. Agrega readBaseUrl opcional; solo WebFormDaPrincipal lo pasa explicitamente. query/suggestions van al nuevo handler, prepareExport/exportStatus siguen ASMX. No fallback/reintento automatico al ASMX ante fallo. Versionar unicamente ambos assets locales del formulario. Verificar transporte/cancelacion/errores y comparar respuestas con fechas/cursor del ASMX.

Prueba integrada en IIS propio/Docker: sesiones sinteticas y tablas de autorizacion/configuracion de fixture, utilizando Resolve y helpers reales, dos gabinetes, grupo con precedencia y fallback usuario, sesion ausente, permiso revocado y lectura de conexion DA/RA. Sin overrides de autorizacion para esos casos, sin tablas/usuarios de negocio o login real. Probar Session.IsReadOnly y que las claves no cambian; lecturas simultaneas y espera por escritor se distinguen. Esta evidencia no certifica SSO, topologia/session provider o SLA de produccion. Conservar 8.4 abierta, almacenamiento/DLL activa/helpers/configuracion intactos.

Entrega SQL-READONLY-01: el empaquetador DOC-135 debe incluir GabineteQueryRead.ashx, su entrada Compile y las versiones nuevas de ambos assets. Publicar DLL, handler, pagina y scripts como un mismo conjunto compatible; editar fuentes no instala la DLL en el sitio. Un frontend nuevo con una DLL anterior no constituye una instalacion compatible. No hay fallback automatico por error. El paquete es local/revisable y su evidencia queda ligada al SHA; despliegue y configuracion productiva conservan sus gates previos.

## UI-QUERY-ERRORS-01: proyeccion publica completa (2026-12-18)

Implementacion localizada de 16.11 / D-05, D-06, D-11 y RQ-05, RQ-06, RQ-11. No amplia DTO ni endpoints: listado proyecta Error.Codigo, Error.MensajeVisible y Correlacion; sugerencias usa el mismo contrato y transporte existente. El texto se inserta con textContent. Un envelope/estado invalido recibe GAB_QUERY_INVALID_RESPONSE, conservando la referencia publica segura disponible. Excepciones de transporte sin codigo GAB no publican su mensaje arbitrario. No se agrega Significado ni se atribuye un error cliente a una etapa SQL.

El estado de sugerencias se anuncia con role=status/aria-live=polite en general nativa y avanzada listbox, conservando aria-describedby previo. Un fallo no se representa como Sin coincidencias y permite escribir. Abort local limpia el aviso sin error; callbacks anteriores no reemplazan resultado/error vigente. Al disponer se elimina el aviso y se restaura la descripcion anterior. La carga documental conserva sus generaciones, permite consulta explicita posterior y no reintenta automaticamente ni altera las reglas de importacion SII. Diagnostico privado GAB y su instrumentacion siguen pendientes de 16.12..16.14; no se cierra 16.1 completa por este anexo de UI.


## UI-VERSIONS-STATES-01: estados de lectura en Versiones (2026-12-18)

16.15 / D-05, D-08, D-10; RQ-05, RQ-08, RQ-10. La extension opcional por instancia LoadReadPresentation de JSVesrionDocumento se ejecuta tras crear su modal; sin opcion conserva integro el recorrido anterior. Solo Gabinetes la aporta: carga visible, metadatos y lista por los mismos ASMX/parametros, plazo AJAX de 15 s, mensajes genericos publicos sin excepciones/responseText, estados ready/empty/error. Conserva modal/tabla/visor/acciones y globals esperados por sus callbacks. No cambia backend, permisos, rutas, DTO ni almacenamiento. Los siete consumidores cargan la nueva version coherente; solo la pagina de Gabinetes aporta CSS y adaptador.

Un ticket por documento/gabinete/generacion rechaza doble apertura, cancela lecturas al cerrar/invalidar y descarta callbacks antiguos, sin prometer cancelacion SQL. Cerrar/ Escape restaura el foco/scroll del padre mediante el mecanismo local existente. Versiones vacio/error muestra estado compacto; ready conserva lista y visor responsive. El evento de tabla actualiza ready/empty si acciones existentes agregan/quitan versiones; no se realizan escrituras para forzar QA. La prueba de componente no sustituye la regresion autenticada de los otros consumidores pendiente en 14.16.


UI-VERSIONS-STATES-01 implementado: ReadVersionPreview es tambien opcional y conserva el visor anterior sin opcion. Gabinetes exige pertenencia del ID a la tabla de versiones vigente y una secuencia de preview; los callbacks de versiones existentes conservan controles y globals. Lecturas usan JSON.stringify, respuestas ASMX d[0]/Error_result y errores genericos sin copiar texto interno. El arnes reutilizable assertVersionReadState valida fase/cantidad/estado accesible en sus recorridos de lectura y vistas hijas; el empaquetador comprueba version coherente de los siete consumidores. La lista/visor mantienen altura util en iframe corto mediante scroll del cuerpo; el cierre queda fuera de ese scroll. Evidencia final y limites en informe 20.


## UI-DATE-PRESENTATION-01: calendario tipado sin desplazar el valor original (2026-12-18)

16.9 / D-03, D-05, D-08, D-09; RQ-03, RQ-05, RQ-08, RQ-09. GabineteQueryResponseDto agrega Fechas, diccionario por ID y campo publico con Tipo fisico (date/datetime/timestamp) y Valor ISO de calendario. GabineteQueryService lo proyecta solo para columnas Projected a partir de DateTime/MySqlDateTime antes de serializar; Filas, cursor, SQL, edicion y ambos XLSX permanecen con sus valores originales. No se altera la clase compartida de columnas ni se convierte texto por apariencia. No hay conversion de zona en esta proyeccion; TIMESTAMP refleja el calendario devuelto por la sesion SQL existente, sin cambiarla.

DATE se muestra dd/MM/yyyy; DATETIME/TIMESTAMP dd/MM/yyyy HH:mm:ss con fraccion no nula conservada. Valor null significa Sin dato; vacio significa Fecha no valida (MySqlDateTime invalido, DateTime.MinValue o valor no representable). Si el proveedor rechaza una zero-date durante Read, continua el error publico existente; esta UI no reconfigura el conector ni rescata filas que no llegaron. El formatter valida calendario/horas con componentes, sin new Date, offsets o heuristica sobre strings ordinarios. Un servidor antiguo sin Fechas conserva su representacion previa; el despliegue completo requiere DTO/servicio/DLL y assets compatibles.

QueryState mantiene Fechas fuera de las filas y las invalida por generacion. Lista/detalle comparten formatDateValue, salida textual y sin modificar datos. El estado antiguo no puede restaurar fechas del contexto anterior. Este anexo define solo la politica de fechas de 16.1; cache/diagnostico y la aceptacion de escala siguen pendientes.


## UI-APPLIED-CONTEXT-01: filtro aplicado frente a controles generales (2026-12-18)

16.10 / D-03, D-05; RQ-03, RQ-05. QueryTable.updateControls conserva el resumen derivado de state.criteria y explicita Busqueda avanzada para ese tipo. El hint general existente indica que esos controles no estan aplicados mientras la lista representa una avanzada ready/empty; vuelve a su ayuda original en los otros estados. El intro avanzado explica que los filtros se aplican al pulsar Buscar. No sincroniza ni convierte operadores para hacerlos coincidir con un selector general que mantiene su borrador.

Editar/limpiar ya invalida filas/seleccion/criterio/generacion en Doc135EnsureApp; cerrar/reabrir no consulta ni presenta ese borrador como resultado aplicado. No se agrega un estado o control, ni se cambian DTO, SQL o acciones. El cambio del hint programa resizeHandler de la instancia para conservar el espacio de la lista y evitar alturas antiguas. La codificacion de 16.8 se contrasta con bytes/cabeceras/DOM reales antes de atribuir un defecto al servidor o recodificar datos.


## E2E-CORRECTIONS-01: recorrido reutilizable de las correcciones (2026-12-18)

16.18 / D-11, D-13; RQ-11, RQ-13. DOC135_E2E_CORRECTIONS=1 selecciona una bateria de lectura del arnes existente. Exige READ_ACTIONS=1, LOCAL HTTPS, yadira.duque-abo, WORKFLOW REGISTRO y MERCANTIL antes de lanzar Chrome; las otras modalidades conservan sus recorridos. El nuevo soporte doc135-cabinet-corrections.cjs utiliza openQuery/query/partialPostbacks/assertDatePresentation/assertVersionReadState, navegacion y transporte originales, sin sustituir respuestas ni ampliar permisos de escritura.

La bateria recorre los tres operadores avanzados, borrador general, cancelar/reabrir, paginacion/colapso, cinco literales, error real de campo no autorizado en consulta/sugerencias y recuperacion, fechas disponibles, Versiones en tres tamanos y diez postbacks. Un observador restringido a respuestas del handler de lectura de esa aplicacion conserva el diagnostico publico solo en memoria para contrastarlo con el texto completo del DOM; la evidencia escribe codigos y coincidencia de referencia, nunca terminos/filas/cuerpos. Los fallos de lectura del observador son fallos de evidencia, no respuestas inventadas. Sus listeners se retiran al finalizar.

Zoom nativo, diagnostico privado 16.12..16.14, cache/permisos y concurrencia pendientes no se declaran aprobados por ejecutar esta bateria. Versiones refleja los datos reales disponibles (ready/empty) sin crear versiones para producir positivos; sus errores y respuestas tardias mantienen evidencia de componente. No modifica fuentes del producto, DLL, Web.config, almacenamiento o Bootstrap Table compartido.


## GAB-DIAG-SINK-01: destino privado de consultas (2026-12-18)

Anexo de diagnostico de 16.1 para habilitar 16.12; no cierra cache/sesion u otros apartados. Componente Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryDiagnostics.vb, incluido una sola vez en el proyecto/paquete. No modifica ni reutiliza por invocacion el contrato/sink SII: aplica su patron de almacenamiento acotado en clases, nombres, mutex y directorio GAB independientes.

Evento JSONL v1: UTC, Operation Query/Suggestions/ReadRequest o UNKNOWN, Reference segura de hasta 128 caracteres, Stage de lista fija (REQUEST, AUTHORIZE, METADATA, CONNECTION, COMMAND, EXECUTE, READ, DISPOSE, BUILD, CURSOR, PROJECT, SERIALIZE), ElapsedMs monotono suministrado por el llamador y cadena de hasta ocho excepciones con tipo/HResult/codigo MySQL y hasta ocho metodos por excepcion. No nombres de gabinete, usuario, documentos, criterios, SQL, parametros, mensajes arbitrarios ni rutas de codigo. Mensajes tecnicos limitados a codigos GAB conocidos o MYSQL_numero/TIMEOUT/ACCESS_DENIED/IO_ERROR/DETAIL_REDACTED. Limite UTF-8 16 KiB por evento con Truncated; no altera mensajes funcionales publicos. Mark/AtStage usan una clave Data GAB independiente para conservar la etapa mas precisa sin sustituir excepciones.

Destino fijo desde raiz fisica del host: App_Data/GabineteQueryDiagnostics/gab-errors-YYYYMMDD-pPID-GUID.jsonl. Ruta nunca obtenida del request; rechaza UNC y reparse points de ancestros/directorio/archivo. Maximos 1 MiB por segmento, 16 MiB y 32 archivos propios; retencion UTC 14 dias, rotacion por fecha/tamano y nueva linea separada si un segmento quedo incompleto. Solo purga nombres propios regulares, preservando otros archivos y los SII. Mutex Local\Doc135GabDiag por hash de ruta canonica, espera 50 ms y presupuesto cooperativo 100 ms entre operaciones. No garantiza abortar una llamada de disco en curso ni coordinacion entre servidores/sesiones Windows. Sin cola ni trabajo asincrono ilimitado.

TryRecord devuelve False si serializacion, escritura, mutex o limpieza falla; el llamador conserva el resultado/excepcion original. No expone descarga ni datos de diagnostico en DTO. App_Data debe conservar la proteccion del host IIS. Este corte implementa/prueba el destino y la redaccion; no lo activa en Query/Suggestions/handler. La misma Correlacion publica y las etapas efectivas se conectan en 16.13 y se contrastan con fallos controlados en 16.14/16.18. No se declara captura de errores productivos solo por compilar el destino.


## GAB-DIAG-PIPELINE-01: referencias y etapas reales (2026-12-18)

16.13 completa el enlace del destino de 16.12, superando la limitacion de activacion del corte anterior. Query/Suggestions generan su GUID una sola vez como antes; al fallar pasan ese mismo Correlacion a TryRecord, con stopwatch de servicio y etapa local (sin estado compartido entre llamadas). Los constructores existentes se conservan; el overload de sink es interno a composicion/pruebas, no un parametro del request. Resolve marca AUTHORIZE/METADATA; el repositorio marca CONNECTION/COMMAND/EXECUTE/READ, y el servicio BUILD/CURSOR/PROJECT. La nueva etapa privada BUDGET distingue el presupuesto de lectura antes/despues del comando: conserva GAB_QUERY_TIMEOUT y no implica que se ejecuto SQL.

WithResource anida la propiedad de conexion/comando/lector. Si el cuerpo falla, libera todos los propietarios sin sustituir esa excepcion por fallos secundarios de Dispose; si solo falla el cierre, marca DISPOSE y propaga su causa conservando el resto de cierres. CreateCommand libera el comando si BindCommand falla, conservando ese error. No cambia SQL, parametros, maximos, permisos o timeout. Helpers legacy que devuelven un codigo textual en vez de lanzar conservan su categoria disponible; no se inventa una excepcion interna perdida.

GabineteQueryReadHandler registra errores de entrada con Operation=ReadRequest, Stage=REQUEST y la referencia de su DTO (405/415/200 anteriores). Los fallos de servicio ya registrados no generan otro evento del handler. Si serializer.Serialize falla, registra SERIALIZE con la referencia del DTO que intentaba enviar y relanza: no hay garantia de que ese DTO/referencia llegue al cliente. Response.Write/transferencia, configuracion anterior al bloque protegido y binding ASP.NET anterior al WebMethod no quedan cubiertos por esta captura. Los WebMethod y JS siguen iguales y obtienen el diagnostico a traves del servicio/Correlacion ya cableados.

ElapsedMs es tiempo monotono hasta el fallo dentro del servicio/handler, antes de escribir el log; no es tiempo SQL aislado, espera para adquirir Session, transferencia ni render. En ASMX el reloj empieza despues de su bloqueo de sesion. Se preservan DTO, catalogo PublicError y sesiones. Captura activa en el codigo candidato, aun no instalada en la aplicacion principal. Informe 25 separa pruebas compiladas, HTTP con identidad ausente/fija sintetica, lectura Docker y pendientes de 16.14/16.18.


## GAB-DIAG-PROVIDER-01: ensayo real y repetible del proveedor (2026-12-18)

16.14 no requiere modificar PublicError: el MySql.Data instalado produce numero 0 con un TimeoutException interno al vencer CommandTimeout. La clasificacion existente por cadena de excepciones entrega GAB_QUERY_TIMEOUT; numero 1146 de tabla ausente y 1042 de conexion rechazada conservan GAB_QUERY_UNAVAILABLE. El ensayo versionado DiagnosticProviderTests.cs compone servicio/repositorio productivos con autorizacion fija o adapter real bajo identidad/permisos sinteticos, y sustituye planes solo dentro de su subclass de laboratorio para ejecutar SELECT constantes. No hay bandera, endpoint o hook de fallo en producto.

verify-diagnostics.ps1 valida etiqueta Docker, build privado y destino 127.0.0.1:33135/doc135_lab antes de ejecutar; el fallo de conexion usa loopback cerrado sin las credenciales del laboratorio. No crea la tabla de nombre reservado: si existe, se detiene. Son 24 planes fijos de fixture y un SELECT de preflight, sin DDL/DML. Dispose se induce con un wrapper que primero cierra una conexion MySQL real y luego lanza IOException; no se afirma haber provocado un fallo interno espontaneo de MySqlConnection.Dispose. El timeout SQL es real; no se sustituye por Task.Delay o un error del navegador.

El resultado verifica ambos recorridos, codigo/mensaje/reintentabilidad/referencia/etapa, recuperacion sin retry, liberacion de recursos y logger indisponible. validate-diagnostics.cjs impide declarar PASS por un exit 0 con matriz incompleta, referencia discordante o diagnostico arbitrario; sus negativos estan en tests/doc135-gab-provider-proof.test.cjs. La evidencia separa estas pruebas de proveedor de las HTTP anteriores y de la aceptacion visual/ASMX/autenticacion real aun pendiente.

## UI-NATIVE-REGRESSIONS-01: regresion de componentes con zoom real (2026-12-18)

16.17 reutiliza por nombre las funciones de fixture de advanced-search y gabinete-lifecycle mediante AST; no ejecuta registros de pruebas o codigo de modulo. El runner separado inicia Chrome visible con perfiles nuevos y transportes controlados de las fixtures. La fixture avanzada mantiene su origen about:blank; la de gabinete usa una ruta loopback interceptada localmente, sin servicio HTTP real. No se autentica ni modifica datos.

El helper Windows valida titulo aleatorio DOC135-NATIVE, PID Chrome y ventana unica; exige foco antes de Ctrl+0 y cada incremento nativo. CDP exige antes zoom=1 y despues zoom=2, scale=1 y ancho CSS menor; volver a medir tras resize impide aceptar pinch/CSS zoom. Se preservan hashes de fuentes/estilos, controles y configuracion. Dos ventanas propias verificadas, tres tamanos y cinco estados de Versiones por tamano, incluyendo respuesta tardia tras cerrar y restitucion del foco.

Informe 27 registra 111 regresiones y 117 comprobaciones nativas. Las diez pruebas dirigidas finales se superponen a la suite. El nivel de componente no acredita red, permisos, sesion, diagnostico privado correlacionado o carga de IIS. 16.18 sigue abierta; su marcador privado pasa a NOT_CHECKED_IN_THIS_RUN porque las tareas de implementacion 16.12..16.14 ya terminaron, sin atribuir su evidencia al recorrido visual.

## SQL-SUGGEST-PREFIX-01: conexion del prefijo con autocomplete (2026-12-19)

El usuario autoriza continuar con la propuesta del informe 28. General y avanzada de Gabinetes solicitan ModoTexto=Prefijo por opcion local del binder; el DTO/endpoint existente conserva Contiene si el cliente anterior omite el modo. Coincidencia documental sigue independiente, con sus tres modos y Exacto inicial. General requiere campo elegido para disparar sugerencias y comunica esa regla; Todos sigue disponible para la consulta documental. Se conservan cuatro caracteres, debounce 300 ms, maximo 15 valores, autorizacion por request y DBT<=1.

BuildSuggestions valida modo y columna autorizada: texto usa predicado directo en Prefijo/Exacto; Contiene conserva el CAST del fallback cuando la collation de conexion no equivale a la columna. Numeros Prefijo reutilizan IntegerPrefix de 16.4 para tipos fisicos hasta 32 bits sin ZEROFILL; otros tipos mantienen su representacion CAST/DATE_FORMAT con LIKE literal. Exacto de sugerencias compara representacion textual para los tipos no textuales, sin convertir ceros iniciales silenciosamente. La proyeccion/UNION/orden siguen en MySQL con maximo 15. Los modos explicitos usan el plan directo y presupuesto existente; el camino de cobertura Contiene anterior permanece compatible. No se promete acceso por rango para una columna sin indice o un tipo no apto.

Un registro debil por QueryState agrupa cancelaciones de binders locales. loading de QueryTable cancela timer/transporte y limpia listas/avisos de sugerencias antes del resultado documental; dispose retira su registro. No elimina el mensaje de error documental ni declara cancelado el SQL del servidor. Reabrir, cambiar campo/gabinete o buscar otra vez mantienen sus guardas de generacion. Se versionan solo scripts de Gabinetes afectados; almacenamiento, Web.config, framework y helpers compartidos intactos. La codificacion productiva del video requiere contrastar fuentes/cabeceras: este cambio no la declara resuelta.

Precision final de SQL-SUGGEST-PREFIX-01: Prefijo/Exacto requieren CampoTexto tambien en servidor. En texto explicito, proyeccion y ORDER BY usan la columna nativa; dejar CAST en la proyeccion puede forzar ordenacion amplia aunque WHERE sea indexable. En prefijo numerico indexado, Suggestions escoge BuildNumericSuggestions con IntegerPrefix para recorrer/deduplicar candidatos del indice primero (+0 mantiene el camino de cobertura previo), y EXISTS comprueba DBT; el plan directo con DBT/sort sobre cada fila mostro timeout para el prefijo frecuente y fue sustituido antes de aceptar. Unicode o signos no aptos para rangos conservan LIKE de Prefijo, no cambian a Contiene. Informe 29 documenta la evidencia final y conserva separados los intentos fallidos.

## UI-ENCODING-PUBLISH-01: lectura del ASPX y salida HTTP (2026-12-19)

El GET publico del sitio indicado devuelve UTF-8 valido con BÃºsqueda ya contenido en HTML; los dos JS leidos no tienen ese mojibake y conservan hashes/versiones anteriores al prefijo. No es evidencia de la codificacion fisica del ASPX remoto ni de su fileEncoding efectivo. Se evita recodificar datos de BD o modificar configuracion global por conjetura.

El candidato agrega solo BOM EF BB BF y ResponseEncoding=utf-8 a la directiva Page. El BOM identifica la lectura del archivo a ASP.NET incluso si hereda otro fileEncoding; la directiva fija la respuesta de esa pagina. Se conservan caracteres originales, controles, scripts, eventos y cultura. La fixture aislada usa el ASPX completo/code-behind compilado, config propia windows-1252 y Chromium sin JavaScript: compara original, solo cabecera y candidato. No hereda la configuracion productiva, copia credenciales o ejecuta login/SQL. Informe 30 precisa bytes, cabeceras y limites. Publicar el ASPX limpio conservando sus bytes; no comparar el hash del HTML generado con el del archivo fisico.


## UI-SUGGEST-CONTROLLED-01 / 16.43 — 2026-12-19

La correccion solicitada tras el video 120243 sustituye el datalist de general por el listbox ya usado en avanzada; actualiza la decision historica de 2026-12-16. El binder conserva su modo nativo por defecto para consumidores anteriores. General usa autocomplete=off en HTML y una lista controlada local, con estados Preparando/Buscando/vacio/error sincronizados y las mismas guardas/minimo/debounce/maximo. Estilos limitados a Gabinetes; sin backend/framework nuevos.

Enter de general selecciona solo una opcion destacada con flechas; sin seleccion consulta el texto escrito aunque haya ofertas. Captura del evento impide ejecutar tambien el manejador general previamente registrado; puntero confirma y Tab/blur no eligen. Avanzada mantiene su semantica de rellenar sin consulta. Cancelacion documental y dispose/reapertura permanecen por instancia. Informe 31 y flujo 14 documentan la evidencia y sus limites.


## UI-QUERY-LAYOUT-01 / 16.44 — 2026-12-19

Corregir el recorte visual sin tocar la tabla compartida: hooks.render solicita el resize agrupado despues de mensaje/controles y una instancia ResizeObserver del host cubre cambios de espacio sin resize de ventana; cleanup desconecta. height no fuerza un minimo superior al host. El recálculo posterior al render es obligatorio aunque exista observador, por consultas que ocultan/restablecen el resumen entre frames con medida final idéntica. CSS local alinea columnas por inicio y mantiene Buscar en su fila responsive; el aviso permanece en flujo. Un estado largo ocupa hasta 96 px con scroll propio y foco de teclado, conservando texto/aria-live. Informe 32/flujo 14 describen límites y pruebas; cliente de autocomplete, framework, backend y almacenamiento intactos.

## UI-TIF-HANDLER-01 / 16.45 — ruta del generador de Gabinetes

D-08/RQ-08, D-10/RQ-10 y D-13/RQ-13: los tres controles ImageDraw bajo Docuarchi/ usan HttpHandlerName=../ImageGenerator.axd para resolver el handler existente en la raiz virtual de la aplicacion. No se fija localhost/Gestor ni se cambia el registro global, renderer, seleccion de documento/version, permisos o almacenamiento. Se incluyen los tres ASPX en el candidato; no hay DLL nueva requerida por esta correccion ni cache nueva. Informe 33 documenta la reproduccion 404, nueve combinaciones de URL, 123 regresiones, compilacion/paquete y captura real local de MERCANTIL 9790; las limitaciones y los intentos fallidos se conservan separados de la evidencia positiva.

## UI-SHELL-TOGGLE-01 / 16.46 — control del menu principal

La peticion explicita del usuario tras el video 2026-12-20 161441 incorpora al alcance D-10/RQ-10 y D-13/RQ-13 una correccion localizada del shell existente. Se contiene la caja absoluta de la marca y se alinea la superficie del enlace con su contenedor. El click en captura se limita a #scoop .sidebar_toggle, conserva stopImmediatePropagation para no ejecutar tambien Scoop y mantiene controles ajenos. Espacio agrega activacion equivalente a Enter, con repeticion descartada y aria actualizada. Breakpoints y documento del iframe permanecen como antes. Solo cambia el adaptador propio de menu, sus estilos y las versiones de sus referencias; el plugin no se modifica. El candidato incorpora esos tres archivos. Informe 34 delimita reproduccion, 129 regresiones, build/paquete y evidencia sintetica frente a produccion pendiente; no se reintroduce la cache retirada.


## Decision final de alcance aceptada — 2026-12-21

El usuario acepta continuar con el cierre del alcance probado despues de que se le propusiera trasladar siete verificaciones no ejecutadas a seguimiento. D-12/RQ-12 conserva las optimizaciones y mediciones historicas, sin nueva certificacion de escala: el rendimiento se acepto por uso productivo. Para D-13/RQ-13 y D-14/RQ-14, la entrega actual se cierra localmente con la evidencia efectivamente obtenida y limitaciones explicitas; no se declara aceptacion integral autenticada ni piloto/retorno productivo.

Los criterios integrales no ejecutados se conservan con sus IDs/textos en el informe 37, fuera de las condiciones de cierre actuales; la recuperacion SII futura en el informe 36. El manifiesto de gobierno mantiene el impacto cross_cutting, exige unit/build/documentation y registra e2e/manual_qa integrales como deferred, nunca PASS ficticio. Los informes 35/38 contienen pruebas, alcance y decision del usuario. No se cambian contratos de producto, reglas de consulta, permisos, almacenamiento o configuracion por esta decision.
