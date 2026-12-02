# DOC-131 — Material local de Egresos preparado, 2026-12-01

## Resultado real: parada por presupuesto HTTP

La autorización explícita «autorizado» se registró para la ventana9d4c349bd739aac4418b56bd4a2f005b y el candidato70a26b5d. Dos consolas anteriores terminaron durante entrada privada, sin iniciar el hijo E2E; sus registros se conservaron en console-attempt-01/02. La tercera ejecutó una sola ventana real: consola2026-12-02T00:31:06.721Z–00:35:36.290Z (hora Bogotá2026-12-01), resultado **CONSUMED_STOPPED**, exit2, secretos liberados. No repetir esta autorización, plan ni comandos.

| Evidencia conservada | Resultado |
| --- | --- |
| Referencias |Plan117, lote65, raíz88, archivo4131; los mensajes duplicados repiten el mismo ID y no acreditan otra creación |
| Presupuesto nativo |600 HTTP,57 SELECT,2 sesiones; firstCode LIMIT_HTTP; retry0 |
| Fallo público del guion |DOC111_REOPEN_FAILED, etapa REC |
| Control final |COMPLETE; comprobación de deltas acotados y lectura de nombre, sin reenvíos |
| Resultado global |Sin DOC111_EGRESOS_RESULT/PASS;5.10 y6.3 siguen abiertas,37/39 |

El contador600 es el presupuesto global del ejecutor, incluyendo navegador y API, no600 PDFs ni600 intentos de almacenamiento. El corte por presupuesto cierra los contextos; la reapertura captura ese cierre como REOPEN_FAILED. No hay evidencia de un bloqueo de perfil causado por esta parada.

La secuencia productiva y los57 SELECT sitúan el fallo en la reapertura del round-trip de corrección, antes de ALMACENAR. Para llegar a ese punto el recorrido ya validó recepción/hash, creación confirmada de un expediente, materialización, rechazo409/CONFLICTO_REVISION con registro REGISTRADO, invariantes SELECT tras el rechazo y la misma observación INCIERTO tras reabrir y consultar desde la segunda sesión. La corrección posterior se envió con otra clave y devolvió un resultado validado. Son garantías parciales del flujo hasta la parada, no aceptación integral ni prueba física de un documento almacenado. Los contadores no son una traza nativa por etapa; la ubicación del fallo se deduce del código del recorrido y se contrasta con el log existente.

Se leyó únicamente el log IIS existente u_ex261202.log, sin HTTP/login/SELECT nuevos. En el intervalo de consola y dentro de la aplicación se observaron574 solicitudes:405 estáticas,127 de otras categorías de recursos,10 de página,8 de otros servicios y24 de API de importación. Incluye recepción200, dos AvanzarLote200, CorregirNombreArchivo409 a00:34:00Z, consultas diagnósticas200 y CorregirNombreArchivo200 a00:35:11Z; no hay un tercer AvanzarLote en el intervalo. Las múltiples cargas de página consumen gran parte del presupuesto. Ese subconjunto temporal no identifica por sí solo cada solicitud de los600 contados: puede incluir actividad simultánea y omitir recursos externos. No se reconstruyen cookies, cuerpos o referencias diagnósticas desde URLs.

Los SELECT del postflight comprobaron límites0..1 para plan/lote/expediente/documento y pudieron leer snapshotNombre. Como su sobre saneado conserva solo COMPLETE, no publica valores finales de esos conteos, identidad de expediente, revisión, corrección o filas diagnósticas. No se convierten esos datos no conservados en evidencia inventada. Desde la parada no se han hecho nuevas consultas de base de datos o reanudaciones. El runner no alcanzó su solicitud ALMACENAR; la confirmación física final por SELECT independiente sigue pendiente.

Próximo alcance propuesto: comprobar por lectura exclusivamente plan117/lote65/raíz88/archivo4131 y sus diagnósticos, original SHA y corrección vigente. Solo después, si la evidencia actual lo permite, continuar el mismo archivo con un único almacenamiento; cero nuevos planes/lotes/raíces/PDF, cero nuevas correcciones y sin replay del rechazo. Reutilizar controles DOC117/DOC131 y reducir recargas redundantes en el recorrido siguiente; no elevar silenciosamente600 ni volver a consumir esta ventana. La continuación requiere una propuesta ejecutable y una ventana autorizada propia, con credenciales privadas nuevas. No se ha preparado ni lanzado otra ventana en esta revisión.

