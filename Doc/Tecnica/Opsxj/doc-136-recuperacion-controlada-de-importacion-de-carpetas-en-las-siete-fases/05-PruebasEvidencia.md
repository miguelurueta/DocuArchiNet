# DOC-136 — Pruebas y evidencia

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Evidencia requerida

La aceptación requiere unit, build, e2e, manual_qa y documentation. La integración aislada se conserva como informe diferenciado dentro de evidencia unit, sin llamarla E2E real. Debe cubrir cada fila de 06-MatrizRecuperacion.md y fallos antes/después de persistir, carrera de reclamaciones y respuesta perdida. Las 87 pruebas previas con respuestas simuladas y siete comprobaciones de estado solo acreditan la línea base anterior; no se registran como PASS de implementación de DOC-136.

## QA/E2E WebForms

Una prueba real requiere ambiente y cuenta autorizados para DOC-136. No se ha solicitado ni ejecutado una importación real en este refinamiento. La prueba usa fixtures aislados y no modifica el lote 85/archivo 14972/intento 27374. Las consultas de control son SELECT y verifican IDs, auditoría y número de documentos antes/después. El ensayo debe comprobar recuperación tras recarga, doble clic, sesión vencida y ausencia de duplicados. Ninguna casilla funcional se marca terminada por generar este documento.

## Verificación del plan

OpenSpec validate --strict: PASS. OPSXJ refine --sync: 15/15 comprobaciones PASS. Contrato documental: 84/84 comprobaciones PASS. Se verificó que las 60 tareas conservan área, complejidad, origen y comprobación; cubren 16 decisiones y 16 requisitos. Estos resultados corresponden únicamente al plan. Esta comprobación del plan antecede al bloque implementado que se detalla a continuación; no acredita aceptación integral de DOC-136.

## Bloque de diagnóstico implementado — 2026-12-21

Tareas acreditadas: 1.1 y 2.1–2.4. Comando reutilizable: powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/e2e/labs/doc136-importacion/verify-diagnostico.ps1 -IncludeRegression. Resultado: 17 pruebas Node aprobadas, cero fallos/omisiones; incluyen 14 casos nativos nuevos y la regresión del compilador/componente existente. Son pruebas aisladas con repositorios en memoria y PDF/directorios sintéticos; no ejecutan SQL ni constituyen E2E real.

Casos nuevos: fallo al crear directorio, apertura del temporal, lectura del flujo, firma PDF, fallo del lector PDF con causa conservada, renombrado, capacidad, exclusión ocupada, confirmación fallida, profundidad de causas, canal privado sin TraceListeners, 24 escrituras concurrentes, canal no disponible/referencia inválida y límite del archivo. El cliente filtra los siete puntos nuevos y descarta texto arbitrario. El caso de capacidad usa el límite del lote con un temporal sintético; no se llenó el disco ni se simula haber medido producción.

Compilación del proyecto completo: MSBuild /t:Compile, Configuration=Debug, BuildProjectReferences=false, salida e intermedios aislados. Código de salida 0; 309 advertencias en código legado. No se reemplazó bin ni se publicó IIS. Evidencia local excluida de Git: doc136-diagnostics-final-tests.log y doc136-build-diagnostics-final/build.log en la carpeta temporal de trabajo.

Línea base capturada en 2d9fcefadb828c730d71d81ef7c269527b1bd1e1, rama feature/DOC-136, UTC 2026-12-21T23:34:48.1890114Z. El manifiesto local doc136-protected-before.json se contrastó con los seis archivos después de las pruebas y compilación; todos iguales. Se copia aquí el contenido verificable del manifiesto, sin copiar los archivos protegidos:

| Archivo protegido | SHA-256 |
|---|---|
| Web.config | 5517e6e4c76c198b5e8c6d7b8459ad5d51ef25b0eb0903bf579f9229a10494a2 |
| workflow/ClassAlmacenamiento.vb | 54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb |
| bin/GestionDocumental-Docuarchi.net.dll | 617fff788b0824e61b0ff32e677f7aaed4f4b1cc71b39c045ec72f2e508187f8 |
| menu_scoope/assets/js/scoop.min.js | f6abe4b0f4f229921b70679e341aaeaa4e0962550f40c7c954ac23321de16a0e |
| menu_scoope/assets/css/scoop-vertical.css | d94cee29afb2502d486a436ff877ea0a9edeb6331a267e27fde124923cec34f2 |
| js/java_general/BootstrapTable.js | a32dbaeb47464fb44f036364d3df5f0583ff7d6055da0b22c873c38461afbdb2 |

Sin modificaciones a lote 85, archivo 14972 ni intento 27374. Las capacidades/endpoints de recuperación propuestos todavía no se presentan como disponibles. La aceptación integral, MySQL aislado y E2E con ambiente/cuenta autorizados permanecen abiertos.

