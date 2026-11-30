# Prompt 02 — Diagnóstico persistente de importación

Actúa como arquitecto y desarrollador responsable de DocuArchiNet, con experiencia en ASP.NET WebForms, VB.NET, JavaScript y MySQL 5.1.

## Objetivo

Permitir que el usuario consulte desde la interfaz un diagnóstico seguro y persistente de las operaciones de importación, incluso después de cerrar la ventana, recargar o iniciar otra sesión autorizada.

El criterio de producto es que los fallos observados no queden sin explicación visible. Cuando la causa exacta no pueda establecerse, muestra una clasificación explícita, el grado de certeza, una referencia investigable y el siguiente paso permitido por el servidor. No prometas identificar cualquier causa ni confundas una operación pendiente con un error demostrado.

Este documento describe trabajo pendiente. Su creación no equivale a implementar la función ni autoriza operaciones sobre datos reales.

## Contexto y lectura inicial

Trabaja en `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, la [guía existente](../00-guia-ejecucion-prompts.md), los prompts [10](../10-prompt-coordinacion-recuperacion.md), [11](../11-prompt-seguimiento-operacion.md) y los contratos vigentes de `Diseno/`.

Verifica el estado del repositorio y conserva sus cambios locales. Las rutas de código citadas a continuación son relativas a su raíz.

El corte histórico `b8b78e22` dispone de mensajes públicos, códigos, incidencias, estado HTTP y referencias de operación. Parte del diagnóstico reside en memoria del cliente. Una consulta posterior puede informar que no incluye el error original. Ya existen recuperación de reservas, verificación de intentos y reanudación controlada; esta entrega debe integrarse con esas decisiones del servidor.

La validación histórica de 226 pruebas del cliente, harness .NET y compilación completa no acredita esta función nueva. Los identificadores del caso lote 62/archivo 4023/intento 7982 son referencias de investigación, no autorización ni datos fijos de producto o pruebas.

Inspecciona especialmente:

- `DiagnosticoOperacionImportacion` en `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb`.
- Los coordinadores y el servicio de consulta de esa carpeta.
- Los eventos, intentos y repositorios actuales de importación.
- Los modelos, DTOs y entradas de `webservice/WebServiceImportacionCarpetas*`.
- `ImportacionCarpetasApi.js`, `ImportacionCarpetas.js` e `ImportacionCarpetasVista.js`.
- Las pruebas existentes de diagnóstico, pérdida de respuesta, autoridad y recuperación.

## Diseño e implementación

1. Documenta primero el modelo de diagnóstico, responsables de captura y consulta, contratos, rutas, persistencia, límites y compatibilidad. Después implementa el alcance definido.
2. Evalúa los eventos y estructuras existentes antes de añadir persistencia. Vincula el diagnóstico a lote, recurso, fase, operación e intento cuando este exista. Registra fecha, código público, causa legible, certeza del resultado y referencia de correlación técnica. Distingue el estado observado del estado vigente.
3. Distingue rechazo conocido, fallo técnico, espera, comunicación interrumpida y resultado incierto. Una respuesta perdida no prueba que el servidor haya fallado ni que el documento no se haya guardado. No inventes un intento cuando la solicitud no llegó a reservarlo.
4. Conserva el diagnóstico original y relaciona las consultas y recuperaciones posteriores. Una lectura correcta no debe borrar el error histórico ni mantener una incertidumbre que una nueva evidencia ya resolvió.
5. Publica únicamente campos controlados. Usa mensajes y clasificaciones seguras; mantén secretos, conexiones, SQL, rutas internas y mensajes privados fuera de respuestas y registros públicos. Vincula los detalles técnicos privados mediante una referencia apropiada.
6. Un fallo del propio registro diagnóstico debe preservar el resultado de negocio. Nunca conviertas un documento confirmado en fallo, repitas un escritor, liberes una reserva ni cambies auditoría documental para compensar un error de diagnóstico. Si no fue posible conservar el detalle, informa esa limitación sin inventar una causa.
7. Diseña la captura teniendo en cuenta excepciones y rollback de la operación principal: no afirmes persistencia si el registro se perdió junto con la transacción. La solución debe mantener la separación entre diagnóstico y certeza del efecto documental.
8. Implementa consultas autorizadas, acotadas y paginadas. Revalida usuario, empresa, lote, destino y permisos; los identificadores de correlación no son credenciales. La consulta no ejecuta almacenamiento, recuperación ni reanudación.
9. Integra el diagnóstico en la ventana moderna existente. Muestra el recurso y fase afectados, qué se sabe, qué sigue sin confirmación y las acciones vigentes del servidor. Para una causa desconocida, ofrece una clasificación como «Error no clasificado» y su referencia, cuando exista evidencia de un fallo.
10. Conserva la compatibilidad con históricos sin diagnóstico y clientes anteriores. Define límites de tamaño, frecuencia y retención conforme a las políticas existentes; evita consultas o registros ilimitados durante la coordinación de lotes grandes.

## Alcance y límites

- Esta entrega añade observabilidad y consulta. Los controles vigentes siguen siendo responsables de corregir, verificar, recuperar, guardar y reanudar.
- Coordina el contrato con el [prompt 01](01-corregir-nombre-recibido.md), manteniendo independientes sus implementaciones cuando sea posible.
- Mantén WebForms, .NET Framework 4.6.1, ASMX/ASHX, las fronteras existentes y la experiencia moderna oficial.
- Si necesitas esquema adicional, entrega SQL manual compatible con MySQL 5.1, con precondiciones, repetición y recuperación de DDL parcial. Su ejecución requiere autorización específica. No presupongas JSON nativo ni otras capacidades de versiones posteriores.
- Las consultas de control serán exclusivamente `SELECT`. Conserva evidencias de ejecución y secretos en ubicaciones locales excluidas de Git.

## Aceptación y pruebas

Reutiliza las suites existentes y añade pruebas significativas para:

- Recuperar el mismo diagnóstico después de cerrar, recargar e iniciar una sesión autorizada.
- Errores conocidos, fallos no clasificados y operaciones pendientes sin evidencia de error.
- Respuesta perdida con guardado posteriormente confirmado y con resultado todavía incierto.
- Rechazo previo a reservar, sin fabricar referencias de intento.
- Fallo del almacenamiento del diagnóstico y rollback de la operación principal.
- Permisos revocados, empresa ajena, referencias manipuladas y consultas concurrentes.
- Diagnósticos extensos, datos privados, paginación y lotes grandes.
- Cambio posterior de estado y conservación del contexto histórico sin habilitar acciones obsoletas.
- Ausencia de reintentos, documentos duplicados o cambios de negocio por consultar.
- Compatibilidad con registros históricos y los recorridos actuales de importación, pausa y recuperación.

Una E2E real requiere leer el runbook aplicable y contar con autorización vigente y específica para ambiente, cuentas y efectos. No reutilices ventanas consumidas. Distingue pruebas simuladas de integración real.

## Entrega

Entrega el diseño, tareas concretas, contratos, migración si aplica, implementación, evidencia de pruebas, limitaciones y pasos de consulta desde la interfaz. Identifica qué fallos se capturan y cuáles permanecen sin causa exacta o sin persistencia disponible.

Registra los cambios verificados en Git y comunica su sincronización con el remoto. Prepara cualquier activación como un resultado concreto y verificable antes de solicitar su aprobación.
