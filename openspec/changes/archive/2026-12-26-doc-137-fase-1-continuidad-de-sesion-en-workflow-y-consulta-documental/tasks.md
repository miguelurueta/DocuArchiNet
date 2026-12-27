<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Plan de tareas atómicas — DOC-137

Plan documental aplicado el 2026-12-24, tras la instrucción de continuar con el refinamiento. El usuario autorizó posteriormente implementar DOC-137; se conserva el alcance separado de E2E autenticada y despliegue. Las ocho tareas genéricas iniciales no estaban completadas y se sustituyen por estas 34 tareas verificables; las responsabilidades compuestas se separan manteniendo D/RQ y alcance. S/M son complejidad relativa, no duración prometida.

## 1. Línea base y cobertura

- [x] 1.1 [S] Registrar la política efectiva Session/Forms del entorno de prueba. Área/archivos: `Web.config y configuración heredada efectiva (sólo lectura)`. Origen: D-10, RQ-10. Verificación: Documento identifica valores y procedencia de la política sin modificar configuración ni divulgar secretos.

- [x] 1.2 [S] Documentar cobertura y dependencias de contenedores, iframes y ventanas. Área/archivos: `Doc/Actualizacion/Sesion/Validacion/Fase01/; hosts y scripts existentes`. Origen: D-05, RQ-05. Verificación: Matriz identifica cada responsable, página delegada, modalidad directa y dependencia del origen, con evidencia y exclusiones.

- [x] 1.3 [S] Registrar hashes de las superficies protegidas. Área/archivos: `workflow/ClassAlmacenamiento.vb, Web.config, webservice/GabineteQueryRead.ashx.vb y DLL activa`. Origen: D-12, RQ-12. Verificación: La línea base permite comprobar que writer, configuración, ReadOnly y ensamblado activo no cambian por esta planificación.

## 2. Servidor y contratos

- [x] 2.1 [M] Implementar la evaluación pura de sesión general por identidad de módulo. Área/archivos: `Services/Seguridad/Sesion/SessionContinuityService.vb (nuevo), GestionDocumental-Docuarchi.net.vbproj`. Origen: D-01, RQ-01. Verificación: Prueba compilada acepta IDs positivos de los cuatro módulos autenticados y rechaza anónimo, vacío y 2FA incompleto sin SQL..

- [x] 2.2 [S] Conectar el handler existente a la regla común conservando su contrato. Área/archivos: `workflow/refresh_session.ashx.vb`. Origen: D-02, RQ-02. Verificación: Handler devuelve 200/active:true, 401/active:false o 503 según caso y sin redirección HTML..

- [x] 2.3 [S] Corregir la salida por sesión no válida de Webworkflow sin emitir autenticación. Área/archivos: `workflow/Webworkflow.aspx.vb: Page_Load`. Origen: D-07, RQ-07. Verificación: La salida de caducidad no llama RedirectFromLoginPage y termina antes de inicialización/consultas posteriores..

## 3. Contenedores y componente cliente

- [x] 3.1 [M] Consolidar programación y exclusión local de renovación en el cliente común. Área/archivos: `js/workflow/session-workflow.js`. Origen: D-03, RQ-03. Verificación: Con reloj controlado hay un timer y control en vuelo por contenedor, sin líder ni timers en iframes..

- [x] 3.2 [M] Corregir recuperación de red y eventos de regreso sin falso logout. Área/archivos: `js/workflow/session-workflow.js`. Origen: D-04, RQ-04. Verificación: 0/503 seguido de active:true conserva documento; 403 no cierra; pageshow/foco/online no duplican solicitudes..

- [x] 3.3 [S] Integrar el contenedor principal sin cancelar sesión al cambiar de opción. Área/archivos: `Defaul/WebFormInicioDocuarchiGestion.aspx, js/inicio/WebFormInicioDocuarchiGestion.js`. Origen: D-05, RQ-05. Verificación: Navegar entre menú y Workflow conserva un único ciclo; contadores y auditoría no se eliminan por confusión..