## Recepción protegida — 2026-12-21

Tareas acreditadas: 3.1–3.3. El mismo verificador con -IncludeRegression termina con 19 pruebas Node aprobadas, cero fallos/omisiones; se ejecutan 40 casos nativos nuevos (14 diagnóstico, 14 exclusión/clasificación y 12 recepción cooperante), además de la regresión del módulo. Evidencia local excluida: doc136-reception-final-tests.log. Compilación completa con salida aislada: código 0, 309 advertencias; log en doc136-build-reception-final/build.log. Los seis hashes protegidos siguen iguales al manifiesto anterior.

Los casos físicos verifican ausencia sin crear staging, exclusión ocupada, parcial retenido, completo verificado, evidencia ambigua, original no comprobable, contexto ajeno y guardia ya liberada. La guardia permanece tomada después de recibir/verificar, hasta la decisión del coordinador. La prueba concurrente usa un handle NTFS real y comprueba que otro receptor no ingrese durante la decisión.

El servicio real y el validador de reclamación del repositorio se ejercitan con persistencia en memoria: se comprueban protocolo, token/recurso/revisión, inicio documental, detención y respuesta perdida. En la carrera, la solicitud se suspende antes de abrir staging; otra guardia observa ausencia y el fixture invalida el intento; al continuar, se rechaza sin leer el flujo ni escribir PDF. Esa invalidación es simulada: el cierre de recuperación no está implementado ni se presenta como probado.

3.4 sigue abierta para acreditar el hito y protocolo contra MySQL aislado. 3.5 sigue abierta para la carrera y ausencia de interbloqueo con las transacciones SQL reales; la carrera nativa ya pasó. No se ejecutó SQL ni una E2E real en este bloque. No se modificaron lote 85/archivo 14972/intento 27374 ni se habilitó un botón de recuperación.

## Contratos y lectura de resultados — 2026-12-21

Tareas acreditadas: 1.2 y 1.3. El verificador con -IncludeRegression termina con 20 pruebas Node aprobadas y cero fallos/omisiones; incluye 66 casos nativos nuevos (14 diagnóstico, 14 exclusión, 12 recepción cooperante y 26 contratos/lectura/autorización). El proyecto completo compila con salida aislada, código 0. Evidencia local excluida: doc136-contracts-final-tests.log y doc136-build-recovery-contracts/build.log. Los seis hashes protegidos conservan su valor.

Se prueban serialización cerrada, campos privados rechazados, IDs/revisiones/acciones inválidos, clave reutilizada con otra solicitud, repetición del resultado histórico, auditoría inconsistente o duplicada y escape literal de subrayados en la clave. La lectura se prueba con un DataTable sintético; no se ejecutó la sentencia contra MySQL.

El servicio de consulta verifica usuario, empresa, nivel, sello/ruta y autorización del recurso antes de leer resultados. Diez casos adicionales acreditan esos rechazos, sesión ausente y datos del puerto fuera de contexto. Una consulta autorizada no abre staging ni cambia control, y puede leer historia cuando el documento actual ya está confirmado. La tarea 1.4 permanece abierta hasta cubrir los demás puertos y su frontera HTTP.

No hay todavía un escritor de recuperación ni endpoints nuevos habilitados. Los resultados de cierre usados en las pruebas son auditorías sintéticas; no representan un cierre implementado o ejecutado. Continúan pendientes la integración SQL y la E2E real autorizada.

## Backend de recuperación y frontera HTTP — 2026-12-21

Tareas acreditadas: 1.4, 4.1–4.3, 5.1, 5.3 y 5.4. La regresión completa termina con 24 pruebas Node aprobadas y cero fallos/omisiones; incluye 102 casos nativos nuevos: 14 diagnóstico, 14 exclusión, 12 recepción cooperante, 26 contratos/autorización, 20 recuperación y 16 HTTP sintético. Además se prueban en JavaScript el corte de transporte sin repetición y la consulta manual del resultado por clave. El proyecto completo compila, código 0, con las mismas 309 advertencias de la compilación anterior. Evidencia local excluida: doc136-recovery-api-final-tests.log y doc136-build-recovery-api/build.log. Los seis hashes protegidos siguen iguales.

La recepción usa PDF/handles NTFS reales dentro de directorios temporales del usuario. La persistencia y sus transacciones son simuladas: se prueban cambio de revisión, otro intento activo, historia documental desconocida o existente, ID documental registrado, ausencia, parcial, completo, ambigüedad, escritor ocupado, clave reutilizada, rollback simulado, respuesta perdida, resultado histórico y reenvío como comando separado. Los intentos antiguos sin protocolo permanecen bloqueados ante ausencia, independientemente de su edad; la evidencia positiva permite verificar un completo histórico.

