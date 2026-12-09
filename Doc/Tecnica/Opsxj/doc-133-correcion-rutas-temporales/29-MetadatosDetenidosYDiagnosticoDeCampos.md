# DOC-133: discrepancia física detectada; diagnóstico por campos preparado

Fecha: **2026-12-09 UTC**. El usuario autorizó la ventana de sólo lectura121974608243a5290774250880dbadc8 del [corte28](28-LecturaMetadatosSeleccionadosPreparada.md). Se ejecutó una sola vez en LOCAL141/2/223 sobre76/99/9678/19093 y referencias11455/32858/717/1141, con revisiones esperadas5491/6. **46/47 tareas**:8.6 continúa abierta.

## Resultado real de1219

Claim **15:53:14.839UTC**; final **15:54:46.700UTC**. **STOPPED**, código **DOC111_DOCUMENT_VALUES_INVALID**, **34SELECT**, ceroHTTP/sesiones de aplicación/mutaciones. Las entradas SQL se introdujeron en consola privada, no se persistieron y quedaron liberadas. No hubo reconciliación, corrección de nombres/índices, reanudación, almacenamiento o cambio IIS/ACL/DLL.

El control compartido llegó a la comparación de valores físicos del documento seleccionado y se detuvo ante la primera discrepancia. Su condición agrupa expediente/propietario/empresa, tipología, clase, formato y nombres técnico/listado/índice. **La evidencia guardada no permite determinar cuál falló**. No se deduce que haya fallado el nombre, la tipología ni otro campo por el síntoma histórico o por proximidad de eventos.

La comparación individual de valores de índices y el segundo recorrido completo no concluyeron. Se conservan enfalse `selectedPhysicalMetadataVerified`, `fullCatalogVerification`, `pdfBytesVerified`, `causalAttributionVerified` y `reconciliationAuthorized`. No existe un postflight completo de estado de negocio ni prueba de igualdad antes/después; cero mutaciones describe el alcance y ejecución del lector, no un certificado de inmutabilidad frente a terceros.

Verificación posterior **STOPPED_EVIDENCE_VERIFIED**, a15:55:39UTC, sin más SQL/HTTP: código/contadores/concesión/manifest y liberación de credenciales concordantes, fuentes coincidentes en ese momento, DLL A4bf075d1...y ausencia de mantenimiento. Esta comprobación precede a la mejora local del diagnóstico; los hashes de la ventana consumida no se reescribieron para acomodar el código posterior.

Evidencia excluida de Git en `.tmp/doc133-selected-metadata-121974608243a5290774250880dbadc8/`: autorización, claim, estado, resultado y `final-verification.json`. **Ventana consumida: no repetir**, aunque sólo se utilizaran34 de los128SELECT concedidos. La autorización no permitía continuar tras el fallo ni cambiar el lector durante la ejecución.

## Corrección del diagnóstico de pruebas

Se añadió un observador opcional `onDocumentComparison` a `createSelectControls`, sin modificar consultas, reglas o códigos de rechazo del verificador compartido. Antes de lanzar `DOCUMENT_VALUES_INVALID` emite una copia inmutable de **13booleanos**: expedition, indexedExpedition, documentActor, inventoryActor, company, typology, documentClass, cabinetFormat, cabinetName, listingName, indexName, inventoryFormat e indexFormat. No contiene los valores esperados/observados, nombres, credenciales ni filas privadas.

El lector seleccionado transmite esa observación y la CLI acepta únicamente esas claves booleanas. Una ejecución futura conserva en `metadataComparison.checks/failedChecks` qué comparaciones fallaron, incluso al detenerse, sin convertir ese diagnóstico en confirmación de metadatos ni conceder efectos. Errores previos a la comparación dejan la observación nula. Las desigualdades siguen deteniendo antes de consultar de nuevo; no hay retry.

La mejora afecta exclusivamente herramientas de verificación. No cambia VB, escritor, snapshot, datos de negocio, experiencia de usuario, DLL ni el criterio D-06. **96 regresiones locales PASS**, cero fallos/omitidas, en `.tmp/doc133-selected-metadata-field-diagnostic.log`: seis archivos de pruebas del corte28 más observación de campos y contrato cerrado. Los dos negativos nuevos comprueban nombre/tipología mediante indicadores, sanitización y ausencia de segundo recorrido; no simulan haber identificado el campo del resultado real1219.

## Nueva ventana preparada, sin ejecutar

**30c7a09bf50c286c15e31ced37a6e345**, `SQL_READ_ONLY_SELECTED_METADATA`, PREPARED_NOT_AUTHORIZED. Mismo contexto/recursos/revisiones esperadas y DLL A del corte28. Máximo **128SELECT RA/DA en600segundos**, ceroHTTP/sesiones de aplicación/mutaciones, cuenta SQL de lectura mediante consola privada. Perfil, DLL y nueve fuentes del ejecutor ligados por hash; cambio/límite/primer fallo detiene. Objetivo adicional: obtener el desglose booleano de la discrepancia física.

```powershell
node tools/e2e/scripts/inspect-doc133-selected-metadata.cjs --check .tmp/doc133-selected-metadata-30c7a09bf50c286c15e31ced37a6e345/proposal.json
```

**CHECK_PASS**, sin credenciales, consola o consultas reales nuevas. Manifiesto/perfil en esa carpeta excluida e índice en `.tmp/doc133-selected-metadata-prepared-latest.json`. No hay autorización/claim/resultado para30c7. Su ejecución requiere concesión propia: no hereda el remanente de1219 ni ninguna ventana histórica.

No incluye reparar la discrepancia, completar listado, reconciliar19093, reanudar76 o guardar10213. El resultado permitirá formular una corrección concreta si se acredita el campo y su origen; cualquier cambio de negocio mantiene su alcance propio. Independientemente de ello, la incertidumbre causal del marcador genérico123447 sigue sin atribuirse. No convertir un diagnóstico documental positivo en permiso para limpiar raíz99.

OpenSpec estricto, sintaxis Node y `git diff --check` PASS. A permanece instalada; no hubo nueva compilación/despliegue ni aceptación integral/merge/archivo/cierre Jira.
