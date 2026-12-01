# DOC130: lote64 completado; documento19272 confirmado por IDs

Pendientes actualizados2026-12-01 por decisión del usuario: [reutilización de concurrencia/otra cuenta y exclusión de N05 real](doc130-reutilizacion-evidencia-20261201.md). La lista final de este corte histórico queda sustituida por esa matriz; las ejecuciones STOPPED y el resultado funcional que siguen no se alteran.

El mismo lote64/archivo4130 quedó **COMPLETADO**, con un documento y el nombre final corregido. Se consumió únicamente la corrección restante y un almacenamiento;0 planes/lotes/expedientes/PDF nuevos, carreras repetidas, DDL, despliegues o retries. El resultado funcional se confirmó con un control SELECT independiente; el guion E2E original permanece STOPPED por timeout de su respuesta de almacenamiento.

## Evidencia real

Continuación expresa «continua», ventana `2285a487eeda9bc4babdfebadc2c957b`, fuentes `5149957`, IIS local/cuenta141/empresa2/nivel7/publicación47/gabinete10. Guion03:54:02–03:58:04 UTC2026-12-01 (noche local2026-11-30): `DOC111_NAME_CHECK_FAILED`, postflight COMPLETE, credenciales liberadas. Control final `fc832bc726a7ac49831fc2fea3ba9627`, **04:03:09–04:04:02 UTC**, CONSUMED_READ_PASS:21/21 SELECT RA/DA,0 HTTP/sesiones de aplicación/escrituras/retry y comprobador físico DOC117 por IDs PASS.

| Recurso | Resultado confirmado |
|---|---|
| Plan / lote / raíz / archivo | 116 /64 /87 /4130, mismos recursos existentes |
| Expediente / relación | 706 /1130, sin recrearlos |
| Documento / inventario / gabinete | 19272 /27312 /10 |
| Estados | Lote/archivo COMPLETADO, raíz COMPLETADA, recepción RECIBIDO, sin intento activo |
| Nombre original / final | `79.pdf` / `DOC130-final.pdf` |
| Historial | Versiones1 `DOC130-N02.pdf`,2 `DOC130-carrera-B.pdf`,3 `DOC130-final.pdf`; original79.pdf en las tres |
| Recepción / creación | Intentos7986 /7987 confirmados y cerrados |
| Almacenamiento | Único intento7988 ALMACENAR, CONFIRMADO y cerrado |
| Vínculo | Intento7988 ligado a versión3 |
| Original | Hash persistido coincide con el fixture677 bytes; no se reemplazó el PDF |
| Destino físico | DOC117 verificó documento, inventario, nombres, tipología, índices, incorporación y unicidad por IDs |
| Lote63 protegido | Huella antes/después idéntica; documento19271 conservado |

Huella de comprobación física: `7ec82453f0e02be2b62d5eb52c7363ce670e3ad652d4195407dd292cbbe1d7fc`. Metadatos/resultados saneados en `.tmp/doc130-implementacion/resultado-real-lote64.json`; fuentes originales y claims excluidos de Git. No se almacenaron contraseñas; se liberaron en ambas ventanas.

## Por qué el guion se detuvo

La inspección de IIS limitada a operación/fecha/estados/duración registró:

| UTC | Operación | HTTP | Duración | sc-win32-status |
|---|---|---|---|---|
| 03:55:41 | ConsultarCorreccionNombre | 200 |10708ms|0|
| 03:56:13 | CorregirNombreArchivo | 200 |21898ms|0|
| 03:56:33 | ConsultarCorreccionNombre | 200 |10234ms|0|
| 03:57:04 | ConsultarCorreccionNombre | 200 |10195ms|0|
| 03:58:38 | AvanzarLote | 200 |94639ms|64|

