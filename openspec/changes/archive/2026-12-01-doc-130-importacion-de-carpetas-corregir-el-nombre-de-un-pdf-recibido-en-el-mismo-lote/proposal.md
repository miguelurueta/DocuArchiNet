## Why

Un PDF ya recibido con nombre incompatible no se corrige al renombrarlo en Windows. Hoy la importación conserva ese nombre y no ofrece una corrección del mismo registro. El usuario necesita resolverlo en la interfaz y continuar sin otro lote ni documentos duplicados.

## What Changes

- Corrección manual, versionada y auditable del nombre de almacenamiento del mismo archivo recibido.
- Consulta y operación ASMX autorizadas, control de revisiones/idempotencia y vínculo de nombre/proyección fijados a cada intento corregido.
- Nombre efectivo coherente en copia, escritor, inventario, incorporación, comprobación y recuperación; original, bytes, plan y clasificación históricos conservados.
- Acción en la ventana moderna existente, separada de Recuperar archivo y de las continuaciones explícitas del lote.
- Migración manual MySQL 5.1, regresión local y E2E-N01–N05 con autorización específica futura.

## Capabilities

### New Capabilities

- `importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote`: corregir el nombre de almacenamiento de un PDF recibido antes del inicio documental.

### Modified Capabilities

La composición y comprobación documentales del módulo incorporan un nombre efectivo opcional; los contratos históricos sin corrección conservan su comportamiento. No se modifican en esta etapa las especificaciones principales archivadas.

## Impact

WebForms/VB.NET y ASMX existentes; modelos/DTOs, coordinador, repositorio MySQL, staging/adaptadores, comprobadores y JavaScript de importación. Dos tablas adicionales de historial/vínculo; SQL manual compatible con MySQL 5.1. Inventario de rutas y tareas en design/refinement/tasks.

## Fuente y límites

Ticket DOC-130; [contexto Jira íntegro](specs/importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/jira-context.md), preservado sin reescribir. Eliminar o reemplazar contenido, admitir comillas, cambiar clasificación/índices del plan y diagnóstico general DOC-131 quedan fuera. Esta entrega refina el cambio; no implementa ni autoriza operaciones reales.
