# DOC-131 — Implementación local, 2026-12-01

[Estado más reciente: filtro por archivo y runtime activo](doc131-historial-archivo-correccion-20261201.md): pertenencia mediante raíz/lote,26 casos nativos y contraste de columnas con esquema. Los cortes siguientes son históricos.

[Corrección posterior del historial y runtime activo](doc131-historial-lote-correccion-20261201.md): sentencia MySQL5.1 con FROM DUAL y captura con contexto autorizado completo;25 casos específicos PASS. Los hashes y resultados inferiores conservan el corte anterior.

Rama `feature/DOC-131`, carpeta principal. Producto implementado y comprobado localmente; aceptación operativa pendiente. El corte inicial siguiente corresponde al commit `f079f501`. Posteriormente el usuario informó SQL11 aplicado y se activó la DLL en IIS local, según el apartado siguiente; ninguna E2E autenticada nueva.

## Activación posterior a la confirmación del SQL

El usuario respondió «aplicado» al pendiente SQL11. Se registra como aplicación informada por el usuario, todavía sin control SELECT independiente; no se volvió a ejecutar DDL. IIS confirmó mediante consulta su aplicación `Default Web Site/GestionDocumental-Docuarchi.net` y ruta física de esta carpeta principal.

Se verificaron HEAD limpio `f079f501`, fuentes por SHA256 y candidatos. DLL y PDB activados con conservación de ACL y cuatro respaldos verificados fuera de Git. DLL activa: `81e83ee64663c6486417ee3a24c1b7e59d6046916b8f331e9f2f62eb8e6f3cd5`; PDB: `c3e08438499b3aa7193950c469d920d0ce39b4506870db2307b6c5b40f7ed11d`. Los recursos cliente y WebForms ya corresponden a este checkout. No se modificaron configuración IIS, permisos de aplicación ni datos de importación.

El primer intento limitado por sandbox se detuvo antes de reemplazar archivos. Se conservaron su bitácora STOPPED y las dos versiones activas originales; la continuación con permisos ampliados verificó nuevamente ambas versiones, candidatos y respaldos antes de activar. Estado final ACTIVE en `.tmp/doc131-implementacion/activation-20261201/deployment.json`, con el registro inicial conservado aparte. No fue una ejecución o repetición de E2E.

Una única petición GET sin autenticación a la entrada HTTPS local terminó HTTP200, sin login, credenciales, captura de cookies ni consulta diagnóstica. Este control solo acredita acceso a la aplicación después de activar; no demuestra el esquema MySQL, el guardado de diagnóstico o D01–D05.37/39 tareas;5.10/6.3 siguen pendientes. Para usar la interfaz nueva, recargar la página y reabrir Importar carpetas; «Ver diagnóstico» está en las acciones del recurso.

## Resultado y límites

El módulo de importación de carpetas conserva observaciones seguras por petición y permite consultarlas por lote/plan/archivo. Incluye errores de un archivo individual dentro de ese módulo; no amplía la carga individual externa. El historial describe una fase pasada; las acciones y el estado documental siguen viniendo de la consulta operativa vigente.

Una tabla independiente `ra_integracion_diagnostico`,17 columnas/15 partes de índices, sin FK ni cambios en las tablas de control. Un INSERT finalizado después de salir de la operación/transacciones principales, conexión propia `AutoEnlist=False`, apertura/comandos2s cada uno, sin retry ni compensación. Varios comandos pueden sumar más de2s: no es un máximo global por petición. El proceso caído antes de finalizar, contexto no verificable o infraestructura caída pueden dejar ausencia de diagnóstico; no se promete capturar cualquier fallo.

Contexto vinculado exclusivamente después de autorización del servidor; referencias opcionales verificadas contra sus padres. Cambio de identidad/destino invalida la captura. El código y la causa principal se conservan aunque después exista confirmación. NO_INICIADO exige prueba; timeout, excepción genérica y antigüedad no la proporcionan. Confirmación de recepción solo confirma recepción, no almacenamiento documental.

Documento público canónico ASCII hasta16KiB, cuatro puntos/16 incidencias. No contiene SQL, conexión, rutas físicas, mensajes arbitrarios ni payloads privados. El acuse diagnóstico es aditivo: REGISTRADO/NO_CONFIRMADO/NO_DISPONIBLE/NO_VINCULABLE. Un fallo del registrador conserva OK/código/HTTP/datos de negocio. Una pérdida de acuse puede coexistir con una fila confirmada.

## Consulta, interfaz y compatibilidad

`ConsultarDiagnosticosImportacion` usa sesión/CSRF/origen y DTO cerrado. Reautoriza propietario/empresa/nivel/destino y gabinete del padre. Cuenta distinta en la misma empresa no concede acceso. Sin padre solo lista observaciones anteriores a plan/lote; no permite eludir la autorización del gabinete de un lote. Cursor descendente estable `hastaId/antesDeId`,20 por defecto,100 máximo y política vigente; LIMIT tamaño+1 sin OFFSET, COUNT global o lectura del estado por cada fila.

