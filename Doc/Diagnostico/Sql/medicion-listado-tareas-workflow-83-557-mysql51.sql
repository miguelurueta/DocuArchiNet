-- Medicion focal de estados_tarea_workflow. MySQL 5.1.37.
-- Ejecutar completo en una MISMA conexion, con la base Workflow seleccionada.
-- Actividad 83, usuario 557: usuario + grupo disponible, rama estandar.
-- No crea indices ni cambia filas. PREPARE y profiling son de esta sesion.
-- Mide la tabla principal, NO el listado completo ni el tiempo de pantalla.
-- Usa limite estandar de 2000, sin filtro adicional de estado_tarea o fechas.
-- SQL_NO_CACHE evita cache de resultados; el buffer pool permanece caliente.
-- Conservar el mismo script/cliente/datos/carga al comparar antes y despues.

SET @wf_actividad = 83;
SET @wf_usuario = 557;

-- Plan fuera del bloque de tiempos. rows es estimacion, no duracion.
EXPLAIN
SELECT SQL_NO_CACHE etw.Inicio_Tareas_Workflow_id_Tarea AS id_tarea,
    etw.Fecha_Seleccion,
    etw.Estado_Prioridad AS prioridad,
    etw.Id_Usuario,
    etw.Estado_Tarea AS ESTADO,
    etw.Fecha_Inicio AS FECHAINICIOTRAMITE,
    etw.Fecha_Fin AS FECHAFINALTRAMITE
FROM estados_tarea_workflow AS etw
WHERE etw.Id_Actividad = @wf_actividad
  AND etw.Fecha_Fin IS NULL
  AND etw.ESTADO_ACTIVIDA_MODULO_RAD = 0
  AND (etw.Id_Usuario = @wf_usuario
       OR (etw.Id_Usuario IS NULL AND etw.Fecha_Seleccion IS NULL))
ORDER BY etw.Fecha_Inicio ASC
LIMIT 2000;

-- La proyeccion incluye prioridad y estado, fuera del indice propuesto:
-- no convertir artificialmente la prueba en una consulta cubierta solo de IDs.
SET @wf_sql_medicion = 'SELECT SQL_NO_CACHE etw.Inicio_Tareas_Workflow_id_Tarea AS id_tarea,
    etw.Fecha_Seleccion,
    etw.Estado_Prioridad AS prioridad,
    etw.Id_Usuario,
    etw.Estado_Tarea AS ESTADO,
    etw.Fecha_Inicio AS FECHAINICIOTRAMITE,
    etw.Fecha_Fin AS FECHAFINALTRAMITE
FROM estados_tarea_workflow AS etw
WHERE etw.Id_Actividad = ?
  AND etw.Fecha_Fin IS NULL
  AND etw.ESTADO_ACTIVIDA_MODULO_RAD = 0
  AND (etw.Id_Usuario = ?
       OR (etw.Id_Usuario IS NULL AND etw.Fecha_Seleccion IS NULL))
ORDER BY etw.Fecha_Inicio ASC
LIMIT 2000';

PREPARE wf_medicion_83_557 FROM @wf_sql_medicion;
SET @wf_profiling_anterior = @@session.profiling;
SET @wf_historial_anterior = @@session.profiling_history_size;
SET SESSION profiling_history_size = 20;
SET SESSION profiling = 1;

-- Calentamiento: descartar el PRIMER EXECUTE al calcular la mediana.
EXECUTE wf_medicion_83_557 USING @wf_actividad, @wf_usuario;
-- Cinco muestras: usar SOLO estos cinco EXECUTE para la comparacion.
EXECUTE wf_medicion_83_557 USING @wf_actividad, @wf_usuario;
EXECUTE wf_medicion_83_557 USING @wf_actividad, @wf_usuario;
EXECUTE wf_medicion_83_557 USING @wf_actividad, @wf_usuario;
EXECUTE wf_medicion_83_557 USING @wf_actividad, @wf_usuario;
EXECUTE wf_medicion_83_557 USING @wf_actividad, @wf_usuario;

-- Entregar esta tabla y el EXPLAIN. Duration esta expresada en segundos.
SHOW PROFILES;

-- Restaurar opciones de la conexion; no altera configuracion global.
SET SESSION profiling = @wf_profiling_anterior;
SET SESSION profiling_history_size = @wf_historial_anterior;
DEALLOCATE PREPARE wf_medicion_83_557;
