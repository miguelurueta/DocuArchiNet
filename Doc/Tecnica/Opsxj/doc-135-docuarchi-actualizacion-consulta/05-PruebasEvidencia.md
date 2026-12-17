# DOC-135 — Pruebas y evidencia

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Evidencia requerida

| Tipo | Evidencia exigida al candidato | Estado local del 2026-12-15 |
| --- | --- | --- |
| unit | Componentes productivos compilados y estado JavaScript con casos negativos | PASS LOCAL: 124 aserciones compiladas y 28 pruebas JS; categoria integral pendiente de integracion/regresion reales |
| build | MSBuild y publicacion aislada, fuentes/assets y hash candidato | BUILD Y PAQUETE LOCAL PASS: salida/intermediarios aislados, entradas unicas y payload verificado; despliegue pendiente |
| integration | ASMX y MySQL compatible reales, parametros, permisos, cursores y contrato legado | BLOQUEADO: B-01 para ambiente/fixtures autorizados |
| regression | Baseline, suites del recorrido y consumidores compartidos | PARCIAL: 4/4 contratos globales y callbacks de versiones anterior/vigente; consumidores reales pendientes |
| e2e | E01..E16 desde controles del navegador con capturas y datos | PARCIAL: lectura IIS LOCAL MERCANTIL en decima continuacion; matriz integral pendiente |
| manual_qa | Revisar UI/archivo/permiso/acciones y consola/red del candidato | BLOQUEADO: B-01 |
| performance | 4,5 millones de filas, carga graduada y presupuestos previos | BLOQUEADO: B-02 |
| documentation | Refinamiento, rutas, decisiones y matriz trazables | PLAN aprobado; documentos actualizados al codigo local y sus limites, revision final del candidato pendiente |

## QA/E2E WebForms

E2E significa navegar por la aplicacion real, autenticarse con cuentas autorizadas, pulsar controles y comprobar UI, red y efectos. Usar Playwright y HTML/JS/backend del candidato; llamadas directas ASMX, DOM sintetico y stubs complementan, pero no sustituyen E01..E16. Cuentas y ambiente son especificos de DOC-135; no reutilizar autorizaciones DOC-134.

## Comandos ejecutados durante refinamiento

Estos resultados corresponden al plan anterior a la implementacion; el corte local de producto se registra mas abajo.

- node --test tests/bootstrap-table-global-contract.test.cjs: 4 PASS, 0 FAIL, 0 skip.
- node .tmp/da-principal-diagnostico/reproduce-autocomplete.cjs: tres inicializaciones→tres input/tres change→tres solicitudes simuladas para una entrada; actualNetwork=false.
- node .tmp/da-principal-diagnostico/reproduce-page-context.cjs: requested=1/active=2 y oldRowsApplied=true; nueva 202 seguida de vieja 201 y olderResponseWins=true; detalle ReferenceError por dependencia ausente; actualNetwork=false.
- git diff 117d55e3..base inspeccionada sobre el recorrido: sin diferencias de producto; la exploracion sigue vigente en esos archivos.
- npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-135 --sync: PASS, 15 comprobaciones de aprobacion/trazabilidad/perfil, sin cambiar tareas de producto.
- openspec.cmd validate doc-135-docuarchi-actualizacion-consulta --strict: PASS.
- node tools/opsxj/scripts/opsxj.js opsxj:technical-review Doc/Diagnostico/DocuArchi/Prompt/prompt-implementacion.md --tech-profile legacy-webforms-vb --no-fix: PASS, 0 bloqueantes, 0 mayores y una recomendacion informativa de revision manual. El primer resultado tenia instrucciones incompletas; se conservara su historia local y se precisaron las reglas, sin debilitar el revisor.
- Control local validateLegacyGovernance del plan: 91 comprobaciones PASS y siete bloqueos esperados (tareas abiertas, revision final del candidato y cinco tipos de evidencia sin registrar). El cierre permanece FAIL deliberadamente; este resultado no contradice el PASS del refinamiento ni autoriza completar tareas de producto.

Son resultados de caracterizacion, no un PASS de la correccion. No se ejecutaron consultas de negocio, acciones autenticadas ni carga real en esta etapa. Artefactos de ejecucion locales en .tmp/doc135-refinement/ y .tmp/da-principal-diagnostico/, fuera de Git.

## Mapeo al gobierno existente

No se registran categorias integrales como aprobadas mediante opsxj:validation:evidence en esta continuacion: la suite local no satisface por si sola integracion/regresion/E2E/rendimiento exigidos por el manifiesto.

Los tipos que acepta OPSXJ son unit/build/e2e/manual_qa/documentation. El manifiesto exige esos cinco tipos, sin inventar categorias que el comando no puede registrar. La evidencia unit debe enlazar tambien integracion y regresion; e2e acredita E01..E16; manual_qa enlaza QA y rendimiento/carga con presupuesto aprobado. Los ocho niveles de la tabla siguen siendo obligatorios y verificables; aprobar un tipo no permite omitir sus niveles vinculados.

## Reproducibilidad

Cada corrida registra commit y hashes del paquete desplegado, ambiente por alias, fecha, perfil, volumen/distribucion, casos, esperado/obtenido y conteos sin secretos. Comparar SELECT antes/despues por intervalo y separar preparacion/navegacion de los efectos del caso. Si un caso falla o falta infraestructura, conservar FAIL/BLOQUEADO, sin skip para aparentar exito. Matriz detallada en 06-MatrizValidacion.md.

## Continuacion local de producto — 2026-12-15

Comando reproducible desde la raiz de DocuArchiNet:

