# DOC-135 — Matriz de validacion y aceptacion

> Estado vigente 2026-12-21: cierre local del alcance probado aceptado por el usuario; [38-CierreDoc135.md](38-CierreDoc135.md). Las siete verificaciones integrales no ejecutadas se conservan en [37](37-VerificacionesFueraDelCierre.md) y la recuperacion SII aplazada en [36](36-RecuperacionSiiAplazada.md). Los cortes historicos no acreditan una nueva E2E integral, piloto/retorno productivo o despliegue.

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Niveles y estado

U: comportamiento compilado y JavaScript; I: ASMX/base reales; R: regresion transversal; E: navegador real; P: carga; B: build/paquete. Cada RQ tiene un caso positivo y al menos uno negativo en spec.md. Corte local 2026-12-15, segunda continuacion: U PASS (124 aserciones compiladas, 28 pruebas JS), build/paquete local PASS y cuatro contratos globales PASS. I/E/P y piloto siguen pendientes. La evidencia de [05](05-PruebasEvidencia.md) distingue pruebas de componentes con dobles de la aceptacion contra ambiente real; no modifica el estado BLOQUEADO de E01..E16.

## Integracion y regresion

| Area | Datos/casos | Asercion obligatoria |
| --- | --- | --- |
| Autorizacion | A permitido/B denegado, dos usuarios/grupos/pestanas, tabla/conexion manipuladas | Mismo origen autorizado listado/autocomplete; cero lectura/mutacion ajena y cero SQL sobre destino inyectado |
| SQL | OR y DBT 0/1 y fuera de filtro, apostrofes, intentos de inyeccion, %, _, Unicode | Parametros reales; DBT global; identificadores permitidos |
| Tipos | Texto con ceros, INT/DATE/DATETIME, nulos, extremos aislados e invertidos | Semantica explicita e inclusiva sin conversion accidental |
| Paginas | 0/1/50/51/5000/5001, duplicados de orden, NULL y ambas direcciones | Maximo 100 filas publicas; IDs sin repeticion/omision con dataset estable |
| Cursores | Manipulado/vencido, otro usuario/gabinete/filtro/orden/tamano | Rechazo seguro y reinicio sin ejecutar SQL no autorizado |
| UI | A/B, orden invertido, cerrar/reabrir, error/finally tardios, Enter/postback | Solo contexto vigente modifica estado; una accion por interaccion |
| Acciones | Seleccion tras cambios, cancelar/doble clic, 1/N y fallo parcial | Solo IDs autorizados; cero mutaciones en consultas/cancelar |
| Exportacion | Pagina/filtrados, limites de hoja, tipos, formulas, permiso/cuota/error | XLSX verificable, alcance correcto, memoria acotada, sin truncamiento oculto |
| Compartidos | Lista completa de consumidores y cargas dinamicas | API/defaults/envueltos anteriores y funciones vecinas conservados |

## E2E de interfaz

| ID | Recorrido | Decisiones | Aserciones de aceptacion | Estado |
| --- | --- | --- | --- | --- |
| E01 | Navegacion normal y permisos de gabinetes | D-01, D-10 | Abrir desde menu; A permitido/B denegado, sesion expirada; eludir UI no amplía acceso. | PARCIAL: menu y MERCANTIL permitido; negativos pendientes |
| E02 | General con resultados y vacio | D-02, D-03, D-11 | Contiene/Exacto/Prefijo visibles, apostrofes/acento/%/_, vacio y error se distinguen; no DBT fuera de filtro. | PARCIAL: Contiene 510323, 6 filas; resto pendiente |
| E03 | Avanzada y restaurar | D-03 | Texto, entero, fechas, solo-desde/solo-hasta/ambos, invalido y restablecer controles. | PARCIAL LOCAL: avanzada Igual/Contiene/Rango y limpiar PASS; matriz de tipos completa pendiente |
| E04 | Autocomplete 1/3/10 reaperturas | D-06 | Escritura rapida, borrar, seleccionar, cerrar; una suscripcion, limites y ausencia de respuesta antigua. | PARCIAL LOCAL: Matrícula/NIT positivos y 1/3/10 en componentes; resto de matriz pendiente |
| E05 | Carrera A→B y cerrar/reabrir | D-05 | Retrasar respuesta real del endpoint en laboratorio; A no pinta en B ni modal nuevo. | BLOQUEADO B-01 |
| E06 | Orden invertido y error tardio | D-05, D-11 | Ultima consulta gana; finally viejo no oculta spinner nuevo ni muestra error antiguo. | BLOQUEADO B-01 |
| E07 | Paginacion completa de conjunto estable | D-04 | 0/1/50/51/5000/5001 coincidencias, primer/intermedio/ultimo, ID unico y sin omisiones. | BLOQUEADO B-01 |
| E08 | Orden, nulos y cursor | D-04 | Asc/desc, empates, NULL, tamano, vencimiento y reuso ajeno; reinicio de contexto. | BLOQUEADO B-01 |
| E09 | Seleccion y acciones antiguas | D-05, D-07 | Cambio de pagina/filtro/gabinete limpia; handler conservado no dispara ninguna accion. | BLOQUEADO B-01 |
| E10 | Visor, versiones y detalle | D-08 | Documento/gabinete correcto antes/despues de paginar; iframe/URL y ausencia de ReferenceError. | BLOQUEADO B-01 |
| E11 | Indexacion individual/lote en fixtures | D-07 | Confirmar/cancelar/doble clic, denegado/fallo parcial; valores y auditoria esperados por ID. | BLOQUEADO B-01 |
| E12 | Eliminacion individual/lote en fixtures | D-07 | Confirmar/cancelar/doble clic/ID ajeno/fallo parcial; cero efectos extra y controles SELECT. | BLOQUEADO B-01 |
| E13 | Exportacion de pagina y filtrados | D-09 | Descargar y leer XLSX; alcance, columnas, tipos, filas, partes y error/permiso. | BLOQUEADO B-01 |
| E14 | HTML y ciclo de vida | D-10 | Enter, postback parcial, resize, foco, modales y fallo externo; consola/red y spinner. | PASS LOCAL 6.4: 81 comprobaciones; alcance/limites en 05 |
| E15 | Red, timeout y sesion | D-11 | Fallos controlados del backend/red, cancelacion y reintento permitido, sin mensajes sensibles ni solicitudes mutantes. | BLOQUEADO B-01 |
| E16 | Regresion de consumidores afectados | D-10, D-13 | Workflow/Radicacion/Produccion/Migracion/Publico y cada pagina afectada por helper modificado. | BLOQUEADO B-01 |

