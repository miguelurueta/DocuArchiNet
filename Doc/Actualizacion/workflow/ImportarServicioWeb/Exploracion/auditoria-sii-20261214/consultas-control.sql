-- Auditoria SII 2026-12-14. Solo docuarchi y workflowdocument.
-- Consultas de control: no modifican datos; no ejecutan servicios SII.
-- Credenciales y URLs: se consultan unicamente conteos y condiciones.
-- No se proyectan documentos, BLOBs ni identificaciones de personas.
-- Ejecutar cada SELECT por separado para revisar su resultado.
-- Los conteos pertenecen al momento de cada consulta.

-- credentials
SELECT COUNT(*) AS total_rows,SUM(CASE WHEN LENGTH(TRIM(COALESCE(usuariows,''))) BETWEEN 1 AND 20 AND LENGTH(COALESCE(clavews,'')) BETWEEN 1 AND 64 AND LENGTH(TRIM(COALESCE(codigoempresa,''))) BETWEEN 1 AND 2 THEN 1 ELSE 0 END) AS valid_shape_rows
FROM workflowdocument.ws_usuarioworkflowsii;

-- endpoints
SELECT nombre_funcion_url,COUNT(*) AS rows_count,SUM(CASE WHEN TRIM(COALESCE(url,'')) REGEXP '^https?://' THEN 1 ELSE 0 END) AS http_url_rows,SUM(CASE WHEN TRIM(TRAILING '/'
FROM TRIM(COALESCE(url,''))) LIKE '%/solicitarToken' THEN 1 ELSE 0 END) AS token_method_suffix_rows
FROM workflowdocument.ws_url_restfull
GROUP BY nombre_funcion_url
LIMIT 100;

-- provider
SELECT Id_ser_servicioIntegracion,NombreServicio,EstadoServicio
FROM docuarchi.ra_ser_serviciointegracion
ORDER BY Id_ser_servicioIntegracion
LIMIT 100;

-- routes
SELECT id_Ruta,Nombre_Ruta,Estado_Ruta
FROM workflowdocument.rutas_workflow
ORDER BY id_Ruta
LIMIT 100;

-- cabinets
SELECT id_Gabinete,Nombre_Gabinete,Base_Datos,CASE WHEN LENGTH(TRIM(COALESCE(Ruta_Almacena_Imagen,'')))>0 THEN 1 ELSE 0 END AS has_storage_path
FROM workflowdocument.configuracion_gabinete
ORDER BY id_Gabinete
LIMIT 100;

-- route_field_config
SELECT Rutas_Workflow_id_Ruta,Nombre_Campo,campo_radicado,campo_tramite,campo_codigo_barras
FROM workflowdocument.configuracion_listado_ruta
WHERE campo_radicado=1 OR campo_tramite=1 OR campo_codigo_barras=1
ORDER BY Rutas_Workflow_id_Ruta,Nombre_Campo
LIMIT 100;

-- procedures
SELECT t.id_Tipo_Doc_Entrante,t.Descripcion_Doc,t.estado_tipo_documento,t.nombre_gabinete_workflow,t.ra_auto_registro_expediente_id_auto_registro AS auto_registration_id,t.util_Estado_Crea_ExpedienteSII AS create_expedient,t.util_Estado_Multiple_expedienteSII AS multiple_expedients,t.Id_ser_servicioIntegracion,CASE WHEN a.id_auto_registro IS NULL THEN 0 ELSE 1 END AS auto_registration_exists,(SELECT COUNT(*)
FROM docuarchi.ra_auto_campo_unico_expediente f
WHERE f.ra_auto_registro_expediente_id_auto_registro=t.ra_auto_registro_expediente_id_auto_registro AND f.estado_unico=1) AS unique_identity_fields,(SELECT COUNT(*)
FROM docuarchi.ra_dig_tipos_docum_lista_chequeo c
INNER JOIN docuarchi.tipo_doc_series d ON d.Id_Tipo_Doc_Series=c.tipo_doc_series_Id_Tipo_Doc_Series
WHERE c.tipo_doc_entrante_id_Tipo_Doc_Entrante=t.id_Tipo_Doc_Entrante) AS valid_checklist_rows
FROM docuarchi.tipo_doc_entrante t
LEFT JOIN docuarchi.ra_auto_registro_expediente a ON a.id_auto_registro=t.ra_auto_registro_expediente_id_auto_registro
WHERE COALESCE(t.Id_ser_servicioIntegracion,0)>0 OR COALESCE(t.util_Estado_Crea_ExpedienteSII,0)=1
ORDER BY t.id_Tipo_Doc_Entrante
LIMIT 200;

