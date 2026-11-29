# DOC-128 — Fecha inicial por importación

- Ticket: DOC-128
- Clasificacion: cross_cutting
- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación y aceptación E2E aplicable completadas,36/36 tareas; QA manual visual local de Codex registrada PASS, gobierno local PASS y cambio archivado con especificación principal sincronizada.

## Objetivo

Permitir que cada importación del mismo perfil elija su fecha inicial documental sin modificar la publicación ni otras ejecuciones. IMPORTACION se limita a CAMPO_EXPEDIENTE:FECHA_INICIAL y la fecha viaja en raíces/plan, sin nuevas tablas.

## Alcance y compatibilidad

Se conserva net461/WebForms/VB/ASMX/JavaScript/MySQL5.1. CONSTANTE mantiene su significado. Capturar huellas/JSON anteriores antes de ampliar modelos y omitir Nothing por propiedad. Almacenamiento D-RI-07, SII, carga individual y contratos de creación permanecen fuera de edición.

Publicar backend y recursos compatibles conjuntamente por el proceso existente. No regresar a un lector antiguo mientras existan preparaciones o lotes nuevos abiertos; conservar consulta/recuperación compatible. No desplegar ni sustituir DLL por esta planificación.

Decisiones D-01/D-12, requisitos RQ-01/RQ-12 en OpenSpec; inventario único en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md, sección DOC128.

## Verificación local de la entrega

Build real net461 correcto,185 pruebas locales aprobadas y D-RI-07 intacto. La corrección ASMX se publicó con autorización en IIS local y su continuación pasó7/7 con SELECT final sin nuevos efectos documentales. Se conservan los fallos originales y la procedencia de cada tramo. La tabla de funciones y el inventario únicos están en el diseño vigente.7.7 se completó posteriormente con las ventanas autorizadas y el último PASS fe2ea769 de respuesta tardía. Ver [evidencia vigente](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#verificacion-final-doc128).
