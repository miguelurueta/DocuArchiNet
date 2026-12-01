## Why

Importación de carpetas: diagnóstico persistente de errores y resultados inciertos. Ver detalle funcional completo del ticket en la seccion Jira Details.

## What Changes

- Se genera automaticamente una propuesta OpenSpec basada en el issue DOC-131.
- Se formaliza una propuesta OpenSpec inicial derivada del ticket Jira.
- Se captura el resumen y la descripcion del ticket como punto de partida para refinement posterior.
- Se deja lista una base coherente para continuar con design, specs y tasks.

## Jira Details

> Pendiente de implementación. Prompt revisado con opsxj:prompt-review, perfil legacy-webforms-vb: 0 bloqueantes, 0 mayores, 0 menores y 1 aviso informativo. Revisión semántica local por Codex.
> Fuente: Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Prompts/02-diagnostico-persistente.md · SHA-256 del texto con saltos LF: 5f12c428bb341bc52aa429d1e904bab451f4f1887e90cd76867486f6001b0be5
> El documento adjunto conserva el prompt completo. Su publicación en Jira no ejecuta la implementación ni autoriza pruebas reales.
> Prompt completo
> # Prompt 02 — Diagnóstico persistente de importación
> 
> ## ROL ESPERADO
> 
> Actúa como arquitecto y desarrollador responsable de DocuArchiNet, con experiencia en ASP.NET WebForms, VB.NET, JavaScript y MySQL 5.1.
> 
> ## Objetivo
> 
> Permitir que el usuario consulte desde la interfaz un diagnóstico seguro y persistente de las operaciones de importación, incluso después de cerrar la ventana, recargar o iniciar otra sesión autorizada.
> 
> El criterio de producto es que los fallos observados no queden sin explicación visible. Cuando la causa exacta no pueda establecerse, muestra una clasificación explícita, el grado de certeza, una referencia investigable y el siguiente paso permitido por el servidor. No prometas identificar cualquier causa ni confundas una operación pendiente con un error demostrado.
> 
> Este documento describe trabajo pendiente. Su creación no equivale a implementar la función ni autoriza operaciones sobre datos reales.
> 
> ## Contexto y lectura inicial
> 
> Trabaja en `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, la [guía existente](../00-guia-ejecucion-prompts.md), los prompts [10](../10-prompt-coordinacion-recuperacion.md), [11](../11-prompt-seguimiento-operacion.md) y los contratos vigentes de `Diseno/`.
> 
> Verifica el estado del repositorio y conserva sus cambios locales. Las rutas de código citadas a continuación son relativas a su raíz.
> 
> El corte histórico `b8b78e22` dispone de mensajes públicos, códigos, incidencias, estado HTTP y referencias de operación. Parte del diagnóstico reside en memoria del cliente. Una consulta posterior puede informar que no incluye el error original. Ya existen recuperación de reservas, verificación de intentos y reanudación controlada; esta entrega debe integrarse con esas decisiones del servidor.
> 
> La validación histórica de 226 pruebas del cliente, harness .NET y compilación completa no acredita esta función nueva. Los identificadores del caso lote 62/archivo 4023/intento 7982 son referencias de investigación, no autorización ni datos fijos de producto o pruebas.
> 
> Inspecciona especialmente:
> 
> - `DiagnosticoOperacionImportacion` en `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb`.
> - Los coordinadores y el servicio de consulta de esa carpeta.
> - Los eventos, intentos y repositorios actuales de importación.
> - Los modelos, DTOs y entradas de `webservice/WebServiceImportacionCarpetas*`.
> - `ImportacionCarpetasApi.js`, `ImportacionCarpetas.js` e `ImportacionCarpetasVista.js`.
> - Las pruebas existentes de diagnóstico, pérdida de respuesta, autoridad y recuperación.
> 
> ## PRECONDICIONES DE RUTAS
> 
> Antes de implementar, inventariar los archivos exactos existentes y propuestos en `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md`: responsabilidad, consumidores, contratos afectados y estado existente/nuevo. Reutiliza los registros y puntos de captura actuales cuando cumplan las garantías requeridas; la tabla siguiente delimita responsabilidades y no impone crear otra arquitectura.
> 
> | Responsabilidad | Ubicación | Trabajo de esta entrega |
> |---|---|---|
> | Modelos y puertos | `Modelo/ProduccionDocumental/ImportacionCarpetas/` | Diagnóstico, certeza y referencias de correlación. |
> | DTOs | `DTOs/ProduccionDocumental/ImportacionCarpetas/` | Proyección pública autorizada, paginación y compatibilidad. |
> | Servicio | `Services/ProduccionDocumental/ImportacionCarpetas/` | Clasificación, captura y consulta coherente con el resultado documental. |
> | Repositorios | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/` | Persistencia y lecturas acotadas de diagnósticos e historial. |
> | Entrada y vista | `webservice/WebServiceImportacionCarpetas.asmx.vb`, `Gestion/WebFormProducionDocumental.aspx` y `js/gestion/ImportacionCarpetas/` | Consulta ASMX y presentación en la ventana existente. |
> | Validación | `tests/` y `tools/e2e/` | Ampliación de suites, fixtures y recorridos existentes. |
> 
> Registrar explícitamente los archivos nuevos que lo requieran en `GestionDocumental-Docuarchi.net.vbproj`, con el tipo Compile/Content apropiado. Comprobar que su inclusión y sus referencias conservan la compilación y la composición de la aplicación.
> 
> ## Diseño e implementación
> 
> 1. Documenta primero el modelo de diagnóstico, responsables de captura y consulta, contratos, rutas, persistencia, límites y compatibilidad. Después implementa el alcance definido.
> 2. Evalúa los eventos y estructuras existentes antes de añadir persistencia. Vincula el diagnóstico a lote, recurso, fase, operación e intento cuando este exista. Registra fecha, código público, causa legible, certeza del resultado y referencia de correlación técnica. Distingue el estado observado del estado vigente.
> 3. Distingue rechazo conocido, fallo técnico, espera, comunicación interrumpida y resultado incierto. Una respuesta perdida no prueba que el servidor haya fallado ni que el documento no se haya guardado. No inventes un intento cuando la solicitud no llegó a reservarlo.
> 4. Conserva el diagnóstico original y relaciona las consultas y recuperaciones posteriores. Una lectura correcta no debe borrar el error histórico ni mantener una incertidumbre que una nueva evidencia ya resolvió.
> 5. Publica únicamente campos controlados. Usa mensajes y clasificaciones seguras; mantén secretos, conexiones, SQL, rutas internas y mensajes privados fuera de respuestas y registros públicos. Vincula los detalles técnicos privados mediante una referencia apropiada.
> 6. Un fallo del propio registro diagnóstico debe preservar el resultado de negocio. Nunca conviertas un documento confirmado en fallo, repitas un escritor, liberes una reserva ni cambies auditoría documental para compensar un error de diagnóstico. Si no fue posible conservar el detalle, informa esa limitación sin inventar una causa.
> 7. Diseña la captura teniendo en cuenta excepciones y rollback de la operación principal: no afirmes persistencia si el registro se perdió junto con la transacción. La solución debe mantener la separación entre diagnóstico y certeza del efecto documental.
> 8. Implementa consultas autorizadas, acotadas y paginadas. Revalida usuario, empresa, lote, destino y permisos; los identificadores de correlación no son credenciales. La consulta no ejecuta almacenamiento, recuperación ni reanudación.
> 9. Integra el diagnóstico en la ventana moderna existente. Muestra el recurso y fase afectados, qué se sabe, qué sigue sin confirmación y las acciones vigentes del servidor. Para una causa desconocida, ofrece una clasificación como «Error no clasificado» y su referencia, cuando exista evidencia de un fallo.
> 10. Conserva la compatibilidad con históricos sin diagnóstico y clientes anteriores. Define límites de tamaño, frecuencia y retención conforme a las políticas existentes; evita consultas o registros ilimitados durante la coordinación de lotes grandes.
> 
> ## RESTRICCIONES CRÍTICAS
> 
> - Esta entrega añade observabilidad y consulta. Los controles vigentes siguen siendo responsables de corregir, verificar, recuperar, guardar y reanudar.
> - Coordina el contrato con el [prompt 01](01-corregir-nombre-recibido.md), manteniendo independientes sus implementaciones cuando sea posible.
> - Mantén WebForms, .NET Framework 4.6.1, ASMX/ASHX, las fronteras existentes y la experiencia moderna oficial.
> - Si necesitas esquema adicional, entrega SQL manual compatible con MySQL 5.1, con precondiciones, repetición y recuperación de DDL parcial. Su ejecución requiere autorización específica. No presupongas JSON nativo ni otras capacidades de versiones posteriores.
> - Las consultas de control serán exclusivamente `SELECT`. Conserva evidencias de ejecución y secretos en ubicaciones locales excluidas de Git.
> 
> ## CRITERIOS DE ACEPTACIÓN
> 
> El comportamiento esperado debe verificarse con una secuencia funcional documentada:
> 
> 1. Cuando una operación observada falla, la captura conserva su código público, recurso, fase y referencia, así como el grado de certeza y el intento si llegó a existir.
> 2. Un usuario autorizado cierra, recarga o inicia otra sesión y recupera el diagnóstico persistido del mismo recurso. Los históricos sin detalle muestran esa ausencia sin inventar la causa.
> 3. Una consulta posterior presenta el estado vigente y conserva el contexto histórico. Si confirma el guardado, la interfaz lo informa como confirmado; el error anterior no habilita otro almacenamiento.
> 4. Una respuesta perdida o una reserva pendiente se muestran con su incertidumbre real. La señal `escritorVivo` puede incluir RESERVADO y no demuestra ejecución física ni permite diagnosticar un fallo por antigüedad.
> 5. Los intentos de consultar recursos de otra empresa o de un usuario sin permiso se deniegan, y los datos públicos excluyen mensajes privados, credenciales y detalles de conexión.
> 6. Si falla el registro diagnóstico o se revierte la operación principal, la respuesta conserva la certeza disponible del negocio, el siguiente paso permitido y una limitación explícita cuando no hay detalle recuperable. El registro diagnóstico no vuelve a ejecutar el escritor ni convierte un guardado confirmado en fallo.
> 
> ## PRUEBAS OBLIGATORIAS
> 
> Reutiliza las suites existentes y añade pruebas significativas para:
> 
> - Recuperar el mismo diagnóstico después de cerrar, recargar e iniciar una sesión autorizada.
> - Errores conocidos, fallos no clasificados y operaciones pendientes sin evidencia de error.
> - Respuesta perdida con guardado posteriormente confirmado y con resultado todavía incierto.
> - Rechazo previo a reservar, sin fabricar referencias de intento.
> - Fallo del almacenamiento del diagnóstico y rollback de la operación principal.
> - Permisos revocados, empresa ajena, referencias manipuladas y consultas concurrentes.
> - Diagnósticos extensos, datos privados, paginación y lotes grandes.
> - Cambio posterior de estado y conservación del contexto histórico sin habilitar acciones obsoletas.
> - Ausencia de reintentos, documentos duplicados o cambios de negocio por consultar.
> - Compatibilidad con registros históricos y los recorridos actuales de importación, pausa y recuperación.
> 
> ### E2E integrada al cambio y criterio de cierre
> 
> La E2E es parte integral del mismo cambio funcional: código, pruebas locales, validación real autorizada y evidencia saneada forman su unidad de entrega y criterio de cierre. Reutiliza exclusivamente la infraestructura existente de `tools/e2e/`: autenticación, configuración, validadores, utilidades y evidencias. No crear login, arnés, proyecto Playwright, configuración ni `.env` paralelos; amplía los fixtures existentes.
> 
> Antes de autenticar, lee `AGENTS.md` y `tools/e2e/AGENT-RUNBOOK.md`, confirma el ambiente, las cuentas y los datos descartables expresamente autorizados. No reutilices ventanas consumidas ni recursos históricos como datos descartables. La autorización de esta revisión documental no autoriza esa ejecución futura.
> 
> Usa secretos efímeros. No exponer, imprimir ni persistir credenciales, cookies, tokens o cadenas de conexión. Los controles previos y posteriores serán solo SELECT, acotados al alcance autorizado; conserva evidencia saneada en ubicaciones excluidas de Git.
> 
> Define y ejecuta, dentro de la autorización disponible:
> 
> - E2E-D01: operación expresamente autorizada con fallo controlado, seguida de cierre, recarga y consulta del mismo diagnóstico por el usuario autorizado.
> - E2E-D02: autorización y lectura sin mutación; denegar una cuenta/empresa ajena y comprobar que consultar no cambia archivos, intentos ni documentos.
> - E2E-D03: escrituras autorizadas y respuesta perdida, con consulta posterior que distingue guardado confirmado de resultado incierto sin duplicar efectos.
> - E2E-D04: concurrencia de consultas y registro de errores, tamaño/paginación e historial; comprobar correlación y ausencia de divulgación entre recursos.
> - E2E-D05: regresión de lectura de históricos sin diagnóstico, recuperación de reservas y presentación de resultados confirmados.
> 
> Los fallos internos del propio registrador y la interacción con rollback se verifican además con pruebas locales deterministas. Una inyección de fallos en ambiente real requiere su autorización específica y mecanismos existentes; no alteres el ambiente para forzarla fuera de esa ventana.
> 
> Respeta los gates y controles de seguridad existentes, sin habilitar arbitrariamente flags, usuarios o grupos ni introducir mecanismos de activación de la experiencia moderna. No cerrar la aceptación operativa sin validación autorizada. Si falta autorización o una dependencia, registra el bloqueo explícito de la E2E y lo pendiente: los mocks y simulaciones locales no sustituyen esa evidencia ni permiten fabricar éxito real.
> 
> Ejecuta y registra las pruebas de cliente y harness .NET pertinentes y una compilación MSBuild de `GestionDocumental-Docuarchi.net.vbproj` según el impacto. Conserva comandos, versiones de código, resultados, errores/advertencias y ubicación de los logs, distinguiendo las comprobaciones locales de la E2E real.
> 
> ## DOCUMENTACIÓN TÉCNICA
> 
> Ubica y actualiza la documentación existente de esta capacidad en `Diseno/` y `Validacion/`; si falta una ruta necesaria, documenta su ausencia y la ubicación propuesta. Describe el flujo paso a paso de captura, persistencia, rollback, respuesta, recarga y consulta posterior, sus request/response y sus fronteras con las operaciones documentales.
> 
> Incluye una tabla de funciones creadas o modificadas con Función, Ruta, Ubicación, Parámetros y Responsabilidad/retorno. Documenta catálogo de códigos públicos, certeza, correlación con registros técnicos, paginación, retención y compatibilidad con históricos y clientes anteriores.
> 
> ## ENTREGABLE FINAL
> 
> Entrega el diseño, tareas concretas, contratos, migración si aplica, implementación, evidencia de pruebas, limitaciones y pasos de consulta desde la interfaz. Identifica qué fallos se capturan y cuáles permanecen sin causa exacta o sin persistencia disponible.
> 
> Registra los cambios verificados en Git y comunica su sincronización con el remoto. Prepara cualquier activación como un resultado concreto y verificable antes de solicitar su aprobación.

## Jira Metadata

- Tipo: Tarea
- Prioridad: Medium
- Labels: importacion-carpetas, opsxj-prompt-review-pass, prompt-02-diagnostico-persistente

## Capabilities

### New Capabilities
- `importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos`: Capacidad derivada del ticket Jira para continuar el refinamiento funcional en OpenSpec.

### Modified Capabilities
- 

## Impact

- Nueva propuesta inicial en `openspec/changes/<changeName>/proposal.md`.
- Impacto funcional pendiente de refinamiento en los siguientes artefactos OpenSpec.

## Perfil tecnologico

- Perfil de revision: legacy-webforms-vb (v1).
- Alcance: ASP.NET Web Forms, code-behind VB.NET/C# y JavaScript gradual.
- Este perfil orienta la revision tecnica; no reemplaza los requisitos funcionales ni arquitectonicos del ticket.
