# DOC-132: corrección confirmada, documento creado y acuse pendiente

Ventana `36b19e9241cd52be74e08bfa99aa1b32` autorizada expresamente para continuar70/5156, CONSUMED_STOPPED. Fuente/driver `983332be85625f2f8637a9c4b19020b3ce8dab66`, DLL activa `4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9`. No repetir la ventana ni enviar otro ALMACENAR, otra corrección, recepción o creación sobre estos recursos. Conservar perfil35/publicación56/plan124/lote70/raíz93/archivo5156.

## Evidencia real

| Control | Resultado |
| --- | --- |
| Cuenta/destino |IIS local, cuenta141/empresa2, nivel7/gabinete43 |
| Recursos nuevos |planes1→1, lotes1→1 y expedientes44→44 |
| Documentos |917→918: un documento añadido |
| Corrección |una llamada CorregirIndicesArchivo HTTP200/Win32=0,53408ms; consulta posterior HTTP200/Win32=0,52253ms |
| ALMACENAR |una solicitud; IIS HTTP200/Win32=64,331605ms, terminada11:55:33UTC |
| Espera del cliente de almacenamiento |180000ms; respuesta no confirmada |
| Lectura posterior de perfil |ObtenerPerfil HTTP200/Win32=64,121637ms; terminó a la misma hora que ALMACENAR |
| Conteos/control final |POSTFLIGHT COMPLETE, SOURCE_POSTFLIGHT FAILED |
| Presupuesto |250HTTP/54SELECT/una sesión; stopped=true |
| Código emitido |DOC111_LISTING_TRANSPORT_NOT_CONFIRMED |
| Consola |STOPPED, secretos liberados a11:54:02UTC |

La corrección conjunta pasó respuesta, consulta por clave y controles SELECT de persistencia/original antes de enviarse ALMACENAR. Por tanto se acreditó la corrección de MODELO y nombre en RA; el valor final DA y la identidad/checkpoint del documento siguen sin verificarse. El servidor terminó la solicitud de almacenamiento después de que el cliente y sus controles finales hubieran terminado. Su HTTP200 tardío y el documento añadido no sustituyen la comprobación del resultado de dominio, intento, IDs y gabinete. No declarar PASS global ni completar18.19 por estos datos.

El conteo de documentos prueba un efecto y hace obligatorio impedir otra invocación del escritor. Los IDs de documento/inventario aún no se publicaron en la evidencia del runner. La conservación completa de perfiles no se acreditó: SOURCE_POSTFLIGHT falló por transporte en una lectura; no convertirlo retrospectivamente en COMPLETE. Tampoco se alcanzaron los controles físicos ni historia/cursor/reapertura de esta ventana. La coincidencia de terminación de los dos requests es compatible con espera de sesión, pero los logs no miden el SQL interno ni prueban por sí solos el origen de los331,6s. La latencia queda como hallazgo pendiente dentro de18.19; no se elevó otra vez el timeout ni se reintentó para producir un PASS.

La revisión posterior sólo leyó los resultados locales y log IIS con salida restringida a rutas/estados/tiempos. No abrió conexión SQL ni hizo peticiones HTTP adicionales. Metadatos y resumen saneado del log están excluidos en `.tmp/doc132-indices-window-36b19e9241cd/`.

## Control exclusivamente SELECT preparado

`verifyStoredSelect` en el soporte DOC132 compone los controles SELECT existentes DOC111/DOC117 y el puente ODBC existente. Se prepara una consola propia sin sesión de aplicación ni HTTP; máximo90 SELECT/10min, primer fallo inesperado detiene/sin retry. Necesita autorización posterior y cuenta MySQL exclusivamente de lectura, dos valores privados. No usa la autorización consumida ni reutiliza sus secretos.

El control exige lote/archivo COMPLETADO, resultado y evidencia del intento CONFIRMADO iguales, un solo intento de almacenamiento y ninguno pendiente. Comprueba corrección conjunta/versiones/vínculo, histórico MODELO con comilla frente al valor propuesto, nombre original, hash/bytes del original y documento físico por IDs mediante el mismo comprobador ya usado por la E2E. Consulta los diagnósticos persistidos y las configuraciones/reglas publicadas54 y56 contra sus metadatos de referencia; vuelve a leer estado/correcciones sin cambio. No afirma que esa comprobación de publicaciones sustituya la comparación completa fallida de los objetos de perfil de la ventana anterior. El resultado distingue explícitamente metadatos originales e historia SQL de PDF físico/API de historia/reapertura.