Originales excluidos: execution-summary.json, safe-output.log, console-exit.json, approval.json y claim del ejecutor, conservados en `.tmp/doc131-egresos-9d4c349bd739/` y el almacén de leases existente. Revisión saneada: iis-review.json; estado derivado: window-state.json. No hubo cambios de producto, DLL, perfiles, DDL o datos durante el análisis posterior; no se reejecutaron suites locales sin cambios de código.

## Continuación: recorrido productor preparado

Tras «continua», se completó la composición del productor en el CLI/spec DOC111 actuales mediante `--egresos-profile`. El estado vigente es **PREPARED_NOT_AUTHORIZED**: sin claim consumido, login, HTTP, SELECT real, lote, documento, DDL o despliegue. Las secciones inferiores conservan el corte de preparación del material, anterior a esta ampliación.

El perfil y manifiesto operativo están excluidos en `.tmp/doc131-egresos-9d4c349bd739/profile.json` y `window.json`; `launch-args.json` conserva los argumentos concretos. Se verificó el PDF real por bytes/SHA y `--check` PASS sin consola o conexiones. Se enumeraron únicamente nombres/plataformas de DSN, confirmando MembershipUsers64-bit; no se leyó una cadena de conexión ni se conectó a MySQL. La primera enumeración fue denegada por el sandbox; se repitió como lectura elevada autorizada.

Flujo preparado: preflight SELECT de cuenta141/empresa2 y destino7, publicación45/configuración Egresos28, proveedor1-v1/fuente1846, definición de SQL11 y tabla de correcciones; después, login existente, un plan/lote/PDF/expediente, recepción y materialización. Una corrección con revisión desactualizada debe devolver exactamente409/CONFLICTO_REVISION y acuse diagnóstico REGISTRADO. Se comparan por SELECT original/correcciones/intentos/estado/eventos antes y después del rechazo. Se consulta la misma operación, se reabre y se abre una sesión nueva de la misma cuenta para comprobar persistencia. Luego se corrige con otra clave y revisiones vigentes, se almacena una sola vez y se comprueban IDs físicos con DOC117. Finalmente se releen rechazo INCIERTO y almacenamiento CONFIRMADO, cursor y estado de negocio inalterado por consultas. No se atribuye NO_INICIADO a la excepción.

La autorización lectora es separada de la concesión de escritura, acotada al lote/archivo/operaciones observados. `--diagnostic-profile`v1 conserva su contrato anterior; v2 admite exclusivamente el rechazo CONFLICTO_REVISION con certeza INCIERTO. No se fabrican referencias de operación. La DLL se compara antes/después y las huellas de código/driver forman parte del resultado cerrado. Se conserva un resumen saneado de contadores tanto al terminar como al fallar.

Límites instrumentados:600 HTTP (navegador y APIRequestContext),180 SELECT,2 contextos/sesiones,15min desde terminar la entrada privada, retry0/workers1/max-failures1. Cada recepción/plan/confirmación/fase permite un envío, corrección máximo dos. Las mutaciones de importación desde eventos de UI se bloquean para impedir duplicados del driver. Agotar presupuesto o fallar inesperadamente corta efectos posteriores; la ruta existente de postflight solo consulta y conserva el primer fallo. Los controles finales no tienen presupuesto extraordinario: si la conexión, el tiempo o la cuota impiden completarlos, la ventana queda fallida y su conservación integral no se acredita.

