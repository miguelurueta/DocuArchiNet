# Medición focal del listado Workflow — actividad 83 / usuario 557

Fecha: 2026-12-20. Parámetros aportados por el usuario para preparar la comparación temporal antes/después de IX_ETW_GRUPO_PENDIENTES. No se ejecutó este ensayo en producción ni se creó un índice.

Archivo: [medicion-listado-tareas-workflow-83-557-mysql51.sql](Sql/medicion-listado-tareas-workflow-83-557-mysql51.sql).

## Uso

Seleccionar la base de Workflow y ejecutar el archivo completo en una misma conexión. Capturar EXPLAIN y SHOW PROFILES. Conservar la tabla completa de SHOW PROFILES. Identificar las seis lecturas del bloque de ejecuciones, descartar la primera de calentamiento y conservar las cinco siguientes. Duration está en segundos; ordenar esas cinco duraciones y tomar la tercera como mediana. Registrar también cantidad de filas retornadas en cada muestra, fecha/hora y carga del servidor; no copiar datos personales del resultado para reportar tiempos.

Primero obtener la línea base con el índice ausente. Repetir el mismo archivo después de crear el índice mediante la ventana de mantenimiento separada que se decida, o comparar en una copia aislada con los mismos datos y versión. El script no instala ni elimina índices, no cambia filas, no vacía cachés y restaura las opciones de profiling de la sesión. Las seis lecturas consumen recursos; si una falla, detener la tanda y conservar el error como fallo, sin calcular una mediana con resultados incompletos. Ante interrupción, cerrar la conexión de medición libera sus preparados/opciones locales.

```text
antes_ms = mediana_antes_segundos * 1000
despues_ms = mediana_despues_segundos * 1000
reduccion_porcentaje = 100 * (antes_ms - despues_ms) / antes_ms
factor = antes_ms / despues_ms
```

Calcular porcentaje/factor solo con medianas positivas y muestras completas. Resultado negativo de reducción significa empeoramiento; no afirmar ganancia antes de obtener ambas tandas. Si cambian filas, filtros o carga, registrar la diferencia y no atribuir toda la variación al índice. EXPLAIN rows son estimaciones, no filas medidas o tiempos.

## Alcance fiel al código

Se deriva de ClassListandoTareas.Listar_tareas_workflow, tipo_consulta=1, filtro combinado usuario/grupo, Estado modulo=0, orden Fecha_Inicio ascendente y LIMIT 2000 por defecto (workflow/ClassListandoTareas.vb:805..851). El OR conserva que las tareas del usuario no requieren Fecha_Seleccion NULL; las del grupo sí. Incluye la proyección de ETW del listado, con Estado_Prioridad y Estado_Tarea fuera del índice propuesto para evitar acreditar una lectura artificialmente cubierta de IDs.

Es una medición parcial de la tabla principal: no se conoce aún la ruta/dat_adic_tar asociada, las columnas personalizadas, el límite y fechas configurados para 557, UTIL_ITER_PENDIENTE ni el filtro activo de la pantalla. No replica la rama Script INICIO, los joins de datos/flujo/actividad, ni tiempos de sesión, render o navegador. El filtro combinado se declara como referencia; si la pantalla usa solo grupo o solo usuario, debe medirse su SQL correspondiente antes de trasladar la ganancia al listado real.

SQL_NO_CACHE evita la caché de resultados solo para esta consulta; no vacía el buffer pool. Las cinco muestras posteriores al calentamiento representan una lectura caliente. SHOW PROFILES corresponde al servidor y su envío de resultados; no equivale a la duración visible completa de la pantalla. La preparación ocurre fuera de la tanda, igual antes/después; su coste no se atribuye a las duraciones EXECUTE.

Para la medición integral posterior, capturar el Sql_consulta efectivamente enviado a SELECTION_SELECT_FIELD en la rama activa y los tiempos WF_LOAD de Inicializar_la_lista_de_tareas_workflow / TOTAL_PAGE_LOAD; no asumir que CAHCE_CONSULTA_INERT_WF contiene siempre la consulta final, porque la rama estándar guarda allí una base distinta. El bloque de instrumentación ya existe en workflow/Webworkflow.aspx.vb:614..735. No se agregó instrumentación a la aplicación.

## Compatibilidad y evidencia

Se revisaron filtros/proyección contra el código y sintaxis contra el manual 5.1. SHOW PROFILES está disponible desde 5.1.24, activado por defecto en binarios comunitarios desde 5.1.28; PREPARE/EXECUTE USING son de sesión. El archivo tiene un EXPLAIN, un SELECT preparado, seis ejecuciones y restauración de opciones locales. No utiliza procedimientos, DDL, INSERT/UPDATE/DELETE, cambios globales, hints FORCE/IGNORE INDEX ni funciones de cronómetro de versiones posteriores. SQL_NO_CACHE tiene espacios antes/después para compatibilidad del parser antiguo.

No se dispone de ejecución MySQL 5.1.37 de esta consulta en esta entrega. Estado: PREPARADO_PARA_MEDICION_MANUAL; duraciones, planes productivos y ganancia pendientes. No se reutilizan los 90–277 ms históricos como resultado de la actividad 83/usuario 557.

Fuentes:

- [PREPARE/EXECUTE y SHOW PROFILES, manual MySQL 5.1](https://docs.oracle.com/cd/E19078-01/mysql/mysql-refman-5.1/sql-syntax.html).
- [Caché de consultas, manual MySQL 5.1](https://docs.oracle.com/cd/E19078-01/mysql/mysql-refman-5.1/optimization.html).
- [Diagnóstico histórico del índice](diagnostico-carga-webworkflow.md).