La frontera ASMX se ejecuta mediante HttpContext/HttpWorkerRequest sintéticos, sin red ni login real: POST/sesión, CSRF, origen, permiso revocado, usuario/empresa/destino/archivo ajenos, JSON cerrado, acción/revisión inválidas, 401/403/409 y respuesta 200 de cierre sin confirmación documental. El cierre conserva NO_INICIADO en su diagnóstico de RECEPCION. Se mantiene compatibilidad de los constructores existentes del servicio web.

El repositorio productivo contiene la escritura de verificación/cierre y auditoría en una sola transacción, reutilizando el núcleo de confirmación anterior. Su comportamiento SQL todavía NO se ha ejecutado contra MySQL: 3.4, 3.5, 4.4, 5.2, 5.7 y 12.1 siguen abiertos para esa validación. Los scripts verify-contratos.ps1 y verify-recepcion.ps1 ejecutan únicamente el entorno aislado descrito; no son E2E real. Tampoco se publicó el binario ni se modificaron los registros históricos 85/14972/27374.

## Interfaz de recepción — 2026-12-22

Tareas acreditadas: 5.5, 5.6 y 6.1–6.4. tests/doc136-recuperacion.browser.test.cjs cubre capacidades vigentes/desactualizadas, mensaje cerrado, selección exacta, separación cierre/envío, compatibilidad con servidor anterior, archivo ocupado, histórico sin protocolo, completo verificable, cancelación, doble clic, respuesta perdida/inválida, autorización revocada, consulta tras renovar contexto, referencia conservada al remontar, teclado y anchos 390/1280. Los XHR y respuestas son sintéticos; no se usa una cuenta ni una base de datos. La reselección no envía y el envío posterior usa otra clave y un intento sintético nuevo. La suite nativa del receptor acredita la misma separación con guardia física y persistencia simulada.

La regresión de backend sigue aprobada: 24 pruebas Node y compilación completa aislada, con 309 advertencias existentes. La primera corrida paralela de regresión de interfaz produjo un límite de 10 segundos en la simulación de mil archivos y una comparación de estilo con la maqueta antigua. La simulación aislada pasó en 5621 ms, con 3044 lecturas, 3001 efectos sintéticos y una mutación activa máxima. La misma comparación visual sobre el código anterior 1bfdb45b pasó. La regresión secuencial final del cliente/navegador pasó 83 de 83 pruebas; la simulación terminó en 5222 ms. No se cambiaron umbrales ni aserciones. Además se ejecutó el caso añadido de vinculación de carpeta rechazada con capacidad vigente.

Evidencia local excluida: .tmp/doc136-ui/recepcion-390.png y recepcion-1280.png; logs del agente doc136-ui-regression-final.log, doc136-backend-ui-final.log y doc136-build-ui-final/build.log. La prueba de remontaje acredita restauración de referencias del componente, no una E2E autenticada con recarga del sitio. Continúan abiertas las pruebas SQL y E2E reales, y las fases 7–11.

Comando reproducible: powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/e2e/labs/doc136-importacion/verify-recepcion-ui.ps1 -IncludeRegression. Ejecuta Chrome y coordinación sintéticos en secuencia; no abre un ambiente autenticado.

## Preparación y confirmación — 2026-12-22

El proyector de confirmación pasa 16 casos nativos: resultado positivo incluso vencido, ausencia de prueba serializada, plan revisable vigente, vencimiento exacto y anterior, estados no elegibles, fecha inválida, revisión fuera de rango, huella inválida y revisión bloqueada. Se ejecuta también desde la regresión nativa completa, que mantiene 24 pruebas Node aprobadas, y la compilación del proyecto termina en código 0 con las mismas advertencias existentes. Los casos nuevos nativos suman 118 junto a los anteriores; esto no acredita la transacción SQL.

El cliente/navegador pasó 56 pruebas de confirmación, recepción y cliente general. Después del ajuste de preparación vencida, la corrida final de confirmación y preparación segmentada pasó 41 de 41, incluyendo 12 casos nuevos de contrato/interfaz y los recorridos existentes de pausa, metadatos de mil archivos y selección posterior. Se prueban servidor anterior, revisión sellada con lote, consulta sin inventario local, vencimiento con/sin referencia de plan, cancelación, mismo plan/revisión/huella, doble clic, respuesta perdida/inválida y verificación después de cerrar la ventana. Los XHR son sintéticos; no se creó ningún lote real.

Evidencia local excluida: doc136-confirmation-native.log, doc136-confirmation-ui.log, doc136-confirmation-preparation-final.log, doc136-backend-confirmation-final.log y doc136-build-confirmation-final/build.log. 7.3/7.6 permanecen abiertos para comprobar que la lectura espera al confirmador y que dos confirmaciones concurrentes producen un solo lote contra MySQL aislado. La implementación SQL no se presenta como ejecución probada. Las E2E autenticadas siguen pendientes de ambiente/cuenta autorizados.

