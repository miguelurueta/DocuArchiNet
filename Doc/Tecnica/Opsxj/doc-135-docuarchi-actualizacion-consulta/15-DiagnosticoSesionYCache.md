# SQL-SESSION-DIAG-01 — sesion, cache y siguiente correccion

Fecha: 2026-12-18. Sigue al commit 8db8edc5. Servicio probado: DLL privada SHA-256 7445eeb1bebcd40bdc4d8f469425587b7360fd4766a7e7c71a181471c0d110bd, MySql.Data local 6.2.3.0. Ninguna actualizacion de driver, endpoint productivo o configuracion de produccion forma parte de este corte.

## SQL consecutivo y consultas activas

TimeoutSequence usa GabineteQueryService/Repository/Builder compilados contra Docker 5.7.44/MyISAM/7,1 M sinteticos, con autorizacion pre-resuelta. Observa SHOW PROCESSLIST cada 200 ms y guarda solo IDs abiertos por la fixture, etiquetas fijas, estado y tiempos; nunca texto SQL ni credenciales. No utiliza KILL. Un muestreo no acredita ausencia de trabajo que dure menos del intervalo. La variante instrumentada agrega EXPLAIN y SHOW GLOBAL STATUS: sus tiempos incluyen esa instrumentacion y no sustituyen el benchmark del informe 13.

Sin EXPLAIN se reprodujo: pooling activo, antes 1,823 s; Todos timeout 10,981 s; siguiente numero timeout 10,024 s; segundo 1,419 s. Sin pooling: antes 1,269 s; Todos timeout 10,831 s; siguiente timeout 10,031 s; segundo 1,402 s. Por tanto quitar pooling no resuelve por si solo esta secuencia. Otra variante con EXPLAIN dio siguiente numero 9,857 s con pooling y 1,329 s sin pooling; no se oculta esa variacion ni se presenta como causalidad.

En las muestras etiquetadas posteriores al retorno de Todos se observo numeric, no una consulta all prolongada superpuesta. No se encontro evidencia de una remanencia larga como explicacion de esas muestras; no se garantiza cancelacion inmediata, ni se deduce lo mismo para produccion. Los EXPLAIN numericos antes/despues conservaron derived/index matricula_01 y comprobacion ref: no se observo un cambio de plan en esos casos.

Con 256 MiB de key_buffer_size, una secuencia instrumentada registro autocomplete posterior de 9,866 s y 77.518 Key_reads; el siguiente dio 1,266 s y cero Key_reads. Ambos tuvieron 464.326 Key_read_requests y cero temporales en disco. Otras dos repeticiones posteriores dieron 1,285/1,345 s con cero Key_reads. Esto vincula la variacion observada a faltas de cache MyISAM, sin demostrar que cada lectura corresponda a E/S fisica del dispositivo: puede intervenir la cache del sistema operativo. Los contadores son globales; se midieron sin otras pruebas activas en este laboratorio, no son filas examinadas ni metricas por sesion de produccion.

## Experimento reversible de cache

compare-keycache verifica contenedor doc135 y valor inicial 268435456, aplica temporalmente 805306368 (768 MiB), ejecuta dos secuencias y restaura en finally. La restauracion verificada fue 268435456. Compose, indices y registros de MERCANTIL permanecen iguales.

El primer autocomplete tras redimensionar la cache quedo frio: timeout 10,037 s y 77.692 Key_reads. Los cuatro autocomplete posteriores a Todos completaron en 1,239/1,248/1,274/1,331 s, todos con cero Key_reads. Todos siguio fallando en 10,801 y 10,968 s. No se elimina la muestra fria ni se atribuye estabilidad universal a cuatro muestras; aumentar cache no resuelve el coste global de Todos. No trasladar automaticamente 768 MiB a un servidor cuya RAM, concurrencia, indices y version no se han homologado. No se cambia permanentemente el Docker ni produccion.

## IIS Express aislado: misma y distinta sesion

Sitio/configuracion/bin propios, puerto dinamico 127.0.0.1 y proceso detenido en finally. No hubo login, cuentas reales o lectura de metadatos de la aplicacion. Init crea dos sesiones de fixture; Delay realiza SELECT SLEEP(0.8) y los otros metodos llaman al Service productivo con cuatro campos y siete columnas de fixture. Ambos mantienen EnableSession=True. Metadatos de fixture se resuelven al inicializar, fuera de las muestras. La prueba mide HTTP y solapamiento en este host, no es una E2E autenticada del sitio productivo.

| Par | Pared conjunta | Solapamiento del metodo | Resultado individual |
|---|---|---|---|
| same-session-delay | 1.918 s | 0.000 s | Delay: 0.901 s HTTP / 0.893 s metodo, Ready; Delay: 1.918 s HTTP / 0.893 s metodo, Ready |
| different-session-delay | 0.903 s | 0.893 s | Delay: 0.902 s HTTP / 0.899 s metodo, Ready; Delay: 0.900 s HTTP / 0.893 s metodo, Ready |
| same-session-delay-repeat | 1.911 s | 0.000 s | Delay: 0.912 s HTTP / 0.893 s metodo, Ready; Delay: 1.910 s HTTP / 0.894 s metodo, Ready |
| different-session-delay-repeat | 0.900 s | 0.894 s | Delay: 0.900 s HTTP / 0.892 s metodo, Ready; Delay: 0.900 s HTTP / 0.892 s metodo, Ready |
| same-session-real-service | 20.963 s | 0.000 s | QueryAll: 10.773 s HTTP / 10.767 s metodo, GAB_QUERY_TIMEOUT; Suggest: 20.963 s HTTP / 9.846 s metodo, Ready |
| different-session-real-service | 10.926 s | 1.363 s | QueryAll: 10.926 s HTTP / 10.921 s metodo, GAB_QUERY_TIMEOUT; Suggest: 1.370 s HTTP / 1.362 s metodo, Ready |

