# DOC131 — Refinamiento,2026-12-01

Inspección sobre `52722329` en la carpeta principal. [Cambio activo](../../../../../openspec/changes/archive/2026-12-02-doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/design.md). Doce decisiones y requisitos,35 escenarios,39 tareas de producto abiertas (12 S/27 M). Ningún cambio funcional, conexión a aplicación/BD, E2E real, DDL o despliegue.

## Hallazgos y decisión

Registrar solo el catch ASMX perdería fallos absorbidos por coordinadores/adaptadores. Registrar dentro de la transacción principal perdería el diagnóstico al revertirla. Añadir observabilidad al diario alteraría predicados exactos usados por recuperación y DOC130. Se diseña una tabla independiente y una finalización por petición después del control principal, con observaciones tipadas, espera limitada y consulta autorizada SELECT.

La certeza de negocio no depende del diagnóstico ni del acuse del registrador. La ausencia de detalle o una respuesta perdida no prueba ausencia de efecto. La UI recupera historia del servidor y usa consultas actuales separadas para sus acciones. Si no se alcanzó código autorizado o no pudo retenerse el registro, se muestra el límite; no se promete explicar cualquier causa.

## Reutilización de pruebas propuesta

| Base existente | Garantía a conservar | Ampliación DOC131 necesaria |
|---|---|---|
| doc120-diagnostico-bloqueo.test.cjs | Sin causa inventada al reabrir; mensajes privados excluidos. | Leer historia persistida, no solo memoria, y distinguir estado actual. |
| doc120-parada-diagnostico.test.cjs | Timeout/acuse/lectura posterior y guardado único. | Registro separado y falla del registrador con resultado confirmado. |
| doc120-importacion-mensajes.test.cjs / ImportacionCarpetasMensajesBehaviorTests.cs | Catálogo cerrado y traza saneada. | Fila pública tipada y límites del documento diagnóstico. |
| ImportacionCarpetasPerdidaAcuseV2BehaviorTests.cs / fixtures nativos | Acuse distinto de commit/rollback y checkpoints. | Confirmación propia del registro sin modificar el diario o invocar dos veces. |
| ImportacionCarpetasCorreccionNombreBehaviorTests.cs / doc120-recuperacion-interfaz.test.cjs | Historial de cierre exacto y recuperación vigente. | Asegurar que el diagnóstico no agrega eventos ni habilita acciones. |
| DOC111 runner/spec; DOC119 seguimiento; DOC117 comprobación física | Sesión, presupuesto, reapertura y SELECT por IDs existentes. | Casos D01–D05 en un manifiesto acotado; sin login/runner paralelo. |

No se ejecutan ni se marcan PASS estas ampliaciones futuras. La evidencia real común anterior solo se reutilizará tras comprobar equivalencia; persistencia nueva/consulta tras sesión/aislamiento del registrador requieren evidencia específica. Propuesta de ventana encadena rechazo previo al efecto y acuse perdido sobre un único lote/archivo nuevo, como máximo una corrección DOC130 y un documento, para revisar antes de autorizar. No reutilizar lotes63/64 o ventanas consumidas.

## Verificación documental

| Comprobación ejecutada | Resultado |
|---|---|
| OpenSpec estricto del cambio | PASS. |
| OPSXJ refinement con sync de trazabilidad | PASS;12 decisiones en diseño/spec/tareas, sin sustituir su contenido. |
| Auditoría local de estructura y enlaces | PASS;11 documentos,5 enlaces relativos propios válidos,35 escenarios y39 tareas con área/origen/complejidad/verificación. |
| Inventario de rutas | 26 rutas existentes comprobadas y13 archivos nuevos distinguidos como propuestas. |
| Fuente Jira | Íntegra frente a52722329; SHA256 LF verificado. |
| Diff de este refinamiento | Solo documentación;0 cambios de producto. |

Comandos de comprobación: `openspec.cmd validate doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos --strict`, `npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-131 --sync` y auditoría de rutas/trazabilidad/enlaces. Los resultados ejecutados se conservan localmente en `.tmp/doc131-init/`; no confundir esta revisión con gobierno de cierre del producto. Contexto Jira intacto, SHA256 LF `08c3821fd2336d187d29cc9f5c03f96ed5bc2674fb406d6239f3b81dbe9bf092`. Las nuevas rutas siguen siendo propuestas; las existentes se comprobaron en disco. El manifiesto conserva unit/manual_qa y añade build/e2e conforme al ticket, sin registrar evidencia falsa.

Las funciones finales se documentarán con ruta, ubicación, parámetros y retorno al implementar; design.md fija ahora responsabilidades y contratos propuestos. SQL manual de una tabla, sin mantenimiento destructivo automático; retención diagnóstica sin política aprobada no autoriza purga. Estado: refinamiento técnico listo para aplicar, implementación y aceptación operativa pendientes.
