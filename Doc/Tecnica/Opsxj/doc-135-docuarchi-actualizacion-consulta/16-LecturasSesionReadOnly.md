# SQL-READONLY-01 — implementacion localizada de 16.7

Fecha 2026-12-18. Base c35cbcdb. Candidato probado en IIS: DLL SHA-256 59f4ffa7e073b7ccf83b34561024f97f4981877ba11cd7fbe3ebaad3ce127e94. Target del proyecto conserva v4.6.1; el laboratorio usa CLR/ASP.NET 4.8 instalado, sin migrar framework del producto. No se instala la DLL en el sitio principal ni se modifica Web.config.

## Cambio implementado

GabineteQueryRead.ashx/GabineteQueryReadHandler implementa IHttpHandler e IReadOnlySessionState, IsReusable=False. Solo acepta POST JSON y operation=query o suggestions; cuerpo {request:GabineteQueryRequestDto}. Reutiliza GabineteQueryService.Query/Suggestions y GabineteQueryAuthorizationAdapter.Resolve existentes. No altera consultas, DBT, permisos de grupo/usuario, limite de filas, cursor, cache MyISAM, almacenamiento o configuracion global de sesion. Un escritor exclusivo ya activo puede seguir haciendo esperar a una lectura.

ReadRequest acota a 1 MiB antes de deserializar UTF-8; el mismo servicio conserva sus limites de criterio y campos autorizados. Serializa d con JavaScriptSerializer, Microsoft JSON dates y MaxJsonLength/RecursionLimit de la seccion existente. DTOs/errores/correlacion se conservan: errores funcionales HTTP200 como ASMX; protocolo distinto de POST ->405/Allow POST, media distinta de application/json ->415. JSON/envelope/operacion invalidos -> GAB_QUERY_INVALID. No permite acciones de mutacion o elegir tabla/SQL. Respuesta no-store y sin redirect de Forms Auth; el cliente conserva su tratamiento de HTTP externos/redirect y su plazo 15 s. Abortar fetch no cancela necesariamente SQL.

QueryClient agrega readBaseUrl opcional como tercer argumento; solo WebFormDaPrincipal lo suministra. query/suggestions usan el handler; prepareExport/exportStatus y constructores existentes de dos argumentos conservan ASMX. No hay fallback/reintento automatico. Se versionan unicamente consulta-gabinete-client.js y WebFormDaPrincipal.js en el ASPX. Bootstrap Table y helpers globales no cambian.

## Inventario de sesion y autorizacion

Resolve.ReadIdentity lee ID_USUARIO_DOCUARCHI y DA_gruposusu. ReadAllowedCabinets invoca ClassDaGabinete.SolicitaListaGabinetesPermitidos -> helpers de grupos/usuarios -> SELECT DA de system1/permisos. ReadCabinetName usa Class_system1.SolicitaNombreGabinetePorId. ReadPermissions usa SolicitaPermisosGeneralesGabinete y sus SELECT: si existe registro del grupo, manda ese registro; solo si falta hay fallback a usuario. Se consulta de nuevo en cada request, sin utilizar banderas de permiso cacheadas de gabinete.

ReadMetadata invoca Class_DETALLE_GABIENETE.SolicitaEstructuraCamposGabinetePorId con SELECT sobre RA/DETALLE_GABIENETE y el formateo BootStra en memoria. ReadPhysicalColumns y documentos usan DA. Defaul/conect.vb lee los prefijos RA_/DA_ TYPE_DBMS_MODULO, DB_NAME_MODULO, IP_SERVER_MODULO, USER_DBMS_MODULO, PASW_DBMS_MODULO, ACTIVA_POOL_DBMS y NUMERO_DBMS_CONEX; crea conexiones/comandos/datasets de instancia. Ninguno de estos caminos escribe Session. Se mantienen los helpers originales: no se clona, reemplaza o deshabilita sesion. El inventario no autoriza cambiar otros metodos de esas clases.

Se verificaron dieciseis huellas protegidas: ClassAlmacenamiento, Web.config, DLL activa, conect, cinco clases de gabinete/permisos/metadatos, AuthorizationAdapter/Repository/Service, ASMX existente y tres helpers JS compartidos. No hay nuevas tablas/campos/indices de produccion.

## Pruebas

Build privado PASS y 852 comprobaciones compiladas (antes 811); cubren marker ReadOnly, transporte d/fechas, entrada acotada, protocolo, gabinete/campo ajenos, sesion ausente, no escrituras y no filtracion de detalles. 46 pruebas JS/UI y contrato global PASS; constructor anterior, URLs, DTO/cancelacion y exportacion siguen compatibles.

