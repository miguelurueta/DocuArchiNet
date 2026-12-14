# Prompt de implementación: coherencia y seguridad de sesión en .NET Framework

Fecha: 2026-12-14. Referencia inicial del repositorio: `68f6ae66`. Este documento prepara una implementación futura; su incorporación no modifica el producto ni autoriza despliegues o pruebas reales.

## Prompt listo para utilizar

Actúa como arquitecto y desarrollador sénior de ASP.NET Web Forms con VB.NET, .NET Framework y `System.Web`. Implementa mejoras quirúrgicas al manejo de sesión de este repositorio, con entregas pequeñas y verificables. Conserva los flujos de Docuarchi, Gestión, Radicación y Workflow, la autenticación con y sin segundo factor, los accesos públicos legítimos y la recuperación de operaciones documentales.

La primera entrega funcional abarca las fases 0 y 1 descritas abajo. Las fases 2–4 son entregas posteriores: déjalas diseñadas y ordenadas, sin incorporarlas automáticamente al primer cambio. No interpretes el diagnóstico completo como una orden de reescribir todos los consumidores de sesión.

### 1. Plataforma y restricciones

- Raíz de trabajo: `D:\imagenesda\DocuachiNet\DocuArchiNet`.
- Proyecto principal: `GestionDocumental-Docuarchi.net.vbproj`, destino `v4.6.1`, namespace `GestionDocumental_Docuarchi.net`, VB.NET con `Option Explicit On` y `Option Strict Off`.
- Infraestructura actual: Web Forms, ASMX, handlers ASHX, Forms Authentication, `HttpContext` y `HttpSessionState`; acceso MySQL/ODBC existente.
- No introducir middleware de ASP.NET Core, `ISession` de Core, JWT, un proveedor distribuido nuevo ni cambios de framework como parte de esta corrección. No cambiar globalmente las opciones del compilador.
- Leer `AGENTS.md`. Preservar los cambios locales ajenos, especialmente los del `.vbproj`; si hay que agregar archivos `Compile`, modificar solo las entradas necesarias sin descartar metadatos existentes.
- No imprimir ni guardar credenciales, cookies, tickets, OTP, identificadores completos de sesión ni cadenas de conexión. Usar datos sintéticos en pruebas.
- No cambiar datos de negocio, esquema, permisos ni selección de módulos para conseguir que una prueba pase. No repetir operaciones documentales aceptadas de DOC-133.
- El preview Workflow debe conservar su contrato: ninguna mutación de tarea, estado o auditoría. No reintroducir `WorkflowCentroTrabajoModernActive` ni listas de activación por usuario/grupo.
- La implementación de fuentes y las pruebas locales con dobles están dentro de esta tarea. No ejecutar E2E autenticada, carga, llamadas SII, SQL real, publicación ni reinicios IIS sin autorización aplicable al ambiente, cuentas y efectos. Antes de una prueba autenticada de `PreviewEnviarTarea`, leer `tools/e2e/AGENT-RUNBOOK.md`; las autorizaciones históricas no son una concesión para esta tarea.

### 2. Evidencia de partida y límites del diagnóstico

Reconstruye estas rutas sobre el estado actual antes de editar; un nombre de archivo no sustituye verificar su ejecución:

