# DOC-133: E2E integrada acreditada; documento 19277

Fecha: 2026-12-08 UTC. **42/47 tareas verificadas**. Se completa 7.7 mediante la cadena de ejecución autorizada y un control físico final independiente de sólo lectura. Los resultados STOPPED anteriores se conservan íntegros; no se presenta ninguna de esas ventanas como PASS de extremo a extremo por sí sola.

## Resultado durable verificado

| Recurso | Estado e identidad |
| --- | --- |
| Lote 77 / raíz 100 | COMPLETADO / COMPLETADA, sin pausa ni claim de archivo. |
| Expediente y relación | 718 / 1142, mismo destino LOCAL de 141/empresa 2/nivel 7. |
| Archivo elegido 10589 | COMPLETADO; único almacenamiento confirmado 20170; documento **19277**, inventario **33394**. |
| Hermano 10590 | COMPLETADO; almacenamiento previo 20167; documento **19276**, inventario **33393**, conservados. |
| Intentos 20168 y 20169 | RECHAZADO y finalizados, un evento durable `RECUPERAR_PREPARADO_V1 / EJECUCION_CERRADA_SIN_INVOCACION` para cada uno. |

El control físico comprobó relaciones de expediente/nivel, usuario/empresa, clasificación, tipología, nombre técnico, formato e índices por IDs. Los resultados de los intentos confirmados coinciden con los de sus archivos. 10589 tiene exactamente dos intentos previos cerrados y un único almacenamiento confirmado; 10590 conserva un solo almacenamiento. No se crearon planes, lotes, expedientes, PDF ni recepciones nuevos en esta continuación.

## Cadena de aceptación de 7.7

| Ventana | Evidencia y límites |
| --- | --- |
| `42bcd03e3e25768e86383d93741ec42b` | Integración MySQL 7.5 PASS sobre 20168: cinco rollback y un ganador concurrente, cero escritor; no repetida. |
| `948977790370559cf9254cecfa659fd1` | Preparación 20169 sin escritor, pausa, reinicio únicamente del pool propio, segunda autenticación y recursos protegidos conservados. |
| `d724b13b522a43f4cbf4032966644d92` | Consulta UI, cancelación sin efecto, cierre HTTP 20169 sin invocación y pausa/datos protegidos conservados; reanudación UI respondida sin coordinación masiva. |
| `20db3e5b002db27ed99a25a936978c26` | Lectura nueva de ambos cierres y del pendiente; consulta autenticada INTENTO_CERRADO; acciones oficiales «Ver acciones» y ALMACENAR sólo 10589. Guardado CONFIRMADO, intento 20170. Historia, intentos anteriores, hermano y metadatos del original/correcciones conservados; documento e inventario físicos de ambos archivos comprobados. |
| `4eb506286a2bc0d52e51a508e46dbc42` | Control final independiente PASS: **23 SELECT, cero HTTP, sesiones de aplicación o mutaciones**, 18:21:06–18:22:04 UTC. Confirma todos los estados e IDs de la tabla inicial y los dos cierres durables. Secretos liberados. |

20db fue autorizada expresamente para un almacenamiento, cero cierres/reanudaciones/preparaciones nativas/integración nuevos y conservación de todo. Sus tres GET públicos pasaron; paquete y 1.000 inputs compilados coincidieron. Presupuesto del escenario: **346 HTTP/71 SELECT/una sesión**; se detuvo en POSTFLIGHT a las 17:43:16 UTC por `DOC133_LAB_POSTFLIGHT_CHANGED_SIBLING`. El almacenamiento no se reintentó y no se consumió otra ventana de escritura.

El control complementario que intentaba usar el plazo original se abrió a las 18:16:35 UTC, después de su vencimiento a las 17:54:35. El guardia rechazó la primera llamada antes de `queryRows`; el envoltorio la presentó como SELECT_FAILED. Su contador 1 representa la llamada rechazada, **no un SELECT ejecutado**. Credenciales liberadas y cero efectos. No se amplió ese plazo ni se reescribió su resultado. La lectura final 4eb es un control separado, sin E2E ni nueva sesión de la aplicación, con máximo 45 SELECT/diez minutos desde la recepción privada de credenciales.

## Falso rechazo de la comparación y corrección local

`verifySelectedDocument()` calculaba la huella de `{exp, document}` incluyendo `expediente_archivo.*`. El escritor existente incrementa `ORDEN_INDICE` y `ULTIMA_PAGINA_INDICE` al almacenar otro documento: [ClassAlmacenamiento.vb](../../../../workflow/ClassAlmacenamiento.vb), instrucción UPDATE próxima a la línea 3125. Esos dos contadores pertenecen al expediente compartido; su cambio no identifica una modificación del documento hermano.

Se conserva la huella completa anterior y se añade `selectedDocumentFingerprint`, que compara todo el documento físico y los metadatos del expediente salvo **únicamente esos dos contadores**. Los demás campos permanecen cubiertos; no se excluyen fechas, identidades o valores arbitrarios. El actor DOC133 usa esta huella y distingue una divergencia del hermano de un lote incompleto. La prueba de regresión reproduce el rechazo anterior con contadores 1→2 y conserva el rechazo al alterar otro metadato o índice físico.

El nuevo control de sólo lectura exige estados finales completos, ambas clausuras, ausencia de intentos extra, coincidencia entre resultado durable y evidencia del intento y verificación física de ambos documentos. No usa la huella corregida para inferir un PASS retrospectivo del resultado 20db. El host también conserva IDs públicos ya confirmados antes de las comprobaciones posteriores, para evitar perderlos en futuros informes de fallo.

**115 regresiones PASS** en `.tmp/doc133-final-physical-regression.log`: contratos físicos compartidos, control de sólo lectura, nueve casos Chromium, guardas, CSRF, puente nativo, lectores compilados y regresiones DOC131/DOC132. No sumar las 97 anteriores: son conjuntos solapados. No se modificó código del producto, escritor, SQL ni DLL por estas correcciones del arnés.

## Retorno y pendientes

Los seis archivos de 20db y sus doce respaldos compatibles se comprobaron tras el retorno; sin mantenimiento propio. Sitio y pool del laboratorio detenidos, recursos originales y negocio conservados; credenciales de ambas consolas liberadas. Datos, binarios, journals y copias siguen en `.tmp`, fuera de Git. No relanzar 20db ni almacenar/recibir/cerrar/reanudar 77/10589 para repetir la prueba.

Permanecen abiertas **8.3–8.6 y 9.2**: despliegue operativo, relectura de 76/10213 y todas las causas de raíz 99, eventual cierre y continuidad de ese recurso con sus alcances propios, y congelamiento del escritor. El build anterior pasó; el congelamiento conserva la diferencia preexistente DOC132. No alterar su baseline para ocultarla. Este laboratorio no despliega en el sitio principal, no interviene 76/10213 y no autoriza merge, archivo o cierre de Jira.
