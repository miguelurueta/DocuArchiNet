# DOC-130 — SQL manual para MySQL 5.1

Entrega local sobre `b771930d`, a petición del usuario. Archivo para ejecución
completa: [10-instalar-correccion-nombre-mysql51.sql](../Sql/10-instalar-correccion-nombre-mysql51.sql),
en la misma carpeta de los scripts de importación.

Se revisaron los SQL02/08, las definiciones de los cinco padres, el SQL09 y
`MySqlImportacionCarpetasRepository.CorreccionNombre.vb`. Se mantienen los nombres
`ra_integracion_nombre_correccion` / `ra_integracion_intento_nombre`, tipos
INT UNSIGNED, InnoDB, ASCII/ascii_bin, claves e índices y las seis restricciones
FK RESTRICT (siete columnas relacionadas). Las definiciones CREATE TABLE son
idénticas a las del corte anterior; no se cambia el contrato de almacenamiento.

El archivo manual incluye una activación explícita y después el contenido
íntegro del SQL10 protegido, para no necesitar pegar un SET separado ni usar
SOURCE/DELIMITER. El contrato protegido conserva su valor por defecto0 y ambos
terminan desactivando la variable. Ambos incorporan la consulta del índice SQL09
y el postflight de UPDATE_RULE/DELETE_RULE, alineado con la aplicación.

El harness nativo existente ahora lee ambos archivos: el validador real acepta
las dos definiciones y rechaza nueve estados incompatibles/parciales por cada
una (18 comprobaciones negativas). Los doce casos de comportamiento DOC130
también pasaron. Se compiló el harness aislado; las fuentes/DLL de la aplicación
no se modificaron. No acredita ejecución en MySQL.

Comando ejecutado: `node .tmp/doc130-implementacion/native-quick.cjs`, que usa
`compileBehaviorHarness` y `--doc130-only` del runner existente. Resultados en
`.tmp/doc130-implementacion/sql-manual-native-final.log`, excluido de Git.

`NombreSchemaCases` y `NombreSchemaFileCases` en
`tests/ImportacionCarpetasCorreccionNombreSchemaTests.cs` validan los dos contratos;
`compileBehaviorHarness` en `tests/doc110-perfil-importacion-behavior.test.cjs`
incluye el nuevo fixture SQL. La guía explica cuál archivo ejecutar y el
tratamiento de una instalación parcial. El manual oficial se enlaza en esa guía.

La auditoría local comprueba inclusión literal del contrato, igualdad de DDL
con Git y referencias/tipos de todas las FK contra SQL02. No se ejecutaron SQL,
instalaciones, autenticaciones, nuevas ventanas E2E ni cambios en IIS. La parada
de la ventana anterior se conserva. Tareas31/33; E2E real y cierre siguen abiertos.
