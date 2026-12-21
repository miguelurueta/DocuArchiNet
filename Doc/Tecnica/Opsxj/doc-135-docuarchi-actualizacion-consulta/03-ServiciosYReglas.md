# DOC-135 — Servicios y reglas

> Estado vigente 2026-12-21: cierre local del alcance probado aceptado por el usuario; [38-CierreDoc135.md](38-CierreDoc135.md). Las siete verificaciones integrales no ejecutadas se conservan en [37](37-VerificacionesFueraDelCierre.md) y la recuperacion SII aplazada en [36](36-RecuperacionSiiAplazada.md). Los cortes historicos no acreditan una nueva E2E integral, piloto/retorno productivo o despliegue.

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Servicios y reglas

El recorrido local implementado es endpoint→GabineteQueryService→GabineteQueryAuthorizationAdapter→GabineteQuerySqlBuilder→GabineteQueryRepository. Modelos y DTOs no abren conexiones. ClassDaGabinete.ConsultaGabinete ahora adapta el contrato previo al mismo constructor parametrizado y conserva su lote de compatibilidad de 5000 filas; no ejecuta el antiguo constructor que solo devuelve SQL. Ese constructor queda obsoleto, falla cerrado y mantiene su firma Integer. La consulta publica nueva limita pagina a 50/100 y solicita N+1.

D-01: conservar precedencia actual de grupos/usuario y resolver tabla/conexion por gabinete en servidor, independientemente de nombres enviados o permisos globales guardados al abrir otra pestaña. D-02: DBT<=1 restringe todo el grupo y valores son MySqlParameter tipados. D-03: Contiene conserva subcadena, modos Exacto/Prefijo son explicitos y rangos aplican ambos extremos cuando existan.

D-04: cursor opaco protegido, orden estable, N+1 y maximo 100 filas publicas; validar identidad/contexto y no usar COUNT exacto rutinario. D-06: sugerencias unicas con limite en SQL y un origen DA coherente. D-07: las acciones revalidan pertenencia y permiso por ID; no se amplian reglas de edicion, eliminacion ni almacenamiento.

D-11: EnableSession se conserva. El plan asigna CommandTimeout=10 y el cliente local abandona a 15 s; no equivalen a SLO ni a plazo total, pues autorizacion/metadatos abren conexiones adicionales. PublicError traduce errores catalogados y evita propagar ex.Message en el recorrido nuevo. La suite comprueba excepcion privada y respuesta publica; no ha medido timeout real ni espera ASP.NET.

El limite superior DATE conserva <=; para DATETIME/TIMESTAMP un Hasta de solo fecha usa < al dia siguiente. Normalize valida contra ese mismo limite efectivo: Desde=2026-07-23T12:30:00/Hasta=2026-07-23 es valido; Desde=2026-07-24T00:00:00 con ese Hasta se rechaza. Las sugerencias aplican LIKE a la misma expresion formateada que devuelven, evitando sugerir una fecha por una coincidencia oculta en la hora.

GabineteExportService captura una fabrica privada de conexion para QueueBackgroundWorkItem, lee bloques de 1000 y escribe mediante XmlWriter/ZipArchive. Cuotas iniciales: un trabajo activo por usuario, dos globales, ocho trabajos retenidos, 120 s, 256 MiB por archivo, 512 MiB agregados, cinco millones de filas y 15 minutos de disponibilidad. El writer abre otra hoja al limite XLSX, preserva texto literal y rechaza celdas excesivas. Download revalida propietario, gabinete y permiso y solo sirve un trabajo Ready. Se verifican 2100 filas por bloques y XLSX de 5001 filas mediante ExcelDataReader; cuotas, millones de filas, espera de sesion y transferencia real siguen pendientes.