```powershell
node --test tests/doc135-consulta-gabinete.behavior.test.cjs tests/doc135-consulta-gabinete-ui.test.cjs tests/bootstrap-table-global-contract.test.cjs
```

Resultado de la segunda continuacion: 34 pruebas PASS, 0 FAIL, 0 skip; DOC135_BEHAVIOR_PASS assertions=124. Desglose: 28 de interfaz/estado, cuatro contratos globales, un ejecutor de la DLL VB compilada y una verificacion del paquete. El ejecutor usa adaptadores de autorizacion/repositorio doblados y cero conexiones de red. No presentar sus 5001 filas XLSX ni la fixture del servicio JS como paginacion MySQL o carga representativa. La primera continuacion registro 23 pruebas/124 aserciones; su evidencia previa se conserva en la carpeta de compilacion correspondiente.

Antes de corregir el producto, las nuevas pruebas reprodujeron dos fallos: IdGabinete ausente al preparar exportacion y GAB_QUERY_INVALID al consultar Desde con hora dentro del Hasta inclusivo. La suite ampliada verifica ambos corregidos, coincidencia de sugerencias con fecha formateada, firma publica previa, tipos de parametros, metadatos, apostrofes/Unicode/comodines, extremos invalidos, cursores protegidos, estados publicos y limites 0/1/50/51/100/101. El writer genera 5001 filas y ExcelDataReader comprueba texto con ceros, formulas literales, Unicode, numero y fecha/hora; trabajos de exportacion verifican 2100 filas en tres bloques, propietario, denegacion y cancelacion sin archivo parcial.

En JS se comprueban respuestas/error/finally tardios, cambio de gabinete, cierre/reapertura, paginacion acotada por tokens, identificacion de fila vigente, cancelacion por transporte, debounce y limpieza, colector/restauracion avanzados, Enter idempotente, detalle como texto, alcance de pagina/filtrados y eliminacion con cancelar/doble clic/fallos parciales. Los dobles de XLSX/transporte comprueban entradas y decisiones; E13 aun debe descargar y leer el archivo real.

Evidencia privada reproducible: [.tmp/doc135-implementation/latest-evidence.json](../../../../.tmp/doc135-implementation/latest-evidence.json) apunta al evidence.json y build.log de la corrida compilada; [.tmp/doc135-implementation/local-suite.txt](../../../../.tmp/doc135-implementation/local-suite.txt) conserva la salida de la suite. El manifiesto enlaza SHA base, hashes SHA256 de todas las entradas Compile del vbproj y assets relevantes antes/despues, DLL/ejecutor y limites de la prueba. El arbol contiene cambios sin commit; no hay afirmacion de SHA final ni despliegue.

Las tareas completadas por la primera evidencia son 1.1, 1.2, 1.3, 2.2, 4.1, 4.2, 4.4 y 4.5, ademas de 1.4 ya aprobada. La segunda continuacion agrega 4.3, 5.1 y 9.1, para 12/38. Las restantes conservan sus criterios originales; un componente existente no completa la tarea si su verificacion requiere ambiente real, HTTP, autorizacion efectiva, archivo descargado, escala o piloto.

## Indexacion y paquete local — segunda continuacion

Las nuevas pruebas reprodujeron siete fallos antes de las correcciones: ID equivocado/rechazado para seleccion unica, estado anterior despues de actualizar Bootstrap, ausencia de confirmacion, respuesta tardia que escribia tabla, error de lote sin ID, lease terminada aun valida y callback onSort antiguo que iniciaba consulta. Se ejercen cancelar/aceptar, doble clic, seleccion cambiada durante confirmacion, fallo parcial/reintento sin repetir exitos, compatibilidad de otro NameModulo y recorrido del adaptador sobre 5001 filas de un servicio doblado.

El test de build prepara el paquete local mediante el modulo inventariado en design.md. Comprueba diez entradas Compile y 17 Content una sola vez; version doc135-2 de los siete scripts locales; hashes de todas las DLL copiadas por MSBuild y de los assets; exclusion de configuracion, perfiles, pruebas, logs y evidencia privada del payload. La verificacion negativa detecta alteracion de un asset, archivo .env.jira extra de fixture y ruta ../fuera.config en el manifiesto. Los archivos de fixture se eliminan/restauran dentro de la carpeta temporal propia, y el paquete final vuelve a verificarse.

Puntero privado: [.tmp/doc135-implementation/latest-candidate.json](../../../../.tmp/doc135-implementation/latest-candidate.json). El candidate-manifest.json dentro del directorio indicado contiene SHA base, huella de entradas, hash de evidencia compilada y hashes/tamanos de cada archivo. El paquete es una actualizacion local para una instalacion compatible existente; no incorpora Web.config/AppSettings.local.config ni instala sobre bin o IIS. La categoria build del cierre no se registra como aprobada para un SHA final inexistente.

## Continuacion de consulta de gabinete — 2026-12-16

Se retoma el alcance inicial D-01..D-14. Baseline repetida: 124 comprobaciones compiladas y 34 pruebas Node correctas. Dos regresiones adicionales reprodujeron fallos sobre la DLL de esa baseline: el autocomplete aceptaba un campo filtrable no habilitado para busqueda, y una excepcion al generar el cursor dejaba filas/navegacion parciales en una respuesta Error. La reproduccion aislada no uso red ni base de datos.