- [x] 3.4 [S] Integrar el contenedor independiente y sustituir su sondeo de 6030 ms. Área/archivos: `workflow/WebFormContenedorPageWF.aspx, js/workflow/WebFormContenedorPageWF.js`. Origen: D-05, RQ-05. Verificación: Consulta independiente mantiene un ciclo nominal por minuto y sus iframes no renuevan..

- [x] 3.5 [S] Conservar callbacks legacy y delegar avisos de páginas alojadas. Área/archivos: `js/sesion/js_sesion_gestor.js, hosts autenticados definidos en design.md`. Origen: D-03, RQ-03. Verificación: Llamadores migrados delegan sin timer adicional; consumidores no migrados conservan su contrato..

## 4. Rechazo inmediato y resultado SII

- [x] 4.1 [M] Clasificar sesión general perdida antes de componer operaciones SII. Área/archivos: `webservice/WebServiceImportarServicioWebModern.asmx.vb: TryBuildImportContext y ocho métodos`. Origen: D-06, RQ-06. Verificación: Invocaciones compiladas sin sesión rechazan antes de provider/Compose con código conocido y referencias disponibles..

- [x] 4.2 [S] Preservar errores de contexto/tarea y permisos sin tratarlos como logout. Área/archivos: `webservice/WebServiceImportarServicioWebModern.asmx.vb, catálogos ImportQueryPresentationCatalog/ImportExecutionErrorCatalog`. Origen: D-07, RQ-07. Verificación: Sesión general válida y contexto incompleto conserva diagnóstico específico y no se clasifica como sesión vencida..

- [x] 4.3 [M] Preservar errores de sesión y transporte en la API fetch del importador. Área/archivos: `js/workflow/importar-servicio-web/importar-servicio-web-api.js`. Origen: D-06, RQ-06. Verificación: 401 preserva el error estructurado y referencias; 403 y 503 conservan su significado sin logout genérico.

- [x] 4.4 [S] Propagar el rechazo conocido de capacidades sin reemplazar su diagnóstico. Área/archivos: `js/workflow/importar-servicio-web/sii/importar-servicio-web-sii-adapter.js`. Origen: D-06, RQ-06. Verificación: Un error conocido de capacidades conserva código, mensaje y referencia en vez de SII_CONTEXT_NOT_ALLOWED genérico.

- [x] 4.5 [S] Presentar el aviso común y estado SII coherente en el importador. Área/archivos: `js/workflow/importar-servicio-web/importar-servicio-web-ui.js, workflow/Webworkflow.aspx`. Origen: D-06, RQ-06. Verificación: El rechazo entre sondeos muestra código/significado y referencia; etiqueta SII no afirma conexión sin evidencia..

- [x] 4.6 [M] Conservar intención y recuperar resultado sin nueva ejecución. Área/archivos: `js/workflow/importar-servicio-web/importar-servicio-web-intent-client.js, importar-servicio-web-ui.js`. Origen: D-09, RQ-09. Verificación: Pérdida de respuesta/sesión seguida de retorno consulta intención existente y registra cero Execute automáticos..

## 5. Cierre explícito

- [x] 5.1 [M] Completar invalidación en caminos de logout incorporados conservando auditoría. Área/archivos: `Defaul/WebFormInicioDocuarchiGestion.aspx.vb, webservice/WebServiceInicioGestor.asmx.vb y llamadores inventariados`. Origen: D-08, RQ-08. Verificación: Cierre explícito invalida ticket y Session aun con error de auditoría; cierre de pestaña no lo invoca..

- [x] 5.2 [S] Propagar cierre explícito entre ventanas sin testigo ni identidad privada. Área/archivos: `js/workflow/session-workflow.js, js/sesion/js_sesion_gestor.js`. Origen: D-08, RQ-08. Verificación: Aviso aislado por aplicación detiene controles participantes; ningún mensaje otorga autenticación..

## 6. Regresión automatizada y compilación

