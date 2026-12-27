# DOC-137 — Revisión del plan documental

## Alcance de esta continuación

El usuario aclaró que no había autorizado implementar. La instrucción posterior de continuar se aplicó a diseño, especificación, refinamiento y tareas. No se modificó código de aplicación, configuración de servidor, esquema, datos o ensamblado activo. No se publicó la rama ni se inició DOC-138.

## Plan aplicado

Las ocho tareas genéricas iniciales de tasks.md estaban abiertas y se sustituyeron por el mapa atómico. La propuesta previa de 28 tareas se separó en 34 tareas, conservando los doce pares D/RQ. Se separaron política y cobertura, API y adaptador de capacidades, pruebas de identidad y frontera SII, pruebas de coordinador y hosts, y ciclo de ventanas y medición. No se agregó alcance funcional.

Complejidad: 17 tareas S, 17 M, ninguna L. Todas permanecen sin ejecutar; una tarea existente de implementación no se marca completada por revisar documentos.

## Comprobaciones reales

| Comprobación | Resultado |
|---|---|
| openspec.cmd validate doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental --strict | PASS |
| Formato de las 34 tareas: área, tamaño, origen y verificación | PASS |
| Cobertura D-01–D-12 / RQ-01–RQ-12 | PASS |
| Especificación: 29 escenarios; reemplazo de los escenarios genéricos | PASS |
| Auditoría OPSXJ: decisiones, requisitos, trazabilidad y perfil tecnológico | 14 comprobaciones PASS |
| refinement:approved | FAIL: refinement.md conserva state=draft y no se inventa aprobación |
| Diez hashes de fuentes/runtime protegidos | Coinciden con la línea base |
| Build, pruebas de producto y E2E autenticada nuevos | No ejecutados; fuera del alcance documental actual |

El resultado global de opsxj:refine sigue siendo FAIL por la aprobación ausente, aunque su trazabilidad ya es válida. No se modificó la herramienta ni se relajó esa comprobación para conseguir PASS. Los encabezados de sincronización sujetos a aprobación no se forzaron manualmente.

## Estado para retomar

La referencia activa es openspec/changes/doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental/tasks.md. tasks-proposed.md sólo enlaza el historial para evitar dos listas de trabajo.

El refinamiento se entrega en borrador. Una aprobación del plan y una instrucción de implementar son cosas distintas; la preparación de los documentos y el estado En curso de Jira no autorizan por sí solos cambios de producto, E2E autenticada, publicación o instalación.
