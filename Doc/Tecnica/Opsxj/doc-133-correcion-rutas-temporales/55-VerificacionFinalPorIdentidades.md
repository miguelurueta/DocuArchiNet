# DOC-133: verificación final por identidades, sin repetir efectos

Fecha:2026-12-11, America/Bogota. Se continúa la revisión de evidencia del caso aceptado. La lectura real termina **READ_COMPLETE_FINAL_CASE** y la comprobación independiente de artefactos **PASS_FINAL_CASE_EVIDENCE_VERIFIED**. Se completan **8.6 y15.4:76/80 tareas**, cuatro pendientes. No se repiten reparaciones, almacenamiento, reanudación o cierre.

## Alcance ejecutado

Ventana nueva `432a828ff57bb0d8a4390c6a5b08407a`, LOCAL, contexto de datos141/empresa2/nivel223, lote76/raíz99, archivos10213 y9678. Autorizada mediante la aprobación de plataforma del comando concreto que abre la consola privada. Máximo32SELECT/600s, cero HTTP/sesiones de aplicación/mutaciones. El usuario suministra la cuenta SQL en entrada privada enmascarada; los valores se mantienen en memoria y se liberan al terminar. No se guardan ni imprimen credenciales o conexiones.

Resultado observado: **30 SELECT**, dos recorridos completos coincidentes; fin `2026-12-12T04:21:47.081Z` (23:21:47 del11 en Bogotá). Se comprueba origen RA/DA concordante y destino del DSN ligado por hash, propietario/empresa/nivel, lote y raíz completados,994/994 archivos completados y cero claims/incertidumbres/intentos pendientes.

## Referencias acreditadas

| Recurso | Evidencia actual |
|---|---|
| Archivo10213, reserva preparada anterior | Intento20163 RECHAZADO con EJECUCION_CERRADA_SIN_INVOCACION; sin autorización/retorno de escritor en su diario. Se conserva la prueba real anterior del corte22. |
| Archivo10213, continuación posterior | Un único intento ALMACENAR posterior,20546 CONFIRMADO; documento11990/inventario33395. Diario V2 completo con una reserva, inicio, autorización, retorno y resultado. |
| Archivo9678, documento existente | Sigue con intento19093, documento11455 e inventario32858; confirmado, sin nuevo intento de almacenamiento de ese archivo. Coincide con las referencias conocidas del corte24. |
| Relaciones físicas registradas | Ambos documentos/inventarios/índices únicos y coherentes con expediente717, relación1141, actor141 y empresa2. |
| Cierre del lote | Evento134960, CERRAR_LOTE_VERIFICADO_V1/LOTE_CERRADO_VERIFICADO, aceptado por el codec nativo. Contexto/snapshot/revisiones y raíces coinciden con el estado leído. |
| Marcador anterior | Evento123447 sigue presente como RAIZ_INCIERTO y aparece referenciado en la auditoría nueva del cierre. No se borra ni se inventa una causa histórica. |

Los lectores nativos validan los diarios V2, sus hashes internos, solicitudes, recepción y referencias de original, documento e inventario. El resultado original del diario y el estado confirmado actual se distinguen. Los controles permiten acreditar la continuidad posterior de10213 y la conservación de identidades del documento9678. Son lecturas posteriores de operaciones ya realizadas y aceptadas, no nuevos efectos documentales.

## Herramientas y verificación

`tools/e2e/tests/support/doc133-final-case-inspection.cjs` define el alcance cerrado, consultas parametrizadas acotadas, comparación de ambos recorridos y reporte saneado. `tools/e2e/scripts/inspect-doc133-final-case.cjs` reutiliza la consola privada y el control ODBC SELECT existente; liga manifiesto, autorización, fuentes, perfil, DLL instalada y decodificador por SHA256. Consume la ventana una sola vez y detiene ante cambios o discrepancias.

`tests/ImportacionCarpetasFinalEvidenceTests.cs`, registrado en el arnés Framework, reutiliza CierreLoteImportacion.Leer y ValidarDiarioDocumentoV2 de producción. Los datos privados se envían por stdin UTF8 y se procesan en memoria; el decodificador devuelve sólo estado/IDs/comprobaciones. No se persisten las filas SQL ni paquetes crudos. No se agrega un endpoint de aplicación.

`node --test tests/doc133-final-evidence.test.cjs`: **11 PASS**, sin omisiones. Incluye ocho casos de codec nativo, IPC UTF8, doble lectura, propietario/identidades/diarios alterados, invocación indebida del intento preparado, presupuesto, cambios entre recorridos y autorización ligada al alcance. Son verificaciones locales con consultas simuladas, separadas de los30SELECT reales anteriores; los conteos se solapan y no se suman.

Regresión combinada con las guardas de integración de reparación y el puente PowerShell: **15 PASS**, cero omisiones. OpenSpec estricto y trazabilidad OPSXJ PASS; el inventario mantiene80 tareas y registra76 completas.

La verificación independiente sólo lee artefactos y hashes, sin nuevas conexiones: confirma resultado, autorización, alcance,30SELECT/cero efectos, referencias, credenciales liberadas y fuentes/DLL/decodificador concordantes. No hay mantenimiento residual. La DLL principal conserva `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`.

| Huella de evidencia | SHA256 |
|---|---|
| Manifiesto | `934c8b03e295f571cb8884d6b568e33c7e2de1124eaebcfd1f1671b5a788fa0c` |
| Resultado saneado | `12be31ab7c7d603bd1a2ac54ad1399923b23492aa4bdff0a7b829d2af00881d8` |
| Huella de filas/consultas comparadas en memoria | `11999485457ffa2a5a243f82afeeb54962a33402b094d3b5ea411e35171c7f21` |

Manifiesto, autorización, claim, estado, binarios de lectura y resultado permanecen excluidos en `.tmp/doc133-final-case-432a828ff57bb0d8a4390c6a5b08407a/`. Verificación final: `2026-12-12T04:25:26.236Z`. La ventana está **consumida; no repetir**. No se instala o activa el laboratorio4e55ed21.

## Criterios cerrados y límites

**8.6 completa:** la evidencia nueva liga la reserva20163 cerrada sin invocación a una única continuación20546 y al documento/inventario confirmados. **15.4 completa:** se revalidan los casos aceptados, las identidades del documento existente, el límite de un guardado posterior y el marcador conservado con estado final informado. Se combinan la aceptación manual46, la prueba de cierre preparado22 y las referencias conocidas24 con la lectura actual, sin repetir mutaciones.

**16.7 conserva pendiente la comprobación autenticada del contrato ASMX.** Ya quedan acreditados evento/IDs/revisiones del cierre y su consulta durable por lectura independiente; esta ventana tuvo cero HTTP y no se presenta como E2E autenticada. Ese pendiente puede abordarse consultando el resultado ya emitido, sin volver a cerrar el lote.

14.3/14.4 conservan pruebas de robustez/integración/E2E de la ampliación;15.3 conserva el vínculo integral con esa evidencia de laboratorio. La instalación52 y el resultado funcional aceptado siguen acreditados. No se releen aquí los bytes de los PDF, no se reejecuta el catálogo completo y no se afirma una matriz real de rollback/charset/concurrencia.