E11/E12 solo sobre fixtures descartables autorizadas, con estado/documentos/auditoria antes y despues, sin usar datos productivos. Navegacion/setup se controla por separado. Para consultas, cero cambios de negocio; telemetria tecnica autorizada se distingue de mutaciones de documentos. La expectativa de red se instrumenta sin guardar cookies, tokens ni respuestas completas con datos personales. Las carreras pueden inducirse en laboratorio retrasando respuestas del recorrido real, sin reemplazar el endpoint final por un DTO falso.

## Escala y presupuestos

P-01: 4,5 millones de filas sinteticas/anonimizadas con anchura, collation, distribucion y selectividad representativas; varias coincidencias por columna y terminos frecuentes/raros/inexistentes. Comparar igualdad, prefijo, subcadena y rangos, primeras/paginas profundas, exportacion y autocomplete. Registrar servidor, version/motor/indices/planes, recursos, red y SHA candidato. No usar EXPLAIN ANALYZE si el objetivo no lo soporta.

P-02: perfil propuesto para acordar antes de ejecutar: 1/5/10 sesiones, escalones de 5 minutos tras calentamiento y peticiones simultaneas de la misma sesion. Limite de seguridad inicial: detener al superar 1% de errores inesperados en una ventana de un minuto o limites de recursos definidos para el ambiente. La prueba no se ejecuta sin capacidad/ventana autorizadas.

P-03: propuesta de objetivos, sin aprobacion operativa implicita: p95 de pagina <= 2 s para criterios indexables, autocomplete <= 1 s y primera consulta Contiene <= 5 s; tasa de errores inesperados < 1%, cero violaciones de autorizacion y ningun empeoramiento funcional. SQL de abandono propuesto 10 s y cliente 15 s; estos no son SLO. Antes de carga, ratificar o sustituir objetivos por perfil, incluir bytes/respuesta, memoria IIS/DB, conexiones y presupuesto de exportacion. Sin esa ratificacion B-02 no se resuelve ni se declara PASS por elegir limites despues de observar tiempos.

P-04: medir p50/p95, throughput, errores, filas devueltas/examinadas cuando sea observable, bytes, conexiones, CPU/memoria y tiempos de espera/SQL/serializacion/render. Separar cache fria/caliente cuando aplique. Ninguna regresion de pagina o subcadena queda escondida por promediar modos distintos. Si la subcadena no cumple, registrar FAIL y resolver por arquitectura/indice compatible antes de cerrar; paginar por si solo no resuelve su coste.

## Bloqueos operativos

La continuacion no ejecuto HTTP, SQL, login, despliegue ni carga. La peticion de continuar autoriza implementacion y pruebas locales; no identifica por si misma ambiente/cuentas/fixtures ni resuelve los alcances externos de esta tabla. No trasladar autorizaciones de otros tickets.

| ID | Alcance bloqueado | Insumo concreto para resolverlo |
| --- | --- | --- |
| B-01 | I mutante, E01..E16 y QA autenticada | URL/alias ambiente, candidato desplegado, cuentas con permisos diferenciados, gabinetes y fixtures autorizados, ventana y limpieza |
| B-02 | Certificar rendimiento y exportacion grande | Metadatos/planes destino, dataset representativo >=4,5 millones, recursos/cuotas, presupuesto numerico aprobado y perfil/concurrencia/ventana |
| B-03 | DDL, publicacion compartida y piloto | Destino y alcance autorizados, paquete/hashes, scripts revisados y reversa |

Estos bloqueos no son marcadores vacios de diseño: son las condiciones observables para ejecutar operaciones externas. La aprobacion del refinamiento no los elimina. Mantener resultados por candidato/fecha; ningun caso BLOQUEADO/NO EJECUTADO se transforma en aprobado por documentarlo.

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

## Corte IIS LOCAL de lectura, 2026-12-16

La autorizacion expresa yadira.duque-abo/MERCANTIL habilita exclusivamente navegacion y consulta en IIS LOCAL. La corrida asistida doc135-mercantil-real-20261216213538277 pasa 14 comprobaciones: menu normal, arranque sin duplicados, consulta real Contiene 510323 (6 filas/36 columnas), Enter con una solicitud y cero postback, avanzada restaurar/cerrar y layout en tres tamanos. Sin errores JS ni solicitudes bloqueadas. El detalle, huellas y limites estan en 05-PruebasEvidencia.

E01/E02/E03/E14 cambian de bloqueo total a evidencia parcial; no se declaran PASS completos. El resto de E01..E16, SELECT de control, escenarios negativos, postback real y regresion permanecen pendientes. 6.4 y 7.3 siguen abiertas; avance inicial 20/38. Se usan fuentes del checkout con la DLL preexistente conservada, no una instalacion del candidato completo. La autorizacion local de lectura no habilita mutaciones, exportaciones, despliegue o carga.

## Cierre local de E14 / tarea 6.4, 2026-12-16

81 comprobaciones PASS sobre IIS LOCAL autorizado: 10 postbacks parciales con delta HTTP real, ciclo/foco/progreso 1/3/10 sin duplicacion, Enter unico, modales, tres viewports, bloqueo real de recursos de tabla con mensaje publico y recuperacion por recarga, y reapertura por menu contraido. Suite conjunta 47 PASS (328 backend y 46 lector XLSX). Avance inicial 21/38.

La evidencia incluye dos defectos de foco/resize reproducidos y corregidos solo en Gabinetes. E14 se acredita para 6.4 en este ambiente con DLL preexistente conservada. No extiende el PASS a autorizacion negativa, escritura, todos los consumidores ni E01..E16 completos; 6.5, 7.2/7.3/7.4 y carga/piloto conservan sus pendientes. Evidencia, comandos y huellas en 05-PruebasEvidencia y tools/e2e/README.md.

## Avanzada/autocomplete corregidos, 2026-12-16

4.6..4.11 completadas. Ocho casos Chromium nuevos mas 47 anteriores, 337 comprobaciones backend y 46 lector XLSX. IIS LOCAL real: 20 comprobaciones, sugerencias positivas de Matrícula/NIT, seleccion sin postback, Contiene/Rango con seis filas, limpiar y grid de dos/una columna. E03/E04 cuentan con ese subconjunto real; no se elevan todos sus negativos ni toda la matriz a PASS. E14 conserva el cierre anterior de 6.4.

El video y sus regresiones se registran en 05. Sigue pendiente 6.3/6.5/7.x/8.x/9.x segun cada tarea; no se acredita carga de 4,5 millones ni despliegue de produccion. La DLL LOCAL encontrada fue verificada y conservada; el instalador no escribio. No se cambia almacenamiento, esquema, datos documentales o Web.config.


## Integracion responsive de la interfaz — 2026-12-17

Mapa de cobertura de la maqueta a producto (14.1). Los grupos de las 130 aserciones del HTML se tratan como referencia; sus simulaciones no son el oraculo de datos/SQL. General conserva 1..256 caracteres y autocomplete 4..256; los campos vienen de metadatos y los modales productivos conservan Bootstrap.

