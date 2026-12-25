# Mapa propuesto de tareas atómicas DOC-137

Este mapa se entrega para revisión antes de sustituir tasks.md e iniciar implementación. Todas las tareas están sin ejecutar; S/M representan complejidad relativa y no promesa temporal. Referencia: design.md, specs/fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/spec.md y refinement.md. No modificar tareas archivadas.

- [ ] 1.1 [S] Registrar política efectiva Session/Forms e inventario de hosts incorporados. Área/archivos: Web.config (lectura), Doc/Actualizacion/Sesion/Validacion/Fase01/. Origen: D-10, RQ-10. Verificación: Documento con valores/orígenes efectivos del entorno elegido, sin cambios de configuración ni secreto..

- [ ] 1.2 [S] Registrar hashes de superficies protegidas y dependencia actual de ventanas. Área/archivos: ClassAlmacenamiento.vb, Web.config, GabineteQueryRead.ashx.vb, scripts anfitriones. Origen: D-12, RQ-12. Verificación: Línea base identifica origen, iframe y ventana dependiente; no presume operaciones autónomas..

- [ ] 2.1 [M] Implementar la evaluación pura de sesión general por identidad de módulo. Área/archivos: Services/Seguridad/Sesion/SessionContinuityService.vb (nuevo), GestionDocumental-Docuarchi.net.vbproj. Origen: D-01, RQ-01. Verificación: Prueba compilada acepta IDs positivos de los cuatro módulos autenticados y rechaza anónimo, vacío y 2FA incompleto sin SQL..

- [ ] 2.2 [S] Conectar el handler existente a la regla común conservando su contrato. Área/archivos: workflow/refresh_session.ashx.vb. Origen: D-02, RQ-02. Verificación: Handler devuelve 200/active:true, 401/active:false o 503 según caso y sin redirección HTML..

- [ ] 2.3 [S] Corregir la salida por sesión no válida de Webworkflow sin emitir autenticación. Área/archivos: workflow/Webworkflow.aspx.vb: Page_Load. Origen: D-07, RQ-07. Verificación: La salida de caducidad no llama RedirectFromLoginPage y termina antes de inicialización/consultas posteriores..

- [ ] 3.1 [M] Consolidar programación y exclusión local de renovación en el cliente común. Área/archivos: js/workflow/session-workflow.js. Origen: D-03, RQ-03. Verificación: Con reloj controlado hay un timer y control en vuelo por contenedor, sin líder ni timers en iframes..

- [ ] 3.2 [M] Corregir recuperación de red y eventos de regreso sin falso logout. Área/archivos: js/workflow/session-workflow.js. Origen: D-04, RQ-04. Verificación: 0/503 seguido de active:true conserva documento; 403 no cierra; pageshow/foco/online no duplican solicitudes..

- [ ] 3.3 [S] Integrar el contenedor principal sin cancelar sesión al cambiar de opción. Área/archivos: Defaul/WebFormInicioDocuarchiGestion.aspx, js/inicio/WebFormInicioDocuarchiGestion.js. Origen: D-05, RQ-05. Verificación: Navegar entre menú y Workflow conserva un único ciclo; contadores y auditoría no se eliminan por confusión..

- [ ] 3.4 [S] Integrar el contenedor independiente y sustituir su sondeo de 6030 ms. Área/archivos: workflow/WebFormContenedorPageWF.aspx, js/workflow/WebFormContenedorPageWF.js. Origen: D-05, RQ-05. Verificación: Consulta independiente mantiene un ciclo nominal por minuto y sus iframes no renuevan..

- [ ] 3.5 [S] Conservar callbacks legacy y delegar avisos de páginas alojadas. Área/archivos: js/sesion/js_sesion_gestor.js, hosts autenticados definidos en design.md. Origen: D-03, RQ-03. Verificación: Llamadores migrados delegan sin timer adicional; consumidores no migrados conservan su contrato..

- [ ] 4.1 [M] Clasificar sesión general perdida antes de componer operaciones SII. Área/archivos: webservice/WebServiceImportarServicioWebModern.asmx.vb: TryBuildImportContext y ocho métodos. Origen: D-06, RQ-06. Verificación: Invocaciones compiladas sin sesión rechazan antes de provider/Compose con código conocido y referencias disponibles..

- [ ] 4.2 [S] Preservar errores de contexto/tarea y permisos sin tratarlos como logout. Área/archivos: webservice/WebServiceImportarServicioWebModern.asmx.vb, catálogos ImportQueryPresentationCatalog/ImportExecutionErrorCatalog. Origen: D-07, RQ-07. Verificación: Sesión general válida y contexto incompleto conserva diagnóstico específico y no se clasifica como sesión vencida..

- [ ] 4.3 [M] Conservar error de sesión en fetch y capacidades sin perder su significado. Área/archivos: js/workflow/importar-servicio-web/importar-servicio-web-api.js, sii/importar-servicio-web-sii-adapter.js. Origen: D-06, RQ-06. Verificación: 401 y error estructurado conocido notifican inmediatamente; 403/503/contexto no se convierten en logout ni error genérico..

- [ ] 4.4 [S] Presentar el aviso común y estado SII coherente en el importador. Área/archivos: js/workflow/importar-servicio-web/importar-servicio-web-ui.js, workflow/Webworkflow.aspx. Origen: D-06, RQ-06. Verificación: El rechazo entre sondeos muestra código/significado y referencia; etiqueta SII no afirma conexión sin evidencia..

- [ ] 4.5 [M] Conservar intención y recuperar resultado sin nueva ejecución. Área/archivos: js/workflow/importar-servicio-web/importar-servicio-web-intent-client.js, importar-servicio-web-ui.js. Origen: D-09, RQ-09. Verificación: Pérdida de respuesta/sesión seguida de retorno consulta intención existente y registra cero Execute automáticos..

