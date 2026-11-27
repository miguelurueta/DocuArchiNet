# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación local verificada; aceptación autenticada de DOC-128 no ejecutada.

## Objetivo

Permitir que cada importación del mismo perfil elija su fecha inicial documental sin modificar la publicación ni otras ejecuciones. IMPORTACION se limita a CAMPO_EXPEDIENTE:FECHA_INICIAL y la fecha viaja en raíces/plan, sin nuevas tablas.

## Alcance y compatibilidad

Se conserva net461/WebForms/VB/ASMX/JavaScript/MySQL5.1. CONSTANTE mantiene su significado. Capturar huellas/JSON anteriores antes de ampliar modelos y omitir Nothing por propiedad. Almacenamiento D-RI-07, SII, carga individual y contratos de creación permanecen fuera de edición.

Publicar backend y recursos compatibles conjuntamente por el proceso existente. No regresar a un lector antiguo mientras existan preparaciones o lotes nuevos abiertos; conservar consulta/recuperación compatible. No desplegar ni sustituir DLL por esta planificación.

Decisiones D-01/D-12, requisitos RQ-01/RQ-12 en OpenSpec; inventario único en Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md, sección DOC128.

## Verificación local de la entrega

Build real net461 correcto, 166 pruebas locales aprobadas, sintaxis JavaScript y D-RI-07 intactos. La tabla de funciones y el inventario únicos están en el diseño vigente. La tarea 7.7 continúa abierta: falta aceptación real con autorización específica de ambiente, cuentas, datos y efectos. No hay despliegue. Ver [evidencia por FI](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md).
