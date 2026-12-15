<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09 -->
# Context

- Ticket: DOC-134 — IMPORTAR-SELLOS-ACTUALIZA-ERRORRES
- Cambio: doc-134-importar-sellos-actualiza-errorres
- Tecnología: legacy-webforms-vb; ASP.NET WebForms, VB.NET/.NET Framework 4.6.1, ASMX, JavaScript y MySQL.
Base inspeccionada: 928e794c. El código actual falla antes del mapping semántico de 9999, pierde metadatos al construir Error en JS y conserva estado de otra tarea. La exploración visual demuestra mezcla de resultados, no una importación errónea ejecutada. Fuente completa de Jira preservada sin modificar.

## Goals / Non-Goals

Corregir clasificación, token, mensajes, contexto vigente y diagnóstico del listado; demostrar regresión, integración y aceptación. Se excluyen cambios de almacenamiento/reimportación, DDL/DML, activaciones por usuario, E2E real no autorizada y despliegue compartido sin alcance concreto. La continuación del usuario autoriza implementar localmente.

## PRECONDICIONES DE RUTAS

Las responsabilidades se resuelven en rutas exactas del repositorio. Inventario implementable:

| Ruta | Acción | Responsabilidad |
| --- | --- | --- |
| `Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiQueryResultClassifier.vb` | nuevo | Clasificación tipada, resultado y excepción de proveedor; sin I/O |
| `Services/Workflow/ImportarServicioWeb/ImportQueryPresentationCatalog.vb` | nuevo | Mensajes públicos controlados y retry policy de presentación |
| `Infrastructure/Workflow/ImportarServicioWeb/Http/ExternalServiceTelemetryFallback.vb` | nuevo | Puerto/sink alternativo seguro, eventos 9601 y Trace de último recurso |
| `tests/ImportarServicioWebQueryDiagnosticsBehaviorTests.cs` | nuevo | Harness compilado que ejecuta clases productivas con dependencias simuladas |
| `tests/importar-servicio-web-query-diagnostics.behavior.test.cjs` | nuevo | Compilación/ejecución del harness .NET sin SII real |
| `tests/importar-servicio-web-query-diagnostics-ui.test.cjs` | nuevo | Casos de estado/generación/error con módulos JS productivos |
| `tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/cases.json` | nuevo | Casos sintéticos de respuestas y resultados esperados |
| `tools/e2e/tests/doc134-sii-query-diagnostics.spec.cjs` | nuevo | Aceptación DOM/recorridos completos registrados en plataforma existente |
| `tools/e2e/scripts/support/doc134-sii-stub.cjs` | nuevo | Proveedor controlado aislado, secuencias/cancelación/contadores sin secretos |
| `tools/e2e/profiles/doc134-sii-query-diagnostics.profile.example.json` | nuevo | Perfil de ejemplo sin cuentas, recursos reales ni secretos |
| `Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiExternalImportProviderClient.vb` | modificar | Consumo del clasificador, retry exclusivo de listado y metadatos por intento |
| `Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiImportContractMapper.vb` | modificar | Mapping compatible y rechazo de contratos inválidos |
| `Infrastructure/Workflow/ImportarServicioWeb/Sii/SiiImportProvider.vb` | modificar | Propagación del resultado clasificado de listado |
| `Infrastructure/Workflow/ImportarServicioWeb/Http/ExternalServiceAttemptTelemetry.vb` | modificar | Separar código original, resultado funcional y código interno |
| `DTOs/Workflow/ImportarServicioWeb/ImportarServicioWebDtos.vb` | modificar | Añadir MensajeVisible a QueryItemsResponseDto; reutilizar Error existente |
| `webservice/WebServiceImportarServicioWebModern.asmx.vb` | modificar | Catálogo, referencia, contexto confiable y composición de fallback |
| `js/workflow/importar-servicio-web/sii/importar-servicio-web-sii-contract-mapper.js` | modificar | Conservar metadatos/errores estructurados |
| `js/workflow/importar-servicio-web/sii/importar-servicio-web-sii-adapter.js` | modificar | Conservar información del resultado y vaciar modelo invalidado |
| `js/workflow/importar-servicio-web/importar-servicio-web-core.js` | modificar | Snapshot inmutable de consulta y generación; ignorar callbacks antiguos |
| `js/workflow/importar-servicio-web/importar-servicio-web-ui.js` | modificar | Render informativo/error, limpieza y validación de handlers |
| `workflow/Webworkflow.aspx.vb` | modificar | Versionar scripts modificados |
| `GestionDocumental-Docuarchi.net.vbproj` | modificar | Incluir exactamente los tres .vb nuevos de producto; no publicar pruebas |
| `tools/e2e/scripts/adapters/importar-servicio-web-e2e-adapter.cjs` | modificar | Escenarios de lectura y aserciones DOC-134 sin activar ejecución |
| `tools/e2e/scripts/support/workflow-e2e-platform-registry.cjs` | modificar | Registrar capacidades de lectura/diagnóstico y controles SELECT |
| `tools/e2e/package.json` | modificar | Comando de aceptación dentro de plataforma/Playwright actuales |