| Implementacion / grupo de maqueta | Caso y nivel productivo disponible | Estado de aceptacion ampliada |
| --- | --- | --- |
| 13.1..13.4: detalle/capas, cierres repetidos, foco, valores | lifecycle.browser: fallo previo, clic/hit testing, Tab, 10 ciclos, contexto obsoleto y texto seguro; Chrome/IIS: 10 ciclos y movil, cero HTTP de detalle | Detalle 14.7 PASS con este alcance |
| 13.5: campo/modo/valor, Enter y boton Buscar | UI/advanced.browser preservan DTO; lifecycle acepta 1..3 sin sugerencias; Chrome/IIS Enter/clic una consulta sin postback | 14.2 parcial: matriz de tipos/limites y controles de resultado completos pendientes |
| 13.6: alturas, scroll y controles alcanzables | CSS/Bootstrap reales: resize sin biblioteca no alerta; avanzada en 320x568; Chrome/IIS sin overflow horizontal del iframe | 14.8 parcial: zoom, orientacion y alto externo pendientes |
| 13.7..13.8: tarjetas y orden movil | Bootstrap Table 1.23.1 real, 10 cambios de ancho sin HTTP/perdida de seleccion; orden movil una consulta y cursor inicial | 14.5 parcial: conjuntos 0/1/50/51 y keyset reales conservan su nivel pendiente |
| 13.9: Ver/Detalle/Mas acciones | Formatter real, menu portado con teclado y limpieza; pruebas previas de visor/versiones con JS/Bootstrap y transporte declarado | 14.9..14.10: lectura autenticada completa de visor/versiones pendiente |
| 13.10: seleccion de pagina, resumen y disponibilidad | Plugin real: individual/toda pagina/limpiar/resize/orden; Chrome/IIS individual/toda pagina/limpiar | 14.6 parcial: matriz completa de pagina/contexto/accion pendiente |
| 13.11: exportacion de pagina y filtrados | UI y XLSX/lector reales de pagina, 46 comprobaciones; controles del menu visibles en Chrome/IIS sin descarga | 14.13..14.14: descarga autorizada IIS y control de datos pendientes |
| 13.12: avanzada, operadores y sugerencias | Nueve pruebas advanced.browser, metadatos/tipos y estados; Chrome/IIS sugerencias reales Matricula/NIT, Contiene/rango con coincidencias | 14.3..14.4 parciales: no todos los campos/gabinetes/casos negativos IIS |
| 13.13: carga/vacio/error/respuestas anteriores | Suite UI productiva conserva cancelacion/error/finally antiguo, dependencia ausente y error publico | 14.15 parcial: inyecciones acotadas y sesion/permiso reales pendientes |
| Confirmaciones, guardado/eliminacion del recorrido de maqueta | Componentes productivos prueban cancelar/doble clic/lease/fallo parcial; E2E actual solo selecciona | 14.11..14.12 pendientes de fixture y alcance de escritura propios |
| Compatibilidad y evidencia del recorrido completo | Cuatro contratos globales, hashes compartidos intactos, suite conjunta 61 y Chrome/IIS 64; assets JS servidos verificados | 14.16..14.18 no equivalen a regresion integral/piloto/escala; observaciones SII previas separadas |

La implementacion de 13.1..13.13 se completa con evidencia de componentes y del recorrido de lectura descrito en 05. 13.14..13.18 siguen abiertos como puertas vinculadas al grupo 14; no se completan al implementar parcialmente sus pruebas. Se completan 14.1 (este mapa) y 14.7 (detalle), manteniendo el resto de la aceptacion ampliada pendiente y sus niveles parciales identificados. Las pruebas de maqueta no se suman a las 61 de producto ni a las 64 de IIS para fabricar una sola corrida.

Reproduccion local de la suite: node --test tests/doc135-consulta-gabinete.behavior.test.cjs tests/doc135-consulta-gabinete-ui.test.cjs tests/bootstrap-table-global-contract.test.cjs tests/doc135-gabinete-lifecycle.browser.test.cjs tools/e2e/tests/doc135-consulta-gabinete-runner.test.cjs tests/doc135-advanced-search.browser.test.cjs. Las dependencias de test 1.23.1 se cachean bajo .tmp/doc135-dependencies o DOC135_TABLE_ASSET_DIR y se comprueba SHA; DOC135_UI_EVIDENCE_DIR dirige capturas con datos ficticios a una ubicacion privada. E2E de lectura: mismo runner con DOC135_E2E_RESPONSIVE_ONLY=1 y DOC135_E2E_OUTPUT propio; no reutilizar la evidencia final como nueva ejecucion.


## Corte adicional de regresion — 2026-12-17

Este corte actualiza el mapa anterior sin sumar ejecuciones distintas como una sola corrida: 65 pruebas productivas PASS y 65 comprobaciones Chrome/IIS de lectura. 14.5 y 14.6 PASS para la interfaz y sus fronteras de componente; no certifican keyset/escala ni mutaciones.

| Caso | Evidencia adicional | Estado restante |
| --- | --- | --- |
| 14.2 general | IIS Exacto/Prefijo/Contiene, 1/3/4/256, vacio, Unicode/comillas/ceros, sin coincidencias, una solicitud | Parcial: matriz completa de controles/datos independientes y exceso por UI |
| 14.5 listado/orden/pagina | Plugin real con 0/1/50/51; IIS paginas 50/100, Inicio/Anterior/Siguiente, ASC/DESC movil y diez anchos sin HTTP | PASS de interfaz; keyset MySQL/5001 queda fuera |
| 14.6 seleccion/acciones | Plugin real, lease/contexto/cancelar/doble clic y limpieza al cargar/filtrar/navegar/ordenar; IIS 100 seleccionados preservados por resize | PASS de interfaz; guardados/eliminacion continuan en 14.11/14.12 |
| 14.8 responsive | Anchos IIS 320/360/390/600/680/768/800/1024/1280/1440; sin overflow horizontal | Parcial: zoom/orientacion/alto del iframe y pantallas completas |
| 14.9/14.10 visor/versiones | Llamadas reales limitadas al gabinete/IDs de la pagina; abrir/cerrar, visor movil; componentes rechazan respuesta antigua | Parcial: extremos restantes y controles independientes |
| 14.11 indice | Campos reales visibles; cancelar sin guardar | Parcial: positivos mutantes con fixture autorizada |
| 14.15 error/recuperacion | Cuatro errores de transporte controlados en Chromium real, referencia retenida al pulsar Enter, filas/seleccion limpias y reconsulta | Parcial: negativos de seguridad/dependencia reales pendientes |
| 14.16..14.18 entrega | Hashes protegidos y JS servidos coinciden, candidato 202 archivos; menu de IIS requirio resume antes del unico intento documental | Parcial: consumidores vecinos, matrices completas y aceptacion integral |