Si no hay checkpoint confirmado o las evidencias discrepan, se detiene antes del control físico y no intenta corregir, almacenar, cerrar reservas ni recuperar. Una aprobación de este control tampoco autoriza esas operaciones. Si confirma checkpoint e intento, publica sólo los IDs necesarios para identificar el documento. Scripts, manifiestos, autorización y resultados quedan en `.tmp/doc132-indices-select-<nonce>/`, excluidos; estado inicial PREPARED_NOT_AUTHORIZED.

130/130 pruebas locales PASS en las ocho suites de protocolo existentes. Se añadieron seis casos para control SELECT completo, checkpoint no confirmado, original cambiado, historia ausente, negocio cambiado y autorización con efectos. HTTP/SQL/catálogos físicos se simulan en esas pruebas; no son consultas reales ni aceptación del documento. Log excluido `.tmp/doc132-indices-20261203/e2e-readonly-protocol.tap`. VB/JS/SQL de producto, escritor y DLL no cambiaron. Progreso113/116;17.4/18.19/18.20 siguen pendientes.

## Control SELECT ejecutado: checkpoint confirmado y consulta física detenida

La autorización de herramienta para un control independiente exclusivamente SELECT abrió la ventana `3bf07bcd92762fd26f65ed2d4eee1e7f`, sobre052a3806. Se detuvo al primer fallo tras19 SELECT, cero HTTP/sesiones de aplicación/efectos; secretos liberados. El código fue `DOC111_SELECT_FAILED`, en la consulta conjunta del documento físico, sin detalle de columna conservado. No atribuir la causa exacta de ese fallo a NOMBRE u otra columna sin catálogo observado.

Antes del fallo se confirmaron lote/archivo COMPLETADO, evidencia/checkpoint de un único intento CONFIRMADO y los IDs **documento5920/inventario27323/intento8017**. También pasaron versiones de corrección conjunta, valor MODELOPRUEBA en la superposición RA, vínculo al intento y hash/bytes del original. La lectura física de los valores DA y las comprobaciones posteriores de historia/publicaciones no terminaron; no existe PASS global. Referencia saneada y resultado excluidos en `.tmp/doc132-indices-select-3bf07bcd9276/`.

Se endureció el comprobador físico compartido: consulta metadatos de gabinete/inventario/índice antes de proyectar datos, exige todas sus columnas obligatorias y registra sólo nombres/tipos de columnas en la evidencia local. NOMBRE se consulta cuando existe; si está ausente sólo permite proyectar NULL cuando el catálogo no lo declara visible. Un NOMBRE físico oculto con valor incorrecto sigue fallando. Un campo obligatorio ausente detiene antes del SELECT principal. Es una adaptación basada en el catálogo que leerá el control siguiente, no una certificación de cuál columna falta ahora. No se altera el gabinete ni se añade NOMBRE al producto.

145/145 protocolos locales PASS en nueve suites, incluyendo los14 casos DOC117 de documento por IDs. Cinco casos nuevos cubren NOMBRE físico ausente/oculto, ausente/visible, presente/oculto incorrecto, columna obligatoria ausente y nombre visible correcto; uno más fija el checkpoint conocido para impedir consultar un documento distinto. El control próximo queda ligado a5920/27323/8017, conserva90 SELECT/10min y requiere aprobación propia; no repite ninguna escritura. Su salida conserva fase/categoría de SQL y metadatos físicos, nunca credenciales, datos de conexión ni errores crudos. Log local `.tmp/doc132-indices-20261203/e2e-schema-proof.tap`. Aceptación y latencia siguen pendientes en18.19;113/116.

Resultado posterior: la lectura autorizada `a091b5452646401f44eca2ae562452df` terminó PASS con41 SELECT/cero efectos y confirmó5920/27323/8017, índices físicos y todas sus comprobaciones. Se observó NOMBRE físico ausente y el control pasó su variante opcional. [Acta final de18.19 y límites vigentes](doc132-indices-validacion-final-20261204.md). Los estados pendientes/detenidos anteriores son históricos; no se repitió almacenamiento.114/116,17.4 y18.20 abiertas.
