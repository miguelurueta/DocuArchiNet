# Prompt 1 — Continuidad de sesión en Workflow y consulta documental

## ROL ESPERADO

Actúa como arquitecto y desarrollador senior de ASP.NET Web Forms, VB.NET, .NET Framework 4.6.1, System.Web, Forms Authentication, ASMX/ASHX, Microsoft ASP.NET AJAX y JavaScript legacy. Implementa una corrección acotada, comprensible y verificable con la infraestructura del repositorio.

## OBJETIVO

Permitir lectura prolongada y trabajo en SII sin perder innecesariamente la sesión de Docuarchi; detectar inmediatamente una pérdida real de sesión al regresar o intentar una operación. Primera entrega: Workflow, consulta y visores documentales autenticados e importador de sellos SII. No incorporar automáticamente los demás módulos.

## CONTEXTO Y ORDEN DE TRABAJO

- Raíz: `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, `../README.md` y `01-Diagnostico.md` de esta carpeta.
- Revalida fuentes y contratos actuales. DOC-135/DOC-136 están cerrados; crea un cambio propio para esta fase, sin editar sus artefactos archivados ni reiniciar sus pruebas/importaciones.
- Consulta `Doc/Diagnostico/prompts/prompt-implementacion-manejo-sesion-net-framework.md` como antecedente. Su alcance amplio de login no amplía éste. Conserva las mejoras ya existentes.
- Prepara diseño, especificación y tareas atómicas trazables antes de editar producto. Cada tarea debe identificar archivo/capa, D/RQ, tamaño y verificación observable. No reescribir todo el ciclo de login para implementar un heartbeat.
- El plazo disponible es corto: prioriza núcleo compatible, integración y pruebas de estos recorridos. Registra explícitamente lo diferido y cualquier prueba no ejecutada; no lo marques como aprobado.
- Comprobar en modo lectura la política efectiva de Session y Forms Authentication del entorno de prueba. Si el ticket tiene un vencimiento no renovable o un límite de jornada que impida la continuidad solicitada, documentarlo y concretar la decisión de política necesaria; no afirmar que un temporizador puede saltarse ese límite ni modificar configuración global fuera de esta fase.

## PRECONDICIONES DE RUTAS

Inventariar los archivos exactos en `design.md` antes de crearlos o modificarlos. Las rutas nuevas siguientes son propuestas de responsabilidad, no componentes implementados. Reutiliza una ubicación equivalente existente si la encuentras y registra la decisión.

| Responsabilidad | Rutas de inspección o propuestas |
|---|---|
| Contrato y estado de sesión, si necesitan tipos nuevos | `Modelo/Seguridad/Sesion/`, `DTOs/Seguridad/Sesion/` propuestas. Mantener el DTO mínimo y compatible. |
| Regla común de sesión autenticada | `Services/Seguridad/Sesion/` propuesta; resolver identidad desde servidor, sin lógica de DOM ni acceso SII. |
| Adaptación HTTP y servicios web | `workflow/refresh_session.ashx.vb`; `webservice/WebServiceInicioGestor.asmx.vb`; `webservice/WebServiceImportarServicioWebModern.asmx.vb`. |
| Identidad y cierre existentes | `Defaul/ClassGestorSesion.vb`; `webservice/WorkflowPreviewSessionContextGate.vb`; `webservice/Login/SegundoFactor/FormsAuthenticationTicketIssuer.vb` y flujos seleccionados de logout. No convertirlos en una reescritura de autenticación. |
| Cliente común y compatibilidad | `js/workflow/session-workflow.js`; `js/sesion/js_sesion_gestor.js`; `js/inicio/WebFormInicioDocuarchiGestion.js`; `js/workflow/WebFormContenedorPageWF.js`. |
| Incorporación Workflow/consulta | Hosts y visores listados en el diagnóstico; verificar también `js/Docuarchi/consulta-gabinete-client.js`. |
| SII y mensajes | `js/workflow/importar-servicio-web/`; `Services/Workflow/ImportarServicioWeb/ImportQueryPresentationCatalog.vb`; `Services/Workflow/ImportarServicioWeb/ImportExecutionErrorCatalog.vb`. |
| Persistencia documental protegida | `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportIntentRepository.vb`, sólo referencia para conservar intención/resultados; no añadir escrituras SQL ni repositorios para esta fase. |

Registrar cada nuevo archivo VB en `GestionDocumental-Docuarchi.net.vbproj`, manteniendo metadatos y entradas existentes. No añadir referencias ASP.NET Core, frameworks frontend, paquetes o conectores por conveniencia.

## RESTRICCIONES CRÍTICAS

1. No modificar `workflow/ClassAlmacenamiento.vb`, BootstrapTable/Scoop, almacenamiento SII, tablas, permisos o registros para lograr una prueba positiva. No reconstruir escrituras documentales.
2. No cambiar IIS, Web.config, duración global de Session/Forms Authentication ni proveedor InProc. La tolerancia de 4–8 horas y el límite absoluto de jornada son propuestas sin decisión aprobada. Conserva la política vigente y explicita el límite de suspensión/reinicio.
3. No introducir listas de usuarios/grupos como activación ni recuperar gates modernos retirados. Delimita la incorporación por superficie y módulo comprobados, no por cuentas privilegiadas.
4. No emitir tickets para reparar caducidad. En el camino afectado de `Webworkflow.Page_Load`, sustituye cualquier uso de `RedirectFromLoginPage` destinado sólo a redirigir por una salida sin autenticar, con retorno inmediato. No ejecutar innecesariamente el método base ni ampliar una corrección local a todos sus consumidores.
5. No inferir reinicio o sesión vencida de status 0/503, de cualquier HTML o de un 403. No convertir un error de contexto Workflow en cierre de todas las pestañas.
6. No recuperar identidad/permisos desde el navegador ni reconstruir conexiones desde storage. No persistir cookies, tickets, OTP, contraseñas, cadenas de conexión o identificadores completos de sesión. Mantener autorización de tarea/ruta/proveedor/usuario en cada operación.
7. No reescribir login, segundo factor o autenticación pública. Las correcciones mínimas al cierre o rechazo de sesión de las superficies afectadas deben conservar su emisión legítima de tickets y logs. Inventaría llamadores de cualquier helper compartido antes de modificar su semántica.
8. No realizar E2E autenticada, carga, escrituras de negocio, llamadas reales SII, publicación o reinicio IIS sin autorización vigente que cubra ambiente, cuenta y efectos. Preparar primero el escenario. Antes de `PreviewEnviarTarea` autenticado, leer `tools/e2e/AGENT-RUNBOOK.md`. No exigir una nueva autorización si la vigente ya cubre exactamente la prueba.

## IMPLEMENTACIÓN SOLICITADA

### A. Núcleo mínimo del servidor

Separar sesión autenticada, identidad efectiva por módulo y contexto operativo. Reconocer los cuatro tipos de módulo según sus reglas reales, aunque la UI sólo se incorpore en Workflow/consulta. Esto evita que el handler compartido cierre una identidad directa de Workflow sin relación Gestión.

Reutilizar `refresh_session.ashx` y conservar `{active:true/false}` para consumidores existentes. Documentar cualquier campo opcional nuevo; no cambiar el significado de un campo existente. Su respuesta no concede permiso para importar, consultar un gabinete o reabrir una tarea. La renovación debe ser ligera y no ejecutar consultas SII, preparación documental ni recompilación de scripts de usuario.

Mantener el contrato `YES/FALSE` del servicio antiguo mientras existan consumidores no migrados. Si pasa a delegar al núcleo, probar explícitamente su compatibilidad. Una consulta de estado no crea usuarios, sesiones autenticadas o permisos.

Definir una clasificación segura: 200 para sesión general válida; 401 para autenticación/sesión no disponible; 403 para permiso denegado en la operación correspondiente; 503 para indisponibilidad. Evitar la redirección Forms Authentication a HTML en las respuestas JSON afectadas. No afirmar que un contexto parcial es una sesión expirada.

### B. Un coordinador por ventana superior

Reutilizar/evolucionar el cliente actual, con una sola inicialización y solicitud concurrente como máximo. Tomar los 60000 ms existentes como punto inicial; fijar timeout y reintento acotado sin confundir una espera por bloqueo de Session con pérdida de autenticación.

El anfitrión renueva; sus iframes delegan y una ventana independiente puede mantener su propio sondeo. En esta fase varias pestañas pueden renovar una vez por minuto cada una: documenta y mide ese límite. La elección de líder único entre todas las pestañas pertenece a una optimización posterior.

Retirar/desactivar el temporizador antiguo sólo en el consumidor que ya quedó cubierto; no eliminarlo globalmente. Conservar callbacks públicos usados por código legacy mediante adaptadores, sin duplicar reglas. Respetar instancias y reemplazos DOM por UpdatePanel.

Gestionar `pageshow`, retorno de visibilidad/foco y `online`; `pagehide` debe permitir reanudación idempotente desde bfcache. No recargar el visor por renovar, perder un cambio de selección ni considerar falta de ratón como abandono. Si el servidor ya perdió la sesión, mostrar autenticación requerida sin intentar revivirla.

Una pérdida de red seguida de `active=true` conserva el trabajo. Un 403 de una acción no cierra la sesión. Una respuesta de login se reconoce sólo por señales inequívocas del endpoint/redirect controlado, no por cualquier texto HTML.

### C. Cierre explícito y recuperación

Detener renovaciones y coordinar el aviso de cierre entre ventanas de la misma aplicación. No compartir cookies ni IDs de sesión por storage/mensajes. Verificar origen/ámbito de comunicaciones; un mensaje entre ventanas nunca otorga autoridad.

En los caminos de cierre de esta fase, invalidar ticket y Session de forma idempotente manteniendo auditoría existente; un error de log no puede conservar autenticación. Inspeccionar antes los llamadores compartidos y aislar la corrección para no alterar otros modos de login. No reconstruir automáticamente identidad desde una cookie antigua tras un cierre explícito.

Conservar sólo referencias mínimas de tarea, documento y operación para volver por la navegación autorizada existente después de autenticar. Revalidar permisos. No prometer conservar formularios o posiciones de visor que no se hayan comprobado.

### D. Integración del importador SII y consulta

Cubrir ResolveCapabilities, QueryItems, GetPreview, PreflightImport, CreateImportIntent, ExecuteImportIntent, GetImportIntent y ReconcileImportIntent. Conservar error estructurado, significado y referencia sin publicar detalles privados. Evitar sustituir indiscriminadamente por `SII_CONTEXT_NOT_ALLOWED`/`FORBIDDEN` un rechazo de sesión conocido.

Activar el aviso común de sesión al fallar estas operaciones; no esperar al siguiente sondeo. Actualizar la etiqueta fija `SII conectado` para que no presente una conexión confirmada cuando no existe evidencia. Distinguir vencimiento de un descriptor de preview, error del token SII, permiso y pérdida de sesión.

Conservar IntentId y la evidencia de una operación iniciada. Una respuesta de sesión/red no prueba que el servidor haya revertido o que no guardara documentos. Después de autenticar, consultar el estado antes de ofrecer otro intento; nunca repetir automáticamente ExecuteImportIntent.

Integrar consulta y visores sin alterar filtros, paginación, selección, exportación, descarga, TIF/PDF, firmas o permisos. Un enlace público no debe recibir un cierre de sesión privado. No cambiar `EnableSession` globalmente ni prolongar transacciones por el control de sesión.

## CRITERIOS DE ACEPTACIÓN

- CA01: lectura prolongada sin teclado renueva una sesión todavía válida; una renovación no modifica tarea, documentos, auditoría de negocio o selección del visor.
- CA02: identidad directa Workflow funciona sin exigir ID Gestión; una sesión anónima, caducada o sólo de 2FA pendiente no adquiere permisos.
- CA03: hostname/aplicación, contenedor, iframe y ventana propia quedan identificados en la matriz. Hay como máximo un timer y petición en curso por ventana superior; no se declara cobertura de páginas no comprobadas.
- CA04: red 0/503 y posterior `active=true` no cierran sesión; 403 conserva su significado; 401 confirmado activa un único aviso accesible.
- CA05: el importador informa sesión no disponible inmediatamente y no reejecuta una intención por reconectar, cerrar modal o volver a autenticar.
- CA06: cierre explícito invalida la autenticación y cesa renovación en las ventanas participantes; reingreso/2FA legítimos conservan su comportamiento.
- CA07: consulta, visores y ventanas públicas mantienen contratos y funcionalidad existente. El control no provoca recarga periódica del documento ni pérdida de estado verificado.
- CA08: no cambian los hashes de superficies protegidas ni configuración global; fuentes nuevas quedan incluidas en el proyecto y se entrega rollback por archivos, sin borrar datos.

## PRUEBAS OBLIGATORIAS

La E2E es parte integral del mismo cambio: código, pruebas, validación autorizada y evidencia saneada forman una unidad de entrega. Reutilizar exclusivamente `tools/e2e`, autenticación, perfiles, validadores y utilidades existentes; no crear login, arnés, configuración ni .env paralelos. Leer `AGENTS.md` y `tools/e2e/AGENT-RUNBOOK.md` antes de autenticar; usar ambiente, cuentas y datos descartables expresamente autorizados para este caso. Conservar secretos efímeros y no imprimir ni persistir credenciales, cookies, tickets o cadenas de conexión. Las comprobaciones de datos son sólo SELECT acotados, con evidencia saneada.

Cubrir autorización, lectura sin mutación, operaciones autorizadas, concurrencia y regresión del alcance. No habilitar flags/gates ni usuarios arbitrariamente para pasar una prueba. No cerrar sin validación autorizada: cualquier escenario requerido no ejecutable conserva un bloqueo explícito y su causa; mocks y simulaciones son pruebas independientes, no reemplazan la E2E real pendiente. La creación de estos prompts no autoriza autenticaciones o efectos de prueba.

Combinar pruebas unitarias, comportamiento compilado y navegador; no sustituir una E2E por una tabla de resultados esperados. Reutilizar los adaptadores/fixtures de sesión, registro, SII y consulta existentes. Ampliar pruebas con cobertura de la nueva decisión, sin recrear todo el arnés de login/SQL.

| Escenario E2E | Precondición y pasos | Aserciones |
|---|---|---|
| E01 estudio | Cuenta/ambiente autorizados; abrir tarea y documento; dejar lectura sin interacción. | Renovaciones observadas, mismo documento/tarea, sin acciones de negocio. Acreditar tiempo real y diferenciarlo del reloj simulado. |
| E02 regreso de SII | Dejar Docuarchi en segundo plano; regresar y abrir consulta de sellos. | Validación inmediata, tarea vigente; sin sesión perdida artificialmente por falta de ratón. Sin importar realmente salvo autorización específica. |
| E03 pérdida real de sesión | Sesión de prueba aislada; simular pérdida de contexto, conservando la pantalla. | Aviso inmediato y ruta de autenticación; no error genérico ni nueva ejecución. No registrar valores de cookies. |
| E04 red y permiso | Interrumpir transporte de prueba, recuperar con `active=true`; probar 403 y 503 por separado. | Sin logout falso, identidad conservada cuando procede, permiso distinguido de sesión. |
| E05 iframe/popup/tabs | Abrir dos pestañas y visor independiente; reemplazar contenido con UpdatePanel; volver desde bfcache. | Conteo de timers/solicitudes, mismo contexto por acción, sin inicializaciones repetidas; cierre coordinado. |
| E06 intención existente | Fixture aislado o intención de prueba autorizada; perder respuesta/sesión después de iniciar. | Se consulta el estado autoritativo; cero repeticiones automáticas de Execute; documentos únicos. No usar datos productivos para provocar el fallo. |
| E07 regresión | Login con/sin 2FA, consulta exacta/avanzada, PDF/TIF, descarga/exportación y enlace público aplicables. | Contratos, permisos y resultados conservados, con evidencia por caso. |

Los escenarios requieren sus autorizaciones aplicables; si falta alguna, realizar primero las pruebas independientes posibles y entregar el caso concreto preparado. No marcar una E2E no ejecutada como PASS.

Ejecutar la selección existente pertinente, por ejemplo `tests/importar-servicio-web-provider-registry-ui.test.cjs`, `tests/importar-servicio-web-query-diagnostics-ui.test.cjs`, `tests/importar-servicio-web-authorization.test.cjs`, `tests/importar-servicio-web-intent-client.test.cjs`, `tests/importar-servicio-web-preview.test.cjs`, más pruebas de consulta DOC-135, sesión y 2FA afectadas. Los 25 PASS del diagnóstico son antecedente; correr y registrar el estado real de esta entrega. Compilar el proyecto en un directorio de salida aislado; no reemplazar silenciosamente la DLL del sitio.

## DOCUMENTACIÓN TÉCNICA

Ubicar la documentación existente de sesión, actualizar su parte no archivada cuando corresponda y enlazar antecedentes sin reescribir sus resultados históricos. Si falta una ruta documental necesaria, registrarla en el diseño y crear únicamente el documento requerido. Exigir evidencia de compilación MSBuild, comandos ejecutados y resultados; una descripción de compilación futura no es un build aprobado.

Mantener bajo `Doc/Actualizacion/Sesion/Validacion/Fase01/` el inventario de rutas cubiertas/excluidas, contratos y estados, escenarios, resultados reales, hashes protegidos y procedimiento de actualización/reversión. Mantener diagnóstico técnico por operación con correlación segura; nunca registrar credenciales o respuestas privadas crudas.

Entregar flujo técnico final en texto, con cajas/flechas/decisiones: página → coordinador → handler/ASMX → servicio común → respuesta → aviso/continuación. Usar clases y métodos reales del código final, HTTP y parámetros seguros, decisiones por módulo, límites y rutas de error. Distinguir propuesta de implementación comprobada. No fabricar endpoints, logs, pruebas o aceptación manual.

## ENTREGABLE FINAL

Implementación de esta fase en la carpeta principal, pruebas y compilación pertinentes, capturas del navegador cuando se autoricen, matriz CA/E con resultado por escenario, plan de rollback y contrato de traspaso a fase 2. Indicar SHA, archivos nuevos, consumidores legacy conservados, timers por ventana, cobertura efectiva, pruebas pendientes y límites de InProc. Registrar en Git sólo el alcance autorizado y comprobar sincronización conforme a AGENTS.md; publicar, fusionar o desplegar únicamente si la petición vigente lo incluye.

Si sólo se pidió crear o revisar este prompt, entregar documentación y no iniciar código, pruebas autenticadas o publicación.