El conductor pasó el caso de respuesta de corrección omitida deliberadamente: comprobó el checkpoint SELECT, consultó la misma clave sin reenviar y avanzó al guardado. Su espera de corrección90s fue suficiente. El ALMACENAR todavía tenía el timeout30s heredado: su respuesta200 llegó tras94,639s, con la conexión del cliente cerrada. El servidor ya había confirmado el documento. El normalizador no reconocía la excepción saneada DOC110 de transporte y publicó CHECK_FAILED; la excepción original no se conservó y no se reconstruye su texto.

La primera inspección horaria terminaba03:58:06 y aún no incluía la respuesta de AvanzarLote. Se amplió únicamente la lectura hasta04:03:08; no se repitió el comando ni se forzó el flush de IIS. El control SELECT posterior confirmó la identidad única y los datos físicos. El guion detenido no se convierte retrospectivamente en PASS ni se afirma una nueva E2E después del ajuste.

## Ajuste final del soporte

Se conserva el transporte único. La política180s se aplica solo al ALMACENAR del lote/archivo vinculados a la ventana DOC130 existente coincidente; corregir conserva90s y las operaciones previas mantienen30s. El driver de continuación rechaza antes de HTTP otro recurso/fase o crear planes. Las políticas explícitas admitidas son30/90/180s, con un único envío y retry0. No se cambió la espera del producto ni su DLL. La latencia94,639s del servicio queda registrada; este ajuste es del conductor de prueba.

Los fallos futuros conservan categoría de transporte por operación y fase cerrada de continuación (por ejemplo STORAGE_COMMAND), saneadas otra vez por spec y CLI. El primer fallo sigue deteniendo los efectos; no se reenvía almacenamiento para comprobar una respuesta tardía.

**202/202 pruebas locales PASS** del soporte, transporte, DOC111/114/117, controles ODBC y leases; sintaxis del spec y OpenSpec estricto PASS. Log excluido: `.tmp/doc130-implementacion/continuacion64-transporte-final.log`. Todas las validaciones del ajuste180s son locales; el documento19272 no se volvió a almacenar para probarlo.

| Función | Ruta / ubicación | Entrada / resultado |
|---|---|---|
| `safePost` | `tools/e2e/tests/support/doc110-safe-request.cjs:2` | Transporte/opciones/etiqueta y política30/90/180s; respuesta o error saneado, retry0. |
| `createDriver` | `tools/e2e/tests/support/doc111-importacion-carpetas.cjs` | Sesión/perfil/autorización;180s solo para ALMACENAR del recurso de continuación y rechazo de otros efectos. |
| `safeNameFailureCode` | `tools/e2e/tests/support/doc130-correccion-nombre.cjs:102` | Error; categoría cerrada de consulta/corrección/avance si coincide con el mensaje canónico DOC110. |
| `safeNamePhase` | `tools/e2e/tests/support/doc130-name-continuation.cjs:11` | Fase; permite solo enumeración pública o null. |
| `runExistingFileWindow` | Mismo archivo, línea22 | Dependencias/ventana existente; presupuestos y controles anteriores, con fase de fallo y comprobación del vínculo versión3. |

## Estado y límites

Ventanas de ejecución y lectura consumidas, staging/recursos conservados. El presupuesto original quedó agotado: tres correcciones y un documento en el lote64. No reutilizar sus claims/leases ni repetir correcciones o almacenamiento. DLL718c11bb...5f20f activa, sin despliegues o cambios de producto en esta continuación.

OpenSpec permanece31/33,5.6/5.10 abiertos. Se acredita el resultado funcional del lote64 y la comprobación independiente. Siguen pendientes la recepción completa de respuestas de una carrera, otra cuenta propietaria de empresa2, recuperación con reserva probada sin inicio e histórico sin correcciones/filtros, y cierre integral. No crear otro lote ni iniciar esos casos por inferencia.

Remoto comprobado: main `b456fa3465a1264482a251676f5943c69cf30b17`; feature/DOC-130 aún no publicada.
