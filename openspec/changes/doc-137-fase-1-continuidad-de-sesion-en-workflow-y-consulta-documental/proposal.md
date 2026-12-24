## Why

Fase 1: continuidad de sesión en Workflow y consulta documental. Ver detalle funcional completo del ticket en la seccion Jira Details.

## What Changes

- Se genera automaticamente una propuesta OpenSpec basada en el issue DOC-137.
- Se formaliza una propuesta OpenSpec inicial derivada del ticket Jira.
- Se captura el resumen y la descripcion del ticket como punto de partida para refinement posterior.
- Se deja lista una base coherente para continuar con design, specs y tasks.

## Jira Details

> Implementación pendiente. Primera fase: continuidad de sesión en Workflow, consulta documental y sellos SII. El contenido siguiente es el prompt completo acordado; su publicación no inicia código, despliegues ni pruebas autenticadas.
> Diseño: renovación nominal cada 60 segundos por contenedor superior incorporado, iframes/modales delegados, sin testigo ni elección de líder entre pestañas; rechazo de sesión al operar con aviso inmediato y sin repetición automática de importaciones.
> Origen: Doc/Actualizacion/Sesion/Prompt/Fase01-Workflow-Consulta/02-PromptImplementacion.md. Commit documental: 905c84998561be2b13e021b09fb5eafeb4174f3e. SHA-256 de texto UTF-8 normalizado a LF: a88fffe27f833c665bc478705c81dd7e67423a107a4c30c0ccf45f7c316f464b. Se adjuntan el prompt y el diagnóstico.
> # Prompt 1 — Continuidad de sesión en Workflow y consulta documental
> 
> Diseño actualizado el 2026-12-24: renovación por contenedor, sin testigo ni elección de líder entre pestañas en esta fase.
> 
> ## ROL ESPERADO
> 
> Actúa como arquitecto y desarrollador senior de ASP.NET Web Forms, VB.NET, .NET Framework 4.6.1, System.Web, Forms Authentication, ASMX/ASHX, Microsoft ASP.NET AJAX y JavaScript legacy. Implementa una corrección acotada, comprensible y verificable con la infraestructura del repositorio.
> 
> ## OBJETIVO
> 
> Permitir lectura prolongada y trabajo en SII sin perder innecesariamente la sesión de Docuarchi; detectar inmediatamente una pérdida real de sesión al regresar o intentar una operación. Primera entrega: Workflow, consulta y visores documentales autenticados e importador de sellos SII. No incorporar automáticamente los demás módulos.
> 
> ## CONTEXTO Y ORDEN DE TRABAJO
> 
> - Raíz: `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, `../README.md` y `01-Diagnostico.md` de esta carpeta.
> - Revalida fuentes y contratos actuales. DOC-135/DOC-136 están cerrados; crea un cambio propio para esta fase, sin editar sus artefactos archivados ni reiniciar sus pruebas/importaciones.
> - Consulta `Doc/Diagnostico/prompts/prompt-implementacion-manejo-sesion-net-framework.md` como antecedente. Su alcance amplio de login no amplía éste. Conserva las mejoras ya existentes.
> - Prepara diseño, especificación y tareas atómicas trazables antes de editar producto. Cada tarea debe identificar archivo/capa, D/RQ, tamaño y verificación observable. No reescribir todo el ciclo de login para implementar un heartbeat.
> - El plazo disponible es corto: prioriza núcleo compatible, integración y pruebas de estos recorridos. Registra explícitamente lo diferido y cualquier prueba no ejecutada; no lo marques como aprobado.
> - Comprobar en modo lectura la política efectiva de Session y Forms Authentication del entorno de prueba. Si el ticket tiene un vencimiento no renovable o un límite de jornada que impida la continuidad solicitada, documentarlo y concretar la decisión de política necesaria; no afirmar que un temporizador puede saltarse ese límite ni modificar configuración global fuera de esta fase.
> 
> ## PRECONDICIONES DE RUTAS
> 
> Inventariar los archivos exactos en `design.md` antes de crearlos o modificarlos. Las rutas nuevas siguientes son propuestas de responsabilidad, no componentes implementados. Reutiliza una ubicación equivalente existente si la encuentras y registra la decisión.
> 
> | Responsabilidad | Rutas de inspección o propuestas |
> |---|---|
> | Contrato y estado de sesión, si necesitan tipos nuevos | `Modelo/Seguridad/Sesion/`, `DTOs/Seguridad/Sesion/` propuestas. Mantener el DTO mínimo y compatible. |
> | Regla común de sesión autenticada | `Services/Seguridad/Sesion/` propuesta; resolver identidad desde servidor, sin lógica de DOM ni acceso SII. |
> | Adaptación HTTP y servicios web | `workflow/refresh_session.ashx.vb`; `webservice/WebServiceInicioGestor.asmx.vb`; `webservice/WebServiceImportarServicioWebModern.asmx.vb`. |
> | Identidad y cierre existentes | `Defaul/ClassGestorSesion.vb`; `webservice/WorkflowPreviewSessionContextGate.vb`; `webservice/Login/SegundoFactor/FormsAuthenticationTicketIssuer.vb` y flujos seleccionados de logout. No convertirlos en una reescritura de autenticación. |
> | Cliente común y compatibilidad | `js/workflow/session-workflow.js`; `js/sesion/js_sesion_gestor.js`; `js/inicio/WebFormInicioDocuarchiGestion.js`; `js/workflow/WebFormContenedorPageWF.js`. |
> | Incorporación Workflow/consulta | `Defaul/WebFormInicioDocuarchiGestion.aspx`, `workflow/WebFormContenedorPageWF.aspx` y sus scripts como responsables de renovación; Workflow, consulta y visores alojados delegan. Verificar también `js/Docuarchi/consulta-gabinete-client.js`. |
> | Dependencia de la ventana de respuesta | `radicador/WebFormContendorPage.aspx`, `js/radicacion/WebFormContendorPage.js` y su apertura desde `workflow/Webworkflow.aspx`. Conservar su vínculo con la tarea y el cierre existente al perder acceso al origen. |
> | SII y mensajes | `js/workflow/importar-servicio-web/`; `Services/Workflow/ImportarServicioWeb/ImportQueryPresentationCatalog.vb`; `Services/Workflow/ImportarServicioWeb/ImportExecutionErrorCatalog.vb`. |
> | Persistencia documental protegida | `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportIntentRepository.vb`, sólo referencia para conservar intención/resultados; no añadir escrituras SQL ni repositorios para esta fase. |
> 
> Registrar cada nuevo archivo VB en `GestionDocumental-Docuarchi.net.vbproj`, manteniendo metadatos y entradas existentes. No añadir referencias ASP.NET Core, frameworks frontend, paquetes o conectores por conveniencia.
> 
> ## RESTRICCIONES CRÍTICAS
> 
> 1. No modificar `workflow/ClassAlmacenamiento.vb`, BootstrapTable/Scoop, almacenamiento SII, tablas, permisos o registros para lograr una prueba positiva. No reconstruir escrituras documentales.
> 2. No cambiar IIS, Web.config, duración global de Session/Forms Authentication ni proveedor InProc. La tolerancia de 4–8 horas y el límite absoluto de jornada son propuestas sin decisión aprobada. Conserva la política vigente y explicita el límite de suspensión/reinicio.
> 3. No introducir listas de usuarios/grupos como activación ni recuperar gates modernos retirados. Delimita la incorporación por superficie y módulo comprobados, no por cuentas privilegiadas.
> 4. No emitir tickets para reparar caducidad. En el camino afectado de `Webworkflow.Page_Load`, sustituye cualquier uso de `RedirectFromLoginPage` destinado sólo a redirigir por una salida sin autenticar, con retorno inmediato. No ejecutar innecesariamente el método base ni ampliar una corrección local a todos sus consumidores.
> 5. No inferir reinicio o sesión vencida de status 0/503, de cualquier HTML o de un 403. No convertir un error de contexto Workflow en cierre de todas las pestañas.
> 6. No recuperar identidad/permisos desde el navegador ni reconstruir conexiones desde storage. No persistir cookies, tickets, OTP, contraseñas, cadenas de conexión o identificadores completos de sesión. Mantener autorización de tarea/ruta/proveedor/usuario en cada operación.
> 7. No reescribir login, segundo factor o autenticación pública. Las correcciones mínimas al cierre o rechazo de sesión de las superficies afectadas deben conservar su emisión legítima de tickets y logs. Inventaría llamadores de cualquier helper compartido antes de modificar su semántica.
> 8. No realizar E2E autenticada, carga, escrituras de negocio, llamadas reales SII, publicación o reinicio IIS sin autorización vigente que cubra ambiente, cuenta y efectos. Preparar primero el escenario. Antes de `PreviewEnviarTarea` autenticado, leer `tools/e2e/AGENT-RUNBOOK.md`. No exigir una nueva autorización si la vigente ya cubre exactamente la prueba.
> 9. No incorporar testigos, concesiones temporales, elección/relevo de líder ni un temporizador global entre pestañas en fase 1. La comunicación para avisar un cierre explícito no es una elección de responsable. No convertir una ventana dependiente en autónoma para sostener sesión.
> 
> ## IMPLEMENTACIÓN SOLICITADA
> 
> ### A. Núcleo mínimo del servidor
> 
> Separar sesión autenticada, identidad efectiva por módulo y contexto operativo. Reconocer los cuatro tipos de módulo según sus reglas reales, aunque la UI sólo se incorpore en Workflow/consulta. Esto evita que el handler compartido cierre una identidad directa de Workflow sin relación Gestión.
> 
> Reutilizar `refresh_session.ashx` y conservar `{active:true/false}` para consumidores existentes. Documentar cualquier campo opcional nuevo; no cambiar el significado de un campo existente. Su respuesta no concede permiso para importar, consultar un gabinete o reabrir una tarea. La renovación debe ser ligera y no ejecutar consultas SII, preparación documental ni recompilación de scripts de usuario.
> 
> Utilizar ese único endpoint para las renovaciones periódicas de los contenedores migrados. Los servicios de negocio siguen siendo independientes; no llamar a varios ASMX para mantener una sesión. El handler actual declara `IRequiresSessionState`: medir duración y esperas por acceso a Session sin cambiar globalmente `EnableSession` ni confundir una espera con caducidad. Comprobar por separado Session, ticket de Forms Authentication y contexto operativo; un sondeo no corrige por sí mismo identidad incompleta, falsos cierres o pérdida de InProc.
> 
> Mantener el contrato `YES/FALSE` del servicio antiguo mientras existan consumidores no migrados. Si pasa a delegar al núcleo, probar explícitamente su compatibilidad. Una consulta de estado no crea usuarios, sesiones autenticadas o permisos.
> 
> Definir una clasificación segura: 200 para sesión general válida; 401 para autenticación/sesión no disponible; 403 para permiso denegado en la operación correspondiente; 503 para indisponibilidad. Evitar la redirección Forms Authentication a HTML en las respuestas JSON afectadas. No afirmar que un contexto parcial es una sesión expirada.
> 
> ### B. Un componente común y renovación por contenedor
> 
> Reutilizar/evolucionar el cliente actual con la misma implementación JavaScript en los contenedores incorporados. Cada contenedor superior abierto mantiene como máximo un temporizador periódico de renovación y una petición de control de sesión en curso. Usar 60000 ms como intervalo nominal inicial, con timeout y reintento acotado; no apilar solicitudes si la anterior sigue pendiente. Las comprobaciones al recuperar foco/red se agrupan con el control en curso y evitan ráfagas repetidas. No son llamadas por documento ni una llamada única global para todo el navegador.
> 
> Esta es la distribución acordada; revalidar las rutas y modalidades contra la rama de implementación:
> 
> | Página o modalidad | Responsabilidad en fase 1 |
> |---|---|
> | `Defaul/WebFormInicioDocuarchiGestion.aspx` como contenedor superior | Renueva mientras esté abierto. Aloja Workflow y las otras opciones internas del menú en su iframe. No depende de que Workflow esté seleccionado ni de movimiento del ratón. |
> | `workflow/WebFormContenedorPageWF.aspx` como pestaña independiente | Renueva por su cuenta mientras esté abierta. Sus iframes de consulta documental, reportes Workflow o gestión de flujos delegan en ella. No necesita un testigo ni heredar el temporizador del contenedor principal. |
> | `workflow/Webworkflow.aspx`, `workflow/WebPrincipal.aspx` y `Docuarchi/WebFormDaPrincipal.aspx` alojados | Delegan en su contenedor; no se consideran ventanas especiales ni agregan renovaciones propias. Inventariar los accesos directos existentes: si alguno es una entrada autenticada soportada y necesaria, documentar y probar su incorporación excepcional como ventana superior con el mismo componente. No crear una entrada autónoma nueva. |
> | Visores PDF/TIF, ventanas modales e iframes internos | No tienen temporizador de renovación propio. Delegan en el contenedor de su recorrido; cerrar éste destruye sus documentos internos. Un visor abierto directamente sólo se incorpora tras comprobar su modalidad autenticada soportada; conservar accesos públicos. |
> | `radicador/WebFormContendorPage.aspx`, respuesta abierta desde Workflow | Conserva su dependencia del origen y de la tarea seleccionada. No asume renovación ni se transforma en sustituto del contenedor: preservar el cierre existente al perder acceso al origen y las guardas de tarea. |
> | `radicador/WebFormRadicadoExterno.aspx`, reportes de Gestión | Queda para fase 2. No incorporar el módulo por compartir master o aparecer en el inventario. |
> 
> Si uno de esos contenedores se aloja a su vez en un iframe, aplica la delegación y no inicia otro sondeo. No instalar temporizadores indiscriminadamente en las 141 páginas ni activar el componente globalmente desde una master compartida sin delimitar consumidores.
> 
> Cerrar el principal elimina sus iframes, incluidos Workflow y los visores internos. La pestaña independiente de `WebFormContenedorPageWF.aspx` puede permanecer abierta con su iframe ya cargado; continúa su propio control, sin relevo de liderazgo. Esto no prueba que todas sus operaciones puedan ejecutarse sin el origen: conservar dependencias existentes de `window.opener`, contexto y permisos. No prometer recarga autónoma tras cerrar el origen ni reconstruir la selección desde storage. Cerrar todas las ventanas responsables termina las renovaciones; no sostenerlas mediante un servicio en segundo plano.
> 
> Comprobación de exploración del 2026-12-24: en Chromium, con documentos aislados y los scripts actuales, cerrar el padre dejó inaccesible su iframe; el contenedor independiente de consulta permaneció abierto con el mismo src y ejecutó su temporizador; la ventana de respuesta se cerró en su comprobación de 5400 ms al perder acceso al origen. El callback de renovación se sustituyó por un contador local. No se usaron IIS, autenticación, ASMX ni base de datos: es evidencia del ciclo de ventanas, no una E2E de continuidad autenticada o de funcionalidades de negocio.
> 
> Medir el coste explícito: con N contenedores responsables abiertos, el régimen nominal de un minuto produce aproximadamente N solicitudes por minuto, unas 60 × N por hora, además de validaciones iniciales/al regresar y reintentos acotados. No afirmar que se deduplica entre pestañas. Registrar por separado renovaciones, comprobaciones de regreso y llamadas de negocio. La elección de un líder global sólo se evalúa en un trabajo posterior si las mediciones justifican su complejidad.
> 
> Retirar/desactivar los sondeos anteriores de 6030 ms y el de 60000 ms duplicado únicamente donde ya se haya incorporado el componente. No añadir un tercer sondeo ni retirar los de módulos pendientes. Conservar callbacks legacy mediante adaptadores sin temporizadores adicionales; distinguir los sondeos de sesión de contadores de menú y auditoría. Respetar instancias y reemplazos DOM por UpdatePanel.
> 
> Gestionar `pageshow`, retorno de visibilidad/foco y `online`; `pagehide` detiene el ciclo de esa página y `pageshow` permite reanudarlo idempotentemente desde bfcache. No suspender deliberadamente la renovación sólo porque el usuario esté trabajando en SII en otra pestaña. El navegador puede limitar/suspender temporizadores: al regresar se comprueba la sesión sin prometer supervivencia ante suspensión, red prolongada o reciclaje IIS. No recargar el visor ni perder selección por renovar. Si el servidor ya perdió la sesión, mostrar autenticación requerida sin intentar revivirla.
> 
> Una pérdida de red seguida de `active=true` conserva el trabajo. Un 403 de una acción no cierra la sesión. Una respuesta de login se reconoce sólo por señales inequívocas del endpoint/redirect controlado, no por cualquier texto HTML.
> 
> Recorrido de diseño (la documentación final deberá identificar las clases y métodos implementados):
> 
> ```text
> Login -> Defaul/WebFormInicioDocuarchiGestion.aspx [renovación propia]
>            +-- iframe Workflow -> visores/modales/SII [delegan]
>            +-- window.open -> WebFormContenedorPageWF.aspx [renovación propia]
>                                  +-- iframe consulta/reportes -> visores [delegan]
> 
> Cada contenedor superior -> mismo componente JS -> workflow/refresh_session.ashx
>   -> sesión válida: continuar; 401 confirmado: avisar/autenticar
>   -> red/503: indisponibilidad y nueva comprobación acotada, sin logout supuesto
> 
> Cerrar principal -> termina su ciclo y destruye sus iframes
>   -> contenedor independiente que sigue abierto: conserva su propio ciclo
> Cerrar todos los responsables -> no quedan renovaciones
> ```
> 
> ### C. Cierre explícito y recuperación
> 
> Detener renovaciones y coordinar el aviso de cierre entre ventanas de la misma aplicación. No compartir cookies ni IDs de sesión por storage/mensajes. Verificar origen/ámbito de comunicaciones; un mensaje entre ventanas nunca otorga autoridad.
> 
> Distinguir cerrar una pestaña de pulsar Cerrar sesión. Cerrar la pestaña detiene su temporizador y elimina sus iframes, pero no debe llamar automáticamente al logout ni invalidar las otras pestañas. El cierre de sesión explícito sí invalida la autenticación y detiene todos los controles incorporados; no implementar un testigo para lograr esa notificación.
> 
> En los caminos de cierre de esta fase, invalidar ticket y Session de forma idempotente manteniendo auditoría existente; un error de log no puede conservar autenticación. Inspeccionar antes los llamadores compartidos y aislar la corrección para no alterar otros modos de login. No reconstruir automáticamente identidad desde una cookie antigua tras un cierre explícito.
> 
> Conservar sólo referencias mínimas de tarea, documento y operación para volver por la navegación autorizada existente después de autenticar. Revalidar permisos. No prometer conservar formularios o posiciones de visor que no se hayan comprobado.
> 
> ### D. Integración del importador SII y consulta
> 
> Cubrir ResolveCapabilities, QueryItems, GetPreview, PreflightImport, CreateImportIntent, ExecuteImportIntent, GetImportIntent y ReconcileImportIntent. Conservar error estructurado, significado y referencia sin publicar detalles privados. Evitar sustituir indiscriminadamente por `SII_CONTEXT_NOT_ALLOWED`/`FORBIDDEN` un rechazo de sesión conocido.
> 
> Activar el aviso común de sesión al fallar estas operaciones; no esperar al siguiente sondeo. Actualizar la etiqueta fija `SII conectado` para que no presente una conexión confirmada cuando no existe evidencia. Distinguir vencimiento de un descriptor de preview, error del token SII, permiso y pérdida de sesión.
> 
> Conservar IntentId y la evidencia de una operación iniciada. Una respuesta de sesión/red no prueba que el servidor haya revertido o que no guardara documentos. Después de autenticar, consultar el estado antes de ofrecer otro intento; nunca repetir automáticamente ExecuteImportIntent.
> 
> Integrar consulta y visores sin alterar filtros, paginación, selección, exportación, descarga, TIF/PDF, firmas o permisos. Un enlace público no debe recibir un cierre de sesión privado. No cambiar `EnableSession` globalmente ni prolongar transacciones por el control de sesión.
> 
> ## CRITERIOS DE ACEPTACIÓN
> 
> - CA01: lectura prolongada sin teclado renueva una sesión todavía válida; una renovación no modifica tarea, documentos, auditoría de negocio o selección del visor.
> - CA02: identidad directa Workflow funciona sin exigir ID Gestión; una sesión anónima, caducada o sólo de 2FA pendiente no adquiere permisos.
> - CA03: hostname/aplicación y las responsabilidades de la tabla B quedan identificados en la matriz. Cada contenedor superior incorporado tiene como máximo un timer periódico y una petición de control de sesión en curso; iframes/modales delegan, sin testigo ni líder entre pestañas. Las entradas directas excepcionales requieren verificación explícita.
> - CA04: red 0/503 y posterior `active=true` no cierran sesión; 403 conserva su significado; 401 confirmado activa un único aviso accesible.
> - CA05: el importador informa sesión no disponible inmediatamente y no reejecuta una intención por reconectar, cerrar modal o volver a autenticar.
> - CA06: cierre explícito invalida la autenticación y cesa renovación en las ventanas participantes; reingreso/2FA legítimos conservan su comportamiento.
> - CA07: consulta, visores y ventanas públicas mantienen contratos y funcionalidad existente. El control no provoca recarga periódica del documento ni pérdida de estado verificado.
> - CA08: no cambian los hashes de superficies protegidas ni configuración global; fuentes nuevas quedan incluidas en el proyecto y se entrega rollback por archivos, sin borrar datos.
> - CA09: cerrar el principal elimina sus iframes sin cerrar sesión globalmente; un contenedor de consulta independiente conserva su propio ciclo mientras siga abierto. La respuesta mantiene su dependencia del origen y no asume renovación. No se exige que las operaciones que dependen del origen funcionen sin él.
> - CA10: se acredita el número de solicitudes por contenedor y endpoint, sin duplicación por UpdatePanel, modal o iframe. La carga nominal es proporcional a contenedores abiertos; no se declara una única renovación global ni ahorro no medido.
> 
> ## PRUEBAS OBLIGATORIAS
> 
> La E2E es parte integral del mismo cambio: código, pruebas, validación autorizada y evidencia saneada forman una unidad de entrega. Reutilizar exclusivamente `tools/e2e`, autenticación, perfiles, validadores y utilidades existentes; no crear login, arnés, configuración ni .env paralelos. Leer `AGENTS.md` y `tools/e2e/AGENT-RUNBOOK.md` antes de autenticar; usar ambiente, cuentas y datos descartables expresamente autorizados para este caso. Conservar secretos efímeros y no imprimir ni persistir credenciales, cookies, tickets o cadenas de conexión. Las comprobaciones de datos son sólo SELECT acotados, con evidencia saneada.
> 
> Cubrir autorización, lectura sin mutación, operaciones autorizadas, concurrencia y regresión del alcance. No habilitar flags/gates ni usuarios arbitrariamente para pasar una prueba. No cerrar sin validación autorizada: cualquier escenario requerido no ejecutable conserva un bloqueo explícito y su causa; mocks y simulaciones son pruebas independientes, no reemplazan la E2E real pendiente. La creación de estos prompts no autoriza autenticaciones o efectos de prueba.
> 
> Combinar pruebas unitarias, comportamiento compilado y navegador; no sustituir una E2E por una tabla de resultados esperados. Reutilizar los adaptadores/fixtures de sesión, registro, SII y consulta existentes. Ampliar pruebas con cobertura de la nueva decisión, sin recrear todo el arnés de login/SQL.
> 
> | Escenario E2E | Precondición y pasos | Aserciones |
> |---|---|---|
> | E01 estudio | Cuenta/ambiente autorizados; abrir tarea y documento; dejar lectura sin interacción. | Renovaciones observadas, mismo documento/tarea, sin acciones de negocio. Acreditar tiempo real y diferenciarlo del reloj simulado. |
> | E02 regreso de SII | Dejar Docuarchi en segundo plano; regresar y abrir consulta de sellos. | Validación inmediata, tarea vigente; sin sesión perdida artificialmente por falta de ratón. Sin importar realmente salvo autorización específica. |
> | E03 pérdida real de sesión | Sesión de prueba aislada; simular pérdida de contexto, conservando la pantalla. | Aviso inmediato y ruta de autenticación; no error genérico ni nueva ejecución. No registrar valores de cookies. |
> | E04 red y permiso | Interrumpir transporte de prueba, recuperar con `active=true`; probar 403 y 503 por separado. | Sin logout falso, identidad conservada cuando procede, permiso distinguido de sesión. |
> | E05 iframe/popup/tabs | Abrir el principal con Workflow/visor internos y un contenedor independiente de consulta con sus visores; reemplazar contenido con UpdatePanel y volver desde bfcache. | Un ciclo por contenedor superior, cero ciclos propios de sus iframes/modales, mismo contexto por acción y reanudación sin duplicados. Verificar aparte cualquier entrada directa soportada. |
> | E06 intención existente | Fixture aislado o intención de prueba autorizada; perder respuesta/sesión después de iniciar. | Se consulta el estado autoritativo; cero repeticiones automáticas de Execute; documentos únicos. No usar datos productivos para provocar el fallo. |
> | E07 regresión | Login con/sin 2FA, consulta exacta/avanzada, PDF/TIF, descarga/exportación y enlace público aplicables. | Contratos, permisos y resultados conservados, con evidencia por caso. |
> | E08 ciclo de ventanas | Cerrar el principal dejando la consulta independiente abierta; comprobar su estado sin recargarla ni forzar operaciones que dependan del origen. En otro caso autorizado, cerrar el origen de la ventana de respuesta. Cerrar todos los contenedores y contrastar con logout explícito. | Los iframes del principal desaparecen; la consulta abierta conserva su ciclo y revalida sesión. La respuesta mantiene su cierre/guarda existentes. Cerrar una pestaña no ejecuta logout global; cerrar todas termina renovaciones; logout explícito detiene todas las participantes. Registrar límites de acceso al origen. |
> | E09 coste y esperas | Medir con uno y dos contenedores, varios iframes/modales y una solicitud pendiente; distinguir observación normal de cualquier prueba de carga que requiera autorización propia. | Contar renovaciones nominales por contenedor, llamadas inmediatas y reintentos; cero solapamiento del control dentro del mismo contenedor y cero renovaciones por iframe. Medir duración/esperas de Session; no provocar logout por timeout ni cambiar configuración global. |
> 
> Los escenarios requieren sus autorizaciones aplicables; si falta alguna, realizar primero las pruebas independientes posibles y entregar el caso concreto preparado. No marcar una E2E no ejecutada como PASS.
> 
> Ejecutar la selección existente pertinente, por ejemplo `tests/importar-servicio-web-provider-registry-ui.test.cjs`, `tests/importar-servicio-web-query-diagnostics-ui.test.cjs`, `tests/importar-servicio-web-authorization.test.cjs`, `tests/importar-servicio-web-intent-client.test.cjs`, `tests/importar-servicio-web-preview.test.cjs`, más pruebas de consulta DOC-135, sesión y 2FA afectadas. Los 25 PASS del diagnóstico son antecedente; correr y registrar el estado real de esta entrega. Compilar el proyecto en un directorio de salida aislado; no reemplazar silenciosamente la DLL del sitio.
> 
> ## DOCUMENTACIÓN TÉCNICA
> 
> Ubicar la documentación existente de sesión, actualizar su parte no archivada cuando corresponda y enlazar antecedentes sin reescribir sus resultados históricos. Si falta una ruta documental necesaria, registrarla en el diseño y crear únicamente el documento requerido. Exigir evidencia de compilación MSBuild, comandos ejecutados y resultados; una descripción de compilación futura no es un build aprobado.
> 
> Mantener bajo `Doc/Actualizacion/Sesion/Validacion/Fase01/` el inventario de rutas cubiertas/excluidas, contratos y estados, escenarios, resultados reales, hashes protegidos y procedimiento de actualización/reversión. Mantener diagnóstico técnico por operación con correlación segura; nunca registrar credenciales o respuestas privadas crudas.
> 
> Entregar flujo técnico final en texto, con cajas/flechas/decisiones: contenedor superior → componente común → `refresh_session.ashx` → servicio común → respuesta → aviso/continuación; los iframes delegan. Mostrar separadamente el cierre de pestaña, el cierre de sesión explícito y la dependencia de respuesta. Usar clases y métodos reales del código final, HTTP y parámetros seguros, decisiones por módulo, límites y rutas de error. Distinguir propuesta de implementación comprobada. No fabricar endpoints, logs, pruebas o aceptación manual.
> 
> ## ENTREGABLE FINAL
> 
> Implementación de esta fase en la carpeta principal, pruebas y compilación pertinentes, capturas del navegador cuando se autoricen, matriz CA/E con resultado por escenario, plan de rollback y contrato de traspaso a fase 2. Indicar SHA, archivos nuevos, consumidores legacy conservados, timers por ventana, cobertura efectiva, pruebas pendientes y límites de InProc. Registrar en Git sólo el alcance autorizado y comprobar sincronización conforme a AGENTS.md; publicar, fusionar o desplegar únicamente si la petición vigente lo incluye.
> 
> Si sólo se pidió crear o revisar este prompt, entregar documentación y no iniciar código, pruebas autenticadas o publicación.

## Jira Metadata

- Tipo: Tarea
- Prioridad: Medium
- Labels: consulta-documental, fase-1, sesion, sesion-fase1-a88fffe27f83, workflow

## Capabilities

### New Capabilities
- `fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental`: Capacidad derivada del ticket Jira para continuar el refinamiento funcional en OpenSpec.

### Modified Capabilities
- 

## Impact

- Nueva propuesta inicial en `openspec/changes/<changeName>/proposal.md`.
- Impacto funcional pendiente de refinamiento en los siguientes artefactos OpenSpec.

## Perfil tecnologico

- Perfil de revision: legacy-webforms-vb (v1).
- Alcance: ASP.NET Web Forms, code-behind VB.NET/C# y JavaScript gradual.
- Este perfil orienta la revision tecnica; no reemplaza los requisitos funcionales ni arquitectonicos del ticket.
