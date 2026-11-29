# DOC-128 — Evidencia de refinamiento técnico, 2026-11-27

## Alcance

Carpeta principal, rama feature/DOC-128, base ff9d3823. Se revisó código y se completó planificación del cambio doc-128-importacion-actualiza-fecha-inicial. No se editaron funciones de producto, binarios, configuración operativa, SQL o datos reales.

12 decisiones D-01–D-12, 12 requisitos RQ-01–RQ-12, 31 escenarios de especificación y 36 tareas sin marcar: 12 S y 24 M. Cobertura FI-01–FI-14 en design.md. El inventario detallado único está en [Diseno/design.md](../Diseno/design.md#doc128-inventario); la exploración lo enlaza.

## EJECUTADO_OK

| Verificación | Comando | Resultado y alcance |
| --- | --- | --- |
| Protección D-RI-07 | node tools/diagnostico/verify-radicacion-storage-freeze.cjs | ok=true, 10 archivos y24 funciones intactos; baseline 95d7c8d377a960e551b62757c21c50d441e205d5. Solo protección de fuentes. |
| Refinamiento trazable | npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-128 --sync | PASS, 15 comprobaciones; marcador aprobado, sin placeholders, D/RQ presentes en diseño/spec/tareas y orígenes válidos. Sin reemplazar decisiones al sincronizar encabezados. |
| OpenSpec | openspec.cmd validate doc-128-importacion-actualiza-fecha-inicial --strict | Change is valid; validación estructural de planificación. |
| Rutas y trazabilidad | node .tmp/doc128-refinement-audit.cjs | 21 enlaces locales, 48 rutas existentes, un fixture propuesto, 12 decisiones/requisitos, 31 escenarios y36 tareas (12 S/24 M); ninguna marcada como implementada. Script local excluido de Git. |
| Espacios | git diff --check | Sin errores; revisión documental. |

Se distinguió explícitamente serialización persistida Newtonsoft de respuesta HTTP ASMX: la omisión por JsonProperty no demuestra la omisión HTTP. El diseño exige proyección localizada de datos en las tres respuestas afectadas y verificación del cuerpo, preservando serializadores globales y envoltura.

La aprobación técnica del diseño no representa aprobación de pruebas reales o despliegue. Se fijó perfil legacy-webforms-vb y evidencia obligatoria unit/manual_qa/build/e2e/documentation, coherente con el encargo.

## FALLIDO

Ninguna de las comprobaciones de planificación completadas presenta un fallo abierto. No se ejecutaron pruebas de la capacidad nueva para atribuirles resultado aprobado o fallido.

## NO_EJECUTADO

| Escenario | Obligación de implementación | Motivo actual |
| --- | --- | --- |
| FI-01 | Perfiles anteriores sin calendario y comportamiento preservado. | Etapa documental; nueva capacidad no implementada. |
| FI-02 | Bytes/huellas históricas de perfiles, partes y planes1/2. | La primera tarea fija fixtures antes de ampliar modelos; no se acredita por revisión de fuentes. |
| FI-03 | Publicación, ensayo y fuente restringida. | Nueva fuente/editor no implementados. |
| FI-04 | Dos lotes con fechas independientes y varias raíces. | Transporte/resolución nuevos sin implementar. |
| FI-05 | Ausencia, tipo, rango, bisiesto, fecha imposible y zona horaria. | Contrato de fecha de ejecución sin implementar. |
| FI-06 | Coherencia global entre partes distantes y ambos modos. | Validación global aún no ampliada. |
| FI-07 | Round-trip clásico/segmentado y límites. | Proyecciones/propiedad nueva sin implementar. |
| FI-08 | Recuperación con/sin raíces y pérdida de respuesta. | Respuestas/cliente nuevos sin implementar. |
| FI-09 | Cambio de fecha/perfil/inventario y respuesta tardía. | Invalidación ampliada sin implementar. |
| FI-10 | Rango inicial/final e índice heredado. | Regresión del nuevo origen aún no ejecutada. |
| FI-11 | Creación/verificación/reanudación desde ValoresPlan. | Adaptadores del nuevo origen aún no ensayados. |
| FI-12 | Calendario, teclado, móvil, obligatoriedad y solo lectura. | UI nueva no implementada. |
| FI-13 | Permisos, recurso ajeno, CSRF y JSON cerrado. | Negativos con el nuevo contrato no ejecutados. |
| FI-14 | Regresión real de egresos/carga individual y almacenamiento intacto. | Solo D-RI-07 local ejecutado; no equivale a regresión documental real. |

Build de la aplicación con la capacidad nueva: NO_EJECUTADO, no hay cambios VB/JS de producto en esta etapa. E2E autenticada/carga: NO_EJECUTADO, sin autorización específica de ambiente/cuentas/datos/efectos para DOC-128. No heredar ventanas ni datos de otros tickets.

La planificación exige reutilizar tools/e2e y su runbook, controles SELECT y evidencia saneada; mantener abiertas las tareas reales mientras falten implementación o autorización. No hay despliegue, sustitución de DLL del IIS activo, DDL ni acceso de base por este refinamiento. Los datos de ejecución permanecen en rutas locales excluidas de Git.