## Integración MySQL y disponibilidad manual — 2026-12-22

Se ejecutó tests/ImportacionCarpetasSqlDoc136Tests.cs mediante el harness Framework existente contra un contenedor nuevo mysql:5.7, expuesto sólo en 127.0.0.1. La conexión privada se entrega por stdin y sólo se acepta host, nombre de base/contenedor y marca de propietario propios de DOC-136; se vuelve a comprobar la marca en SQL. No se leen conexiones de la aplicación ni se usan cuentas reales. El esquema se obtiene de los CREATE TABLE del módulo y el índice focal se agrega únicamente en esa base de laboratorio. Se conservó la evidencia sin credenciales en .tmp/doc136-manual-evidence/sql-validation.log.

Resultado: 15/15 casos SQL aprobados. Incluye confirmación concurrente, consulta bloqueada por la transacción del plan, cierre atómico con parcial retenido, rollback de auditoría, verificación del completo sin reescritura, consulta de resultado tras descartar la respuesta de commit, nuevo envío con otro intento, ausencia acreditada, histórico sin protocolo, escritor en vuelo, reclamación tardía rechazada, doble recuperación, respuesta de verificación perdida, PDF inválido con reenvío explícito y plan vencido sin lote. La pérdida de respuesta SQL se representa descartando el resultado después del commit; el transporte sin replay se acredita separadamente con las pruebas HTTP/XHR sintéticas anteriores. No se presenta como corte de red autenticado contra IIS. La versión MySQL ejecutada es 5.7, no 5.1.

Herramientas reproducibles: create-isolated-sql-lab.cjs y run-isolated-sql.cjs dentro de tools/e2e/labs/doc136-importacion. verify-recepcion.ps1 y verify-confirmacion.ps1 aceptan IsolatedSqlManifest opcional; sin ese argumento siguen aislados de SQL. Los datos y credenciales del laboratorio quedan fuera de Git.

Durante la verificación se observó que el hash de la DLL activa ya era 40c0666874c0135e964ad2f0243ddd459289e8e290798fa7e3a4cdbe9b610edd y exponía los métodos nuevos. No se atribuye esa publicación al agente: no se ejecutó el instalador ni se sustituyó el binario activo. El script principal servido por HTTP contiene las acciones nuevas y la consulta anónima obtiene 401/SESION_REQUERIDA. Estos controles no usan login ni importaciones reales. La prueba manual del usuario y la E2E posterior siguen siendo evidencias diferentes.

El paquete .tmp/doc136-manual-candidate-0f31c639 contiene siete archivos y manifest.json; package-doc136-recuperacion.cjs --verify acredita hashes, número de archivos, las diez clases nuevas incluidas en el proyecto y el resultado SQL. El runtime de ese candidato se compiló de la implementación 0f31c639 en salida temporal. Se conserva el script/proyecto de compilación; Web.config, ClassAlmacenamiento.vb y controles compartidos no forman parte del payload.

Cierre de verificación: ejecutor SQL reproducible 15/15 y regresión nativa final 24/24, cero fallos. Evidencia local excluida: runtime-smoke.json dentro de .tmp/doc136-manual-evidence, doc136-sql-portable-pass.log y doc136-backend-manual-final.log del agente. El ZIP .tmp/doc136-manual-candidate-0f31c639.zip contiene el candidato y su guía; SHA-256 339588edb15509345ff887db3ebdd15184aa9d7f14a25d4b9263ae13ec2555c6. La disponibilidad observada del sitio se comprobó por HTTP local; no se relajó la validación TLS ni se cambió su configuración.

## Revisión manual: histórico detenido — 2026-12-22

Grabación `Grabación 2026-12-22 105644-ranaudar.mp4`, 54,97 segundos. En 00:00 aparece el lote 85 PENDIENTE_VERIFICACION y archivo 14972 INCIERTO/NO_INICIADO. En 00:06, 00:31 y 00:54 la revisión devuelve LOTE_DETENIDO y sólo permite actualizar. No se observa un nuevo envío ni confirmación de recuperación. La grabación acredita el callejón sin salida del mensaje, no la causa interna original del fallo.

El servicio priorizaba la detención antes de PROTOCOLO_NO_ACREDITADO cuando no había acciones de recepción disponibles. Se invierte exclusivamente esa prioridad: el histórico informa revisión asistida y entrega de referencias al soporte. Las capacidades positivas, la exclusión de escritor, la autorización, el cierre y la reanudación mantienen sus reglas. No se modifica el lote 85, archivo 14972 ni intento 27374. Una reanudación sigue rechazada ante incertidumbre por MotivoControlLote.

La regresión nativa abarca el mismo histórico en RECIBIENDO, PENDIENTE_VERIFICACION y DETENIDO; comprueba código específico y ausencia de mutaciones. La prueba de navegador sintética combina histórico y detención, comprueba mensaje, actualización de lectura y cero comandos de recuperación/envío. Estos controles no constituyen E2E autenticada ni habilitan el reintento del histórico. El candidato de paquete anterior queda obsoleto para este ajuste y no se ha desplegado una nueva DLL.