Detalle de hashes, limites, capturas saneadas y ejecuciones asistidas en 05. Los restantes estados de 14.3/14.4/14.7/14.12..14.14 y las secciones SII conservan su alcance anterior.


## Corte de consulta general y ventanas hijas — 2026-12-17

| Tarea | Prueba y oraculo | Estado |
| --- | --- | --- |
| 14.2 | Controles productivos Enter/Buscar y DTO/literales/limite nativo en Chromium; vacio/exceso validados en backend compilado; filas por modos contrastadas en IIS autorizado | PASS de interfaz; no es control SQL independiente |
| 14.9 | Fila/ID/DBT/firma, una llamada y URL existente en IIS, tres ciclos adicionales escritorio/movil; contexto/visor tardio y padre invalidado en componentes | PASS; cerrar retorna a Ver y conserva scroll/foco de consulta |
| 14.10 | Clase y helpers reales de Versiones con transporte controlado, teclado/raton en tabla/tarjeta, sin seleccion accidental y metadatos antiguos rechazados; tres ciclos adicionales con backend IIS | PASS; cerrar retorna al boton Mas visible sin modificar Versiones compartido |
| 14.11 | Indice individual movil abre/cancela, mantiene consulta y restituye foco/scroll en IIS | Parcial; positivos mutantes bloqueados por fixture/alcance |
| 14.17/14.18 | 69 pruebas PASS y 102 comprobaciones IIS en ultimo intento; 6 intentos documentales y menu reanudado quedan registrados | Parcial: no es corrida integral ni desatendida; limites en 05 |

El fixture de lifecycle respeta que las ventanas estaticas son hermanas de parent_workflow y Versiones es dinamico dentro del contenedor. Las cifras de las corridas anteriores se conservan como historico, no se suman a esta. 14.3/14.4/14.8/14.12..14.16 y padres 13.14..13.18 mantienen los pendientes que les corresponden. Sin cambios en almacenamiento/configuracion/componentes compartidos ni publicacion.


## Corte de avanzada y autocomplete — 2026-12-17

| Tarea/caso | Nivel y resultado | Alcance |
| --- | --- | --- |
| 14.3 metadatos/campos | IIS: 26 configurados, 26 etiquetas/tipos/operadores y 26 consultas de igualdad; Contiene/Rango con coincidencias | PASS LOCAL/MERCANTIL, backend real; sin controles sinteticos como oraculo de esos 26 |
| 14.3 tipos/limites adicionales | Componentes: selectores/textarea/alias/deshabilitados, cero/literales, limpiar/operador, DATETIME con segundos/extremos; backend compilado rechaza rango invertido | PASS por nivel; no hay selectores configurados en el gabinete IIS y no se prueban cascadas ajenas |
| 14.4 ciclo/solicitudes | IIS y Chromium: diez reaperturas sin duplicados, menos de cuatro sin solicitud, una por termino, maximo 15 unicos, seleccionar no consulta | PASS, datos reales en IIS y transporte declarado en componentes |
| 14.4 teclado/estados | Componente: ArrowUp corregida, Enter/raton, Escape/Tab/blur, buscando/vacio/error y respuesta antigua; reloj virtual 299/300 ms | PASS; no convierte errores controlados en negativos de permisos IIS |
| 14.4 general | Datalist real/contrato change entrega una vez y limpia; wiring Enter/Buscar de 14.2 permanece | PASS del contrato; popup nativo externo no automatizado |

74 pruebas productivas PASS y 223 comprobaciones de lectura en el ultimo intento IIS, un intento de menu y un intento documental. Son niveles separados. 14.3/14.4 se completan; 13.14 sigue pendiente de 14.15 y no se alteran los restantes gates. Los hashes, limites y comandos estan en 05 y tools/e2e/README.md.


## Responsive dentro de iframe — corte previo al zoom, 2026-12-17

| Caso 14.8 | Resultado/evidencia | Estado |
| --- | --- | --- |
| Diez anchos y dos horizontales en iframe | 76 pruebas de suite; snapshot IIS 414 checks, controles/menus/detalle/avanzada alcanzables, filas/seleccion conservadas, una consulta inicial | Verificado en ese corte |
| Scroll, textos largos y tactil | Componente con altura fija del iframe, sugerencias y detalle reales, hasTouch/tap; transportes declarados | PASS de componente |
| Escape de menus | Reproduccion de cierre accidental, correccion solo en QueryTable local, hit testing y retorno en componente/IIS | Verificado, sin ejecutar exportacion/eliminacion |
| Zoom nativo 200 % | WAITING_MANUAL_ZOOM; atajos sin efecto y sondeo nativo sin accion compatible; arnes exige lectura CDP real | NOT_EXECUTED; 14.8 sigue abierta |

El snapshot previo al zoom es inmutable; result.json activo puede cambiar. No se convierte este corte en aceptacion integral ni se suman corridas antiguas como una sola. Detalle, fuentes servidas y limites en 05.


## Recuperacion de interfaz por HTTP — 2026-12-17

Este corte actualiza el estado anterior de 14.15; los cortes anteriores conservan su alcance historico.

| Tarea/caso | Evidencia y frontera | Estado |
| --- | --- | --- |
| 14.15 vacio/red/sesion/permiso/respuesta invalida | Controles y cliente/estado/tabla reales, fetch nativo a loopback: vacio, 401/302/403/503/JSON/error con referencia; red abortada en ruta exacta | PASS de interfaz; ningun fallo provocado en IIS |
| 14.15 timeout | Reloj virtual 14999/15000 ms, fetch real cancelado, carga terminada y reconsulta exitosa | PASS de componente; no mide latencia real |
| 14.15 contexto/dependencia | Lectura antigua no sustituye exito nuevo; plugin retirado/restaurado solo en fixture; sin filas operables y recuperacion | PASS de componente |
| 13.14 regresion de consulta/autocomplete | 14.2/14.3/14.4 ya verificadas; cobertura anterior de DTO/literales/limites/diez ciclos y nueva recuperacion HTTP | PASS en los niveles declarados |
| Autenticacion/autorizacion negativas reales | No se expiran sesiones ni cambian permisos/configuracion del IIS | NO EJECUTADO; fuera del PASS de interfaz, pendiente de aceptacion integral |
| 14.8 y 14.11..14.14/14.16..14.18 | Zoom nativo pendiente; sin nuevas fixtures de escritura/exportacion/consumidores ni nueva corrida autenticada | Permanecen abiertas |

Suite conjunta: 80 PASS, cero omitidas, 337 comprobaciones backend y 46 del lector XLSX. No se suma este resultado al snapshot IIS anterior como si fuera una sola corrida. Codigo productivo y componentes compartidos sin cambios en este corte. Comando, evidencia privada y limites en 05.