Se corrigen ambos recorridos: lista permitida searchable tambien para CampoTexto de sugerencias; Error descarta filas, columnas y cursores parciales. El adaptador de autorizacion conserva el helper legacy de precedencia grupo/usuario, captura identidad por llamada, rechaza grupo malformado en vez de caer a permisos individuales y rechaza gabinete ambiguo/identificadores invalidos antes de leer metadatos fisicos. No usa flags globales del ultimo gabinete. Las fronteras de lectura legacy son sobreescribibles para probar el adaptador productivo completo sin simular su decision de permiso.

Resultado local: **165 comprobaciones compiladas**, **34 pruebas Node PASS** (28 UI, cuatro contratos compartidos y dos de build/comportamiento/paquete), cero fallos/skips. El paquete permitido de 202 archivos se verifica por hashes sin instalarlo. Los punteros privados `.tmp/doc135-implementation/latest-evidence.json` y `latest-candidate.json` identifican las corridas vigentes; no se incorporan a Git credenciales ni artefactos privados.

Se completan 2.1, 2.3 y 3.3 a nivel de componente: **15/38 tareas iniciales**. Los dobles cubren fronteras de metadatos/lectura, no acreditan ACL/collation/paginacion MySQL reales. E01..E16, carga de 4,5 millones, acciones mutantes sobre fixtures y piloto siguen pendientes de B-01/B-02/B-03. La aprobacion y evidencia SII no habilitan por derivacion estas pruebas de Gabinetes.

No se modificaron `workflow/ClassAlmacenamiento.vb`, la DLL instalada, Web.config ni la configuracion/los datos de negocio. No se ejecuto HTTP/SQL real, despliegue o carga para esta continuacion. Las secciones 10..12 y su evidencia conservan su estado y alcance.

## Conexion de segundo plano y archivos XLSX — cuarta continuacion, 2026-12-16

Se completa 2.4 a nivel de componente y se mantiene 6.2 pendiente de su aceptacion externa. Avance inicial: **16/38**. No se instala un repositorio ni otra base: GabineteQueryRepository sigue usando la apertura DA existente y no modifica Defaul/conect.vb.

Se caracterizo MySql.Data referenciado: con PersistSecurityInfo=false, ConnectionString oculta la credencial despues de abrir. Copiarla directamente para el lector de exportacion perdia la clave. Se usa un Clone sin abrir para recuperar la configuracion original en memoria; el lector independiente conserva destino y politica de seguridad, limita apertura a cinco segundos y dispone sus conexiones. La prueba usa credenciales publicas ficticias y simula unicamente hasBeenOpen por reflexion; no realiza una autenticacion ni TCP/SQL reales. Tambien comprueba disposicion al fallar la captura o ejecutar comandos sobre una conexion cerrada, aislamiento de parametros y rechazo sin sesion.

El XLSX generado fallaba su roundtrip con ExcelDataReader para 1900-01-01: el calendario Excel difiere de OLE antes de marzo de 1900. Se corrige el numero serial solo en ese intervalo. La nueva matriz conserva fecha y hora en enero/febrero, el cambio de marzo y fechas actuales.

Verificacion de partes: se escriben secuencialmente **1.048.576 filas** sinteticas de una columna en un archivo temporal. Se verifican dos hojas, 1.048.576 filas XML en la primera contando cabecera y dos en la segunda; se leen con XmlReader/ExcelDataReader sin convertir el millon de filas en un DataSet. El archivo de esta fixture se elimina al terminar. No es una medicion de 4,5 millones de registros MySQL ni certificacion de memoria/rendimiento de IIS.

Cuotas verificadas por API del servicio con fronteras de lectura dobladas: un trabajo activo por usuario, dos globales, tercero rechazado antes de programar/consultar; cancelaciones limpian archivos propios sin lecturas SQL. Siguen sin acreditar cuotas de bytes/duracion en el ambiente, descarga HTTP autenticada y carga/sesion.

Suite final: **196 comprobaciones compiladas y 34 pruebas Node PASS**, cero fallos/skips; paquete de 202 archivos verificado por hashes. Los intentos negativos previos y la evidencia vigente permanecen en .tmp local; el paquete se enlaza al commit mediante latest-evidence.json/latest-candidate.json. B-01/B-02/B-03 y las tareas de integracion/navegador/carga/piloto conservan su estado. El archivo de almacenamiento compartido, la DLL instalada, Web.config y los datos de negocio permanecen intactos. Las secciones SII no se modifican.

## Detalle, visor y versiones — quinta continuacion, 2026-12-16

Se completa **5.3 a nivel de componentes y navegador con transporte controlado**: avance inicial **17/38**. Las pruebas nuevas reprodujeron tres fallos antes del ajuste: visor y versiones usaban el nombre global de otro gabinete aunque la fila fuera vigente, y una nueva consulta no cerraba vistas anteriores. Se captura gabinete/documento/generacion desde QueryState; las respuestas tardias y las filas retenidas no abren otro documento. El detalle mantiene texto seguro, campos visibles e identidad estable. Su menu ya se identifica como Detalle del documento.

El navegador detecto ademas que Bootstrap ignora hide durante su transicion de apertura. Doc135CloseRelatedViews cierra al terminar esa transicion; una apertura valida nueva elimina el cierre pendiente para conservar el nuevo modal. El iframe anterior se limpia inmediatamente. QueryTable solicita ese cierre solo para su propia instancia. ShowListVersionDocumento conserva su contrato legacy sin retorno explicito; la envoltura admite ese resultado y mantiene la guarda de contexto. No se modifica el helper de versiones compartido en esta continuacion.