Resultado posterior al ajuste: 20/20 casos nativos de recuperación y 17/17 pruebas de UI/navegador sintético aprobados, sin fallos. No se ejecutó E2E autenticada ni se cambió la DLL del sitio.

## Creación: tareas 8.1–8.3 — 2026-12-22

Consulta nativa nueva: 11 casos aprobados, sin acceso a SQL real. Cubre identidad observada sin verificador/escritor/checkpoint, falta de identidad, evidencia incompleta, reserva estructural sin inicio, reserva inválida, otra carpeta, entrada inválida, permisos revocados, otro actor y un intento documental rechazado como creación. Incluye también confirmación persistida que devuelve los mismos IDs sin verificador.

Interfaz sintética: 8 casos aprobados, incluidos compatibilidad con servidor anterior, respuesta obsoleta, identidad insuficiente sin creación, verificación explícita de la identidad existente, actualización de la reserva sin efectos y foco/teclado a 390 y 1280 píxeles. La regresión DOC120 de Retomar creación conserva sus 4 casos aprobados. La regresión nativa general doc110-perfil-importacion-behavior.test.cjs pasó sus dos suites, incluidas las pruebas anteriores de recepción, creación, valores y V2; tiempo aproximado 68 segundos. Compilación completa del proyecto /t:Compile aprobada en salida aislada C:\Users\maum_\source\repos\.tmp\doc136-build-creacion; la DLL activa no se sustituye.

La prueba manual reportada por el usuario indica importación completa en un lote nuevo, posiblemente 86: el ID no se verificó independientemente y ese reporte no acredita las nuevas acciones de creación. El lote 85/archivo 14972 permanece histórico, sin modificaciones. Recuperación asistida histórica aplazada; pruebas autenticadas de creación pendientes de autorización de ambiente/cuenta. Estos resultados no cierran 12.1 ni 12.3.

## Reevaluación de índices: tareas 9.1–9.6 — 2026-12-22

14 casos nativos aprobados con proveedor/repositorio simulados y núcleo real de persistencia: consulta sin efectos, éxito preservando plan/PDF/expediente, replay sin proveedor, conflicto de clave, rechazo persistente, historia documental, rechazo distinto, pausa, revisión obsoleta, cambio concurrente, rollback de auditoría, respuesta perdida, otro actor y permisos revocados.

11 pruebas de UI/navegador sintético aprobadas: capacidad estricta, separación de referencias de recepción y valores, servidor anterior, rechazo no elegible, cancelación/confirmación, rechazo nuevo, respuesta perdida con o sin resultado persistido, revisión obsoleta y foco/ancho a 390 y 1280. Regresión conjunta: 52/52 casos aprobados de recepción, confirmación, creación, Retomar creación e índices. Regresión nativa general: dos suites aprobadas, tiempo aproximado 61 segundos. Compilación completa aprobada en salida aislada doc136-build-values, sin sustituir DLL activa.

SQL real: 6/6 casos aprobados en contenedor MySQL 5.7 propio nuevo con marca de propietario verificada y puerto loopback. Se usa la recepción integral real del repositorio y staging, metadatos sintéticos mínimos de relación/propietario/TRD y el esquema del módulo. Cubre checkpoint vacío fijado y auditado sin almacenamiento, rechazo conservando recepción, rollback de auditoría con revisiones, descarte de respuesta tras commit y replay, revisión concurrente e historia documental excluida. No acredita ejecución SQL en MySQL 5.1 ni el recorrido autenticado/focal completo de la aplicación. El proveedor y la UI se verifican por separado; el corte de respuesta SQL se representa descartando el retorno después de confirmar, no cortando una red real.

Evidencia local excluida: .tmp/doc136-lab-ddb3ea3ce38e/sql-values-result.log; doc136-values-native-regression.log y doc136-values-ui-regression.log en el scratch del agente. Para reproducir, crear laboratorio nuevo con create-isolated-sql-lab.cjs y ejecutar run-isolated-sql.cjs --manifest <private.json> --values. El laboratorio de recepción/confirmación conserva su perfil propio; no se modifica para simular otro perfil. No se usaron cuentas reales ni se modificaron lotes 85/86. La matriz integral 12.1 y la E2E autenticada 12.3 permanecen pendientes.

## Almacenamiento V2 y cierre/continuidad — tareas 10.1–11.5, 2026-12-22

8 casos nativos V2 aprobados: consulta PREPARADO, retorno observado, AUTORIZADO sin retorno, consulta de commit positivo con revisiones antiguas, histórico negativo diferenciado, descarte de respuesta positiva tras commit, revalidación de relaciones y denegación por permisos/revisión. Se utilizan servicio y clasificadores reales con repositorio/checkpoint simulados; no son prueba SQL ni invocación del escritor real.

