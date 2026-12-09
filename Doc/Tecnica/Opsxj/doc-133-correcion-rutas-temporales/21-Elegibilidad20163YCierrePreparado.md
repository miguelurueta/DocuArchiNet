# DOC-133: elegibilidad indicativa de20163 y cierre preparado

Fecha: **2026-12-09 UTC**. Estado **45/47**, tarea8.4 completada.8.5 y8.6 pendientes. El despliegue principal conserva su DLL certificada; no se ejecutaron cierres, reanudaciones o almacenamientos del caso76.

## Consulta225 autorizada: PASS

El usuario autorizó expresamente **225ce01b74d14021cda1e797f1d48bcc**, LOCAL principal, cuenta141/empresa2/nivel223, lote76/raíz99/archivo10213/intento20163. Se ejecutó mediante la CLI DOC111 y el modo version2/INSPECT/FOCAL, con credenciales efímeras de consola privada.

Inicio **13:00:39.227 UTC**; final **13:01:59.235 UTC**. Resultado **PASS**, controles: **23 SELECT,241HTTP, una sesión**. Los HTTP incluyen navegación y recursos de la página; el driver envió una consulta de elegibilidad. Cero cierre, documentos o recepciones nuevos; pausa conservada, credenciales liberadas y hash de la DLL verificado antes/después. No hubo cambios de IIS, ACL o binarios. La ventana queda consumida, sin retry.

| Recurso o respuesta | Resultado revalidado |
| --- | --- |
| Lote76 | EN_CURSO, revisión **5489**, pausado. |
| Raíz99 | INCIERTO, revisión **4**, expediente **717**, relación **1141**. |
| Archivo10213 | RECIBIDO/EN_CURSO, revisión **5**, intento activo **20163**, sin documento/inventario de resultado. |
| Intento20163 | EN_CURSO, sin fin, fase observada **PREPARADO**. |
| API de elegibilidad | `creacionConfirmada=true`, `cierreDisponible=true`, motivo **PREPARADO_CANDIDATO**; referencias y revisiones exactas. |
| Otra causa activa | Archivo **9678**, intento **19093**, ALMACENAR/INCIERTO. No intervenido. |
| Antecedente de raíz | Evento **123447**, CONSOLIDAR_ESTADO, previo al diario de20163, sin atribución causal acreditada. |

Las once consultas focales anteriores y posteriores coinciden, incluida su huella **0d770c2444380fc10faa70789202473889a856105992d74184930b244de661eb**. No se declara verificación de todo el historial ni de documentos hermanos físicos: `protectedHistoryVerified=false`, `siblingsVerified=false`, `physicalGuardsAcquired=false`. El resultado acredita la consulta real y las causas vigentes, no concede una mutación futura ni garantiza superar las guardas NTFS.

Evidencia saneada, local y excluida de Git: `.tmp/doc133-focal76-225ce01b74d14021cda1e797f1d48bcc/authorization.json`, `result.json`, `control.json` y `state.json`.241HTTP no son241 mutaciones. Se conservan los STOPPED previos, especialmente49a por presupuesto, sin convertirlos en PASS.

## Preparación de un cierre único, sin ejecutarlo

Ventana nueva **25562022ff8dfccb2028b2d4677416b7**, estado **PREPARED_NOT_AUTHORIZED**. LOCAL principal, misma cuenta/contexto y recursos76/99/10213/20163; revisiones esperadas5489/5; DLL **df036095ec6436b063cd9b37a4b67bce1b1ee7988cc6a699a7d620c3854ba820**. Un cambio exige detener, no actualizar automáticamente el manifiesto.

Alcance propuesto: consultar de nuevo elegibilidad y, sólo si permanece válida, **como máximo un RecuperarDocumentoV2** para cerrar20163 sin invocación del escritor. Se exigirán guardas físicas/exclusión del original, reautorización y CAS transaccional del producto. Resultado esperado: intento RECHAZADO con historia durable y archivo NO_INICIADO, sin documento/inventario nuevo. Conservar pausa, originales, documentos/hermanos y otras causas; no reanudar, recibir, almacenar, crear planes/lotes/expedientes, reiniciar pools, alterar IIS/ACL o ejecutar SQL manual de escritura.

El cierre no promete liberar raíz99:19093 y el marcador genérico siguen siendo causas ajenas/no acreditadas. No actuar sobre9678 ni borrar su bloqueo. No restablecer flags o intentar revivir el intento cerrado. Una respuesta ambigua o cualquier fallo detiene, sin segunda mutación; exige comprobar estado en otra ventana de lectura antes de decidir. El retorno de binario sigue siendo el compatible certificado del corte19, nunca la DLL anterior incompatible con historia nueva.

### Controles completos y presupuesto explícito

La lectura focal usada para consultar **no sustituye** las huellas completas requeridas antes de un cierre. Se añadió manifiesto **version3, action=CLOSE, historyPageRows=500, maximumPages=80**. Conserva las seis familias de huellas SHA256: archivos hermanos, intentos ajenos, eventos ajenos y documentos/inventario/índices del expediente. No se omiten esas comprobaciones para hacer pasar el caso.

Cada snapshot procesa hasta **80 páginas compartidas de500 filas más una de lookahead**, máximo40000 filas procesadas entre las familias, con cursor por PK. Máximo del ejecutor: **180 SELECT/600HTTP/una sesión/900segundos**. El recorrido de dos snapshots requiere como máximo179SELECT, incluida la cuenta; no hay ampliación automática si no cabe. Los límites son nuevos y explícitos para esta ventana, no un cambio retroactivo de49a. Version1 conserva100 filas/50páginas; version2 conserva consulta focal/23SELECT y rechaza CLOSE.

Version3 exige lote pausado antes del API; sólo permite la consulta y recuperación exactas. Repite las huellas antes/después, exige diario del intento con un único evento nuevo, resultado de cierre y preservación de pausa. Proyecta revisiones y estados posteriores saneados para decidir el siguiente paso. No certifica recuperación física hasta que el servidor la ejecute y confirme. No se imprimen ni guardan filas documentales; un desborde de páginas, respuesta o tiempo detiene.

```powershell
node tools/e2e/scripts/run-doc111-importacion-carpetas.cjs --profile .tmp/doc133-close76-25562022ff8dfccb2028b2d4677416b7/profile.json --scenario EXPEDIENTE --prepared-recovery-window .tmp/doc133-close76-25562022ff8dfccb2028b2d4677416b7/window.json --check
```

**--check PASS / REAL_EXECUTION=false**: no autenticación, SELECT real, lease consumido ni efectos. La concesión de225 era sólo lectura y no autoriza esta operación de cierre. Requiere decisión específica del usuario sobre esta ventana/efecto, conforme a AGENTS.md y D-11/RQ-11.

## Verificación local

**41 pruebas PASS**, suites doc133-e2e-window/focal-inspection/existing-inspection/api y doc131-e2e-reuse. La preparación version3 verifica6001 eventos protegidos además de archivos/hermanos, detecta alteración tardía, conserva límites viejos, bloquea pausa ausente y no repite cierres. Las pruebas son sintéticas; no acreditan cierre real20163. No se recompiló producto para cambios del soporte E2E/documentación.

OpenSpec estricto, Node --check y `git diff --check` PASS. La DLL principal se volvió a leer y conserva el SHA256 certificado; no se reinstaló producto en esta continuación.