Se extienden las suites existentes bajo tests/importar-servicio-web-*.test.cjs, en especial query, HTTP, telemetría, autorización, task-context-guard, multi-tab, preview, ENLASE, ejecución, idempotencia y reconciliación. El repositorio SQL de telemetría y el transporte HTTP se preservan salvo un ajuste estrictamente justificado por prueba; no se usa su modificación para suponer resuelta la tabla vacía. Las tres fuentes VB.NET nuevas se registran como Compile. Los scripts que ya existen mantienen Content; si se agrega un recurso de runtime, actualizar el inventario y el proyecto antes de implementarlo. Tests, perfiles privados y evidencia no se incluyen en la publicación.

## Inventario adicional confirmado al implementar

Se ajustan seis pruebas estáticas de contrato/huella bajo tests y dos de tools/e2e/tests: doc82-import-sii-enlase-ui.test.cjs sigue las versiones de assets nuevas; doc83-import-sii-enlase-manual-visual.test.cjs reconoce la condición de escáner DOC-89 ya integrada. La función publicErrorCode de UI estaba anidada por una llave incorrecta: se corrige su ámbito y Chromium acredita un preflight fallido sin crear/ejecutar intención. No se añade otra fuente de runtime, gate, transporte o persistencia.

## Decisions

### Extensión de validación controlada después del smoke real

El smoke real confirma las tareas220607/220610 y muestra que QueryItems requiere la selección legítima del servidor. Para las variantes9998/HTTP/contrato/recorder se añade un único punto protegido virtual ResolveQueryProvider en el ASMX, cuya implementación productiva delega al resolver existente después de autorizar y resolver referencias. No se añade un WebMethod, parámetro público, switch de configuración de producto, gate o vía de ejecución. Una subclase compilada exclusivamente para un host IIS aislado inyecta el cliente productivo hacia un stub loopback con credenciales sintéticas y recorder de pruebas; las comprobaciones de sesión y pertenencia son las productivas.

Inventario adicional de pruebas: tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/Doc134LabService.cs y tools/e2e/scripts/prepare-doc134-controlled-lab.cjs. La instalación temporal IIS usa configuración heredada del padre y un Web.config hijo sin secretos; no copia conexiones o credenciales. Archivo de escenario y observaciones quedan fuera del directorio web. El host controla solo QueryItems; la suite bloquea preview/preflight/creación/ejecución y verifica llamadas a SII simulado, errores visibles y controles SELECT. La instalación requiere alcance concreto y no modifica la publicación GestorIA ya comprobada.