13 casos de UI/navegador sintético V2 aprobados: referencias públicas cerradas, decisión/cancelación positiva, resultado positivo al pedir cierre, AUTORIZADO, servidor anterior, respuesta perdida con/sin resultado registrado, nueva instancia con referencias, capacidades contradictorias, doble clic, lectura posterior fallida, almacenamiento de referencias no disponible y teclado/móvil a 390 píxeles. Regresión DOC133 de preparado y restauración: 18 casos aprobados. Cierre y continuidad: 17 casos existentes aprobados, incluidos pérdida de respuesta, límite de tiempo, documento divergente, cancelación, consulta sin replay y preservación del archivo excluido.

La regresión nativa general completa pasó sus dos pruebas Node en unos 57 segundos. Incluye RunCierreLote, RunContinuidadSegura/RunContinuidadControl y los ocho casos nuevos V2; prueba observación vencida, escritor vivo, revisión/permisos cambiantes, doble solicitud y núcleos de persistencia con dobles de transacción. Esos dobles no acreditan el rollback del servidor MySQL. Compilación completa /t:Compile aprobada en salida aislada doc136-build-retorno; no se sustituyó la DLL activa. Evidencia local excluida en scratch del agente: doc136-retorno-final.log, doc136-retorno-cierre-ui.log, doc136-final-native.log y doc136-build-retorno.log.

verify-documento.ps1 reproduce V2 y regresiones de preparado/restauración. verify-matriz.ps1 reúne las verificaciones locales de las fases y permite agregar los dos laboratorios SQL propios mediante manifiestos distintos; no ejecuta E2E autenticada ni presenta la matriz SQL de las siete fases como terminada. 12.1 y 12.3 siguen pendientes. No se alteraron los lotes 85/86 ni el archivo histórico.

## Verificación conjunta y candidato ampliado — 2026-12-22

verify-matriz.ps1 -SkipNative aprobó 96/96 pruebas de navegador/cliente, cero fallos, en unos 71 segundos. La regresión nativa se había ejecutado separadamente (dos pruebas Node aprobadas, unos 57 segundos). OpenSpec estricto, 15 comprobaciones de refinement y 84 documentales pasaron. Los hashes de las cinco superficies fuente protegidas coinciden con la línea base; la DLL activa no forma parte de esa comparación porque ya se encontró compilada externamente y se preservó.

El candidato local C:\Users\maum_\source\repos\.tmp\doc136-manual-candidate-retorno se generó desde cffad0c3ac0cdebbd296a2b0906438217b47bb80. PACKAGE_VERIFIED acredita siete archivos, catorce entradas Compile, hashes de payload y las dos evidencias SQL previas (15 recepción/confirmación y 6 índices); no reejecuta SQL ni prueba despliegue. SHA-256 de la DLL aislada: d96de3992b97fe22328bb176e1013703f2e749d62a8415da9023784dea97535a. La generación del paquete no reemplaza bin ni ejecuta instalación. Flujo y matriz vigentes sustituyen el diseño inicial en 06/07; 12.4 y 12.5 completadas al nivel documental, sin cerrar 12.1, 12.3, 12.6 ni 12.7.

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.

Seguimiento vigente: 60 tareas ejecutables, 56 completadas y cuatro pendientes (12.1, 12.3, 12.6 y 12.7). Las catorce tareas canceladas no se cuentan como completadas ni bloquean el cierre. Los recuentos y referencias a aplazamiento del 22 de diciembre son evidencia de la decisión anterior, sustituida por esta aclaración. No se han ejecutado nuevas pruebas de producto ni actuaciones en producción en esta actualización documental.

## Matriz SQL de las fases y ensayo de reversión — 2026-12-23

12.1 completada al nivel de integración aislada que sigue, sin E2E autenticada. La ejecución conjunta de verify-matriz.ps1 -SqlOnly terminó en código 0: DOC136_SQL_CASES_TOTAL=40 y DOC136_SQL_PHASE_GROUPS=7. Se reejecutaron los 15 casos reales de recepción/confirmación en su laboratorio y los 6 de índices en el suyo. El laboratorio nuevo doc136-lab-a2824a10dad0 (MySQL 5.7, puerto loopback 28422 y propietario comprobado) pasó 19 casos adicionales. No se usaron conexiones de la aplicación ni datos reales.

