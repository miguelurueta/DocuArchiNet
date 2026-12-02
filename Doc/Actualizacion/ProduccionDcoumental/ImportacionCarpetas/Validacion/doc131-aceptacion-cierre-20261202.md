# DOC-131 — Aceptación acotada y cierre técnico local

## Sincronización y archivo local — 2026-12-02

Publicación posterior: [PR #144](https://github.com/miguelurueta/DocuArchiNet/pull/144), rama feature/DOC-131 publicada sobre fa646396. La [primera validación remota](https://github.com/miguelurueta/DocuArchiNet/actions/runs/46892439560) falló en checkout por «Filename too long» al crear jira-context.md dentro del archivo; las pruebas no se ejecutaron. Se habilita core.longpaths en el runner Windows antes del checkout. Este ajuste de CI conserva el producto, la evidencia previa y el resultado fallido original. Merge y cierre Jira pendientes de la entrega remota.

El usuario eligió «sincroniza». Se creó la [especificación principal](../../../../../openspec/specs/importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/spec.md), con el propósito, los **12 requisitos y 35 escenarios** del delta aceptado, sin modificar otras capacidades. La validación estricta pasó antes del traslado.

El cambio quedó en [el archivo OpenSpec fechado](../../../../../openspec/changes/archive/2026-12-02-doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/tasks.md), con sus siete archivos y 39/39 tareas. Se ajustaron los enlaces documentales por el traslado y se conservó íntegro el contexto Jira. La aceptación con límites permanece vigente. Esta operación documental no ejecutó otra E2E ni modificó el lote 65. Publicación, merge y cierre Jira siguen pendientes; los apartados siguientes conservan el corte anterior a la sincronización.

## Decisión expresa

El usuario respondió **«acepto»** el2026-12-02 a la propuesta de avanzar al cierre con evidencia acumulada, dejando declaradas sin nueva E2E las variantes de otra cuenta, acuse perdido, consultas solapadas e historial inicialmente vacío. Se aplica esa decisión únicamente a DOC131; no se heredan las autorizaciones o exclusiones de DOC130.

La tarea5.10 queda completada por aceptación expresa de esta cobertura. La entrega técnica local6.3 conserva la verificación de gobierno, evidencia, Git y remoto. **39/39 tareas técnicas**, sin afirmar publicación, merge, cierre Jira o archivo OpenSpec todavía. No hay nueva sesión, consulta de base de datos, almacenamiento, corrección, DDL o despliegue.

## Cobertura aceptada

| Caso | Evidencia aceptada | Límite real conservado |
| --- | --- | --- |
| D01 |Rechazo/corrección y diagnóstico durable tras reapertura/nueva sesión en la ventana productora; consulta posterior al almacenamiento en la continuación |Otras fases de rechazo no provocadas; no prometer captura universal |
| D02 |Aislamiento común real DOC120 y tres métodos idénticos por SHA; rechazo nativo del endpoint nuevo; invariantes reales de consulta DOC131 |No nueva sesión real de otra cuenta en el endpoint diagnóstico |
| D03 |Almacenamiento/historia y único escritor reales DOC131; pérdida de acuse→consulta por archivo en cliente controlado; garantía común DOC130 |No supresión real adicional de respuesta de una mutación DOC131 |
| D04 |Cursor/correlación reales, append nativo y respuesta tardía Chromium |No nueva intercalación de conexiones reales concurrentes |
| D05 |Ausencia/capacidad/compatibilidad con fixtures; lectura confirmada y cola vacía reales |La cola vacía no demuestra ausencia antes del primer diagnóstico de un fixture nuevo |

La matriz doc131-diagnostic-cases.json queda ACCEPTED_WITH_LIMITS. Sus campos de ejecución real permanecen EXECUTED_BOUNDED/PARTIAL: aceptar el alcance no transforma variantes no corridas en pruebas nuevas ni elimina tests o funciones.

## Ejecuciones y procedencia

- Ventana productora9d4c349bd739aac4418b56bd4a2f005b: CONSUMED_STOPPED,600HTTP/57SELECT/2sesiones. Plan117/lote65/raíz88/archivo4131; rechazo409, historial y corrección200; corte LIMIT_HTTP durante reapertura, sin alcanzar almacenamiento. Se conserva su resultado original.
- Continuación26c0ad11464a3ae710487d84b71b5589 sobre6af1fee7: **CONSUMED_PASS**,246HTTP/76SELECT/1sesión, un documento/único escritor por IDs DOC117; original/corrección intactos, historial/cursor/invariantes PASS; cero planes/lotes/raíces/recepciones/correcciones nuevos, postflight COMPLETE/HISTORY_PROOF, exit0. Credenciales liberadas, lease consumido; no repetir comandos ni consola.
- [Acta real y hashes](doc131-egresos-continuacion-lote65-20261202.md#resultado-real-pass-de-la-continuación); [dictamen de reutilización y límites](doc131-verificacion-cierre-propuesto-20261202.md).

Producto/JS/vbproj idénticos al corte497dd; DLL e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b. El nativo DOC131 conserva27 casos y el mismo código desde430ec02f; la regresión compartida145 y la prueba cliente10/10 se conservan con sus logs. La aceptación de la matriz se comprueba con su suite específica, sin repetir E2E o build sin cambios de producto.

Las huellas actuales del código ejecutado y del driver coinciden con la E2E6af1fee7: af2a6bd063a5f889b5c1d1f3d8554bb23e40aa7bf9f9e68c910ce357b725cef3 y1fd6e4e61883d9dda837eca778cace8c91eaa2af3cd46874a03a322479a69846. Las referencias de build/QA/unit/E2E se vinculan al candidato final con esta procedencia explícita; no se declara una ejecución nueva por actualizar el SHA de gobierno.

## Entrega y siguiente paso de archivo

Los cambios se reúnen en la carpeta principal feature/DOC-131 y se registran en Git. El cierre técnico valida OpenSpec/refinement, revisión y las cuatro evidencias exigidas. Se comprueba el remoto y se comunica si la rama está publicada o aún local; no se afirma sincronización sin comprobación.

La especificación principal de esta capacidad todavía no existe. El análisis de sincronización propone añadir **12 requisitos y35 escenarios**, sin modificar especificaciones ajenas, y archivar el cambio cuando se elija ese paso. El [workflow de archivo](../../../../../.codex/skills/openspec-archive-change/SKILL.md) exige «If delta specs exist, always run the sync assessment and show the combined summary before prompting». Por eso la aceptación acotada no se interpreta como una elección silenciosa de sincronización/archivo.

No se ha creado/mergeado un PR ni cambiado Jira en esta entrega. El lote65 queda protegido, las ventanas consumidas y los datos de ejecución/credenciales permanecen excluidos de Git. El archivo de OpenSpec no borra tabla, staging o historia del producto.