Completan el inventario tools/e2e/scripts/manage-doc134-controlled-lab.ps1, run-doc134-controlled-lab.cjs, capture-doc134-query-controls.ps1, tools/e2e/tests/support/doc134-controlled-tests.cjs y tests/importar-servicio-web-query-stub.test.cjs. El verificador de contexto tests/importar-servicio-web-preview-mediation.test.cjs exige el resolver exacto de cada método y que la implementación protegida delegue al resolver original. Comando test:doc134:controlled en tools/e2e/package.json. Estado de autorización, operación, evidencia y límites en Doc/Tecnica/Opsxj/doc-134-importar-sellos-actualiza-errorres/07-SmokeRealYLaboratorio.md; preparación no equivale a ejecución.

La ejecución autorizada posterior consta en08-IntegracionIISAutorizada.md: lanzamiento --own-browser con ingreso manual privado; --enlase-only limita una repetición dirigida al rechazo10b. El test exige rechazo en ResolveCapabilities y cero QueryItems/proveedor, respetando el orden real de autorización. Se conserva el primer fallo y la repetición; no se modifica producto para satisfacer el arnés. El host y pool fueron retirados. El contexto ENLASE positivo permanece pendiente de recurso, separado del rechazo ya acreditado.

El usuario aportó220609/villavicencio; el positivo10a pasó en un laboratorio nuevo (09). El generador recibe --account/--enlase-task y liga cuenta/recursos al manifiesto de prueba; --enlase-positive exige ese recurso y selecciona solo10a. Se exporta el selector oficial existente selectWorkflowTask para reutilizarlo, sin cambiar su lógica. Los controles admiten únicamente IDs positivos/únicos presentes en el manifiesto; tests/importar-servicio-web-controlled-scope.test.cjs prueba cinco rechazos reales antes de ODBC. Son cambios de arnés; no se añade activación por cuenta al producto ni se publica esta infraestructura de prueba.

Inventario documental adicional por D-09: bajo Doc/Actualizacion/workflow/ImportarServicioWeb/DOC-72-nucleo-registro-adaptadores se sincronizan diagram-contract.json, Diagramas/02-AperturaConsulta.md,08-InventarioTecnico.md y04-Estados.md con la firma productiva open(providerId, request). La comprobación AST original se conserva estricta; el primer fallo remoto y su resolución están en09. No es otro cambio de producto.

### D-01 / RQ-01 — Clasificación estricta de respuestas de sellos

Nuevo SiiQueryResultClassifier.vb, con resultado tipado y excepción de proveedor tipada en el mismo archivo. El cliente y MapQuery usan la misma clasificación; no se cambia el JSON externo. Solo 9999 + mensaje exacto aprobado tras normalizar espacios/mayúsculas + inscripciones array vacío es ausencia comprobada. 0000 + mensaje vacío + array vacío también es vacío. Propiedad ausente, tipo incorrecto, código ausente, mensaje contradictorio o datos no vacíos junto al rechazo son contrato inválido. Sellos 505 ausentes o múltiples mantienen error; 518/519 no son sellos.

Verificación primaria: escenarios RQ-01 en spec.md; tareas con el mismo origen y matriz 06.

### D-02 / RQ-02 — Renovación de token exclusiva del listado y con límite

Extraer obtención de token y consulta individual de modo que QueryItemsAsync sea propietario del único reintento. El helper usado por preview/descarga no hereda la renovación ni interpreta vacío como éxito. Conservar timeout por llamada y fijar presupuesto total de listado a dos veces el timeout configurado, igual al máximo previo de token más consulta; cada llamada consume el remanente y el token de cancelación compartido. Obtener token inicial fallido no inicia recursión. Error distinto de 9998 o un resultado vacío no renueva. Una renovación fallida o segundo 9998 terminan. No reejecutar ExecuteImportIntent ni efectos de negocio.

Verificación primaria: escenarios RQ-02 en spec.md; tareas con el mismo origen y matriz 06.

### D-03 / RQ-03 — Contrato aditivo y mensajes públicos controlados

