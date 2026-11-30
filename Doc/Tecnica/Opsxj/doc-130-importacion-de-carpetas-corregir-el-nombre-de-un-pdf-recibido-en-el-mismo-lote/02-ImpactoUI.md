# DOC-130 — Interfaz

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)
- Corte: planificación revisada por Codex el 2026-11-30; producto aún sin implementar.

## Superficies UI

Detalle de archivo en ImportacionCarpetasVista, estado de operación en ImportacionCarpetas y transporte ASMX en ImportacionCarpetasApi. Mostrar Corregir nombre solo tras consulta autorizada, original/efectivo, motivo obligatorio y explicación sobre índices. La consulta pública ofrece motivos legibles cuando no es elegible.

Ante reserva sin inicio: Recuperar archivo → consultar revisiones → corregir. Corregir mantiene detención y exige otra acción para Reanudar importación o Continuar importación. Respuesta perdida requiere consulta por clave; doble clic y respuestas de otro recurso no repiten efectos. Filtros no deben ocultar la recuperación del recurso ya seleccionado.

## Validacion visual

NO_EJECUTADO para la nueva función: aún no hay formulario implementado. La tarea 5.7 exige teclado, foco inicial/restaurado, etiquetas y errores asociados, mensajes accesibles, nombres escapados y pantalla estrecha. La futura QA con fixtures locales se registra separada de E2E autenticada. No se considera acreditada por capturas históricas.
