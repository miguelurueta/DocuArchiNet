# DOC-130 — Contratos e integración

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)
- Corte: planificación revisada por Codex el 2026-11-30; producto aún sin implementar.

## Contratos e integraciones

ConsultarCorreccionNombre y CorregirNombreArchivo son operaciones nuevas propuestas dentro del ASMX existente, usando guard, token, sesión y sobre RespuestaPerfilImportacion. La consulta recibe lote/archivo y clave opcional; la mutación además revisiones de archivo/lote, versión de corrección, clave, nombre y motivo. Nunca recibe empresa/actor ni rutas físicas como autoridad. [Diseño](../../../../openspec/changes/doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/design.md) detalla campos, límites y errores.

El historial append-only ra_integracion_nombre_correccion conserva el resultado idempotente. ra_integracion_intento_nombre vincula solo intentos corregidos en la misma reserva. La evidencia V2 histórica y la preimagen de solicitudes sin corrección mantienen su forma. ValoresHash de la ruta nueva contrasta la proyección documental fijada; el original/RecepcionHash no cambian.

Copia de trabajo, legacy, retorno, documento, gabinete, inventario, incorporación y comprobación usan el mismo nombre fijado. La confirmación resuelve el mismo ArchivoId y consolida sin duplicados ni reducción del inventario de entrada. La compatibilidad exige lectores nuevos mientras existan vínculos nuevos; falta de esquema impide las correcciones y se comunica sin ejecutar DDL automático.
