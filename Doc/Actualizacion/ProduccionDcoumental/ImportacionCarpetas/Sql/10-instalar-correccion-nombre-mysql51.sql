-- DOC-130. INSTALACION MANUAL COMPLETA; MySQL 5.1 / RA.
-- Seleccionar la MISMA base de las tablas ra_integracion_* de importacion.
-- Usar la cuenta autorizada para CREATE TABLE y ejecutar este archivo completo
-- en una misma conexion. Leer 10-aplicacion-correccion-nombre.md antes de aplicar.
-- Mantiene nombres, tipos, motor, colacion y FK de la familia de importacion.
-- Requiere los cinco padres del SQL02 y el indice por recurso del SQL09.
-- No altera perfiles, permisos, registros importados ni desactiva las FK.
-- La activacion explicita incluida evita pegar un SET separado en el cliente.
SET @doc130_aplicar=1;

-- INICIO DEL CONTRATO SQL10 PROTEGIDO (incluido integro, sin SOURCE).
-- DOC-130. Aplicación MANUAL; MySQL 5.1, InnoDB. No es reparación de datos.
-- Leer 10-aplicacion-correccion-nombre.md. Confirmar ambiente/base y respaldo.
-- Sin activación explícita este archivo solo consulta; ejecutar SET aparte
-- con valor 1 únicamente dentro de una ventana de DDL autorizada.
SET @doc130_aplicar = IFNULL(@doc130_aplicar,0);

SELECT DATABASE() AS base_actual, VERSION() AS version_servidor;
SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN
 ('ra_integracion_lote','ra_integracion_raiz','ra_integracion_archivo',
  'ra_integracion_intento','ra_integracion_evento',
  'ra_integracion_nombre_correccion','ra_integracion_intento_nombre');
SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND
 ((TABLE_NAME='ra_integracion_lote' AND COLUMN_NAME='lote_id') OR
  (TABLE_NAME='ra_integracion_raiz' AND COLUMN_NAME='raiz_id') OR
  (TABLE_NAME='ra_integracion_archivo' AND COLUMN_NAME='archivo_id') OR
  (TABLE_NAME='ra_integracion_intento' AND COLUMN_NAME='intento_id') OR
  (TABLE_NAME='ra_integracion_evento' AND COLUMN_NAME='evento_id'));

-- Prerrequisito SQL09: deben aparecer las cuatro partes, sin SUB_PART.
SELECT INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME,SUB_PART
FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
AND TABLE_NAME='ra_integracion_evento' AND INDEX_NAME='ix_integracion_evento_recurso'
ORDER BY SEQ_IN_INDEX;

SET @doc130_sql = IF(@doc130_aplicar=1,
'CREATE TABLE IF NOT EXISTS ra_integracion_nombre_correccion (
 archivo_id INT UNSIGNED NOT NULL,
 version INT UNSIGNED NOT NULL,
 lote_id INT UNSIGNED NOT NULL,
 raiz_id INT UNSIGNED NOT NULL,
 clave_operacion VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 solicitud_hash BINARY(32) NOT NULL,
 datos_doc LONGTEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 evento_id INT UNSIGNED NOT NULL,
 creado_utc DATETIME NOT NULL,
 PRIMARY KEY (archivo_id,version),
 UNIQUE KEY uq_nombre_clave (archivo_id,clave_operacion),
 UNIQUE KEY uq_nombre_evento (evento_id),
 KEY ix_nombre_lote (lote_id,archivo_id,version),
 KEY ix_nombre_raiz (raiz_id),
 CONSTRAINT fk_nombre_archivo FOREIGN KEY (archivo_id) REFERENCES ra_integracion_archivo(archivo_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_nombre_lote FOREIGN KEY (lote_id) REFERENCES ra_integracion_lote(lote_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_nombre_raiz FOREIGN KEY (raiz_id) REFERENCES ra_integracion_raiz(raiz_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_nombre_evento FOREIGN KEY (evento_id) REFERENCES ra_integracion_evento(evento_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET ascii COLLATE ascii_bin',
'SELECT ''DOC130_DDL_NO_AUTORIZADO'' AS estado');
PREPARE doc130_stmt FROM @doc130_sql;
EXECUTE doc130_stmt;
DEALLOCATE PREPARE doc130_stmt;

SET @doc130_sql = IF(@doc130_aplicar=1,
'CREATE TABLE IF NOT EXISTS ra_integracion_intento_nombre (
 intento_id INT UNSIGNED NOT NULL,
 archivo_id INT UNSIGNED NOT NULL,
 version INT UNSIGNED NOT NULL,
 datos_doc LONGTEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 huella BINARY(32) NOT NULL,
 PRIMARY KEY (intento_id),
 KEY ix_intento_nombre_version (archivo_id,version),
 CONSTRAINT fk_intento_nombre_intento FOREIGN KEY (intento_id) REFERENCES ra_integracion_intento(intento_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_intento_nombre_version FOREIGN KEY (archivo_id,version) REFERENCES ra_integracion_nombre_correccion(archivo_id,version) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET ascii COLLATE ascii_bin',
'SELECT ''DOC130_DDL_NO_AUTORIZADO'' AS estado');
PREPARE doc130_stmt FROM @doc130_sql;
EXECUTE doc130_stmt;
DEALLOCATE PREPARE doc130_stmt;
SET @doc130_aplicar=0;
SET @doc130_sql=NULL;

-- Postflight: IF NOT EXISTS no acredita definiciones, índices ni relaciones.
SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('ra_integracion_nombre_correccion','ra_integracion_intento_nombre');
SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,CHARACTER_SET_NAME,COLLATION_NAME
FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
AND TABLE_NAME IN ('ra_integracion_nombre_correccion','ra_integracion_intento_nombre')
ORDER BY TABLE_NAME,ORDINAL_POSITION;
SELECT TABLE_NAME,INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('ra_integracion_nombre_correccion','ra_integracion_intento_nombre')
ORDER BY TABLE_NAME,INDEX_NAME,SEQ_IN_INDEX;
SELECT k.TABLE_NAME,k.CONSTRAINT_NAME,k.COLUMN_NAME,k.REFERENCED_TABLE_NAME,
k.REFERENCED_COLUMN_NAME,k.ORDINAL_POSITION,r.UPDATE_RULE,r.DELETE_RULE
FROM information_schema.KEY_COLUMN_USAGE k
INNER JOIN information_schema.REFERENTIAL_CONSTRAINTS r
ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME
AND r.TABLE_NAME=k.TABLE_NAME
WHERE k.TABLE_SCHEMA=DATABASE()
AND k.TABLE_NAME IN ('ra_integracion_nombre_correccion','ra_integracion_intento_nombre')
AND k.REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY k.TABLE_NAME,k.CONSTRAINT_NAME,k.ORDINAL_POSITION;