Se usan el markup de los modales de WebFormDaPrincipal.aspx, jQuery/Bootstrap locales, QueryState/showDetail y las funciones productivas extraidas para este componente. Hay clics reales, eventos de modal e iframe en Chromium; ASMX/versiones/datos son dobles acotados. No es una E2E autenticada, no arranca la pagina completa de IIS ni acredita E01..E16. No se fuerza el clic para atravesar el modal ni se desactivan sus transiciones. La prueba de Enter incluye la nueva dependencia de cierre y conserva sus diez inicializaciones.

En **5.2 se conserva el estado pendiente**: Editable se calcula con VISIBLE/SISTEMA/ESTADO, CAMPO_ENABLE_DISABLE, CAMPO_RADICADO y ENLASE como el formulario de indices; consultar por ID/DATE1 no autoriza editarlos. El endpoint y la guarda DOCUARCHI revalidan esa lista, y los duplicados seleccionados se rechazan. No se modifica la politica de otros modulos en el mutador. La inspeccion observa SQL de valores/log aun concatenado en ActualizaIndiceDocumentoGabinete y entradas de formularios que requieren revision antes de acreditar las mutaciones; este avance no afirma haberlo parametrizado ni autoriza E11/E12 sin ese trabajo y fixtures.

Resultado: **207 comprobaciones compiladas y 37 pruebas PASS**, cero fallos/skips. Dos pruebas usan Chromium, las otras capas conservan sus alcances anteriores. El manifiesto de entradas incorpora hashes de jQuery y Bootstrap usados por estas pruebas. Se renueva cache de WebFormDaPrincipal.js, consulta-gabinete-table.js y consulta-gabinete-detail.js a 20261216-doc135-3; el verificador del paquete exige esas versiones y conserva las restantes. Paquete local de 202 archivos, sin instalacion.

B-01/B-02/B-03, navegacion real autenticada, acciones sobre fixtures, collation/SQL real, rendimiento y piloto siguen pendientes. Las secciones SII conservan su estado. No se modifica ClassAlmacenamiento, la DLL instalada, Web.config ni datos de negocio.

## Indices y autorizacion — sexta continuacion, 2026-12-16

Se registra **5.2 implementada y verificada a nivel de componentes**: avance inicial **18/38**. La aceptacion por ASMX/MySQL/navegador autenticado sigue pendiente en 7.2/7.4. No se ejecutaron UPDATE/DELETE de negocio ni se instalaron repositorios, datos, DLL o configuracion.

Resultado: **267 comprobaciones compiladas y 39 pruebas PASS**, cero fallos/skips. Incluye 33 pruebas de UI (dos Chromium ya existentes), cuatro contratos globales y dos ejecuciones nativas/build/paquete. Las 60 comprobaciones compiladas nuevas cubren planes de indice/inventario/auditoria, parametros con apostrofes/Unicode/texto largo, tipos servidor, fechas, campos no editables, duplicados, NULL, reutilizacion de MySqlCommand y firmas publica/interna; tambien ejecutan los tres endpoints reales con entradas invalidas y sin sesion, antes de alcanzar SQL. Dos pruebas JS nuevas ejecutan el colector y aperturas de indices con contexto vigente/antiguo; conservan el contrato ajeno a DOCUARCHI.

No se reemplaza el escritor por un doble para declarar una transaccion exitosa. No hay base ni IIS real en esta evidencia; commit/rollback, valores y auditoria final en fixtures requieren E11. E12 y regresion de consumidores requieren el mismo alcance autorizado B-01. B-02/B-03, rendimiento/piloto, y catalogo integral de errores legacy siguen pendientes. Las secciones SII permanecen intactas.

Se renueva cache de JSIndiceGabinete.js y WebFormDaPrincipal.js a 20261216-doc135-4; table/detail conservan 20261216-doc135-3 y los demas assets su version previa. El verificador del paquete exige esas versiones. Build/publicacion aislados y paquete local de **202 archivos** verificados; despues del registro Git se renuevan al SHA final. ClassAlmacenamiento, DLL instalada y Web.config conservan sus hashes.

## XLSX de pagina vigente — septima continuacion, 2026-12-16

Se completa **6.1 a nivel de componentes y descarga real en Chromium**: avance inicial **19/38**. El caso usa controles del markup de WebFormDaPrincipal.aspx, jQuery instalado, QueryState/QueryTable productivos y la misma biblioteca XLSX 0.17.1 que la pagina ya referencia. ASMX y el plugin de tabla son dobles acotados; no se inicia IIS ni se autentica una cuenta. No acredita E13 ni una E2E integral.

Dos clics de exportacion descargan Gabinete-pagina-1.xlsx y Gabinete-pagina-2.xlsx, tras navegar con el control siguiente. El lector independiente ExcelDataReader abre los archivos reales: una hoja, cabeceras y seis columnas autorizadas, dos filas de la primera pagina y una de la segunda, sin datos internos ni filas de la pagina anterior. Sus **46 comprobaciones compiladas** validan apostrofes/Unicode, texto que parece formula sin elementos f ejecutables, ceros iniciales, numeros, booleanos, vacios y fechas recibidas como texto. La serializacion de DateTime por ASMX no esta probada por esos textos; sigue pendiente en 7.2/7.4.

La primera corrida de UI obtuvo 33 PASS/1 FAIL: una llamada directa a exportPage durante actionInFlight produjo una tercera descarga aunque el boton estuviera deshabilitado. Se agrega la guarda dentro del metodo; tambien se rechaza libro sin columnas visibles. La corrida posterior completa pasa **40/40**, cero fallos/skips: 34 pruebas UI (tres Chromium), cuatro contratos globales y dos pruebas de compilacion/paquete. Se conservan **267 comprobaciones backend** y se agregan las **46 del lector de descargas**, en ejecutables separados. No se acredita una mutacion real ni se relajan aserciones para obtener PASS.

