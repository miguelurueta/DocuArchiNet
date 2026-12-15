# Diagnóstico arquitectónico: WebFormDaPrincipal / mercantil

Ampliación HTML/JavaScript y matriz contra regresiones: [revision-html-js-regresion.md](revision-html-js-regresion.md). Incluye respuestas tardías reproducidas, dependencias de acciones de fila y consumidores de bibliotecas compartidas.

Fecha:2026-12-15. Revisión sobre main117d55e3. Producción reportada por el usuario: más de4.500.000 registros. La tabla local mercantil tiene estructura equivalente y muchas menos filas. No se accedió a producción ni se modificó código, índices o datos.

## Dictamen

El recorrido de búsqueda contiene consultas de subcadena sobre múltiples campos, paginación solo en cliente, peticiones de autocompletado acumulables y exclusión de sesión ASP.NET. La combinación explica de forma consistente una pantalla que permanece esperando al aumentar la tabla. La contribución exacta de cada causa en producción requiere el SQL y plan reales; no se asignan tiempos o porcentajes sin medir.

```mermaid
flowchart LR
 A[Escritura o clic] --> B[ASMX con sesión]
 B --> C[OR de LIKE con comodín inicial]
 C --> D[MySQL: filtrar y ordenar]
 D --> E[DataSet de hasta 5000 filas]
 E --> F[JSON dentro de JSON]
 F --> G[Bootstrap Table: páginas en navegador]
```

## Evidencia y prioridad

| Prioridad | Hallazgo | Evidencia local |
| --- | --- | --- |
|P0|Búsqueda general LIKE '%valor%' en todos los campos configurados; incluye potencialmente enteros/fechas|ClassDaGabinete.vb:3417,3421,3423,3467|
|P0|Falta de paréntesis en OR; DBT<=1 restringe únicamente el último término|ClassDaGabinete.vb:2843,2844,2853,3423,3467|
|P0|Valores concatenados a SQL; apóstrofes producen SQL incorrecto y existe superficie de inyección|ClassDaGabinete.vb:2843,3421,3436; reproducción del generador compilado|
|P1|Paginación de navegador; endpoint no recibe página, tamaño, cursor u orden|WebFormDaPrincipal.aspx:171; BootstrapTable.js:127; CDParamenterGabinete:149|
|P1|Autocomplete obtiene hasta500 filas y después muestra15; limita la respuesta visible después del trabajo SQL|ClassDaGabinete.vb:2853; ASMXClient.js:200; WebFormDaPrincipal.js:271|
|P1|Reabrir el buscador acumula handlers; debounce no elimina listeners anteriores ni peticiones ya iniciadas|WebFormDaPrincipal.js:253; ASMXClient.js:214,217; reproducción sintética3inicializaciones→3fetch|
|P1|Consulta/autocomplete usan EnableSession=True y SQL síncrono; misma sesión puede acumular solicitudes esperando|WebServiceDocuarchi.asmx.vb:459,627; conect.vb:471,486|
|P2|DataSet completo→cadena JSON→envoltorio ASMX→JSON.parse adicional; el navegador ordena/exporta el lote limitado|ClassDaGabinete.vb:3231; WebFormDaPrincipal.js:349; BootstrapTable.js:130; table_boot_config.js:464|
|P2|Sin deadline/cancelación explícitos en el cliente de estas llamadas; errores quedan sujetos a límites de infraestructura|ASMXClient.js:68,188|
|P3|Imports duplicados y versiones múltiples de jQuery UI; revisar estabilidad de interfaz de manera separada|WebFormDaPrincipal.aspx:8..11,36,41|

El code-behind de la página contiene principalmente el arranque del cliente y código antiguo comentado; el recorrido activo está en JavaScript→WebServiceDocuarchi→ClassDaGabinete→conect.

## Reproducciones realizadas

Se ejecutó el generador SQL productivo compilado sin ejecutar el SQL producido. Con dos campos reales de mercantil generó:

```sql
SELECT MATRICULA, RAZONSOCIAL
FROM mercantil AS da
WHERE MATRICULA LIKE '%123%'
   OR RAZONSOCIAL LIKE '%123%' AND DBT <= 1
ORDER BY ID ASC
LIMIT 5000;
```

La intención consistente con el filtro global sería DBT<=1 AND (predicado1 OR predicado2). MySQL evalúa AND antes que OR; la corrección de paréntesis arregla resultados, pero no convierte el filtro por subcadena en una búsqueda eficiente.

El mismo generador aceptó término vacío y produjo LIKE '%%'. Con O'BRIEN devolvió éxito de construcción y SQL con la comilla incrustada sin parametrización. Son reproducciones del constructor, no consultas ejecutadas.

La clase JavaScript ASMXClient real se ejecutó en un DOM sintético sin red. Después de tres inicializaciones sobre el mismo input quedaron tres handlers input y tres change. Una única pulsación produjo tres fetch simulados. El debounce es independiente para cada registro y no evita esta duplicación.

## Metadatos locales verificados

Se verificó por registro de DSN que el destino era loopback y la base docuarchi antes de abrir ODBC. Se ejecutaron cuatro SELECT de metadatos, sin COUNT(*) ni consultas de carga:

- MySQL5.1.37-community, motor InnoDB.
- TABLE_ROWS de mercantil:2306, estimación de InnoDB, no conteo exacto.
- PRIMARY(ID), índice único ID(ID) e índice no único MERCANTIL_01_index1680(ID).
- No hay índices locales declarados sobre MATRICULA, NITCEDULA, RAZONSOCIAL, RECIBOCAJA, CODBARRAS, LIBRO/INSCRIPCION o fechas.
- MATRICULA/LIBRO/INSCRIPCION son enteros; varias fechas son DATE; hay campos varchar y columnas internas.

Estos resultados no prueban cuáles índices, estadísticas, configuración o versión tiene producción. Los índices duplicados sobre ID requieren revisión; no aceleran por sí mismos el filtro LIKE '%valor%' en otros campos.

## Por qué se agrava con4,5millones

LIMIT5000 limita las filas devueltas, no establece un máximo de filas examinadas. Una búsqueda rara o sin resultados puede revisar gran parte de la tabla. El comodín inicial impide delimitar un rango normal de búsqueda en B-tree por el término; el optimizador todavía podría usar otro índice para ordenar o recorrer datos.

La pantalla no solicita páginas al servidor. Ordena y exporta el lote recibido, por lo que páginas de10/25/50/100 y exportación no equivalen a acceso a todos los resultados. El límite5000 no se comunica como truncamiento en el recorrido revisado.

El autocomplete reproduce el patrón SQL costoso mientras se escribe. La acumulación de listeners añade consultas redundantes. Con Session habilitada, ASP.NET clásico concede acceso exclusivo por sesión a solicitudes de escritura de sesión; una consulta lenta puede demorar otras del mismo navegador. Distintos usuarios tienen sesiones independientes, aunque comparten capacidad de IIS/SQL.

## Intervención propuesta

1. Corregir agrupación de predicados, parametrizar valores y validar identificadores de tablas/campos contra metadatos autorizados; rechazar búsqueda general vacía en servidor.
2. Inicialización idempotente del autocomplete, descarte de respuestas antiguas, cancelación del cliente y límite aplicado por backend. Cancelar fetch no garantiza cancelar SQL ya iniciado.
3. Separar identificadores exactos y rangos de fechas de la búsqueda textual. MATRÍCULA/NIT/RECIBO/CÓDIGO no deberían depender siempre de subcadena en todas las columnas.
4. Paginación real, con50/100 filas como tamaño propuesto; orden estable e ID como desempate. Considerar cursor para navegación profunda y evitar COUNT(*) exacto por pulsación. El cambio necesita API y adaptador, no solo activar un atributo Bootstrap.
5. Diseñar índices con los filtros y el orden reales. Candidatos por estudiar: matrícula+ID, recibo+ID, código+ID, libro+inscripción+ID. Su composición final depende de selectividad y DBT; no agregar índices indiscriminadamente.
6. Separar exportación masiva del listado interactivo y advertir el alcance de los resultados exportados.
7. Medir SQL, lectura/materialización, serialización, bytes de respuesta y render del cliente de forma independiente. Conservar autorización/sesión; no deshabilitarla sin revisar las dependencias de conexión/permisos.

Si producción también usa MySQL5.1/InnoDB, FULLTEXT sobre esa tabla no es una solución disponible en ese motor/versión. Evaluar actualización o un índice de búsqueda separado preservando la semántica requerida; búsqueda por palabras no equivale a cualquier subcadena.

## Medición pendiente de producción

Para atribuir la causa dominante: versión/motor, índices reales, SQL generado anonimizado y EXPLAIN tradicional, además del tiempo del ASMX y tamaño del JSON. Mirar índice elegido, filas estimadas/examinadas, filesort, esperas de bloqueo y concurrencia. EXPLAIN ANALYZE no es una herramienta disponible en MySQL5.1. No se usaron tiempos de las2306 filas locales como pronóstico de producción.

## Fuentes técnicas

- [MySQL: rangos e índices B-tree](https://dev.mysql.com/doc/refman/8.0/en/range-optimization.html): condiciones LIKE utilizables por rango sin comodín inicial.
- [MySQL: optimización de LIMIT](https://dev.mysql.com/doc/refman/8.0/en/limit-optimization.html): relación entre filtrado, ordenación y límite.
- [MySQL: precedencia de operadores](https://dev.mysql.com/doc/refman/8.0/en/operator-precedence.html): AND/OR.
- [Microsoft: estado de sesión ASP.NET](https://learn.microsoft.com/en-us/previous-versions/aspnet/ms178581(v=vs.100)): exclusión por SessionID.
- [Bootstrap Table: opciones](https://bootstrap-table.com/docs/api/table-options/#sidepagination): modo cliente por defecto y contrato servidor.
- [Oracle: manual MySQL5.1](https://docs.oracle.com/cd/E19078-01/mysql/mysql-refman-5.1/sql-syntax.html): FULLTEXT limitado a MyISAM en esa versión.

Evidencia de ejecución local: mercantil-metadata.json, autocomplete-reproduction.json y sql-builder-reproduction.jsonl en `.tmp/da-principal-diagnostico/`, excluidos de Git. No contienen registros de negocio ni credenciales. El diagnóstico y su publicación documental no modifican código de producto.

Implementación propuesta: [prompt de implementación](prompt-implementacion.md).