## Corte de pruebas autorizadas con efectos — 2026-12-17

| Tarea | Resultado comprobado | Estado restante |
| --- | --- | --- |
| 14.11 indice | Tres documentos actualizados, individual/lote, una solicitud por ID, cancelar sin POST, lista sincronizada y reconsulta persistida; currentTarget/catch corregidos con regresion roja/verde | PARCIAL: falta control SELECT independiente y matriz ampliada con efectos |
| 14.12 eliminar | Cancelar fila/lote no envia; propietario ADMIN rechaza un intento de yadira y conserva fila; reconsulta mantiene los cuatro | PARCIAL: positiva individual/lote espera login del propietario; no se alteran permisos |
| 14.13 pagina actual | IIS tabla/tarjeta, dos archivos 50x31 de paginas distintas; lector independiente compara 3100 celdas, encabezados y tipos recibidos | PASS; extremos sinteticos/literales se conservan en suite |
| 14.14 filtrados | IIS: 2122 filas frente a 50 actuales; prepare/status/HEAD/descarga reales; lector compara primeras 100 filas/3100 celdas y todos los recuentos/encabezados; sin formulas | PASS de interfaz; negativos declarados de componente, sin certificar escala |
| Regresion/candidato | 82 pruebas PASS sin omitir; 337 backend/46 XLSX, 202 archivos aislados; protected files intactos | PASS local; sin instalar DLL |
| 14.8/14.16..14.18 | Zoom nativo, consumidores vecinos, aceptacion integral y controles independientes pendientes | ABIERTAS; 414 checks antiguos no son una nueva corrida |

Las escrituras son tres actualizaciones y una eliminacion rechazada por negocio. No se confunden las cuatro solicitudes con cuatro mutaciones. No hay eliminacion positiva por inferencia ni controles SQL independientes. Detalle y evidencia privada en 05.


## Cuenta villavicencio — revision de permisos y seleccion, 2026-12-17

| Comprobacion | Evidencia real | Estado |
| --- | --- | --- |
| Cuenta/ambiente/gabinete | Login manual con cuenta enviada verificada; LOCAL/WORKFLOW REGISTRO/MERCANTIL | PASS de acceso |
| Permisos efectivos | Consulta, actualizacion y eliminacion=1; master eliminacion=0 por servicio existente | PASS de lectura de permisos; no omite regla de propietario |
| Busqueda por usuario como texto | 25 coincidencias, todas en RAZONSOCIAL; USER ausente en la proyeccion | No prueba propiedad ni ausencia de documentos propios |
| Seleccion de documentos propios | SELECT de control ID/USER/DBT preparado para LOCAL; resultado pendiente | BLOQUEADO por IDs no confirmados |
| 14.12 eliminacion positiva | Cero solicitudes mutantes nuevas con villavicencio; mantiene cancelaciones/rechazo previos de yadira | PARCIAL; positiva individual/lote pendiente |

Seis comprobaciones de esta lectura, sin errores JS/dialogos/solicitudes bloqueadas. Este corte no modifica producto ni acredita otra corrida de las 82 pruebas. Detalle, consulta y evidencia privada en 05.


## 14.12 — eliminacion verificada con documentos propios, 2026-12-17

Este corte actualiza el pendiente anterior; los resultados historicos se conservan.

| Caso | Evidencia y oraculo | Resultado |
| --- | --- | --- |
| Cancelar individual/seleccion multiple | UI real con villavicencio y documentos propios; contador de solicitudes no aumenta | PASS |
| Individual 9778 | Un POST, HTTP 200/AppError=YES, fila retirada del estado y nueva consulta confirma ausencia | PASS |
| Seleccion 9779/9780 | Dos POST distintos desde tarjetas de 390 px, dos respuestas YES; nueva consulta sin ambos | PASS |
| Documentos de comparacion | 9781/9782/9783 permanecen, valores de las columnas SQL autorizadas iguales antes/despues | PASS dentro de ese rango; no afirma inmutabilidad global SQL |
| Rechazos de negocio | Propietario ADMIN en corte anterior de yadira; radicado de 9773 con villavicencio, preservacion por reconsulta y cero reenvios | Verificados; sobres ASMX HTTP 200 |
| Doble clic/contexto/fallo parcial | Prueba productiva existente con frontera de servicio declarada, ejecutada de nuevo | PASS de componente |
| Preparacion y sesion | Caducidad/menu fallido, tres POST bloqueados/un error JS/un dialogo previos; login manual y delta cero durante eliminacion | Conservado como preparacion asistida; no se oculta el fallo |

14.12 queda completa para la interfaz en estos niveles. Veinte comprobaciones del conductor, incluidas la inicial de preparacion; no se suman con corridas anteriores. Cuatro pruebas privadas de politica son una evidencia separada. 14.11/14.8/14.16..14.18 conservan pendientes; no se acredita escala, revocacion de permisos de otros usuarios, verificacion fisica o control SQL independiente global. Detalle en 05.


## Cierre responsive con zoom nativo — 2026-12-17

Este corte sustituye el estado pendiente de zoom; los cortes historicos no se reescriben.

| Tarea/control | Nivel y evidencia | Resultado |
| --- | --- | --- |
| 14.8 doce medidas | Chrome/IIS LOCAL, villavicencio/MERCANTIL, instancia real de tabla dentro del iframe; controles/menus/avanzada/detalle/paginador alcanzables y filas/seleccion conservadas | PASS |
| 14.8 zoom 200 % | CDP informa zoom=2; limites del padre usan viewport CSS real, no viewport emulado; mismo ejercicio, controles por scroll/hit testing/clic | PASS; 471 comprobaciones del recorrido completo, no 471 casos independientes |
| Capturas nativas | Capturas de locator recortadas complementadas con pagina completa saneada en un recorrido separado, una consulta y cierre real del detalle | PASS visual acotado; no se suma al contador 471 |
| Efectos del recorrido responsive | Una consulta, cero POST de panel/bloqueos/errores JS/dialogos; sin guardados, eliminaciones ni exportaciones | PASS de lectura |
| Contratos compartidos y runner | Cuatro tests globales y tres del arnes, cero omitidos; seis assets servidos iguales al checkout; nueve archivos protegidos intactos | 7 PASS; no sustituye E2E de consumidores vecinos |
| 14.11 indices | Guardados/reconsulta/exportacion previos positivos; SELECT independiente de tres descripciones aun pendiente | PARCIAL, sin repetir escrituras |
| 14.16 consumidores | Inventario 3/13/14 y siete de Versiones; solo Gabinetes cargado en la sesion inspeccionada | PARCIAL; recorridos vecinos NO EJECUTADOS, sin inferir falta de permisos |
| 13.15..13.18/14.17..14.18 | Dependen del control SQL y regresion vecina/aceptacion consolidada | ABIERTAS |