La biblioteca publica se descarga una vez a .tmp/doc135-dependencies/xlsx-0.17.1.js y se reutiliza solo si su SHA256 es bacc2b047d45357186d226972092616d2b75c99ba1e0d0c7f56b3b6f941c94b7. La prueba comprueba version, URL referenciada y hash; si falta la cache necesita acceso a ese CDN y falla ante indisponibilidad o integridad incorrecta. No agrega un paquete npm, repositorio DA ni cambia la biblioteca productiva. Las descargas sinteticas y evidence.json con hashes permanecen en .tmp/doc135-page-export-*/; la prueba compilada incorpora el hash de Doc135PageExportWorkbookTests.cs a sus entradas.

consulta-gabinete-table.js se versiona como 20261216-doc135-5 y el verificador de paquete exige esa referencia, conservando las otras versiones. Build aislado y paquete local de 202 archivos PASS; su prueba se renueva al SHA final. B-01/B-02/B-03, integracion real, carga y piloto siguen pendientes. ClassAlmacenamiento, DLL instalada, Web.config y secciones SII permanecen intactos.

## Exportacion filtrada: cancelacion, cuotas y limpieza — octava continuacion, 2026-12-16

Se completa **6.2 como implementacion y verificacion de componentes**: avance inicial **20/38**. Permanecen pendientes 6.3 (mediciones de sesion/tiempo/memoria), integracion/descarga autenticada 7.2/7.4 y B-01/B-02/B-03. No se ejecuta SQL real, carga ni instalacion.

La prueba negativa inicial reprodujo un defecto productivo: el repositorio cancela durante la ultima lectura, retorna cero filas y Generate publicaba Ready. Tras la correccion, el mismo caso devuelve GAB_EXPORT_EXPIRED con correlacion y sin archivo. No se sustituye la generacion por un doble: se usa FileStream, ZIP y writer productivos; solo autorizacion/lecturas/cola y reloj son fronteras controladas.

Se agregan **61 comprobaciones compiladas**, de 267 a **328**: plazo agotado al volver de SQL y al escribir una celda, timeout ajustado a 5 s de presupuesto restante, limite de archivo durante escritura/cierre ZIP, suma agregada sin borrar un libro anterior, archivo propio reciente sin registro que consume cuota, limpieza de vencido y preservacion de nombre no propio, archivo en uso cuyo borrado falla y posterior recuperacion de cuota, cancelacion final, compatibilidad de constructor y techos no ampliables. Se abre el libro generado mediante stream sin seek con ExcelDataReader. Los limites de bytes se ejercitan con presupuestos menores, y el plazo con reloj monotono controlado; no equivalen a generar 256 MiB ni medir 120 s reales.

El handler productivo se ejecuta con SimpleWorkerRequest local que entrega el metodo HTTP real. Se verifican GET sin sesion -> 401, POST -> 409, GET con trabajo inexistente -> 409, cuerpos JSON/codigos/correlacion y SuppressFormsAuthenticationRedirect. HttpRequest.RequestType no se usa como sustituto del metodo del worker. TrySkipIisCustomErrors requiere un worker de IIS: su efecto no se acredita mediante estas respuestas de memoria y queda en E15/7.2/7.4. Tampoco se acredita una descarga autorizada o permisos reales por estos negativos. El handler productivo no se modifica.

Suite final: **40 PASS**, cero fallos/skips; **328 comprobaciones backend** y **46 del lector de XLSX de pagina**, en ejecutables separados. Se conservan las tres pruebas Chromium, cuatro contratos globales, tipos/fechas/formulas y la frontera de 1.048.576 filas en dos hojas. Build aislado y paquete local de **202 archivos** verificados y renovados al SHA registrado. No cambian assets ni versiones JS. La evidencia privada permanece en .tmp/doc135-implementation/eighth-suite.txt y .tmp/doc135-behavior-*/; no se publica.

El ledger es por proceso/AppDomain; varios workers/nodos sobre el mismo directorio no estan coordinados ni aceptados por esta evidencia. Las mediciones reales siguen sujetas a B-02. ClassAlmacenamiento, Web.config y las secciones SII conservan sus hashes/contenido. La DLL instalada se preserva sin sobrescribir: su hash 1093456ab596e27fa1505f28b06771d559f867a838ec833ac3f8d5e4b3c49b65 difiere del corte anterior, pero su fecha 2026-12-16 17:20:54 UTC precede al staging de esta continuacion (17:29:23 UTC). No coincide con las 18 evidencias compiladas locales y no contiene GabineteExportLimits. Se registra esa base preexistente para comprobar su conservacion; no se atribuye su cambio a una operacion o persona sin evidencia ni se instala el candidato sobre ella.

## Dependencias de Gabinetes y callbacks WebForms — novena continuacion, 2026-12-16

**6.4 permanece pendiente**: este avance corrige defectos reproducidos de componentes, sin acreditar HTML generado por IIS, arranque completo/autenticado, resize real ni postback HTTP. Avance inicial conservado: **20/38**. E14/E16 y B-01 siguen abiertos.

La corrida negativa inicial obtuvo 34 PASS/3 FAIL: jQuery UI 1.8/1.12 emitia dos remove por nodo, general_code_java ejecutaba dos listeners ante Escape y CheckStatus reutilizaba el elemento anterior. Se eliminan las referencias redundantes solo en WebFormDaPrincipal.aspx, se desregistra/registra endRequest y se limpia el elemento retenido, admitiendo null. Las bibliotecas compartidas no se modifican ni se actualizan de version. La prueba final conserva jQuery UI 1.12.1 y comprueba dialogo/foco, autocomplete, datepicker y arrastre con raton real.

