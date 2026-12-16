# DOC-135 — Servicios y reglas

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
