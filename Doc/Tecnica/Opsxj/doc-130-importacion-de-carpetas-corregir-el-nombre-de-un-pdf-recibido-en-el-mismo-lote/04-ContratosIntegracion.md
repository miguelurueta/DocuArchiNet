# DOC-130 — Implementación local

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

ConsultarCorreccionNombre y CorregirNombreArchivo son ASMX POST/JSON del servicio existente, con guard/sesión/sobre actuales. DTOs cerrados: consulta lote/archivo/clave opcional; mutación añade revisiones de archivo/lote, versión de corrección, clave, nombre y motivo. No reciben autoridad ni paths físicos.

Historial append-only ra_integracion_nombre_correccion y vínculo ra_integracion_intento_nombre. El vínculo reconstruye SolicitudHash desde baseHash, descriptor y huella de valores, comprobando la firma del intento. La ruta sin corrección y las evidencias V2 históricas conservan representación. V2 nuevo usa proyección fijada, manteniendo prueba del original.

[Evidencia y funciones](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-implementacion-local-20261130.md).
