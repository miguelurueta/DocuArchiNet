# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

Se reutilizan contratos de perfil/plan y endpoints de ensayo, preparación y recuperación; no se publica un endpoint de nombre libre ni otra reserva documental. El escritor usa DA y el listado RA: se exige identidad física acreditada, tabla base InnoDB y capacidad de longitud/charset. CHAR con espacios finales se rechaza porque no satisface la comparación exacta; VARCHAR/TEXT mantienen esos espacios. Sin correspondencia demostrada se bloquea antes del escritor. La calificación real pasó en esta instalación; el título se comprobó por sus IDs en RA/DA.

[Verificación final y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md).45/45 tareas; configuración y planes históricos conservados, sin DDL.

## Ampliación de diagnóstico — 2026-12-03

Reapertura posterior por grabación120018:95/96 tareas,17.4 pendiente. La reserva de recepción independiente no admitía el estado PENDIENTE_VERIFICACION que sí ofrecía el cliente. Corrección73edcedd activa en IIS, motivos concretos y referencias API/Vista actualizadas para evitar caché antigua.51 grupos/2nativas/72cliente y5browser adicionales PASS. El4134 conserva una incertidumbre histórica sin causa acreditada. Ver doc132-video120018-recepcion-independiente-20261203.md; el estado92/92 siguiente corresponde al checkpoint anterior.

Estado final:92/92 tareas. Candidato activo en IIS local; E2E real eff0fea4776a PASS sobre lote69/archivo5155, un documento, causa/historia/cursor y recuperación del mismo intento verificados.564HTTP/109SELECT/una sesión, exit0 y secretos liberados. Detalle en doc132-diagnosticos-e2e-20261203.md. Los párrafos siguientes conservan la preparación y sus límites históricos.

Excepción acotada aprobada a la protección histórica del escritor: siete líneas de observación en su Catch con captura activa y aislamiento de fallos. El archivo completo se compara con2031066e más esa inserción; firmas, SQL, IDs, retorno, cuerpo exitoso y transacciones permanecen iguales. El candidato está compilado en salida aislada, pendiente de activación y aceptación real16.7.

No cambian firmas ASMX, DTO públicos, SQL literal, tablas ni permisos. Se amplían catálogos de causas/puntos y el Campo existente admite referencias lógicas DOCUMENTO y ARCHIVO:id autorizado. El adaptador traduce solo nueve códigos exactos ya emitidos; no interpreta texto libre. El lector E2E existente admite ventana DOC132 versión3 cerrada y el rechazo planificado exige diagnosticFaultWindow específico antes de producir efectos.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. Las dependencias15.3/16.7 están resueltas; la aceptación real y sus límites constan en doc132-diagnosticos-e2e-20261203.md.

## Continuación local de índices — 2026-12-03

Métodos operativos aditivos ConsultarCorreccionIndices/CorregirIndicesArchivo; capacidadHash/capacidadEsperada protegen metadatos actuales sin modificar DTO históricos. SQL11-correccion-indices-mysql51.sql propone dos tablas RA; sin DDL automático ni aplicación con cuenta SELECT.