| Área | Evidencia local |
| --- | --- |
| Caducidad que llama a un emisor de tickets | `Defaul/BasePage.vb`, `Page_Load`; `workflow/Webworkflow.aspx.vb`, `Page_Load`. Ambos usan `FormsAuthentication.RedirectFromLoginPage` con una ruta como argumento al detectar falta de sesión. |
| Entrada y finalización del login | `gestor.aspx.vb`; `Defaul/ClassGestorSesion.vb`, `InicioAplicacionWebGestorDocumental` y `FinalizeLogin`; `Defaul/GestorModuleSesion.vb`, `InicializaconexionesModulos`. Se asignan conexiones y tipo de módulo antes de terminar la autenticación. |
| Logout | `Defaul/ClassGestorSesion.vb`, `Cerrar_sesion_aplicacion_web`; `webservice/WebServiceInicioGestor.asmx.vb`, `web_service_sesion_end`; botones en `workflow/WebPrincipal.aspx.vb` y `Defaul/WebFormInicioDocuarchiGestion.aspx.vb`. |
| Segundo factor | `Services/Login/SegundoFactor/SecondFactorPreAuthenticationService.vb`; `Services/Login/SegundoFactor/SecondFactorAuthenticationService.vb`; `webservice/Login/SegundoFactor/SessionPendingSecondFactorContextStore.vb`; `webservice/Login/SegundoFactor/FormsAuthenticationTicketIssuer.vb`. |
| Contexto Workflow | `webservice/WorkflowPreviewSessionContextGate.vb`; `workflow/InicioWorkflow.vb`; `Domain/Shared/ContextoModulo.vb`. |
| Monitor de sesión | `workflow/refresh_session.ashx.vb`; `js/workflow/session-workflow.js`; referencia en `Defaul/WebFormInicioDocuarchiGestion.aspx`. |
| Conexiones desde sesión | `Infrastructure/Shared/Data/ModuleSessionConnectionStringResolver.vb`. |
| SII y operaciones recuperables | `webservice/WebServiceImportarServicioWebModern.asmx.vb`; `Services/Workflow/ImportarServicioWeb/ValidadorContextoImportacion.vb`; `js/workflow/importar-servicio-web/importar-servicio-web-task-context-guard.js`. |
| Trazas | `Global.asax.vb`, `RegistraSolicitudSesion`, que incluye el identificador original en salida de depuración. |

El inventario exploratorio contó 701 claves literales y 9.746 referencias en 240 archivos; son conteos estáticos, no mediciones de memoria ni de solicitudes reales. No convertirlos en objetivos arbitrarios de rendimiento.

Distingue expresamente:

- **Defecto comprobado en código:** uso de `RedirectFromLoginPage` para caducidad; esta API emite autenticación y no debe utilizarse como redirección anónima.
- **Inconsistencia comprobada:** los cierres identificados abandonan sesión y actualizan logs sin un cierre central completo de Forms Authentication; las distintas fronteras no aplican la misma definición de sesión autenticada.
- **Riesgo por verificar con pruebas:** publicación parcial del contexto ante fallos de login/2FA, mezcla entre contextos de empresa/módulo, alcance del estado compartido entre pestañas y necesidad de renovación del identificador. No afirmar un bypass reproducido sin evidencia.
- **Configuración local observada:** `InProc`, diez minutos, `UseDeviceProfile`, sin política completa de cookies explícita en ese archivo. La configuración efectiva de IIS puede heredar otros valores; no afirmar que `HttpOnly` o `Secure` están deshabilitados solo por su ausencia local.
- **Protecciones existentes:** SII compara contexto actual y persistido, dispone de guardas de cambio de tarea y rechaza proyecciones de otra pestaña. Conservarlas; la sesión heredada compartida no demuestra que todos los endpoints permitan actuar sobre otra tarea.

### 3. Invariantes de arquitectura

1. Una solicitud de negocio identifica de forma coherente principal autenticado, usuario interno, empresa y módulo. Usuario Workflow, de Gestión, de Radicación y de Docuarchi son identidades relacionadas, no números intercambiables.
2. La posesión de una conexión, una ruta temporal, `SesionActiva` o un nombre de login aislado no prueba autenticación completa. El navegador no elige permisos, empresa efectiva, gabinete o expediente mediante valores no validados.
3. Una operación usa un contexto capturado y validado; no cambia de usuario, empresa o tarea a mitad de ejecución por otra selección de interfaz.
4. Un login fallido nunca deja un contexto nuevo utilizable a medias. Iniciar otro login prepara estado aparte: si ya existía un contexto autenticado válido, no mezclarlo con el intento; si no existía, permanecer anónimo. Si no puede restaurarse íntegramente un contexto anterior, invalidar la autenticación de forma segura.
5. El logout es idempotente. Los errores de bitácora o limpieza de temporales no impiden cerrar la autenticación. Cerrar sesión no elimina documentos ni revierte operaciones de negocio ya confirmadas.
6. Diferenciar `401` por autenticación/contexto inválido, `403` por permiso insuficiente y `503` por indisponibilidad temporal. Una falla de base de datos no equivale automáticamente a credenciales inválidas. Mantener los contratos de los clientes existentes hasta introducir una adaptación compatible.
7. No convertir un preview en un inicializador de permisos, auditorías, scripts o tareas para reparar una sesión incompleta.

