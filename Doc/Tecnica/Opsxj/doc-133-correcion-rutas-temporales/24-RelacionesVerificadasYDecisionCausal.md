# DOC-133: relaciones11455/32858 coinciden; decisión causal pendiente

Fecha: **2026-12-09 UTC**. Estado **46/47**,8.6 sigue pendiente. Se completó la lectura autorizada por IDs, sin reconciliación, reanudación o almacenamiento.

## Resultado de a776

El usuario respondió «autorizado» a **a776fc620f636a4592c7829d719e1c6a**, LOCAL141/empresa2/nivel223, lote76/raíz99/archivo9678/intento19093, documento11455/inventario32858 y expediente717/relación1141, revisiones esperadas5491/6. Se ejecutó una vez con cuenta SQL de lectura y consola privada.

Inicio **13:42:27.598 UTC**, final **13:42:57.489 UTC**. Resultado **READ_COMPLETE_RELATIONS_MATCH**: **12 SELECT, ceroHTTP, sesiones de aplicación y mutaciones**, credenciales liberadas; ninguna comprobación parcial fallida.

Comprobaciones que coincidieron:

- Resultado congelado del archivo e intento, identidad del expediente, valores efectivos y gabinete.
- Relación717/1141 con nivel223, usuario141 y empresa2.
- Presencia de documento11455 e inventario32858 y enlaces entre sí, gabinete, expediente y usuario/empresa.
- Una relación de índice para ese inventario y su enlace al expediente717.
- Creación confirmada del expediente; diario de autorización de invocación y retorno observado.

El marcador de raíz sigue siendo **123447**. El informe mantiene `fullCatalogVerification=false`, `pdfBytesVerified=false`, `causalAttributionVerified=false` y `reconciliationAuthorized=false`. No se comprobaron aquí todos los campos del catálogo, nombre de listado o bytes del PDF. La existencia de filas/enlaces no sustituye esas verificaciones ni prueba el origen de un marcador histórico.

Evidencia local excluida de Git: `.tmp/doc133-known-effect-a776fc620f636a4592c7829d719e1c6a/authorization.json`, `claim.json`, `state.json` y `result.json`. Ventana consumida; no repetirla ni ampliar su presupuesto.20163 permanece cerrado y10213 no fue reprocesado.

## Diferencia entre reconciliar un resultado y levantar la raíz

La vía existente es `ReconciliarRecurso`→`ReconciliarIntento`. Tiene verificador completo de relaciones/valores y no dispone de writer para almacenar otro documento. Puede completar el nombre de listado antes de comprobar y, si confirma, modificar intento/archivo y auditoría. **No es una consulta.**

La persistencia documental `MySqlImportacionCarpetasRepository.Reconciliacion.vb:PersistirReconciliacion` cambia explícitamente la raíz de INCIERTO a EXPEDIENTE_CONFIRMADO y el lote a DETENIDO/LISTO antes de llamar a `ConsolidarEnTransaccion`. Por otra parte, `CoordinadorImportacionCarpetas.Causas.vb:EvaluarCausasConsolidacion` conserva un antecedente desconocido cuando la raíz sigue marcada INCIERTO; si recibe una raíz ya desmarcada, retorna sin exigir ese antecedente.

Por tanto, ejecutar sin revisión esta vía no permite afirmar que se cumplió D-06 para el marcador123447. Que sea posterior al resultado19093 no es la prueba causal versionada exigida por el diseño. No se ha ejecutado el endpoint, reproducido el efecto con una mutación real ni declarado que el caso sea elegible para reconciliar; la observación corresponde al orden del código.

## Decisión requerida antes de preparar una mutación

**A. Mantener D-06 estricto, opción recomendada y vigente.** Conservar la raíz INCIERTO mientras no se acredite su antecedente. Revisar/corregir el paso de reconciliación para que no desmarque la raíz antes del evaluador común, con regresión de marcador genérico desconocido y pruebas de la interacción transaccional. La confirmación documental, si se prepara después, no debe conceder por sí sola reanudación o guardado. Aun con esa corrección, la continuidad8.6 necesitará una resolución acreditada del antecedente histórico; no se promete que un ajuste de código por sí solo libere76.

**B. Evaluar una excepción operativa explícita para este caso.** Sólo mediante decisión adicional del usuario sobre76/99/9678/19093 y11455/32858, sin reinterpretar una autorización de lectura como aceptación. Habría que documentar exactamente qué criterio causal se exceptúa, sus límites y controles; exigir comprobación completa del producto y una ventana de mutación propia. No elimina otras guardas ni autoriza duplicar documentos, reanudar o guardar10213. Esta alternativa no está aceptada ni es una operación lista para ejecutar.

No existe autorización de reconciliación, excepción D-06 o nueva ventana con efectos. La pregunta siguiente es una decisión de alcance/diseño, no otro permiso de lectura de las mismas referencias. Ambas opciones conservan la historia de20163 y los demás recursos.

## Verificación de esta continuación

La novedad es la lectura real de12SELECT, contrastada con el informe saneado y la liberación de credenciales. El lector corresponde al commit **fbcc5e63** y a sus **46 regresiones locales PASS** del corte23; no se atribuye una nueva corrida a esta continuación. No se modificó código de producto/ejecutor versionado ni se recompiló, desplegó o cambió IIS/ACL.

Verificación posterior local **READ_EVIDENCE_VERIFIED**, sin abrir conexiones:14 comprobaciones true, referencias y límites correctos, cuatro límites de evidencia conservados en false, credenciales liberadas y DLL certificada intacta. Se guardó `final-verification.json` en la carpeta excluida de la ventana. OpenSpec estricto y `git diff --check` PASS. La pregunta de decisión se presentó al usuario; no se interpreta la autorización anterior de lectura como selección de una opción o permiso de mutación.
