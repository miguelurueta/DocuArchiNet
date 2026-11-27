# DOC-128 — Implementación y verificación local, 2026-11-27

## Resultado

Implementación local en la carpeta principal, rama feature/DOC-128, sobre 2c0e5cf9. Fecha inicial civil elegida por importación, conservada en raíces/plan sin modificar configuración publicada o almacenamiento. Estado de tareas: 35/36; 7.7 aceptación autenticada permanece abierta. No se declara capacidad operativa de extremo a extremo ni archivo.

El [inventario único y tabla de 38 funciones](../Diseno/design.md#doc128-inventario) detalla responsabilidades, consumidores, rutas, líneas, parámetros y retornos. No hay archivos VB nuevos ni DDL. Se ampliaron los arneses de prueba existentes; no se creó otro runner, autenticación, configuración Playwright o .env.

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

## Cobertura FI y límites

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

## NO_EJECUTADO — autorización y publicación

No se ejecutaron login/autenticación, consultas MySQL reales, E2E real, carga de documentos, cambios de permisos, DDL o despliegue. AGENTS.md y tools/e2e/AGENT-RUNBOOK.md exigen autorización explícita del ambiente, cuentas, datos y efectos de DOC-128; las ventanas de otros tickets no se heredan. Por eso 7.7 permanece abierta.

Para preparar la ventana: concretar URL/runtime y backend compatible, cuentas y ámbitos autorizados, publicaciones/destinos descartables y efectos máximos; reutilizar los perfiles/runners/SELECT existentes. El perfil DOC111 acepta fechaInicialImportacion opcional solo como fecha civil exacta; el driver comprueba ValoresPlan, fecha física de los expedientes y replay. DOC114 conserva la propiedad en sus comparaciones del manifiesto. La suite FI-03 DOC110 requiere fixture explícito con IMPORTACION y ejemplo tipado; no añade ese escenario a fixtures históricos.

Publicar backend y los seis recursos versionados conjuntamente según el proceso existente. No habilitar perfiles IMPORTACION antes de esa compatibilidad. Mientras existan preparaciones/lotes del nuevo modo abiertos, conservar lector compatible; no volver a código que rechaza el JSON, ni convertir fechas/reglas silenciosamente. No se autoriza esa publicación por tener un build local.

Evidencia saneada en esta carpeta; logs, salidas y datos de ejecución en .tmp excluido. Ningún secreto o dato operativo se incorpora a Git.