| Función modificada/creada | Ruta bajo `tools/e2e/` | Parámetros principales | Responsabilidad/retorno |
| --- | --- | --- | --- |
| validateWindow/readMaterial | tests/support/doc131-egresos.cjs | manifiesto, perfil | Contrato cerrado, referencia DOC131, PDF/bytes/SHA verificados |
| createBudget | tests/support/doc131-egresos.cjs | navegador, query, reloj | Proxy del contexto vigente y SELECT acotados; contadores/corte sin otro login |
| qualify | tests/support/doc131-egresos.cjs | query, manifiesto, perfil, login efímero | Calificación de autoridad/publicación/proveedor/esquema; expectativas solo en memoria |
| runProducerWindow | tests/support/doc131-egresos.cjs | sesión, perfil, PDF, manifiesto, autorización, query, openReader | Compone runSingleFileWindow DOC130 y runReadWindow DOC131; rechazo, reapertura, otra sesión y único guardado |
| safeResult/safeBudget | tests/support/doc131-egresos.cjs | línea, manifiesto | Salida cerrada, sin cuerpos/credenciales/datos de proveedor |
| runSingleFileWindow | tests/support/doc130-correccion-nombre.cjs | mismos argumentos; beforeCorrection para DOC131 | Reutiliza recepción/expediente/corrección/postflight; conserva DOC130v1/v2/v3 |
| createDriver/assertNameCorrectionAuthorization | tests/support/doc111-importacion-carpetas.cjs | sesión, perfil, concesión, opciones | Metadatos seguros del sobre; concesión DOC131 propia y esperas90/180s solo para sus recursos |
| main/spec actual | scripts/run-doc111-importacion-carpetas.cjs; tests/doc111-importacion-carpetas.spec.cjs | --egresos-profile y perfil DOC111 | Consola privada previa, ventana consumible antes de conectar, mismo spec/login/transporte |

Pruebas Nodev24.12.0:8 protocolos nuevos y137/137 en regresión compartida DOC118/125/127/130/131 PASS; transportes y SELECT sustituidos, sin DB/IIS. La primera corrida nueva tuvo4/6 PASS por una condición incorrecta del doble de transporte (comparación de dos undefined); se corrigió el fixture y se conservan los logs fallidos. La ampliación posterior añadió preflight/consola y verificó ocho protocolos. Discovery Playwright:3 casos en el mismo spec, sin ejecutar ninguno. No hubo cambios de producto/VB/UI/DLL; no se repitió MSBuild ni el harness nativo previo de27 casos.

Logs excluidos: `.tmp/doc131-egresos-producer-first.log`, `doc131-egresos-producer-schema.log`, `doc131-egresos-shared-regression.log`. Ninguna prueba local acredita persistencia MySQL, rollback real o nueva E2E PASS. D03 (acuse perdido), otra cuenta y variantes no recorridas siguen pendientes; esta ventana no cierra por sí sola D01–D05.5.10/6.3 siguen abiertas,37/39. La autorización de la ejecución real concreta será el último paso; no se reutilizan autorizaciones DOC130 ni claims históricos.

## Resultado

Solicitud del usuario: «tienes material para esta prueba? puedes crear el ambiente con egresos». Se creó una carpeta nueva de material local, sin login, HTTP, SELECT o escrituras de base de datos. No se creó todavía un lote en la aplicación ni se ejecutó una E2E real.

Carpeta que contiene únicamente el PDF para seleccionar al importar:

`D:\Pruebas\DOC131_EGRESOS_20261201_9d4c349bd739\DOC131-9d4c349bd739-EGRESOS_1846_20070226`

El directorio padre contiene `LEEME.txt` y `manifest.json`, fuera de la carpeta seleccionable. Los datos de preparación se conservaron también en `.tmp/doc131-egresos-9d4c349bd739/`; no se versionan el PDF, el manifiesto operativo ni datos de ejecución.

| Material | Valor verificado |
| --- | --- |
| Referencia de preparación |9d4c349bd739aac4418b56bd4a2f005b, no consumida por ejecución real |
| Archivo |1846.pdf; un único PDF,45405 bytes |
| SHA256 |3f7f7b1c60b905a11b57935ed57b4b9cd70e8de8e30194a59626f065913004ac |
| Procedencia |Copia del fixture Egresos ya verificado en DOC128; el original permanece intacto |
| Clave/fecha del caso |1846 /2007-02-26 |
| Carpeta |41 caracteres; el tercer segmento separado por `_` contiene20070226, compatible con la regla histórica de Egresos |
| Runtime activo |e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b; sin despliegue nuevo |
| Verificación local |PASS_LOCAL_MATERIAL_ONLY: inventario, bytes, SHA, segmento de fecha y DLL comprobados |