Historial en la ventana moderna existente; «Ver diagnóstico» por archivo/carpeta abre el panel y lo enfoca. Fecha UTC, operación, fase, causa pública y certeza observada; paginación y ausencia/indisponibilidad diferenciadas. Respuestas de otro lote/plan/nivel o sesión cerrada se descartan. La consulta no habilita corregir, guardar, recuperar o reanudar. Servidor anterior sin anuncio de capacidad conserva la experiencia existente; esquema ausente/incompatible conserva el resultado de negocio.

## Funciones y consumidores

Rutas bajo `Services/ProduccionDocumental/ImportacionCarpetas/` salvo indicación. Las ubicaciones son nombres de función estables; los números se obtienen con `rg -n` sobre el archivo.

| Función / ruta | Parámetros | Retorno / consumidor |
| --- | --- | --- |
| `Captura.New`, `DiagnosticoOperacionImportacion.Persistencia.vb` | operación32hex, fase, delegado de guardado | buffer por petición; composición ASMX/handler |
| `Captura.Vincular`, mismo archivo | contexto autorizado e IDs opcionales | vincula o invalida; preparación/recepción/coordinadores |
| `Captura.Observar`, mismo archivo | excepción, fase, punto cerrado | causa saneada; `Registrar` existente |
| `Captura.ObservarEstado`, mismo archivo | estado comprobado | certeza histórica; coordinadores/archivo no disponible |
| `Captura.Finalizar`, mismo archivo | sobre de salida | metadato diagnóstico, una vez; entradas ASMX/upload |
| `ProyectarDiagnostico`, mismo archivo | observación | proyección pública acotada; repositorio/servicio |
| `CrearCaptura`, `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDiagnosticoImportacion.vb` | HTTP, operación, solicitud tipada | captura mutadora o Nothing para lecturas; entradas reales |
| `GuardarDiagnostico`, `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Diagnostico.vb` | registro con contexto | estado de persistencia; finalizador |
| `ValidarEsquemaDiagnostico`, mismo repositorio | metadatos columnas/índices | capacidad compatible; lector/escritor |
| `ConsultarDiagnosticos`, mismo repositorio | contexto y filtro | página de observaciones, sin mutar |
| `ValidarConsultaDiagnostico` / `ConsultarDiagnosticos`, `ServicioConsultaImportacion.Diagnostico.vb` | DTO cerrado | validación/autoridad/página; ASMX |
| `ConsultarDiagnosticosImportacion`, `webservice/WebServiceImportacionCarpetas.asmx.vb` | solicitud | sobre HTTP; cliente existente |
| `normalizarDiagnosticos`, `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js` | página y filtro enviado | filas saneadas, correlación y cursor comprobados |
| `consultarDiagnosticos`, `ImportacionCarpetas.js` | sesión, recurso opcional, siguiente | Promise con barrera de vigencia; acción e historial |
| `renderDiagnosticos`, `ImportacionCarpetasVista.js` | modelo | panel/foco/certeza; render existente |
| `validateWindow` / `runReadWindow`, `tools/e2e/tests/support/doc131-diagnostico.cjs` | manifiesto/driver/SELECT existentes | segmento E2E solo lectura, pendiente en IIS |

Los seis archivos VB nuevos están registrados como Compile. SQL11 y guía como Content. Las firmas originales Friend de6 parámetros ASMX y3 del handler se conservan; los fixtures seleccionan explícitamente esas firmas. No se alteraron predicados de intentos/eventos, escritores físicos, EvidenciaV2 ni recuperación DOC130.

## Verificación ejecutada

| Comprobación | Resultado / alcance |
| --- | --- |
| Harness nativo existente completo |2/2 PASS,22 casos DOC131 en la ejecución final y suites previas; no MySQL/IIS |
| Casos específicos nativos finales |22/22 PASS incluidas fases, cierres sin invocación, certeza tras inicio y aislamiento de rollback con puertos en memoria; no commit/rollback real MySQL |
| Contratos cliente y E2E reutilizada |45/45 PASS:8 DOC131 cliente,6 DOC131 E2E, más regresión DOC130; --check no abre consola ni autentica |
| Regresión amplia cliente/Chromium |152/153 iniciales; único fallo por búsqueda literal de clase ahora Partial. Comparación del catálogo intacta; suite afectada26/26 PASS después |
| Chromium DOC131 + catálogo finales |31/31 PASS:5 navegador (archivo/paginación/reapertura/teclado/respuesta tardía/ausencia) y26 mensajes existentes |
| QA visual |Capturas390/1280 revisadas, historial abierto y accesible con scroll; sin HTTP de red, recursos sintéticos |
| Compilación completa net461 |0 errores, 308 advertencias en log; salida aislada, sin despliegue |
| OpenSpec estricto |PASS; no implica aceptación operativa |