IIS Express propio con nueva DLL/ASHX, tres dependencias privadas y proceso detenido en finally. Cuatro perfiles sinteticos y dos gabinetes; DA/RA apuntan al Docker doc135, sin login o cuentas reales. La fachada ASMX de laboratorio es un proxy que invoca los metodos reales compilados; el nuevo handler, Service, Resolve, permisos, metadatos y conectores son los productivos, sin overrides de autorizacion. Las tablas sinteticas se crean solo con etiqueta/marcador de propiedad y el permiso temporal se restaura.

Corrida completa: 51 comprobaciones, 22 casos y cinco pares HTTP. Evidencia privada readonly-iis-1a45738a2bd247719d5bb92ee192ef20/measurement.json. Incluye:

- Mismas filas/columnas y fechas Microsoft frente a ASMX; cursor del ASMX reutilizable en el handler, cien IDs sin duplicacion en dos paginas.
- Sugerencias iguales y transporte a IIS mediante QueryClient productivo.
- Sesion ausente/expirada, gabinete ajeno, identidad falsificada en body, campo no consultable, JSON y acciones no permitidas rechazados, sin datos.
- Gabinete dos devuelve solo IDs 1/3 (DBT 0/1), excluye DBT 2/NULL; grupo con precedencia, usuario sin grupo y fallback cuando no hay registro del grupo.
- Revocar CONSULTA_IMAGEN del grupo niega aun con permiso de usuario; quitar registro del grupo permite fallback; restauracion comprobada y Snapshot de las cuatro sesiones sin cambio de claves/valores.
- Header privado de fixture confirma Session.IsReadOnly=True; lecturas de la misma sesion se solapan. Un escritor positivo agrega/retira una clave transitoria y se verifica que el lector espere si el escritor ya estaba activo.

| Par del corte completo | Pared total | Solapamiento | Detalle |
|---|---|---|---|
| legacy-same-session | 13.011 s | 0.000 s | 10.658 s HTTP / 10.646 s handler; ReadOnly=False GAB_QUERY_TIMEOUT; 13.011 s HTTP / 1.853 s handler; ReadOnly=False |
| readonly-same-session | 10.706 s | 1.967 s | 10.706 s HTTP / 10.690 s handler; ReadOnly=True GAB_QUERY_TIMEOUT; 1.972 s HTTP / 1.968 s handler; ReadOnly=True |
| readonly-two-fast-reads | 1.994 s | 1.986 s | 1.993 s HTTP / 1.986 s handler; ReadOnly=True; 1.994 s HTTP / 1.986 s handler; ReadOnly=True |
| readonly-different-identities | 2.064 s | 2.051 s | 2.064 s HTTP / 2.051 s handler; ReadOnly=True; 2.064 s HTTP / 2.051 s handler; ReadOnly=True |
| exclusive-writer-before-readonly | 2.780 s | 0.000 s | 0.811 s HTTP / 0.804 s handler; ReadOnly=False; 2.746 s HTTP / 1.718 s handler; ReadOnly=True |

El autocomplete concurrente pasa de unos 13,01 s HTTP en ASMX a 1,97 s en el handler. El listado Todos sigue terminando con GAB_QUERY_TIMEOUT alrededor de 10,7 s; no se presenta la eliminacion de cola de sesion como una mejora SQL. Dos lecturas rapidas de la misma sesion completan juntas en unos 1,99 s y ambas autorizan; con identidades distintas tambien se solapan.

Una corrida anterior del control ampliado se detuvo por WRITER_DID_NOT_ENTER: la fixture intentaba Server.MapPath fuera de su raiz. Se corrigio solo el marcador privado y se ejecuto una corrida nueva completa; la fallida se conserva sin reetiquetarla como PASS. La primera corrida basica de 46 checks tampoco sustituye a las 51 del corte completo.

## Entrega y limites

El empaquetador agrega la entrada Compile/Content y el ASHX al payload permitido, actualiza las dos versiones locales y comprueba su inclusion. El paquete debe publicar DLL, handler, pagina y scripts conjuntamente. Editar fuentes o copiar solo JavaScript sobre una DLL vieja no instala la funcionalidad. No se hace fallback ante un despliegue incompleto; el piloto/retorno y la publicacion conservan sus gates. La evidencia de build/paquete queda ligada al SHA final con el arnes existente; sus rutas/hashes se guardan privados, sin configuracion, credenciales o fixtures en el payload.

16.7 y 16.30..16.35 completan la implementacion/validacion localizada. Las partes de medicion/cache de 6.3/16.6 y homologacion de carga/proveedor/SSO de destino conservan sus pendientes: la dependencia funcional de sesion se acredita por 16.27/16.33 y no exige implantar una cache nueva. 8.4 Todos, produccion, consumidores vecinos y gates integrales siguen abiertos. El paralelismo probado es de dos lecturas; no acredita capacidad ilimitada ni cancela SQL al abortar un cliente. Configuracion principal y almacenamiento intactos.