El nuevo caso Microsoft Ajax usa recursos release MicrosoftAjax.js/MicrosoftAjaxWebForms.js de la instalacion .NET. Con el PageRequestManager real ejercita 1/3/10 cargas de Sys.Application y la finalizacion con XMLHttpExecutor sin transporte. Verifica una ejecucion de CheckStatus, progreso oculto, foco conservado, elemento no reutilizado y postback programatico nulo sin alertas. Los callbacks de resize/progreso son espias: no prueban layout ni el spinner real. Los hashes del ensamblado y recursos se guardan fuera de Git en .tmp/doc135-implementation/webforms-runtime-evidence.json. No se instala ni copia Microsoft Ajax a los assets productivos y no se afirma haber probado el modo debug del ScriptManager real.

Un cuarto caso nuevo prueba bootstrapTable ausente: mensaje publico de recarga, phase=error, cero filas y aria-busy=false. Se agrega la comprobacion en QueryTable.render y se invalida cache a 20261216-doc135-6, manteniendo las otras versiones. Este caso no simula todo un fallo de infraestructura ni sustituye E15.

Resultado: **44 PASS**, cero fallos/skips; **328 comprobaciones backend** y **46 del lector XLSX**, sin nuevas comprobaciones compiladas en esta continuacion. Hay 38 pruebas UI (seis Chromium), cuatro contratos globales y dos pruebas de compilacion/paquete. La prueba nativa incorpora los hashes de jQuery UI 1.12.1 JS/CSS y general_code_java como entradas; el paquete sigue en 202 archivos y se verifica al SHA final. La evidencia privada de la suite queda en .tmp/doc135-implementation/ninth-suite.txt.

No se ejecutan E2E autenticadas ni SQL de negocio/carga; no se modifica almacenamiento, Web.config, DLL instalada ni secciones SII. Continuan pendientes B-01/B-02/B-03, 6.3, la aceptacion completa de 6.4 y regresion de consumidores 6.5/7.4/7.5.

## Lectura autenticada IIS LOCAL — decima continuacion, 2026-12-16

El usuario autoriza expresamente la cuenta yadira.duque-abo y el gabinete MERCANTIL sobre el IIS LOCAL existente, con alcance de navegacion/consulta. No autoriza mutaciones de documentos, carga ni instalacion. Se usa https://localhost/GestionDocumental-Docuarchi.net/ y Chrome real visible; el operador ingresa la contraseña en la ventana, sin enviarla al chat ni conservarla en el arnes. La corrida usa fuentes JS/ASPX del checkout 7a0026c4 y la DLL preexistente, sin reemplazarla. No acredita que IIS ejecute la DLL completa del candidato: conserva el hash 1093456ab596e27fa1505f28b06771d559f867a838ec833ac3f8d5e4b3c49b65, cuyo limite de procedencia se documenta en la octava continuacion.

Resultado de 21:35:38 a 21:41:07 UTC: PASS_READONLY_UI, 14 comprobaciones. Acceso por WORKFLOW REGISTRO y menu Consulta de documentos; la navegacion final abre primero el grupo Workflow contraido y pulsa su enlace normal, sin URL directa. La consulta Contiene en Todos los campos para 510323 retorna 6 filas, 36 columnas, pagina 0, gabinete MERCANTIL y aria-busy=false. Enter genera exactamente una solicitud de consulta y cero postbacks de formulario. Se observan seis POST de metodos de lectura de Gabinetes durante el recorrido, ningun POST bloqueado y cero errores JS/dialogos de la pagina del gabinete. No se conservan cuerpos HTTP, filas, cookies ni credenciales.

Arranque real: jQuery UI 1.12.1, bootstrapTable disponible, DocuArchiGabineteApp y PageRequestManager disponibles, una sola inclusion de general_code_java.js y ninguna referencia a jQuery UI 1.8/core legado. Se abre avanzada, pulsa Restaurar y cierra; el modal padre permanece visible. Restaurar deja el estado idle; no se afirma que preserve los resultados anteriores. Layout: viewport 1024x768 -> contenido 1022x518, iframe alto 718; 800x600 -> 798x313, iframe 550; 1280x900 -> 1278x650, iframe 850. Se verifican dimensiones positivas y altura dentro del marco; no acredita toda la accesibilidad o QA visual. La captura de consulta se revisa visualmente con las filas cubiertas por una mascara.

La ejecucion es asistida, no una E2E repetible ya incorporada a la plataforma. Intentos anteriores quedaron detenidos por permisos demasiado estrechos del arnes sobre consultas normales de autenticacion/contadores; se corrigieron en scripts privados. En la corrida positiva se reanudo el arnes y se abrio el grupo del menu mediante Playwright, conservando la misma sesion. Esa asistencia no cambia codigo de producto, respuestas de backend ni aserciones. 7.3 permanece pendiente hasta incorporar la navegacion correcta y el recorrido reproducible al runner existente.

Evidencia local excluida de Git: C:/Users/maum_/source/repos/_build/doc135-mercantil-real-20261216213538277/result.json y consulta-saneada.png. SHA-256 del resultado: cc9dc157b112ff45ad231e5fcb33b1df8405756cb4eab555182cb10cb47175a9. SHA-256 de la captura: fa367612cc676707cd0ddc9f605a542beff34d53899fdc5f42b76f5d941e3f40. El arnes privado run-doc135-mercantil-readonly.cjs tiene SHA-256 f3deea4286a3df040776a656a3666c959af05bb899f19ec721dfe55eac60f9da.