### 4. Fase 0: caracterización y prueba de los límites

Entrega una matriz de rutas con login sin 2FA, 2FA pendiente/completado, sesión vigente/caducada, logout y reingreso para los cuatro módulos del manifiesto `tests/Fixtures/Login/SegundoFactor/doc97-regression-manifest.json`.

Identifica qué rutas actuales crean el ticket y cuáles devuelven éxito temprano antes de emitirlo. No añadir una exigencia global de `IsAuthenticated` sin corregir y verificar los logins legítimos que dependan de esos retornos. Registrar los accesos públicos y su política antes de introducir un filtro compartido.

Mapea las claves que mutan antes de validar contraseña, durante `FinalizeLogin` y después de completar 2FA. Separa recursos de preautenticación de conexiones y permisos operativos. No preservar una copia ilimitada de toda la sesión como solución permanente.

Ejecuta la selección local de pruebas indicada más abajo y registra resultados reales. Si aparece una falla previa, conserva su evidencia y distingue el defecto anterior del nuevo cambio. Formula la primera entrega con archivos, aceptación y reversión precisos.

### 5. Fase 1: corrección acotada del ciclo de autenticación

**A. Vencimiento y logout.** Sustituye los emisores de tickets usados para caducidad. Para navegación, redirige al login sin autenticar y evita que continúe el código que requiere sesión; `CompleteRequest` no sustituye el retorno del método. Para servicios, conserva el contrato JSON y evita que Forms Authentication transforme un `401` en HTML del login. Centraliza la invalidación de identidad, ticket y contexto, con cierre explícito de Forms Authentication y abandono de sesión. No confíes en `Session_End` para modificar cookies del navegador.

Revisa todos los llamadores de `Cerrar_sesion_aplicacion_web` antes de cambiar su semántica. Separa registrar cierre de invalidar identidad cuando una ruta heredada use ese método solo para bitácora. Un fallo de log no puede cancelar la invalidación solicitada.

**B. Publicación coherente del login.** Evita modificar el contexto autenticado vigente durante la preparación de conexiones y del nuevo intento. Aísla los datos necesarios de preautenticación. Conserva las identidades y contratos existentes, sin renumerar usuarios ni reconstruir relaciones a partir de IDs de otro módulo.

En 2FA conserva verificación del código, límite de intentos, exclusión de finalización concurrente, nonce, identidad canónica y protección contra replay. El orden existente `complete,ticket` está probado: no emitir el ticket antes de completar el desafío ni debilitar la exclusión para simplificar la sesión.

No existe una transacción ACID que abarque automáticamente MySQL, la sesión ASP.NET y la cookie HTTP. Diseña la coordinación para que un fallo en finalización, `Complete`, resolución de ruta, publicación del contexto o emisión del ticket deje una postcondición segura. La limpieza de `IPendingSecondFactorContextStore` solo elimina el pendiente: no es una reversión del contexto operativo inicializado por el finalizador. No intentar desconsumir un desafío ya completado para permitir reintentos.

**C. Frontera de contexto.** Introduce o reutiliza un adaptador de infraestructura para leer y validar el contexto por solicitud. Mantén `HttpContext`, cookies y sesión fuera del dominio y de las reglas de aplicación. Los contratos compartidos no deben depender de tipos de Workflow. Haz que las rutas del primer alcance usen la misma definición de autenticación completada; conserva las validaciones específicas de permisos y tarea que ya existen.

No introducir un `HttpModule` que obligue a adquirir sesión de escritura en todas las solicitudes. No proteger indiscriminadamente las rutas públicas ni imponer un principal que los logins legítimos aún no materializan.

**D. Compatibilidad del monitor.** Mantén una sola instancia del sondeo en la ventana contenedora, el modal central, los postbacks parciales y la redirección única. No agregar vigilantes a los iframes ni recuperar un monitor alternativo de documentación histórica. Un `403` de negocio por permiso insuficiente no debe tratarse automáticamente como sesión caducada; distingue su origen antes de modificar el cliente.

El sondeo actual de 60 segundos puede renovar la sesión ASP.NET. No presentar `timeout=10` como garantía de diez minutos de inactividad humana. En esta fase conserva el comportamiento actual; deja una política explícita de inactividad y duración absoluta para una entrega posterior.

