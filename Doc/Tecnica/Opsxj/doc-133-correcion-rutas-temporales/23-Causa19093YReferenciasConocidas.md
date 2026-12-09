# DOC-133:19093 tuvo invocación/retorno; referencias por comprobar

Fecha: **2026-12-09 UTC**. Estado **46/47**;8.6 sigue pendiente. La lectura identificó una causa diferente del PREPARADO20163 ya cerrado. No se ha reconciliado9678 ni reanudado/almacenado10213.

## Lectura514 completada

La instrucción del usuario «continua», tras la propuesta concreta514, autorizó ampliar el diagnóstico de sólo lectura a9678/19093. Ventana **5140685499f131397ab56c5b92878a9e**, contexto LOCAL141/empresa2/nivel223, lote76/raíz99. Se ejecutó el lector SQL existente; **11 SELECT, ceroHTTP, sesiones de aplicación y mutaciones**, credenciales liberadas. Inicio **13:28:43.260 UTC**, final **13:29:10.960 UTC**. Resultado **READ_COMPLETE_ELIGIBILITY_PENDING**, inventarios acotados completos. La ventana queda consumida; no se amplió ni repitió.

| Recurso | Observación actual |
| --- | --- |
| Lote76 | PENDIENTE_VERIFICACION, revisión5491, pausado. |
| Raíz99 | INCIERTO, revisión4, expediente717/relación1141, creación confirmada. |
| Archivo9678 | RECIBIDO/INCIERTO, revisión6, activo19093. Su resultado contiene **DocumentoId11455 / InventarioId32858**. |
| Intento19093 | INCIERTO, sin fin. El lector no identifica un checkpoint PREPARADO/AUTORIZADO/RETORNO_OBSERVADO en el documento actual: **observedPhase=UNKNOWN**. Esto no significa ausencia de invocación. |
| Pendientes de la raíz | Sólo19093/9678 en los inventarios de intentos/archivos bloqueados. No se modificó10213. |

Diario focal observado:

| Evento | Acción | Código |
| --- | --- | --- |
|123442|RESERVAR_INTENTO|INTENTO_RESERVADO|
|123443|INICIAR_ALMACENAMIENTO_V2|ALMACENAMIENTO_PREPARADO_V2|
|123444|AUTORIZAR_INVOCACION_DOCUMENTAL|INVOCACION_DOCUMENTAL_AUTORIZADA|
|123445|OBSERVAR_RETORNO_DOCUMENTAL|RETORNO_DOCUMENTAL_OBSERVADO|
|123446|RESULTADO_ALMACENAMIENTO_V2|RESULTADO_INCIERTO|

El marcador123447/CONSOLIDAR_ESTADO de raíz es posterior a ese diario; sigue siendo genérico y no tiene procedencia causal versionada. La proximidad de números de evento **no acredita por sí sola** atribución causal. La referencia11455/32858 tampoco prueba existencia o consistencia física: aún no se consultaron sus filas, relaciones, nombres/índices ni bytes del PDF.

Este caso no debe tratarse como cierre sin invocación: el diario registra autorización y retorno. No repetir el escritor, borrar el intento, restablecer flags o inferir ausencia documental. La historia de20163 permanece cerrada y no se reintenta su recuperación.

Evidencia local excluida de Git: `.tmp/doc133-other-cause76-5140685499f131397ab56c5b92878a9e/authorization.json`, `claim.json`, `state.json` y `result.json`. No contiene credenciales/cookies/conexiones; el informe proyecta referencias/estados/códigos.

## Vía existente que debe evaluarse antes de efectos

El coordinador histórico ofrece `ReconciliarIntento`, expuesto por `ReconciliarRecurso`. Para ALMACENAR exige intento/archivo INCIERTO, resultado persistido concordante, creación conocida y IDs de documento/inventario válidos. `VerificadorReconciliacionImportacion` llama a `ComprobarAlmacenamiento` para comprobar relaciones/valores por IDs, sin invocar el escritor ni crear otro documento.

No equivale a una consulta: el coordinador puede completar el nombre de listado antes de verificar; si confirma, el repositorio actualiza intento/archivo, registra auditoría y cambia agregados. En particular, `PersistirReconciliacion` contiene una transición de raíz INCIERTO→EXPEDIENTE_CONFIRMADO antes de la consolidación. Debe revisarse esa interacción con el criterio causal D-06 y el marcador genérico123447 antes de proponer su ejecución; los IDs encontrados no autorizan liberar la raíz. No se ejecutó este endpoint ni se modificó producto.

## Comprobación por IDs preparada, sin ejecución

Ventana nueva **a776fc620f636a4592c7829d719e1c6a PREPARED_NOT_AUTHORIZED**, tipo SQL_READ_ONLY_KNOWN_EFFECT. Mismo LOCAL141/2/223,76/99/9678/19093, lote5491/archivo6; documento11455/inventario32858 y expediente717/relación1141. Cualquier cambio de contexto, resultado/referencias o revisión detiene.

Máximo **12 SELECT RA/DA y600segundos**, ceroHTTP/sesiones de aplicación/mutaciones. Reutiliza `queryRows` y agrega un lector acotado por PK; no busca documentos por nombre ni exige que todo el expediente tenga un único documento. Verificará presencia/unicidad y enlaces de gabinete, inventario, índice y expediente; concordancia entre resultados congelados, valores efectivos, creación y diario. Las filas/campos privados se comparan en memoria; sólo se devuelven referencias, booleanos y nombres fijos de comprobaciones fallidas.

El informe distingue deliberadamente **evidencia parcial** de confirmación: `fullCatalogVerification=false`, `pdfBytesVerified=false`, `causalAttributionVerified=false`, `reconciliationAuthorized=false`, incluso si todas sus comprobaciones pasan. No ejecuta el verificador completo del catálogo ni examina bytes NTFS; tampoco acredita la causa histórica del marcador. Un documento ausente o una relación cruzada produce diagnóstico negativo, nunca permiso de crear otro documento.

```powershell
node .tmp/doc133-known-effect-a776fc620f636a4592c7829d719e1c6a/console.cjs --check
```

Resultado **CHECK_PASS / realExecution=false**, Node --check PASS; no autorización ni claim de ejecución para esta ventana.514 tenía su presupuesto cerrado de11SELECT; esta propuesta distinta no lo amplía ni se ejecuta como retry. Necesita la decisión del usuario sobre comprobar ahora las referencias en RA/DA, sin autorizar reconciliación o almacenamiento.

## Verificación local

**46 pruebas PASS**: las41 regresiones anteriores más5 del lector nuevo. Cubren consultas por IDs con límite, ausencia de documento, inventario cruzado, índice duplicado, cambio de propietario/intento y rechazo de identificadores de gabinete no válidos; no se exponen valores privados ni se concede elegibilidad. Son pruebas sintéticas; no demuestran todavía la existencia real de11455/32858. Sin cambios de producto VB, escritor/baseline, IIS, DLL o ACL.

OpenSpec estricto, Node --check y `git diff --check` PASS. Se volvió a comprobar la DLL activa: conserva SHA256df036095ec6436b063cd9b37a4b67bce1b1ee7988cc6a699a7d620c3854ba820. La propuesta a776 no tiene autorización ni claim de ejecución.