Los 19 casos usan preparación real del repositorio y los núcleos de persistencia de producto con comandos parametrizados y transacciones InnoDB reales. Cubren consulta del plan sin confirmar, acuses de inicio/parte de preparación descartados con consulta y replay, rollback de parte mediante fallo SQL deliberado en el laboratorio, resultado de creación con replay y rollback de auditoría, acuses V2 descartados en INICIO/AUTORIZAR/OBSERVAR/RESULTADO, rollback de cada una de las cuatro escrituras del resultado V2, recuperación de retorno observado con consulta/replay y rollback, cierre con consulta por clave/rollback, y continuidad que conserva el excluido/rollback. La evidencia comprueba estados, IDs, revisiones, auditorías y contador del escritor simulado: cero antes de autorizar o al recuperar; uno cuando el adaptador ya produjo el retorno. La preparación/recepción utiliza temporales reales y las guardias NTFS se conservan en los recorridos que las requieren.

Límites precisos: en el grupo nuevo las vistas de creación/V2/cierre/continuidad y el catálogo documental son sintéticos. El escritor y el creador externos están simulados; no se ejecuta ClassAlmacenamiento.vb. La consolidación agregada del repositorio se omite en los callbacks del núcleo V2; sus checkpoints y estados de archivo/intento sí se leen de MySQL. El cierre acredita su núcleo y lector de auditoría, no un recorrido de verificación física de todos los documentos en IIS. No acredita los cargadores integrales, autenticación, comportamiento bajo MySQL 5.1 ni la E2E 12.3. El fallo de preparación se provoca con una tabla/trigger de laboratorio que genera clave duplicada; el trigger se retira en finally. No se añade DDL de producción.

12.6 completada como ensayo de archivos offline. rehearse-doc136-package.cjs verificó los dos binarios reales: candidato d96de3992b97fe22328bb176e1013703f2e749d62a8415da9023784dea97535a y retorno dd92ac3a0ecb62b465b024cddd6c08b78ea2e31879b268d65f7e6fa4dd9de2e6 (compilación de índices previa al bloque V2 de UI; assets del commit c5ff238d). Ambos lectores aceptan los registros válidos de recepción, reevaluación, V2/PREPARADO y cierre, y rechazan evidencia alterada. El puerto de reclamación protegida está presente y sus validadores rechazan ejecutor antiguo, token incorrecto o revisión obsoleta. Estas lecturas de clases compiladas no abren conexiones ni ejecutan un escritor.

PASS_OFFLINE_PACKAGE_REHEARSAL en .tmp/doc136-rollback-RPLpMu: siete archivos activados en carpeta propia, propietario terminado sin restauración y guardián independiente que devuelve los siete a sus bytes anteriores. Dos copias de respaldo locales verificadas por archivo; evidencia sintética retenida y sitio activo/superficies protegidas sin cambios. No es instalación IIS, prueba de drenaje de solicitudes reales ni reversión productiva. Cuatro pruebas negativas adicionales pasan: declaración de efectos reales, prueba de lectores no vinculada al hash, ruta fuera del laboratorio y activación sin guardián.

Regresión final: dos pruebas Node de backend nativo más esas cuatro pruebas negativas, 6/6 aprobadas, unos 61 segundos. No hubo cambios de lógica de producto ni se repitieron las 96 pruebas UI ya aprobadas: la ampliación modifica solo arneses, verificadores y documentación. Registros excluidos: doc136-matriz-sql-final.log, doc136-native-validation-final.log, .tmp/doc136-lab-a2824a10dad0/sql-matrix-result.log y .tmp/doc136-rollback-RPLpMu/{result.json,readers.log}. Los intentos históricos continúan fuera de alcance. Permanecen abiertas 12.3 y 12.7; no se declara terminado DOC-136.

## Candidato final de validación local — 2026-12-23

Compilación completa aprobada con salida aislada doc136-build-validacion. El paquete versión 3 C:/Users/maum_/source/repos/.tmp/doc136-manual-candidate-validacion fue generado desde 5c3a1f2f923cc320787705ff1d3a671ff0c7ed5f y pasó PACKAGE_VERIFIED: siete archivos, catorce entradas Compile y hashes de los tres registros SQL (15/6/19 casos). SHA-256 de la DLL: 400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57.

Se repitió el ensayo con ese binario exacto: PASS_OFFLINE_PACKAGE_REHEARSAL en .tmp/doc136-rollback-P0wzon, con lectores de ambos DLL, guardián independiente, siete archivos restaurados, evidencia conservada y sitio activo intacto. El retorno sigue siendo dd92ac3a0ecb62b465b024cddd6c08b78ea2e31879b268d65f7e6fa4dd9de2e6 y sus assets c5ff238d. No hubo instalación IIS, HTTP, conexión SQL de la aplicación o E2E autenticada.

La validación OpenSpec estricta, las 15 comprobaciones de refinement y las 84 documentales pasaron; cinco fuentes protegidas mantienen sus hashes. 12.3 y 12.7 siguen abiertas. La solicitud de ambiente y usuario para la E2E está pendiente de respuesta; no se interpreta el tiempo transcurrido como autorización. La prueba manual debe preceder a esa E2E según lo solicitado por el usuario.

