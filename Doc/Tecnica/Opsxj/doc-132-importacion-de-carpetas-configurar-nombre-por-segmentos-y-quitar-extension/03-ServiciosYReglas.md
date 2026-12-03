# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

Resolvedor puro compartido por ensayo/preparación. Objetivo opcional fuera de Valores, incluido en hashes clásico/segmentado, sellado por archivo al confirmar y validado focalmente con LIMIT 2. Capacidad y autoridad se comprueban antes de reservar/escribir. Intención RA, asignación DA de una columna y resultado RA tienen commits distintos. La recuperación explícita nunca repite el escritor. En V1 el retorno y el checkpoint INCIERTO se publican juntos; la prueba de interrupción del hilo acredita su reconciliación local.

Reserva/relectura componen la huella interna DOC130 con la envoltura DOC132, conservando el JSON del vínculo anterior. Corrección comprobada en IIS sobre67/4133: un almacenamiento y reconciliación confirmados; PASS posterior de lectura física/reapertura. [Verificación final y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md).

## Ampliación de diagnóstico — 2026-12-03

Reapertura posterior por grabación120018:95/96 tareas,17.4 pendiente. La reserva de recepción independiente no admitía el estado PENDIENTE_VERIFICACION que sí ofrecía el cliente. Corrección73edcedd activa en IIS, motivos concretos y referencias API/Vista actualizadas para evitar caché antigua.51 grupos/2nativas/72cliente y5browser adicionales PASS. El4134 conserva una incertidumbre histórica sin causa acreditada. Ver doc132-video120018-recepcion-independiente-20261203.md; el estado92/92 siguiente corresponde al checkpoint anterior.

Estado final:92/92 tareas. Candidato activo en IIS local; E2E real eff0fea4776a PASS sobre lote69/archivo5155, un documento, causa/historia/cursor y recuperación del mismo intento verificados.564HTTP/109SELECT/una sesión, exit0 y secretos liberados. Detalle en doc132-diagnosticos-e2e-20261203.md. Los párrafos siguientes conservan la preparación y sus límites históricos.

RegistrarMotivo observa motivos acreditados sin repetir puertos. RegistrarTecnico es independiente de captura/persistencia y contiene sus propios fallos. Reconciliación, adaptadores, recepción, originales, limpieza y repositorio conservan sus predicados/estados. La respuesta de respaldo puede permanecer INCIERTO aunque exista un estado durable confirmado, hasta poder leerlo; se preservan IDs y no se fabrica una confirmación.

La aprobación acotada del2026-12-03 permite observar la excepción en el Catch de AlmacenamientoDocumentoProduccionDocumental solo si hay captura de importación. Un Try/Catch independiente contiene fallos de consulta/registro; el retorno histórico sigue intacto. Tipos conocidos conservan categoría segura; excepciones desconocidas mantienen su límite. No se interpreta Exception.Message ni cambia la certeza del efecto.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. Las dependencias15.3/16.7 están resueltas; la aceptación real y sus límites constan en doc132-diagnosticos-e2e-20261203.md.

## Continuación local de índices — 2026-12-03

Coordinador/catalogo operativo reautorizan propietario/destino, integridad/historia sin inicio y capacidad física sellada. Persistencia RA atómica, CAS e idempotencia propios; reserva liga la proyección y V1/V2/recuperación la conservan sin segundo escritor.