El PASS responsive usa result-final.json/served-proof.json de _build/doc135-final-checks/zoom-iis; el complemento visual usa zoom-visual-v2. Los 414 checks previos permanecen historicos. La suite previa de 82/337 backend/46 XLSX no se suma ni se presenta como reejecutada. Detalle, hashes, alcance y fronteras en 05.


## Cierre del control SQL de indices — 2026-12-17

| Tarea | Evidencia adicional y cobertura conservada | Estado actual |
| --- | --- | --- |
| 14.11 indices | SELECT independiente aportado por el usuario: ID/DESCRIPCION de 5001/5002/5003 coincide exactamente, tres de tres; corroboracion de la edicion individual/seleccion y reconsulta/exportacion previas. Cancelacion, doble clic, contexto y fallo parcial mantienen los niveles documentados de IIS/componente | PASS |
| 13.15 lista/detalle/acciones | 14.5..14.14 completas en los niveles acreditados, incluido zoom nativo 200 %, edicion, eliminacion y exportacion; sin convertirlas en una unica corrida desatendida | PASS |
| 14.16/13.16 consumidores vecinos | Contratos/hashes previos positivos; recorridos vecinos siguen sin ejecutar | PARCIAL, tareas abiertas |
| 14.17..14.18/13.17..13.18 | Aceptacion integral y consolidacion dependientes de consumidores vecinos | ABIERTAS |

El control se recibe en la conversacion; el agente compara los tres valores y no ejecuta SQL ni repite escrituras. index-sql-control.json conserva la evidencia privada. No se suman nuevas pruebas a los contadores anteriores. Los estados historicos de SELECT pendiente quedan actualizados por este corte. Detalle en 05.

## SQL-PREFIJO-32-01: laboratorio de 7,1 millones (2026-12-18)

| Alcance | Resultado de este corte | Estado |
|---|---|---|
| 16.4 prefijo entero hasta 32 bits, con formato fisico conocido | Build/783 checks compilados y 240 oraculos MySQL; rangos tipados, DBT, orden y fallback; SQL de clases reales | PASS localizado |
| Comparacion SQL Docker | 41 ejecuciones; 9913 timeout -> 1,647 ms; 5103 alrededor de 1,1 s; once indices y mismos 7.100.000 registros | Evidencia local, no SLA productivo |
| Contiene y autocomplete | Agotan el limite SQL 10 s en los casos medidos; quitar CAST no basta | 8.4/16.3 abiertas |
| 6.3/16.6/16.7 y 8.1/8.3 completas | Sin servidor/version/distribucion productiva homologados, carga concurrente ni recorrido IIS/Session | Pendientes |

Metodo, datos y limites en 11-MedicionSQLDocker.md; no se sustituyen las evidencias anteriores ni las tareas integrales pendientes.

## SQL-CONTAINS-COVER-01 (2026-12-18)

| Alcance | Evidencia | Estado |
|---|---|---|
| 16.2 y 16.24 campo vigente | 45 JS/UI, JSON real de QueryClient y cancelacion/listeners | PASS componente |
| 16.19..16.22 planes/budget/timeout | 811 checks compilados, 134 pares MySQL y referencias grandes | PASS localizado |
| 16.23 medicion | 7,1 M sinteticos, EXPLAIN real, digests, errores conservados y tres muestras por caso exitoso | PASS de medicion local |
| 8.4 Todos/Contiene | Timeout alrededor de 10,7 s; tampoco se certifica estabilidad numerica tras fallo | ABIERTA |
| 16.3/16.6/16.7, 6.3/8.1/8.3 completos | Sin rediseño por modo/cache, IIS/Session o perfil productivo homologado | ABIERTAS |

Informe 13 y flujo 14 actualizan el comportamiento final de consulta/autocomplete. 11/12 permanecen historicos. No se alteran los estados de SII/recuperacion ni la aceptacion integral.

## SQL-SESSION-DIAG-01 (2026-12-18)

| Alcance | Resultado | Estado |
|---|---|---|
| 16.25 diagnostico posterior | Secuencia reproducida con/sin pooling; etiquetas/EXPLAIN y Key_reads, sin KILL ni SQL privado | PASS de diagnostico local |
| 16.26 orientacion | Hint y aria-describedby; controles/seleccion/DTO conservados | PASS localizado con regresiones UI |
| 16.27 IIS aislado | Seis pares, misma/distinta sesion; serializacion visible y servidor distinto de HTTP | PASS de fixture, no permisos reales |
| 16.28 cache temporal | Dos secuencias a 768 MiB, fria/caliente separadas y restauracion verificada a 256 MiB | PASS de experimento, no despliegue |
| 16.29 documentacion | Informe 15, flujo 14 actualizado y tareas amplias conservadas | PASS localizado |
| 16.7 / 8.4 | Sin adaptador productivo de lectura ReadOnly ni solucion global de Todos | ABIERTAS |

No cerrar 6.3 completa o SLA de produccion por una fixture de autorizacion pre-resuelta.

## SQL-READONLY-01 (2026-12-18)

| Alcance | Evidencia | Estado |
|---|---|---|
| 16.7/16.30..16.32 | Inventario sin escrituras Session, handler ReadOnly y transporte localizado; 852 backend/46 UI | PASS localizado |
| 16.33 | IIS con autorizacion/helpers reales sobre fixture sintetica: 51 checks/22 casos/5 pares, permisos y cursores; escritor previo respetado | PASS integracion sintetica |
| 16.34/16.35 | Informe16/flujo14 y empaquetador con ASHX/DLL/assets compatibles | Entrega local, no despliegue |
| 8.4 / SSO/proveedor destino/carga/consumidores vecinos | SQL Todos sigue fallando; sin homologacion productiva o E2E con cuentas reales | ABIERTAS |

El cierre de la adaptacion localizada no cierra 6.3/16.6 completos ni los gates integrales del DOC.


Regresion local ampliada 2026-12-18: 954 comprobaciones en seis recorridos aceptados, ambas exportaciones (6 x 31, cero diferencias) y 106 regresiones de codigo/Chromium. Se descubren y corrigen doble consulta por change nativo y traslacion del detalle; intentos fallidos y limites se conservan en [17-RegresionIntegralConsultaLocal.md](17-RegresionIntegralConsultaLocal.md). No acredita aceptacion integral/productiva ni mutaciones reales de documentos.


Actualizacion 2026-12-18 / UI-QUERY-ERRORS-01: 16.11 completa en los niveles de [informe 19](19-DiagnosticoPublicoConsulta.md): 88 regresiones mas dos casos adicionales PASS y 18 comprobaciones IIS de lectura. Codigo/mensaje/referencia visibles, sugerencias error frente a vacio, cancelacion y callbacks antiguos cubiertos. Negativos de siete codigos son Chromium controlado; IIS real valida INVALID y recuperacion, con solicitud de campo invalido construida deliberadamente por el conductor. 16.17 parcial; no cierra diagnostico privado, fechas/Versiones, produccion, carga o gates integrales previos.


