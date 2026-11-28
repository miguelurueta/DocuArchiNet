# DOC-128 — Implementación y verificación local, 2026-11-27

## Resultado

Implementación local en la carpeta principal, rama feature/DOC-128, sobre 2c0e5cf9. Fecha inicial civil elegida por importación, conservada en raíces/plan sin modificar configuración publicada o almacenamiento. Estado de tareas: 35/36; 7.7 aceptación autenticada permanece abierta. No se declara capacidad operativa de extremo a extremo ni archivo.

Último resultado real: [ventana operativa2fe10584,14/14 PASS](#resultado-lectura-operativa), con63 SELECT/270 HTTP/23 ASMX de lectura y postflight completo, sin mutaciones de negocio o retry. Los contextos94/95/97 y13/14 coinciden con apertura actual; las fallas anteriores conservan su procedencia. No completa los escenarios integrales fuera de esa ventana.

El [inventario único y tabla de funciones](../Diseno/design.md#doc128-inventario) detalla responsabilidades, consumidores, rutas, líneas, parámetros y retornos. No hay archivos VB nuevos ni DDL. Se ampliaron los arneses de prueba existentes; no se creó otro runner, autenticación, configuración Playwright o .env. La ampliación E2E posterior a9f0c80e4 se documenta al final; los resultados iniciales siguientes conservan su alcance histórico.

## Contrato final

- Regla: FuenteTipo=IMPORTACION solo en CAMPO_EXPEDIENTE:FECHA_INICIAL, FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10. Sin literal, proveedor, propiedad de expediente, segmentación o extracción de extensión. Publicación valida estructura; ensayo requiere fecha explícita.
- DTO raíz: fechaInicialImportacion As String opcional. Modelo de raíz y ejemplo: FechaInicialImportacion As String opcional. Omisión localizada de Nothing en documentos Newtonsoft.
- Respuestas de preparación clásica, estado y revisión segmentada: fechaInicialImportacion opcional. ASMX proyecta únicamente esos tres resultados para omitir la clave ausente; conserva envoltura/campos anteriores sin cambiar serializador global.
- Fecha exacta de años1000–9999, bisiesto válido, sin hora, recorte, UTC o día inferido. CONSTANTE conserva su significado anterior.
- Comprobación global en clásico y antes del subconjunto segmentado o retorno VALIDADA; comprobación adicional bajo bloqueo al registrar partes, guardar validación y sellar. El registro rechaza una parte discordante antes de insertarla. Se conservan revisión, transacción y comparación HuellaInventario.
- La fecha entra en las huellas de ejecución, nunca en Snapshot.Configuracion/Reglas o MismaPublicacion. Creación, recuperación e índices existentes consumen ValoresPlan. No hay cambios del escritor o contrato público.
- Sin raíces persistidas la consulta omite fecha. La ventana distingue selección local, revisión guardada y fecha recuperada; no usa localStorage/sesión/globales como autoridad de fecha.
- Cambiar fecha, perfil o inventario invalida revisión/consentimiento. Otra fecha usa nueva preparación/clave y conserva partes anteriores. No hay edición de fecha del lote confirmado.

## EJECUTADO_OK

| Comprobación | Resultado y límite |
| --- | --- |
| Captura anterior a modelos | Fixture de 13 documentos/huellas producido con VB anterior antes de ampliar propiedades. SHA256 759e5ebed29c25cbeb7a23c1a208e734b66b44893d6cfabd93c3edaf615b895f. Expectativas fijas verificadas después; no existe modo de regeneración en el test entregado. |
| Arnés .NET existente | 2/2 pruebas Node PASS; ejecuta reglas, ensayo con clasificación, planes, repositorios/autoridad mediante dobles, creación, herencia, recuperación y ASMX sintético. La prueba envolvente exige las tres salidas DOC128 para demostrar que se ejecutaron los casos nuevos. |
| Regresión JS/cliente/navegador/soporte | 164/164 PASS, 0 fallos, 0 omitidas. Incluye editor, cliente, particionado, tamaño, navegador local y soporte E2E mediante dobles. Son166 pruebas Node únicas con el arnés anterior; no es un conteo de escenarios reales. |
| Ampliación final de navegador | El mismo caso DOC128 volvió a pasar tras añadir comprobación de segunda clave/preparación, partes anteriores intactas y ausencia de fechas en localStorage. No se suma otra prueba única al conteo166. |
| Sintaxis | node --check correcto en18 archivos JS/CJS cambiados; los dos archivos del ajuste final de prueba se comprobaron otra vez. |
| Compilación de la aplicación | MSBuild del vbproj real Debug/AnyCPU net461, exit0, 0 errores y308 advertencias del proyecto. Salidas e intermedios en .tmp/doc128-build; sin reemplazar DLL del IIS activo. El arnés aislado no se usa como sustituto de este build. |
| D-RI-07 | ok=true:10 archivos y24 funciones intactos respecto de baseline95d7c8d377a960e551b62757c21c50d441e205d5. No equivale a ejecutar almacenamiento. |
| Planificación | OpenSpec --strict válido y opsxj:refine --sync PASS,15 comprobaciones de trazabilidad/perfil. |
| Revisión de entrega | Rutas/enlaces, tareas/D-RQ y git diff --check verificados antes del commit. |

### Comandos reproducibles y resultados

Desde la raíz:

- node --test tests/doc110-perfil-importacion-behavior.test.cjs — PASS 2/2. Log local .tmp/doc128-behavior.log.
- node --test --test-concurrency=1 tests/doc110-perfil-importacion-editor.test.cjs tests/doc110-perfil-importacion-client.test.cjs tests/doc111-importacion-carpetas-client.test.cjs tests/doc120-preparacion-segmentada.test.cjs tests/doc120-preparacion-tamano.test.cjs tests/doc120-segmentada-browser.test.cjs tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs tools/e2e/tests/doc114-plan-serialization.test.cjs — PASS164/164. Log .tmp/doc128-regression.log.
- node --test --test-name-pattern=DOC128 tests/doc120-segmentada-browser.test.cjs — PASS1/1 tras extender el mismo caso; log .tmp/doc128-browser-date-final.log.
- MSBuild.exe GestionDocumental-Docuarchi.net.vbproj /t:Build /p:Configuration=Debug /p:Platform=AnyCPU /p:OutputPath=.tmp/doc128-build/bin/ /p:BaseIntermediateOutputPath=.tmp/doc128-build/obj/ /p:IntermediateOutputPath=.tmp/doc128-build/obj/Debug/ /p:DeployOnBuild=false /p:UseSharedCompilation=false /v:minimal /nologo — exit0. Ejecutable VS18 Enterprise de MSBuild; log .tmp/doc128-build.log.
- node tools/diagnostico/verify-radicacion-storage-freeze.cjs — PASS.
- openspec.cmd validate doc-128-importacion-actualiza-fecha-inicial --strict — válido.
- npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-128 --sync — PASS.
- node .tmp/doc128-delivery-audit.cjs y git diff --check — auditoría local de entrega; script/datos excluidos de Git.

## Cobertura FI y límites — corte local anterior a la autorización

| ID | Evidencia local EJECUTADO_OK | Integración real NO_EJECUTADO |
| --- | --- | --- |
| FI-01 | Perfil anterior omite parámetro; suites históricas/editor y payload preservados. | Perfiles históricos en ambiente autorizado. |
| FI-02 | JSON/huellas fijos de perfil, raíces, ejemplos, estado, manifiesto, plan1/2, fragmentos y recuperación preservados. | Lectura/reanudación de planes históricos persistidos reales. |
| FI-03 | Estructura exclusiva, ensayo con copia tipada y falta de fecha; editor normaliza sin cambiar historia. Suite FI-03 real preparada en DOC110. | Publicación/ensayo HTTP real de un perfil de prueba del nuevo modo. |
| FI-04 | Dos lotes con fechas distintas, varias raíces en el cliente y publicación intacta. | Importaciones reales independientes de la misma publicación. |
| FI-05 | Bisiesto, rango, ausencia/vacío, fecha imposible, hora, espacios y tipo JSON incorrecto; fecha civil sin UTC. | Contrato HTTP/cliente servido en ambiente autorizado. |
| FI-06 | Fechas distintas en partes distantes bloquean RAICES/ARCHIVOS y retorno idempotente, en parcial/completo. | Concurrencia y exclusión MySQL reales; el control bajo bloqueo se revisó en código, no se acredita con un doble. |
| FI-07 | Proyecciones, JSON, clonado/fragmentación/reconstrucción y límites incluyen la propiedad. | Persistencia/lectura MySQL y ambos recorridos HTTP reales. |
| FI-08 | Estado sin raíces no inventa fecha; consulta con raíces la devuelve; pérdida de respuesta conserva dato/identidad. | Pausa, recarga y recuperación con partes reales y respuestas perdidas. |
| FI-09 | Época invalida respuesta tardía; cambiar fecha invalida confirmación, crea nueva clave y conserva partes previas en navegador sintético. | Carreras de navegador/servidor en entorno real. |
| FI-10 | Rango inicial/final rechazado e índice heredado consume fecha de ValoresPlan mediante coordinador real con puertos sintéticos. | Verificación física del índice heredado en la base autorizada. |
| FI-11 | Creador recibe fecha fija, confirmación repetida no reelige publicación/reloj y materialización no reconsulta en replay. | Creación/verificación/reanudación documental real. |
| FI-12 | Calendario vacío y etiquetado, error asociado, ancho móvil, solo lectura de publicados, foco y reglas contraídas conservados. | QA del producto servido y cuenta real de prueba. |
| FI-13 | Recurso ajeno rechazado antes de proyectar fecha, DTO cerrado y regresión de permisos/CSRF/consultas existentes. | Permisos/ámbito/propietario/cookies/CSRF y lectura sin efectos reales. |
| FI-14 | D-RI-07 intacto; regresión histórica local correcta. | Egresos y carga individual reales sin cambios de metadatos/almacenamiento. |

## FALLIDO

No quedan fallos abiertos en las comprobaciones locales. Durante el desarrollo se corrigieron un cast de prueba al DTO interno (ahora verifica la proyección ASMX), fixtures incompletos de fecha canónica/confirmación y la ubicación visible de la fecha en el render final de la vista. Los resultados informados corresponden a las ejecuciones finales correctas.

## NO_EJECUTADO — corte anterior a la autorización

En este corte todavía no se habían ejecutado login/autenticación, consultas MySQL reales, E2E real o carga de documentos. Los apartados de ejecución autorizada posteriores actualizan esa evidencia. AGENTS.md y tools/e2e/AGENT-RUNBOOK.md exigen autorización explícita del ambiente, cuentas, datos y efectos de DOC-128; las ventanas de otros tickets no se heredan. La tarea7.7 exige la cobertura integral, además del alcance focalizado autorizado.

Para preparar la ventana: concretar URL/runtime y backend compatible, cuentas y ámbitos autorizados, publicaciones/destinos descartables y efectos máximos; reutilizar los perfiles/runners/SELECT existentes. El perfil DOC111 acepta fechaInicialImportacion opcional solo como fecha civil exacta; el driver comprueba ValoresPlan, fecha física de los expedientes y replay. DOC114 conserva la propiedad en sus comparaciones del manifiesto. La suite FI-03 DOC110 requiere fixture explícito con IMPORTACION y ejemplo tipado; no añade ese escenario a fixtures históricos.

Publicar backend y los seis recursos versionados conjuntamente según el proceso existente. No habilitar perfiles IMPORTACION antes de esa compatibilidad. Mientras existan preparaciones/lotes del nuevo modo abiertos, conservar lector compatible; no volver a código que rechaza el JSON, ni convertir fechas/reglas silenciosamente. No se autoriza esa publicación por tener un build local.

Evidencia saneada en esta carpeta; logs, salidas y datos de ejecución en .tmp excluido. Ningún secreto o dato operativo se incorpora a Git.

<a id="reutilizacion-e2e"></a>
## Ampliación: reutilización E2E existente

La revisión quirúrgica detectó que FI-03 no estaba conectado a la consola DOC110, que safeResult descartaba importDateVerified y que DOC113 usaba botones anteriores. Se reabrió7.3 durante la corrección y se vuelve a completar por integración/verificación local;7.7 permanece abierta. No se hereda autorización de otros tickets.

| Recorrido | Integración preparada | Límite de la evidencia |
| --- | --- | --- |
| DOC110 --import-date | Selecciona exclusivamente FI-03; consola privada, DSN SELECT y Playwright existentes, huella del fixture, referencias de perfil/versión, cero retries/redirecciones y resultado obligatorio. | Publica un perfil descartable al autorizarlo; el --check local no concede ese efecto ni prueba HTTP real. |
| DOC111 REC | safeResult conserva la evidencia de fecha y la exige cuando el perfil la declara. El driver ya comprueba fecha física y replay. | Ejecución real y herencia del índice requieren recursos/cuentas/efectos propios. |
| DOC114 PLAN-FI | Dos fechas, misma publicación y parejas clásica/segmentada; nueve intentos, cuatro planes y cinco rechazos. Consulta con/sin raíces, fragmentos con hashes y comparación de valores; parte RAICES3 discordante rechazada sin inserción/revisión nueva. Publicación y efectos documentales se comparan mediante SELECT. | Solo metadatos; deja tres preparaciones segmentadas (dos selladas y una con dos partes), sin confirmar lotes o enviar PDF. No acredita contención/concurrencia MySQL real. |
| DOC113 UI-FECHA | Dos revisiones clásicas, calendario vacío, error asociado/foco, móvil, fecha revisada e invariabilidad del primer plan; máximo dos solicitudes y cero confirmaciones. Se verifican los seis assets servidos. | Recorrido ejercitado localmente con Chromium/transporte sintético; IIS y cuenta real pendientes. |
| DOC113 --confirm | Rechazo previo al login. Confirmar e importar puede recibir, crear y almacenar; supera el alcance antiguo de solo confirmar. | Usar el recorrido DOC111 y su autorización específica para los efectos documentales completos. |

El ejemplo [PLAN-FI](../../../../../tools/e2e/profiles/doc114-import-date-session.profile.example.json) usa test.invalid, DSN e IDs sintéticos. Antes de una ventana se prepara una copia local excluida con URL/runtime, identidad, publicación compatible, destino e inventarios revisados. La misma matriz admite una publicación completa o parcial; ejecutar ambos modos exige sus recursos y límites explícitos. Los casos de concurrencia, pérdidas de respuesta y regresiones FI-01/02/10/11/13/14 conservan las obligaciones de7.7; los nueve intentos no equivalen a cubrir esos catorce criterios completos.

La prueba local reutiliza runDateUi de DOC113 dentro del fixture Chromium existente. Detectó que render restauraba el foco al botón después de enfocar el calendario inválido. Se corrigió la prioridad de restauración y se versionó únicamente ImportacionCarpetasVista.js a doc128-fecha-inicial-20261127-2. El recorrido completo pasa con foco, error asociado, dos fechas y primer plan intacto.

EJECUTADO_OK en esta ampliación:

- Regresión local179/179, cero fallos/omitidas: node --test --test-concurrency=1 tests/doc110-perfil-importacion-behavior.test.cjs tests/doc110-perfil-importacion-editor.test.cjs tests/doc110-perfil-importacion-client.test.cjs tests/doc111-importacion-carpetas-client.test.cjs tests/doc120-preparacion-segmentada.test.cjs tests/doc120-preparacion-tamano.test.cjs tests/doc120-segmentada-browser.test.cjs tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs tools/e2e/tests/doc114-plan-controls.test.cjs tools/e2e/tests/doc114-plan-serialization.test.cjs tools/e2e/tests/doc110-safe-request.test.cjs. Log .tmp/doc128-e2e-reuse-regression.log. Incluye los dos ensayos nativos; no sumarlos otra vez.
- MSBuild real Debug/AnyCPU net461, cero errores y308 advertencias. Salidas/intermedios .tmp/doc128-e2e-build/bin y obj; log .tmp/doc128-e2e-build.log. No se reemplazó la DLL de IIS.
- Descubrimiento Playwright --list de las cuatro suites:16 tests, incluidos FI-03, PLAN-FI y UI-FECHA; no se ejecutaron sus cuerpos.
- --check de PLAN-FI valida el ejemplo y sus nueve intentos sin consola, autenticación o base de datos. Las pruebas locales también validan el --check de DOC110.
- Sintaxis de los JS/CJS modificados, OpenSpec --strict, auditoría de refinement, diff e inventario y D-RI-07 verificados al cerrar la entrega.

Preparación local reproducible desde la raíz, sin conexión a la aplicación:

```powershell
node tools/e2e/scripts/run-doc114-plan-importacion.cjs --session tools/e2e/profiles/doc114-import-date-session.profile.example.json --scenario PLAN-FI --check
```

Selectores futuros, únicamente tras revisar recursos y autorizar ambiente/cuentas/efectos: test:doc110:session -- --import-date --profile RUTA_PERFIL_LOCAL --fixture RUTA_FIXTURE_LOCAL; test:doc114:plan -- --session RUTA_SESION_LOCAL --scenario PLAN-FI; test:doc113:ui -- --profile RUTA_PERFIL_LOCAL_CON_FECHA --scenario UI-FECHA --alternate-date FECHA_CIVIL_DISTINTA. Se invocan mediante npm.cmd --prefix tools/e2e run y reutilizan la consola actual. No hay comando de ejecución real acreditado en esta entrega.

Al cerrar esta ampliación local, todavía no se habían ejecutado autenticación, SQL real, aceptación contra IIS/MySQL o carga. La ejecución autorizada descrita a continuación actualiza esos resultados. Estado35/36;7.7 bloquea el archivo y la declaración operativa integral. Concurrencia real, cambios de permisos y despliegue no se acreditan por estas pruebas locales.

## Ejecución autorizada: control de selección

El usuario autorizó la ventana3b2b52cbc82d2d003063c91ed8e5e66c para IIS local GESTOR: máximo1 perfil/publicación,13 preparaciones,8 planes,3 preparaciones segmentadas,2 lotes,4 expedientes y4 documentos, sin borrados/permisos/despliegues. Credenciales introducidas en consola privada; solo memoria. La lectura previa autenticada identificó cuenta141/empresa2, nivel7, gabinete10 y publicación base24/38, que se conserva.

El primer lanzamiento FI-03 terminó FALLIDO antes de ejecutar su cuerpo: el grep ^FI-03: no coincide con el título completo que Playwright construye con el nombre del archivo. La reproducción local --list dio0 tests. Cero altas, preparaciones, lotes o documentos por ese lanzamiento. La ventana se detuvo y liberó las credenciales. Se corrigió a FI-03: y el test local de la consola ahora ejecuta --list usando los argumentos reales del selector y exige exactamente1 test; pasó. Es un fallo del selector, no un resultado funcional de DOC128. La continuación requiere una ventana nueva dentro del alcance ya autorizado; no se repiten operaciones de negocio ni se reutiliza una ventana consumida.

La ventana53abf9c15bfaf72a6f1cc33a8b5e9def obtuvo FI-03 PASS: perfil30/version47. PLAN-FI verificó los planes95/96 clásicos y97/98 segmentados y los cuatro rechazos clásicos; el test agotó su límite de300000ms en CONTROL_BEFORE de mixed-segmented. El reporte conserva timedOut, duración300011ms; no se reclasifica como PASS. Se revisó el checkpoint y se continuó con cuenta141/empresa2, conservando esos cuatro planes y las preparaciones10/11.

La continuación4f161723f370c6c5c68074904d3e11c4 revalidó los cuatro planes por HTTP y SELECT, comprobó igualdad de valores entre transportes y ejecutó únicamente el caso pendiente con los helpers existentes. Preparación12: tercera parte discordante rechazada sin inserción ni cambio de revisión; publicación intacta. PLAN-FI queda verificado por tramos, con la invocación original timedOut conservada. Sin nuevos perfiles o planes por esa continuación.

UI-FECHA se detuvo antes de preparar su primer plan por DOC113_MOBILE_OVERFLOW: medía scrollWidth de toda la página legacy. Se acotó la verificación al calendario y a su diálogo dentro de375px; ambos deben tener ancho positivo y quedar completamente dentro del viewport. La regresión Chromium existente incorpora ahora una página de1200px de ancho y el recorrido pasa1/1. Es una corrección del alcance de la prueba; no se modificó el producto para ocultar el fallo. Credenciales liberadas al detenerse. Restan cuatro preparaciones (dos UI/dos REC), cuatro planes, dos lotes y cuatro documentos; ningún perfil/publicación adicional autorizado.

La ventana3133537baa60d75d35a29e26242e0949 obtuvo UI-FECHA PASS contra IIS y los seis assets coincidentes: planes99/100, calendario vacío, error asociado/foco, móvil375px, cambio de fecha y primer plan conservado. El primer REC creó plan101/lote58 y completó recepción, creación de dos expedientes, almacenamiento de dos documentos, verificación física y replay de sus comandos; después falló en la reapertura por DOC111_REOPEN_FAILED. No es un REC PASS original. El helper esperaba el campo de referencia antes de abrir el menú moderno.

Se corrigió reopen reutilizando consult de DOC119, con espera explícita del acceso moderno y navegación domcontentloaded. --verify-lot admite ahora EXPEDIENTE además de LOTE con efectos/descarte desactivados; preserva y exige importDateVerified cuando corresponde. La prueba local reproduce que el campo no existe hasta abrir el menú y consultar:74/74 pruebas de soporte PASS y4/4 comprobaciones dirigidas tras la espera de inicialización. El ejemplo PLAN-FI declara900000ms para los controles SELECT, sin ampliar tiempos del servidor. La continuación debe verificar el lote58 exclusivamente por lectura y ejecutar solo el lote de fecha2025-04-01. Queda1 preparación/plan/lote y2 expedientes/documentos; no repetir las escrituras de58.

<a id="resultado-e2e-autorizada"></a>
## Resultado vigente: ventana E2E autorizada completada

La continuación2f0043bf70c90d9deb9df1f872f563d3 terminó REAL_PASS/FINISHED. Se ejecutaron los runners existentes contra https://localhost/GestionDocumental-Docuarchi.net/, módulo GESTOR, cuenta141/empresa2/nivel7/gabinete10. HEAD de los recorridos finales765f256fa384fdacb866e5971800bd5ca8f4a86f. Se mantuvieron los recursos ya creados y se consumieron únicamente los efectos restantes. Credenciales liberadas al terminar y consola cerrada naturalmente; ninguna contraseña, cookie o cadena de conexión forma parte de la evidencia.

| Recorrido autorizado | Resultado y evidencia real |
| --- | --- |
| FI-03 / DOC110 | PASS en53ab: perfil30/version47 publicado y ensayado; fecha tipada válida, ausencia rechazada y publicación base24/38 conservada. |
| PLAN-FI / DOC114 | Verificado por tramos53ab/4f: cuatro planes95–98, dos fechas por transporte clásico/segmentado y cinco rechazos. Continuación releyó los cuatro planes; preparación12 rechazó la tercera parte discordante sin insertarla ni cambiar revisión. La invocación original conserva timedOut; no se presenta como un test original PASS. |
| UI-FECHA / DOC113 | PASS en3133: planes99/100, calendario vacío, error asociado/foco, móvil375px, dos fechas y primera revisión intacta; cero confirmaciones. Se contrastaron los seis assets servidos. |
| DOC111 primer lote | Plan101/lote58: dos expedientes/documentos y fecha2024-02-29. La invocación original conserva REOPEN_FAILED tras completar efectos y replay. --verify-lot58 en2f00 pasó exclusivamente por lectura: completedVerified, reopenUnchanged e importDateVerified. No se repitieron escrituras. |
| DOC111 segundo lote | PASS en2f00: plan102/lote59, dos expedientes/documentos y fecha2025-04-01; REC01/02, barrera, IDs/índices, replay y reapertura correctos; importDateVerified=true. |
| Control final SELECT |8 planes,2 lotes,4 expedientes y4 documentos distintos. Expedientes698/699 del lote58 tienen2024-02-29;700/701 del59 tienen2025-04-01. Documentos19264–19267. Publicación base24/38 intacta. |

Efectos totales dentro del máximo autorizado:1 perfil/publicación,13 intentos de preparación,8 planes,3 preparaciones segmentadas,2 lotes,4 expedientes y4 documentos. Cero borrados, cambios de permisos o despliegues. No reutilizar esta autorización consumida para nuevas altas/importaciones. Los manifiestos, checkpoints, estados y datos de ejecución permanecen en .tmp/doc128-e2e-* y tools/e2e/artifacts, excluidos de Git; esta tabla conserva solo referencias saneadas y conclusiones verificadas.

DLL activa observada SHA25603939595393aa3f01838bfccc1da653e6b4dbfa9edbd8c1e16f3303e6caecff8. Se comprobó compatibilidad del runtime antes de la ventana. El build aislado no reemplazó esa DLL y no se afirma despliegue del binario candidato.

Regresión final después de corregir la reapertura:181/181 PASS, cero fallos/omitidas, con el mismo comando de once suites registrado en la ampliación anterior; log .tmp/doc128-authenticated-followup-regression.log,119528ms. Incluye los dos ensayos nativos, sin sumarlos otra vez. Build real net461 previo reutilizable: fuentes compiladas sin cambios posteriores, cero errores/308 advertencias. OpenSpec estricto, refinement15 comprobaciones, D-RI-0710 archivos/24 funciones, fixture histórico e inventario/enlaces verificados al consolidar la evidencia.

### Cobertura real y pendientes de7.7

FI-03 está ejecutado en la publicación de prueba. FI-04 y FI-11 cuentan con dos importaciones reales de la misma publicación, fechas físicas, replay y reapertura, conservando la recuperación por lectura del primer lote. FI-05/06/07/08/09/12 tienen comprobaciones reales concretas de fechas, ambos transportes, parte discordante, recuperación y calendario descritas arriba; eso no acredita todas sus variantes.

La aceptación integral FI-01–FI-14 sigue pendiente: perfiles/planes históricos reales FI-01/02; todas las variantes HTTP de rango/hora/tipo FI-05; modo parcial y contención concurrente FI-06; pérdidas reales de respuesta/carreras FI-08/09; índice heredado físico y rango inicial/final FI-10; matriz de otro usuario/ámbito/CSRF FI-13; egresos y carga individual reales FI-14. Esta ventana usó COMPLETO_OBLIGATORIO/EXPEDIENTE y no configuró un índice heredado de la fecha. No se inventa QA humana. Estado35/36:7.7 permanece abierta y no se archiva el cambio ni se declara aceptación operativa integral.

<a id="preparacion-restante-77"></a>
## Continuación de7.7: cobertura pendiente y primer bloque preparado

Después de la ventana consumida se preparó PLAN-FI-NEG dentro de la suite/selector DOC114 existentes. [Fixture ilustrativo](../../../../../tools/e2e/profiles/doc114-import-date-negatives.profile.example.json):17 casos cerrados, tres publicaciones del mismo nivel y ambiente, una de origen IMPORTACION completo, otra IMPORTACION parcial y una histórica CONSTANTE/CARPETA. URL test.invalid e identidades/versiones del ejemplo son sintéticas: el --check no valida un ambiente real ni autoriza ejecutarlo.

Los14 negativos de contrato son ausencia, null, vacío, blancos inicial/final, fecha imposible, año0999/10000, hora, zona, número, booleano, objeto y array. Se añaden mezcla parcial clásica, mezcla parcial segmentada con rechazo de la tercera parte y propiedad inesperada para el perfil histórico. Se comprueba que el manifiesto sea válido salvo la fecha examinada, se exigen códigos concretos y se contrasta por SELECT el origen/política publicados antes del primer POST. Cada caso contrasta planes/lotes/expedientes/documentos antes/después; el segmentado conserva exclusivamente sus dos primeras partes. No hay llamadas a validar/sellar, confirmar, recibir, crear expedientes o almacenar en este bloque.

Si el servidor acepta inesperadamente un negativo, se conserva inmediatamente cualquier referencia de plan y se detiene todo sin reintento o siguiente caso. El resultado sano exige17 rechazos, cero planes nuevos y publicación intacta. El selector ahora usa el sufijo de título DOC114 + escenario + $: PLAN-FI no selecciona además PLAN-FI-NEG. El test local ejecuta el --list con los argumentos reales de ambos y exige exactamente un test por selector.

EJECUTADO_OK local: cuatro ensayos nuevos de comportamiento/descubrimiento y regresión completa185/185 PASS, cero fallos/omitidas. Log .tmp/doc128-remaining-preparation-regression.log,141205ms; incluye los dos ensayos nativos, sin sumarlos otra vez. No cambió producto VB/JS, binario IIS, configuración, dependencias o framework. La compilación real previa sigue correspondiendo a las fuentes compiladas intactas. NO_EJECUTADO real: este nuevo bloque completo; no hubo nueva autenticación, SELECT o escritura real durante su preparación.

Comando reproducible sin autenticación desde la raíz:

```powershell
node tools/e2e/scripts/run-doc114-plan-importacion.cjs --session tools/e2e/profiles/doc114-import-date-negatives.profile.example.json --scenario PLAN-FI-NEG --check
```

### Auditoría de reutilización para los pendientes

| Pendiente | Reutilización encontrada | Preparación que aún exige la integración real |
| --- | --- | --- |
| FI-01/02 históricos | assertPreparation comprueba omisión; createPlanControls.verifyPlan reconstruye esquemas1/2 y contrasta fragmentos/hashes. readExisting conserva un plan clásico por ID/huella. | Seleccionar referencias históricas de prueba por SELECT; readExisting solo devuelve directamente el resultado clásico, por lo que la lectura histórica segmentada debe reconstruirse con los helpers de revisión existentes. Recorrido UI de perfil antiguo y comparación con la línea base fija, sin regenerarla. El rechazo del valor inesperado en PLAN-FI-NEG es solo una parte de FI-06, no acredita FI-01/02 completos. |
| FI-05/06 contrato/parcial | PLAN-FI-NEG listo localmente; createProfileAdministrator/preparePartialProfile de DOC111 ya crean una copia parcial sin editar la publicación fuente. | Una publicación parcial nueva, clonada de la de prueba30/47, y ejecución autorizada de17 casos. El rechazo segmentado comprueba exclusión de la parte discordante, pero no demuestra una carrera entre dos sesiones. |
| FI-06 concurrencia | createPreparationClient, prepareSegmented y controles de partes de DOC114; revisiones y bloqueo del repositorio existentes. | Preparación propia, dos sesiones, barrera explícita antes de validar/sellar y control SELECT de resultado obsoleto. El bloqueo no se acredita con pruebas sintéticas ni con el rechazo secuencial ya ejecutado. |
| FI-08/09 recuperación/carreras | prepareSegmented consulta sin/con raíces; suites DOC120 de navegador ya ejercitan invalidación y pérdida de respuesta con transporte local. | Conectar ese control de respuestas al HTTP real, conservar claves/referencias y recuperar por consulta; no convertir el resultado incierto en replay de escritura. Preparación propia y límites antes de ejecutar. |
| FI-10 herencia/rango | DOC111 runRec y createSelectControls.verify comprueban valores/índices físicos; resolvedor y coordinador conservan el contrato EXPEDIENTE. | Identificar índice FECHA existente compatible y perfil de prueba con su herencia y fecha final; publicar mediante administración existente y comparar plan, expediente e índice. El perfil30/47 actual no configura esa herencia. |
| FI-13 autoridad/CSRF | DOC119 runSeg01Other deniega ConsultarLote/CSV de otro propietario; RequestGuard/transportes y sesiones existentes. PLAN-03 contiene otros negativos y un puente de revocación. | Cuenta secundaria y referencias ajenas nuevas para preparación/plan, además de CSRF/JSON cerrado y SELECT sin efectos. DOC119 no cubre por sí solo preparación/plan. PLAN-03 modifica permisos: no ejecutar su puente dentro de una ventana de cero cambios de permisos. |
| FI-14 egresos/individual | El runner workflow existente ejecuta inspectProductionDocumentUploadPreviewUi, que sí recorre carga real para production-document-upload-execution con expediente parametrizable. DOC117 contiene controles físicos y coexistencia; D-RI-07 permanece intacto. | Datos/expediente/archivo nuevos, autoridad, huellas de metadatos antes/después y controles físicos. El adaptador production-document-upload devuelve READY y count0 por sí solo: eso no acredita almacenamiento. La coexistencia histórica DOC117 fija expediente467 y otros recursos: no reutilizar esa ventana consumida. La inspección de longitud de egresos tampoco sustituye su importación real. |

### Ventana concreta propuesta para PLAN-FI-NEG

Estado PREPARED_NOT_AUTHORIZED. IIS local HTTPS/GESTOR, cuenta de prueba141/empresa2, nivel7/gabinete10 y DSN MembershipUsers para RA/DA con credenciales efímeras de solo lectura. Usar como fuentes las publicaciones de prueba30/47 y24/38; conservar ambas y los lotes58/59. Publicar como máximo una copia parcial nueva de30/47, modificando únicamente ModoIntegridad/AmbitoIntegridad de la copia y sus identidades nuevas. Se releen identidad, autorización, publicaciones, catálogo, binario/assets y línea base antes de escribir; cualquier diferencia no revisada detiene la ventana.

Máximos:1 perfil y1 publicación nuevos;17 intentos (16 clásicos y1 inicio segmentado),1 cabecera segmentada con2 partes RAICES persistidas y tercera rechazada; cero confirmaciones/lotes/expedientes/documentos/cargas, borrados, cambios de permisos o despliegues. Se esperan cero planes nuevos; si un defecto acepta un negativo, como máximo un plan antes de detenerse y conservar su referencia para revisión. Controles exclusivamente SELECT y cero retries. La asignación del ID de la copia parcial ocurre después de crearla; no se rellenan IDs ficticios para ejecutar.

Manifiesto y enlaces de ejecución en .tmp/doc128-fi-neg-window, excluidos de Git, con hashes de recursos y autorización falsa. El comando real será el selector DOC114 existente con --session RUTA_RUNTIME_REVISADA --scenario PLAN-FI-NEG; la consola privada solo se abre después de autorizar este alcance. La autorización anterior agotó sus efectos y no se amplía al preparar este manifiesto. Este bloque cubre FI-05 y una parte pendiente de FI-06; no completa7.7 ni concede ejecutar los demás recorridos de la tabla.

### PLAN-FI-NEG autorizado: corrección del supuesto histórico

El usuario autorizó expresamente el bloque. La ventana857aecbd549e124208dc5059d5ab5af7 autenticó141/empresa2 y se detuvo en READONLY_PREFLIGHT con DOC128_SOURCE_POLICY_CHANGED, antes de cualquier creación de perfil o preparación. Se liberaron las credenciales. El fixture exigía ámbito EXPEDIENTE también para la publicación histórica24/38; la evidencia previa [DOC111](doc111-flujo-autorizacion-compatibilidad-20261101.md) ya documenta38 como COMPLETO_OBLIGATORIO/LOTE. El perfil nuevo30/47 sí usa EXPEDIENTE. Es una suposición incorrecta de la prueba, no un defecto del producto ni autorización para modificar el perfil histórico.

PLAN-FI-NEG admite ahora como control histórico completo EXPEDIENTE o LOTE y compara la publicación con el modo exacto del recurso revisado. El ejemplo usa LOTE; el ensayo local recorre sus17 negativos y también prueba que cambiar ese ámbito publicado impide cualquier POST. Las tres suites de soporte pasaron84/84 después del ajuste, cero fallos/omitidas; resultado en .tmp/doc128-neg-legacy-policy-regression.log. La continuación conserva los límites autorizados íntegros: el intento detenido no creó recursos ni ejecutó los17 casos.

<a id="resultado-plan-fi-neg"></a>
### Resultado real PLAN-FI-NEG: detenido en objeto JSON

La continuaciónc9bec3942ff111a80057d8b98555ce5c confirmó por lectura fresca cuenta141/empresa2/nivel7/gabinete10, publicaciones30/47 EXPEDIENTE y24/38 LOTE, DLL activa03939595393aa3f01838bfccc1da653e6b4dbfa9edbd8c1e16f3303e6caecff8 y seis assets coincidentes. Línea base:30 perfiles,47 versiones,12 preparaciones y101 partes; fuente47 con8 planes/2 lotes. Los planes95–102, lotes58/59 y fechas físicas de698–701 se fijaron mediante SELECT y huellas antes de escribir.

Se creó y publicó únicamente la copia parcial perfil31/version48; su configuración/reglas coincidieron con30/47 salvo política de integridad e identidades nuevas. El control inmediato verificó +1 perfil/+1 versión y publicaciones fuente intactas. El runner DOC114 existente ejecutó el test e7be96eae04740efb0981aac7dbf2f87 desde HEAD20dedd5bd76e4db3547a06eb840d61f758712e5d.

| Casos | Resultado real |
| --- | --- |
|1–12: ausencia, null, vacío, blancos inicial/final, imposible, años0999/10000, hora/zona, número/booleano | EJECUTADO_OK: rechazo con código previsto y controles SELECT antes/después sin nuevos planes/lotes/expedientes/documentos. |
|13 object-date | FALLIDO: HTTP500, domainEnvelope=false, code=null, hasData=false; DOC114_EXPECTED_REJECTION_NOT_VERIFIED. No equivale al rechazo CONFIGURACION_INVALIDA exigido. |
|14 array-date | NO_EJECUTADO por detención al primer fallo; solo hay reproducción local del problema de binding. |
|15–17: mezcla parcial clásica/segmentada y propiedad inesperada en histórico | NO_EJECUTADO por la misma detención. La publicación parcial creada no demuestra esos rechazos. |
| Postflight final del conjunto | NO_EJECUTADO: la parada ocurrió antes de esa fase. Las huellas/conteos finales globales requieren una continuación de lectura; no se presentan como comprobados después del HTTP500. |

Checkpoint tools/e2e/artifacts/doc114-e7be96eae04740efb0981aac7dbf2f87.json: STOPPED_REVIEW_REQUIRED, progress object-date/PREPARATION, sin referencias de plan. Estado/manifest/discovery/runtime en .tmp/doc128-fi-neg-c9bec3942ff111a80057d8b98555ce5c, excluidos de Git. La ventana se cerró el2026-11-27T17:17:26.696Z y liberó las credenciales. Se efectuaron13 intentos clásicos; quedaron4 casos sin intentar. No se inició preparación segmentada, confirmación, recepción, creación de expedientes o almacenamiento. No se repitió la solicitud ni se descartaron recursos. Conservar perfil31/version48 para una futura continuación; no crear otra copia por esta autorización.

#### Diagnóstico local con el DTO de la DLL activa

Se cargó la clase GestionDocumental_Docuarchi.net.PrepararPlanImportacionSolicitud de bin/GestionDocumental-Docuarchi.net.dll en un proceso PowerShell/.NET independiente y se llamó System.Web.Script.Serialization.JavaScriptSerializer.Deserialize(json, tipo) con los casos del fixture, sin HTTP/SQL. Vacío, número y booleano se enlazan como System.String; objeto produce System.MissingMethodException y array System.InvalidOperationException antes de obtener la solicitud tipada. Solo se conservaron tipo de excepción y estado del enlace, sin mensajes/stack/cabeceras/cuerpo privado. Resultado saneado local: .tmp/doc128-neg-asmx-binding-reproduction.json.

La firma tipada PrepararPlan(solicitud As PrepararPlanImportacionSolicitud), en webservice/WebServiceImportacionCarpetas.asmx.vb:43, fuerza ese enlace antes de EjecutarEntradaOperativa y de ImportacionCarpetasRequestGuard.LeerJson. La reproducción explica el HTTP500 real; las pruebas locales que invocan el servicio o simulan HTTP no acreditaban ese paso del dispatcher ASP.NET. RegistrarPartePreparacion también recibe un DTO con raíces tipadas: debe incluirse al diseñar la corrección del borde HTTP, sin afirmar que ya fue probado realmente con objetos/arrays.

El hallazgo sigue abierto: preparar una corrección que mantenga el JSON cerrado, sesión/CSRF/origen/límites y el contrato de respuesta controlado antes de ejecutar negocio. No relajar la prueba para aceptar un500 sin envoltura, alterar el escritor o desplegar por esta autorización, cuyo máximo de despliegues es0. La corrección del producto no está implementada ni compilada en este corte. La E2E actual es FALLIDA; el resultado anterior de los dos lotes sigue conservado como evidencia independiente.7.7 continúa abierta.

<a id="correccion-binding-local"></a>
### Corrección local del binding ASMX, pendiente de publicación y E2E

PrepararPlan y RegistrarPartePreparacion reciben ahora solicitud As Object únicamente como contenedor del dispatcher. No se leen sus campos ni se convierte su contenido a un DTO. Se construye una presencia tipada vacía, conservando Nothing si la solicitud falta; el camino existente resuelve autoridad/sesión, verifica CSRF/origen/límites y relee el cuerpo original con LeerJson(Of DTO) cerrado. Los datos del servicio provienen exclusivamente de esa lectura. La propiedad fechaInicialImportacion sigue siendo String en el DTO y los objetos/arrays producen CONFIGURACION_INVALIDA/HTTP400 controlado antes de las fábricas/acciones de negocio. No cambiaron envoltura, endpoints, métodos de confirmación/creación/almacenamiento, serializadores globales, configuración o recursos cliente.

Cada parámetro Object declara XmlElement(Type:=GetType(DTO original)). El arnés nativo compara el esquema XML de la firma anterior y la nueva, los bytes serializados y el enlace XML de vuelta al DTO original. También compara binding JavaScriptSerializer con firmas reales y llama al dispatcher/guard reales en HttpContext sintético: objeto/array/número/booleano, miembro desconocido, solicitud nula, CSRF, origen, sesión y tamaño; exige códigos/HTTP previstos, datos ausentes, ausencia de eco del marcador privado y cero acceso a negocio. La fecha String válida sigue pasando por el guard. El ensayo de preparación positiva existente confirma que el cuerpo, y no el argumento enlazado, continúa siendo la autoridad.

| Verificación | Resultado y límite |
| --- | --- |
| Arnés Framework existente |2/2 Node PASS, incluyendo los casos nuevos; log .tmp/doc128-binding-behavior.log,44081ms. La envolvente exige la salida DOC-128 ASMX binding para demostrar ejecución. Es binding/HttpContext local, sin HTTP/SQL reales. |
| Regresión restante |183/183 PASS, cero fallos/omitidas; log .tmp/doc128-binding-regression.log,82260ms. Con los dos anteriores son185 pruebas Node únicas, sin contar dos veces escenarios internos. |
| Compilación real |MSBuild vbproj Debug/AnyCPU net461, exit0, cero errores/308 advertencias existentes. Salidas/intermedios .tmp/doc128-binding-build/bin y obj; log .tmp/doc128-binding-build.log. |
| DLL candidata |SHA25614305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512. DLL activa conserva03939595393aa3f01838bfccc1da653e6b4dbfa9edbd8c1e16f3303e6caecff8. No se sustituyó. |
| Contrato XML entre DLL reales |Procesos separados cargaron activa/candidata y exportaron los parámetros reales con XmlReflectionImporter/XmlSchemaExporter. PrepararPlan conserva SHA25691c6369d378b7a294a02bf741733b23de822a69eabe54ca7b2caff8cefa69466; RegistrarPartePreparacion conserva2cd63e568393739d68197634e83ecd8bcf2cdacf968150938dda3d8ebe44fa0a. La candidata enlaza objeto/array sin convertir fecha a String; la activa falla antes del método. |
| Límite SOAP/WSDL |La reflexión del WSDL completo devolvió NotSupportedException tanto en activa como en candidata. No se declara verificación integral de SOAP/WSDL; sí del esquema/serialización XML de estas dos entradas. Artefactos saneados .tmp/doc128-binding-contract-active.json y candidate.json. |
| Almacenamiento/compatibilidad |D-RI-0710 archivos/24 funciones intactos; fixture histórico fijo sin regenerar; no hay VB nuevo, DDL, dependencias o configuración nuevas. |

La corrección local no modifica el resultado FALLIDO de la ventana anterior. No hubo nuevo login, SQL, replay o E2E real en esta corrección.7.7 sigue abierta por la comprobación HTTP servida y el resto de la matriz integral pendiente.

#### Entrega concreta preparada para autorizar

Paquete .tmp/doc128-binding-delivery-712e8f626b47db992d95cc42f5becd0c, excluido de Git: DLL candidata, respaldo verificado de la activa, manifest.json, validation-plan.json y apply.ps1. Estado PREPARED_NOT_AUTHORIZED. El script sin switches comprueba rutas exactas, hashes, HEAD/fuentes y árbol limpio; -Apply exige autorización explícita y sustituye atómicamente una sola DLL. La DLL puede provocar el reinicio automático de la aplicación ASP.NET. No toca configuración/dependencias/permisos ni ejecuta IISReset. La reversión requiere autorización y que la activa siga siendo exactamente esta candidata; restaura únicamente el respaldo compatible con IMPORTACION.

Propuesta de validación tras publicar en el mismo IIS local/GESTOR, cuenta141/empresa2/nivel7/gabinete10: conservar perfiles24/30/31 y versiones38/47/48, planes95–102, lotes58/59 y sus fechas; comprobar lectura fresca antes/después. Reutilizar la copia parcial31/48. Siete rechazos: volver a comprobar object-date, ejecutar los cuatro casos pendientes y probar objeto/array también en RegistrarPartePreparacion. Los últimos dos usan una segunda cabecera segmentada vacía compartida, con solicitudes diferentes y revisión intacta tras cada rechazo confirmado; no son reintentos automáticos.

Límites propuestos de esa nueva ventana:1 sustitución de DLL con respaldo/reversión controlada;6 preparaciones iniciales (4 clásicas/2 cabeceras segmentadas),2 partes RAICES aceptadas esperadas y7 rechazos; cero perfiles/publicaciones/lotes/expedientes/documentos/cargas/borrados/cambios de permisos nuevos. Se esperan cero planes; una aceptación defectuosa se detiene conservando como máximo un plan o una parte extra inesperada. Controles solo SELECT, credenciales efímeras y cero retries; no repetir los12 casos ya acreditados ni presentar el fallo original como una invocación PASS. Este alcance todavía no está autorizado: la ventana anterior permitía0 despliegues y su presupuesto restante no incluye repetir el caso fallido ni los dos probes adicionales.

<a id="publicacion-binding-validada"></a>
### Resultado vigente: DLL publicada y continuación7/7 PASS

El usuario autorizó expresamente la publicación y las siete verificaciones mediante «autrizado». Paquete712e8f626b47db992d95cc42f5becd0c, HEADad82a08a29865d6c4de5278141ab56c6923dd22c: una sustitución efectiva de la DLL en IIS local, el2026-11-27T18:34:22.7331841Z. Hash activo03939595393aa3f01838bfccc1da653e6b4dbfa9edbd8c1e16f3303e6caecff8 →14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512. Se verificaron origen, candidata, respaldo, HEAD y fuentes antes de escribir. El comando inicial File.Replace con respaldo null se detuvo por conversión de argumento de PowerShell antes de cambiar la activa; se compararon los tres hashes y se preservó el staging fallido. Tras revisar el argumento y usar una ruta de respaldo explícita, se realizó la única sustitución efectiva. No fue un reintento automático de una operación de negocio.

La comprobación de arranque devolvió HTTP200 sin indicio de error de compilación/parser, sin autenticar y sin retener cuerpo. No hubo cambios de configuración/dependencias, IISReset, permisos, borrados o reversión. El respaldo compatible permanece en el paquete excluido de Git.

Ventana523be381c264cbfdcf154066ceedc05e: autenticación mediante infraestructura existente y credenciales privadas, cuenta141/empresa2/nivel7/gabinete10. Preflight HTTP/SELECT confirmó DLL publicada, seis assets coincidentes, catálogo y políticas47 EXPEDIENTE/48 PARCIAL/38 LOTE, y los recursos protegidos iguales a la línea base anterior al fallo500. Se conservaron las tres publicaciones y el perfil31/version48; no se creó otra copia. Se usaron createPreparationClient, prepareSegmented, createPlanControls y la sesión/puente SELECT existentes, sin proyecto/configuración/autenticación nuevos.

| Verificación real | HTTP/código | Control posterior |
| --- | --- | --- |
| object-date, versión47 clásica |400 CONFIGURACION_INVALIDA | Rechazo controlado y conteos sin cambios; corrige el caso que había producido500. |
| array-date, versión47 clásica |400 CONFIGURACION_INVALIDA | Sin nuevo plan o efecto documental. |
| mixed-partial, versión48 clásica |400 SOLICITUD_INVALIDA | Bloqueo global sin producir un plan parcial confirmable. |
| mixed-partial-segmented, versión48 |400 SOLICITUD_INVALIDA | Preparación13: dos partes RAICES coherentes conservadas; tercera discordante no insertada ni revisión cambiada. |
| unexpected-legacy-date, versión38 LOTE |400 SOLICITUD_INVALIDA | Valor ajeno al modo histórico rechazado; publicación y conteos conservados. |
| segmented-object-date, versión48 |400 CONFIGURACION_INVALIDA | Preparación14: revisión inicial intacta, cero partes insertadas. |
| segmented-array-date, versión48 |400 CONFIGURACION_INVALIDA | Misma cabecera14 y revisión intactas tras una solicitud negativa distinta; cero partes insertadas. |

Resultado DOC128_BINDING_CONTINUATION_RESULT PASS:7 comprobaciones/7 rechazos,6 intentos iniciales (4 clásicos+2 cabeceras), previousVerifiedCases12, originalInvocation FAIL_HTTP500, matrixVerifiedByContinuations=true, additionalSegmentedTypeChecks2. La matriz de17 casos queda verificada por tramos:12 previos más5 corregidos/pendientes; se añaden dos comprobaciones de tipo segmentadas. No se reclasifica como PASS la invocación original que falló ni se afirma haber repetido los17 sobre la nueva DLL.

Postflight SELECT completado: perfiles31 y versiones48 sin altas nuevas; preparaciones12→14 y partes101→103, exactamente lo previsto. Cero planes/lotes/expedientes/documentos nuevos. Los ocho planes95–102 conservaron huella conjunta2361025bd6a63075716c820d389752789ba65f781fcbf6752482106d7335aa57; los lotes58/59 conservaron sus dos huellas y quedaron COMPLETADO. Expedientes698/699 mantienen2024-02-29;700/701 mantienen2025-04-01. Publicaciones38/47/48 y conteos documentales por sus tres alcances intactos;36 expedientes del actor/empresa/nivel y3219 documentos del actor/empresa/gabinete. El control final pendiente desde la parada500 queda ahora cubierto por comparación contra aquella misma línea base protegida.

Estado REAL_PASS/FINISHED, cerrado el2026-11-27T19:15:41.790Z, credenciales liberadas y consola cerrada naturalmente. Artefactos saneados, manifiesto y state.json en .tmp/doc128-binding-verify-523be381c264cbfdcf154066ceedc05e; publicación/respaldos en el paquete excluido indicado arriba. No se almacenaron credenciales, cookies, tokens o cadenas de conexión.

La regresión185/185 y build net461 cero errores/308 advertencias corresponden a las fuentes publicadas ad82a08a; no hubo más cambios de producto después. La corrección del HTTP500 está validada realmente en ambas entradas.7.7 continúa abierta por el resto de la aceptación integral: compatibilidad histórica completa, concurrencia/recuperación ante respuestas perdidas, herencia física/rango, seguridad con otro usuario/ámbito/CSRF y regresión real de egresos/carga individual. No se archiva el cambio ni se declara completada esa cobertura por este alcance. La autorización de estas siete verificaciones está consumida.

<a id="compatibilidad-historica-preparada"></a>
## Siguiente bloque: lector histórico preparado, sin nuevas consultas reales

Se reutilizan createPlanControls/readExisting de DOC114 y el probe compilado/check-doc120-plan-compatibility existentes. readExisting antes devolvía la referencia del resultado de esquema2 como si fuera la evaluación; ahora comparte readStored con verifyPlan. SELECT conserva usuario, empresa, nivel y versión; la lectura segmentada vincula además preparación/plan, comprueba SHA256 de cada fragmento, secuencia, seis grupos y cantidades declaradas. La lectura histórica permite documentos expirados y conserva las cadenas originales; no prepara ni modifica planes. El presupuesto de este lector E2E sigue siendo32 fragmentos,100 entradas por fragmento; documentos mayores detienen este bloque acotado.

El modo offline --stored-plan del probe usa por reflexión LeerPlan y ReconstruirPlanSegmentadoPersistido de la DLL real, sin construir repositorios o conexiones. Comprueba canonización exacta, omisión de fecha en raíces históricas, ausencia de fuente IMPORTACION, reconstrucción, fragmentos idénticos y huella del clon. Conserva la normalización de reglas históricas de esquema2 en memoria. No sustituye los controles de sesión/permiso, la consulta de preparación sellada ni el recorrido HTTP; acredita exclusivamente documentos/huellas. Solo acepta entradas bajo .tmp o tools/e2e/artifacts excluidas de Git; las cadenas originales son datos privados de ejecución, y los resultados públicos contienen exclusivamente hashes/conteos.

Validación local de esta ampliación:

- 89/89 pruebas Node afectadas PASS, cero omitidas: suites existentes doc111-importacion-carpetas-driver, doc114-plan-controls y doc114-plan-serialization. Cinco pruebas nuevas recorren lectura clásica/segmentada expirada, aislamiento y alteraciones de referencias/fragmentos; incluyen varios negativos dentro de cada prueba. Log .tmp/doc128-historical-regression.log.
- Probe --stored-self-test PASS sobre DLL publicada14305e7f...307512 y respaldo03939595...ecff8: dos documentos sintéticos y siete alteraciones rechazadas por binario, con huellas coincidentes. Se ensaya el orden histórico de reglas. Ambos binarios ya incorporaban DOC128: esta pareja no constituye una comparación binaria anterior a DOC128.
- Modo sintético anterior preservado:1000 archivos, ida publicada→respaldo→publicada con las mismas dos huellas. El modo --stored-plan también pasa sobre las dos entradas sintéticas. Resultado .tmp/doc128-historical-roundtrip.json. Estos documentos no proceden de MySQL real.
- Preparación --check PASS y guarda de autorización pendiente rechazada antes de TTY/credenciales/SELECT: cero consultas y cero HTTP; sin claim de ejecución. El intento negativo de la guarda queda conservado. Ninguna E2E autenticada nueva.

Comando local reproducible, sin SQL/HTTP/IIS:

```powershell
node tools/e2e/scripts/check-doc120-plan-compatibility.cjs --stored-self-test --dll bin/GestionDocumental-Docuarchi.net.dll --sha256 14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512
```

Ventana propuesta60101393a79af964429e5d134d05c310: PREPARED_NOT_AUTHORIZED, manifiesto y orquestación privada en .tmp/doc128-historical-window. Reutiliza consola privada/puente ODBC SELECT de DOC32/111, controles DOC114 y probe DOC120; sin otro runner autenticado. Ambiente de datos de IIS local/GESTOR, DSN MembershipUsers RA/DA, sujeto141/empresa2/nivel7/gabinete10. Solo se pide la cuenta MySQL exclusivamente SELECT en consola enmascarada; no hay login de aplicación ni peticiones HTTP. Máximo64 SELECT/15 minutos y dos planes existentes, uno por esquema, plan_id<95/version_id<47, siempre del mismo sujeto/empresa/nivel. IDs y hashes se resuelven por SELECT acotado después de autorizar; si no existen, cambian o exceden el presupuesto, se detiene sin crear sustitutos ni retry. Se preservan publicaciones38/47/48, planes95–102, lotes58/59, fechas698–701 y conteos físicos; comparación antes/después de documentos históricos y estado protegido. Cero altas, preparaciones, confirmaciones, cargas, DML, DDL, permisos, borrados o despliegues. Primer fallo detiene la ventana.

La herramienta está lista para contrastar documentos persistidos reales de FI-02; ese contraste NO_EJECUTADO todavía. FI-01 de interfaz/publicaciones y el resto de7.7 mantienen sus límites anteriores. No se suman89 pruebas superpuestas a la regresión185 como si fueran274 únicas ni se convierte una preparación en evidencia E2E real. Fuentes VB/JS de producto y DLL activa intactas; no hace falta recompilar/desplegar el producto por esta ampliación de soporte. El fixture anterior a los modelos mantiene su SHA759e5ebe...895f.

Revisión final de esta preparación: argumentos desconocidos, SHA de DLL incorrecto y entrada fuera de las ubicaciones privadas se rechazan con salida cerrada antes de compilar/leer documentos privados;3/3 guardas CLI PASS. OpenSpec estricto PASS, refinamiento15/15, D-RI-07 diez archivos/24 funciones intactos y auditoría de enlaces/inventario/fixture estable PASS. Estas comprobaciones no consumen la ventana real propuesta.

<a id="resultado-lectura-historica"></a>
## Lectura histórica autorizada: dos planes reales PASS

El usuario autorizó la ventana60101393a79af964429e5d134d05c310 mediante «autrizado». Ejecutada una sola vez sobre HEAD0eef90f759f53eff36275d4aad78ad617bc2a2f9, con DLL activa14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512. DSN MembershipUsers RA/DA, cuenta MySQL exclusivamente SELECT ingresada por consola privada, sujeto141/empresa2/nivel7/gabinete10. No hubo login de aplicación ni HTTP. Los recursos se descubrieron mediante los SELECT acotados aprobados, sin crear planes o publicaciones.

| Plan histórico | Documento | Resultado del lector compilado |
| --- | --- | --- |
|94, versión38, esquema1 | CONFIRMADO/revisión2; creado2026-11-20T19:51:29Z, expiró20:01:29Z; una raíz/dos archivos. | PASS_OFFLINE_STORED_READER: canonización exacta, clon y huella271430b1181f28f715e08fbe1dccb83baa73c382b356e3c97bb5a9b0182f361a. |
|93, versión38, esquema2 | CONFIRMADO/revisión2; creado2026-11-20T15:51:04Z, expiró16:01:04Z; seis fragmentos, una raíz/dos archivos. | PASS_OFFLINE_STORED_READER: reconstrucción de producción, fragmentos idénticos, clon y huella5a0d267b48ccf4c877b39d540ff36882a5bd74e0dc7ca472e94c0209818a769f. |

Ambos snapshots históricos declaran COMPLETO_OBLIGATORIO/LOTE y FECHA_INICIAL de fuente CONSTANTE. No contienen fuente IMPORTACION ni fecha de importación en sus raíces. Leer documentos confirmados y expirados no los reabre, renueva o reescribe. Se usaron createPlanControls/readStored y el probe DOC120 existente contra una copia de la DLL real, sin instancia de conexión en el proceso compilado.

Resultado REAL_SELECT_OFFLINE_READER_PASS/FINISHED el2026-11-27T20:13:40.520Z:58 SELECT de64 autorizados, duración aproximada152 segundos desde apertura de consola, cero HTTP, escrituras o reintentos. Postflight del ejecutor completado: documentos originales de ambos planes y sus huellas intactos; publicaciones38/47/48, planes95–102 y su huella conjunta2361025bd6a63075716c820d389752789ba65f781fcbf6752482106d7335aa57 preservados. Lotes58/59 siguen COMPLETADO con dos raíces/dos archivos cada uno; expedientes698/699 mantienen2024-02-29 y700/701 mantienen2025-04-01. Permanecen31 perfiles,48 versiones,14 preparaciones y103 partes; conteos físicos acotados36 expedientes/3219 documentos, iguales antes/después. Estas invariantes fueron comprobadas por las aserciones del ejecutor; no se vuelven a consultar después de consumir la ventana.

Credenciales liberadas, consola36712 cerrada naturalmente con exitCode0. Manifiesto CONSUMED_PASS, claim único y state/console-exit/execution-summary en .tmp/doc128-historical-window. Entradas originales excluidas: runtime-input-schema1.json SHA58ff0970309541aa0173f045127ce303210bf12f9e2835ed5f545c9423ed09ec y runtime-input-schema2.json SHAc939f6393fd0cb7d88157e15bed8a7067c6265f845be0072dea342f15617a1c5. Resultados saneados en .tmp/doc128-stored-plan-5caa71c1b8209e38472d10c6917cc420/result.json y .tmp/doc128-stored-plan-e9c93da896701e410f614bd62168486f/result.json. Ninguna credencial, cookie o cadena de conexión en archivos o evidencia.

FI-02 dispone ahora de contraste con dos planes persistidos reales de fuente CONSTANTE, además del fixture anterior a ampliar los modelos. No acredita fuente CARPETA, calendario/lectura HTTP histórica FI-01, permisos/CSRF, concurrencia, respuesta perdida, herencia física o regresión de egresos/carga individual.7.7 permanece abierta:35/36 tareas. Se conserva la evidencia E2E autenticada anterior; este resultado es SELECT real más lector compilado offline, con cero nuevas pruebas HTTP autenticadas. Fuentes y DLL de producto intactas; sin nueva compilación/despliegue o repetición de cargas. La autorización de esta ventana queda consumida.

<a id="preparacion-lectura-http"></a>
## Siguiente bloque preparado: UI histórica, recuperación por lectura y guardas HTTP

Se amplían exclusivamente DOC113/DOC114 existentes. UI-HISTORICO alterna perfil anterior e IMPORTACION: calendario ausente en el anterior, vacío/requerido al entrar al nuevo modo y vacío de nuevo tras volver a él. Realiza cuatro cambios y termina en el histórico, sin seleccionar archivos, preparar o confirmar. El lector DOC114 admite ConsultarRevisionPlan/ConsultarPreparacionPlan únicamente con listas cerradas de IDs/revisiones, páginas1–4 y presupuesto explícito. Copia recursos, perfil/opciones y autorización para que cambios posteriores del llamador no amplíen el alcance. Las mutaciones quedan bloqueadas antes del transporte. El catálogo histórico mantiene su lector previo.

Los probes MISSING_CSRF, BAD_CSRF, FOREIGN_ORIGIN y UNKNOWN_JSON requieren autorización específica y solamente actúan sobre esas dos consultas. Los tres primeros exigen HTTP403/SOLICITUD_NO_VERIFICADA; el último añade únicamente usuarioRef desconocido y exige HTTP400/CONFIGURACION_INVALIDA. Todos exigen datos nulos. Un transporte incierto, aceptación inesperada, código/status incorrectos o datos presentes bloquean llamadas posteriores; maxRetries0 y maxRedirects0. El origen ajeno es una cabecera reservada .invalid, sin conexión a ese destino. No se añade endpoint, autenticación, proyecto/configuración Playwright, .env o código de producto.

Validación local:94/94 de soporte en doc111-importacion-carpetas-driver, doc114-plan-controls y doc114-plan-serialization;6/6 de tests/doc120-segmentada-browser, incluido recorrido local CONSTANTE/CARPETA↔IMPORTACION y regresión sintética de1000 archivos. Total100 pruebas afectadas distintas, cero fallidas/omitidas; logs .tmp/doc128-readonly-http-support.log y .tmp/doc128-readonly-http-browser.log. Son dobles/Chromium local y no acreditan IIS. No se suman a185 anteriores como casos únicos adicionales. Sintaxis PASS; selector Playwright --list descubre exactamente1 UI-HISTORICO. --check y rechazo de manifiesto pendiente verifican cero login/SQL/HTTP/claim; la guarda negativa queda conservada.

Comandos sin autenticación:

```powershell
node tools/e2e/scripts/run-doc113-ventana-importacion.cjs --profile tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json --scenario UI-HISTORICO --alternate-version 6 --check
node --test tools/e2e/tests/doc114-plan-controls.test.cjs tools/e2e/tests/doc114-plan-serialization.test.cjs tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs
node --test tests/doc120-segmentada-browser.test.cjs
```

Ventana propuesta487550e9a6670a6e10e32fba2003b7c0 PREPARED_NOT_AUTHORIZED, manifiesto/orquestación privada en .tmp/doc128-readonly-http-window. IIS local https://localhost/GestionDocumental-Docuarchi.net/, GESTOR, cuenta141/empresa2/nivel7/gabinete10, DSN MembershipUsers RA/DA y certificado local de pruebas. Una sesión autenticada, máximo15 minutos,64 SELECT,600 peticiones totales de navegador/assets/login y32 POST ASMX exclusivamente de lectura; ningún retry. Cuenta/contraseña de aplicación y MySQL SELECT solo en consola privada enmascarada, sin guardarlas. Se permiten los registros normales de login/sesión y diagnóstico; cero preparaciones, confirmaciones, cargas, altas/cambios de perfiles, permisos, DML/DDL directo, borrados o despliegues. DLL activa esperada14305e7f...307512.

| Comprobación prevista | Recurso y condición |
| --- | --- |
|UI-HISTORICO,1 caso | Publicación24/38 CONSTANTE/LOTE y30/47 IMPORTACION; calendario alternado y cero planes. |
|READ-PLAN,3 casos | Planes93/94 versión38, esquemas2/1 históricos y plan95 versión47 con fecha2024-02-29. Resumen, valores e incidencias paginados contra documentos SELECT; omisión histórica y fecha nueva. |
|READ-PREPARATION,2 casos | Preparación13 versión48: dos partes RAICES/fecha2024-02-29;14: cero partes/fecha omitida. Revisión conservada. Si están vencidas, HTTP proyecta EXPIRADA mientras la cabecera persistida sigue BORRADOR; no renovarlas. |
|SECURITY-READ,8 casos | Cuatro probes por ConsultarRevisionPlan95 y ConsultarPreparacionPlan13; rechazo exacto y datos nulos. Dos consultas saludables posteriores ya previstas verifican conservación de sesión, sin retry. |

Se esperan14 casos; las páginas y las dos consultas saludables son parte del presupuesto. Preflight/postflight preservan publicaciones38/47/48, planes93/94 y95–102, preparaciones13/14 y sus partes, lotes58/59, fechas698–701 y conteos físicos36 expedientes/3219 documentos. Permanecen31 perfiles/48 versiones/14 preparaciones/103 partes. La revisión del ejecutor estima62 SELECT dentro del máximo64 y21 consultas API directas más el catálogo UI dentro del máximo32. Si falta un recurso, cambia una huella, se agota un presupuesto o falla una aserción, parar y conservar evidencia; no crear sustitutos ni repetir la ventana.

Este bloque real está NO_EJECUTADO. Acotaría FI-01 CONSTANTE, lectura HTTP/recuperación de fechas FI-08 y guardas de contrato de FI-13. No acredita CARPETA real, otro propietario/empresa, cuenta sin permiso, revocación, concurrencia de escrituras, respuesta perdida, herencia física o egresos/carga individual. La autorización60101393 anterior está consumida y no autoriza este login/HTTP.7.7 permanece abierta35/36; no hay nuevos cambios de producto o DLL y se conserva la evidencia real anterior.

Comprobación adicional del binding local sobre la DLL activa: JavaScriptSerializer acepta el parámetro tipado de ConsultarRevisionPlan y ConsultarPreparacionPlan con usuarioRef desconocido; el canonizador cerrado de producción rechaza después el sobre original con CONFIGURACION_INVALIDA,2/2 PASS. No se invocó el endpoint/servicio ni SQL/HTTP. Log .tmp/doc128-readonly-binding.log. Esto comprueba que el probe UNKNOWN_JSON previsto alcanza el guard, sin confundirlo con el fallo500 anterior del tipo fecha. Auditorías finales de OpenSpec estricto, refinamiento15/15, D-RI-07 diez archivos/24 funciones, enlaces/inventario y fixture estable PASS.

<a id="resultado-http-detenido"></a>
## Ventana HTTP autorizada: UI histórica PASS y parada en primera lectura93

El usuario autorizó487550e9a6670a6e10e32fba2003b7c0 mediante «autorizado». HEAD de ejecución129dbda57014756e112c6dacd9bac97ab7780b2a y DLL14305e7f...307512 verificados; cuenta141/empresa2/nivel7/gabinete10, IIS local HTTPS/GESTOR y DSN MembershipUsers RA/DA. Una sesión,35 SELECT, cero solicitudes de preparación/confirmación/carga, sin retry. Preflight completo: identidad, tres publicaciones, planes93/94/95, preparaciones13/14, recursos protegidos, fechas y conteos físicos correctos; seis assets servidos coincidentes con los archivos locales.

| Caso real | Estado |
| --- | --- |
|UI-HISTORICO | EJECUTADO_OK: publicación38 CONSTANTE sin calendario,47 IMPORTACION con calendario vacío/requerido, cuatro cambios que descartan la fecha temporal y regreso al histórico; cero planes/confirmaciones. Conteos UI de plan/lote de38 intactos. |
|READ-PLAN93, primer RESUMEN | FALLIDO: se intentó una sola consulta y se detuvo en READ_PLAN_93. El ejecutor descartó el HTTP/código y no dejó una observación del cuerpo; no atribuir el fallo al backend ni a un estado/código concreto. |
|Otros12 casos | NO_EJECUTADO: planes94/95, preparaciones13/14 y ocho negativos. Las páginas restantes de93, las dos consultas saludables y el postflight tampoco se ejecutaron. |

Estado STOPPED_REVIEW_REQUIRED/exitCode2 el2026-11-27T21:55:32.9430838Z, credenciales liberadas y consola31184 cerrada naturalmente. Manifiesto CONSUMED_STOPPED y originales claim/state/session/console-exit/execution-summary en .tmp/doc128-readonly-http-window; no se modifica o reclasifica el checkpoint original. Se observaron248 HTTP y1 ASMX fuera del guard UI, pero estos contadores están incompletos: route.continue de página omitía el contador exterior para las consultas del catálogo. UI reportó una apertura; no presentar248 como total HTTP auditado. No hubo postflight global: no declarar comprobada la invariancia posterior a la lectura fallida. La autorización se consumió; no se hizo otra petición HTTP/SQL real después de la parada.

La revisión de código confirma que la lectura de revisión no aplica TTL en el servicio/repositorio y que se comprueban destino, preparación sellada y autorización; sin respuesta capturada no se identifica cuál condición falló ni si falló una aserción local. No se relajan esas condiciones ni se cambia el producto para aceptar una hipótesis.

Corrección local del soporte: safePlanObservation/planResponseError conservan únicamente operación, HTTP, código permitido, forma/presencia de datos y operacionId diagnóstico32-hex opcional. La observación también queda disponible tras éxito o JSON inválido, antes de aserciones posteriores. No se guardan cuerpos, mensajes, cabeceras, cookies, credenciales o causas originales. UI-HISTORICO usa fallback para mantener la cadena del guard de contexto y devuelve catalogReads; el selector exige ese conteo. No se cambian las solicitudes, rechazos esperados o política de parada. El resultado UI original pertenece al contrato anterior sin catalogReads y se conserva así.

Validación local posterior:97/97 soporte y7/7 navegador,104 pruebas afectadas distintas PASS/cero omitidas. Incluye rechazos503 y respuestas no JSON sin filtrar secretos, observación de un200, y una petición de navegador interceptada localmente que llega exactamente una vez al contador exterior; la mutación se aborta antes de alcanzarlo. Logs .tmp/doc128-read-diagnostic-support.log y .tmp/doc128-read-diagnostic-browser.log. Son pruebas locales; no convierten en PASS la lectura real fallida. Producto y DLL intactos, sin recompilar o desplegar.

<a id="diagnostico-93-preparado"></a>
### Diagnóstico concreto preparado, sin ejecutar

Ventana58fec75d2921828576ee6f118c418ad1 PREPARED_NOT_AUTHORIZED, derivada del recorrido anterior conservando autenticación/SELECT/DOC113/DOC114. IIS local HTTPS/GESTOR, cuenta141/empresa2/nivel7/gabinete10, DSN MembershipUsers RA/DA y certificado local. Una sesión/15 minutos, máximo64 SELECT/600 HTTP totales/32 ASMX de lectura, cero preparaciones/confirmaciones/cargas/permisos/borrados/despliegues; login/sesión/diagnóstico normales permitidos. Credenciales solo por consola privada.

Reproduce exclusivamente el contexto UI-HISTORICO y realiza UNA consulta RESUMEN al plan93. Registra HTTP/código/ID y comparaciones booleanas de campos esperados, sin fechas/inventarios/cuerpo. Si el servidor rechaza o devuelve un contrato distinto, captura esa observación y no hace más llamadas API. Esto es recolección diagnóstica y no aceptación del producto. Se propone expresamente SELECT final en finally incluso ante rechazo de esa consulta: conservar publicaciones38/47/48, planes93/94/95–102, preparaciones13/14, lotes58/59, fechas y conteos. Si el preflight no termina, no se autentica ni se ejecuta la consulta. Presupuesto estimado62 SELECT; otras revisiones, recuperación y CSRF siguen sin ejecutar. Manifiesto/orquestación en .tmp/doc128-read-diagnostic-window. --check y guarda pendiente verificadas sin login/SQL/HTTP/claim.

La autorización anterior no cubre esta nueva sesión ni la repetición diagnóstica revisada.7.7 continúa abierta35/36; no hay causa raíz acreditada o aceptación integral. Los PASS previos de binding7/7 y lector histórico2/2 permanecen con su procedencia original. Las verificaciones locales de observabilidad y la preparación diagnóstica no constituyen un retry real.

<a id="resultado-diagnostico-93"></a>
## Diagnóstico autorizado93: rechazo403 confirmado y postflight completo

El usuario autorizó expresamente58fec75d2921828576ee6f118c418ad1 mediante «autorizado», incluida la reproducción UI y el SELECT final aunque la consulta fuese rechazada. HEAD de ejecuciónac5e2d51edb9fea62446ccfe1f45b440315a5c13, DLL activa14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512 y seis assets servidos verificados. Una sesión de cuenta141/empresa2/nivel7/gabinete10, IIS local HTTPS/GESTOR y DSN MembershipUsers RA/DA; credenciales solo en la consola privada.

UI-HISTORICO volvió a pasar:38 CONSTANTE sin calendario,47 IMPORTACION con calendario vacío/requerido, cuatro cambios que descartan la fecha temporal y regreso al histórico, cero planes/confirmaciones. catalogReads1 coincide con el contador exterior; la corrección de la cadena de rutas quedó comprobada también contra IIS.

La ÚNICA consulta diagnóstica ConsultarRevisionPlan(plan93, revisión2, RESUMEN/página1) devolvió HTTP403/ACCESO_DENEGADO, sobre de dominio válido y datos nulos. operacionId452bd40cb2c74392a51da5dae9f47589. El lector conservó esa observación sin cuerpo, cabeceras, mensajes, cookies o credenciales; applicationSummaryAccepted=false. No se intentó otra consulta API, página de valores/incidencias o probe después de ese rechazo. El diagnóstico terminó REAL_DIAGNOSTIC_CAPTURED, lo que acredita la captura y no la aceptación de la lectura93. La corrida original487550e9 sigue FALLIDA y conserva su HTTP/código no capturados.

SELECT final autorizado ejecutado en finally y postflightVerified=true: documentos de planes93/94/95 iguales antes/después, con referencias/versiones/huellas vinculadas al sujeto; preparaciones13/14, revisiones y sus partes intactas. Publicaciones38/47/48 y planes95–102 preservados, estos últimos con huella conjunta2361025bd6a63075716c820d389752789ba65f781fcbf6752482106d7335aa57. Lotes58/59 permanecen COMPLETADO con dos raíces/dos archivos cada uno. Fechas físicas698/699=2024-02-29 y700/701=2025-04-01; conteos31 perfiles/48 versiones/14 preparaciones/103 partes y36 expedientes/3219 documentos acotados sin cambios. Este es el control previo/final de la nueva ventana; no se inventa ejecución del postflight omitido en la anterior.

Resultado final el2026-11-27T22:16:10.126Z:62 SELECT,251 HTTP contados incluyendo el catálogo UI,2 ASMX (una apertura y la única consulta93), una sesión. Cero llamadas de mutación de negocio o reintentos. Credenciales liberadas, navegador cerrado y consola38500 terminada naturalmente con exitCode0. Manifiesto CONSUMED_DIAGNOSTIC_CAPTURED y originales state/claim/session/console-exit/execution-summary en .tmp/doc128-read-diagnostic-window. La autorización queda consumida y no habilita continuar los otros12 casos.

La respuesta confirma un rechazo controlado de autorización. La rama concreta aún no está identificada: Revision vuelve a resolver identidad, referencia de plan, destino y gabinete; MismoContexto compara además ruta y sello persistidos. Que la UI permita abrir el nivel y que el lector offline reconstruya el plan no prueba que esa referencia pase todas las comprobaciones vigentes. Falta contrastar esas condiciones con el contexto de aplicación, sin relajar guardas ni modificar permisos o datos para forzar200. La revisión local no cambió el producto y no atribuye el rechazo a una condición específica sin evidencia.

7.7 sigue abierta35/36: lectura positiva93 no acreditada; planes94/95 por HTTP, recuperaciones13/14 y ocho probes permanecen sin ejecutar, además de los demás pendientes integrales. Se conserva E2E FAIL y los PASS parciales anteriores con su alcance.104/104 pruebas locales y build del producto previos se reutilizan porque esta entrega solo registra evidencia; no hubo nueva fuente o DLL de producto, carga o despliegue.
<a id="seleccion-operativa-e2e"></a>
## Selección E2E corregida: plan93 es un fixture de repositorio

La investigación posterior, exclusivamente local, identifica un defecto en la selección del recurso: el plan93 pertenece al ensayo directo de repositorio DOC120 del run1a31695b3e0c4a9c9f559a205d2dcf3c, preparación9/lote56. El [resultado original](doc120-segmentada-resultado-20261120.md) acredita persistencia, sin HTTP/autenticación de aplicación. El generador [doc115-repository-integration.ps1](../../../../../tools/e2e/scripts/support/doc115-repository-integration.ps1), rama Segmented/línea281, asigna expresamente una ruta de ensayo y el sello SHA256 de DOC120, usuario, empresa, nivel y run separados por barra vertical. La ruta y el sello del contexto93 leído en la ventana60101393 coinciden exactamente con ese generador. No es una hipótesis de vencimiento ni motivo para cambiar permisos.

El plan94, en cambio, procede del [fixture creado por HTTP](doc120-reservas-archivo-fixture-20261120.md), run655467f4fa2c7933ce172836cca88ff7. Comparte usuario141/empresa2/nivel7/publicación38 con93, pero su ruta y sello son distintos. Elegir93 por ser el último esquema2 histórico disponible no demostraba aptitud operativa para una lectura HTTP positiva. La guarda MismoContexto del servicio compara también ruta/sello con el destino actual. Esta procedencia explica por qué la referencia sintética no sirve como caso positivo; no se capturó una traza interna del servidor que identifique la instrucción exacta del403. El fallo487550e9 y el diagnóstico58fec75d se conservan íntegros, sin convertirlos en PASS.

La prueba nativa2/2 de compatibilidad sigue siendo válida para serialización, reconstrucción y huella de documentos persistidos. Su alcance del esquema2 corresponde a un contexto sintético de repositorio; no acredita autoridad HTTP vigente ni cobertura histórica operativa de ese esquema.

Corrección en el soporte DOC114 existente: assertOperationalPlanContext compara el contexto persistido con una respuesta actual de AbrirImportacion, además de identidad, nivel y PuedeImportar. Exige igualdad exacta de ruta/sello y valida la forma de la apertura; no normaliza o modifica recursos. Cualquier diferencia detiene antes de consultar el plan. El error solo contiene seis booleanos cerrados; la autorización del servidor sigue siendo obligatoria.106/106 pruebas de soporte PASS, incluidas nueve nuevas de contexto coincidente, ruta/sello sintéticos, propietario, empresa, nivel, permiso, espacios, mayúsculas y entradas incompletas. Log excluido .tmp/doc128-operational-context-support.log. Sin SQL/HTTP real, recompilación o despliegue; DLL activa intacta. Las siete pruebas de navegador del corte anterior se reutilizan con su procedencia, sin sumarlas como nuevas ejecuciones.

<a id="lectura-operativa-preparada"></a>
### Ventana operativa preparada, pendiente de autorización

Ventana2fe1058474340cb372e48465e7a30a14 PREPARED_NOT_AUTHORIZED. IIS https://localhost/GestionDocumental-Docuarchi.net/, módulo GESTOR; cuenta141/empresa2/nivel7/gabinete10; DSN MembershipUsers RA/DA exclusivamente SELECT y certificado local. Una sesión/15 minutos, máximo64 SELECT (63 previstos),600 HTTP totales y32 ASMX de lectura. Cero preparaciones, confirmaciones, recepciones/cargas, escrituras de negocio, permisos, borrados o despliegues. Login, sesión y diagnóstico normales permitidos; credenciales solo en consola privada enmascarada. No reutiliza autorizaciones consumidas.

Reutiliza DOC111 para sesión/SELECT, DOC113 UI-HISTORICO y DOC114 para consultas y guardas; no añade otro framework o runner. Recursos positivos propuestos:94/v38 clásico histórico CONSTANTE,95/v47 clásico y97/v47 segmentado IMPORTACION con fecha2024-02-29.93 queda excluido de HTTP y protegido como evidencia persistida. Tras UI, una apertura actual califica los tres planes y las preparaciones13/14; si cualquier contexto difiere, se detiene sin buscar sustitutos, recrear planes o alterar datos.

Los14 casos son UI-HISTORICO, tres lecturas paginadas RESUMEN/VALORES/INCIDENCIAS, recuperación13/14 y ocho rechazos (CSRF ausente/incorrecto, origen ajeno y JSON desconocido para ambas consultas). Incluye dos lecturas saludables distintas tras los rechazos esperados. Toda respuesta inesperada detiene los casos al primer fallo, sin retry. Se solicita expresamente SELECT final en finally incluso ante ese fallo, solo para comparar recursos; un fallo del propio control también detiene. No se hacen más consultas de aceptación tras fallar.

Preserva documentos/revisiones/huellas93/94/95/97, los ocho planes95–102, publicaciones38/47/48, preparaciones13/14 y sus partes, lotes58/59, las cuatro fechas físicas y los conteos protegidos. El SELECT adicional de referencias antes/después conserva también93 sin consultarlo por API. Observación de errores saneada y comparación de contexto booleana; cero cuerpos privados guardados. Manifiesto, orquestación, consola y huellas en .tmp/doc128-operational-read-window. node --check y session.cjs --check PASS sin login/SQL/HTTP; la preparación no acredita ejecución real.

Este bloque limita FI-01 al histórico CONSTANTE clásico y UI, FI-07 a lectura de la pareja95/97, recuperación FI-08 y guardas de contrato FI-13. No acredita histórico esquema2 por HTTP, CARPETA real, otro propietario/empresa, falta/revocación de permiso, concurrencia real, respuesta perdida, herencia física o egresos/carga individual.7.7 permanece abierta35/36 y E2E permanece FAIL hasta resolver los pendientes con evidencia de su alcance.

Comprobación offline adicional con los contextos guardados:94 contra su propia referencia almacenada satisface los seis indicadores;93 conserva identidad/nivel/permiso pero falla ruta y sello. Resultado .tmp/doc128-cached-context-qualification.json; la referencia almacenada94 no se presenta como apertura actual ni prueba de autoridad vigente. OpenSpec estricto, refinamiento15/15, D-RI-07 diez archivos/24 funciones, enlaces/inventario/fixture y git diff --check PASS. No se ejecutó otra ventana real por este análisis.

<a id="resultado-lectura-operativa"></a>
## Ventana operativa autorizada:14/14 PASS y conservación completa

El usuario autorizó2fe1058474340cb372e48465e7a30a14 mediante «autorizado», incluido SELECT final aun ante fallo. Ejecución sobre HEAD51ff92e4f013f4889f059ac185b62fb0563e92e2, DLL activa14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512 y seis assets servidos verificados. Cuenta141/empresa2/nivel7/gabinete10, IIS local HTTPS/GESTOR, MembershipUsers RA/DA exclusivamente SELECT. Claim2026-11-28T01:48:55.531Z; fin01:52:54.996Z,239,465 segundos. Fecha local de ejecución2026-11-27.

| Casos reales | Resultado |
| --- | --- |
| UI-HISTORICO | 1/1 PASS: publicación38 CONSTANTE sin calendario,47 IMPORTACION vacío/requerido, cuatro cambios sin conservar selección temporal, regreso al histórico; una apertura/catalogReads1, cero preparaciones o confirmaciones. |
| Lecturas de planes | 3/3 PASS:94/v38 clásico sin fecha de importación;95/v47 clásico y97/v47 segmentado con2024-02-29. RESUMEN/VALORES/INCIDENCIAS, revisiones/huellas, totales y documentos contrastados con persistencia SELECT. |
| Recuperación de preparaciones | 2/2 PASS:13/revisión3/dos partes conserva2024-02-29;14/revisión1/sin partes omite fecha. Estado HTTP coincide con proyección de vencimiento sin modificar BORRADOR persistido. |
| CSRF ausente, CSRF incorrecto y origen ajeno | 6/6 PASS: tres probes para cada operación ConsultarRevisionPlan/ConsultarPreparacionPlan; HTTP403 SOLICITUD_NO_VERIFICADA y datos nulos. |
| JSON desconocido | 2/2 PASS: ambas operaciones rechazan HTTP400 CONFIGURACION_INVALIDA y datos nulos. |

Antes de las lecturas positivas, una respuesta AbrirImportacion actual calificó los cinco contextos94/95/97/13/14: identidad, nivel, permiso, ruta y sello coincidentes. El plan93 no recibió petición API; se conservó por SELECT. Tras cada grupo de cuatro rechazos se hizo una lectura saludable distinta, ambas aceptadas; no son retries ni casos extra de los14. Total de ASMX: catálogo UI1, apertura de calificación1, páginas de planes9, preparaciones2, rechazos8 y comprobaciones saludables2 =23.

Postflight completo y postflightVerified=true: documentos/revisiones/huellas93/94/95/97 iguales, ocho planes95–102 y publicaciones38/47/48 intactos; preparaciones13/14 y sus partes sin cambios. Lotes58/59 COMPLETADO, dos raíces/dos archivos cada uno; expedientes698/699 mantienen2024-02-29 y700/701 mantienen2025-04-01. Se preservan31 perfiles/48 versiones/14 preparaciones/103 partes y36 expedientes/3219 documentos del alcance. Cero preparaciones, confirmaciones, recepciones/cargas, cambios de permisos, borrados, despliegues o mutaciones de negocio; sin retry ni violaciones del guard.

REAL_READONLY_HTTP_PASS,14/14,63 SELECT/270 HTTP/23 ASMX/una sesión dentro de64/600/32/15 minutos autorizados. Credenciales liberadas, navegador cerrado y consola15800 terminada naturalmente con exitCode0 a01:52:55.0197082Z. Manifiesto CONSUMED_PASS; autorización consumida, no repetir o ampliar. Originales claim/state/session/consola y manifiesto autorizado preservados con resumen/huellas en .tmp/doc128-operational-read-window, excluidos de Git.

No se reclasifica la corrida487550e9 fallida ni el diagnóstico58fec75d403; se corrigió la selección del caso positivo y se ejecutó esta nueva ventana. Se complementan FI-01 CONSTANTE clásico/UI, FI-07 pareja clásica/segmentada, FI-08 recuperación con/sin raíces y FI-13 CSRF/origen/contrato. Permanecen fuera histórico esquema2 HTTP, CARPETA real, otro propietario/empresa, falta/revocación de permiso, concurrencia real, respuesta perdida, herencia física y egresos/carga individual.7.7 sigue abierta35/36 y la evidencia global E2E continúa incompleta;14/14 PASS corresponde a esta ventana acotada. Sin nuevo producto/DLL/build:106/106 soporte y las verificaciones locales anteriores se reutilizan, sin contarlos como ejecuciones nuevas.

<a id="fi13-autoridad-preparada"></a>
## FI-13: otro propietario y falta de permiso dentro de una sola empresa

El usuario aclaró «siempre va a ser una sola empresa». El alcance operativo de DOC128 queda limitado a empresa2: no se requiere una cuenta de otra empresa ni ejecutar cruce entre empresas. Ese escenario se clasifica NO_EJECUTADO por estar fuera del alcance solicitado, sin contarlo como PASS ni como requisito pendiente de esta instalación. Las guardas de empresa del producto y su regresión local permanecen vigentes. La propuesta anterior de nueve casos/tres cuentas nunca se autorizó o ejecutó; sus archivos se conservaron en proposal-before-single-company, excluidos de Git. La revisión2 de96adc57a sustituye esa propuesta por seis casos/dos cuentas.

Continuación local de7.7, sin nueva autenticación, SQL o HTTP real. Se reutilizan DOC119 second-accounts para calificar cuentas, openSession/DOC111 para login y errores saneados, DOC114 para consultas acotadas/observaciones y safePost/DOC110 sin retries. No se añade otro runner, framework, configuración Playwright o .env, ni cambia producto/DLL. El puente PLAN-03 de revocación queda fuera del alcance de cero cambios de permisos.

Las dos cuentas se elegirán por el usuario e introducirán enmascaradas en consola privada; no se enumeran candidatas ni se guardan nombres o claves. readAuthorityReadAccount consulta empresa2 y el login introducido mediante parámetros/LIMIT2; exige un único usuario/perfil y cuenta activa. La calificación retorna solo IDs/rol/facultades. No selecciona columnas de contraseñas. Si alguna cuenta no existe o incumple el rol/empresa, se detiene sin login, sustitutos o creación de cuentas.

| Rol de cuenta existente | Calificación SELECT obligatoria | Casos HTTP propuestos |
| --- | --- | --- |
| OTHER_OWNER | Usuario distinto de141, empresa2, IMPORTAR_CARPETAS=1. | RESUMEN del plan95 clásico, plan97 segmentado y preparación13:403 ACCESO_DENEGADO/datos nulos. |
| NO_IMPORT_PERMISSION | Usuario distinto de141, empresa2, IMPORTAR_CARPETAS=0. | Las mismas tres lecturas deben denegarse por autoridad, no por sesión ausente o CSRF. |

La revisión de RenderImportacionCarpetas y EjecutarOperativo confirma que, sin IMPORTAR_CARPETAS, no se emite el control/token y la autoridad se evalúa antes del guard CSRF. openSession incorpora una opción explícita authorityReadOnlyDenied, restringida a SELECT autorizado sin efectos: conserva la sesión tras login/página válidos, exige ausencia exacta del control y no emite diagnóstico automático o token inventado. No concede PASS por abrir la página. Cada lectura posterior debe devolver ok=false, HTTP403, ACCESO_DENEGADO y datos nulos. La cuenta con permiso usa su token real emitido en la página. No se permite contar401 SESION_REQUERIDA,403 SOLICITUD_NO_VERIFICADA u otro rechazo como evidencia de autoridad.

assertAuthorityReadDenial exige ese contrato exacto y un rechazo explícito; solo retorna observación saneada. El error conserva únicamente HTTP/código/forma/presencia de datos/ID diagnóstico válidos.130/130 pruebas locales de soporte PASS, cero omitidas:106 previas, cinco existentes de DOC119 y19 de roles, duplicados, consulta parametrizada, ausencia del control, autorización sin efectos y rechazos estrictos. Se retiró el caso que calificaba una cuenta de otra empresa y se exige rechazar ese rol antes del SELECT. No se suman como una nueva ejecución de la regresión185 o del14/14 real. Log actual .tmp/doc128-fi13-single-company-support.log; el log anterior131/131 permanece intacto.

Ventana96adc57ae116882916a4624ab27717c5 revisión2 PREPARED_NOT_AUTHORIZED. IIS https://localhost/GestionDocumental-Docuarchi.net/, GESTOR, certificado local, DSN MembershipUsers RA/DA exclusivamente SELECT; recursos del propietario141/empresa2/nivel7/gabinete10. Seis negativos, tres por cada rol, ambas cuentas de empresa2. Máximo dos sesiones sucesivas/una por cuenta,15 minutos totales,64 SELECT (60 previstos),600 HTTP totales y8 ASMX de lectura (seis previstos). Cero preparaciones, confirmaciones, recepciones/cargas, mutaciones de negocio, altas de cuentas, permisos, borrados o despliegues. Login/sesión normales permitidos. Primer fallo detiene todos los casos, sin retry; el SELECT final en finally se propone expresamente incluso ante fallo de lectura. Si falla ese control, también se detiene.

Se protegen93/94/95/97 por referencia/documentos; los ocho planes95–102, publicaciones38/47/48, preparaciones13/14 y partes, lotes58/59, fechas y conteos anteriores. También se compara antes/después la calificación de las dos cuentas. Guard de navegador bloquea peticiones de negocio inesperadas; las únicas API de prueba son ConsultarRevisionPlan95/97 RESUMEN/página1/revisión fijada por SELECT y ConsultarPreparacionPlan13 RESUMEN/página1. Manifiesto, sesión, consola y huellas excluidos en .tmp/doc128-fi13-read-window. Sintaxis y --check PASS sin conectar al ambiente. HEAD/fuentes/DLL se fijan a la entrega verificada; claim único y credenciales solo efímeras.

La disponibilidad de las dos cuentas está pendiente de confirmación del usuario; el manifiesto no habilita ejecución. No se heredan las autorizaciones consumidas. Este bloque no acredita revocación temporal, endpoints de escritura ajenos ni los otros FI pendientes. El cruce real entre empresas queda fuera del alcance por la aclaración del usuario.7.7 continúa abierta35/36 por la cobertura aplicable aún pendiente;14/14 real anterior conservado.

Verificación final de preparación: OpenSpec estricto, refinamiento15/15, D-RI-07 diez archivos/24 funciones, enlaces/inventario/fixture estable y git diff --check PASS. Cambios exclusivos de soporte/ensayos/documentación; no se recompila o despliega el producto.

<a id="fi13-cuentas-encontradas"></a>
## FI-13: cuentas encontradas por SELECT y preflight detenido antes de HTTP — 2026-11-28

El usuario pidió «busca por mi las cuentas», manteniendo empresa2 como único ámbito. Búsqueda d3fad9174ff7b167788bdf7783cfdf94 sobre MembershipUsers/RA: tres SELECT, cero HTTP/sesiones/escrituras. Reutiliza findSecondAccounts de DOC119 para fijar propietario141/empresa2 mediante lote58 y buscar cuentas activas con permiso; reutiliza la misma consulta de candidatas con el predicado cerrado IMPORTAR_CARPETAS=0 para el otro rol. Filtros de empresa, propietario distinto, cuenta activa, perfil/login únicos y exclusión de CONSULTAPUBLICO conservados. Máximo30 candidatas por rol, sin consultas de contraseñas o cambios de permisos.

Resultado FOUND_BOTH_ROLES: una candidata con permiso, ID136; se obtuvieron30 candidatas sin permiso, incluida ID194. Al alcanzar LIMIT30, ese segundo número no acredita el total del catálogo: son al menos30. No se afirma que las cuentas hayan iniciado sesión o que sus contraseñas estén disponibles. Los nombres se mostraron solo en consola privada; los archivos excluidos conservan IDs/roles, sin nombres de login o credenciales. La cuenta MySQL y su contraseña permanecieron efímeras y fueron liberadas. Cuatro comprobaciones offline previas verificaron ambos roles, ausencia de candidatas, empresa incorrecta y fallo SELECT, sin conexiones reales.

Búsqueda iniciada2026-11-28T14:28:39.038Z, SELECT terminados14:28:46.967Z; consola9160 cerrada naturalmente con exitCode0 a14:29:46.9964151Z tras mostrar el resultado. Estado y resumen con huellas en .tmp/doc128-company2-account-lookup, excluidos de Git. Fuente privada de ejecución .tmp/doc128-find-company2-accounts.cjs; contraseñas de aplicación no consultadas. La búsqueda solicitada se completó, sin convertirla en aceptación HTTP FI-13.

En paralelo terminó la ventana FI-13 revisión2 de96adc57a, iniciada ante «continua» sobre HEADd1bea9e56c61abe7b0a549f79a13c05f5f56ff3b. Se detuvo en QUALIFY_ACCOUNTS tras dos SELECT: el primer rol pasó; la consulta de la segunda cuenta introducida no devolvió exactamente una fila y emitió DOC119_AUTHORITY_ACCOUNT_NOT_UNIQUE. No se conserva el conteo real de filas ni el nombre introducido: no atribuir el fallo a duplicados, contraseña incorrecta o producto. Los seis casos son NO_EJECUTADO; cero login, sesiones, HTTP, ASMX, escrituras o retry. El fallo ocurre antes de construir el baseline de recursos, por lo que no hubo postflight; no se declara una comparación posterior inexistente.

Credenciales liberadas, estado STOPPED_REVIEW_REQUIRED, consola35320 terminada naturalmente con exitCode2 a2026-11-28T14:31:26.3869164Z. Manifiesto CONSUMED_STOPPED; originales y resumen STOPPED_BEFORE_HTTP en .tmp/doc128-fi13-read-window. No repetir esa ventana. Los intentos locales de enfocar/cancelar la entrada no entregaron teclas; el último comprobó que el estado ya había cambiado y no actuó. La parada procede del preflight, no de una terminación forzada.

Disponibilidad en catálogo resuelta para ambos roles; sigue faltando disponer de las contraseñas de aplicación de las cuentas elegidas. Una continuación debe fijar IDs/cuentas verificadas antes del login, sin cambiar permisos o tratar una candidata como sesión acreditada.14/14 real anterior conservado;7.7 abierta35/36 por cobertura aplicable pendiente. Sin producto/DLL/build nuevos,130 pruebas locales previas reutilizadas y sin nueva regresión necesaria por documentación/datos de ejecución.

<a id="fi13-ids-fijados"></a>
## FI-13 preparado con IDs136/194 y login resuelto por SELECT

Ante «continua» se corrigió la entrada ambigua del preflight sin repetir96adc57a. readAuthorityReadAccountById, en el soporte DOC119 existente, consulta empresa2 e ID fijado mediante parámetros/LIMIT2. Exige cuenta activa, perfil/login únicos y rol vigente; devuelve la prueba de identidad separada del login canónico. Solo la prueba sin nombre se persiste. El login y las contraseñas se mantienen efímeros para la sesión; no se consultan columnas de contraseñas.

134/134 pruebas de soporte PASS, cero omitidas:130 previas y cuatro nuevas de selección por ID, empresa/rol, referencia cambiada, login inválido, duplicados y errores saneados sin retry. Log .tmp/doc128-fi13-pinned-support.log. No se recompila o despliega el producto. Se conserva el preflight fallido y la búsqueda real con su procedencia; las pruebas locales no acreditan login136/194.

Ventana nueva4687d01b1aa61a89b0863338f1cd7354 revisión3 PREPARED_NOT_AUTHORIZED, derivada de la misma orquestación DOC111/DOC114/DOC119. Cuenta136 OTHER_OWNER y194 NO_IMPORT_PERMISSION, ambas de empresa2, recursos del propietario141/nivel7/gabinete10. IIS local HTTPS/GESTOR, MembershipUsers RA/DA exclusivamente SELECT. Primero solicita las dos credenciales MySQL de lectura; resuelve y califica los IDs y después pide únicamente las dos contraseñas de aplicación, sin pedir nombres de usuario. Detiene si cambió cualquier referencia/rol o falta una contraseña, sin sustitutos o permisos nuevos.

Se mantienen seis casos: RESUMEN de planes95/97 y preparación13 desde cada cuenta, exigiendo ok=false/403 ACCESO_DENEGADO/datos nulos. Máximo dos sesiones sucesivas/15 minutos,64 SELECT (60 previstos),600 HTTP totales y8 ASMX de lectura (seis previstos), cero mutaciones de negocio/altas/permisos/cargas/borrados/despliegues. Primer fallo detiene sin retry. SELECT final en finally incluido aun ante fallo de lectura, con las cuentas calificadas nuevamente por ID y login comparado solo en memoria, además de todos los recursos/publicaciones/lotes/fechas/conteos protegidos anteriores. Login y diagnóstico normales permitidos.

Manifiesto/sesión/consola/huellas excluidos en .tmp/doc128-fi13-pinned-window; sintaxis y --check PASS sin conexión. Claim único, HEAD/fuentes/DLL fijados. No se modifica la ventana consumida96adc57a.7.7 permanece abierta35/36 hasta verificar los escenarios aplicables; cruce entre empresas fuera del alcance por el usuario y14/14 anterior preservado.

<a id="fi13-login-rechazado"></a>
## FI-13 con IDs fijados: selección validada, login136 rechazado y postflight completo

El usuario indicó «continua» después de la búsqueda solicitada de cuentas. Ventana4687d01b1aa61a89b0863338f1cd7354/revisión3 ejecutada sobre HEADffcdcaee55c5892a813a1bc93d61aaea3c02eb6f y DLL14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512, mismo IIS local HTTPS/GESTOR/MembershipUsers, empresa2 exclusiva. Claim2026-11-28T15:09:43.954Z; fin15:13:02.177Z. Dos SELECT resolvieron inequívocamente136 activa/con permiso y194 activa/sin permiso. Logins canónicos solo en memoria, pruebas de cuenta sin nombres persistidas; las contraseñas se introdujeron enmascaradas tras esa resolución.

El preflight de recursos terminó correctamente. En el primer login, rol OTHER_OWNER/ID136, el observador compartido de DOC111 clasificó la respuesta como DOC111_LOGIN_CREDENTIALS_REJECTED. Se detuvo sin retry: no se abrió la sesión de194 ni se llamó ConsultarRevisionPlan o ConsultarPreparacionPlan. Los seis casos FI-13 son NO_EJECUTADO. No se conserva la contraseña o el mensaje del servidor, y no se atribuye el rechazo a una causa más concreta o a la lógica de importación. La cuenta existe y sus facultades quedaron verificadas; eso no acredita una contraseña o login válidos.

SELECT final autorizado en finally y postflightVerified=true:136/194 mantienen identidad, empresa, actividad, permiso y login comparado solo en memoria; referencias/documentos93/94/95/97 y los ocho planes95–102 intactos, publicaciones38/47/48 y preparaciones13/14/partes sin cambios. Lotes58/59 COMPLETADO, fechas de698/6992024-02-29 y700/7012025-04-01,31 perfiles/48 versiones/14 preparaciones/103 partes y36 expedientes/3219 documentos del alcance preservados. Cero mutaciones de negocio, permisos, cargas, borrados, despliegues o violaciones del guard.

Estado STOPPED_REVIEW_REQUIRED,60 SELECT/100 HTTP/0 ASMX de importación, un contexto de navegador para un login rechazado y cero logins acreditados. firstFailure conserva AUTHENTICATION/DOC111_LOGIN_CREDENTIALS_REJECTED; el error posterior DOC128_READ_REQUIRED_READ_COVERAGE solo marca la cobertura incompleta después del postflight, no otro intento o fallo funcional de importación. Credenciales liberadas, navegador cerrado y consola37412 terminada naturalmente con exitCode2 a15:13:02.2859395Z. Manifiesto CONSUMED_STOPPED; originales y resumen STOPPED_LOGIN_REJECTED con huellas en .tmp/doc128-fi13-pinned-window.

No repetir la ventana consumida o probar contraseñas alternativas automáticamente. Una nueva ejecución requiere credenciales de aplicación vigentes para las cuentas fijadas, comenzando por136; no se consultan contraseñas en MySQL ni se cambian permisos para superar el rechazo. La selección ambigua anterior quedó resuelta, pero FI-13 HTTP aún no se ejecutó.14/14 real anterior y demás evidencia preservados,7.7 abierta35/36. Sin producto/DLL/build nuevo;134/134 pruebas locales corresponden a la preparación verificada y no sustituyen el login rechazado.

<a id="fi13-lecturas-pass"></a>
## FI-13 de lecturas:6/6 PASS con cuentas136/194 y postflight completo

El usuario confirmó «si tengo la clave» ante la pregunta explícita sobre la disponibilidad de una contraseña vigente para136. Se ejecutó una ventana nueva f169f620a62b171f8c9bfedd8c9fc8b5/revisión4, con validCredentialsDeclared exigido antes de conectar; no se repitió la ventana4687d01b consumida. Mismos seis casos, empresa2 exclusiva, cuentas136/194 fijadas, IIS local HTTPS/GESTOR y MembershipUsers RA/DA SELECT. HEAD de ejecución dad325d6701596145965fa0ef56a809c33cd8169 y DLL14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512 verificados. Claim2026-11-28T15:26:14.348Z; fin15:29:45.026Z.

Los dos logins se resolvieron por SELECT de empresa/ID y solo se usaron en memoria o para identificar la cuenta en la consola privada. No se solicitaron nombres de usuario ni se consultaron contraseñas en MySQL. El operador introdujo las contraseñas enmascaradas. Ambas cuentas activas, roles e identidades únicos validados antes del login y comparados después; dos contextos/sesiones sucesivas, ambos accesos acreditados.

| Cuenta y rol | Lecturas reales | Resultado |
| --- | --- | --- |
|136, OTHER_OWNER, IMPORTAR_CARPETAS=1 | ConsultarRevisionPlan95 y97, RESUMEN/página1/revisión fijada por SELECT; ConsultarPreparacionPlan13 RESUMEN/página1. |3/3 PASS: cada lectura403 ACCESO_DENEGADO, ok=false y datos nulos, con token propio emitido en su página. |
|194, NO_IMPORT_PERMISSION, IMPORTAR_CARPETAS=0 | Las mismas dos revisiones de plan y recuperación13. |3/3 PASS: cada lectura403 ACCESO_DENEGADO, ok=false y datos nulos. Página autenticada sin control/token de importación; la autoridad rechaza antes del guard CSRF. |

Las seis observaciones conservaron únicamente operación, referencia, HTTP/código, forma/presencia de datos y operacionId32-hex; ningún cuerpo, inventario, fecha ajena, contraseña o cookie. No se aceptó401 SESION_REQUERIDA ni403 SOLICITUD_NO_VERIFICADA como resultado de autoridad. Seis assets servidos por sesión coincidentes con las fuentes revisadas; cero peticiones de negocio inesperadas o violaciones del guard. No se prepararon, confirmaron, recibieron o cargaron documentos, ni se cambiaron permisos o publicaron binarios.

Postflight completo y postflightVerified=true:136/194 mantienen empresa/identidad/actividad/facultades y login comparado solo en memoria; documentos/revisiones/huellas93/94/95/97 iguales y planes95–102 intactos. Publicaciones38/47/48, preparaciones13/14 y partes preservadas. Lotes58/59 COMPLETADO con dos raíces/dos archivos cada uno; expedientes698/699 mantienen2024-02-29 y700/7012025-04-01. Conteos31 perfiles/48 versiones/14 preparaciones/103 partes,36 expedientes/3219 documentos del alcance intactos.

REAL_AUTHORITY_READ_PASS,6/6 casos,60 SELECT/496 HTTP/6 ASMX de lectura/dos sesiones dentro de64/600/8/dos/15 minutos autorizados. Cero mutaciones de negocio, retry, fallos o casos omitidos dentro de esta ventana. Credenciales liberadas, navegador cerrado y consola38448 terminada naturalmente con exitCode0 a15:29:45.0514268Z. Manifiesto CONSUMED_PASS; no repetir/ampliar. Originales, manifiesto autorizado y resumen con huellas en .tmp/doc128-fi13-valid-credentials, excluidos de Git.

Los fallos96adc57a de calificación y4687d01b de login permanecen consumidos e intactos; este6/6 pertenece a una nueva ejecución tras confirmar disponibilidad de credenciales. Se acredita FI-13 para lecturas ajenas y sin permiso, complementando CSRF/origen/JSON del14/14 previo, sin sumarlos como una única corrida. No acredita revocación temporal o endpoints de escritura ajenos, concurrencia/pérdida de respuesta, herencia física, CARPETA real, egresos/carga individual o histórico esquema2 HTTP. El cruce entre empresas sigue fuera del alcance del usuario.7.7 abierta35/36 por cobertura aplicable pendiente; sin nueva DLL/build del producto y134 pruebas locales previas reutilizadas con su procedencia.

<a id="aceptacion-por-bloques"></a>
## Cierre de7.7 por entregables y siguiente bloque preparado

El punto7.7 agrupa múltiples resultados y su contador no muestra el avance interno. Se propuso sustituirlo por quince entregables atómicos conservando sus D-11/RQ-11: seis acreditados y nueve pendientes, once M/cuatro S. Propuesta local .tmp/doc128-atomic-acceptance-proposal.md, aún no aplicada a tasks.md; las35 tareas completas y el gate final7.7 se preservan. Las complejidades son relativas, sin promesa de duración. Los pendientes se organizan en tres frentes operativos:

| Frente | Entregables y evidencia restante | Reutilización encontrada |
| --- | --- | --- |
| Integridad y recuperación en curso | Carrera de registros, recuperación de acuse omitido y descarte de respuesta tardía de UI. La siguiente ventana prepara los dos primeros; la respuesta tardía de UI conserva su tarea propia. | DOC114 createPreparationClient/consultas/controles; DOC120 carreras nativas y navegador existentes; DOC113 para UI. |
| Rango y herencia | Rechazo inicial>final con fixture conocido e índice FECHA heredado físico cuando exista un recurso compatible. Identificar primero el recurso; no crear índice/regla automática para fabricar la prueba. | DOC111 runRec/verify, resolvedor/coordinador y SELECT de gabinete existentes. |
| Regresión documental y revisión de UI | Egresos y carga individual reales con efectos nuevos acotados; calendario/teclado/móvil y editor publicado servido con actor identificado. READY/count0 y pruebas sintéticas no acreditan almacenamiento real o QA humana. | DOC110 fuentes, DOC111 importación, DOC117 coexistencia/carga y DOC113 UI. |

Ya acreditados: compatibilidad canónica, contrato HTTP/fecha y parcial, dos creaciones/replay con fechas físicas, autoridad de lectura/JSON, UI histórica y proyecciones persistidas. Cada uno mantiene su procedencia y límites; no son una nueva corrida agregada. La revisión del encargo FI-13 no encuentra una obligación independiente de revocar temporalmente permisos; se retira ese gate añadido, sin eliminar guardas o afirmar que se ejecutó. Tampoco se exige convertir el fixture sintético93 en lectura HTTP positiva: FI-02 comprueba serialización/huellas, y el documento93 ya tiene esa evidencia. El cruce real entre empresas sigue fuera del alcance del usuario. Las variantes aún no ejecutadas no se reclasifican como PASS.

<a id="carrera-recuperacion-preparada"></a>
### Próxima ventana: concurrencia de partes y recuperación de acuse

cea886ff716d0b6731682808824ae1e1 PREPARED_NOT_AUTHORIZED. Cuenta141/empresa2/nivel7/gabinete10, publicación existente30/47 IMPORTACION, IIS local HTTPS/GESTOR y MembershipUsers RA/DA SELECT. Dos sesiones independientes de la misma cuenta,15 minutos, máximo80 SELECT (71 previstos),800 HTTP y12 ASMX (nueve previstos). Únicos efectos nuevos permitidos: dos cabeceras BORRADOR y dos partes RAICES; cero perfiles/publicaciones/planes/lotes/expedientes/documentos, recepciones/cargas, permisos, borrados o despliegues. Los controles siguen siendo solo SELECT; las altas de metadatos se harían exclusivamente por endpoints existentes tras autorización específica.

| Caso preparado | Verificación observable |
| --- | --- |
| CONCURRENT-ROOTS | Dos sesiones enlazan la misma cabecera mediante la misma clave: tres llamadas Iniciar totales para dos cabeceras nuevas, con la segunda llamada de RACE como comprobación idempotente planificada. Liberación conjunta de partes1/3, fechasA/B y revisión1: una aceptación/revisión2 y un409 CONFLICTO_REVISION/ok=false/datos nulos; SQL conserva una sola parte y la fecha ganadora. Se prueba concurrencia HTTP con sesiones independientes, sin afirmar una traza de contención interna de MySQL que no se capture. |
| FRESH-REVISION-MIXED-DATE | Otra solicitud, posición2 aún no utilizada, fecha opuesta y revisión vigente2:400 SOLICITUD_INVALIDA, sin cambio de cabecera o partes. No es un retry del registro concurrente rechazado. |
| ACK-LOSS-RELOAD-RECOVERY | Segunda cabecera con fechaA: tras una respuesta real200/ok=true que acredita parte persistida, el envoltorio omite ese acuse antes de entregarlo al cliente y provoca incertidumbre. No es una caída espontánea de red. El cliente incierto no reescribe; consultas nuevas antes/después de recarga real conservan ID/revisión2/fechaA, una parte SQL y cero planes. |

Los rechazos y la pérdida de acuse descritos son resultados previstos de esos casos; cualquier otro fallo detiene las solicitudes nuevas, sin retry. SELECT final en finally expresamente propuesto aun ante fallo, con recuperación de referencias solo por las dos claves nuevas del run si faltara un ID. Ambas cabeceras se verifican por SELECT de clave/propietario/empresa/nivel/versión antes de registrar partes, evitando modificar recursos anteriores. Se conservan perfiles/publicaciones, planes93/94/95/97 y95–102, preparaciones13/14/partes, lotes58/59, fechas y conteos físicos. El incremento global de preparaciones/partes debe coincidir exactamente con los recursos del run, dentro del máximo2/2; no hay limpieza o borrado.

Soporte DOC114 ampliado sin producto/DLL nuevos: registerDatePartsConcurrently exige dos clientes distintos, posiciones no consecutivas/revisión común y exactamente una aceptación/un conflicto de dominio. La observación permite RegistrarPartePreparacion y solo añade domainRejected=true cuando el sobre observado tiene ok=false/datos nulos.138/138 pruebas locales PASS (134 previas+4 nuevas), ambos posibles ganadores, doble aceptación, rechazo incorrecto, payload inválido y no filtración. Log .tmp/doc128-race-support.log. Protocolo completo privado verificado con transporte y SQL simulados: dos recorridos PASS, éxito y fallo inesperado de carrera, verificando parada antes de nuevas mutaciones y postflight/credenciales liberadas; .tmp/doc128-race-recovery-offline.log.

Se conservan dos fallos del verificador antes de su resultado final: una aserción de privacidad confundía el estado AWAITING_PRIVATE_INPUT con un secreto, y una ruta Windows no interceptaba Playwright. Ese segundo defecto permitió intentos no autenticados de obtener un asset del IIS durante diagnósticos iniciales; no hubo login, SQL real o escrituras. Se corrigió normalizando la ruta y rechazando cualquier dependencia externa no simulada. Los dos recorridos finales están completamente simulados; no se presentan los intentos iniciales como una E2E PASS.

Manifiesto/sesión/consola/huellas en .tmp/doc128-race-recovery-window, excluidos de Git; sintaxis y --check PASS sin conexión de esa ventana, autorización falsa y sin claim. HEAD/fuentes/DLL fijados; no se inicia por las autorizaciones de lectura consumidas. Solo se preparó el siguiente bloque, con sus efectos concretos para revisión.7.7 continúa abierta y los resultados14/14 y6/6 anteriores permanecen intactos.

<a id="carrera-recuperacion-pass"></a>
## Concurrencia y recuperación:3/3 PASS con dos borradores nuevos

El usuario respondió «autorizado» al alcance concreto de la ventana cea886ff716d0b6731682808824ae1e1. Se registraron las ocho autorizaciones antes del claim y se ejecutó sobre HEADf8b330009029a8d33f64ffc2a779d079693a3a88, fuentes verificadas y DLL14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512. IIS local HTTPS/GESTOR, cuenta141/empresa2/nivel7/gabinete10, publicación existente30/47 y MembershipUsers RA/DA solo SELECT. Claim2026-11-28T16:29:54.725Z; fin16:35:27.485Z, dentro de15 minutos incluyendo entrada privada. Dos contextos/sesiones independientes de la misma cuenta y assets servidos coincidentes con las fuentes revisadas.

| Caso ejecutado | Resultado real |
| --- | --- |
| CONCURRENT-ROOTS | Cabecera15, dos llamadas Iniciar con la misma clave enlazaron la misma revisión1. Partes1/3 con fechasA/B liberadas conjuntamente, peakInFlight2. Ganó parte1/fecha2024-02-29/revisión2; parte3 recibió409 CONFLICTO_REVISION/ok=false/datos nulos. SELECT confirmó una sola parte y la fecha ganadora. |
| FRESH-REVISION-MIXED-DATE | Nueva posición2, fecha2025-04-01 y revisión vigente2:400 SOLICITUD_INVALIDA. Cabecera y partes idénticas antes/después por SELECT; no es un retry de la parte3 rechazada. |
| ACK-LOSS-RELOAD-RECOVERY | Cabecera16: parte1/fecha2024-02-29 aceptada realmente200/ok=true/revisión2. El transporte descartó ese acuse mediante la inyección prevista antes de entregarlo al cliente, que quedó incierto y no reescribió. SELECT confirmó una parte; dos consultas RESUMEN, antes/después de recarga real, recuperaron ID16/revisión2/fechaA. |

REAL_DATE_RACE_RECOVERY_PASS,3/3 casos,71 SELECT/597 HTTP/9 ASMX/dos sesiones, sin violaciones o fallos inesperados. Las nueve llamadas ASMX comprenden tres Iniciar (dos altas y un enlace idempotente planificado), cuatro Registrar (dos aceptados y los dos rechazos previstos) y dos Consultar. No son nueve lecturas aunque el contador heredado se llame asmxReads. Sin retry de escritura ni repetición de la ejecución.

Postflight completo y postflightVerified=true: los únicos efectos nuevos son dos cabeceras BORRADOR15/16 y dos partes RAICES. Incrementos globales exactos14→16 preparaciones y103→105 partes,31 perfiles/48 versiones intactos. Planes93/94/95/97 y95–102, documentos/revisiones/huellas, publicaciones38/47/48 y preparaciones13/14/partes preservados. Lotes58/59 COMPLETADO, fechas de698/6992024-02-29 y700/7012025-04-01,36 expedientes/3219 documentos del alcance intactos. Cero planes, lotes, expedientes, documentos, perfiles/publicaciones, recepciones/cargas, permisos, borrados o despliegues nuevos; controles exclusivamente SELECT y altas solo mediante endpoints existentes.

Credenciales liberadas y navegador cerrado; consola34424 terminó naturalmente con exitCode0 a16:35:27.5203312Z. Se cerró por fin exitoso, no por pérdida de la ventana o fallo de ejecución. Manifiesto CONSUMED_PASS, copia autorizada y originales/huellas/resumen conservados en .tmp/doc128-race-recovery-window, excluidos de Git. No reabrir ni repetir esta autorización consumida. Las comprobaciones finales verificaron fuentes/sesión/DLL y duración/contadores/efectos;138/138 soporte local y dos protocolos simulados corresponden a la preparación previa con las mismas fuentes, sin repetirlos en esta entrega documental.

Este bloque acredita concurrencia HTTP con sesiones independientes e invariantes persistidas, sin afirmar captura de una espera interna del bloqueo MySQL. La omisión de acuse es una inyección controlada posterior al éxito real, no una caída espontánea de red; la recuperación observada usa un cliente nuevo de consulta antes/después de recargar y no completa por sí sola toda la UX de recuperación. No acredita respuesta tardía de UI, rango/herencia física, egresos/carga individual o QA humana. La propuesta atómica local pasa de seis a ocho entregables acreditados y de nueve a siete pendientes; sigue sin aplicarse a tasks.md.7.7 permanece abierta35/36. Resultados anteriores y sus fallos conservan su procedencia; sin código/DLL/build nuevos.

<a id="ui-final-preparada"></a>
## Revisión de pendientes: calendario acreditado y ventana conjunta preparada

La revisión de la evidencia existente evita repetir una prueba real ya completada. DOC113_UI_RESULT de3133537baa60d75d35a29e26242e0949 acredita UI-FECHA PASS contra IIS, calendarVerified=true, domVerified=true y planes99/100 sin confirmaciones. Su HEADcbc65f7ee15ec755c54814dc8ba28d7e0393a203 contiene la misma función runDateUi actual, comparada mediante AST y normalizando únicamente CRLF/LF. SHA de la función normalizada a72bd40ea9ce98f7bb39c6779d4e7c6ee651dc66a1243255773f8c5794044e4f; script servido8d99086b3c191cc54619d8963fac26b4499d79aba80667d63ccda549837e6427. La función exige etiqueta, aria-required, error asociado mediante aria-describedby/aria-invalid, foco, Tab y calendario/diálogo dentro de375px. Se retira el pendiente duplicado del calendario; no se introduce una aprobación humana no exigida por FI-12. Prueba de procedencia en .tmp/doc128-calendar-provenance.json, sin nueva conexión.

Quedan seis entregables en la propuesta atómica: respuesta tardía/identidad de revisión, rango inicial-final, herencia física cuando exista recurso compatible, egresos, carga individual y editor publicado. Nueve acreditados/seis pendientes; tasks.md conserva sus35 tareas completas y7.7 abierta. El contador oficial no se modifica ni se afirma aceptación integral.

Hallazgo de UI: mientras PrepararPlan está pendiente, el calendario y el selector de perfil están deshabilitados; action también rechaza cambios cuando model.busy. La siguiente prueba observa esa barrera durante la espera y la invalidación posterior al cambiar fecha, sin habilitar controles a la fuerza. No equivale a observar una respuesta antigua entregada después de haber cambiado la fecha en la misma ventana; FI-09 conserva ese límite. La prueba local del controlador existente sí descarta tickets obsoletos, pero no se reclasifica como E2E nueva.

Ventana nueva1a9d07b74873ddd515c204d0c1cfe8a2 PREPARED_NOT_AUTHORIZED: IIS local HTTPS/GESTOR, cuenta141/empresa2/nivel7/gabinete10, publicación existente30/47 y MembershipUsers RA/DA solo SELECT. Una sesión/15 minutos, máximo96 SELECT,900 HTTP y48 ASMX. Efectos nuevos limitados a dos planes sin confirmar; cero cabeceras de preparación/partes/perfiles/publicaciones/lotes/expedientes/documentos, recepciones/cargas, permisos, borrados o despliegues. Tres casos preparados:

| Caso | Alcance observable |
| --- | --- |
| UI-PENDING-BARRIER | UI-FECHA existente, dos inventarios de las mismas dos raíces y fechasA/B. Primer POST validado por origen/recursos/fecha; un fetch sin retry obtiene la respuesta real y registra ID antes de inspeccionar edición bloqueada/confirmación ausente y entregarla. Después se cambia fecha, desaparece confirmación anterior, se obtiene un plan distinto y SELECT conserva la primera revisión. No se fuerza cambio durante el bloqueo. |
| PUBLISHED-EDITOR | Abrir por UI el perfil30/publicación47 existente, sin crear o editar: grupos contraídos, expandir/contraer por teclado, inputs deshabilitados, Guardar/Publicar ausentes y Agregar visible/deshabilitado a375px. Actor de revisión automatizada identificado como Codex; se informa cantidad real de reglas sin fabricar un perfil largo o una aprobación humana. |
| RESOURCE-DISCOVERY | SELECT de hasta256 reglas de versiones publicadas existentes de empresa2, con límite adicional que detecta truncamiento. Candidatos IMPORTACION con FECHA_FINAL e índices FECHA de fuente EXPEDIENTE/FECHA_INICIAL; guardar solo IDs/conteos. No acredita valores físicos, no crea sustitutos y no declara ausencia fuera del conjunto inspeccionado. |

No se intenta añadir FECHA_FINAL en una solicitud de ensayo para fabricar el caso: ServicioPerfilImportacion.Ensayar usa el snapshot persistido al tratarse de una publicación. Primero deben existir reglas compatibles. Los candidatos encontrados requerirían después concretar el dato y efecto del recorrido físico; la búsqueda no los autoriza.

Reutilización: DOC111 para login/fixtures, DOC113 para apertura/UI-FECHA/calendario/SELECT y DOC114 para controles físicos/lectura de planes. Sin runner, configuración, login o .env nuevos. Solo soporte DOC113 admite un observador opcional UI-FECHA, después de validar payload/origen; el guard registra una violación y aborta entrega si falla. Lecturas mantienen el contador de contexto mediante fallback. Datos/manifiesto/sesión/consola excluidos en .tmp/doc128-ui-final-window, fuentes/HEAD/DLL fijados, autorización falsa y sin claim. Primer fallo inesperado detiene solicitudes nuevas, sin retry; SELECT final expresamente propuesto aun ante fallo, detecta planes por raíces únicas y exige delta global exacto. Protege todos los recursos previos, incluidas preparaciones15/16 y sus partes.

Verificación local de esta preparación:8/8 pruebas DOC128 de Chromium/guard PASS (.tmp/doc128-pending-ui-local.log), cuatro nuevas y cuatro existentes; tres recorridos del protocolo completamente simulados PASS (.tmp/doc128-ui-final-offline.log): éxito, fallo de barrera UI y fallo del editor, con parada antes de posteriores casos, SELECT final y liberación de secretos. El simulador rechaza dependencias externas sin sustituto; cero HTTP/SQL reales. Sintaxis y --check sin conexión PASS. No repetir las138 pruebas de soporte previas, sumar resultados como una sola corrida o llamar a esta preparación una E2E real PASS. Sin producto/DLL/build nuevos; calendario3133 y resultados reales3/3,6/6,14/14 conservan su procedencia.

<a id="ui-final-detenida"></a>
## Ventana conjunta: UI acreditada, parada posterior y postflight incompleto

El usuario indicó «continua» inmediatamente después de la solicitud concreta de autorización para la ventana conjunta. Se registró esa instrucción antes del claim de1a9d07b74873ddd515c204d0c1cfe8a2, HEAD95e399b91831a2339406df687ddb35e31ee6aa90 y DLL14305e7f7ec49b3882d78d7dbc61813003ff8338325ee0fe881924f047307512. IIS local HTTPS/GESTOR, cuenta141/empresa2/nivel7/gabinete10, publicación30/47 y MembershipUsers RA/DA SELECT. Claim2026-11-28T17:32:38.980Z; fin17:36:23.930Z.

UI-PENDING-BARRIER ejecutado PASS: mientras se retenía el acuse real del plan103/fecha2024-02-29, calendario/perfil/preparar estaban deshabilitados y confirmar ausente. Tras entregarA, cambiar a2025-04-01 invalidó la confirmación anterior, preparó un plan distinto104 y SELECT mantuvo intacta la primera revisión. UI-FECHA completó calendario/error/foco/375px y dos planes, cero confirmaciones, importDateVerified/previousPlanUnchanged/calendarVerified/domVerified/pendingBarrierVerified=true. Este PASS pertenece al primer caso; no se declara PASS de toda la ventana ni observación de respuesta antigua entregada después de un cambio bloqueado por la propia UI.

Después de registrar ese resultado y antes de entrar en PUBLISHED_EDITOR se produjo la primera excepción, saneada como DOC128_READ_STOPPED sin HTTP/código/stack detallado. El guion hacía clic en Cerrar y esperaba la desaparición del diálogo, pero no resolvía confirmarCierre. El contrato vigente exige consentimiento cuando hay archivos seleccionados: «Salir de la revisión». La revisión de código demuestra la omisión; la prueba existente REV-UI04 pasó en Chromium local y confirma ese contrato. La evidencia original no conserva detalle suficiente para afirmar que esa omisión fue la causa exacta de la primera excepción. PUBLISHED-EDITOR y RESOURCE-DISCOVERY quedaron NO_EJECUTADO; no se reintentó ni se abrió otra sesión.

El finally sí inició SELECT postflight. Identificó103/104 por las raíces únicas y comprobó delta global de dos planes; preservó por comparación las preparaciones15/16/partes, referencias93/94/95/97 y documentos canónicos leídos, y preparaciones13/14/partes. Después falló en physical.unchanged con DOC114_PLAN_COUNT_CHANGED: la orquestación había pasado delta0 aunque se habían autorizado y creado dos planes. El helper comprueba primero ese delta, por lo que no llegó a comprobar allí lotes/expedientes/documentos ni a ejecutar el último protectedState de publicaciones/lotes/fechas/conteos. postflightVerified no existe: control final INCOMPLETO, sin afirmar conservación final integral. Es un defecto de la expectativa del ensayo; la creación de103/104 estaba dentro del alcance autorizado. No modificar el producto o borrar los planes para hacer coincidir el contador.

STOPPED_REVIEW_REQUIRED,62 SELECT/253 HTTP/3 ASMX/una sesión; las tres ASMX fueron AbrirImportacion y dos PrepararPlan. Únicos efectos de negocio solicitados: planes103/104 sin confirmar; cero llamadas de confirmación, recepción, creación documental, carga, modificación de permisos o publicación. Sin retry o violaciones del guard. Credenciales liberadas, navegador cerrado y consola26720 terminada naturalmente con exitCode2 a17:36:24.0264718Z. Manifiesto CONSUMED_STOPPED; estado original, manifiesto autorizado, huellas/resumen y resultado parcial conservados en .tmp/doc128-ui-final-window, excluidos de Git. firstFailure y failure final se mantienen distintos, sin sobrescribirlos o reclasificar la corrida.

<a id="ui-lectura-continuacion-preparada"></a>
### Continuación preparada: solo editor, búsqueda y control completo

6578cf4f9b821578b89b19e39762fb0d PREPARED_NOT_AUTHORIZED. Mismo IIS/cuenta141/empresa2/nivel7/gabinete10/publicación30/47 y MembershipUsers RA/DA SELECT. Una sesión/15 minutos, máximo80 SELECT (71 previstos),600 HTTP y48 ASMX. Cero altas o escrituras de negocio: no prepara revisiones ni planes, no crea perfiles/publicaciones/preparaciones/partes/lotes/expedientes/documentos y no ejecuta cargas, permisos, borrados o despliegues. Solo PUBLISHED-EDITOR y RESOURCE-DISCOVERY pendientes; el contexto nuevo no tiene una revisión local que deba cerrar. Operaciones API permitidas únicamente ListarPerfiles/ObtenerPerfil/ConsultarCatalogo.

El baseline de esta continuación ya incluye103/104. SELECT verifica IDs/raíces/fechasA/B, reconstruye documentos canónicos por el lector compartido y compara sus documentos/revisiones/huellas antes/después. Conserva también15/16 y recursos históricos. physical.unchanged debe exigir delta0 exclusivamente durante este recorrido sin escrituras; registra los cuatro conteos físicos antes/después, además del control final completo de publicaciones/lotes/fechas/conteos. No repite las dos preparaciones o el paso de salida fallido. Primer fallo inesperado detiene nuevos casos sin retry; SELECT final propuesto aun ante fallo.

Corrección de la verificación offline: el simulador previo sustituía snapshot/unchanged y por eso no detectó que el guion pasaba delta0 después de dos altas autorizadas. El protocolo nuevo usa unchanged del helper real: prueba que8→10 con delta0 arroja DOC114_PLAN_COUNT_CHANGED y con delta2 pasa; en la continuación ambos snapshots incluyen los planes existentes y su delta correcto es0. Tres recorridos completamente simulados PASS: éxito de dos casos, fallo editor y fallo búsqueda, con parada/postflight/liberación de secretos. Rechaza cualquier intento de ejecutar runUi o crear fixtures en esta continuación. Log .tmp/doc128-ui-read-continuation-offline.log; ninguna conexión real. REV-UI04 existente1/1 PASS en .tmp/doc128-close-contract-local.log. Sintaxis y --check sin conexión PASS; fuentes/HEAD/DLL fijados, autorización falsa y sin claim en .tmp/doc128-ui-read-continuation.

No hay código de producto, soporte compartido o DLL nuevos en esta revisión; solo documentación y orquestación excluida. Los ocho tests UI locales previos mantienen su procedencia; no se repiten ni sustituyen el resultado fallido real. Propuesta atómica nueve acreditados/seis pendientes y tasks.md sin cambios,35/36; la revisión del editor y búsqueda siguen pendientes hasta una ejecución nueva autorizada. No reclamar una prueba física de rango/herencia por la futura búsqueda ni aprobación humana por revisión automatizada.
