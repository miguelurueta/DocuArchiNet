# DOC-133: restauración textual implementada

Fecha:2026-12-09. Código local de13.1–13.6 y comprobación de15.1/15.2 terminados. **66/71 tareas verificadas;5 pendientes:**8.6 histórica,14.3,14.4,15.3 y15.4. Ninguna prueba local acredita por sí sola reparación del lote76 o aceptación operativa integral.

## Operación de producto

`ConsultarRestauracionDocumento` comprueba el contexto autorizado, el intento incierto V2 completo, su creación/procedencia y las relaciones exactas de gabinete/inventario/índice. La ruta sale de `registro_producion_documental.RUTA_ARCHIVO` en la misma transacción y bajo las identidades/propietario acreditados. Un inventario compartido por otro archivo del lote deniega. No se obtiene la ruta por nombre, del visor o del navegador.

El proveedor retiene en exclusiva tanto el original recibido como el PDF almacenado. Exige NTFS local, ancestros fijados sin enlaces, identidad nativa, cabecera PDF, bytes y SHA256 correspondientes al original recibido. Una previsualización transformada o un archivo de igual contenido sustituido después de la observación no concede reparación. Los handles permanecen abiertos hasta commit o rollback; no se reutiliza el streaming con compartición de escritura/borrado.

La consulta emite una observación protegida de cinco minutos vinculada a contexto, vista/revisiones y prueba física. `RestaurarMetadatosDocumento` recibe sólo lote/intento/revisión/observación/clave opaca. El servidor obtiene los esperados del snapshot y los overlays/objetivo sellados. Revalida autorización y caducidad dentro de la operación.

Una conexión/transacción contiene catálogos, locks, modificación, comparación, confirmación del mismo intento y consolidación A. Orden: lote→raíz→archivo→intento→inventario→gabinete→índice. La allowlist admite únicamente `ra_cert_indice_expediente.segundo_nombre`, `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO` y `NOMBRE` del gabinete cuando exista y corresponda. Todos los valores son parámetros; CAS usa conversión común a utf8 e igualdad binaria que conserva NULL. Un listado ya correcto no se actualiza al reparar el índice. No se invoca el escritor ni se cambia el PDF, tipología, índices efectivos, origen, manifiesto, huellas o IDs.

La comprobación reutiliza el comparador documental completo. Sólo si coincide confirma el intento/archivo; la consolidación común mantiene antecedentes desconocidos y la pausa. Un fallo en escritura, verificación, auditoría, consolidación, autorización o prueba física revierte la transacción. El evento de negocio `RESTAURAR_DOC_V1` conserva anterior/nuevo, hashes de prueba/contexto/snapshot/resultado y revisiones; no se publica en diagnóstico técnico. Su lector también acredita el objetivo del listado durante consolidación, sin inventar una intención DOC132 anterior.

`ConsultarResultadoRestauracion` distingue un commit de una respuesta perdida. Replay autorizado devuelve el resultado durable sin abrir nuevamente el PDF ni repetir cambios. Una clave usada con otra solicitud se rechaza. Los lectores causal y de listado rechazan versiones, actor, ámbito y contenido adulterados.

## Interfaz y prevención

Revisar documento → **Comprobar reparación** → valores actual/esperado → **Restaurar y verificar**, con confirmación explícita. No se encadenan guardar o reanudar. La interfaz escapa los textos y conserva espacios/Unicode/NULL. Una observación vencida o capacidad insuficiente impide confirmar. Después de respuesta ambigua ofrece **Consultar resultado de restauración**, sin retry automático; sólo lote/clave opaca quedan en la referencia de sesión.

Antes de reclamar un nuevo almacenamiento, la composición valida longitud/charset reales del nombre técnico, listado y NOMBRE opcional del gabinete. `latin1` usa la representabilidad MySQL ya caracterizada; no convierte guiones ni repara mojibake automáticamente. Un nombre incompatible se rechaza antes de crear el intento.

## Evidencia local

| Comprobación | Resultado |
|---|---|
| Restauración nativa |14 casos PASS; NTFS real local, servicio/núcleo de reparación/reconciliación reales y dobles de SQL, catálogos y transacción. Incluye ocho puntos de fallo, identidad física, tres textos y listado sellado, ASMX/CSRF, preclaim y codecs. |
| Navegador nuevo |6 casos PASS: texto escapado/cancelar, una reparación, doble clic, acuse perdido, original no acreditado y caducidad. Transporte simulado, sin IIS autenticado. |
| Regresión cliente |58/58 PASS: API, reparación, revisión, continuidad, recuperación anterior, controles independientes y manifiesto de fuentes. |
| Arnés DOC110 completo |2 entradas PASS; incluye restauración y regresiones anteriores. Sin conexión real SQL. |
| Despliegue/retorno |Paquete, guardián, límites y observación IIS pasan; la prueba ACL inicialmente encontró SeSecurityPrivilege en el sandbox y pasó3/3 al repetirse fuera del sandbox sobre una carpeta temporal de pruebas. No cambió ACL de la aplicación. |
| Build y binarios |0errores/309advertencias;1015 inputs derivados del proyecto; candidato y retorno conservan D-06 estricto y leen los cuatro protocolos. Prueba de lectores v3 PASS1/1, sin omisiones. v1/v2 no acreditan restauración. |
| Trazabilidad/congelamiento |Escritor/baseline conservados; excepción exacta DOC132/D-12 y FAIL original visibles. No hay diferencia nueva en el escritor ni script SQL de migración. |

Candidato SHA256 `360224e8985d215c7c5280775c31e1f83b07c7a535d1185a5b291a795b845658`; retorno compatible `c36efa42b438265f2a9f0b33607670c42db6fc787c3acf698a51138616269527`. Builds excluidos: `.tmp/doc133-restoration-build-b0cc9e251d514c0ab31f18955dc49f03` y `.tmp/doc133-restoration-return-b0cc9e251d514c0ab31f18955dc49f03`. Logs `.tmp/doc133-restoration-{native,browser,full-native,client-regression,reader-proof,icwork-escalated}.log`. La sonda compilada usa `DOC133_RESTORATION_CANDIDATE`/`DOC133_RESTORATION_RETURN`; sin ambas referencias informa omitida, no certificada.

## Instalación para validación manual

Paquete preparado `75d101cc00b8b7390ec31ac7a8eff8f9`, ventana nueva `9240a03876c1d9c7ba7041f866d26281`: seis assets, quince minutos máximos de ejecución de despliegue, mantenimiento propio breve, tres GET públicos de comprobación, cero SQL operativo o sesiones autenticadas del agente. Conserva ICWork/ACL y baseline observada; sin reinicio de pool. Respalda los originales y prepara recuperación íntegra al retorno compatible. `--check` terminó PASS; **preparar/comprobar no autoriza ni instala**.

La DLL observada antes de activar es7ac4cd6c... de origen no atribuido, preservada en disco y prevista como respaldo forense. No se la usa como retorno compatible tras eventos nuevos. Una instalación eventual para prueba manual LOCAL no sustituye14.3/14.4 ni autoriza automáticamente reparar/reconciliar/reanudar/guardar76. Las ventanas anteriores permanecen consumidas.

La prueba MySQL real con fallos/concurrencia y el E2E IIS de tres archivos requieren su alcance propio. Hasta registrar una activación nueva confirmada, no se debe anunciar que esta versión está disponible para probar.
