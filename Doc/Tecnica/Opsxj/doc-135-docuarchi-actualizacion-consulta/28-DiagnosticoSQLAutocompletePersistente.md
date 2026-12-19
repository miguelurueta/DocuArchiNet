# Diagnostico SQL del autocomplete persistente — DOC-135

Fecha local: 2026-12-18. Solicitud del usuario: actuar sobre el problema persistente de rendimiento con criterio de arquitectura SQL. Este corte mide y prepara una decision concreta; no instala una correccion ni cambia la semantica del producto sin resolver esa decision.

## Problema observado y frontera de evidencia

Video 20:32:02, 53,1 segundos: al inicio una consulta exacta ya tiene una fila mientras el aviso bajo el input indica GAB_QUERY_TIMEOUT/Puedes escribir el valor. Alrededor de 00:31 vence otra sugerencia; al final aparecen 41 documentos con el aviso de sugerencias todavia visible. Esto acredita confusión entre resultado documental y estado del autocomplete, no prueba que haya fallado la consulta de documentos o que el timeout naciera en una etapa SQL concreta de produccion. Tambien se ven textos estaticos con mojibake. El video no contiene EXPLAIN, respuesta Network o evento privado del servidor para determinar su plan/etapa real.

El codigo confirma: bindAutocomplete envia IdGabinete/Termino/CampoTexto; no transmite Coincidencia. BuildSuggestions y los planes de cobertura usan Contiene. Por eso seleccionar Exacto cambia la consulta documental pero no la busqueda de sugerencias. Si las columnas no tienen metadatos/indice/collation compatibles, el servicio conserva el fallback global con CAST; la decision depende de metadatos de servidor, no del usuario. No se afirma que ese sea el plan que utilizo produccion sin su evidencia.

## Medicion nueva

Laboratorio existente autorizado: MySQL 5.7.44, MyISAM, utf8_general_ci, 7.100.000 filas sinteticas, 11 indices originales. Sin DDL, DML, cambio global, cache de aplicacion ni aumento de plazos. key_buffer_size=268435456, indices=649437184 bytes. Se usa doc135_reader/loopback; secretos solo en memoria. Se verifico el estado completo con lab.cjs status antes de medir.

probe.cjs reproduce mediante mysql2 los planes del codigo disponible: fallback CAST, cobertura textual con elegibilidad DBT y revalidacion final, prefijo directo y igualdad directa. No es una invocacion .NET/HTTP: permisos/metadatos se excluyen y el conjunto es sintetico. EXPLAIN se ejecuta antes del cronometro; un intento por caso, orden fijo, query cache deshabilitada por sesion, max_execution_time hasta 10 s y presupuesto restante para el camino de cobertura. No se vacia la cache del SO ni se afirma cache fria/caliente. No se calcula p95 o SLA con una muestra.

| Caso | Fallback CAST ms | Cobertura Contiene ms | Prefijo ms | Igualdad ms |
|---|---|---|---|---|
| Nombre frecuente | 10010.091 (timeout) | 1164.709 | 19.153 | 1.604 |
| Subcadena rara dentro del nombre | 10007.452 (timeout) | 8075.228 | 1.562 | 1.148 |
| Nombre inexistente del video | 10002.44 (timeout) | 2625.945 | 2.05 | 1.777 |
| Identificador inexistente del video | 10008.777 (timeout) | 9449.706 | 1.743 | 1.613 |

Son 16 casos, incluidas cuatro expiraciones 3024. COMPLETE_COMPARISON significa que termino la comparacion, no un PASS de rendimiento. Los tiempos incluyen operaciones de sesion del conductor dentro de la muestra; no son tiempo puro de CPU SQL. Handler_read_next es contador de pasos del motor, no Rows_examined. La cobertura para los casos raros/vacios alcanzo aproximadamente 7,1 millones de pasos; la propuesta de prefijo hizo una busqueda de clave y cero pasos siguientes en los vacios. En el caso frecuente, cobertura hizo 887.895 pasos siguientes frente a 80 del prefijo.

EXPLAIN del fallback: ALL, sin key, temporales/filesort. Cobertura: type=index, razonsocial_01/nit_01, usando indice pero sin acotar el rango de la subcadena. Prefijo: type=range sobre esos mismos indices. Igualdad: type=ref. El hecho de que key muestre un indice no prueba por si solo un acceso selectivo.