## Contexto E2E localizado en el repositorio — 2026-12-23

Ante la indicación del usuario de buscar los datos en el repositorio, se localizaron el sitio https://localhost/GestionDocumental-Docuarchi.net/, módulo GESTOR, cuenta LUZ.AGUILERA, usuario 141, empresa 2 y nivel 7. La identidad figura en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc117-alm01-autorizacion-propuesta-20261105.json; el nivel, módulo y URL están en tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json. Son referencias de configuración e identidad; la propuesta histórica no se reutiliza como autorización vigente ni acredita los permisos actuales. Las cuentas de consulta de gabinetes de DOC-135 corresponden a otro escenario.

La comprobación existente run-doc111-importacion-carpetas.cjs --profile tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json --scenario LOTE --check devuelve DOC111_CHECK=PASS; REAL_EXECUTION=false. Valida perfil y fixture, sin login, SQL o importación. La comprobación HTTPS anónima devuelve HTTP 200 en la raíz local, con validación normal del certificado; no se habilita la excepción TLS del perfil histórico. Estas comprobaciones no acreditan una E2E autenticada.

La DLL activa tiene SHA-256 453977088704b4723ce02ea7525a4ef7c4aff118cc80e68a0ff570f2fae209ad. La inspección de tipos GestionDocumental_Docuarchi.net.WebServiceImportacionCarpetas y GestionDocumental_Docuarchi.net.ConsultaRecuperacionDocumentoImportacionResultado confirma que no contiene ConsultarRecuperacionCreacion, ReevaluarValoresArchivo, capacidadVersion ni confirmacionDisponible. Por ello el sitio disponible no permite acreditar las ampliaciones de DOC-136. No se reemplaza esa DLL ni se modifica el sitio durante este diagnóstico.

El candidato final mantiene PACKAGE_VERIFIED, siete archivos y DLL 400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57. El paso siguiente es disponer de ese conjunto compatible en el ambiente de prueba, realizar la revisión manual solicitada y ejecutar una ventana nueva con recursos descartables. No se reutilizan lotes, nombres ni concesiones consumidas de DOC-111/DOC-133. El conductor compartido captura las credenciales por consola privada; no se buscan ni copian secretos en el repositorio. No se ejecutó importación, no se modificaron lotes 85/86 y 12.3/12.7 siguen abiertas: 58 de 60 tareas ejecutables completas.

## Actualización local autorizada y comprobada — 2026-12-23

El usuario solicita «actualiza» después de aclarar la diferencia entre código fuente y DLL activa. Se instaló el candidato verificado únicamente en Default Web Site/GestionDocumental-Docuarchi.net, cuyo directorio físico es este repositorio. Los seis activos de cliente ya coincidían con el paquete; se sustituyó solo bin/GestionDocumental-Docuarchi.net.dll. Su SHA-256 activo es ahora 400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57. Las cinco superficies fuente protegidas mantienen sus hashes; no hubo SQL ni cambios de configuración, staging o datos de importación.

La pausa fue exclusiva de la aplicación mediante app_offline.htm propio. El proveedor IIS WMI de AppDomain estaba disponible en esta ejecución; acreditó tres observaciones consecutivas sin dominios de esa aplicación antes de reemplazar el archivo. No se detuvo ni reinició DefaultAppPool. Se conservó una copia local de retorno y se retiró la pausa al finalizar. Un primer intento de sustitución falló antes de cambiar el binario por la conversión de null de PowerShell; se verificó DLL anterior intacta y pausa retirada antes de corregir esa llamada y completar la actualización.

Verificación posterior: siete archivos activos coinciden con el paquete, página raíz HTTP 200, propiedades capacidadVersion/confirmacionDisponible y métodos ConsultarRecuperacionCreacion/ReevaluarValoresArchivo presentes en la DLL. Las solicitudes JSON anónimas con solicitud null a ConsultarRecuperacionCreacion y ConsultarReevaluacionValoresArchivo devolvieron HTTP 401/código SESION_REQUERIDA, alcanzando el control de sesión sin operaciones de negocio. No se inició sesión ni se ejecutaron importaciones. La consulta SOAP WSDL falló al serializar el Dictionary de EnsayarReglas/EjemploPerfilImportacion, presente también en la DLL anterior; no se modifica ese contrato ni se usa WSDL como prueba del transporte JSON de la interfaz.

Evidencia local excluida: C:/Users/maum_/source/repos/.tmp/doc136-local-update-46650dc895a846b4a9bc11a9f1f3e9f3/result.json y http-check.json. El sitio local queda disponible para la revisión manual solicitada, previa a E2E. Esta actualización no acredita 12.3 ni cierra 12.7: se conservan 58/60 tareas completas. No se intervienen lotes 85/86 ni se publica a producción o remoto. La DLL de ejecución está excluida de Git; la entrega fuente ya está registrada en la rama local.
