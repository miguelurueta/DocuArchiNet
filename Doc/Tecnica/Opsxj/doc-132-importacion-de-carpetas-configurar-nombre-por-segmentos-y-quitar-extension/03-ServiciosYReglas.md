# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

Resolvedor puro compartido por ensayo/preparación. Objetivo opcional fuera de Valores, incluido en hashes clásico/segmentado, sellado por archivo al confirmar y validado focalmente con LIMIT 2. Capacidad y autoridad se comprueban antes de reservar/escribir. Intención RA, asignación DA de una columna y resultado RA tienen commits distintos. La recuperación explícita nunca repite el escritor. En V1 el retorno y el checkpoint INCIERTO se publican juntos; la prueba de interrupción del hilo acredita su reconciliación local.

Reserva/relectura componen la huella interna DOC130 con la envoltura DOC132, conservando el JSON del vínculo anterior. Corrección comprobada en IIS sobre67/4133: un almacenamiento y reconciliación confirmados; PASS posterior de lectura física/reapertura. [Verificación final y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md).