### 6. Pruebas de aceptación de la primera entrega

Usa pruebas de comportamiento sobre los adaptadores y servicios reales modificados; no basta buscar cadenas en el código ni usar un finalizador que solo devuelva `Success` sin escribir estado.

| Escenario | Resultado requerido |
| --- | --- |
| Navegar con sesión ausente o vencida | Ningún ticket nuevo ni contexto operativo; navegación controlada al login. |
| Servicio con sesión vencida | Respuesta de autenticación compatible, sin HTML del login ni ejecución de negocio. |
| Logout válido, repetido y con fallo de bitácora | Identidad invalidada en todos los casos; la repetición no produce efectos de negocio adicionales. |
| Usuario A autenticado e intento fallido de otro módulo/empresa | Nunca quedan identidad de A y conexiones/permisos del otro contexto combinados. |
| Login correcto de cada módulo, 2FA deshabilitado | Contexto completo y ticket en las rutas legítimas; navegación y vínculos existentes conservados. |
| 2FA pendiente, expirado, cancelado, OTP erróneo o bloqueado | Ningún privilegio nuevo; límites, expiración y política actual de intentos conservados. |
| Fallos en finalizador, `Complete`, ruta, publicación o ticket | Ningún contexto nuevo parcialmente autorizado ni ticket residual utilizable; postcondición segura del contexto previo. |
| Dos verificaciones concurrentes o replay | Una sola finalización efectiva; no repetir logs ni emitir doble autenticación. |
| Identidad cruzada por empresa/módulo/usuario | Rechazo sin efectos autenticados nuevos. |
| Cambio de tarea en otra pestaña durante SII | Se conservan las guardas y el rechazo por discrepancia; no se proyectan documentos en otra tarea. |
| Permiso insuficiente con sesión válida | Denegación de la acción, sin confundirla con un logout por caducidad. |
| Interrupción de red o `503` | Mensaje/recuperación previstos, sin multiplicar sondeos ni bucles de autenticación. |
| Recarga y postback parcial | Una instancia del monitor, controles y handlers existentes conservados. |

Añade pruebas de adaptación de sesión, principal y respuesta HTTP, con estado verificable. Los tests actuales de 2FA comprueban ausencia de ticket ante fallos con dobles; hay que cubrir además lo que ocurre cuando el finalizador real o su adaptador ya asignó claves operativas.

Selección inicial local, sin IIS, SII, SMTP real ni base de datos:

```powershell
node --test tests/login-second-factor-authentication.test.cjs tests/login-second-factor-preauthentication.test.cjs tests/login-second-factor-asmx.test.cjs tests/login-second-factor-regression.test.cjs tests/importar-servicio-web-context.test.cjs tests/importar-servicio-web-enlase-context.test.cjs tests/importar-servicio-web-persisted-context-boundary.test.cjs tests/importar-servicio-web-task-context-guard.test.cjs tests/importar-servicio-web-multi-tab-context.test.cjs tests/importar-servicio-web-preview-authorization.test.cjs tests/importar-servicio-web-reconciliation-authorization.test.cjs
```

Estos archivos existen como referencia inicial; inspecciona su contenido antes de ejecutarlos y agrega los tests de comportamiento de la corrección. Amplía la selección solo según los consumidores afectados. Si una prueba textual fija una implementación insegura, sustituye esa expectativa por una prueba del contrato correcto y conserva las demás garantías.

Compila los adaptadores afectados con referencias de .NET Framework/System.Web y el proyecto mediante el procedimiento local soportado. No instalar/publicar la DLL sobre IIS para comprobar una compilación. Documenta dependencias o límites del build; un test con dobles no acredita navegación real ni autorización E2E.

### 7. Fases posteriores, fuera de la primera entrega

**Fase 2 — Aislamiento y contratos.** Introducir contexto autenticado tipado y contexto por operación; mantener un adaptador de claves heredadas mientras se migren consumidores. Separar empresa/módulo de tarea/selección y de temporales. Resolver credenciales en infraestructura por identificadores autorizados. No exponer secretos al cliente ni confiar en un identificador de operación sin comprobar su propietario. Conservar idempotencia y contexto persistido SII.

