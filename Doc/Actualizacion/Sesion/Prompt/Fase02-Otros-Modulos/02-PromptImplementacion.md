# Prompt 2 — Incorporación de otros módulos al control común de sesión

Diseño actualizado el 2026-12-24: ampliar la renovación por contenedor acordada en fase 1; sin testigo, elección de líder ni relevo global entre pestañas en esta incorporación.

## ROL ESPERADO

Actúa como arquitecto y desarrollador senior de ASP.NET Web Forms, VB.NET, .NET Framework 4.6.1, System.Web, Forms Authentication, ASMX/ASHX, Microsoft ASP.NET AJAX y JavaScript legacy. Extiende una capacidad ya verificada sin reescribir los módulos ni duplicar reglas de autenticación.

## OBJETIVO

Incorporar las superficies autenticadas restantes al núcleo de continuidad de sesión de fase 1: Radicación, pantallas de Gestión fuera del recorrido prioritario, RUES y otras entradas/ventanas identificadas en el inventario. Mantener Workflow, consulta documental y SII funcionando como línea base. Conservar los accesos públicos, login, recuperación, enlaces compartidos, impresión y descargas según su política actual.

## CONTEXTO Y DEPENDENCIAS

- Raíz: `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, `../README.md`, `01-Diagnostico.md` de esta carpeta y los documentos de fase 1.
- Identifica la implementación real de fase 1 por commits, contratos, archivos y pruebas. No presupongas que existe, está desplegada o fue aprobada por estar descrita en un prompt. Si está incompleta, documenta la dependencia concreta; no implementes otra versión paralela ni repitas automáticamente la fase anterior.
- Usa el diseño actualizado de `../Fase01-Workflow-Consulta/02-PromptImplementacion.md` como referencia: mismo componente y endpoint, un ciclo por contenedor superior incorporado, iframes/modales delegados y respuesta dependiente del origen. El diagnóstico original es una línea base de exploración: una mención histórica a un posible líder global no autoriza implementarlo en esta fase.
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
| Registro en masters | `Masterpage/Principal.Master`, `.vb`, `Site1.Master`, `.vb`; sólo podrían registrar el componente para consumidores clasificados. Compartir master no convierte a una página en responsable; distinguir registro del script e inicio de un temporizador. |
| Entradas autónomas | `radicador/`, `Gestion/`, `Gestion_correspondencia/`, `Gestion_migracion/`, `Rues/`, `Docuarchi/`, `workflow/`; usar únicamente archivos clasificados, no reemplazos masivos por directorio. |
| Contenedores y dependencias reales | `Defaul/WebFormInicioDocuarchiGestion.aspx`, `workflow/WebFormContenedorPageWF.aspx`, `radicador/WebFormRadicadoExterno.aspx` y `radicador/WebFormContendorPage.aspx`; inspeccionar `Defaul/ClassGestorSesion.vb` y los scripts de apertura/ventana. No crear contenedores nuevos por cada módulo. |
| Entrada RUES | `Rues/WebFormListadoConsultaRue.aspx`, su `.aspx.vb`, `Rues/WebFormRues.aspx`, `js/Rue/WebFormListadoConsultaRueNew.js` y `js/Rue/JSRue.js`. Clasificar la entrada POST, la autenticación/contexto reales y la modalidad de ventana antes de sustituir el sondeo. No reproducir valores de parámetros de integración. |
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
9. No implementar un testigo en storage, concesiones temporales, elección/relevo de líder ni otro servicio de renovación entre pestañas. Una futura optimización de ese tipo requiere otro alcance y mediciones que la justifiquen; no es una tarea opcional implícita de fase 2. La propagación del logout permanece separada de esa optimización.

## IMPLEMENTACIÓN SOLICITADA

### A. Matriz de cobertura comprobable

Para cada ruta/modo registrar: módulo, entrada/host, autenticación exigida o pública, si usa master/iframe/ventana, fuente autoritativa de identidad, controlador actual de sesión, responsable de renovación después del cambio, acción de cierre/retorno y escenario de prueba. Incluir enlaces públicos de un visor que también se use de forma autenticada.

Identificar además la ventana superior concreta, el contenedor inmediato, si existe dependencia de `window.opener`, qué ocurre al cerrar cada uno y si la entrada requiere POST/parámetros de integración. Separar lo observado en navegador de la lectura de código y de una decisión aún pendiente. Para una página alojada que ya depende de un contenedor incorporado, la cobertura normalmente consiste en conservar delegación, mensajes y contratos; no en añadir otro temporizador.

Clasificar las 141 páginas del inventario actualizado sin inventar que todas necesitan un script. Las descargables/impresión se verifican como endpoints, no como ventanas de renovación. Documentar cuándo una página está cubierta por su anfitrión y qué sucede si se abre directamente.

Puntos de partida comprobados en fuentes, sujetos a revalidación contra la implementación:

| Superficie / recorrido | Tratamiento de renovación previsto |
|---|---|
| `Defaul/WebFormInicioDocuarchiGestion.aspx` con Radicación, Gestión, correspondencia o migración dentro de su iframe | Reutilizar el ciclo del contenedor ya incorporado en fase 1. Los cambios de opción del menú no deben cancelar definitivamente ese control ni iniciar otro en la página hija. |
| Páginas internas de Radicación y Gestión, por ejemplo `radicador/WebFormConsultaRadicacion.aspx`, `Gestion/WebFormProducionDocumental.aspx`, `Gestion_correspondencia/WebForm_interface_gestion_tramite.aspx`, `Gestion_migracion/Web_form_consulta_documentos_migrados.aspx` | Conservar el modo iframe que use el recorrido real; delegar en el anfitrión. No atribuir a todo el directorio el mismo modo ni convertir esas páginas en entradas autónomas. |
| `radicador/WebFormRadicadoExterno.aspx` | Incorporar como responsable cuando es ventana superior autenticada. Aloja `radicador/WebFormReportesRadicacion.aspx`, que delega. Si ese contenedor se aloja a su vez en un iframe, también delega. |
| `workflow/WebFormContenedorPageWF.aspx` y sus contenidos | Conservar la implementación de fase 1 y su ciclo propio cuando sea pestaña independiente; no duplicarlo desde master, módulo hijo o script de fase 2. |
| `radicador/WebFormContendorPage.aspx` y `radicador/WebFormRespuestaRadicado.aspx` | Mantener el vínculo con el origen y la tarea. No asumir renovación ni autonomía: el script de respuesta comprueba el origen cada 5400 ms y se cierra si ese acceso falla. Esa comprobación de negocio no es un heartbeat que deba eliminarse por tener un intervalo. |
| `Rues/WebFormListadoConsultaRue.aspx` | La página recibe `param`/`codigoCamara` por POST y carga `js/Rue/WebFormListadoConsultaRueNew.js`, que contiene sondeo legacy de 6030 ms. Clasificar la autenticación/contexto real antes de incorporar: si es una entrada superior autenticada compatible, usar el mismo componente; alojada delega. Si tiene otro contrato de acceso, conservarlo y justificar su exclusión/adaptación sin imponer Forms Authentication ni emitir tickets. No decidirlo por el nombre RUES o por existir un timer. |
| Otras entradas directas autenticadas y visores independientes soportados | Asignar responsabilidad sólo al comprobar que son entradas legítimas necesarias y que carecen de un contenedor incorporado; usar el mismo componente. No crear accesos directos nuevos ni reconstruir parámetros/contextos del origen. |
| Login, 2FA pendiente, recuperación, accesos públicos/compartidos y respuestas de archivo | Conservar su política y contratos; no crear una sesión operativa ni un temporizador privado por la incorporación general. |

La exploración de ciclo de ventanas del 2026-12-24 se realizó con documentos aislados en Chromium y los scripts actuales: un iframe quedó inaccesible al cerrar su padre; el contenedor independiente de consulta conservó su iframe y temporizador; la ventana de respuesta se cerró al fallar su comprobación del origen. El callback de renovación era un contador local. No demuestra continuidad autenticada, acceso RUES ni operaciones de negocio sin el origen: reproducir los escenarios aplicables en la E2E autorizada de esta fase.

### B. Incorporación por módulos

Reutilizar servicio, componente cliente, endpoint `workflow/refresh_session.ashx` y reglas de fase 1. No crear otro handler ni un ASMX por módulo para mantener la sesión. Agregar bootstrap común sólo en contenedores/entradas superiores comprobados o en masters con activación delimitada por la matriz. Los iframes pueden usar el puente de aviso/control sin iniciar renovación propia. Usar rutas resueltas desde la aplicación, compatibles con sus directorios virtuales; no hardcodear localhost, `/Gestor/` ni nombres de cookies del servidor productivo.

Ordenar la incorporación: Radicación; resto de Gestión/correspondencia/migración; RUES y ventanas autenticadas restantes; exclusiones y endpoints públicos. Cada grupo conserva navegación, selección, formularios, permisos y respuestas previas. Eliminar su sondeo antiguo sólo después de probar el reemplazo. Conservar puentes invocados por código no migrado hasta localizar y validar el último consumidor.

Sustituir sólo sondeos de sesión identificados, incluidos los de 6030 ms de consumidores que queden cubiertos, sin sumar el nuevo a los existentes. No eliminar intervalos de sincronización de tarea, contadores, auditoría o UI como si todos fueran control de sesión. Revalidar callbacks `YES/FALSE`, manejo de errores de fetch/jQuery y UpdatePanel según el contrato común real; no introducir un parche global de transporte para rutas públicas o archivos.

Identificar el módulo desde contexto confiable del servidor. Mantener las relaciones opcionales: una entrada válida directa de Workflow o Radicación no debe cerrarse por carecer de usuario Gestión/Docuarchi relacionado. El heartbeat no sustituye autorización de gabinete, ruta, documento, expediente, tarea o trámite.

### C. Responsabilidad por contenedor, cierre y recuperación

Preservar el diseño de fase 1: máximo un temporizador periódico y una petición de control de sesión en curso por contenedor superior incorporado, con delegación de iframes/modales. Mantener 60000 ms como intervalo nominal inicial, sujeto a la política efectiva ya verificada; no cambiar timeout global como parte de la incorporación. Agrupar validaciones iniciales/al recuperar foco o red, evitar ráfagas y no apilar otra petición mientras la anterior siga pendiente.

No hay testigo ni transferencia de responsabilidad. Cada contenedor independiente mantiene su propio ciclo desde que se abre; no espera a que cierre otro para activarse. Cerrar un contenedor destruye sus iframes y detiene su temporizador. Otros contenedores que ya estaban abiertos conservan sus ciclos. Cerrar todos los responsables termina las renovaciones; no dejar servicio en segundo plano. La ventana de respuesta conserva su dependencia y no se utiliza como responsable alternativo. Una pestaña que continúa abierta no garantiza que sus operaciones o recarga funcionen sin parámetros/contexto del origen.

Medir por contenedor y endpoint: N responsables producen nominalmente N solicitudes por minuto, unas 60 × N por hora, además de comprobaciones inmediatas/reintentos acotados. Los iframes no suman renovaciones. Separar esos conteos del tráfico de negocio y medir duraciones/esperas de Session, pues el handler base usa `IRequiresSessionState`. No confundir espera o timeout de transporte con autenticación perdida ni afirmar una única solicitud global por sesión. Si la medición sugiere optimizar entre pestañas, documentar el hallazgo y proponer otro trabajo, sin implementar aquí elección de líder.

No mezclar usuarios, empresas, módulos incompatibles o aplicaciones que compartan origen. El puente de avisos/cierre no autoriza al servidor: validar origen y ámbito sin difundir identificadores privados de sesión. Respetar permisos y guardas de tarea por acción aunque varias pestañas compartan cookies. No suponer una misma sesión entre distintos dominios, aplicaciones o perfiles del navegador.

Verificar regreso desde suspensión, red, bfcache, `pageshow` y cambios de visibilidad. `pagehide` detiene el ciclo de esa página y `pageshow` lo reanuda idempotentemente si corresponde. No detener deliberadamente la renovación por tener otra pestaña activa, pero tampoco prometer temporizadores precisos cuando el navegador los suspenda. Una respuesta antigua no debe sobrescribir el usuario/módulo vigente. Una red caída y posterior `active=true` conserva la sesión; HTTP403 deniega la acción sin logout global; un 503 conserva indisponibilidad hasta comprobar el estado. No inferir reinicio desde status 0.

Distinguir cerrar pestaña de Cerrar sesión: el primer caso no ejecuta logout global. El cierre de sesión explícito invalida la autenticación y detiene todos los controles incorporados, manteniendo el contrato común y la auditoría. Cambiar de usuario/empresa obliga a abandonar el contexto anterior antes de actuar. Mantener login y segundo factor con sus reglas existentes; nunca emitir un ticket para solucionar caducidad.

Recorrido de diseño; sustituirlo al finalizar por clases/métodos reales del código implementado:

```text
Login -> Defaul/WebFormInicioDocuarchiGestion.aspx [ciclo existente de fase 1]
           +-- iframe Radicación/Gestión/correspondencia/migración [delegan]
           +-- window.open -> radicador/WebFormRadicadoExterno.aspx [ciclo propio]
                                 +-- iframe reportes [delega]