- [x] 6.1 [M] Añadir pruebas compiladas de la evaluación de identidad por módulo. Área/archivos: `tests/SessionContinuityBehaviorTests.cs (nuevo)`. Origen: D-01, RQ-01. Verificación: Casos autenticados de los cuatro módulos, anonimato, identidad inválida y 2FA incompleto prueban la regla sin SQL real.

- [x] 6.2 [M] Añadir regresión compilada del rechazo de los ocho métodos SII. Área/archivos: `Fixture compilada SII existente y tests de autorización correspondientes`. Origen: D-06, RQ-06. Verificación: Cada método con sesión perdida rechaza antes de provider/Compose y conserva referencias disponibles.

- [x] 6.3 [M] Añadir pruebas del coordinador ante transporte y reanudación. Área/archivos: `tests/session-continuity-client.test.cjs (nuevo)`. Origen: D-04, RQ-04. Verificación: Demuestra 401/403/503, una petición local en curso, agrupación de regreso y reanudación desde bfcache.

- [x] 6.4 [M] Añadir pruebas de integración de los hosts y sus páginas delegadas. Área/archivos: `tests/session-continuity-hosts.test.cjs (nuevo)`. Origen: D-05, RQ-05. Verificación: Cambiar menú/UpdatePanel no duplica ni elimina el ciclo del host y las páginas alojadas no crean otro.

- [x] 6.5 [S] Ampliar regresión del importador para error inmediato y resultado incierto. Área/archivos: `tests/importar-servicio-web-*.test.cjs existentes`. Origen: D-09, RQ-09. Verificación: Se conserva el diagnóstico y la intención, sin repetición al recuperar sesión o cerrar/reabrir modal..

