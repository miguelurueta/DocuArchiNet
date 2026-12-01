# DOC-130 — Resultado real del lote63 confirmado por SELECT

Continuación manual «continua», dentro del alcance ya autorizado de IIS local,
cuenta141/empresa2, nivel7/publicación47 y un único PDF de prueba. Se reutilizaron
los conductores DOC111/114/117 y sus controles SELECT; ninguna escritura se repitió.

## Resultado funcional confirmado

Plan115, lote63, raíz86, expediente705/relación1129, archivo4129. El lote, la raíz
y el archivo están completados, sin intento activo. Documento19271,
inventario27311, gabinete10; un único intento ALMACENAR7985, confirmado y cerrado.

Una corrección, versión1: original79.pdf y efectivo DOC130-79-corregido.pdf.
El hash del original coincide con el fixture PDF677bytes. El vínculo durable del
intento7985 fija esa versión y nombre. La comprobación DOC117 por IDs verificó
documento, gabinete, inventario, incorporación, índices y unicidad de un documento
en el expediente. Huella del control físico:
`5c6819ea6b2f85033d114912eb7cb9cfe7c43eb9f9ba9fd36b0c7f60994510b6`.

La DLL permanece activa con SHA-256
`718c11bb41b974bc1ecd57fb58064e89d3600bc4fa61b3482755a2b1e355f20f`.
Esta continuación no instaló SQL ni volvió a sustituir DLL/PDB.

## Ejecución E2E y control independiente

La E2E `bab1b9a1c301bcbd7c88c9bfb7c6ef6c`, fuentes47e04482, superó los seis
controles previos y creó los recursos indicados. El guion terminó STOPPED con
DOC111_REC_FAILED, postflight COMPLETE, a2026-11-30T23:05:04.049Z. No se presentó
como PASS ni se relanzó el almacenamiento. La excepción concreta no quedó
retenida por el filtro que solo conservaba errores DOC111; no atribuir una causa
precisa al comprobador o a la respuesta HTTP sin ese dato.

Para determinar el resultado persistido se efectuó un control independiente,
limitado al mismo lote63/archivo4129: ventana604f0b119da33d94a59fe0517542dfa4,
21 SELECT concluidos, cero HTTP/login de aplicación/escrituras y exit0 a
2026-11-30T23:12:36.1870706Z. Reutilizó snapshot/snapshotNombre y
verifyKnownDocument existentes. Confirmó el resultado funcional descrito arriba.
Ambas ventanas están consumidas y sus credenciales liberadas.

Los SELECT internos del recorrido E2E no se instrumentaron; no sumar los controles
conocidos como si fueran el total global. Las ventanas históricas previas y sus
fallos se conservan. Preservar115/63/86/4129/705/1129/19271/27311/7985; no crear
otra importación para sustituir la evidencia ni repetir comandos del archivo.

## Mejora del diagnóstico del ejecutor

El soporte ahora conserva categorías cerradas para el rechazo del comprobador
DOC117, controles DOC114 y errores locales de tipo/JSON, manteniendo ocultos los
mensajes privados. safeNameFailureCode en
tools/e2e/tests/support/doc130-correccion-nombre.cjs se usa únicamente para la
rama DOC130 del spec DOC111. La prueba de categorías/redacción se añadió a la
suite existente:132/132 pruebas locales de las siete suites pasaron. Esta mejora
no recupera retroactivamente la excepción original ni cambia su estado STOPPED.

Los datos de ejecución, respaldos y resúmenes permanecen excluidos en
.tmp/doc130-implementacion/, incluido resultado-real-lote63.json. No se guardaron
credenciales, cookies o conexiones en Git. El SQL manual conserva solo sus dos
CREATE TABLE. El cambio sigue31/33; otra cuenta, concurrencia/acuse perdido,
recuperación e historial sin correcciones y el cierre integral siguen abiertos.
