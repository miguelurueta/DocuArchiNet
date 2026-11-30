# DOC-130 — Resumen técnico

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)
- Corte: planificación revisada por Codex el 2026-11-30; producto aún sin implementar.

## Objetivo

Corregir desde la ventana existente el nombre de almacenamiento de un PDF recibido, manteniendo su archivo/lote y contenido. La corrección se guarda con revisión, actor, empresa, motivo y clave; cada intento posterior fija una versión. [Diseño](../../../../openspec/changes/doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/design.md).

## Alcance y compatibilidad

Doce decisiones, doce requisitos, 29 escenarios y 33 tareas de implementación abiertas. Original, plan, hashes, bytes, expediente y totales de entrada se conservan. Solo NOMBRE automático comprobado se proyecta al efectivo; tipología y demás índices permanecen históricos. DOC-131, eliminación, reemplazo de bytes y admisión de comillas quedan fuera.

SQL manual compatible con MySQL 5.1; no se ha ejecutado. No se ha modificado ni desplegado producto ni se ha realizado E2E en este corte. El retorno preserva lectores de correcciones ya registradas y evita binarios incompatibles.