La autorizacion productiva reutiliza SolicitaListaGabinetesPermitidos y SolicitaPermisosGeneralesGabinete: primero pertenencia a la union grupo/usuario, despues permisos de grupo si existen o de usuario como alternativa. Resuelve tabla por ID y lee columnas fisicas mediante INFORMATION_SCHEMA con parametro. Las pruebas del servicio usan adaptadores doblados; no acreditan la precedencia real contra base. D-12 conserva planes e indices pendientes: no se ejecutan DDL ni carga por inferencia de los limites anteriores.

La segunda continuacion no cambia los endpoints ni las reglas de mutacion del servidor. QueryState registra la lease activa y sus IDs inmutables; actionCurrent deja de autorizarla despues de finishAction, aunque el gabinete/generacion sigan iguales. JSIndiceGabinete captura esa lease antes de confirmar y vuelve a comprobarla despues de HTTP, antes de escribir UI. El error tardio comunica que debe verificarse el resultado en el contexto anterior; no afirma que una mutacion ya enviada haya sido cancelada ni la reintenta automaticamente.

## Aislamiento y errores — continuacion 2026-12-16

`GabineteQueryAuthorizationAdapter.Resolve/ResolveByName` leen identidad/grupo por llamada y delegan las consultas legacy a ReadAllowedCabinets, ReadCabinetName, ReadPermissions y ReadMetadata. La precedencia de permisos permanece en SolicitaPermisosGeneralesGabinete. Un grupo invalido no se transforma en grupo cero; una lista ambigua o metadatos incompletos se rechazan. El gabinete denegado no llega a la lectura fisica de columnas.

`BuildSuggestions` solo admite CampoTexto en columnas Searchable, igual que el universo general de sugerencias. `GabineteQueryService.Query` devuelve Error sin filas/columnas parciales ni navegacion residual si falla el cursor. Las verificaciones compiladas usan la decision productiva con fronteras de lectura dobladas; no sustituyen autorizacion ni resultados reales en ASMX/MySQL.

## Copia de conexion y seriales Excel — 2026-12-16

ForBackgroundRead clona la conexion DA existente antes de leer sus settings: evita perder la credencial que el conector oculta despues de Open y conserva PersistSecurityInfo=false. CreateBackgroundReader mantiene los settings solo en la fabrica privada y dispone conexiones por lectura; las fronteras de prueba no cambian la resolucion global ni crean otro origen de datos. GabineteExportWriter ajusta el calendario Excel anterior a marzo de 1900 para conservar el valor de fecha/hora al leer el archivo. Ningun cambio afecta las funciones compartidas de almacenamiento.

## Campos editables y contexto visual — 2026-12-16

GabineteQueryColumn.Editable y FindEditableColumn separan permiso de filtro del de edicion. La decision reproduce las banderas del formulario legacy y se reevalua en servidor; ValidateIndexFields rechaza columnas no editables y duplicados. Esto no parametriza los valores del mutador legacy ni completa 5.2.

Doc135CurrentDocument obtiene la fila del QueryState vigente para visor/versiones. Doc135CloseRelatedViews coordina el cierre con shown.bs.modal para no dejar el modal anterior durante una transicion; las aperturas actuales retiran su cierre pendiente. Solo la instancia activa del listado cierra sus vistas relacionadas.

## Actualizacion de indices — sexta continuacion, 2026-12-16

La apertura individual y multiple de indices toma gabinete/ID de QueryState y rechaza seleccion retenida. ServiceCreaInterfazindiceGabinete valida un unico parametro y AuthorizeAction(Read) antes de leer valores. ServiceActualizaIndiceBatchGabinete conserva AuthorizeAction(Update), ValidateIndexFields y la lista de campos editables; normaliza nombre/tipo con GabineteQueryColumn.LegacyIndexType. ServiceEliminaDocumentoGabinete conserva AuthorizeAction(Delete) y MasterDelete del contexto servidor.