- [ ] 5.1 [M] Completar invalidación en caminos de logout incorporados conservando auditoría. Área/archivos: Defaul/WebFormInicioDocuarchiGestion.aspx.vb, webservice/WebServiceInicioGestor.asmx.vb y llamadores inventariados. Origen: D-08, RQ-08. Verificación: Cierre explícito invalida ticket y Session aun con error de auditoría; cierre de pestaña no lo invoca..

- [ ] 5.2 [S] Propagar cierre explícito entre ventanas sin testigo ni identidad privada. Área/archivos: js/workflow/session-workflow.js, js/sesion/js_sesion_gestor.js. Origen: D-08, RQ-08. Verificación: Aviso aislado por aplicación detiene controles participantes; ningún mensaje otorga autenticación..

- [ ] 6.1 [M] Añadir regresión compilada de identidad y rechazo previo a composición. Área/archivos: tests/SessionContinuityBehaviorTests.cs (nuevo), fixture compilada SII existente. Origen: D-01, RQ-01. Verificación: Casos por módulo/2FA y ocho métodos sin sesión acreditan reglas sin conexiones reales..

- [ ] 6.2 [M] Añadir pruebas de contenedores, transporte y reanudación. Área/archivos: tests/session-continuity-client.test.cjs (nuevo), tests/session-continuity-hosts.test.cjs (nuevo). Origen: D-04, RQ-04. Verificación: Demuestran 401/403/503, una petición local en vuelo, delegación, cierre y bfcache con código real..

- [ ] 6.3 [S] Ampliar regresión del importador para error inmediato y resultado incierto. Área/archivos: tests/importar-servicio-web-*.test.cjs existentes. Origen: D-09, RQ-09. Verificación: Se conserva el diagnóstico y la intención, sin repetición al recuperar sesión o cerrar/reabrir modal..

- [ ] 6.4 [S] Compilar candidato en salida aislada y comprobar superficies protegidas. Área/archivos: GestionDocumental-Docuarchi.net.vbproj, herramientas MSBuild existentes. Origen: D-10, RQ-10. Verificación: Build registrado con hashes antes/después; DLL activa, writer y configuración permanecen intactos..

- [ ] 7.1 [S] Preparar E2E con infraestructura existente y autorización concreta. Área/archivos: tools/e2e/AGENT-RUNBOOK.md, arnés existente, Doc/Actualizacion/Sesion/Validacion/Fase01/. Origen: D-11, RQ-11. Verificación: Escenarios E01–E09 definen ambiente, cuentas, datos/efectos y límites; no usan ventanas consumidas o credenciales persistidas..

- [ ] 7.2 [M] Ejecutar lectura prolongada y regreso de SII en entorno autorizado. Área/archivos: Escenarios E01/E02, arnés tools/e2e existente. Origen: D-11, RQ-11. Verificación: Navegador conserva recurso y sesión con duración real registrada; lectura no escribe negocio..

- [ ] 7.3 [M] Ejecutar pérdida real de sesión, red y rechazo entre sondeos. Área/archivos: Escenarios E03/E04, contexto de prueba autorizado. Origen: D-06, RQ-06. Verificación: 401 provoca aviso inmediato antes de otro minuto; red/503 y 403 no causan logout falso..

- [ ] 7.4 [M] Ejecutar ciclo de ventanas y medir llamadas por contenedor. Área/archivos: Escenarios E05/E08/E09, arnés tools/e2e existente. Origen: D-05, RQ-05. Verificación: Padre cerrado destruye iframe; consulta conserva ciclo; respuesta mantiene dependencia; N responsables medidos sin renovaciones hijas..

- [ ] 7.5 [M] Ejecutar consulta de intención incierta sin duplicar y regresión de recorridos. Área/archivos: Escenarios E06/E07, fixtures descartables expresamente autorizadas. Origen: D-09, RQ-09. Verificación: Estado consultado antes de repetición, acceso PDF/TIF/consulta/login/público verificado y documentos únicos donde proceda..

- [ ] 8.1 [S] Documentar flujo real y cobertura final con resultados separados. Área/archivos: Doc/Tecnica/Opsxj/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/, Doc/Actualizacion/Sesion/Validacion/Fase01/. Origen: D-12, RQ-12. Verificación: Cajas/flechas identifican clases, métodos, HTTP, responsabilidades y cada escenario ejecutado o bloqueado sin inventar PASS..

- [ ] 8.2 [S] Preparar reversión por archivos y contrato de entrada de DOC-138. Área/archivos: Doc/Tecnica/Opsxj/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/, openspec/changes/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Origen: D-12, RQ-12. Verificación: Rollback conserva auditoría/documentos/intenciones; fase 2 recibe contratos y límites reales sin implementación automática..

## Cobertura

- D-01 / RQ-01: 2.1, 6.1.
- D-02 / RQ-02: 2.2.
- D-03 / RQ-03: 3.1, 3.5.
- D-04 / RQ-04: 3.2, 6.2.
- D-05 / RQ-05: 3.3, 3.4, 7.4.
- D-06 / RQ-06: 4.1, 4.3, 4.4, 7.3.
- D-07 / RQ-07: 2.3, 4.2.
- D-08 / RQ-08: 5.1, 5.2.
- D-09 / RQ-09: 4.5, 6.3, 7.5.
- D-10 / RQ-10: 1.1, 6.4.
- D-11 / RQ-11: 7.1, 7.2.
- D-12 / RQ-12: 1.2, 8.1, 8.2.

No se consideran PASS las pruebas por existir este mapa. E2E autenticada/despliegue requieren el alcance concreto aplicable; se prepara primero el escenario revisable y se conservan bloqueos reales.
