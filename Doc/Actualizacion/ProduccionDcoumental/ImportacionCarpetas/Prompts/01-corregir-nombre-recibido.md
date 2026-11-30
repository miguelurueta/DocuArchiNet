# Prompt 01 — Corregir el nombre de un archivo recibido

Actúa como arquitecto y desarrollador responsable de DocuArchiNet, con experiencia en ASP.NET WebForms, VB.NET, JavaScript y MySQL 5.1.

## Objetivo

Implementar una corrección manual, auditable y segura del nombre de almacenamiento de un PDF ya recibido. El usuario debe resolver el problema desde la interfaz, conservar el mismo archivo y lote, y continuar sin duplicar documentos ni volver a importar la carpeta.

Este documento describe trabajo pendiente. Su creación no equivale a implementar la función ni autoriza operaciones sobre datos reales.

## Contexto y lectura inicial

Trabaja en `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, la [guía existente](../00-guia-ejecucion-prompts.md), los prompts [09](../09-prompt-almacenamiento-incorporacion.md), [10](../10-prompt-coordinacion-recuperacion.md), [11](../11-prompt-seguimiento-operacion.md) y los contratos vigentes de `Diseno/`.

Verifica el estado del repositorio y conserva los cambios existentes en la carpeta principal. Las rutas de código citadas a continuación son relativas a la raíz del repositorio.

El corte histórico `b8b78e22` ya incorpora recuperación de reservas sin inicio, conservación de la detención, validación del nombre antes de reservar y corrección de la vista al cambiar filtros. La validación registrada en ese corte fue de 226 pruebas del cliente, harness .NET y compilación completa; no acredita esta función nueva.

El caso investigado fue el lote 62, archivo 4023, intento 7982 y expediente 704. El nombre recibido contenía una comilla. Renombrar el PDF en Windows no actualiza el nombre del lote. Una carga individual tampoco resuelve automáticamente su registro de importación. Estos identificadores son referencias históricas: no presupongas su estado vigente ni los uses como datos fijos de producto o de pruebas.

Inspecciona especialmente:

- `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb`.
- Los adaptadores de almacenamiento y verificación de esa misma carpeta.
- `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb` y sus componentes de reconciliación.
- Los repositorios de recepción, control, reconciliación y consolidación.
- Los modelos, DTOs y entradas de `webservice/WebServiceImportacionCarpetas*`.
- `js/gestion/ImportacionCarpetas/` y sus pruebas existentes.

## Diseño e implementación

1. Documenta primero estados permitidos, contratos, archivos afectados, persistencia y consecuencias sobre los consumidores actuales. Después implementa el alcance definido; reutiliza los mecanismos existentes que satisfagan sus garantías.
2. Evalúa una corrección versionada separada del nombre original. Conserva el plan confirmado, inventario, nombres y rutas originales, hashes del contenido, bytes, valores históricos y evidencias previas. Una corrección debe quedar vinculada al archivo, actor, empresa, revisión y motivo.
3. Autoriza en servidor la consulta y la modificación. Revalida sesión, propietario, empresa, destino, expediente y revisiones dentro de la coordinación transaccional existente. El botón no constituye autorización.
4. Permite corregir únicamente antes del almacenamiento, sin intento activo y con evidencia suficiente de ausencia de un efecto documental incompatible. Una reserva pendiente debe pasar primero por la recuperación existente. Un resultado incierto o un documento confirmado requiere su tratamiento vigente, no un cambio de nombre.
5. Define el nombre efectivo y vincúlalo a las nuevas reclamaciones y evidencias. Aplica coherentemente su validación en preflight, copia de trabajo, almacenamiento, inventario, incorporación, comprobación y recuperación. Conserva la comprobación de los bytes del original retenido.
6. Analiza los índices y la tipología derivados del nombre. Explicita cuáles permanecen históricos y cuáles requieren una corrección y revalidación autorizadas. Evita sustituciones silenciosas de valores fijados o de procedencia.
7. Valida nombres, extensión, representación, capacidad del destino y posibles colisiones. Mantén las restricciones actuales sobre comillas; admitirlas exige revisar y parametrizar toda la ruta afectada y queda fuera de esta entrega.
8. Protege correcciones simultáneas, solicitudes repetidas, revisiones obsoletas y respuestas perdidas. Una reclamación debe utilizar una versión concreta de la corrección. Conserva la auditoría de cada cambio y evita efectos duplicados.
9. Añade la acción a la ventana moderna existente, con explicación del nombre original y del corregido. Corregir no almacena ni reanuda el lote. Conserva la detención y los controles actuales de continuación explícita.
10. Cuando se confirme el guardado, actualiza el mismo registro del archivo y permite consolidar el lote con sus totales originales. Una carga externa sin vínculo no debe presentarse como reparación de ese registro.

## Compatibilidad y límites

- Mantén WebForms, .NET Framework 4.6.1, ASMX/ASHX y las fronteras existentes. Conserva los contratos históricos y la experiencia moderna oficial.
- No ejecutes una edición directa de la base operativa como reparación del caso. Las consultas de control serán exclusivamente `SELECT`.
- Si necesitas esquema adicional, entrega SQL manual compatible con MySQL 5.1, con precondiciones, repetición y recuperación de DDL parcial. Su ejecución requiere autorización específica; no presupongas JSON nativo ni otras capacidades de versiones posteriores.
- Conserva secretos, staging y evidencias de ejecución en ubicaciones locales excluidas de Git.

## Aceptación y pruebas

Reutiliza los fixtures y suites existentes. Añade pruebas significativas para:

- Corrección válida de un archivo recibido y rechazo de nombres incompatibles.
- Permisos, empresa o destino ajenos, sesión vencida y revisiones obsoletas.
- Reserva activa, resultado incierto y documento ya confirmado.
- Dos correcciones simultáneas, doble clic, respuesta perdida y reapertura.
- Lote detenido, filtros activos y persistencia de la corrección tras recargar.
- Conservación del original, contenido, expediente, inventario y evidencias.
- Reglas derivadas del nombre y uso consistente del nombre efectivo.
- Guardado de un único documento, resolución del mismo archivo y ausencia de reanudación automática al corregir.
- Compatibilidad de lotes sin corrección y de los recorridos existentes de importación, pausa y recuperación.

Una E2E real requiere leer el runbook aplicable y contar con autorización vigente y específica para ambiente, cuentas y efectos. No reutilices ventanas consumidas. Distingue pruebas simuladas de integración real.

## Entrega

Entrega el diseño, tareas concretas, contratos, migración si aplica, implementación, evidencia de pruebas, limitaciones y pasos de uso desde la interfaz. Registra los cambios verificados en Git y comunica su sincronización con el remoto. Prepara cualquier activación como un resultado concreto y verificable antes de solicitar su aprobación.

El diagnóstico persistente general se desarrolla en el [prompt 02](02-diagnostico-persistente.md); coordina sus contratos sin convertirlo en una dependencia innecesaria de esta corrección.