El endpoint de actualizacion pasa siempre el contexto a la sobrecarga Friend de nueve argumentos de ActualizaIndiceDocumentoGabinete: NombreModulo no permite elegir la ruta sin parametros. La firma publica de ocho argumentos sigue disponible; su rama DOCUARCHI resuelve contexto cuando falta. Las otras ramas legacy conservan sus permisos y comportamiento; no se afirma haber parametrizado todos los consumidores de todos los modulos. La sobrecarga interna verifica tabla/ID, prepara el UPDATE con campos editables y DBT<=1, y canoniza los tipos para las reglas legacy de fechas/cambios.

GabineteQuerySqlBuilder.BuildIndexUpdate, BuildIndexInventory y BuildIndexAudit construyen las tres sentencias con parametros; GabineteQueryRepository.BindCommand clona parametros y limpia los anteriores sin reemplazar conexion/transaccion. El flujo conserva lectura previa, calculo legacy del fulltext, actualizacion opcional de inventario, indice y auditoria, y commit existente. En la ruta autorizada, excepcion o cero filas provoca rollback y error publico; una excepcion al revertir no sustituye el fallo inicial. No se agrega reintento automatico. Se conservan NULL para valor vacio, fechas con ano primero y auditoria de quince columnas; los apostrofes no se eliminan en DOCUARCHI. Se valida longitud fisica y tipo servidor; el limite de filtros de 4096 no se aplica a texto de indices.

La revision no acredita transaccion MySQL real, triggers, collation, rutas/constraints de auditoria ni consumidores autenticados. Los textos devueltos como resultado por helpers legacy y el catalogo integral de errores siguen dentro de 3.4/7.2; no se declara saneamiento universal de todos los errores legacy. Las tres sentencias sin parametros se conservan solo para las otras ramas existentes, fuera de este endpoint protegido. ClassAlmacenamiento no se modifica.

Recorrido implementado: EventActivaIdiceBatch/EventActivaMultplexIndexBatch -> QueryState vigente -> JSindiceGabinete -> ServiceCreaInterfazindiceGabinete (Read) -> confirmacion/lease y ServiceActualizaIndiceBatchGabinete (Update) -> contexto y campos editables -> ActualizaIndiceDocumentoGabinete interno -> BuildIndexUpdate/Inventory/Audit y BindCommand -> comando/transaccion existentes -> commit/YES o rollback/error publico. Los rechazos anteriores al mutador no abren la transaccion. El cliente desmarca exitos y conserva pendientes del lote; no repite los IDs ya confirmados por su respuesta. Un resultado de escritura incierto por perdida de transporte no queda resuelto por estas pruebas.

## Exportacion de pagina — septima continuacion, 2026-12-16

QueryTable.exportPage utiliza solo QueryState.rows de la pagina vigente y columnas con visible=true y viisble_sql=1; no consulta getData ni paginas anteriores. Rechaza fase distinta de ready, ausencia de filas y actionInFlight, incluso cuando se llama directamente al metodo. Si XLSX no esta disponible muestra el aviso de recarga; si no quedan columnas visibles autorizadas informa la causa sin generar un libro vacio. Los controles conservan el alcance Exportar pagina actual frente a resultados filtrados.

La conversion conserva valores de texto literalmente, incluidos cadenas que parecen formulas y codigos con ceros iniciales; numeros y booleanos retienen su tipo y las fechas recibidas como texto no se reinterpretan por heuristica. No se afirma haber validado la serializacion ASMX de DateTime ni la visualizacion de fechas de la aplicacion real. Los controles de permiso/serializacion/descarga autenticada siguen en E13 y 7.2/7.4. El cambio no afecta la exportacion filtrada de servidor ni la funcion de almacenamiento.

## Limites y cancelacion de exportacion filtrada — 2026-12-16

GabineteExportService conserva sus constructores publicos anteriores, incluido el de cuatro argumentos. La sobrecarga de seis acepta GabineteExportLimits inmutable y reloj monotono de servidor para ejercitar fronteras sin esperar 120 segundos ni escribir cientos de MiB. No recibe limites del request, no agrega configuracion ni permite superar los techos productivos. El constructor normal usa Stopwatch.GetTimestamp y mantiene 256 MiB/archivo, 512 MiB agregados, 120 s, bloques de 1000 y cuotas activas anteriores.