Flujo actualizado en 14-FlujoContainsYAutocomplete.txt. Repeticion controlada: tools/e2e/labs/doc135-query/setup-readonly-fixture.cjs y measure-readonly.ps1 sobre un build privado. Fixtures, cookies y permisos sinteticos no se instalan en el sitio. Los seis pares de informe 15 siguen historicos; este corte agrega autorizacion real sobre metadatos sinteticos, no una E2E con SSO productivo.


## Incidente local: timeout de metadatos antes de consultar documentos

La E2E autenticada LOCAL/Yadira/MERCANTIL reutiliza openCabinetFromMenu, openQuery y query del arnes registrado. El caso de consulta general falla realmente con HTTP200/GAB_QUERY_TIMEOUT alrededor de 10.086 s; la consulta exacta por MATRICULA falla tanto por ASHX (10.057 s) como por ASMX (10.080 s), y sugerencias por campo falla a 10.048 s. Lista de gabinetes, permisos y campos responden en 10/11/12 ms. Cero POST bloqueados durante esta reproduccion. La primera adaptacion privada del diagnostico tuvo errores de preparacion/contador y no se acredita como corrida de producto ni se reemplaza por PASS.

El contraste SQL solo SELECT/SHOW, con destino de catalogo y DA comprobados como loopback, identifica ReadPhysicalColumns: el EXISTS correlacionado en INFORMATION_SCHEMA.STATISTICS por cada columna agota 10.061 s con cero filas. Las lecturas independientes de columnas/indices tardan 6/3 ms, y la busqueda exacta de matricula devuelve seis filas en 5 ms. La regresion esta en la inspeccion de metadatos compartida por ambos endpoints; no demuestra una espera de sesion ni lentitud de esa busqueda de documentos.

Correccion: dos comandos parametrizados sobre la misma conexion DA, cada uno con el plazo existente de 10 s: primero los nombres de columnas con indice BTREE completo inicial (SEQ_IN_INDEX=1, SUB_PART NULL), despues los tipos, nulabilidad, longitudes y collations. HashSet OrdinalIgnoreCase combina ambos. Se conserva la autorizacion en cada solicitud y no se agrega cache de metadatos/permisos ni se cambian indices/tablas, almacenamiento, filtros DBT, modos o limites de consulta.

Validacion: 852 comprobaciones compiladas de consultas y 175 de SII; prueba opt-in tests/Doc135MetadataReadTests.cs con conexion solo por stdin y loopback obligatorio. Usa SHOW FULL COLUMNS/SHOW INDEX como oraculo independiente, contrasta nombres/tipos/nulabilidad/longitudes/indices y repeticion. En DA local: 422 comprobaciones, 57 columnas, primera lectura compilada 127 ms. La DLL verificada E8C8B0EF860074FC0CF58CC55F28A50028D15503A8CE7035AEF1BC2826B871CC se instala exclusivamente en IIS local; provoca reinicio de la sesion. Produccion sigue sin desplegar ni homologar.

El arnes de navegador tambien admite ahora exclusivamente POST del ASHX bajo el mismo origen/aplicacion con una sola operation=query o suggestions; antes abortaba la ruta nueva. Cuatro pruebas del guardian pasan. La consulta ASHX cuenta para la comprobacion de un Enter/una consulta del caso existente. Mutaciones/exportacion conservan sus capacidades previas.

Estado E2E posterior: completada; cinco comprobaciones del caso existente pasan, consulta general lista con seis documentos en 35 ms, un Enter/una consulta y aria-busy=false; ambas consultas exactas devuelven seis documentos y las sugerencias por campo devuelven dos valores. Cero POST bloqueados y cero postbacks de formulario. Tiempos de los probes: ashx-exact=29 ms, asmx-exact=21 ms, ashx-suggestions=19 ms. Todas las respuestas observadas son HTTP200 sin errores funcionales. La corrida es asistida por login manual y reutiliza los casos registrados; no es una aceptacion integral desatendida del DOC. Resultado SHA256=54eb14ee758ca3b1f3fe9f19019fdc3de2be3bfda8f7d0340ef3b3f2875df245. La ventana se cierra automaticamente al terminar.

Evidencias privadas en C:/Users/maum_/source/repos/_build/doc135-local-timeout/: e2e-before.json, sql-result.json, metadata-validation.txt y e2e-result.json. Se conservan estados/codigos/recuentos/tiempos, sin cuerpos de documentos, conexiones, contrasenas o cookies. La evidencia offline vigente apunta a .tmp/doc135-behavior-kqgy5X/evidence.json. Este incidente no cierra el pendiente 8.4 de Todos sobre 7.1 millones ni acredita un SLA productivo.
