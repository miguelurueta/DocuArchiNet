-- DOC-132. Aplicación manual autorizada; MySQL 5.1, misma base RA de importación.
-- No ejecutarlo con la cuenta SELECT. No modifica documentos ni índices DA.
-- Primero comprobar base, padres InnoDB y respaldo. IF NOT EXISTS no valida esquema.
SELECT DATABASE() AS base_actual, VERSION() AS version_servidor;
SELECT TABLE_NAME,ENGINE FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN
 ('ra_integracion_lote','ra_integracion_raiz','ra_integracion_archivo',
  'ra_integracion_intento','ra_integracion_evento');

CREATE TABLE IF NOT EXISTS ra_integracion_indice_correccion (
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
 UNIQUE KEY uq_indice_clave (archivo_id,clave_operacion),
 UNIQUE KEY uq_indice_evento (evento_id),
 KEY ix_indice_lote (lote_id,archivo_id,version),
 KEY ix_indice_raiz (raiz_id),
 CONSTRAINT fk_indice_archivo FOREIGN KEY (archivo_id) REFERENCES ra_integracion_archivo(archivo_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_indice_lote FOREIGN KEY (lote_id) REFERENCES ra_integracion_lote(lote_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_indice_raiz FOREIGN KEY (raiz_id) REFERENCES ra_integracion_raiz(raiz_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_indice_evento FOREIGN KEY (evento_id) REFERENCES ra_integracion_evento(evento_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET ascii COLLATE ascii_bin;

CREATE TABLE IF NOT EXISTS ra_integracion_intento_indice (
 intento_id INT UNSIGNED NOT NULL,
 archivo_id INT UNSIGNED NOT NULL,
 version INT UNSIGNED NOT NULL,
 datos_doc LONGTEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 huella BINARY(32) NOT NULL,
 PRIMARY KEY (intento_id),
 KEY ix_intento_indice_version (archivo_id,version),
 CONSTRAINT fk_intento_indice_intento FOREIGN KEY (intento_id) REFERENCES ra_integracion_intento(intento_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_intento_indice_version FOREIGN KEY (archivo_id,version) REFERENCES ra_integracion_indice_correccion(archivo_id,version) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET ascii COLLATE ascii_bin;

-- Revisar estas definiciones antes de activar la capacidad; no basta que existan.
SHOW CREATE TABLE ra_integracion_indice_correccion;
SHOW CREATE TABLE ra_integracion_intento_indice;