La subcadena rara devuelve una sugerencia con Contiene y ninguna con Prefijo: NO son algoritmos equivalentes. La muestra frecuente devolvio el mismo digest en ambos, pero eso no elimina la diferencia demostrada por la rara. Cuando fallback y cobertura completan se comparan digests; en esta corrida todos los fallback agotaron plazo, por lo que no se acredita equivalencia nueva entre esos dos por un timeout. Los oraculos historicos del informe 13 conservan su nivel y no se renuevan aqui.

## Decision arquitectonica recomendada

1. Autocomplete por inicio del valor, explicitamente presentado al usuario, limitado al campo autorizado seleccionado. Conservar los tres modos de la consulta de documentos. No transformar silenciosamente Contiene documental en Prefijo.
2. Predicado textual parametrizado directamente sobre la columna. Para un campo numerico, utilizar los intervalos de prefijo equivalentes ya probados cuando su tipo fisico lo permite; no forzar CAST/rango inventado para todos los tipos. Los endpoints/consumidores anteriores que no solicitan el modo nuevo conservan su compatibilidad.
3. Al iniciar Buscar, invalidar el timer, transporte y resultado de sugerencias y su aviso. Una respuesta antigua no puede repintarlo; tampoco se debe ocultar un error de la propia consulta documental. La cancelacion fetch no acredita cancelacion del comando MySQL ya iniciado.
4. Validar en servidor indice completo, tipo y collation reales con el SQL de solo lectura preparado. No crear otro indice de RAZONSOCIAL/NITCEDULA: ya existen en el DDL aportado y bastaron para estos planes de prefijo. No modificar motor/driver, key_buffer_size global o almacenamiento para resolver este corte.
5. Si es obligatorio sugerir subcadenas en cualquier posicion, mantenerlo como requisito y evaluar un indice auxiliar de subcadenas con coste/sincronizacion/consistencia propios. FULLTEXT por palabras no es sustituto equivalente; no se introduce esa infraestructura por conjetura.

La decision sobre sugerencias por inicio frente a cualquier posicion se solicito al usuario porque cambia los valores sugeridos. Hasta resolverla, no se implementa ese cambio dependiente. 16.3 permanece abierta; la cache 16.5 no se presenta como solucion ni se implementa en este corte. Escala 8.1/8.3/8.4 y aceptacion productiva mantienen sus gates. Los errores y tiempos productivos requieren su propia referencia/evento, version/motor y plan: no se extrapolan los milisegundos locales.

Fundamento del acceso por rango: [manual oficial MySQL 5.7, Range Optimization](https://downloads.mysql.com/docs/refman-5.7-en.pdf#page=1478). Un patron constante sin comodin inicial admite rango BTREE; el resultado de EXPLAIN de este laboratorio demuestra su aplicacion concreta. La pagina HTML antigua redirige a una version posterior; no se usa esa redireccion para afirmar la version productiva.

## Entregables y evidencia

SQL listo para comparar planes en la base DA seleccionada: tools/e2e/labs/doc135-query/diagnose-autocomplete.sql. Contiene solamente SELECT de metadatos, SHOW y EXPLAIN; no ejecuta carga ni agrega indices. Sus literales son sinteticos y el usuario debe seleccionar la base de gabinete antes de ejecutarlo. Mostrar un plan no mide su tiempo real.

Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-autocomplete-sql/result.json, SHA-256 eadb8e23bf25e772fbe5c247edd611e313319befd7392d03679c77477c308581. Conductor privado probe.cjs, SHA-256 940275384c3be778b056ee3f4cea47a11f7b0b62dbaa9965bfe034cb07e3206b; el resultado registra hashes de builder/service leidos. Ninguna contraseña/cookie/cadena aparece en consola o en este informe. No hubo cambios de codigo productivo, almacenamiento, configuracion o DLL activa en este corte; tampoco instalacion/publicacion o nuevas importaciones.

Control final: el archivo SQL fue ejecutado contra Docker con lector SELECT y sus ocho sentencias (cinco EXPLAIN) terminaron correctamente; evidencia privada sql-check.json. OpenSpec estricto y diff-check PASS. Al comprobar el bin local se observa SHA-256 3E2538088F88342876BFDD276A329A483251B13B1A6742A082AC8E58A3A4CFA3, diferente del B1C1...9492 del corte anterior. Este ensayo no compilo, copio ni instalo ese ensamblado; la observacion no acredita su cualificacion ni permite atribuirle los tiempos Docker. Se conserva el archivo existente.