Limites: no se ejecuta postback HTTP de Gabinetes; Enter verifica su ausencia. No hay controles SELECT independientes, por lo que no se declara inmutabilidad SQL; inicio de sesion/latido mantienen sus registros habituales. No se prueban permisos negativos, otro usuario/gabinete, cursor/paginacion extensa, collation, edicion, eliminacion, exportacion, cargas, perdida de sesion ni regresion de consumidores. E01/E02/E03/E14 tienen evidencia parcial; 6.4 sigue abierta y el avance inicial permanece 20/38. Las restantes tareas y B-02/B-03 conservan su estado. Almacenamiento compartido, Web.config y DLL conservan sus hashes durante la prueba; secciones SII intactas. No se instala ni publica nada.

## Cierre de 6.4 en IIS LOCAL — undecima continuacion, 2026-12-16

Se completa 6.4 con alcance de HTML/ciclo de vida de Gabinetes: avance inicial 21/38. El usuario autoriza completar esta tarea y conserva el alcance LOCAL yadira.duque-abo/MERCANTIL. El intento final comienza 2026-12-16T22:16:47.029Z y termina 2026-12-16T22:16:59.385Z: 81 comprobaciones PASS, 6 consultas de Gabinetes, 10 postbacks de panel, cero solicitudes POST bloqueadas en el intento final, cero errores JavaScript y cero dialogos inesperados. Los intentos negativos y ajustes del arnes permanecen en el mismo resultado; blockedBeforeGuardCorrection=1 corresponde al formato del panel que el propio arnes rechazo antes de corregirse. No se convierte ese rechazo en un fallo del servidor.

Se reproducen dos defectos de producto antes de corregirlos. Los modales sin tabindex no reciben el foco y Bootstrap 4 elimina la proteccion de foco al cerrar la avanzada; se agregan tabindex=-1 y una restauracion local, idempotente, del foco y modal-open, reactivando la trampa de la instancia Bootstrap 4 existente. No actua si el padre ya se cerro. La ausencia del plugin tambien hacia que AutoZiseConsultaModal invocara table_reize_heigth y mostrara una alerta tecnica antes del mensaje publico; ahora conserva el layout y omite solo esa llamada si bootstrapTable no esta disponible. Los helpers compartidos, bibliotecas y almacenamiento no cambian. MainJS usa 20261216-doc135-6 y el empaquetador exige esa referencia; JSIndice conserva doc135-4 y consulta-gabinete-table doc135-6.

La prueba de postback llama al metodo publico beginAsyncPostBack para UpdatePaneliframe_consulta_documento, con evento/argumento vacios. El guardian del arnes solo admite ese POST sin evento de negocio, sin agregar botones ni handlers al servidor. Cada respuesta IIS es HTTP 200 y contiene el delta updatePanel real. Se observan initializeRequest/beginRequest/endRequest/Sys.Application.load, y se envuelven las funciones productivas de resize/progreso para contar delegando su ejecucion original; no se simulan eventos ni respuestas. En las cargas 1/3/10, todos los contadores son 1/3/10, hay cero errores, el elemento de postback queda nulo, se oculta progreso y permanece el foco en la busqueda. Enter despues de los diez ciclos envia una sola consulta.

Se revisan capturas saneadas de 1280x900, 1024x768 y 800x600, con filas cubiertas y dimensiones positivas dentro del marco; las barras de busqueda/acciones conservan el ajuste de linea existente y la tabla ancha mantiene desplazamiento horizontal. Para el negativo se bloquean temporalmente las URL de bootstrap-table mediante Network.setBlockedURLs de Chromium, se exige una recarga HTTP nueva y se comprueban cuatro recursos fallidos, plugin ausente, error publico de recarga, cero filas y acciones deshabilitadas. No se falsifica la consulta ASMX: el error ocurre al renderizar su respuesta real. Tras retirar el bloqueo y recargar, la consulta vuelve a Ready. El caso termina cerrando las ventanas de consulta, contrayendo el grupo Workflow y reabriendo MERCANTIL automaticamente por su enlace normal con otra consulta exitosa.

Suite conjunta: 47 pruebas PASS, cero fallos/skips; 328 comprobaciones VB/C# compiladas y 46 del lector independiente XLSX. Incluye las 44 anteriores mas dos casos Chromium de foco/resize ausente y el contrato del guardian del panel. El caso de foco usa markup/estilos de la pagina y Bootstrap reales, diez inicializaciones y tres aperturas/cierres, ademas de cierre del padre antes de la avanzada. La regresion de contratos compartidos y consumidores ajenos a DOCUARCHI sigue pasando; no se declara por ello completada la regresion integral de 6.5/E16 ni todos los escenarios de 7.3/7.4.

Runner incluido: tools/e2e/scripts/run-doc135-consulta-gabinete.cjs y tests/support/doc135-cabinet-readonly.cjs. Reutiliza los selectores/helper de autenticacion existentes; no guarda contraseñas, cookies, cuerpos HTTP o filas. Puede conservar la ventana ante un fallo y reanudar el modulo fijo de pruebas. La sesion de esta evidencia fue asistida inicialmente para diagnosticar el menu y el guardian; el ultimo caso comprueba su reapertura automatica. No acredita un login automatico con contraseña del entorno ni una corrida completa E01..E16 desde proceso nuevo. Instrucciones en tools/e2e/README.md.