-- identity_fields
SELECT DISTINCT f.ra_auto_registro_expediente_id_auto_registro AS auto_registration_id,f.campo_expediente,f.estado_unico,f.estado_obligatorio
FROM docuarchi.ra_auto_campo_unico_expediente f
INNER JOIN docuarchi.tipo_doc_entrante t ON t.ra_auto_registro_expediente_id_auto_registro=f.ra_auto_registro_expediente_id_auto_registro
WHERE t.Id_ser_servicioIntegracion>0 AND f.estado_unico=1
ORDER BY auto_registration_id,f.campo_expediente
LIMIT 200;

-- required_empty_checklists
SELECT t.id_Tipo_Doc_Entrante,t.Descripcion_Doc,t.nombre_gabinete_workflow
FROM docuarchi.tipo_doc_entrante t
WHERE t.Id_ser_servicioIntegracion=1 AND NOT EXISTS (SELECT 1
FROM docuarchi.ra_dig_tipos_docum_lista_chequeo c
INNER JOIN docuarchi.tipo_doc_series d ON d.Id_Tipo_Doc_Series=c.tipo_doc_series_Id_Tipo_Doc_Series
WHERE c.tipo_doc_entrante_id_Tipo_Doc_Entrante=t.id_Tipo_Doc_Entrante) AND EXISTS (SELECT 1
FROM docuarchi.ra_dig_config_digitalizacion g
WHERE g.tipo_doc_entrante_id_Tipo_Doc_Entrante=t.id_Tipo_Doc_Entrante AND g.OBLIGA_LISTA_CHEQUEO=1)
ORDER BY t.id_Tipo_Doc_Entrante
LIMIT 100;

-- checklist_duplicates
SELECT c.tipo_doc_entrante_id_Tipo_Doc_Entrante AS procedure_id,c.tipo_doc_series_Id_Tipo_Doc_Series AS document_type_id,COUNT(*) AS rows_count
FROM docuarchi.ra_dig_tipos_docum_lista_chequeo c
INNER JOIN docuarchi.tipo_doc_entrante t ON t.id_Tipo_Doc_Entrante=c.tipo_doc_entrante_id_Tipo_Doc_Entrante
WHERE t.Id_ser_servicioIntegracion>0
GROUP BY c.tipo_doc_entrante_id_Tipo_Doc_Entrante,c.tipo_doc_series_Id_Tipo_Doc_Series
HAVING COUNT(*)>1
LIMIT 100;

-- checklist_orphans
SELECT COUNT(*) AS orphan_rows
FROM docuarchi.ra_dig_tipos_docum_lista_chequeo c
INNER JOIN docuarchi.tipo_doc_entrante t ON t.id_Tipo_Doc_Entrante=c.tipo_doc_entrante_id_Tipo_Doc_Entrante
LEFT JOIN docuarchi.tipo_doc_series d ON d.Id_Tipo_Doc_Series=c.tipo_doc_series_Id_Tipo_Doc_Series
WHERE t.Id_ser_servicioIntegracion>0 AND d.Id_Tipo_Doc_Series IS NULL;

