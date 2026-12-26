# DOC-137 — Intención existente de la tarea 220615

**Consulta autenticada real completada; E2E 7.6 pendiente.** El usuario indicó la tarea local 220615. El lector temporal del laboratorio IIS ejecutó dos SELECT parametrizados, filtrados por esa tarea, INTEGRACIONSII y el usuario autenticado YADIRA.DUQUE-ABO. No se creó ni se ejecutó una importación.

| Dato | Resultado observado |
|---|---|
| Intención | 0ccd1de9de964ad3a0d1f06fd86f8db8 |
| Estado de intención y único ítem | Completada |
| Documento | 5250 |
| Tarea destino | 220615 |
| Almacenamiento, relación, índice y caché | Confirmado en los cuatro campos |
| Intenciones coincidentes del usuario en la consulta | 1 |
| Lecturas SQL | 2 SELECT; ninguna mutación SQL |
| GetImportIntent / CreateImportIntent / ExecuteImportIntent | 0 invocaciones |
| Tarea seleccionada leída del iframe Workflow | 0 |

La sesión abrió Workflow sin una tarea seleccionada. Por ello no se probó todavía la recuperación desde el modal ni se simuló una pérdida de respuesta o sesión. No se inyectaron claves de Session o IDs en controles y no se tomó/asignó la tarea para forzar el contexto. El estado Completada de la importación no determina por sí solo el estado actual de la tarea Workflow.

El primer intento se detuvo antes de consultar SQL por esperar una tarea ya seleccionada. Se ajustó exclusivamente el lector de pruebas para que la búsqueda por el ID autorizado no dependiera de esa selección. En la corrida posterior se encontró la referencia anterior y se detuvo antes de las operaciones ASMX de recuperación. Ambas evidencias quedan separadas; ninguna acredita 7.6.

El lector temporal devolvió 401 sin autenticación y 200 durante la consulta autorizada. Se retiró al finalizar y el logout devolvió YES. El sitio/pool propio se detuvo después; la aplicación principal siguió activa. No se modificaron código productivo, configuración, tareas ni almacenamiento.

Al comenzar esta revisión la DLL principal ya difería de la huella del corte anterior: a11c01aa2a6d3642d21e2fb40a851b643f5513a54bc675a21780057c60bbbaec. Se preservó sin reemplazarla. La consulta usó el laboratorio existente con candidata cda0e72fb88e0fa4e2399c8f15760782aae481b50af0f278fc7c465769cbff69; no se afirma que esta prueba haya ejecutado la nueva DLL principal. Las cinco superficies protegidas conservaron la huella capturada al inicio de esta consulta; la evidencia anterior mantiene sus propias huellas históricas.

**Siguiente paso:** disponer de la tarea 220615 abierta y seleccionada mediante la aplicación con Yadira, o concretar otra tarea local operable. Después puede comprobarse GetImportIntent y la referencia conservada, sin repetir Execute. Una prueba que provoque pérdida durante una nueva importación requiere concretar y autorizar sus efectos; esta consulta no la habilita.

DOC-137 continúa en **32/34**: pendientes 7.6, 7.7 y aceptación manual. [Resultado estructurado y hashes](23-LocalizacionIntencion220615Resumen.json). Originales privados: C:/Users/maum_/source/repos/.tmp/doc137-intent-recovery-1798327511409/ y doc137-intent-recovery-1798327002307/.
