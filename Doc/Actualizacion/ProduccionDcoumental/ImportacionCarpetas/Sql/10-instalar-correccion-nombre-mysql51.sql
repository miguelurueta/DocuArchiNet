CREATE TABLE IF NOT EXISTS ra_integracion_nombre_correccion (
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
) ENGINE=InnoDB DEFAULT CHARACTER SET ascii COLLATE ascii_bin;

CREATE TABLE IF NOT EXISTS ra_integracion_intento_nombre (
 intento_id INT UNSIGNED NOT NULL,
 archivo_id INT UNSIGNED NOT NULL,
 version INT UNSIGNED NOT NULL,
 datos_doc LONGTEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 huella BINARY(32) NOT NULL,
 PRIMARY KEY (intento_id),
 KEY ix_intento_nombre_version (archivo_id,version),
 CONSTRAINT fk_intento_nombre_intento FOREIGN KEY (intento_id) REFERENCES ra_integracion_intento(intento_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 CONSTRAINT fk_intento_nombre_version FOREIGN KEY (archivo_id,version) REFERENCES ra_integracion_nombre_correccion(archivo_id,version) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET ascii COLLATE ascii_bin;
