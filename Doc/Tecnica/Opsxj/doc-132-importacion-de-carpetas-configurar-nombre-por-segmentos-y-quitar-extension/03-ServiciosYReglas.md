# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

Resolvedor puro compartido por ensayo/preparación. Objetivo opcional fuera de Valores, incluido en hashes clásico/segmentado, sellado por archivo al confirmar y validado focalmente con LIMIT 2. Capacidad y autoridad se comprueban antes de reservar/escribir. Intención RA, asignación DA de una columna y resultado RA tienen commits distintos. La recuperación explícita nunca repite el escritor. En V1 el retorno y el checkpoint INCIERTO se publican juntos; la prueba de interrupción del hilo acredita su reconciliación local.

Reserva/relectura componen la huella interna DOC130 con la envoltura DOC132, conservando el JSON del vínculo anterior. Corrección comprobada en IIS sobre67/4133: un almacenamiento y reconciliación confirmados; PASS posterior de lectura física/reapertura. [Verificación final y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md).

## Ampliación de diagnóstico — 2026-12-03

RegistrarMotivo observa motivos acreditados sin repetir puertos. RegistrarTecnico es independiente de captura/persistencia y contiene sus propios fallos. Reconciliación, adaptadores, recepción, originales, limpieza y repositorio conservan sus predicados/estados. La respuesta de respaldo puede permanecer INCIERTO aunque exista un estado durable confirmado, hasta poder leerlo; se preservan IDs y no se fabrica una confirmación.

La aprobación acotada del2026-12-03 permite observar la excepción en el Catch de AlmacenamientoDocumentoProduccionDocumental solo si hay captura de importación. Un Try/Catch independiente contiene fallos de consulta/registro; el retorno histórico sigue intacto. Tipos conocidos conservan categoría segura; excepciones desconocidas mantienen su límite. No se interpreta Exception.Message ni cambia la certeza del efecto.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. DOC-132 no está listo para cierre mientras sus dependencias sigan pendientes.
