# DOC-132: causa del bloqueo de lote68 — 2026-12-03

## Causa comprobada

Seguimiento del diagnóstico visual anterior (`doc131-diagnostico-visible-20261203.md`). La grabación por sí sola no determinaba la causa. Dos ventanas privadas de lectura posteriores permitieron comprobarla, con 12 y 3 SELECT respectivamente, sin HTTP autenticado, recuperación ni SQL de escritura. Las credenciales se solicitaron en consola privada, no se conservaron y se liberaron al terminar.

Cuenta141/empresa2, nivel223, perfil29/versión54; lote68, raíz91, archivo4134, intento7998; expediente709, documento5913 e inventario27315. El documento, su inventario, incorporación, gabinete43, tipología y ocho valores de índice coinciden. El nombre del listado conserva el nombre anterior; existe intención durable de cambiarlo, sin resultado confirmado. El diagnóstico77 contenía RESULTADO_INCIERTO, sin puntos ni incidencias. La ruta V2 capturaba la excepción sin registrarla.

El nombre anterior contiene una tilde. La columna usa `latin1` y el parámetro `utf8`. Aunque ambos coinciden ordinalmente como texto, `CAST(columna AS BINARY)=CAST(parametro AS BINARY)` compara codificaciones distintas: devuelve falso. Convertir solo el parámetro tampoco resuelve la diferencia. Al convertir ambos a UTF-8 antes de comparar sus bytes, el SELECT devuelve verdadero. El valor tiene56 caracteres,56 bytes almacenados y57 bytes en UTF-8. Esta discrepancia provoca cero filas afectadas en la asignación condicional y conserva INCIERTO después de haber creado el documento.

Evidencia local excluida: `.tmp/audit-lote68-20261203/report.json` y `.tmp/probe-lote68-charset/report.json`. Las revisiones permanecieron iguales durante las consultas. No se publican nombres de usuario de acceso, contraseñas, SQL con valores privados, cookies ni cadenas de conexión.

## Corrección

La asignación del nombre convierte columna y parámetro a `utf8` y conserva `CAST(... AS BINARY)` en ambos lados. Se mantienen igualdad exacta, IDs, autorización, relaciones de expediente/gabinete, intención, una columna modificada y verificación ordinal posterior. No cambia el escritor compartido ni se usa una collation que ignore mayúsculas, tildes o espacios.

La ruta V2 registra ahora los fallos de escritor, comprobación y persistencia en los puntos de diagnóstico existentes, respetando los filtros de interrupción y sin retry. V1/V2 registran además un motivo seguro cuando la comprobación devuelve falso o el retorno no confirma los datos esperados. Los conflictos de asignación incluyen NOMBRE_LISTADO_NO_CONFIRMADO. Los códigos principales y estados del protocolo permanecen iguales.

La interfaz proyecta únicamente puntos y motivos de un catálogo cerrado, elimina duplicados y limita los puntos a cuatro. Muestra el punto de la fase y la causa segura, sin usar mensajes arbitrarios del proveedor ni respuestas legacy. Los registros históricos vacíos no se reescriben ni adquieren una causa inventada.

## Verificación y recuperación

Se reutilizan el harness nativo DOC110/DOC132 y las suites de diagnóstico DOC131/DOC120 y corrección DOC130. La regresión del nombre con tilde falló con el predicado anterior y pasó con el corregido; el SELECT real confirma independientemente el mismo resultado. Se conservan rechazos por cambio de mayúsculas/espacios, identidad ajena, ambigüedad y repetición. La prueba V2 verifica tanto excepción de comprobación como conflicto de nombre, comprobación falsa y retorno no confirmado: un escritor, una observación durable y diagnóstico conservado. Chromium verifica causa y punto visibles con1021 archivos y exclusión de marcadores privados.

El build se genera fuera de `bin`, en `.tmp/doc132-unicode-20261203/build/`. La activación local utiliza hashes fijados, respaldo doble y ACL preservada; no ejecuta negocio. Los resultados de pruebas, build y activación se guardan en esa carpeta excluida.

Resultado final:41/41 pruebas de interfaz/diagnóstico/corrección y2/2 pruebas del harness nativo PASS; build .NET Framework4.6.1 sin errores, con advertencias preexistentes. Logs `regression-ui-final.log`, `regression-native-final.log` y `build-final.log`.

El lote real no se declara recuperado por aprobar pruebas sintéticas. Su documento ya existe: debe verificarse el mismo intento7998 mediante la acción de reconciliación de la aplicación. No se debe volver a ALMACENAR el archivo ni avanzar los otros1020 archivos como parte de esta recuperación. La corrección no modifica el dato real hasta que se ejecute esa acción autorizada.
