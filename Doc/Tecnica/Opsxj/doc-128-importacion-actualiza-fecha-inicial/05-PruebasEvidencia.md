# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: refinamiento técnico; implementación de producto no ejecutada.

## Evidencia requerida

La entrega requiere unit, manual_qa, build, e2e y documentation. La auditoría de planificación no sustituye esas evidencias. FI-01–FI-14 figuran NO_EJECUTADO para la capacidad nueva durante el refinamiento; la primera tarea fija expectativas anteriores antes de cambiar modelos.

Ampliar suites DOC110 de comportamiento/editor/cliente, cliente DOC111 y preparación/tamaño/navegador DOC120. Ejecutar node --check por JS cambiado y pruebas de comportamiento; comprobar round-trip, no presencia de cadenas. Compilar con MSBuild el proyecto real net461 con salidas aisladas de bin/DLL activos: el arnés aislado no basta.

## QA/E2E WebForms

Reutilizar tools/e2e (suites DOC110/DOC111 y soporte DOC114), autenticación, configuración, validadores, SELECT y reporteros. No crear runner, login, Playwright o .env paralelo. Ejecutar solo con autorización específica de ambiente, cuentas, datos y efectos tras leer AGENTS.md y el runbook vigente; ventanas de otros tickets no se heredan.

Matriz obligatoria: FI-01/02 compatibilidad; FI-03 fuente/ensayo; FI-04 aislamiento; FI-05 fechas; FI-06 uniformidad global; FI-07 persistencia; FI-08 recuperación; FI-09 invalidación; FI-10 rango/herencia; FI-11 creación; FI-12 acceso UI; FI-13 autoridad; FI-14 regresión/almacenamiento. Registrar EJECUTADO_OK/FALLIDO/NO_EJECUTADO, comando, alcance y motivo por escenario en Validacion. Datos de ejecución y secretos excluidos de Git.

EJECUTADO_OK en refinamiento: verificador D-RI-07, 10 archivos y24 funciones. No acredita almacenamiento real ni FI-14 completo. Evidencia documental en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-refinamiento-20261127.md. D-11/RQ-11 mantienen tareas de integración abiertas hasta contar con verificación requerida.
