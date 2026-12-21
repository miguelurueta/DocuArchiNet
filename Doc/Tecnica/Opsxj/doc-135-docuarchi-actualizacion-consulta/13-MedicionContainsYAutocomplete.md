# SQL-CONTAINS-COVER-01 — medicion y mejora localizada

Fecha: 2026-12-18. Fuente anterior: HEAD 9a58d847 (prefijo entero ya optimizado). Candidato compilado SHA-256: 7445eeb1bebcd40bdc4d8f469425587b7360fd4766a7e7c71a181471c0d110bd. Implementacion en fuentes y build privado; no despliegue productivo ni sustitucion de DLL activa.

## Metodo y alcance

Mismo Docker MySQL 5.7.44, MyISAM, utf8_general_ci, 2 CPU/2 GiB; MERCANTIL de 7.100.000 registros sinteticos y once indices originales, sin nuevo indice ni cambio de sus registros. Los auxiliares doc135_contains_ci/doc135_contains_bin tienen 170 filas cada uno, DBT 2/NULL/-2/0/1, huecos de ID, enteros negativos/limites, Unicode y signos. No son datos de produccion.

ContainsMeasurement.cs invoca clases productivas compiladas GabineteQueryService, GabineteQuerySqlBuilder y GabineteQueryRepository mediante MySql.Data real. ReadPhysicalColumns obtiene tipos/indices/collation del Docker. La autorizacion es una fixture pre-resuelta, con cuatro campos buscables (MATRICULA, RAZONSOCIAL, NITCEDULA, RECIBOCAJA) y siete columnas proyectadas, no el catalogo ni permisos productivos. Cronometro desde Query/Suggestions; la resolucion de metadatos de esta fixture ocurre antes del cronometro. No mide HTTP, autenticacion real, bloqueo de sesion o render.

Lote anterior: un intento por caso con CommandTimeout 10 s. Candidato: tres repeticiones como maximo; tras un error no se repite ese caso. No se vacia cache del SO, no se atribuye primera muestra a cache fria ni se estima p95 con tres muestras. EXPLAIN se captura con planes y parametros reales en una ejecucion separada; sus tiempos no se mezclan con el lote. El limite cooperativo no asegura 10 s exactos de pared ni cancelacion inmediata de un comando ya iniciado.

## Resultados medidos

| Caso candidato | Mediana y rango del lote final |
|---|---|
| Contiene MATRICULA, 9913 | 3.753 s (3.620..3.859), 3 muestra(s) |
| Contiene MATRICULA, 5103 | 1.245 s (1.193..1.385), 3 muestra(s) |
| Contiene RAZONSOCIAL, COMPAÑÍA | 0.093 s (0.090..0.096), 3 muestra(s) |
| Contiene RAZONSOCIAL, 1699993 | 3.973 s (3.922..4.394), 3 muestra(s) |
| Contiene RAZONSOCIAL, inexistente | 3.851 s (3.847..3.899), 3 muestra(s) |
| Contiene Todos, 9913 | 10.656 s (10.656..10.656), 1 muestra(s); GAB_QUERY_TIMEOUT |
| Autocomplete RAZONSOCIAL, COMPAÑÍA | 0.389 s (0.361..0.434), 3 muestra(s) |
| Autocomplete RAZONSOCIAL, inexistente | 2.295 s (2.184..2.340), 3 muestra(s) |
| Autocomplete NITCEDULA, 0000 | 0.055 s (0.053..0.055), 3 muestra(s) |
| Autocomplete Todos, 9913 | 2.966 s (2.862..3.002), 3 muestra(s) |

Autocomplete MATRICULA/9913 aislado: 1,275 s de mediana (1,251..1,276), tres muestras y 15 sugerencias. El lote final tambien contiene un TIMEOUT numerico de 10,020 s despues del timeout de Todos. Se conserva esa muestra: no se declara estable ni cumplido un SLA bajo carga. El corte previo de la misma estrategia tuvo tres muestras 1,348..1,355 s; el EXPLAIN separado completo en alrededor de 1,23 s. No se ha establecido la causa exacta de la variacion ni se infiere que un fallo cancele inmediatamente el SQL en servidor.

En el original, los casos raros/vacios de Contiene y autocomplete agotaron aproximadamente 10 s y se representaban como GAB_QUERY_UNAVAILABLE. Los casos comunes de Contiene ya completaban: texto alrededor de 0,102 s y numero 1,279 s. Se conserva su camino temprano y no se presenta como mejora una operacion que ya era rapida. El candidato reconoce System.TimeoutException anidada y MySqlException 3024/-2 como GAB_QUERY_TIMEOUT; MySqlException numero 0 sin causa tipada de timeout conserva UNAVAILABLE.

Para contrastar conjuntos, dos referencias de sugerencias originales completaron con plazo privado de 60 s: numerica 11,550 s y textual 14,581 s. Las referencias de filas raras/sin coincidencias usan ORDER BY (ID+0) sobre el ID INT conocido para permitir recorrido secuencial: dieron los mismos 50/4/0 registros en 10,990/11,834/9,604 s. Es una ordenacion equivalente con un plan distinto, utilizada solo como oraculo; esos tiempos no son los del plan original que agoto el plazo. Nunca se eleva a 60 s el timeout del producto candidato.

