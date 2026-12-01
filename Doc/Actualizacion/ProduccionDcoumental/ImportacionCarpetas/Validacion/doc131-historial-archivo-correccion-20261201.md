# DOC-131 — Consulta de historial por archivo, 2026-12-01

## Grabación y diagnóstico

Revisión de `Grabación 2026-12-01 105130-prueba-lote-historial.mp4`,89.33s. Lote64 COMPLETADO, carpeta87, archivo4130/documento19272. Aproximadamente17–23s: carpeta/lote muestran «No hay un diagnóstico registrado». Aproximadamente77s: al consultar Archivo4130 aparece «No se pudo consultar el diagnóstico». Al volver al lote reaparece historial vacío. La consulta de nombre intermedia muestra el nombre efectivo y conserva la importación completada; no es una prueba de corrección de nombre ni de almacenamiento nuevo.

El log IIS existente confirma consultas de historial HTTP200 a15:50:11/15:50:15UTC, HTTP500 a15:51:14UTC y HTTP200 a15:51:16/15:51:18UTC. La lectura del log se limitó a fecha/endpoint/estado/duración; sin usuarios, cookies, parámetros o cuerpos y sin repetir peticiones autenticadas.

La causa específica del filtro ARCHIVO estaba en `SqlVinculosDiagnostico`: generaba una condición `lote_id=@lote` directamente sobre `ra_integracion_archivo`. El SQL02 y el fixture del esquema instalado no tienen esa columna en archivos; la relación es archivo.raiz_id → raíz.raiz_id → raíz.lote_id. La corrección previa de FROM DUAL resolvía lote/carpeta, pero la prueba anterior de pertenencia había reproducido este supuesto incorrecto en su expectativa. Esta revisión agrega contraste de columnas con el esquema, no solo comparación de fragmentos SQL.

## Corrección

- `MySqlImportacionCarpetasRepository.Diagnostico.vb`, `SqlVinculosDiagnostico(observacion, parametros)`: el EXISTS de archivo une `ra_integracion_archivo a` con `ra_integracion_raiz r` por raiz_id y filtra `a.archivo_id`/`r.lote_id`; si se proporciona raíz también exige `r.raiz_id`. Conserva el EXISTS independiente de propietario/empresa/nivel del lote. Las referencias del intento exigen tanto archivo como raíz cuando están disponibles. Devuelve SQL SELECT o Nothing para recurso sin lote, sin ampliar autoridad o alterar negocio.
- `tools/e2e/tests/support/doc131-diagnostico.cjs`, snapshot interno de `runReadWindow`: el control de archivos tenía el mismo supuesto; ahora obtiene `a.*` mediante raíz/lote. Sigue siendo un SELECT con parámetro y límite1001, diez consultas antes/después en el segmento completo. No se ejecutó contra IIS o MySQL en esta revisión.
- Sin cambios en SQL11, esquema, datos/documentos existentes, captura pública, permisos, escritores o interfaz productiva.

## Verificación

Antes de corregir, el caso nativo nuevo falló con `membership column absent in schema: ra_integracion_archivo.lote_id`. El protocolo E2E con proveedor sustituido también falló al contrastar esa columna con el esquema. Ambos logs fallidos se conservan.

La nueva comprobación nativa contrasta tablas, alias y columnas del SQL realmente generado con `doc111-esquema-instalado-mysql51.json`: lote, raíz, archivo sin raíz explícita, plan, combinaciones de archivo/raíz/intento. Es una comprobación estructural local; no sustituye ejecución MySQL o control de estado real. El protocolo E2E comprueba igualmente columnas de cada SELECT, en lugar de aceptar cualquier cadena y devolver una lista vacía.

| Comprobación | Resultado |
| --- | --- |
| Casos nativos específicos DOC131 |26/26 PASS; puertos en memoria y metadatos de fixture |
| Harness nativo existente completo |2/2 PASS, incluye26 casos y regresión anterior |
| Cliente/Chromium/protocolo/regresión DOC130 |32/32 PASS |
| Chromium de lote completado sin observaciones |Ampliado: consulta lote y después archivo; conserva COMPLETADO, muestra historial vacío y no llama mutaciones |
| Proyecto completo net461 |Compilación sin errores, advertencias heredadas en log |
| OpenSpec/mapa de fuentes |Validación estricta PASS y mapa actualizado |

Logs y fotogramas excluidos en `.tmp/doc131-video-105130/`: `native-before-fix.log`, `e2e-before-fix.log`, `native-after-fix.log`, `e2e-after-fix.log`, `native-full.log`, `client-final.log`, `build.log`. Grabación, datos de ejecución, respaldos y binarios no se versionan.

## Activación y alcance de aceptación

DLL/PDB corregidos activados en el mismo IIS local, fuentes/hashes/ACL verificados y cuatro respaldos en carpeta propia. DLL activa `e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b`; PDB `ab7043dc55c697c04e9f12b532c39e6054abb3cb4fb66ac14eb9e79751b9bc05`. Estado ACTIVE en `.tmp/doc131-video-105130/activation/deployment.json`; se conserva4d89ca8a anterior. Una petición GET posterior sin autenticación devolvió HTTP200. No se volvió a aplicar SQL ni se modificó el lote64.

La grabación acredita lectura de lote/carpeta después de la primera corrección y documenta el fallo por archivo antes de esta activación. La consulta autenticada por archivo después de este segundo ajuste sigue pendiente; no se declara E2E PASS ni persistencia nueva por el GET de entrada. No se inició login, carga, recuperación o prueba autenticada desde el agente.37/39 tareas;5.10 aceptación y6.3 cierre final abiertas.

Para comprobarlo en la sesión del usuario: recargar la interfaz, consultar el lote y pulsar «Ver diagnóstico4130». Un archivo de un lote anterior a la captura puede mostrar historial vacío; no se reconstruyen errores anteriores ni se fuerza un diagnóstico mutando el lote.