Nuevo ImportQueryPresentationCatalog.vb en Services para textos propios de consulta y retry flag. Reutilizar ProviderResultCode, Error.Codigo/MensajeVisible/ReferenciaTrazabilidad/EsReintentable y CorrelationId; añadir solo QueryItemsResponseDto.MensajeVisible. Empty no lleva Error. El recibo de éxito/error se adjunta solo si fue resuelto por el servidor para esa solicitud; si no, se representa como no disponible. El código de barras usado en el texto procede de TryResolveTrustedSiiReferences. Adaptadores conservan esta información mediante error estructurado, con fallback para servidores/clientes anteriores. Los códigos internos quedan en detalle de soporte, renderizado con textContent. Mensajes externos crudos no atraviesan esta frontera.

Verificación primaria: escenarios RQ-03 en spec.md; tareas con el mismo origen y matriz 06.

### D-04 / RQ-04 — Pertenencia de resultados a tarea y generación

Cada consulta captura TaskId, ProviderId, Capability y generationId inmutables, distintos incluso al reconsultar la misma tarea. El core invalida snapshot.data y el adaptador vacía su modelo; la UI limpia resultData, trustedRadicado, catálogo, selección, preparación, preview y contador al inicio, al cierre y al error/vacío. Una respuesta solo se acepta si coincide con el snapshot vigente y el modal sigue abierto. Cancelar es optimización; el chequeo de generación sigue siendo obligatorio. Las acciones de fila verifican generación y contexto antes de cualquier red. No se limpia ni modifica la lista de documentos almacenados fuera del modal. La etiqueta de recibo usa únicamente datos actuales comprobados o —.

Verificación primaria: escenarios RQ-04 en spec.md; tareas con el mismo origen y matriz 06.

### D-05 / RQ-05 — Telemetría semántica y fallback seguro

Nuevo ExternalServiceTelemetryFallback.vb con puerto inyectable y sink de eventos Application ID 9601, no utilizado en el inventario actual, y Trace como último recurso; no crear fuentes en ejecución. Resultado clasificado por llamada, sin estado global compartido. CodigoDependencia guarda 0000/9998/9999 según SII; CodigoError guarda causa interna cuando hay error. Consulta conocida sin resultados es Exitoso=True, CodigoError nulo y diagnóstico catalogado, por lo que no reduce disponibilidad. Cada intento 9998 es fallo retriable y queda diferenciado del resultado final recuperado bajo la misma correlación. No inventar EstadoHttp cuando no fue capturado. El fallo del recorder se reduce a categoría y número seguro de base de datos, sin ex.Message. Un fallo del sink no provoca recursión ni cambia el resultado. No se atribuye causa a la tabla vacía sin comprobación de esquema, conexión y permisos en ambiente autorizado.

Verificación primaria: escenarios RQ-05 en spec.md; tareas con el mismo origen y matriz 06.

### D-06 / RQ-06 — Compatibilidad, seguridad y fronteras de alcance

Cambian consulta y presentación modernas exclusivamente. No modificar ClassAlmacenamiento, endpoints legacy, firma/semántica de ExecuteImportIntent ni política de reimportación. Mantener ExternalKey opaco, radicado externo igual al código de barras y referencias del servidor. No introducir gates ni audiencias por usuario. No publicar mensajes externos, rutas, conexiones, credenciales, tokens, cookies o URLs firmadas. El enriquecimiento por estado/tipología no reconsulta SII por fila. ENLASE queda fuera de la clasificación semántica del mensaje de sellos y debe pasar regresión del modal compartido.

Verificación primaria: escenarios RQ-06 en spec.md; tareas con el mismo origen y matriz 06.

### D-07 / RQ-07 — Regresión y baseline sin falsos positivos

