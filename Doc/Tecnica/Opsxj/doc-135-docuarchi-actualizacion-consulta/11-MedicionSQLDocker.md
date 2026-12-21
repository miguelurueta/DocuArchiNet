# DOC-135: medicion SQL Docker y prefijos enteros

Corte 2026-12-18, solicitud de medicion y mejora SQL. Resultado: se incorpora una optimizacion localizada del prefijo entero con parametros nativos. Las busquedas Contiene y el autocomplete medidos siguen fuera del plazo; no se presentan como resueltos. El sitio activo no recibe esta DLL candidata.

## Ambiente y metodo

MySQL 5.7.44, MyISAM, utf8_general_ci, 7.100.000 filas sinteticas, Docker Desktop Linux, datos bind-mounted en D:, 2 CPU y 2 GiB por contenedor. Datos/indices: 1.310.280.864/649.437.184 bytes, once indices del DDL original. No DDL ni nuevos indices durante la comparacion. La version/configuracion/distribucion/hardware productivos no se han homologado con este laboratorio.

DumpQueryPlans.cs invoca GabineteQuerySqlBuilder y GabineteQueryRepository.ReadPhysicalColumns del ensamblado real. La proyeccion de fixture contiene ID, DBT, MATRICULA, RAZONSOCIAL, NITCEDULA, RECIBOCAJA, DATE1; los campos consultables del fixture son MATRICULA, RAZONSOCIAL, NITCEDULA, RECIBOCAJA. No son una captura de permisos/metadatos de la aplicacion productiva. benchmark.cjs enlaza sus parametros y ejecuta el SQL en mysql2 con la cuenta SELECT del laboratorio. No se mide el proveedor .NET, HTTP, serializacion ASMX, Session ni render de navegador.

Periodo UTC: 2026-12-18T05:11:45.569Z a 2026-12-18T05:13:30.679Z. Se programan tres repeticiones por alternativa, una consulta a la vez, alternando orden A/B; tras un fallo se omiten nuevos intentos de esa alternativa. SQL identico se registra como unchanged, no se fabrica un antes/despues duplicado. Query cache de MySQL desactivada solo en esa sesion; no se vacia cache de SO ni se certifican escenarios frio/caliente. El limite SQL de prueba es max_execution_time=10000, distinto del mecanismo CommandTimeout=10 del repositorio. El vigilante solo puede cancelar su propia consulta, sin cambiar variables globales.

## Resultados

Mediana de tiempos completados del cliente Node local, incluyendo transporte/lectura. Muestra pequena, no p95 ni prueba de carga. Los TIMEOUT no se convierten en una mediana exitosa ni en un factor exacto de aceleracion: la duracion anterior completa queda desconocida.

| Consulta MATRICULA | Anterior | Candidato |
|---|---:|---:|
| Prefijo poco frecuente `9913` | TIMEOUT (limite SQL 10 s) | 1.647 ms |
| Prefijo sin coincidencias `9999` | TIMEOUT (limite SQL 10 s) | 1.333 ms |
| Prefijo frecuente `5103` | 1080.995 ms | 1084.554 ms |
| Prefijo amplio `1` | 14.046 ms | 13.705 ms |
| Prefijo negativo `-12` | TIMEOUT (limite SQL 10 s) | 28.107 ms |
| Cero `0` | TIMEOUT (limite SQL 10 s) | 1445.468 ms |
| Ceros iniciales imposibles `00` | TIMEOUT (limite SQL 10 s) | 0.865 ms |

Control Exacto frecuente 510324: 1128.428 ms; Exacto poco frecuente 991337: 2.284 ms. Son el mismo SQL antes/despues. Contiene numerico, Contiene textual sin coincidencias y sugerencias textuales agotaron 10 s en este perfil; errores MySQL 3024, alrededor de 11,1 s observados por cliente hasta recibir la cancelacion. No prometer tiempo de pared de exactamente 10 s.

La exploracion previa tambien midio prefijo textual (aprox. 99 ms) y quitar CAST de sugerencias textuales. En este ultimo caso el plan cambio de ALL a recorrido de razonsocial_01, pero aun agoto el plazo; se descarto como correccion suficiente y no se modifica BuildSuggestions. La exploracion transcribia las formas SQL; los resultados principales anteriores usan los planes de clases compiladas.

Una segunda exploracion numerica uso candidatos DISTINCT del indice y EXISTS para DBT. En una sesion con limite ampliado a 60 s solo para comparar resultados completos, el original tardo 11.192 ms; la alternativa 13.056 ms en el primer intento y 2.047/1.974 ms en los siguientes. Los digests de las 15 sugerencias coincidieron. Se descarta como solucion estable de 10 s; no se atribuye esa variacion a cache fria/caliente sin medirla. Evidencia privada numeric-suggestion-probe.json, sin DDL ni cambio del autocomplete productivo.

## Causa y cambio

El prefijo numerico anterior usa MATRICULA LIKE @patron con conversion implicita y ORDER BY ID. Para 9913, EXPLAIN estima 54 filas por el LIMIT, pero la medicion registra 53.813 avances Handler_read_next antes del timeout. La alternativa usa rangos nativos, el indice existente matricula_01, seis accesos Handler_read_key y un Handler_read_next; mediana 1,647 ms. Estos contadores representan operaciones del motor, no se etiquetan como Rows_examined. EXPLAIN contiene estimaciones, no trabajo real.

