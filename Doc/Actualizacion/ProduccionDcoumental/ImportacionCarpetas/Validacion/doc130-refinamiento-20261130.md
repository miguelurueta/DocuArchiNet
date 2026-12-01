# DOC-130 — Refinamiento del 2026-11-30

Etapa documental sobre `6004671b`, revisada por Codex en la carpeta principal. [Cambio archivado posteriormente](../../../../../openspec/changes/archive/2026-12-01-doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/refinement.md). Este documento conserva el corte de refinamiento original.

## Alcance realizado

Inspección de comandos, reserva/checkpoints V2, adaptadores, comprobación, valores derivados, recuperación y UI. Doce decisiones/requisitos, 29 escenarios y 33 tareas atómicas (10 S / 23 M), todas de producto abiertas. Inventario comprobado de rutas existentes y nuevas propuestas. Contexto Jira íntegro conservado; las decisiones se separan del texto fuente.

## Comprobaciones documentales

| Comprobación ejecutada | Resultado |
| --- | --- |
| `openspec.cmd validate doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote --strict` | PASS. |
| `npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-130 --sync` | PASS; doce decisiones/requisitos trazables con design/spec/tasks. |
| Auditoría documental local | PASS; 12 documentos, 11 enlaces nuevos válidos, 29 escenarios y 33 tareas con complejidad, área, origen y verificación. |
| Inventario de rutas | Rutas existentes comprobadas; archivos nuevos distinguidos como propuestas, sin crear código de producto. |
| Fuente Jira | Sin cambios frente a `6004671b`; SHA-256 LF `3a9133539e3b64f4dadb3c4b4f6e2589bd5dc830ad3a5f12b243984071e2af53`. |
| `git diff --check` | PASS. |

La auditoría y el generador auxiliares permanecen excluidos en `.tmp/doc130-refine/`. Son comprobaciones documentales y no pruebas de producto. El manifiesto incorpora build/e2e además de unit/manual_qa para conservar los requisitos de cierre del prompt. No se han registrado como ejecutadas esas evidencias futuras.

## Verificaciones de implementación

| Verificación | Estado en este corte | Obligación de cierre |
| --- | --- | --- |
| Pruebas cliente/nativas de corrección | NO_EJECUTADO | Escenarios RQ-01–RQ-10 y regresión sin corrección. |
| Compilación net461 de la función | NO_EJECUTADO | MSBuild del proyecto completo con archivos nuevos incluidos. |
| Migración en MySQL 5.1 | NO_EJECUTADO | Tipos/índices/charset reales, repetición y DDL parcial en destino autorizado. |
| QA visual | NO_EJECUTADO | Teclado, foco, errores, filtros, recarga y pantalla estrecha. |
| E2E-N01–N05 | NO_EJECUTADO | Ambiente/cuentas/datos/efectos expresamente autorizados y evidencia saneada. |
| Despliegue o reparación del caso histórico | NO_EJECUTADO | No autorizado por esta etapa documental. |

Los fallos de transporte conservan certeza desconocida y se resuelven por consulta de clave. No añadir retries. La autorización histórica no se reutiliza para nuevas cargas, SQL, recuperación o guardados. DOC-131 permanece independiente y fuera de esta implementación.