-- mapping_anomalies
SELECT m.id_tipotramiteSII,m.nombre_tramite,c.Nombre_Gabinete AS workflow_cabinet,d.id_Tipo_Doc_Entrante,d.Descripcion_Doc,d.nombre_gabinete_workflow AS local_cabinet
FROM workflowdocument.ws_tipotramitesii_determina_gabinete m
LEFT JOIN docuarchi.tipo_doc_entrante d ON d.Descripcion_Doc=m.nombre_tramite
LEFT JOIN workflowdocument.configuracion_gabinete c ON c.id_Gabinete=m.tipo_gabinete
WHERE d.id_Tipo_Doc_Entrante IS NULL OR d.nombre_gabinete_workflow<>c.Nombre_Gabinete
ORDER BY m.id_tipotramiteSII
LIMIT 100;

-- sede_duplicates
SELECT listado_actividades_workflow_id_actividad AS activity_id,COUNT(*) AS rows_count,COUNT(DISTINCT codigo_sede_sii) AS distinct_codes
FROM workflowdocument.ws_sedes_workflow
GROUP BY listado_actividades_workflow_id_actividad
HAVING COUNT(*)>1
LIMIT 100;

-- permission_conflicts
SELECT COUNT(*) AS duplicate_user_groups,SUM(CASE WHEN x.import_min<>x.import_max THEN 1 ELSE 0 END) AS conflicting_import_groups,SUM(CASE WHEN x.route_min<>x.route_max THEN 1 ELSE 0 END) AS conflicting_route_groups
FROM (SELECT Usuario_Workflow_idU_suario,MIN(Adjuntar_Imagenes_predeterminada) AS import_min,MAX(Adjuntar_Imagenes_predeterminada) AS import_max,MIN(UTIL_SII_REGISTRO_TAREA_RUTA) AS route_min,MAX(UTIL_SII_REGISTRO_TAREA_RUTA) AS route_max
FROM workflowdocument.permisos_usuario_workflow
GROUP BY Usuario_Workflow_idU_suario
HAVING COUNT(*)>1) x;

-- auto_management_config
SELECT ra_auto_registro_expediente_id_auto_registro AS auto_registration_id,COUNT(*) AS config_rows,MIN(id_fondo) AS fund_id,MIN(id_instrumento) AS instrument_id,MIN(d_area) AS area_id,MIN(id_serie) AS series_id,MIN(id_sub_serie) AS subseries_id
FROM docuarchi.ra_auto_campos_gestion_expediente
WHERE ra_auto_registro_expediente_id_auto_registro IN (1,2,3)
GROUP BY ra_auto_registro_expediente_id_auto_registro;

-- shared_catalog_minimums
SELECT (SELECT COUNT(*)
FROM docuarchi.ra_de_fondo_documental
WHERE Id_fondo_documental=1) AS fund_rows,(SELECT COUNT(*)
FROM docuarchi.ra_registro_instrumento_archivistico
WHERE id_instrumento=3) AS instrument_rows,(SELECT COUNT(*)
FROM docuarchi.areas_depart_radicacion
WHERE Codigo_Area=50) AS area_rows,(SELECT COUNT(*)
FROM docuarchi.series_documentales
WHERE Id_Series=15) AS series_rows,(SELECT COUNT(*)
FROM docuarchi.subseries_documentales
WHERE Id_SubSeries IN (19,20,21)) AS subseries_rows,(SELECT COUNT(*)
FROM docuarchi.ra_tipo_expediente
WHERE NOMBRE_TIPO_EXPEDIENTE='HIBRIDO') AS hybrid_expedient_type_rows,(SELECT COUNT(*)
FROM docuarchi.tipo_unidad_conservacion
WHERE NOMBRE_TIPO_UNIDAD='CARPETA CUATRO ALETAS' AND TIPO_UNIDAD=2) AS folder_unit_type_rows;

-- storage_paths_by_role
SELECT gabinete,tipo_rut,Est_rut,COUNT(*) AS rows_count,SUM(CASE WHEN LENGTH(TRIM(COALESCE(ruta_gabi,'')))>0 THEN 1 ELSE 0 END) AS nonempty_path_rows
FROM docuarchi.system1rut
WHERE UPPER(gabinete) IN ('MERCANTIL','ESAL','RUP')
GROUP BY gabinete,tipo_rut,Est_rut
ORDER BY gabinete,tipo_rut,Est_rut
LIMIT 100;