Logs, capturas y resúmenes originales excluidos en `.tmp/doc131-implementacion/`; se conservan también los fallidos. `native-entry.log` acredita18 y `native-doc131-delivery.log`22; `native-full-delivery.log` es la regresión completa final. `contracts-e2e.log`, `client-regresion.log`, `catalog-regresion-fixed.log`, `browser-catalog-final.log`, `build-delivery.log`. No sumar ejecuciones solapadas como escenarios únicos. La regresión completa final incluye las22 pruebas DOC131 y las comprobaciones previas. Las vinculaciones de corrección/recuperación solo usan vistas previamente autorizadas; en reconciliación de creación el archivo puede ser Nothing y se conserva ese caso.

## E2E preparada y pendiente

Se reutilizan runner/spec/driver DOC111, reapertura DOC119 y lifecycle de ventana consumible; no se crea login o configuración alternativos. `--diagnostic-profile` implementa un segmento estricto de **lectura** sobre un lote/archivo nuevo de DOC131: dos operaciones conocidas, rechazo NO_INICIADO, persistencia tras reabrir, confirmación de almacenamiento, cursor vacío y huellas SELECT antes/después. Cuatro llamadas diagnósticas y diez SELECT de control, más dos preflight RA/DA existentes. Sin producir errores, correcciones, pérdidas de acuse, documentos ni nuevas sesiones. El resultado HISTORY_RESULT solo acredita ese segmento y no D01–D05 completos.

Manifiesto cerrado: versión1,issueKey DOC-131,windowId32hex,actorRef,ambitoRef,dllSha256,loteId,archivoId,rechazoOperacionId,confirmacionOperacionId. El perfil DOC111 existente exige raíz `DOC131-<12 primeros del windowId>-...`. IDs reales se completan después del fixture nuevo autorizado, nunca desde lotes63/64. Se verifica DLL activa y propietario; ventana consumida antes de login, primer fallo sin retry.

Comando de preflight local, sin conexión: `node tools/e2e/scripts/run-doc111-importacion-carpetas.cjs --check --profile <perfil-local-excluido.json> --scenario LOTE --diagnostic-profile <ventana-local-excluida.json>`. Para correr se omite --check; exige consola/autoridad/cuenta SELECT específicas. Propuesta de límites globales del segmento:100 HTTP/30 SELECT/10min; deben instrumentarse y concretarse en la ventana real antes de autenticar, no son garantías impuestas por el helper actual.

`tools/e2e/fixtures/doc131-diagnostic-cases.json` distingue D01–D05 y evidencia reutilizable/pendiente. Propuesta productora nueva:1 plan/lote/raíz/PDF/documento,1 rechazo previsto,1 corrección,1 supresión de entrega y1 guardado máximo;300 HTTP/180 SELECT/15min, sin perfiles/permisos/DDL/borrados ni retry. Esta propuesta todavía requiere manifiesto concreto e instrumentación propia antes de correr. No se simula una aceptación de commit/rollback, tabla ausente, otra cuenta o acuse perdido en IIS. La preparación local de lectura cumple la extensión segura del ejecutor; la producción y aceptación de D01–D05 permanecen en5.10.

## Instalación y entrega revisables

1. Revisar y aplicar manualmente [SQL11](../Sql/11-diagnostico-persistente-mysql51.sql) según [guía](../Sql/11-aplicacion-diagnostico-persistente.md), con autorización propia del ambiente y cuenta DDL. Una tabla; ninguna ejecución en esta etapa.
2. Desplegar DLL y cuatro recursos cliente coherentes con `doc131-diagnostico-20261201-1`, bootstrap ASMX/upload/WebForms del mismo cambio. Revisar hashes antes de sustituir archivos activos. Conservar copia anterior excluida.
3. Preparar/autorizar fixture y ventana nuevos; ejecutar aceptación dirigida con primer fallo inesperado detiene, retry0. Conservar evidencia sin cleanup reparador.

DLL candidata: `81e83ee64663c6486417ee3a24c1b7e59d6046916b8f331e9f2f62eb8e6f3cd5`. DLL activa conservada: `718c11bb41b974bc1ecd57fb58064e89d3600bc4fa61b3482755a2b1e355f20f`. No equivalen a un despliegue. Se recomienda aplicación por el instalador autorizado; SQL11 es aditivo, no cambia datos existentes y DDL no tiene rollback transaccional. Retirada: restaurar versión anterior coherente conservando tabla e historial; sin DROP/purga automática. Política de retención diagnóstica requiere decisión operativa independiente.

37/39 tareas locales acreditadas;5.10 aceptación real y6.3 cierre final permanecen abiertas. La rama no debe archivarse ni Jira cerrarse con esta evidencia local. Publicación/remoto se comunican con la entrega; DOC130 permanece cerrado con sus límites originales.
