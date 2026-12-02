# SQL11 — Diagnóstico persistente de importación

Aplicación manual MySQL5.1: el instalador crea una tabla InnoDB, sin modificar datos ni control documental. No tiene FK hacia las entidades de negocio para mantener aislada la transacción diagnóstica. `IF NOT EXISTS` no acredita que una tabla existente sea compatible.

Antes de aplicar, confirmar ambiente/esquema y autorización de DDL. Control solo SELECT:

```sql
SELECT DATABASE(), VERSION();
SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='ra_integracion_diagnostico';
SELECT COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,COLLATION_NAME,EXTRA
FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
AND TABLE_NAME='ra_integracion_diagnostico' ORDER BY ORDINAL_POSITION;
SELECT INDEX_NAME,NON_UNIQUE,SEQ_IN_INDEX,COLUMN_NAME,SUB_PART
FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
AND TABLE_NAME='ra_integracion_diagnostico' ORDER BY INDEX_NAME,SEQ_IN_INDEX;
```

Aplicar `11-diagnostico-persistente-mysql51.sql` con la cuenta de instalación autorizada. No emplear la cuenta SELECT para DDL. Comprobar17 columnas,15 partes de índices, ASCII binario y ningún FK. Si existe una definición distinta, conservarla y preparar una migración revisada; no borrar ni recrear con datos. DDL hace commit implícito: no prometer rollback transaccional.

Los lectores y escritores detectan capacidad ausente/incompatible. Su indisponibilidad no cambia el resultado de importación; la respuesta indica si el diagnóstico fue registrado, no confirmado o no vinculable. Persistencia propia: una fila por operación, documento público hasta16KiB, cuatro puntos y16 incidencias. Apertura y comandos con espera de2s, sin retry ni reparación de negocio.

No hay purga automática. La retención de staging no autoriza eliminar estos registros. El crecimiento es proporcional a peticiones mutadoras; lecturas de historial no insertan. Definir y autorizar por separado una política de conservación/mantenimiento antes de borrar registros. Para retirar la captura, conservar tabla y lectura; no cambiar intentos, diario, evidencia o permisos. Nunca convertir una ausencia de diagnóstico en prueba de ausencia de efecto.