**Fase 3 — Caducidad, permisos y cookies.** Definir actividad humana frente a sondeos, duración absoluta y política de reautenticación. Versionar permisos y revalidar operaciones sensibles. Diseñar la renovación de identificador tras autenticación sin perder el contexto ni romper POST, nonce, ViewState, rutas virtuales y navegación entre módulos. No usar `Session.Abandon()` seguido de reasignaciones en la misma solicitud suponiendo que persistirán. Usar mecanismos compatibles con System.Web y probar la transición. Proponer cookies obligatorias y atributos `Secure`, `HttpOnly` y `SameSite` a partir de HTTPS, configuración efectiva y uso real de iframes; no cambiar `machineKey` ni endurecer cookies a ciegas.

**Fase 4 — Rendimiento y continuidad.** Medir espera de `AcquireRequestState` y duración de solicitudes largas. Reducir escritura en sesión; usar `IReadOnlySessionState` solo si toda la cadena de llamadas es realmente de lectura. No quitar `EnableSession` mientras un adaptador legacy lo requiera. Capturar contexto validado antes del trabajo largo y diseñar ejecución/consulta durable sin depender del bloqueo de sesión. La afinidad o `InProc` no son garantías de recuperación. Antes de considerar un proveedor externo, retirar dependencias no serializables y mover el progreso recuperable a persistencia. No cambiar automáticamente a SQLServer, Redis o StateServer por el solo hecho de encontrar muchas claves.

En todas las fases, reemplazar las trazas con identificador completo por correlación opaca o derivada sin reutilizar un token autenticador; registrar motivo normalizado de expiración, rechazo y limpieza. No incluir datos privados en errores funcionales.

### 8. Criterio de terminado y entrega

- Entrega una matriz que vincule cada defecto corregido, archivo modificado, prueba de comportamiento y resultado. Diferencia riesgos pendientes y pruebas no ejecutadas.
- La primera entrega no queda completada solo por crear interfaces o enumerar fases: vencimiento, logout y fallos de login incluidos en su alcance deben tener la postcondición segura demostrada.
- Mantén la navegación, segundo factor, recuperación de contraseña, accesos públicos, adjuntos, previews y contratos documentales afectados. Un cambio que los rompa es una regresión a corregir antes de cerrar.
- Incluye reversión por archivo/configuración y describe qué ocurre con sesiones ya abiertas. No restaurar como contingencia el uso de emisores de tickets para caducidad. No borrar operaciones persistidas para volver a un estado anterior.
- No afirmar ausencia total de regresiones a partir de pruebas unitarias. Presentar la evidencia y sus límites, y preparar el escenario real revisable antes de solicitar la autorización que corresponda.
- Al cerrar una entrega autorizada, integrar y verificar los cambios en la carpeta principal, registrar solo el alcance propio en Git y comprobar sincronización con el remoto conforme a `AGENTS.md`.

Empieza por la fase 0 y progresa a la corrección de la fase 1 dentro del alcance autorizado. No uses autorizaciones históricas de despliegue o pruebas para ejecutar efectos nuevos. Si el pedido actual es únicamente revisar o preparar este prompt, entrega el documento y no inicies implementación funcional.

## Referencias del análisis

Los planes previos en `Doc/Diagnostico/planes-migracion/plan-migracion-sesion-workflow-repositorio.md` y `Doc/Diagnostico/planes-migracion/plan-migracion-sesion-inicio-repositorio.md` contienen propuestas históricas; comprobarlas contra el código actual. La primera identifica el monitor central. La segunda describe un watchdog alternativo, cuya incorporación no está autorizada por este prompt.

`Doc/Diagnostico/guia-implementacion-manual-correccion-bloqueo-session-workflow.md` documenta una corrección previa del bloqueo global de sesión. Sus cifras pertenecen a esa ejecución histórica: no presentarlas como una nueva medición.

Referencias de plataforma: [FormsAuthentication.RedirectFromLoginPage](https://learn.microsoft.com/en-us/dotnet/api/system.web.security.formsauthentication.redirectfromloginpage), [FormsAuthentication.SignOut](https://learn.microsoft.com/en-us/dotnet/api/system.web.security.formsauthentication.signout), [sesión ASP.NET clásica](https://learn.microsoft.com/en-us/previous-versions/aspnet/ms178581%28v%3Dvs.100%29), [pérdida de sesión InProc](https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/aspnet/development/session-data-lost-inproc-mode), [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
