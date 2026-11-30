## Why

Importación de carpetas: corregir el nombre de un PDF recibido en el mismo lote. Ver detalle funcional completo del ticket en la seccion Jira Details.

## What Changes

- Se genera automaticamente una propuesta OpenSpec basada en el issue DOC-130.
- Se formaliza una propuesta OpenSpec inicial derivada del ticket Jira.
- Se captura el resumen y la descripcion del ticket como punto de partida para refinement posterior.
- Se deja lista una base coherente para continuar con design, specs y tasks.

## Jira Details

> Pendiente de implementación. Prompt revisado con opsxj:prompt-review, perfil legacy-webforms-vb: 0 bloqueantes, 0 mayores, 0 menores y 1 aviso informativo. Revisión semántica local por Codex.
> Fuente: Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Prompts/01-corregir-nombre-recibido.md · SHA-256 del texto con saltos LF: ebb3119dbe0d76ec5a5d7d9b87961414403a1d9ee305ab92cb0f48f85ee6a199
> El documento adjunto conserva el prompt completo. Su publicación en Jira no ejecuta la implementación ni autoriza pruebas reales.
> Prompt completo
> # Prompt 01 — Corregir el nombre de un archivo recibido
> 
> ## ROL ESPERADO
> 
> Actúa como arquitecto y desarrollador responsable de DocuArchiNet, con experiencia en ASP.NET WebForms, VB.NET, JavaScript y MySQL 5.1.
> 
> ## Objetivo
> 
> Implementar una corrección manual, auditable y segura del nombre de almacenamiento de un PDF ya recibido. El usuario debe resolver el problema desde la interfaz, conservar el mismo archivo y lote, y continuar sin duplicar documentos ni volver a importar la carpeta.
> 
> Este documento describe trabajo pendiente. Su creación no equivale a implementar la función ni autoriza operaciones sobre datos reales.
> 
> ## Contexto y lectura inicial
> 
> Trabaja en `D:\imagenesda\DocuachiNet\DocuArchiNet`. Lee `AGENTS.md`, la [guía existente](../00-guia-ejecucion-prompts.md), los prompts [09](../09-prompt-almacenamiento-incorporacion.md), [10](../10-prompt-coordinacion-recuperacion.md), [11](../11-prompt-seguimiento-operacion.md) y los contratos vigentes de `Diseno/`.
> 
> Verifica el estado del repositorio y conserva los cambios existentes en la carpeta principal. Las rutas de código citadas a continuación son relativas a la raíz del repositorio.
> 
> El corte histórico `b8b78e22` ya incorpora recuperación de reservas sin inicio, conservación de la detención, validación del nombre antes de reservar y corrección de la vista al cambiar filtros. La validación registrada en ese corte fue de 226 pruebas del cliente, harness .NET y compilación completa; no acredita esta función nueva.
> 
> La corrección posterior `8dea91d9` permite solicitar la comprobación de una reserva aunque el servidor informe `escritorVivo=true`: esa señal también incluye reservas sin inicio. Conserva la comprobación transaccional del diario en el servidor. Los fixtures deben reproducir los indicadores reales y distinguir solicitar una comprobación de autorizar un nuevo guardado.
> 
> El caso investigado fue el lote 62, archivo 4023, intento 7982 y expediente 704. El nombre recibido contenía una comilla. Renombrar el PDF en Windows no actualiza el nombre del lote. Una carga individual tampoco resuelve automáticamente su registro de importación. Estos identificadores son referencias históricas: no presupongas su estado vigente ni los uses como datos fijos de producto o de pruebas.
> 
> Inspecciona especialmente:
> 
> - `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb`.
> - Los adaptadores de almacenamiento y verificación de esa misma carpeta.
> - `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb` y sus componentes de reconciliación.
> - Los repositorios de recepción, control, reconciliación y consolidación.
> - Los modelos, DTOs y entradas de `webservice/WebServiceImportacionCarpetas*`.
> - `js/gestion/ImportacionCarpetas/` y sus pruebas existentes.
> 
> ## PRECONDICIONES DE RUTAS
> 
> Antes de implementar, inventariar los archivos exactos existentes y propuestos en `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md`: responsabilidad, consumidores, contratos afectados y estado existente/nuevo. El inventario debe concretar los nombres que ahora son propuestas, sin crear capas vacías.
> 
> | Responsabilidad | Ubicación | Trabajo de esta entrega |
> |---|---|---|
> | Modelos y puertos | `Modelo/ProduccionDocumental/ImportacionCarpetas/` | Corrección versionada y vínculo con archivo, original y reclamación. |
> | DTOs | `DTOs/ProduccionDocumental/ImportacionCarpetas/` | Consulta y solicitud autorizada de corrección, revisiones y errores públicos. |
> | Servicio | `Services/ProduccionDocumental/ImportacionCarpetas/` | Elegibilidad y aplicación de la corrección bajo las reglas del lote. |
> | Repositorios | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/` | Persistencia, concurrencia, idempotencia y auditoría. |
> | Adaptadores | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/` | Nombre efectivo en copia de trabajo, almacenamiento y comprobación. |
> | Entrada y vista | `webservice/WebServiceImportacionCarpetas.asmx.vb`, `Gestion/WebFormProducionDocumental.aspx` y `js/gestion/ImportacionCarpetas/` | Operación ASMX y acción en la ventana existente. |
> | Validación | `tests/` y `tools/e2e/` | Ampliación de suites, fixtures y recorridos existentes. |
> 
> Registrar explícitamente los archivos nuevos que lo requieran en `GestionDocumental-Docuarchi.net.vbproj`, con el tipo Compile/Content apropiado. Comprobar que su inclusión y sus referencias conservan la compilación y la composición de la aplicación.
> 
> ## Diseño e implementación
> 
> 1. Documenta primero estados permitidos, contratos, archivos afectados, persistencia y consecuencias sobre los consumidores actuales. Después implementa el alcance definido; reutiliza los mecanismos existentes que satisfagan sus garantías.
> 2. Evalúa una corrección versionada separada del nombre original. Conserva el plan confirmado, inventario, nombres y rutas originales, hashes del contenido, bytes, valores históricos y evidencias previas. Una corrección debe quedar vinculada al archivo, actor, empresa, revisión y motivo.
> 3. Autoriza en servidor la consulta y la modificación. Revalida sesión, propietario, empresa, destino, expediente y revisiones dentro de la coordinación transaccional existente. El botón no constituye autorización.
> 4. Permite corregir únicamente antes del almacenamiento, sin intento activo y con evidencia suficiente de ausencia de un efecto documental incompatible. Una reserva pendiente debe pasar primero por la recuperación existente. Un resultado incierto o un documento confirmado requiere su tratamiento vigente, no un cambio de nombre.
> 5. Define el nombre efectivo y vincúlalo a las nuevas reclamaciones y evidencias. Aplica coherentemente su validación en preflight, copia de trabajo, almacenamiento, inventario, incorporación, comprobación y recuperación. Conserva la comprobación de los bytes del original retenido.
> 6. Analiza los índices y la tipología derivados del nombre. Explicita cuáles permanecen históricos y cuáles requieren una corrección y revalidación autorizadas. Evita sustituciones silenciosas de valores fijados o de procedencia.
> 7. Valida nombres, extensión, representación, capacidad del destino y posibles colisiones. Mantén las restricciones actuales sobre comillas; admitirlas exige revisar y parametrizar toda la ruta afectada y queda fuera de esta entrega.
> 8. Protege correcciones simultáneas, solicitudes repetidas, revisiones obsoletas y respuestas perdidas. Una reclamación debe utilizar una versión concreta de la corrección. Conserva la auditoría de cada cambio y evita efectos duplicados.
> 9. Añade la acción a la ventana moderna existente, con explicación del nombre original y del corregido. Corregir no almacena ni reanuda el lote. Conserva la detención y los controles actuales de continuación explícita.
> 10. Cuando se confirme el guardado, actualiza el mismo registro del archivo y permite consolidar el lote con sus totales originales. Una carga externa sin vínculo no debe presentarse como reparación de ese registro.
> 
> ## RESTRICCIONES CRÍTICAS
> 
> - Mantén WebForms, .NET Framework 4.6.1, ASMX/ASHX y las fronteras existentes. Conserva los contratos históricos y la experiencia moderna oficial.
> - No ejecutes una edición directa de la base operativa como reparación del caso. Las consultas de control serán exclusivamente `SELECT`.
> - Si necesitas esquema adicional, entrega SQL manual compatible con MySQL 5.1, con precondiciones, repetición y recuperación de DDL parcial. Su ejecución requiere autorización específica; no presupongas JSON nativo ni otras capacidades de versiones posteriores.
> - Conserva secretos, staging y evidencias de ejecución en ubicaciones locales excluidas de Git.
> - La corrección de nombre conserva los bytes del PDF recibido. Eliminarlo o reemplazar su contenido son capacidades fuera de esta entrega y requieren contratos y criterios propios.
> 
> ## CRITERIOS DE ACEPTACIÓN
> 
> El comportamiento esperado debe verificarse en el mismo registro del lote:
> 
> 1. Un usuario autorizado consulta un PDF recibido, sin almacenamiento ni intento activo, y ve el nombre original y la opción de corrección.
> 2. Una corrección válida queda persistida una sola vez, con revisión y auditoría. Recargar conserva el nombre efectivo y el original histórico; contenido, inventario y expediente permanecen vinculados a sus identidades previas.
> 3. Un nombre inválido, conflicto de revisión, intento activo o permiso revocado devuelve un rechazo legible sin modificar la corrección vigente ni iniciar efectos documentales.
> 4. Una reserva sin inicio se recupera con el control existente antes de corregir. La comprobación consulta el diario; el tiempo transcurrido o la señal `escritorVivo` no prueban por sí solos que el escritor haya terminado.
> 5. Corregir conserva la detención. Cuando el servidor permita continuar, la interfaz ofrece la acción existente apropiada: Reanudar importación para un lote detenido o Continuar importación para uno pausado. La corrección por sí misma no inicia esas acciones.
> 6. Tras el guardado autorizado, recepción, almacenamiento, inventario, incorporación y verificación concuerdan con el original y su corrección. El archivo del mismo lote queda resuelto y sus totales se consolidan sin documentos duplicados ni reducción del inventario.
> 
> ## PRUEBAS OBLIGATORIAS
> 
> Reutiliza los fixtures y suites existentes. Añade pruebas significativas para:
> 
> - Corrección válida de un archivo recibido y rechazo de nombres incompatibles.
> - Permisos, empresa o destino ajenos, sesión vencida y revisiones obsoletas.
> - Reserva activa, resultado incierto y documento ya confirmado.
> - Dos correcciones simultáneas, doble clic, respuesta perdida y reapertura.
> - Lote detenido, filtros activos y persistencia de la corrección tras recargar.
> - Conservación del original, contenido, expediente, inventario y evidencias.
> - Reglas derivadas del nombre y uso consistente del nombre efectivo.
> - Guardado de un único documento, resolución del mismo archivo y ausencia de reanudación automática al corregir.
> - Compatibilidad de lotes sin corrección y de los recorridos existentes de importación, pausa y recuperación.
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
> - E2E-N01: consulta y lectura sin mutación de un pendiente autorizado, con comprobación de identidad y de denegación a otra cuenta/empresa.
> - E2E-N02: escrituras autorizadas de una corrección válida; recarga y comprobación de revisión, auditoría, original y bytes conservados.
> - E2E-N03: corrección simultánea o respuesta perdida, con concurrencia controlada; una sola corrección vigente y ningún escritor iniciado por el acto de corregir.
> - E2E-N04: lote detenido con reserva sin inicio, recuperación explícita, corrección, continuación autorizada y confirmación de un único documento en el mismo archivo. La ventana autoriza expresamente cada efecto y su alcance.
> - E2E-N05: regresión de un lote sin correcciones, de filtros y de la consulta de resultados confirmados.
> 
> Respeta los gates y controles de seguridad existentes, sin habilitar arbitrariamente flags, usuarios o grupos ni introducir mecanismos de activación de la experiencia moderna. No cerrar la aceptación operativa sin validación autorizada. Si falta autorización o una dependencia, registra el bloqueo explícito de la E2E y lo pendiente: los mocks y simulaciones locales no sustituyen esa evidencia ni permiten fabricar éxito real.
> 
> Ejecuta y registra las pruebas de cliente y harness .NET pertinentes y una compilación MSBuild de `GestionDocumental-Docuarchi.net.vbproj` según el impacto. Conserva comandos, versiones de código, resultados, errores/advertencias y ubicación de los logs, distinguiendo las comprobaciones locales de la E2E real.
> 
> ## DOCUMENTACIÓN TÉCNICA
> 
> Ubica y actualiza la documentación existente de esta capacidad en `Diseno/` y `Validacion/`; si falta una ruta necesaria, documenta su ausencia y la ubicación propuesta. Describe el flujo paso a paso desde la recuperación hasta la confirmación del mismo archivo, los request/response, las transacciones, la auditoría y el tratamiento de nombres efectivos y valores derivados.
> 
> Incluye una tabla de funciones creadas o modificadas con Función, Ruta, Ubicación, Parámetros y Responsabilidad/retorno. Documenta la compatibilidad con históricos y clientes anteriores y las limitaciones de eliminación, reemplazo y soporte de comillas.
> 
> ## ENTREGABLE FINAL
> 
> Entrega el diseño, tareas concretas, contratos, migración si aplica, implementación, evidencia de pruebas, limitaciones y pasos de uso desde la interfaz. Registra los cambios verificados en Git y comunica su sincronización con el remoto. Prepara cualquier activación como un resultado concreto y verificable antes de solicitar su aprobación.
> 
> El diagnóstico persistente general se desarrolla en el [prompt 02](02-diagnostico-persistente.md); coordina sus contratos sin convertirlo en una dependencia innecesaria de esta corrección.

## Jira Metadata

- Tipo: Tarea
- Prioridad: Medium
- Labels: importacion-carpetas, opsxj-prompt-review-pass, prompt-01-corregir-nombre-recibido

## Capabilities

### New Capabilities
- `importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote`: Capacidad derivada del ticket Jira para continuar el refinamiento funcional en OpenSpec.

### Modified Capabilities
- 

## Impact

- Nueva propuesta inicial en `openspec/changes/<changeName>/proposal.md`.
- Impacto funcional pendiente de refinamiento en los siguientes artefactos OpenSpec.

## Perfil tecnologico

- Perfil de revision: legacy-webforms-vb (v1).
- Alcance: ASP.NET Web Forms, code-behind VB.NET/C# y JavaScript gradual.
- Este perfil orienta la revision tecnica; no reemplaza los requisitos funcionales ni arquitectonicos del ticket.