IntegerPrefix permite ese plan solo con COLUMN_TYPE confiable para TINYINT/SMALLINT/MEDIUMINT/INT no ZEROFILL. Respeta signed/unsigned, un intervalo por longitud, cero, negativos, ceros iniciales y limites. Metadato desconocido, BIGINT/BIT/otros tipos, ZEROFILL y caracteres no ASCII conservan LIKE. Contiene, Exacto, avanzada y autocomplete mantienen semantica y contratos. No se fuerza un indice ni se fija MERCANTIL en producto. En el prefijo frecuente 5103 el optimizador sigue eligiendo PRIMARY y los tiempos siguen en torno a 1,1 s: no se afirma una mejora de ese caso.

SQL real capturado para el fixture 9913 (parametros separados, sin concatenar valores):

```sql
SELECT da.`ID` AS `ID`,da.`DBT` AS `DBT`,da.`MATRICULA` AS `MATRICULA`,da.`RAZONSOCIAL` AS `RAZONSOCIAL`,da.`NITCEDULA` AS `NITCEDULA`,da.`RECIBOCAJA` AS `RECIBOCAJA`,da.`DATE1` AS `DATE1` FROM `mercantil` AS da WHERE da.`DBT` <= 1 AND ((da.`MATRICULA` = @q0 OR (da.`MATRICULA` >= @q1 AND da.`MATRICULA` <= @q2) OR (da.`MATRICULA` >= @q3 AND da.`MATRICULA` <= @q4) OR (da.`MATRICULA` >= @q5 AND da.`MATRICULA` <= @q6) OR (da.`MATRICULA` >= @q7 AND da.`MATRICULA` <= @q8) OR (da.`MATRICULA` >= @q9 AND da.`MATRICULA` <= @q10))) ORDER BY da.`ID` ASC LIMIT @q11
```

```text
@q0 = 9913 (Int64)
@q1 = 99130 (Int64)
@q2 = 99139 (Int64)
@q3 = 991300 (Int64)
@q4 = 991399 (Int64)
@q5 = 9913000 (Int64)
@q6 = 9913999 (Int64)
@q7 = 99130000 (Int64)
@q8 = 99139999 (Int64)
@q9 = 991300000 (Int64)
@q10 = 991399999 (Int64)
@q11 = 51 (Int32)
```

GabineteQueryColumn conserva el constructor anterior y agrega una sobrecarga para metadatos fisicos; Resolve propaga el valor de servidor. Fingerprint incorpora el formato fisico, por lo que un cursor anterior puede requerir reiniciar con GAB_QUERY_CURSOR_EXPIRED. No se cambia DTO/endpoint, EnableSession, helpers compartidos, conexiones activas, Web.config, DLL activa ni ClassAlmacenamiento. Flujo en 12-FlujoSQLPrefijoEntero.txt.

## Validacion y evidencia

- Build .NET aislado y 783 comprobaciones compiladas de Gabinetes PASS, incluyendo oraculo decimal independiente, limites, fallback, propagacion autorizada de metadatos, parametros/DBT y huella de cursor. Los 337 checks previos se conservan dentro de ese recorrido; no se suman aqui los resultados historicos SII como si fueran pruebas nuevas.
- 240 oraculos SQL reales PASS: 120 con ensamblado anterior y 120 con candidato; fixtures SELECT inline con limites signed/unsigned, NULL y DBT 2/-2. En la tabla grande hay 41 ejecuciones medidas; donde ambas alternativas completan (5103 y 1) se verifica igualdad de digests de filas y orden. Cuando la anterior falla no se afirma una comparacion completa sobre 7,1 millones por ese camino.
- Cuatro regresiones del medidor PASS (parametros como datos, rechazo de mutaciones/multiples sentencias, parametros faltantes y mediana par/impar sin convertir ausencia en cero). Importar sus helpers no requiere cargar mysql2 ni abrir conexiones.
- Cuatro contratos globales de Bootstrap Table PASS; hashes de almacenamiento, configuracion y DLL activa conservados. Dataset antes/despues: 7.100.000 filas, IDs 1..7.100.000, once indices.
- OpenSpec estricto PASS al cierre. La auditoria de refinamiento conserva 46 observaciones preexistentes en tareas 10..12, ajenas a esta optimizacion; no se subsanan ampliando el alcance ni se declara aceptacion integral de DOC-135.

Artefactos privados excluidos de Git: .tmp/doc135-query-lab/{baseline-plans,candidate-plans,measurement-screen,measurement-product}.json, candidate-build.log y baseline-bin/candidate-bin. measurement-product.json SHA-256: 04cef47c14620ed10592a61f0fb3560e6d390f3b47a2cd8e64d8bbba7b84ff51.

DLL anterior SHA-256: 1f626350e65d446c0be0e92a996fd3e41bf9c63d914ddd07856ac5467dae80e0. DLL candidata: f122e5f682bed170c6f729351bce65c9407dbb391d7ae21b90ca127c5764a383. Las DLL no se versionan ni se instalan en esta entrega. El lanzador y capturador reutilizables estan en tools/e2e/labs/doc135-query; las instrucciones explican como conservar dos builds privados sin tocar el bin activo.

Pendientes: optimizacion de Contiene/sugerencias con semantica preservada (8.4/16.3), representatividad/objetivos de produccion y carga/concurrencia (8.1/8.3), adaptacion y medicion real de Session/IIS (6.3/16.6/16.7), resto del anexo 16.1 y pruebas integrales. La evidencia SQL no los cierra.