## Que cambio y por que

1. ReadPhysicalColumns informa indice BTREE completo en primera posicion y compatibilidad de collation, con constructores anteriores conservados. Resolve propaga flags de servidor, no del request.
2. Contiene apto conserva el predicado literal y DBT. Primero busca N+1 en la ventana ID <= MIN(ID restante)+8191. Si basta, retorna; si no, descarta lo parcial y obtiene candidatos del indice, une filas por valor y revalida DBT/LIKE. Cada rama limita sus IDs a N+1, UNION deduplica y la proyeccion final conserva orden/cursor. No crea una lista externa de candidatos entre lecturas para restringir la consulta completa.
3. Autocomplete entero recorre el indice con DISTINCT(valor+0), comprueba EXISTS de fila DBT<=1 y conserva CAST, orden y limite 15. El +0 impide el plan de saltos aleatorios de loose DISTINCT observado en exploracion; no convierte Contiene en una busqueda de rango.
4. Autocomplete textual apto obtiene candidatos internos en bloques de 32, comprueba DBT/LIKE, continua si un bloque es inactivo y revalida los 15 finales. No publica candidatos sin verificar. Merge de campos en MySQL, maximo 30 valores por paso. Solo se usa el recorrido optimizado cuando TODOS los campos del alcance son aptos y compatibles; si alguno no lo es, se conserva el UNION global anterior para respetar sus reglas de collation. No se cambia silenciosamente Contiene por Prefijo.
5. Las lecturas optimizadas comparten 10 s cooperativos; se ajusta CommandTimeout restante y se descarta cualquier resultado parcial al fallar. No hay reintentos automaticos, cache persistente o cambio de Session.
6. bindAutocomplete envia CampoTexto vigente y cancela/invalida respuestas al cambiar campo/modo; se mantienen 4 caracteres, 300 ms y 15 opciones. Solo se versionan los dos assets locales.

EXPLAIN confirma: ventana por range/IDl_01 (estimacion 7.983); candidatos enteros y textuales por index/Using index sobre matricula_01 y razonsocial_01 (estimacion 7.100.000); union por valor ref y proyeccion eq_ref/PRIMARY; verificacion de texto por range/razonsocial_01, estimaciones 155 y 73. Son estimaciones del optimizador, no filas realmente examinadas. Contiene aun recorre el indice completo en casos raros; index no significa busqueda puntual ni coste constante. No se fuerza un nombre de indice ni se agrega DDL a MERCANTIL.

## Verificacion y limites

- Build aislado y 811 comprobaciones compiladas PASS; 45 pruebas JS/UI y contrato compartido PASS, a nivel componente/headless.
- 134 pares MySQL anterior/candidato (268 ejecuciones) con digests/count/errores iguales y sin fallos: campo/varios campos, consulta general y avanzada, Unicode/mayusculas, apostrofes, literales %/_/!, numeros, DBT, sin coincidencias y collation CI/binaria. Dos recorridos completos con pagina 50 retornan 128/125 filas sin repetir u omitir IDs; cada uno usa tres paginas.
- Referencias grandes: equivalencia exacta de filas raras/vacias, dos paginas comunes y sugerencias numerica/textual. No hay referencia grande completada de Todos o autocomplete NIT; se cubren por los oraculos pequenos y reglas del plan, sin afirmar equivalencia exhaustiva de todas las distribuciones posibles.
- No se toca ClassAlmacenamiento, Web.config, DLL activa, ASMXClient, BootstrapTable o table_boot_config. La version de los dos JS locales si cambia en el ASPX; no se afirma que el sitio activo use el nuevo backend sin instalarlo.
- Todos/Contiene no cumple el presupuesto: 8.4 permanece abierta. Otros ordenes, tipos, campos sin indice completo y metadatos/collation no compatibles mantienen el SQL anterior. Las tareas amplias de cache, sesion, fechas, observabilidad GAB e infraestructura siguen abiertas.
- OpenSpec estricto se valida en este corte. El audit de refinement conserva los 46 origenes historicos faltantes de secciones SII 10/11/12; no se reescriben ni se declara aprobado el DOC completo.

Fuentes reutilizables y comandos en tools/e2e/labs/doc135-query/README.md; flujo real en 14-FlujoContainsYAutocomplete.txt. Evidencia privada excluida de Git: contains-baseline-measurement.json, contains-closed-measurement.json, contains-reference-measurement.json, contains-numeric-isolated.json, contains-*-oracles.json, contains-explain.json y logs de build/JS. Son mediciones de Docker sintetico, no aceptacion de produccion o E2E IIS autenticada.

Seguimiento posterior: [15-DiagnosticoSesionYCache.md](15-DiagnosticoSesionYCache.md) separa serializacion de sesion y variacion de cache mediante nuevas fixtures. No sustituye los resultados o limitaciones de este corte ni declara una correccion global de Todos.