-- document_class
SELECT ID_TIPO_DOCUMENTO,DOCUMENTO,ESTADO_DOCUMENTO
FROM docuarchi.ra_tipo_documento
WHERE DOCUMENTO='DOCUMENTO ELECTRONICO'
LIMIT 3;

-- pdf_extension
SELECT ESTENSION,TIPO_ARCHIVO,ESTADO_NORMAL,ESTADO_ADJUNTO
FROM docuarchi.da_extension
WHERE UPPER(ESTENSION) IN ('PDF','.PDF','TIF','.TIF')
LIMIT 10;

-- expedient_cache_health
SELECT COUNT(*) AS cache_rows,SUM(CASE WHEN e.ID_EXPEDIENTE IS NULL THEN 1 ELSE 0 END) AS missing_expedient_rows,SUM(CASE WHEN TRIM(COALESCE(c.Matricula,''))='' OR TRIM(COALESCE(c.NombreGabinete,''))='' THEN 1 ELSE 0 END) AS missing_identity_rows
FROM docuarchi.ra_sii_cache_exepediente c
LEFT JOIN docuarchi.expediente_archivo e ON e.ID_EXPEDIENTE=c.IdExpediente;

-- expedient_cache_duplicates
SELECT COUNT(*) AS duplicate_key_groups
FROM (SELECT Matricula,NombreGabinete
FROM docuarchi.ra_sii_cache_exepediente
GROUP BY Matricula,NombreGabinete
HAVING COUNT(*)>1) x;

-- external_relation_health
SELECT COUNT(*) AS relation_rows,SUM(CASE WHEN e.ID_EXPEDIENTE IS NULL THEN 1 ELSE 0 END) AS missing_expedient_rows
FROM docuarchi.ra_relacion_radicado_externo_expediente r
LEFT JOIN docuarchi.expediente_archivo e ON e.ID_EXPEDIENTE=r.expediente_archivo_ID_EXPEDIENTE;

-- relation_pair_duplicates
SELECT COUNT(*) AS duplicate_pair_groups
FROM (SELECT RadicadoExterno,expediente_archivo_ID_EXPEDIENTE
FROM docuarchi.ra_relacion_radicado_externo_expediente
GROUP BY RadicadoExterno,expediente_archivo_ID_EXPEDIENTE
HAVING COUNT(*)>1) x;

-- receipt_relation_ambiguity
SELECT COUNT(*) AS receipt_reference_groups
FROM (SELECT RadicadoExterno
FROM docuarchi.ra_relacion_radicado_externo_expediente
WHERE RadicadoExterno REGEXP '^[SR][0-9]{9}$'
GROUP BY RadicadoExterno
HAVING COUNT(*)>1) x;

-- intent_states
SELECT capability,status,COUNT(*) AS rows_count
FROM workflowdocument.workflow_import_intent
GROUP BY capability,status
LIMIT 100;

-- item_states
SELECT status,storage_status,relation_status,index_status,cache_status,COUNT(*) AS rows_count
FROM workflowdocument.workflow_import_intent_item
GROUP BY status,storage_status,relation_status,index_status,cache_status
LIMIT 100;

-- outbox_states
SELECT status,last_error_code,COUNT(*) AS rows_count,MAX(attempts) AS max_attempts
FROM workflowdocument.workflow_registro_ruta_sii_outbox
GROUP BY status,last_error_code
LIMIT 100;

-- related_document_states
SELECT relation_status,cabinet_index_status,electronic_index_status,xml_index_status,cache_status,COUNT(*) AS rows_count
FROM workflowdocument.workflow_import_related_document
GROUP BY relation_status,cabinet_index_status,electronic_index_status,xml_index_status,cache_status
LIMIT 100;