La baseline observada en 126 archivos tiene cuatro fallos de huella para ClassAlmacenamiento: esperado 78e9fcd8bdd2325043a5b024db7eef49277fb76f y actual c1cbbd757afc5a0d67cc22f24022aa4e13cf0510, igual al blob de origin/main. Registrar B-01 y buscar procedencia con git log/diff, incluyendo DOC-133 y cambios históricos; no inferir el origen. No cambiar la clase, omitir pruebas ni actualizar constantes para declarar éxito. Si una expectativa histórica es incorrecta, resolverla en corrección trazada y revisable con evidencia; mientras tanto el cierre sigue bloqueado. La regresión de salida exige cero fallos, cero omisiones y ningún fallo nuevo. Las nuevas pruebas ejecutan el clasificador y cliente VB.NET compilados y los módulos JS; las regex solo son auxiliares.

Verificación primaria: escenarios RQ-07 en spec.md; tareas con el mismo origen y matriz 06.

### D-08 / RQ-08 — Integración y aceptación E2E con pruebas observables

Reutilizar plataforma, autenticación y Playwright existentes. Nivel I integra ASMX productivo, DTO, transporte real hacia stub local y almacenamiento/recorder controlados; nivel B verifica DOM, clic normal y contexto; nivel E2E recorre WebForms/ASMX y cliente HTTP productivos hacia stub aislado; nivel real solo consulta referencias autorizadas con/sin sellos. page.route con ASMX simulado no acredita renovación de backend. Matriz 01..10 en documento 06 es obligatoria; capturas, contadores y eventos seguros por caso. Controles SELECT comparan tarea, documentos y auditoría antes/después; telemetría permitida es aparte. Sin autorización de ambiente/cuentas/recursos no se ejecutan E2E autenticadas y la aceptación no está completada. No reutilizar ventanas históricas.

Verificación primaria: escenarios RQ-08 en spec.md; tareas con el mismo origen y matriz 06.

### D-09 / RQ-09 — Publicación verificable, documentación y cierre

Inventario exacto en este diseño: nuevos .vb como Compile y recursos/tests de runtime que procedan con clasificación correcta; no publicar tests, secretos ni evidencias. Actualizar versión de los scripts modificados en bootstrap y comprobar el paquete aislado. Probar MSBuild .NET Framework4.6.1 y verificar contenido de publicación de assets. No desplegar en el ambiente compartido durante el refinamiento. Rollback consiste en restaurar binarios/assets de la versión anterior; no requiere cambios de datos ni volver a una experiencia legacy. Documentar que vuelve el defecto de mensajes/contexto al revertir. Evidence unit/e2e/build/documentation/manual_qa es obligatoria por manifiesto y asociada al SHA de entrega.

Verificación primaria: escenarios RQ-09 en spec.md; tareas con el mismo origen y matriz 06.

## Contrato de presentación y mensajes

QueryItems conserva Items, ProviderResultCode, Radicado, CorrelationId y contadores. Solo se añade MensajeVisible; Error permanece nulo para vacío válido. Errores reutilizan Codigo, MensajeVisible, ReferenciaTrazabilidad y EsReintentable. Catalogar códigos técnicos de rechazo, token, timeout, conexión, formato y contrato. Mostrar el código de barras únicamente si fue resuelto por el servidor. Respuestas antiguas sin MensajeVisible tienen fallback por código conocido, sin texto externo libre.

Mensaje vacío: «SII no encontró inscripciones disponibles para el código de barras 12345678». Renovación agotada: «No fue posible renovar el acceso a SII. Intente nuevamente; si persiste, comunique la referencia de seguimiento a soporte». Sellos faltantes/ambiguos y fallos HTTP tienen texto y acción específicos. Un error desconocido tiene explicación segura y referencia; no muestra solo SII_QUERY_PROVIDER_ERROR.

## Vocabulario estable de resultado y error