Generate comprueba cancelacion, plazo, registro activo y expiracion antes de crear el archivo, tras cada lectura, por fila, durante las escrituras y antes de publicar Ready. El timeout SQL se acota al presupuesto restante (maximo 10 s). El plazo es cooperativo: no aborta una lectura SQL o una operacion de disco que ya esta en curso; al regresar se rechaza la publicacion fuera de plazo. No se acredita duracion de pared, rendimiento ni memoria del servidor por usar un reloj de prueba.

BudgetStream es propio de la exportacion, sin seek, y delega al FileStream existente. Cada Write comprueba bytes proyectados de archivo y total bajo Gate antes de escribir; tambien se controla el cierre ZIP. TotalBytes suma trabajos registrados mas archivos doc135-{GUID N}.xlsx recientes que quedaron en el directorio sin trabajo registrado. RefreshUntrackedBytes los reconcilia antes de reservar capacidad. MarkFailed elimina solo el archivo propio y RefreshJobBytes conserva su reserva si aun existe o su tamano no puede leerse; los errores con bytes no se purgan como si estuvieran limpios. Cleanup reintenta esos borrados y elimina solo archivos propios vencidos. Un trabajador retirado/vencido no puede publicar su resultado.

Las cuotas/coordinacion de trabajos y el ledger de bytes son por AppDomain/proceso; el despliegue con varios procesos o nodos escribiendo el mismo directorio requiere coordinacion adicional y sigue dentro de B-03. No se acredita un limite global distribuido. Una generacion fallida conserva codigo/correlacion y no ofrece un XLSX parcial. No se agrega reintento automatico. ClassAlmacenamiento, sus firmas y comportamiento permanecen intactos.

Recorrido efectivo: QueryTable.exportFiltered -> QueryClient.prepareExport -> ServicePreparaExportacionGabinete -> GabineteExportService.Prepare -> autorizacion Export/criterio normalizado/copia de solicitud -> Cleanup/RefreshUntrackedBytes/cuotas -> ForBackgroundRead -> cola -> Generate -> SQL parametrizado por bloques -> BudgetStream/GabineteExportWriter -> Ready o MarkFailed/Error. ServiceEstadoExportacionGabinete llama Status para el propietario. HEAD/GET pasan por GabineteQueryExportHandler.ProcessRequest -> Download -> propietario/expiracion/reautorizacion/Ready -> cabeceras y archivo completo. Se conserva HTTP 401 para sesion expirada, 403 para permiso denegado y 409 para otros rechazos, incluido metodo no GET/HEAD. El nuevo worker local verifica 401/409 sin SQL; 403 y descarga real siguen en la integracion autorizada.

## Operador Contiene en avanzada — 2026-12-16

Se amplian Normalize/Predicates de GabineteQuerySqlBuilder sin cambiar endpoints ni forma del DTO. GabineteQueryFilterDto.Operador acepta Igual/Rango/Contiene. Contiene requiere columna Filterable de tipo char/varchar/tinytext/text/mediumtext/longtext/enum/set, Desde no vacio y Hasta vacio; los otros tipos y operadores se rechazan con GAB_QUERY_INVALID. Usa LiteralPattern con escape ! y MySqlParameter VarChar; Unicode/apostrofes/%/_ no se concatenan. La combinacion de filtros sigue siendo AND bajo DBT<=1, con tipado/orden/cursor/permisos existentes.

Las sugerencias siguen usando ServiceAutoCompleteGabinetePaginado y su lista Searchable autorizada, minimo cuatro, maximo quince, mismo origen DA y contexto. El ajuste de evento es exclusivamente cliente; no se amplia la lista de columnas autorizadas ni se cambia configuracion de base. Igual y Rango conservan sus predicados. El caso HTTP LOCAL de Contiene y el de Rango retornan seis filas con la DLL instalada conservada; las 337 comprobaciones compiladas incluyen nueve nuevas para esta ampliacion.
