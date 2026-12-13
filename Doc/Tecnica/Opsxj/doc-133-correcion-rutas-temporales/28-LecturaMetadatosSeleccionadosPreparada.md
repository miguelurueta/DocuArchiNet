# DOC-133: lectura ampliada de metadatos preparada

Fecha: **2026-12-09**. Continuación de8.6 tras [activar A](27-ActivacionAEstrictaVerificada.md). **46/47 tareas**: esta preparación no completa la continuidad de10213 y no ejecuta consultas operativas ni reconciliación. A permanece instalada, sin cambios de producto/IIS/ACL.

## Qué falta y qué puede comprobarse ahora

La lectura histórica a776 confirmó referencias y relaciones de11455/32858, pero dejó sin comprobar nombre técnico/listado, clasificación e índices físicos. `createSelectControls.verifySelectedDocument` ya ofrece comprobación por IDs en un expediente poblado y acepta un resultado documental incierto sin modificar su estado. Se reutiliza ese control en lugar de invocar `ReconciliarRecurso`, que puede completar nombre de listado y persistir cambios.

La decisión **A/D-06** sigue vigente. El lector de causas del producto admite como antecedente `CONSOLIDAR_CAUSAS_V1` validado, no el evento genérico `CONSOLIDAR_ESTADO`. Por tanto, **aunque esta lectura coincida, no acreditará123447 ni habilitará reanudación**. Su utilidad es localizar o descartar discrepancias documentales concretas antes de preparar cualquier reconciliación. No se crea procedencia retroactiva ni se propone una excepción causal.

## Implementación de diagnóstico

`tools/e2e/tests/support/doc133-selected-metadata-inspection.cjs` compone el lector de relaciones existente con `verifySelectedDocument` de DOC111. Realiza dos recorridos de lectura y exige igualdad de todos los resultados/consultas en memoria antes y después; no afirma una transacción consistente entre todos los SELECT ni que no puedan ocurrir cambios transitorios entre observaciones.

Cada recorrido comprueba propietario/contexto y revisiones; mismo origen RA/DA; resultado del archivo/intento y creación; nombres/valores congelados; metadatos de columnas/nombre visible; clasificación del expediente, tipología, clase, formato e índices del documento seleccionado. Consulta únicamente11455/32858 y717/1141, sin exigir un solo documento en todo el expediente. Los SELECT del control compartido se acotan con LIMIT; el schema permite1024 columnas más testigo y las consultas individuales dos filas para detectar ambigüedad.

Se admiten hasta **32 índices**, JSON/cadenas de hasta131072 caracteres y hasta128SELECT totales/600s. Con32índices y objetivo de listado son118SELECT; el presupuesto no se amplía. Se consultan ambos recorridos por separado: un cambio, exceso, relación cruzada, nombre/índice distinto u origen RA/DA no concordante detiene.

Si hay vínculos de corrección de nombre o índices del intento, se detiene con `CORRECTION_REQUIRES_NATIVE`: este lector no sustituye el proyector nativo por el nombre original. El objetivo de listado persistido se contrasta con recurso/valor, pero no se presenta esa comparación parcial como validación nativa completa de su sello ni del catálogo actual de permisos.

El resultado puede acreditar `selectedPhysicalMetadataVerified=true` y `stableBeforeAfter=true`. Mantiene **fullCatalogVerification=false, pdfBytesVerified=false, causalAttributionVerified=false y reconciliationAuthorized=false**. No lee archivos PDF ni originales, no verifica hermanos completos y no proporciona elegibilidad para un efecto. Sólo devuelve IDs, códigos y comprobaciones; los nombres, índices, filas privadas y valores internos permanecen en memoria.

`tools/e2e/scripts/inspect-doc133-selected-metadata.cjs` reutiliza el recolector privado, `queryRows` ODBC y su PowerShell existentes. No implementa autenticación HTTP ni otra plataforma E2E. Vincula manifiesto cerrado, perfil DSN, nueve fuentes del ejecutor y SHA256 de la DLL instalada; revalida fuentes/perfil/DLL antes de cada consulta. Las dos entradas SQL son secretas y efímeras; se liberan en finally y el informe no guarda errores privados. La concesión se liga al hash exacto del manifiesto; una ventana consumida se rechaza antes de nuevos efectos. `--check` no solicita consola, credenciales, red ni base.

## Ventana concreta pendiente

| Campo | Alcance |
| --- | --- |
| Ventana | `121974608243a5290774250880dbadc8` |
| Estado | `PREPARED_NOT_AUTHORIZED`; sin autorización/claim/resultados operativos |
| Ambiente | LOCAL, cuenta SQL de sólo lectura introducida en consola privada |
| Contexto de negocio | Usuario141/empresa2/nivel223 |
| Recursos | Lote76/raíz99/archivo9678/intento19093 |
| Referencias conocidas | Documento11455/inventario32858/expediente717/relación1141 |
| Revisiones esperadas | Lote5491/archivo6; una diferencia detiene |
| DLL instalada exigida | `4bf075d19271740bfe8401cc3327a7a6da17f89a2fc60a0f89c0083acdd04360` |
| Máximos |128SELECT RA/DA,600segundos; ceroHTTP/sesiones de aplicación/mutaciones |

Manifiesto/perfil excluidos de Git en `.tmp/doc133-selected-metadata-121974608243a5290774250880dbadc8/`. Índice en `.tmp/doc133-selected-metadata-prepared-latest.json`. No se han recogido credenciales ni abierto consola. La antigua ventana a776 permanece consumida y no se reutiliza.

```powershell
node tools/e2e/scripts/inspect-doc133-selected-metadata.cjs --check .tmp/doc133-selected-metadata-121974608243a5290774250880dbadc8/proposal.json
```

**CHECK_PASS** sin consulta real. Ejecutar requerirá autorización específica de este alcance y cuenta de lectura; el «autorizado» anterior correspondía únicamente al despliegue a86d, ya consumido. La nueva concesión no incluirá cerrar intentos, corregir nombres/índices, reconciliar19093, reanudar lote ni guardar10213. No requiere cambiar IIS o la DLL.

## Verificación local

**94 pruebas PASS, cero fallos/omitidas**, log `.tmp/doc133-selected-metadata-regression.log`. Seis archivos: lectores/ventana nuevos, relaciones previas, control por IDs DOC117 y regresiones DOC131/DOC132. Incluye conteo real de consultas simuladas (56 con un índice/objetivo,118 con32), rechazo de33, overlays, drift, columnas/nombre/tipología/índices erróneos, orígenes cruzados, contrato/concesión/baseline/perfil alterados y ventana consumida. Una interrupción simulada del recolector prueba liberación de entradas privadas y resultado sin el texto de la credencial; cero SQL real.

`node --check`, OpenSpec estricto y `git diff --check` validan los nuevos archivos y documentación. No hubo build/deploy nuevos porque no cambia producto; no se presenta esta regresión como MySQL real/E2E autenticada.8.6 continúa abierta y no se autoriza merge, archivo OpenSpec o cierre Jira.