Evidencia privada C:/Users/maum_/source/repos/_build/doc135-64-iis-2/: result.json SHA-256 8252ce8ed0912dbfb86bf1a029be87b4ba4e662af4f96916889c8ad96256311a; modulo de casos SHA-256 5257b957f4a62520cdf58db5d0ae9cd0afa36c3f2b896dbeafa83fa2fbabc740. Capturas layout-1280.png, layout-1024.png, layout-800.png y dependencia-ausente.png quedan excluidas de Git. Se preservan los fallos iniciales de foco/resize reproducidos; ninguna asercion se debilita para aceptar un dialogo tecnico.

Limites: la DLL preexistente 1093456ab596e27fa1505f28b06771d559f867a838ec833ac3f8d5e4b3c49b65 se conserva; no se instala el candidato completo. No se ejecutan guardados/eliminaciones documentales, exportaciones reales de este recorrido ni carga. Sin controles SELECT independientes no se afirma inmutabilidad SQL: autenticacion/latido mantienen su actividad habitual. B-02/B-03 y los escenarios pendientes de otros grupos continúan abiertos. ClassAlmacenamiento.vb y Web.config conservan sus hashes; secciones SII intactas.

## Autocomplete avanzado y presentacion — duodecima continuacion, 2026-12-16

Se completan 4.6..4.11 como ajuste autorizado a partir del video local Grabación 2026-12-16 173546-auto-complete.mp4 (37,47 s). La inspeccion visual encuentra escritura sin sugerencias visibles en Matrícula/NIT; no se atribuye al audio. La prueba negativa inicial reproduce la causa con las funciones productivas: el input programa sugerencias y el modal invalida inmediatamente su generacion; la respuesta actual se descarta. Se prueba el DOM/evento integrado, no solo la funcion de autocomplete aislada.

Cambios: generacion capturada despues del input delegado, listbox accesible local para avanzada, seleccion por teclado/raton sin consulta automatica y estados locales; general conserva datalist. Builder moderno con Igual/Contiene/Entre, Hasta condicional, datos de identificacion conservados como texto, fechas ISO, alias/estilos limitados al modal, campos de longitud 0/-1 sin excepcion y operadores acordes al tipo. La rama sin DocuArchiGabineteApp y los helpers compartidos conservan sus contratos. Contiene se implementa tambien en servidor mediante columnas textuales autorizadas y parametros. Cliente/opciones invalidan cache con doc135-8.

Se conservan reproducciones negativas de evento, formato datetime-local sin segundos y maxLength=-1. La prueba SQL mixta verifica tres parametros de filtro mas el de limite (cuatro), incluidos dos Int64; no se elimina el limite para aceptar el caso. La suite final consta de 55 pruebas PASS, cero fallos/skips: las 47 anteriores y ocho Chromium nuevas. 337 comprobaciones backend compiladas (nueve nuevas) y 46 del lector XLSX. Casos nuevos: invalidacion real, sugerencias/seleccion, payload/limpieza, estados y respuesta vieja, layout, DATETIME, metadatos y submenu que se abre al hover.

Prueba IIS LOCAL real autorizada con yadira.duque-abo/MERCANTIL: 20 comprobaciones PASS, tres consultas de listado, cero POST de formulario/panel, cero POST bloqueados, cero errores JS y cero dialogos inesperados. Sobre 26 campos se ven una sugerencia de Matrícula y cinco de NIT/Cedula; Enter/raton seleccionan sin lanzar busqueda. Buscar Contiene y Rango devuelve seis filas en cada caso. Limpiar vacia criterios y oculta Hasta. Layout real 1280x900: dos columnas/ancho 1026; 600x800: una/ancho 501. No se crean datos para forzar coincidencias. El login se realiza en la ventana sin guardar contraseña/cookies; las muestras del gabinete solo se conservan en memoria del arnes.

La sesion manual se conserva al corregir el arnes: primero se diagnostica el submenu que abre al hover y se cierra con clic adicional; despues se espera shown.bs.modal antes de escribir para que la animacion no quite el foco. Se reintenta el modulo fijo, conservando intentos fallidos en el resultado. No se modifican respuestas HTTP ni permisos para obtener el PASS. Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-advanced-iis/result.json, SHA-256 8191bb60bf046e915babd6d7936eb2b7c21818e5d78b7a9adaa720446722bfc1. Modulo de casos SHA-256 875c46c604d7be722c59a9370b63079927e741597cafb81f2559c1a6c7e03e48. Capturas controladas de presentacion (datos de prueba) en _build/doc135-advanced-preview; no son capturas de negocio ni E2E autenticada.

Al preparar la comprobacion LOCAL, el instalador encontro una DLL distinta de la base anterior 1093456a y se detuvo antes de copiarla. La DLL ya instalada 2d0a8aa06a187c5adbc437d6e6885e19cdeee48e14595331e9fde7ddccf72702 se conserva: una copia aislada pasa las 337 comprobaciones y luego se prueba esa version en IIS. No se atribuye su cambio a una persona/proceso sin evidencia y no se declara instalada la DLL candidata bit a bit. El candidato aislado de esta correccion se compila/empaqueta aparte y se renueva al commit final. ClassAlmacenamiento.vb y Web.config conservan sus hashes.

Alcance: ajuste implementado y contrastado en LOCAL, no cierre integral de DOC-135. Los escenarios de collation/SQL adverso reales, todos los tipos de cada gabinete, la matriz E01..E16, regresion transversal y rendimiento/piloto conservan sus pendientes. Los tests Chromium de componentes usan metadatos/transporte de consulta y plugin de tabla como fronteras declaradas; el arnes IIS usa backend real sin sustituciones. No se ejecutan endpoints de escritura documental, pero sin SELECT de control no se afirma inmutabilidad SQL de autenticacion/latido. Las secciones SII y el almacenamiento protegido no se modifican.