## Configuración candidata y escenario

Se prepara para IIS local `https://localhost/GestionDocumental-Docuarchi.net/`, módulo GESTOR, cuenta141/empresa2, destino PRUEBA-IMPORT7/gabinete10, perfil Egresos28/publicación45. Son referencias históricas del Egresos real previamente verificado; se debe comprobar su vigencia, permisos, configuración y fila1846 del proveedor antes de efectos nuevos. No se modifican perfiles, proveedores, tablas de integración Egresos o SQL11 para forzar el resultado.

El error propuesto es una revisión desactualizada en `CorregirNombreArchivo`, sobre un archivo nuevo previamente recibido y con expediente confirmado. Primera solicitud: misma identidad de archivo y revisión esperada incrementada deliberadamente en1; resultado previsto409/CONFLICTO_REVISION. Segunda solicitud distinta, con clave propia y revisiones actuales: una corrección explícita a `1846-DOC131.pdf`. Solo después se solicita un almacenamiento. No se corrompe, retira o reemplaza el PDF original para provocar un fallo.

En la captura actual este rechazo conserva certeza INCIERTO; no se debe convertir en NO_INICIADO a partir de una excepción. El caso demuestra mediante controles separados que el rechazo no produjo cambios de archivo o escritor. Las observaciones de error y éxito de corrección deben coexistir; una consulta del historial no corrige ni almacena.

Se amplió el harness nativo existente con `egresos_preparation_stale_revision_records_error_then_explicit_correction_without_writer`: usa el coordinador, la decisión de revisión del repositorio y la captura productivos, con repositorio en memoria y staging sintético. Reproduce el rechazo, conserva el diagnóstico público vinculado al archivo, acepta una corrección posterior con otra clave, verifica cero escritores/reservas/detenciones y conserva los bytes/nombre originales.27/27 casos DOC131 dirigidos PASS; no es una ejecución del proveedor Egresos, MySQL o IIS. El primer intento de compilar esta nueva prueba detectó referencias erróneas a propiedades del fixture, corregidas para reutilizar el staging existente; se conservan ambos logs locales. No hubo cambio de producto, DLL o necesidad de repetir compilación del producto.

## Alcance propuesto para la ejecución posterior

Máximos:1 plan,1 lote,1 raíz/expediente,1 PDF y1 documento nuevos;1 recepción,1 creación,1 materialización,2 solicitudes de corrección (un rechazo previsto y una versión confirmada),1 almacenamiento.600 HTTP/180 SELECT/2 sesiones/15min desde entrada privada; primer fallo inesperado detiene, retry0. Cero DDL, cambios de perfiles, borrados o modificaciones de lotes50/52/63/64. No se ha autorizado esta ejecución autenticada por el hecho de preparar los archivos.

Antes de lanzar todavía hace falta componer el recorrido productor dentro del CLI/spec DOC111 existente, con límites instrumentados, preflight de autoridad/esquema/proveedor y controles físicos DOC117. Reutilizar login/CSRF/transporte DOC111 y reapertura DOC119; no crear una configuración o login paralelo. El manifiesto de material no es el DTO del `--diagnostic-profile` actual y no se le debe pasar directamente. Ese segmento lector exige NO_INICIADO; el caso propuesto registra INCIERTO, por lo que su contrato de lectura también debe adaptarse de forma explícita, sin reclasificar la certeza.

La supresión de acuse, acceso de otra cuenta y otras variantes D01–D05 no se consideran cubiertas por el material local ni por esta prueba dirigida. Conservan su preparación/evidencia/aceptación propias.5.10/6.3 continúan abiertas,37/39 tareas. Las credenciales, cuando corresponda ejecutar una ventana autorizada, se introducirán únicamente en la consola privada existente; el usuario no necesita copiar SQL o comandos.

Comprobaciones locales excluidas: `.tmp/doc131-egresos-9d4c349bd739/verify-material.cjs`, `material.json`, `.tmp/doc131-egresos-controlled-preparation-fixed.log`. Estado: material local preparado; cero conexiones o efectos reales de aplicación.