Otras entradas superiores verificadas [ciclo propio si su contrato es compatible]
  +-- RUES: clasificar primero POST/acceso/contexto; no imponer autenticación nueva

Cada responsable -> mismo componente de fase 1 -> workflow/refresh_session.ashx
  -> válido: continuar; 401 confirmado: aviso/autenticación; 403 de negocio: permiso
  -> red/503: comprobar sin logout supuesto ni repetición de operaciones

Cerrar un contenedor -> desaparecen sus iframes y termina su ciclo
  -> los otros contenedores abiertos conservan su ciclo; no hay relevo ni testigo
Logout explícito -> invalidar sesión/autenticación y detener controles participantes
Público/archivos -> conservar su contrato, sin incorporar temporizadores privados
```

### D. Operaciones de negocio y formularios

La renovación no selecciona tareas, actualiza índices, guarda documentos, crea expedientes ni escribe auditoría de negocio. Mantener transacciones y llamadas documentales independientes; una espera por bloqueo de Session no prueba sesión vencida.

Conservar referencias mínimas necesarias para que el usuario retome su navegación después de autenticar. Revalidar permiso y existencia del recurso. No guardar formularios completos o contenido documental en storage sin un diseño específico. No reemitir guardados, envíos o importaciones al reconectar o volver a la pestaña.

Los archivos ya aceptados y operaciones con resultado incierto se consultan por sus contratos existentes. No reconstruir una operación faltante ni cambiar su estado como efecto de un heartbeat o login.

## CRITERIOS DE ACEPTACIÓN

- CA01: cada ruta/modo del inventario tiene clasificación, responsable o exclusión justificada y escenario; no hay páginas declaradas cubiertas sólo por asociación de directorio.
- CA02: los cuatro módulos conservan acceso legítimo propio y relacionado; anonimato y segundo factor pendiente no adquieren una sesión operativa.
- CA03: contenedores y entradas superiores comprobadas usan el núcleo real de fase 1, con inicialización idempotente. Las páginas alojadas delegan incluso si comparten master; los contratos legacy pendientes conservan su significado.
- CA04: cierre de pestaña, logout explícito y cambio de usuario/empresa quedan diferenciados; no resucitan el contexto anterior ni comparten autoridad entre aplicaciones. Se conservan el cierre y las guardas de las ventanas dependientes del origen.
- CA05: lectura prolongada, bfcache y regreso de SII mantienen el trabajo cuando la sesión sigue válida; la pérdida real tiene aviso y retorno explícitos.
- CA06: red 0/503, 401, 403, sesión parcial y token SII quedan diferenciados. Ninguno provoca repetición automática de una operación de negocio.
- CA07: enlaces públicos, login, recuperación, descargas/impresión y visores públicos mantienen accesibilidad y respuesta correspondiente.
- CA08: Workflow, consulta documental y SII de fase 1 conservan sus pruebas y comportamiento. No se incorpora líder global, testigo, relevo ni otro endpoint de renovación.
- CA09: hay como máximo un temporizador periódico y una petición de control de sesión en curso por contenedor incorporado, sin renovaciones propias de sus iframes/modales. El tráfico nominal y las validaciones extra quedan medidos por contenedor, sin declarar deduplicación entre pestañas.
- CA10: cada entrada RUES o mixta tiene contrato de acceso y contexto documentados antes de incorporarla o excluirla. La entrada POST y sus parámetros opacos se conservan, sin imponer login nuevo ni fabricar una identidad operativa desde el navegador.

## PRUEBAS OBLIGATORIAS

La E2E es parte integral del mismo cambio: código, pruebas, validación autorizada y evidencia saneada forman una unidad de entrega. Reutilizar exclusivamente `tools/e2e`, autenticación, perfiles, validadores y utilidades existentes; no crear login, arnés, configuración ni .env paralelos. Leer `AGENTS.md` y `tools/e2e/AGENT-RUNBOOK.md` antes de autenticar; usar ambiente, cuentas y datos descartables expresamente autorizados. Mantener secretos efímeros y no imprimir ni persistir credenciales, cookies, tickets o cadenas de conexión. Las verificaciones de datos son sólo SELECT acotados y producen evidencia saneada.

Cubrir autorización, lectura sin mutación, operaciones autorizadas, concurrencia y regresión entre módulos. No habilitar flags/gates ni usuarios arbitrariamente. No cerrar sin validación autorizada: si un escenario requerido no se puede ejecutar, mantener bloqueo explícito y causa; mocks y simulaciones no sustituyen una E2E pendiente. No reutilizar un permiso de otro ambiente o cuenta para evitar ese límite.

Usar pruebas unitarias/contrato, comportamiento compilado y E2E en Chromium con escenarios autorizados. Reutilizar el arnés existente de login, 2FA, perfiles, sesión y módulos; no instalar otro repositorio de datos ni crear endpoints de autenticación de pruebas en producto.

| Escenario E2E | Precondición y recorrido | Verificación |
|---|---|---|
| G01 módulos | Entradas propias y relacionadas de Gestión, Docuarchi, Workflow y Radicación, con cuentas de prueba autorizadas. | Login/2FA legítimos y renovación compatible; IDs no intercambiables, sin falso 401 por relación opcional. |
| G02 cobertura | Una entrada de cada grupo incorporado, sus contenedores reales, página autónoma soportada y modo iframe/popup cuando exista. | Tabla ruta/modo con autenticación/contexto, responsable observado y exclusión justificada; páginas alojadas delegadas, sin instalar temporizador por directorio/master. |
| G03 estudio | Documento/formulario abierto sin teclado, con otra pestaña activa y vuelta al sistema. | Renovaciones y tiempo observado, mismo recurso, sin operaciones automáticas. |
| G04 ciclo de ventanas | Abrir el principal con páginas internas y un contenedor independiente de reportes; cerrar el principal dejando el otro abierto. Verificar aparte respuesta dependiente, suspensión y retorno bfcache. | Desaparecen los iframes del contenedor cerrado; el independiente conserva su ciclo ya activo sin relevo/testigo. La respuesta mantiene sus guardas/cierre. Regreso sin duplicados ni respuestas obsoletas; no afirmar operaciones autónomas no probadas. |
| G05 aislamiento/cierre | Cerrar sesión, reingresar/cambiar usuario o empresa en otra ventana. | Sin resurrección ni uso del contexto anterior; permisos revalidados antes de actuar. |
| G06 fallos | Red temporal, 503, permiso 403, autenticación 401, login HTML y contexto parcial por separado. | Mensaje/código correctos; no se acusa reinicio sin evidencia ni se repite un guardado. |
| G07 público/archivo | Login, recuperación, consulta y visor públicos, enlace compartido, exportación, impresión y descarga. | Mismo acceso legítimo y tipo de respuesta; sin temporizadores/HTML privados en archivos. |
| G08 regresión fase 1 | Workflow, consulta exacta/avanzada, visor PDF/TIF e importador SII. | Contratos y resultados conservados; operaciones recuperadas por consulta y sin duplicados. |
| G09 coste de renovación | Observar uno y dos contenedores con varios iframes/modales, sustitución UpdatePanel y petición pendiente; usar autorización de carga específica si se requiere ampliar el volumen. | Conteo nominal de aproximadamente N peticiones por minuto para N responsables, más validaciones inmediatas/reintentos identificados; cero ciclos propios de iframes, duplicados legacy y solapamiento del control dentro de cada contenedor. Medir esperas/duración sin mutación de negocio ni cambios de Session globales. |
| G10 entrada RUES | Preparar el recorrido POST autorizado con parámetros válidos proporcionados por la integración, sin imprimirlos ni persistirlos; comprobar modalidad superior/alojada y contrato real de acceso. | La integración conserva acceso, contexto y visualización. Sólo renueva por el contrato común si la identidad y la modalidad lo permiten; sin falso logout por ausencia de una relación opcional ni creación de identidad desde parámetros de cliente. Excluir justificadamente un modo incompatible, con evidencia y sin darlo por cubierto. |

Conservar estados/IDs y revisar auditoría de negocio antes/después cuando corresponda, sólo mediante consultas de control permitidas. Registrar capturas reales de la UI y distinguir tráfico real de dobles, reloj simulado de tiempo real, pruebas locales de producción y cuentas cubiertas de no cubiertas. Una E2E pendiente conserva su motivo; no se declara PASS por existir un script o video esperado.

Ejecutar la regresión existente pertinente de sesión, login/2FA, SII, consulta DOC-135 y módulos tocados. Compilar en salida aislada, registrar errores/advertencias y hashes; no sustituir la DLL activa sin autorización de actualización. Añadir tests que demuestren cada decisión nueva y las exclusiones públicas; no duplicar tests que sólo repiten el código.

## DOCUMENTACIÓN TÉCNICA

Actualizar documentación existente no archivada y enlazar el historial sin reescribir evidencia anterior. Registrar rutas faltantes en el diseño. Exigir compilación MSBuild aislada, comandos y resultados reales de esta fase; los builds de fase 1 sólo se reutilizan cuando su equivalencia de entradas está comprobada y declarada.

Mantener `Doc/Actualizacion/Sesion/Validacion/Fase02/` con inventario definitivo de cobertura, reglas por módulo, contratos conservados, estados/HTTP, resultados por escenario, conteos de renovación, diagnóstico seguro, rollout y rollback por grupo. La matriz debe señalar cada contenedor responsable, sus hijas delegadas, ventanas dependientes, cierre/retorno, contrato RUES y exclusiones públicas. Conservar el traspaso de fase 1 y diferenciar código fuente, runtime probado e instalación efectiva.

Actualizar el flujo técnico en texto con cajas, flechas y decisiones: contenedor superior → componente común de fase 1 → `refresh_session.ashx` → servicio común → respuesta → UI/continuación; representar iframes delegados, cierre de pestaña, logout explícito, dependencias del origen y contrato RUES separado cuando corresponda. Incluir clases y métodos reales, parámetros seguros, validaciones por módulo, permisos, códigos HTTP, caminos alternativos y límites finales. No inventar implementaciones, métricas ni un mecanismo de liderazgo que este diseño excluye.

El rollback revierte exclusivamente código/configuración de este cambio según su alcance aprobado; conserva auditoría, intenciones y documentos. No restaurar emisores de tickets en rutas de caducidad ni borrar registros como contingencia. Probar compatibilidad con las sesiones ya abiertas y consumidores todavía legacy.

## ENTREGABLE FINAL

Implementación incremental en la carpeta principal, inventario de cobertura con evidencia por ruta/modo, contratos de traspaso preservados, tests y compilación, E2E autorizadas y capturas, medición real de solicitudes, flujo técnico final, límites y plan de despliegue/reversión. Registrar sólo el alcance propio en Git y comprobar sincronización conforme a AGENTS.md. Publicación, fusión, cambios IIS y despliegue requieren estar dentro de la petición vigente; la creación de este prompt no los autoriza.

Si sólo se pidió crear o revisar este prompt, entregar documentación y no iniciar incorporación de código, pruebas autenticadas o publicación.
