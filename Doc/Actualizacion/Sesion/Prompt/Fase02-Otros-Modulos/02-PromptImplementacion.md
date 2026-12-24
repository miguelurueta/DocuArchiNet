# Prompt 2 — Incorporación de otros módulos al control común de sesión

## ROL ESPERADO

Actúa como arquitecto y desarrollador senior de ASP.NET Web Forms, VB.NET, .NET Framework 4.6.1, System.Web, Forms Authentication, ASMX/ASHX, Microsoft ASP.NET AJAX y JavaScript legacy. Extiende una capacidad ya verificada sin reescribir los módulos ni duplicar reglas de autenticación.

## OBJETIVO

Incorporar las superficies autenticadas restantes al núcleo de continuidad de sesión de fase 1: Radicación, pantallas de Gestión fuera del recorrido prioritario, RUES y otras entradas/ventanas identificadas en el inventario. Mantener Workflow, consulta documental y SII funcionando como línea base. Conservar los accesos públicos, login, recuperación, enlaces compartidos, impresión y descargas según su política actual.

## CONTEXTO Y DEPENDENCIAS

- Raíz: `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, `../README.md`, `01-Diagnostico.md` de esta carpeta y los documentos de fase 1.
- Identifica la implementación real de fase 1 por commits, contratos, archivos y pruebas. No presupongas que existe, está desplegada o fue aprobada por estar descrita en un prompt. Si está incompleta, documenta la dependencia concreta; no implementes otra versión paralela ni repitas automáticamente la fase anterior.
- Mantén un cambio propio y diseño/especificación/tareas trazables de esta incorporación. No editar DOC-135/DOC-136 archivados. El prompt histórico `Doc/Diagnostico/prompts/prompt-implementacion-manejo-sesion-net-framework.md` es antecedente, no una orden de ejecutar todas sus fases.
- Recalcula el inventario inicial de 141 ASPX y dos masters. Incluye hosts y HTML de visores que participen en el flujo, además de endpoints relevantes; no contar librerías externas o archivos generados como páginas de negocio.
- Acordar una matriz completa por ruta/modo antes de incorporar controles. No declarar que una página está cubierta sólo porque contiene un nombre de script o hereda una clase.

## PRECONDICIONES DE RUTAS

Inventariar los archivos exactos en `design.md`, sus consumidores y las exclusiones antes de crear o editar código.

| Responsabilidad | Rutas y regla de ubicación |
|---|---|
| Núcleo ya existente de fase 1 | Localizar sus archivos reales. `Modelo/Seguridad/Sesion/`, `DTOs/Seguridad/Sesion/` y `Services/Seguridad/Sesion/` fueron propuestas de fase 1; no son prueba de componentes implementados ni autorización para duplicarlos. |
| Adaptadores HTTP/servicios web | `workflow/refresh_session.ashx.vb`, `webservice/WebServiceInicioGestor.asmx.vb` y los adaptadores reales de fase 1. Mantener contratos existentes. |
| Identidad por módulo y cierre | `Defaul/ClassGestorSesion.vb`, `Defaul/GestorModuleSesion.vb`, flujos de login/cierre y `webservice/Login/SegundoFactor/`. Respetar responsabilidad de cada tipo de módulo. |
| Registro en masters | `Masterpage/Principal.Master`, `.vb`, `Site1.Master`, `.vb`; incorporan sólo sus consumidores clasificados. No sustituyen la cobertura de páginas autónomas. |
| Entradas autónomas | `radicador/`, `Gestion/`, `Gestion_correspondencia/`, `Gestion_migracion/`, `Rues/`, `Docuarchi/`, `workflow/`; usar únicamente archivos clasificados, no reemplazos masivos por directorio. |
| Cliente común y puentes | Núcleo cliente de fase 1, `js/workflow/session-workflow.js`, `js/sesion/js_sesion_gestor.js`, `js/Rue/WebFormListadoConsultaRueNew.js`, scripts anfitriones y ventanas. |
| Persistencia protegida | `Infrastructure/Repositories/Workflow/ImportarServicioWeb/MySqlImportIntentRepository.vb` y repositorios documentales son referencia de límites; no crear repositorios ni escrituras para sostener una sesión. |

Registrar cualquier nuevo archivo VB en `GestionDocumental-Docuarchi.net.vbproj`, con namespaces y metadatos compatibles. No ubicar lógica de identidad en páginas, scripts o consultas SQL improvisadas; reutilizar el núcleo y sus DTOs cuando existan.

## RESTRICCIONES CRÍTICAS

1. No migrar de framework, instalar frontend nuevo, introducir JWT/Core/Redis o cambiar de proveedor de Session por esta incorporación. No modificar `workflow/ClassAlmacenamiento.vb`, almacenamiento SII, controles BootstrapTable/Scoop, esquema o datos operativos.
2. No convertir todas las páginas a una master, inyectar controles de forma indiscriminada en cada respuesta ni modificar handlers de archivo para devolver HTML de sesión. No imponer autenticación a páginas públicas.
3. No introducir listas de activación por usuarios/grupos ni recuperar gates modernos retirados. La incorporación se define por superficie y modo verificados; un rollout por módulos no altera permisos de negocio.
4. No emitir autenticación desde un heartbeat, una consulta, una ruta de caducidad o un mensaje entre ventanas. No interpretar un ID aislado, un nombre de conexión o una cookie residual como prueba suficiente de identidad completa.
5. No reconstruir automáticamente toda la sesión ni copiarla a storage. No guardar/publicar secretos, tickets, cookies, OTP, cadenas de conexión o identificadores completos de sesión. Los contextos de los cuatro módulos son relacionados, no IDs intercambiables.
6. No cambiar timeout de Session/Forms Authentication, slidingExpiration, máquina/IIS o límites de jornada sólo por encontrar un valor sugerido en estos documentos. Si el alcance aprobado incluye una política distinta, concretar valores, propósito, efecto sobre sesiones abiertas, reversión y pruebas antes de aplicar configuración. Sin ese alcance, conservar la política vigente.
7. No presumir que InProc sobrevivirá a un reciclaje ni desactivar reciclajes/controles de seguridad para simular continuidad. Persistencia fuera de proceso y serialización de objetos Session serían otro trabajo.
8. No realizar efectos reales sin autorización aplicable: cuentas, ambiente, E2E, SQL, llamadas SII, carga, publicaciones y despliegues. Reutilizar autorizaciones vigentes suficientes; no extender las de DOC-136 o de un lote anterior. No borrar intenciones ni registros para habilitar pruebas.

## IMPLEMENTACIÓN SOLICITADA

### A. Matriz de cobertura comprobable

Para cada ruta/modo registrar: módulo, entrada/host, autenticación exigida o pública, si usa master/iframe/ventana, fuente autoritativa de identidad, controlador actual de sesión, responsable de renovación después del cambio, acción de cierre/retorno y escenario de prueba. Incluir enlaces públicos de un visor que también se use de forma autenticada.

Clasificar las 141 páginas del inventario actualizado sin inventar que todas necesitan un script. Las descargables/impresión se verifican como endpoints, no como ventanas de renovación. Documentar cuándo una página está cubierta por su anfitrión y qué sucede si se abre directamente.

### B. Incorporación por módulos

Reutilizar servicio y coordinador de fase 1. Agregar bootstrap común sólo en las masters y entradas autónomas que lo requieran. Usar rutas resueltas desde la aplicación, compatibles con sus directorios virtuales; no hardcodear localhost, `/Gestor/` ni nombres de cookies del servidor productivo.

Ordenar la incorporación: Radicación; resto de Gestión/correspondencia/migración; RUES y ventanas autenticadas restantes; exclusiones y endpoints públicos. Cada grupo conserva navegación, selección, formularios, permisos y respuestas previas. Eliminar su sondeo antiguo sólo después de probar el reemplazo. Conservar puentes invocados por código no migrado hasta localizar y validar el último consumidor.

Identificar el módulo desde contexto confiable del servidor. Mantener las relaciones opcionales: una entrada válida directa de Workflow o Radicación no debe cerrarse por carecer de usuario Gestión/Docuarchi relacionado. El heartbeat no sustituye autorización de gabinete, ruta, documento, expediente, tarea o trámite.

### C. Coordinación entre ventanas y recuperación

Preservar el límite de fase 1 de un timer y solicitud en curso por ventana superior, con delegación de iframes. Medir el número de solicitudes por sesión/ventana y el relevo al cerrar un anfitrión. Justificar si se necesita un líder único entre todas las pestañas; si se incorpora, hacerlo como tarea independiente con concesión temporal, relevo, aislamiento por aplicación/contexto y fallback probado. No declararlo implementado si sólo existe deduplicación dentro de una ventana.

No mezclar usuarios, empresas, módulos incompatibles o aplicaciones que compartan origen. Un identificador de coordinación no autoriza al servidor. Validar el origen/ámbito de mensajes y no difundir identificadores privados de sesión. Respetar permisos y guardas de tarea por acción aunque varias pestañas compartan cookies.

Verificar regreso desde suspensión, red, bfcache, `pageshow` y cambios de visibilidad. Una respuesta antigua no debe sobrescribir el usuario/módulo vigente. Una red caída y posterior `active=true` conserva la sesión; HTTP403 deniega la acción sin logout global; un 503 conserva indisponibilidad hasta comprobar el estado. No inferir reinicio desde status 0.

Un cierre explícito invalida la autenticación y deja de renovar en todas las ventanas incorporadas. Cambiar de usuario/empresa obliga a abandonar el contexto anterior antes de actuar. Mantener login y segundo factor con sus reglas existentes; nunca emitir un ticket para solucionar caducidad.

### D. Operaciones de negocio y formularios

La renovación no selecciona tareas, actualiza índices, guarda documentos, crea expedientes ni escribe auditoría de negocio. Mantener transacciones y llamadas documentales independientes; una espera por bloqueo de Session no prueba sesión vencida.

Conservar referencias mínimas necesarias para que el usuario retome su navegación después de autenticar. Revalidar permiso y existencia del recurso. No guardar formularios completos o contenido documental en storage sin un diseño específico. No reemitir guardados, envíos o importaciones al reconectar o volver a la pestaña.

Los archivos ya aceptados y operaciones con resultado incierto se consultan por sus contratos existentes. No reconstruir una operación faltante ni cambiar su estado como efecto de un heartbeat o login.

## CRITERIOS DE ACEPTACIÓN

- CA01: cada ruta/modo del inventario tiene clasificación, responsable o exclusión justificada y escenario; no hay páginas declaradas cubiertas sólo por asociación de directorio.
- CA02: los cuatro módulos conservan acceso legítimo propio y relacionado; anonimato y segundo factor pendiente no adquieren una sesión operativa.
- CA03: masters y páginas autónomas usan el mismo núcleo real de fase 1, con inicialización idempotente. Los contratos legacy pendientes conservan su significado.
- CA04: cierre, cambio de usuario/empresa y relevo de anfitrión no resucitan el contexto anterior ni comparten autoridad entre aplicaciones.
- CA05: lectura prolongada, bfcache y regreso de SII mantienen el trabajo cuando la sesión sigue válida; la pérdida real tiene aviso y retorno explícitos.
- CA06: red 0/503, 401, 403, sesión parcial y token SII quedan diferenciados. Ninguno provoca repetición automática de una operación de negocio.
- CA07: enlaces públicos, login, recuperación, descargas/impresión y visores públicos mantienen accesibilidad y respuesta correspondiente.
- CA08: Workflow, consulta documental y SII de fase 1 conservan sus pruebas y comportamiento; la optimización global, si se eligió, tiene medición antes/después y fallback.

## PRUEBAS OBLIGATORIAS

La E2E es parte integral del mismo cambio: código, pruebas, validación autorizada y evidencia saneada forman una unidad de entrega. Reutilizar exclusivamente `tools/e2e`, autenticación, perfiles, validadores y utilidades existentes; no crear login, arnés, configuración ni .env paralelos. Leer `AGENTS.md` y `tools/e2e/AGENT-RUNBOOK.md` antes de autenticar; usar ambiente, cuentas y datos descartables expresamente autorizados. Mantener secretos efímeros y no imprimir ni persistir credenciales, cookies, tickets o cadenas de conexión. Las verificaciones de datos son sólo SELECT acotados y producen evidencia saneada.

Cubrir autorización, lectura sin mutación, operaciones autorizadas, concurrencia y regresión entre módulos. No habilitar flags/gates ni usuarios arbitrariamente. No cerrar sin validación autorizada: si un escenario requerido no se puede ejecutar, mantener bloqueo explícito y causa; mocks y simulaciones no sustituyen una E2E pendiente. No reutilizar un permiso de otro ambiente o cuenta para evitar ese límite.

Usar pruebas unitarias/contrato, comportamiento compilado y E2E en Chromium con escenarios autorizados. Reutilizar el arnés existente de login, 2FA, perfiles, sesión y módulos; no instalar otro repositorio de datos ni crear endpoints de autenticación de pruebas en producto.

| Escenario E2E | Precondición y recorrido | Verificación |
|---|---|---|
| G01 módulos | Entradas propias y relacionadas de Gestión, Docuarchi, Workflow y Radicación, con cuentas de prueba autorizadas. | Login/2FA legítimos y renovación compatible; IDs no intercambiables, sin falso 401 por relación opcional. |
| G02 cobertura | Una entrada de cada grupo incorporado, página autónoma y su modo iframe/popup cuando exista. | Tabla ruta/modo actualizada con navegación y control activo observados. |
| G03 estudio | Documento/formulario abierto sin teclado, con otra pestaña activa y vuelta al sistema. | Renovaciones y tiempo observado, mismo recurso, sin operaciones automáticas. |
| G04 coordinación | Dos pestañas, ventana auxiliar, cierre/congelación del anfitrión y retorno bfcache. | Número de solicitudes/timers, relevo/fallback y ausencia de respuestas obsoletas. |
| G05 aislamiento/cierre | Cerrar sesión, reingresar/cambiar usuario o empresa en otra ventana. | Sin resurrección ni uso del contexto anterior; permisos revalidados antes de actuar. |
| G06 fallos | Red temporal, 503, permiso 403, autenticación 401, login HTML y contexto parcial por separado. | Mensaje/código correctos; no se acusa reinicio sin evidencia ni se repite un guardado. |
| G07 público/archivo | Login, recuperación, consulta y visor públicos, enlace compartido, exportación, impresión y descarga. | Mismo acceso legítimo y tipo de respuesta; sin temporizadores/HTML privados en archivos. |
| G08 regresión fase 1 | Workflow, consulta exacta/avanzada, visor PDF/TIF e importador SII. | Contratos y resultados conservados; operaciones recuperadas por consulta y sin duplicados. |

Conservar estados/IDs y revisar auditoría de negocio antes/después cuando corresponda, sólo mediante consultas de control permitidas. Registrar capturas reales de la UI y distinguir tráfico real de dobles, reloj simulado de tiempo real, pruebas locales de producción y cuentas cubiertas de no cubiertas. Una E2E pendiente conserva su motivo; no se declara PASS por existir un script o video esperado.

Ejecutar la regresión existente pertinente de sesión, login/2FA, SII, consulta DOC-135 y módulos tocados. Compilar en salida aislada, registrar errores/advertencias y hashes; no sustituir la DLL activa sin autorización de actualización. Añadir tests que demuestren cada decisión nueva y las exclusiones públicas; no duplicar tests que sólo repiten el código.

## DOCUMENTACIÓN TÉCNICA

Actualizar documentación existente no archivada y enlazar el historial sin reescribir evidencia anterior. Registrar rutas faltantes en el diseño. Exigir compilación MSBuild aislada, comandos y resultados reales de esta fase; los builds de fase 1 sólo se reutilizan cuando su equivalencia de entradas está comprobada y declarada.

Mantener `Doc/Actualizacion/Sesion/Validacion/Fase02/` con inventario definitivo de cobertura, reglas por módulo, contratos conservados, estados/HTTP, resultados por escenario, conteos de renovación, diagnóstico seguro, rollout y rollback por grupo. Conservar el traspaso de fase 1 y diferenciar código fuente, runtime probado e instalación efectiva.

Actualizar el flujo técnico en texto con cajas, flechas y decisiones: página/host/ventana → coordinador → handler/ASMX → servicio común → respuesta → UI/cierre/continuación. Incluir clases y métodos reales, parámetros seguros, validaciones por módulo, permisos, códigos HTTP, caminos alternativos y límites finales. No inventar implementaciones o métricas.

El rollback revierte exclusivamente código/configuración de este cambio según su alcance aprobado; conserva auditoría, intenciones y documentos. No restaurar emisores de tickets en rutas de caducidad ni borrar registros como contingencia. Probar compatibilidad con las sesiones ya abiertas y consumidores todavía legacy.

## ENTREGABLE FINAL

Implementación incremental en la carpeta principal, inventario de cobertura con evidencia por ruta/modo, contratos de traspaso preservados, tests y compilación, E2E autorizadas y capturas, medición real de solicitudes, flujo técnico final, límites y plan de despliegue/reversión. Registrar sólo el alcance propio en Git y comprobar sincronización conforme a AGENTS.md. Publicación, fusión, cambios IIS y despliegue requieren estar dentro de la petición vigente; la creación de este prompt no los autoriza.

Si sólo se pidió crear o revisar este prompt, entregar documentación y no iniciar incorporación de código, pruebas autenticadas o publicación.
