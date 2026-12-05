# DOC-132: corrección e índice físico verificados en70/5156

La cadena autorizada de producción de recursos, corrección/almacenamiento y control independiente SELECT acredita18.19: un PDF, una corrección conjunta y un documento, con MODELO corregido en el gabinete y un único intento confirmado. Se completa18.19 por esta cadena de evidencias; los resultados STOPPED anteriores permanecen intactos. No equivale a un PASS global del productor ni cierra DOC-132. Progreso114/116;17.4 y18.20 pendientes.

## Identidades y valores comprobados

| Dato | Resultado |
| --- | --- |
| Ambiente/cuenta |IIS local, cuenta141/empresa2, nivel7/gabinete43 |
| Perfil/publicación/plan |35/56/124, derivados de29/54 |
| Lote/raíz/archivo |70/93/5156 |
| Documento/inventario |**5920/27323** |
| Intento de almacenamiento |**8017**, único y CONFIRMADO, con fin y evidencia iguales al checkpoint |
| Estado de lote/archivo |COMPLETADO |
| Nombre original preservado en la corrección |`225-DOC132-7000000000-MODELO'PRUEBA.pdf` |
| Nombre técnico verificado en las relaciones |`225-DOC132-7000000000-MODELOPRUEBA.pdf` |
| Nombre del listado |`7000000000`, independiente del nombre técnico |
| MODELO histórico/corregido |`MODELO'PRUEBA` → `MODELOPRUEBA`, explícito y comprobado físicamente |
| NUMEROORDEN/tipología |`7000000000`/225, sin cambio |
| Versiones de corrección |una de índices y una de nombre; vínculo al intento8017 y clave interna tipada coherentes |

El control por IDs existente DOC111/DOC117 verificó expediente/clasificación/usuario/empresa, gabinete, inventario, índice de expediente, tipología, clase/formato PDF, relaciones y unicidad. Se verificaron metadatos de bytes/hash del original contra el fixture y la historia de la corrección; no se presenta esto como una descarga o lectura nueva de los bytes del PDF final. El original ya había sido retenido/comprobado por el servicio en el recorrido real y sus metadatos permanecieron iguales en los controles finales.

## Cadena de ventanas

| Ventana | Resultado y alcance |
| --- | --- |
|1ff025d7f36241bd6c0aeddc54cbbfe2 |CONSUMED_STOPPED: creó35/56/124/70/93/5156, recibió el PDF y creó el expediente. Sin corrección ni almacenamiento; documentos917→917. Consulta31,3s frente a límite30s |
|36b19e9241cd52be74e08bfa99aa1b32 |CONSUMED_STOPPED: confirmó/consultó la corrección conjunta y envió un ALMACENAR. Documentos917→918; el servidor terminó331,6s después y el cliente tenía180s. POSTFLIGHT COMPLETE/SOURCE_POSTFLIGHT FAILED; sin acuse recibido |
|3bf07bcd92762fd26f65ed2d4eee1e7f |CONSUMED_STOPPED:19 SELECT, cero HTTP/sesión/efectos. Confirmó5920/27323/8017, corrección/vínculo/original en RA; falló la consulta física que asumía NOMBRE |
|**a091b5452646401f44eca2ae562452df** |**PASS** del control exclusivamente SELECT:41 consultas, cero HTTP/sesión de aplicación/efectos, secretos liberados. Checkpoint, documento físico, índices, historia, publicaciones y estado sin cambios verificados |

La última lectura se ejecutó sobre8c03531829779a6ce9975a43cee9e609cf599503 y estuvo fijada a5920/27323/8017 antes de consultar los valores físicos. Se autorizó como control independiente por la herramienta; no reutilizó las autorizaciones consumidas para repetir escrituras. La evidencia excluida está en `.tmp/doc132-indices-select-a091b5452646/console-result.json`, `checkpoint-reference.json` y `physical-schema.json`. Ninguna credencial, cookie o cadena de conexión se guardó.

## Compatibilidad del comprobador físico

El catálogo real devolvió112 columnas entre las tres tablas consultadas y confirmó que el gabinete no tiene columna física NOMBRE. El comprobador anterior la seleccionaba incondicionalmente. El producto ya contempla NOMBRE opcional en `PerfilImportacionCatalogAdapter.Documento.vb`; el ajuste de la prueba se alineó con ese contrato, sin añadir columnas ni alterar almacenamiento.

Ahora el comprobador exige las columnas obligatorias y los campos de índices, conserva la lectura de NOMBRE si existe y sólo proyecta NULL cuando la columna no existe y el catálogo no la declara visible. También verifica nombres técnicos/listado en sus relaciones autorizadas. Un NOMBRE físico oculto incorrecto continúa fallando. El control real pasó esta variante; no se debilitó la relación por IDs para evitar un error.

145/145 pruebas locales PASS en nueve suites de protocolo/control, con cinco casos de esquema/NOMBRE y uno de checkpoint fijo adicionales a la base anterior. Log excluido `.tmp/doc132-indices-20261203/e2e-schema-proof.tap`. No se recompiló ni cambió VB/JS/SQL de producto: DLL activa `4f0dae2011cedb695396820cca79b0793fc2cd56c0919ef926086db2220c51c9`; escritor protegido `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb`.

## Límites y pendientes

- Los logs STOPPED y SOURCE_POSTFLIGHT FAILED siguen siendo históricos válidos. La lectura SQL confirmó configuraciones/reglas publicadas54 y56, no una comparación final completa de todos los campos mutables de los objetos de perfil.
- Se comprobó la historia SQL persistida, incluido almacenamiento CONFIRMADO. Este control no abrió historia en la interfaz, no probó cursor API ni hizo reapertura; su resultado conserva esos indicadores en false.
- Los331,6s del almacenamiento requieren revisar rendimiento/esperas; la comprobación de datos no resuelve esa latencia. No se aumentó otra vez el timeout ni se envió otro escritor.
- No hay aceptación de otra cuenta, concurrencia nueva ni recepción independiente con otro archivo incierto en esta cadena.17.4 necesita su propio escenario;18.20 queda para aceptación/límites y entrega final. No cerrar ni archivar DOC-132 todavía.
- No repetir corrección, ALMACENAR, recepción ni productor sobre70/5156. Se conservan todos los recursos.