Las dos repeticiones controladas muestran metodos sin solapamiento en la misma sesion y casi completo solapamiento en sesiones distintas. La combinacion real de Todos y Suggest tarda unos 20,96 s en la misma sesion: consulta 10,77 s y autocomplete unos 20,96 s HTTP frente a 9,85 s dentro del metodo. Con sesiones distintas el autocomplete tarda 1,37 s HTTP y 1,36 s dentro del metodo. Existen dos contribuciones: serializacion de sesion y demora SQL/cold cache; ninguna se sustituye por la otra.

El conductor diagnostico usa un plazo cliente de 40 s para observar la terminacion. QueryClient del producto conserva 15 s: una espera de 20,96 s excederia ese plazo y abortar fetch no demuestra cancelacion del SQL. Los intervalos de servidor permiten identificar la serializacion de la fixture; diferencia HTTP-metodo incluye tambien pipeline, red y serializacion y no se etiqueta toda como espera exacta de sesion.

## Alternativa SQL contrastada y descartada

Se probo una ventana adaptativa: buscar N+1 en MATRICULA, usar su ultimo ID como cota y revalidar el OR global dentro de ella. Los tres intentos agotaron presupuesto (10,987/10,300/10,320 s); no devolvieron una pagina exitosa. La referencia global con ORDER BY (ID+0) y 60 s produjo digest db9c647b0aadd66143419448d9a522233b6bc85258479b41e7395e3c84eb367e, pero no hay resultado exitoso del candidato con el cual acreditar equivalencia. Se descarta: no se agrega esa complejidad ni una consulta adicional al producto. No se cambia Contiene a Prefijo o palabras.

## Cambio aplicado y decision arquitectonica

El hint ya existente ahora recomienda acotar por campo y explica que Todos puede tardar mas; el selector apunta al hint con aria-describedby. Se conserva Todos vacio por defecto y los campos/metodos/modos existentes. No hay seleccion automatica de MATRICULA, nuevos controles o cambio de framework/CSS/Bootstrap Table.

Siguiente implementacion: 16.7, adaptacion exclusivamente de las lecturas de Gabinetes para evitar bloqueo exclusivo. La evidencia de fixture confirma el mecanismo que debe verificarse en el destino, pero no acredita una ruta real alternativa con autorizacion. Antes de activar, inventariar las escrituras de Session de todos los helpers alcanzados por Resolve/OpenDAConnection, mantener identidad/grupo/conexion, permisos vigentes y revocacion, y probar misma sesion sin debilitar esos controles. ASMX no ofrece un valor ReadOnly en EnableSession; no cambiar globalmente Session, Web.config o los metodos de mutacion, ni usar Session=False como atajo. El adaptador HTTP localizado y su contrato aun no estan implementados y 16.7 permanece abierta.

Para Todos/Contiene, 8.4 sigue abierta. Un indice de subcadenas requiere una decision separada: conservar collation/literales, identidad de documento, validacion DBT/permisos en base y visibilidad de altas/ediciones/bajas. Un indice de palabras no es equivalente; una replica atrasada no puede declararse completa. Analizar tamaño/sincronizacion/coste antes de introducir infraestructura; no tocar ClassAlmacenamiento para emitir eventos. No hay un nuevo indice ni servicio de busqueda instalado.

En produccion, el siguiente control puede ser solo lectura: tomar dos muestras de las variables/contadores siguientes, antes y despues de una operacion normal, junto a tiempos/correlacion del servidor. No ejecutar cargas nuevas ni SET GLOBAL basados exclusivamente en este laboratorio:

```sql
SHOW GLOBAL VARIABLES WHERE Variable_name IN
 ('version','key_buffer_size','key_cache_block_size','query_cache_type',
  'query_cache_size','max_connections','tmp_table_size','max_heap_table_size');
SHOW GLOBAL STATUS WHERE Variable_name IN
 ('Key_read_requests','Key_reads','Key_blocks_used','Key_blocks_unused',
  'Threads_running','Created_tmp_disk_tables','Slow_queries');
```

Fuentes reutilizables en tools/e2e/labs/doc135-query; evidencias privadas: timeout-sequence-first.json, timeout-sequence.json, timeout-status*.json, timeout-keycache-*.json, keycache-experiment.json, anchor-probe.json y el measurement.json del ultimo iis-session-*. Ninguna es evidencia de produccion. Las observaciones historicas de trazabilidad de tareas SII se conservan; no se declara cierre integral del DOC.

Actualizacion posterior: SQL-READONLY-01 implementa la adaptacion localizada de 16.7. Ver [16-LecturasSesionReadOnly.md](16-LecturasSesionReadOnly.md) y flujo 14 para el codigo final; los parrafos anteriores conservan el diagnostico previo y no describen una ruta todavia ausente. 8.4 sigue abierta.