Actualizacion 2026-12-18 / UI-VERSIONS-STATES-01: [informe 20](20-VersionesEstadosLectura.md) cierra 16.15 con 99 regresiones y 40 comprobaciones IIS. Versiones muestra carga/vacio/error y lista/visor; closing/contexto/preview y responsive cubiertos. IIS acredita empty real en tres tamanos, seis lecturas sin respuestas sustituidas. Positivos/errores/timeout siguen identificados como componentes controlados. 16.17/16.18 parciales; regresion autenticada de vecinos 14.16, fechas, observabilidad GAB, escala y produccion permanecen pendientes.


2026-12-18 / UI-DATE-PRESENTATION-01: [informe 21](21-FechasTipadas.md) cierra 16.9 al nivel local: 102 UI/contratos, 922 comprobaciones VB y 175 regresiones SII compiladas PASS; sin importacion SII real. Candidato/DLL instalados solo localmente. Tras recuperar login: 35 comprobaciones IIS de fechas DATE (tres zonas/tres tamanos), 10 de exportacion real pagina/filtrada y tres del helper PASS. Ambos XLSX tienen seis filas/31 columnas, cero diferencias normalizadas y cero formulas. DATETIME/TIMESTAMP/invalidos conservan el nivel compilado/componente; 16.1/16.17/16.18 parciales y otros gates pendientes.


2026-12-18 / UI-APPLIED-CONTEXT-01: [informe 22](22-ContextoAplicadoYCodificacion.md) completa 16.10 y valida/cierra 16.8 para los textos estaticos del candidato local. 105 regresiones mas una de UTF-8 PASS; 108 comprobaciones IIS PASS con tres operadores avanzados, cinco literales y diez postbacks. Se distinguen borradores, criterio ejecutado y BOM de lectura CDP; HTTP directo coincide exactamente con las fuentes. Sin recodificar BD/configuracion o certificar produccion. 16.17/16.18 y otros gates conservan sus pendientes.


2026-12-18 / E2E-CORRECTIONS-01: [informe 23](23-ReutilizacionE2ECorrecciones.md). La batería opt-in de 16.18 incorpora al arnes los tres operadores/borrador, cinco literales, errores públicos reales y recuperación, fechas/Versiones disponibles en tres tamaños, diez postbacks y reapertura. Siete pruebas del runner y 136 comprobaciones IIS PASS (16 consultas/10 deltas, cero errores JS/POST bloqueados). Sin mocks de backend o escrituras documentales. Solo empty de Versiones y cuatro fechas reales; las otras fases conservan nivel de componente. Zoom nativo nuevo y diagnóstico privado/correlación/permisos/cache/concurrencia no ejecutados conservan tareas abiertas. La ejecución usa Chrome/login previamente autorizado, no un CLI nuevo completo.


2026-12-18 / GAB-DIAG-SINK-01: [informe 24](24-DestinoDiagnosticoGabinetes.md) cierra 16.12 y define su parte del anexo de 16.1. 70 comprobaciones nuevas incluidas en 992 Gabinetes, 175 SII y paquete privado PASS; HTTP bloquea archivo temporal existente con 404.8. No está conectado al recorrido ni instalado: 16.13 continúa pendiente, 16.14 avanza solo en el destino y 16.18 mantiene el contraste de referencia/evento/etapas pendiente. No renueva E2E, escala o producción.


2026-12-18 / GAB-DIAG-PIPELINE-01: [informe 25](25-InstrumentacionDiagnosticoGabinetes.md) cierra 16.13 en código candidato. 159 comprobaciones nuevas incluidas en 1151 Gabinetes/229 GAB, 175 SII; 55 HTTP en host privado con ocho fallos correlacionados y dos éxitos; siete SQL con cinco SELECT y cuatro conexiones liberadas. Sin instalar DLL principal o cambiar almacenamiento/SQL/JS/contratos. BUDGET separa plazo interno de SQL enviado; no se declara medir espera Session/transferencia/render. La captura no incluye binding previo ASMX ni garantiza entregar un DTO que no se serializó. 16.14/16.18 y los gates de publicación/escala siguen parciales.


2026-12-18 / GAB-DIAG-PROVIDER-01: [informe 26](26-VerificacionProveedorDiagnostico.md) cierra 16.14 al nivel de pruebas nativas/proveedor. 154 comprobaciones/14 casos Query/Suggestions PASS, timeout SQL real, MySQL 1146/1042, lector, wrapper Dispose y adapter con sesión/permisos sintéticos; recuperación, mensajes/referencias y 24 conexiones liberadas. Incluye dos casos de sink que falla. Regresión compilada 1151 Gabinetes/229 GAB y 175 SII, paquete y dos pruebas Node PASS. No se modifica producto ni se instala DLL. No renueva ASMX/Chrome/login real/producción/escala; 3.4/7.2/16.18 conservan sus gates.

2026-12-18 / UI-NATIVE-REGRESSIONS-01: [informe 27](27-RegresionChromeZoomNativo.md) completa 16.17 con 111 pruebas Node/Chromium y 117 comprobaciones Chrome 200 % nativo, 15 casos Versiones y tres viewports; cero fallos/omisiones en la suite. Los diez casos finales dirigidos se superponen. Metricas CDP distinguen zoom nativo de pinch, hashes de 26 fuentes/estilos conservados. Backend y transportes de fixture controlados, sin login/IIS/BD ni nuevas mutaciones. Captura sintetica con assets bloqueados no certifica fidelidad de iconos productivos. 16.18 sigue abierta; marcador privado NOT_CHECKED_IN_THIS_RUN no afirma contraste de logs realizado. No se renuevan evidencia compilada/SII/proveedor ni aceptacion integral/escala/produccion.

2026-12-18 / UI-DEFAULT-EXACT-01: 16.40 completa por solicitud del usuario. Coincidencia inicial Exacto/Es igual a mediante selected del ASPX; 54 pruebas existentes y seis comprobaciones dirigidas de Chromium PASS (valor inicial, payload Exacto/MATRICULA, eleccion manual al reabrir, reset nativo, tres modos disponibles, cero errores JS). Evidencia dirigida privada: C:/Users/maum_/source/repos/_build/doc135-default-exact/browser-result.json. El helper E2E fija MATRICULA solo si no hay campo; no cambia reglas del producto ni relaja el requisito de campo. No hubo nueva E2E autenticada/IIS o medicion de rendimiento; el resto de gates permanece abierto.