| Codigo | Estado visible | Error | Reintento manual |
| --- | --- | --- | --- |
| SII_ITEMS_READY | Listado disponible | nulo | Nueva consulta voluntaria |
| SII_INSCRIPTIONS_EMPTY | Aviso sin inscripciones | nulo | Nueva consulta voluntaria |
| SII_TOKEN_RENEWAL_FAILED | Acceso temporal no renovado | controlado | Si; nueva operacion, sin bucle |
| SII_TOKEN_INVALID_CREDENTIALS / SII_TOKEN_REJECTED | Acceso tecnico rechazado | controlado | No automatico; revision de configuracion |
| SII_QUERY_PROVIDER_ERROR / SII_QUERY_REJECTED | Rechazo de consulta SII | controlado | No automatico |
| SII_QUERY_INVALID_RESPONSE | Contrato externo invalido o contradictorio | controlado | No automatico |
| SII_INSCRIPTION_SEAL_MISSING / SII_INSCRIPTION_SEAL_AMBIGUOUS | Sello no disponible o ambiguo | controlado | Tras corregir/verificar origen |
| EXTERNAL_TIMEOUT / EXTERNAL_UNAVAILABLE | Tiempo agotado o conexion no disponible | controlado | Si |
| EXTERNAL_ACCESS_DENIED / EXTERNAL_INVALID_RESPONSE | Acceso rechazado o respuesta invalida | controlado | No automatico |

El catalogo y la whitelist ASMX deben reconocer exactamente los codigos nuevos; nunca habilitar mensajes arbitrarios por un prefijo SII_. Preservar codigos anteriores para causas que no cambian. El dato numerico original SII permanece en telemetria, separado del codigo interno. Una nueva operacion manual recibe su propia generacion y presupuesto, sin permitir un tercer intento dentro de la operacion original.

## Secuencia y concurrencia

1. Invalidar generación y acciones anteriores; capturar tarea/proveedor/capacidad nuevos.
2. Autorizar y resolver referencias en servidor; obtener token y consultar SII.
3. Clasificar; únicamente 9998 del listado admite una renovación y una segunda consulta dentro del deadline.
4. Registrar cada intento y resultado funcional sin payload sensible; fallback si falla recorder.
5. Devolver respuesta tipada y recibo vigente comprobado incluso en error cuando se obtuvo antes del fallo.
6. Aplicar la respuesta solo a generación/contexto vigentes; mostrar filas nuevas o limpiar y presentar aviso/error.

Los handlers verifican origen de la fila antes de red; abortar una petición no sustituye el control de generación. No se comparten tokens de retry o resultados entre solicitudes. El cierre invalida callbacks aunque una operación HTTP ya esté terminando.

## Risks / Trade-offs

- Un mensaje SII nuevo sigue siendo error hasta caracterizarlo: evita falsos vacíos a costa de requerir actualización explícita del clasificador.
- La renovación añade llamadas solo tras 9998; el deadline común limita la latencia total.
- El render compartido puede afectar ENLASE; se exige regresión específica sin extenderle semántica de sellos.
- La tabla de telemetría vacía puede tener causas de ambiente no verificadas. El fallback no demuestra que SQL funciona.
- B-01 impide cierre mientras la huella histórica no tenga resolución revisable. B-02 impide aceptación real sin autorización concreta.

## Migration Plan and Rollback

No hay migración de datos prevista. Validar metadatos de tablas únicamente con SELECT. Cualquier diferencia de esquema se documenta con la migración existente exacta y se separa de su ejecución. Build y paquete aislados; después, despliegue solo si está autorizado. Rollback por versión coherente de binarios/assets, sin activar legacy ni modificar datos. Registrar que revertir reintroduce los defectos de diagnóstico y contexto.

## Validation Strategy

Documento normativo: Doc/Tecnica/Opsxj/doc-134-importar-sellos-actualiza-errorres/06-MatrizValidacion.md. Las pruebas compiladas y E2E verifican comportamiento; contratos estáticos y 32 pruebas antiguas no reemplazan esa evidencia. Criterio de salida: cero fallos/omisiones de regresión tras resolver B-01, integración controlada, diez E2E completas, smoke real autorizado, paquete validado y documentación por SHA. No se marca una tarea de implementación o aceptación por haber redactado sus casos.
