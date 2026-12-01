# DOC-130 — Implementación local

- Ticket: DOC-130
- Cambio OpenSpec: doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

Servidor autoriza sesión/token, propietario, empresa y destino. Exige RECIBIDO/NO_INICIADO, identidad confirmada, original retenido e historial probado sin inicio; rechaza actividad/incertidumbre. Una reserva sin inicio se recupera primero.

Nombre y proyección se revalidan antes de corregir y antes de reservar. Historial, evento e incrementos CAS de archivo/lote son atómicos; replay idéntico devuelve su resultado y otra carga con la misma clave se rechaza. Descriptor, firma de solicitud y proyección quedan enlazados al intento; recuperación y consolidación conservan esa versión.

[Evidencia y funciones](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-implementacion-local-20261130.md).