2026-12-18 / SQL-AUTOCOMPLETE-PERSISTENT-01: [informe 28](28-DiagnosticoSQLAutocompletePersistente.md) agrega 16 comparaciones SELECT/EXPLAIN sobre Docker MyISAM/7,1 M sinteticos, incluidas cuatro expiraciones. Fallback CAST agota 10 s; cobertura Contiene recorre millones de entradas; prefijo usa range y dio 1,562..19,153 ms, una muestra por caso. La subcadena rara demuestra conjuntos distintos: propuesta de prefijo requiere decision explicita y no cierra 16.3/8/16.18. SQL de metadatos/planes listo, sin DDL ni cambios productivos/cache; no se atribuye el plan Docker al video o al servidor real.

2026-12-19 / SQL-SUGGEST-PREFIX-01 y UI-SUGGEST-QUERY-01: [informe 29](29-AutocompletePrefijoImplementado.md) completa 16.3 y 16.41. 1474 Gabinetes (229 GAB), 175 SII compilados y paquete aislado; 113 pruebas UI, 117 comprobaciones de zoom nativo; 216 oraculos MySQL y 24 muestras sobre 7,1 M sinteticos PASS. Medianas finales: nombre frecuente 20,471 ms, nombre inexistente 3,397 ms, NIT inexistente 2,999 ms y matricula frecuente 50,697 ms. Proveedor/servicio reales con autorizacion pre-resuelta de fixture, sin IIS/login/carga concurrente o SLA productivo. Prefijo cambia el conjunto de sugerencias por decision explicita; modos documentales conservados. Se separan fallos de preparacion/pruebas/plan numerico inicial. DLL activa 3E253...CFA3 intacta; nuevo candidato no instalado. Cache, codificacion productiva, escala y E2E integral conservan sus pendientes.

2026-12-19 / UI-ENCODING-PUBLISH-01: [informe 30](30-CodificacionASPXPublicacion.md). GET sin sesion/cookies/POST confirma mojibake en HTML de la URL activa con charset UTF-8 y dos JS sin ese dano, anteriores a la version Prefijo. No identifica bytes/configuracion fisica del servidor. BOM/directiva local reparan el mecanismo reproducido en IIS privado: diez checks de pagina/cabecera/DOM PASS; 57 pruebas existentes y build/paquete PASS (1474 Gabinetes/175 SII incluidos), cero skip. No se renuevan 113 UI/117 zoom/216 SQL ni se acredita login/aceptacion productiva. DLL activa 3E253...CFA3 intacta, sin publicar o corregir BD.


2026-12-19 / UI-SUGGEST-CONTROLLED-01: [informe 31](31-AutocompleteControladoGeneral.md) completa 16.43. Pasada final de 104 pruebas Node/Chromium, cero fallos/omisiones; cinco nuevas cubren aviso/minimo, captura Enter, entrada general real, campo/respuesta antigua, texto libre y seleccion unica, puntero/Escape/Buscar/colapso a 1280/390. Avanzada existente incluida, capturas sinteticas revisadas, sintaxis/BOM/diff y validador de proyecto/cache PASS. Autorizacion/esquema/transportes de fixture; sin login/IIS productivo o nuevas mediciones SQL/zoom nativo. No se suman corridas intermedias/subconjuntos ni se cierran gates de produccion/integrales. Candidato de presentacion sin nueva DLL o publicacion.


2026-12-19 / UI-QUERY-LAYOUT-01: [informe 32](32-AlineacionYAlturaResultados.md) completa 16.44. 110 pruebas Node/Chromium PASS, cero fallos/omisiones, incluidas seis nuevas de alineacion y seis filas/26 campos. Geometria final muestra ultima fila/cuerpo dentro del host antes del paginador; iframe/movil, mensajes largos con scroll de teclado, seleccion/colapso sin reconsulta y observer estable/desconectado. Captura sintetica revisada; sintaxis/BOM/diff/validador de proyecto/cache PASS. No renueva produccion/login/IIS, zoom nativo, SQL/escala ni otros gates integrales; sin DLL nueva o despliegue.

2026-12-20 / UI-TIF-HANDLER-01 / 16.45: [informe 33](33-VisorTifGeneradorRaiz.md). Causa local reproducida: pagina TIF 200 y contador 1/8, imagen bajo Docuarchi/ImageGenerator.axd 404 y naturalWidth=0. Referencia ../ImageGenerator.axd en tres ASPX y productAssets actualizado. 123 pruebas Node/Chromium PASS, incluidas dos nuevas/nueve combinaciones de raiz virtual; 1474 comprobaciones Gabinetes (229 GAB incluidas), 175 SII y dos pruebas de compilacion/paquete PASS; candidato de 206 archivos. Captura autenticada LOCAL/VILLAVICENCIO/MERCANTIL 9790 confirma imagen real 1248x1753 y contador 1/8 -> 2/8 -> 1/8, tres respuestas root image/png 200, cero pageerror y POST bloqueados. Se conservan un fallo de menu, una recarga sin contexto con PNG vacio y un dialogo de login previo; ninguno se convierte en exito documental. No acredita contenido distinto de las ocho paginas, versiones historicas reales, todos los codecs, aceptacion integral o publicacion en produccion. Configuracion, almacenamiento y DLL activa conservados.

2026-12-20 / UI-SHELL-TOGGLE-01 / 16.46: [informe 34](34-AreaBotonMenuLateral.md). Video del boton principal revisado; reproduccion con header/estilos/Scoop reales confirma STRONG de la marca en el centro del control y enlace 44x44 frente a contenedor 44x47. Contencion propia de marca, enlace de superficie completa, captura acotada y Espacio/aria, sin cambios del plugin. 129 pruebas Node/Chromium PASS, incluidas seis nuevas, 18 puntos raton/tactil, Enter/Espacio/repeticion, SVG, controles externos, breakpoints e iframe sin recarga. Marca visible en escritorio. Compilacion: 1474 comprobaciones Gabinetes (229 GAB incluidas), 175 SII y dos pruebas de comportamiento/paquete PASS, 209 archivos e inventario 13 Compile/24 Content. Capturas sinteticas revisadas; no acredita nueva E2E autenticada, todos los modulos, fuentes remotas o publicacion productiva. Evidencia historica previa conservada.


## Conciliacion del alcance y verificacion funcional — 2026-12-21

Estado vigente y evidencia nueva en [35-CierreAlcanceActual.md](35-CierreAlcanceActual.md): 1599 comprobaciones/23 casos IIS-ASMX-ASHX-MySQL sinteticos, 125 pruebas UI y siete del arnes PASS. Ocho tareas tecnicas completadas; siete de aceptacion/piloto/cierre siguen abiertas. Rendimiento aceptado y fuera de alcance; recuperacion SII trasladada integra al seguimiento aplazado [36](36-RecuperacionSiiAplazada.md). Los cortes historicos anteriores no representan nuevas corridas o despliegues. No se modifica la aplicacion instalada ni se atribuye una E2E autenticada integral al laboratorio.
