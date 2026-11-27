# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: refinamiento técnico; implementación de producto no ejecutada.

## Objetivo

Permitir que cada importación del mismo perfil elija su fecha inicial documental sin modificar la publicación ni otras ejecuciones. IMPORTACION se limita a CAMPO_EXPEDIENTE:FECHA_INICIAL y la fecha viaja en raíces/plan, sin nuevas tablas.

## Alcance y compatibilidad

Se conserva net461/WebForms/VB/ASMX/JavaScript/MySQL5.1. CONSTANTE mantiene su significado. Capturar huellas/JSON anteriores antes de ampliar modelos y omitir Nothing por propiedad. Almacenamiento D-RI-07, SII, carga individual y contratos de creación permanecen fuera de edición.

Publicar backend y recursos compatibles conjuntamente por el proceso existente. No regresar a un lector antiguo mientras existan preparaciones o lotes nuevos abiertos; conservar consulta/recuperación compatible. No desplegar ni sustituir DLL por esta planificación.

Decisiones D-01/D-12, requisitos RQ-01/RQ-12 en OpenSpec; inventario único en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md, sección DOC128.