- [x] 6.6 [S] Compilar candidato en salida aislada y comprobar superficies protegidas. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj, herramientas MSBuild existentes`. Origen: D-10, RQ-10. Verificación: Build registrado con hashes antes/después; DLL activa, writer y configuración permanecen intactos..

## 7. E2E autorizada y medición

- [x] 7.1 [S] Preparar E2E con infraestructura existente y autorización concreta. Área/archivos: `tools/e2e/AGENT-RUNBOOK.md, arnés existente, Doc/Actualizacion/Sesion/Validacion/Fase01/`. Origen: D-11, RQ-11. Verificación: Escenarios E01–E09 definen ambiente, cuentas, datos/efectos y límites; no usan ventanas consumidas o credenciales persistidas..

- [x] 7.2 [M] Ejecutar lectura prolongada y regreso de SII en entorno autorizado. Área/archivos: `Escenarios E01/E02, arnés tools/e2e existente`. Origen: D-11, RQ-11. Verificación: Navegador conserva recurso y sesión con duración real registrada; lectura no escribe negocio..

- [x] 7.3 [M] Ejecutar pérdida real de sesión, red y rechazo entre sondeos. Área/archivos: `Escenarios E03/E04, contexto de prueba autorizado`. Origen: D-06, RQ-06. Verificación: 401 provoca aviso inmediato antes de otro minuto; red/503 y 403 no causan logout falso..

- [x] 7.4 [M] Ejecutar el ciclo real de cierre de contenedores y respuesta dependiente. Área/archivos: `Escenarios E05/E08, arnés tools/e2e existente`. Origen: D-05, RQ-05. Verificación: Cerrar padre destruye iframe; consulta independiente conserva su ciclo y respuesta mantiene su guarda/cierre, sin afirmar autonomía no probada.

- [x] 7.5 [M] Medir solicitudes y esperas por cada contenedor incorporado. Área/archivos: `Escenario E09, arnés tools/e2e existente`. Origen: D-10, RQ-10. Verificación: Conteos separan renovaciones nominales, regreso y negocio; N responsables generan ciclos propios sin heartbeat de iframes ni solapamiento local.

- [x] 7.6 [M] Ejecutar recuperación de referencia incierta por consulta autoritativa. Área/archivos: `Escenario E06, fixture descartable autorizada`. Origen: D-09, RQ-09. Verificación: Tras pérdida de sesión/respuesta se consulta la intención existente antes de ofrecer repetición; cero Execute automáticos y documentos únicos.

- [x] 7.7 [M] Ejecutar regresión de consulta, PDF/TIF y accesos públicos aplicables. Área/archivos: `Escenario E07, arnés tools/e2e existente`. Origen: D-11, RQ-11. Verificación: Consulta exacta/avanzada, selección, visores y descarga/exportación conservan contratos y permisos en los recorridos autorizados.

## 8. Documentación y reversión

- [x] 8.1 [S] Documentar flujo real y cobertura final con resultados separados. Área/archivos: `Doc/Tecnica/Opsxj/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/, Doc/Actualizacion/Sesion/Validacion/Fase01/`. Origen: D-12, RQ-12. Verificación: Cajas/flechas identifican clases, métodos, HTTP, responsabilidades y cada escenario ejecutado o bloqueado sin inventar PASS..

- [x] 8.2 [S] Preparar reversión por archivos y contrato de entrada de DOC-138. Área/archivos: `Doc/Tecnica/Opsxj/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/, openspec/changes/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental`. Origen: D-12, RQ-12. Verificación: Rollback conserva auditoría/documentos/intenciones; fase 2 recibe contratos y límites reales sin implementación automática..

## Cobertura D/RQ

- D-01 / RQ-01: 2.1, 6.1.
- D-02 / RQ-02: 2.2.
- D-03 / RQ-03: 3.1, 3.5.
- D-04 / RQ-04: 3.2, 6.3.
- D-05 / RQ-05: 1.2, 3.3, 3.4, 6.4, 7.4.
- D-06 / RQ-06: 4.1, 4.3, 4.4, 4.5, 6.2, 7.3.
- D-07 / RQ-07: 2.3, 4.2.
- D-08 / RQ-08: 5.1, 5.2.
- D-09 / RQ-09: 4.6, 6.5, 7.6.
- D-10 / RQ-10: 1.1, 6.6, 7.5.
- D-11 / RQ-11: 7.1, 7.2, 7.7.
- D-12 / RQ-12: 1.3, 8.1, 8.2.

## Estado y condiciones

El usuario autorizó explícitamente implementar sólo DOC-137. Las casillas se completan con evidencia real, sin declarar aceptación manual, instalación o E2E autenticada no autorizada. El refinamiento del alcance está revisado; DOC-138 permanece separado.

## Evidencia de avance (2026-12-25)

28/34 tareas verificadas. Evidencia actual: Doc/Actualizacion/Sesion/Validacion/Fase01/06-E2EIISLocal.md y 07-E2EResumen.json. 659 pruebas locales PASS; 100 aserciones de sesión y 177 de criterios/diagnóstico SII PASS; OpenSpec y build aislado válidos. 7.5 acredita medición real por contenedor: 23 renovaciones, promedio HTTP 13,74 ms, p95 6 ms; no mide espera SQL aislada o importación concurrente.

5.1 conserva pendiente el fallo de auditoría: logout normal/ticket real ya acreditados. 7.2 conserva pendiente lectura visual prolongada completa/varias horas SII; 7.3 la perturbación hospedada de red/403/503; 7.4 la respuesta dependiente con tarea; 7.6 una fixture de intención incierta mutable fuera de alcance; 7.7 la aceptación completa de avanzada/PDF/TIF/exportación. No archivar ni cerrar el DOC por este corte; manual_qa permanece pendiente.

## Evidencia adicional visible (2026-12-26)

11/12 criterios distintos aprobados entre dos corridas de Chromium visible: avanzada por igualdad/rango, cancelación de criterios, selección, detalle, TIF 9790 con navegación, Excel de página y filtrado, móvil y sesión. Los fallos iniciales del arnés se conservan separados de la repetición. PDF 9772 sigue sin renderización acreditada: HTTP 200/application/pdf con 536 bytes que no comienzan por %PDF-. 7.7 permanece pendiente; no se atribuye la causa a sesión ni se modifica el visor para aprobar el ensayo. Informe: Doc/Actualizacion/Sesion/Validacion/Fase01/09-E2EVisual-20261226.md; resumen: 10-E2EVisualResumen.json. Ambas corridas terminaron con logout y heartbeat HTTP 401. Continúan 28/34 tareas verificadas y manual_qa pendiente.

## Confirmación posterior PDF/transporte (2026-12-26)

La evidencia 11-PDFYTransporte-20261226.md / 12-PDFYTransporteResumen.json completa 7.3: 403/503 controlados en Chromium, offline del navegador y recuperación sin falso cierre; 401 real por cliente de producto con aviso en 22 ms, antes de otro heartbeat. Se resolvió el falso diagnóstico PDF: descarga directa 50781 bytes con SHA256 del archivo y visor nativo success/1 página dentro de Docuarchi. No cambió la aplicación. 12/12 criterios autenticados de consulta/visores y 4/4 de transporte aprobados. 7.7 conserva únicamente la comprobación del acceso público aplicable, pendiente de confirmación del usuario. Continúan 29/34 tareas verificadas y manual_qa pendiente. Los cortes y errores del arnés previos se conservan como históricos.

## Logout ante auditoría inválida y respuesta (2026-12-26)

5.1 completada: fixture IIS anónima desechable invoca el método compilado real del contenedor ante un ID de auditoría no convertible, antes de entrar en el método SQL. Confirma Clear, Abandon, eliminación de cookie, marcador ausente e identidad cero en la petición siguiente; ASMX YES y heartbeat 401. Se complementa con los cierres autenticados ya acreditados. Endpoint temporal eliminado/404. 18 regresiones dirigidas PASS, cuatro guardas de respuesta controladas PASS y fixture IIS explícita PASS; los intentos fallidos del arnés se conservan. 7.4 sigue pendiente de tarea real: otra selección no nula conserva el iframe en el código legacy; no se inventa recarga ni autonomía. Evidencia: 13-LogoutAuditoriaYRespuesta-20261226.md / 14-LogoutAuditoriaYRespuestaResumen.json. 30/34 verificadas; pendientes 7.2, 7.4, 7.6, 7.7 y manual_qa.

## Corrección del alcance de 7.4 solicitada por el usuario (2026-12-26)

La condición de abrir una respuesta de radicación con una tarea real fue añadida incorrectamente por el agente al preparar la E2E. Se retira esa ampliación y su solicitud de autorización sobre ra_respuesta_radicado. No se ejecutaron cambios de ese flujo. 7.4 conserva su objetivo original de ciclo de ventanas/guardas del recorrido Workflow, consulta y SII; no requiere probar negocio de respuesta de radicación. Las guardas controladas siguen siendo sólo compatibilidad. La tarea permanece pendiente sin dar por ejecutada una nueva E2E. El avance continúa 30/34; producto y datos sin cambios.

## Ciclo real de ventanas confirmado (2026-12-26)

7.4 completada en el alcance corregido: principal con iframe y consulta independiente reales en IIS/Chromium; cierre del principal conserva consulta/PDF y una renovación posterior; cerrar la consulta vuelve inaccesibles sus contextos hijos; 65 segundos sin renovaciones con todas las ventanas cerradas. El control explícito confirma sesión activa hasta logout, que después retorna 401. No se abrió ningún formulario de negocio de respuesta ni se seleccionó una tarea. Primer intento PARTIAL por una aserción incorrecta de Playwright; repetición 6/6 PASS. Evidencia: 16-CicloVentanasIIS-20261226.md / 17-CicloVentanasIISResumen.json. 31/34 tareas verificadas; quedan 7.2, 7.6 y 7.7, más manual_qa.

## Sesión prolongada confirmada (2026-12-26)

7.2 parcialmente verificada (E01 y retorno local; falta abrir consulta SII de E02): 2100009 ms reales, consulta y PDF conservados, retorno HTTP 200/active:true y PDF nativo una página/success. Otra pestaña simula actividad externa, sin llamadas al proveedor SII ni importaciones; no se afirma una sesión real de varias horas en ese portal. 73 renovaciones capturadas, 2 eventos de emisión del cookie Forms sin almacenar valores; logout y 401 final. Evidencia: 18-SesionProlongada35m-20261226.md / 19-SesionProlongada35mResumen.json. Avance 31/34; pendientes 7.2 (parte E02), 7.6, 7.7 y manual_qa.

## Retorno a consulta SII (2026-12-26)

PASS de E02. 7.2 completada con E01 (35 minutos) y E02 (corrida separada de 65000 ms). Modal productivo sobre tarea 220615 recuperada, ResolveCapabilities/QueryItems reales sin Error, logout y HTTP 401. Primera detención por referencia histórica 220612 conservada; ninguna asignación, selección nueva, preparación o importación. Evidencia: 20-RetornoConsultaSII-20261226.md / 21-RetornoConsultaSIIResumen.json. Avance 32/34; aceptación manual pendiente.

## Referencia local existente para 7.6 (2026-12-26)

Dos SELECT autenticados localizaron 0ccd1de9de964ad3a0d1f06fd86f8db8 para tarea 220615: intención/ítem Completada, documento 5250 y cuatro efectos Confirmado. El iframe restauró selección 0; no se forzó contexto, asignación ni reejecución. Cero Get/Create/Execute. Lector temporal retirado y logout confirmado. 7.6 sigue pendiente de contexto operable y recorrido real del modal; no se confunde este diagnóstico con E2E. Evidencia: 22-LocalizacionIntencion220615-20261226.md / 23-LocalizacionIntencion220615Resumen.json. Avance 32/34; 7.7 y manual_qa también pendientes.

## E2E autónoma de recuperación ejecutada (2026-12-26)

7.6 continúa pendiente. Login y preparación normal de la tarea propia 220615 automáticos; referencia mínima controlada de la intención real 0ccd1de9de964ad3a0d1f06fd86f8db8, primera respuesta Get perdida y segunda consulta real. Cero Create/Execute. 18 comprobaciones aprobadas, una fallida: backend devolvió Recuperable / DOCUMENT_PHYSICAL_RESOURCE_MISSING y ocultó DocumentId, por lo que no pasó la expectativa de documento disponible 5250. Captura revela undefined en presentación de recuperación. Antes de repetir: verificar evidencia SQL del gabinete, ajustar contrato reconciliation.adapt/progressView sin alterar almacenamiento y cubrir estados recuperables y confirmados. No interpretar el código como prueba de un archivo de disco ausente. Evidencia: 24-E2EAutonomaRecuperacion220615-20261226.md / 25-E2EAutonomaRecuperacionResumen.json. No PASS ni cierre; 32/34, 7.7 y manual_qa pendientes.

## Sello eliminado confirmado por el usuario

El usuario confirmó la eliminación del sello 5250. DOCUMENT_PHYSICAL_RESOURCE_MISSING es coherente con ese dato de prueba; no se atribuye a una regresión de almacenamiento. El STOPPED original permanece como fallo de la expectativa de documento disponible sobre un sello eliminado. Sigue pendiente corregir undefined en el contrato de presentación y verificar el recorrido con datos adecuados, sin restaurar/reimportar automáticamente. 7.6 permanece abierta; 32/34.

## Corrección de presentación antes de repetir con 5251

El usuario incorporó el documento 5251 como sello de la tarea 220615. Para 7.6 se concreta la corrección ya registrada: entregar la respuesta GetImportIntent al adaptador de progreso existente (visibleState, summary e isTotalSuccess), representar Recuperable sin undefined y comprobar DOM real en estados confirmado/recurso eliminado. No se modifica reconciliación SQL ni almacenamiento. La E2E buscará la intención que realmente referencia 5251; no se asume que 0ccd/5250 haya sido reparada. 7.6 sigue pendiente hasta resultado real.

La primera consulta positiva de 5251 devolvió Status=Completado. La regresión de DOM confirmó que sólo se limpiaba la referencia con Completada. Se concreta para 7.6 admitir ambas respuestas terminales autoritativas, manteniendo referencias Recuperable/inciertas y sin Execute. El primer arnés también encontró ejecución cacheada del lector temporal tras borrar su archivo; se añade un guard de existencia física al lector desechable, sin relajar el HTTP 404 exigido ni cambiar producto.

## Recuperación de 5251 aprobada (2026-12-26 local)

7.6 completada: 26/26 comprobaciones IIS/Chromium. Intención 183748373e4349fab65b6a377da49e66, documento 5251 Disponible; primera respuesta Get perdida, segunda lectura real, referencia confirmada retirada, snapshots sin cambios, cero Create/Execute, lector retirado/404 y logout/401. Referencia inicial controlada; no se ejecutó otra importación ni se simuló pérdida de su Execute. Corregidos contrato progressAdapter/progressView y alias terminal Completado/Completada; 26 regresiones dirigidas aprobadas, tres casos de DOM. Corrida anterior STOPPED preservada. Evidencia: 26-Recuperacion5251Verificada-20261226.md / 27-Recuperacion5251Resumen.json. Avance 33/34; queda 7.7 (acceso público aplicable) y manual_qa.

## Límite público de 7.7 revisado

Auditoría estática: 17 archivos públicos/globales sin cambios desde antes de DOC-137; sin registro del nuevo propietario de renovación en entradas/dependencias directas revisadas. Tres scripts js/Publico ya ausentes antes del cambio. Esto no acredita una apertura anónima funcional ni permite asumir No aplica. Queda confirmar uso en esta entrega o disponer de URL local pública configurada/documento de prueba. No se modifica ni se provisiona el módulo público. Evidencia: 28-LimiteConsultaPublica-20261226.md / 29-LimiteConsultaPublicaResumen.json. 7.7 y manual_qa pendientes; 33/34.

## Prueba manual aportada por el usuario (2026-12-26)

Revisada la grabación de 97,067 segundos: preparación SII sobre tarea 220615, PDF de constancia, consulta Mercantil por igualdad y PDF 9062/9063 visibles. El cierre inmediato del modal está contemplado en el camino de éxito/proyección del código; el video no permite confirmar el DTO ni un nuevo ID persistido. Sin aviso de sesión en las muestras revisadas. Evidencia manual parcial, sin declarar caducidad/recuperación ni aprobación global. Ver 30-AceptacionManualVideo-20261226.md / 31-AceptacionManualVideoResumen.json. Continúan 33/34, acceso público aplicable en 7.7 y manual_qa global pendientes. Sin cambios de producto o datos.

## Aceptación manual confirmada por el usuario

El usuario respondió «todos fueron correctos» a la solicitud de aprobación de Workflow, importación SII y consulta documental. Se registra manual_qa PASS sobre los recorridos probados, con la grabación y las E2E previas como evidencia. No se repiten pruebas ni se modifica producto. Ver 30-AceptacionManualVideo-20261226.md / 31-AceptacionManualVideoResumen.json. Continúan 33/34: 7.7 conserva pendiente únicamente confirmar aplicabilidad/probar acceso público; esa confirmación no se infiere de la aprobación general. No se cierra ni archiva Jira.

## Corte final de alcance y aceptación

El usuario confirmó «todos fueron correctos» para los recorridos manuales y después precisó «no aplica por ahora consulta publica». Se registra acceso público NO APLICA únicamente para esta entrega, sin declarar una E2E pública ejecutada ni retirar ese módulo del producto. 7.7 completada con la regresión autenticada 12/12 ya acreditada y la exclusión explícita del recorrido público. **34/34 tareas completas; manual_qa aprobado.** Sin nuevas pruebas, cambios de aplicación, SQL, instalación o despliegue. Jira no se cierra ni se archiva automáticamente. Ver 32-CierreValidacionAlcance.md.
