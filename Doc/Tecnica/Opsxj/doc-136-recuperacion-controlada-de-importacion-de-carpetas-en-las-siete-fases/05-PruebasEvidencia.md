# DOC-136 — Pruebas y evidencia

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Evidencia requerida

La aceptación requiere unit, build, e2e, manual_qa y documentation. La integración aislada se conserva como informe diferenciado dentro de evidencia unit, sin llamarla E2E real. Debe cubrir cada fila de 06-MatrizRecuperacion.md y fallos antes/después de persistir, carrera de reclamaciones y respuesta perdida. Las 87 pruebas previas con respuestas simuladas y siete comprobaciones de estado solo acreditan la línea base anterior; no se registran como PASS de implementación de DOC-136.

## QA/E2E WebForms

Una prueba real requiere ambiente y cuenta autorizados para DOC-136. No se ha solicitado ni ejecutado una importación real en este refinamiento. La prueba usa fixtures aislados y no modifica el lote 85/archivo 14972/intento 27374. Las consultas de control son SELECT y verifican IDs, auditoría y número de documentos antes/después. El ensayo debe comprobar recuperación tras recarga, doble clic, sesión vencida y ausencia de duplicados. Ninguna casilla funcional se marca terminada por generar este documento.

## Verificación del plan

OpenSpec validate --strict: PASS. OPSXJ refine --sync: 15/15 comprobaciones PASS. Contrato documental: 84/84 comprobaciones PASS. Se verificó que las 60 tareas conservan área, complejidad, origen y comprobación; cubren 16 decisiones y 16 requisitos. Estos resultados corresponden únicamente al plan. La implementación y su aceptación funcional siguen sin ejecutar.
