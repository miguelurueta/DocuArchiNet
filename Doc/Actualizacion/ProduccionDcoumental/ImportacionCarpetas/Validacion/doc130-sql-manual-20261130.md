# DOC-130 — SQL manual para MySQL 5.1

Simplificación sobre `49b7c4e5`, a petición del usuario. Archivo para ejecución
completa: [10-instalar-correccion-nombre-mysql51.sql](../Sql/10-instalar-correccion-nombre-mysql51.sql),
en la misma carpeta de los scripts de importación.

Se revisaron los SQL02/08, las definiciones de los cinco padres, el SQL09 y
`MySqlImportacionCarpetasRepository.CorreccionNombre.vb`. Se mantienen los nombres
`ra_integracion_nombre_correccion` / `ra_integracion_intento_nombre`, tipos
INT UNSIGNED, InnoDB, ASCII/ascii_bin, claves e índices y las seis restricciones
FK RESTRICT (siete columnas relacionadas). Las definiciones CREATE TABLE son
idénticas a las del corte anterior; no se cambia el contrato de almacenamiento.

El archivo manual contiene exclusivamente dos CREATE TABLE IF NOT EXISTS.
Conserva las definiciones del SQL10, sin variables, SQL dinámico o consultas de
metadatos. El archivo protegido y sus consultas de revisión se conservan aparte.

El harness nativo existente ahora lee ambos archivos: el validador real acepta
las dos definiciones y rechaza nueve estados incompatibles/parciales por cada
una (18 comprobaciones negativas). Los doce casos de comportamiento DOC130
también pasaron. Se compiló el harness aislado; las fuentes/DLL de la aplicación
no se modificaron. No acredita ejecución en MySQL.

Comando ejecutado: `node .tmp/doc130-implementacion/native-quick.cjs`, que usa
`compileBehaviorHarness` y `--doc130-only` del runner existente. Resultados en
`.tmp/doc130-implementacion/sql-simple-native.log`, excluido de Git.

`NombreSchemaCases` y `NombreSchemaFileCases` en
`tests/ImportacionCarpetasCorreccionNombreSchemaTests.cs` validan los dos contratos;
`compileBehaviorHarness` en `tests/doc110-perfil-importacion-behavior.test.cjs`
incluye el nuevo fixture SQL. La guía explica cuál archivo ejecutar y el
tratamiento de una instalación parcial. El manual oficial se enlaza en esa guía.

La auditoría local comprueba exactamente dos sentencias e igualdad de DDL
con Git y referencias/tipos de todas las FK contra SQL02. No se ejecutaron SQL,
instalaciones, autenticaciones, nuevas ventanas E2E ni cambios en IIS. La parada
de la ventana anterior se conserva. Tareas31/33; E2E real y cierre siguen abiertos.
