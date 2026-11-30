# DOC-130 — Aplicación manual del esquema de nombres

## Archivo para ejecutar completo desde el administrador MySQL

Usar [10-instalar-correccion-nombre-mysql51.sql](10-instalar-correccion-nombre-mysql51.sql)
seleccionando la misma base RA que contiene las tablas `ra_integracion_*` de
importación. Ejecutar el archivo completo en una misma conexión con la cuenta
autorizada para CREATE TABLE. Incluye la activación y el contenido íntegro del
SQL10; no requiere pegar una instrucción previa ni usar SOURCE o cambiar DELIMITER.
El script termina restableciendo la variable de activación a 0.
Configurar el cliente SQL para detenerse al primer error, sin continuar ni
reintentar automáticamente una instalación parcial.

Conserva el prefijo `ra_integracion_`, INT UNSIGNED, InnoDB, ASCII/ascii_bin y
ON DELETE/UPDATE RESTRICT de los scripts 02/08 de esta misma carpeta. Crea las
tablas nuevas en orden: `ra_integracion_nombre_correccion` y después
`ra_integracion_intento_nombre`. No cambia la configuración de claves foráneas.

El archivo [10-correccion-nombre-mysql51.sql](10-correccion-nombre-mysql51.sql)
sigue siendo el contrato protegido: sin activación previa su DDL no se ejecuta.
El instalador manual incorpora ese contrato literalmente; si cambia, actualizar
también su copia incluida. Ambos archivos se validan con el comprobador real del
repositorio y los casos de instalación parcial/incompatible del harness existente.

La instalación manual comprende estas dos tablas. El índice de SQL09 se comprueba
como prerrequisito separado; este archivo no lo altera. Las verificaciones y los
límites siguientes aplican a ambas formas de ejecución.

Compatibilidad contrastada con el [manual oficial MySQL 5.1](https://downloads.mysql.com/docs/refman-5.1-en.pdf#page=1438):
CREATE TABLE admite PREPARE/EXECUTE; las comprobaciones usan metadatos disponibles
en MySQL 5.1 GA. La [sección REFERENTIAL_CONSTRAINTS](https://downloads.mysql.com/docs/refman-5.1-en.pdf#page=2532)
documenta UPDATE_RULE y DELETE_RULE, que ahora se muestran en el postflight,
igual que en el validador del repositorio.

## Verificaciones e instalación parcial

El script 10 entrega dos tablas adicionales; no modifica recepción, plan,
inventario, bytes ni nombres históricos. Su presencia en Git no acredita
instalación. Ejecutarlo exige autorización específica de ambiente/base/DDL.

1. Confirmar la base y versión mediante SELECT; conservar respaldo y evidencia
   saneada. Verificar que los cinco padres usan InnoDB y sus PK son INT UNSIGNED.
   No ejecutar sobre una base no confirmada ni convertir sus tipos automáticamente.
2. Desplegar lectores compatibles antes de admitir correcciones. En una ventana
   autorizada, ejecutar `SET @doc130_aplicar=1` y después el script 10 en la misma
   conexión. El valor por defecto es 0. No hay DDL en el arranque de la aplicación.
3. Comparar todas las columnas, PK, claves únicas, índices, FK, ASCII/ascii_bin
   y motor de ambas tablas con las definiciones. CREATE IF NOT EXISTS no valida
   un objeto preexistente: cualquier discrepancia impide dar por lista la capacidad.
4. Si solo se creó la primera tabla, detener escrituras nuevas. MySQL 5.1 realiza
   commit implícito de DDL: no prometer rollback del esquema. Inspeccionar cada
   objeto con SELECT; si coincide, repetir la creación de la tabla ausente con
   autorización vigente y repetir el postflight. No borrar la primera tabla.
5. Validar la nueva capacidad con datos descartables y autorización de pruebas
   específica. No usar el lote histórico como prueba ni editar su nombre por SQL.

Historial: una fila por archivo/versión, clave idempotente única por archivo y
evento durable propio. El vínculo de intento fija esa versión y sus valores de
almacenamiento. Ambos documentos se serializan como texto ASCII canónico, sin
depender de JSON nativo ni capacidades posteriores a MySQL 5.1.

Para retirar la función, impedir nuevos comandos conservando sus lectores y
recuperación. Si existen correcciones o intentos vinculados, no regresar a un
binario que solo entiende NombreOriginal. Conservar tablas, historial, eventos
y vínculos; corregir hacia adelante. No se proporciona DROP ni un borrado de
correcciones como retorno. Las consultas de control operativo siguen siendo SELECT.

Antes de activar, comprobar por SELECT el índice `ix_integracion_evento_recurso` de SQL09 (lote_id,recurso_tipo,recurso_id,accion); completarlo dentro de la autorización DDL si falta. Las nuevas lecturas del diario usan esa clave por recurso. La validación de rendimiento físico sigue abierta en la E2E.
