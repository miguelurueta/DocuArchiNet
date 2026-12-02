# DOC-131 — Continuación de Egresos sobre lote65

## Resultado real: PASS de la continuación

Ventana26c0ad11464a3ae710487d84b71b5589 **CONSUMED_PASS**, tras autorización expresa del usuario. Ejecutada sobre6af1fee75b77a3fc3a07ce224be1bfe49833758c; consola2026-12-02T12:02:19.407Z–12:08:13.996Z (Bogotá07:02:19–07:08:13), exit0, secreto liberado y lease consumido. No repetir esta ejecución ni enviar otro ALMACENAR al archivo4131.

| Comprobación real | Resultado |
| --- | --- |
| Referencias existentes |Plan117, lote65, raíz88, archivo4131 |
| Efecto nuevo |Un documento; cero planes/lotes/raíces/recepciones/correcciones nuevos |
| Almacenamiento |Verificado con DOC117 por IDs de documento/inventario/gabinete/incorporación e índices; unicidad y un solo intento/escritor confirmado |
| Original y corrección |Bytes/SHA y corrección versión1 conservados, detención sin cambios |
| Historial |Rechazo CONFLICTO_REVISION/INCIERTO y almacenamiento CONFIRMADO leídos por API, cursor exclusivo verificado, estado de negocio inalterado durante consultas |
| Control final |COMPLETE, fase HISTORY_PROOF; cero deltas de planes/lotes/expedientes y delta documental1 |
| Consumo |246HTTP/76SELECT/1 sesión, sin parada/violación/retry; dentro de600/180/1/15min |
| Reapertura/nueva sesión en esta ventana |No repetidas; sus banderas son false, no se presentan como un resultado nuevo |

Los números finales de documento/inventario se comprobaron dentro de DOC117, pero no se publican en el sobre saneado: no se inventan a partir de otros lotes o secuencias. El resultado acredita almacenamiento físico e incorporación del archivo autorizado; no declara por sí mismo un estado de lote que el sobre no publica.

La revisión posterior validó el resultado con safeResult, el postflight, exit0, la liberación de secretos y el lease consumido. Se recalcularon las huellas de fuente/DLL y del driver y coincidieron con la ejecución: codeSha256 af2a6bd063a5f889b5c1d1f3d8554bb23e40aa7bf9f9e68c910ce357b725cef3; driverSha256 1fd6e4e61883d9dda837eca778cace8c91eaa2af3cd46874a03a322479a69846; DLL e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b. Esa revisión solo leyó artefactos/código locales: cero HTTP/SELECT nuevos, sin despliegue o cambios de producto.

Originales excluidos: execution-summary.json, safe-output.log, console-exit.json y approval.json en `.tmp/doc131-egresos-existing-26c0ad11464a/`; revisión derivada window-state.json y review-pass.cjs. Se conservan separados los originales CONSUMED_STOPPED de9d4c349bd739aac4418b56bd4a2f005b; este PASS no los reetiqueta. La matriz doc131-diagnostic-cases.json identifica las dos ventanas y sus alcances; su contrato actualizado pasó6/6 protocolos locales, sin otra E2E.

D01 queda ejecutado de forma acotada, combinando rechazo/reapertura/nueva sesión de la ventana productora y lectura durable posterior de esta continuación. D02–D05 tienen evidencia parcial: siguen pendientes acceso negativo de otra cuenta al endpoint nuevo, supresión real de entrega de acuse, consultas solapadas y ausencia de diagnóstico antes de la primera observación. No heredar exclusiones DOC130 ni fabricar aceptación de variantes no corridas.5.10/6.3 permanecen abiertas,37/39 tareas. Las secciones siguientes conservan la preparación previa, anterior a la autorización y al PASS.

## Estado y alcance concreto

Ventana nueva **26c0ad11464a3ae710487d84b71b5589**, PREPARED_NOT_AUTHORIZED. Se preparó tras «continua», sin claim consumido, login, HTTP, SELECT, almacenamiento, DDL o despliegue reales. La ventana productora9d4c349bd739aac4418b56bd4a2f005b conserva CONSUMED_STOPPED y sus registros originales; no se reabre ni se repiten sus comandos. [Resultado anterior y límites](doc131-egresos-ambiente-20261201.md#resultado-real-parada-por-presupuesto-http).

Destino: IIS local HTTPS/GESTOR, cuenta141/empresa2, nivel7/gabinete10, Egresos28/publicación45. Recursos exactos existentes: plan117, lote65, raíz88, archivo4131; nombre original1846.pdf, corregido1846-DOC131.pdf, única corrección esperada versión1. No se presuponen revisión, identidad de expediente, intento o documento: se obtienen/contrastan por SELECT y API autorizada antes del único envío permitido.

Máximos:600 HTTP/180 SELECT/una sesión/15min desde terminar la entrada privada; un ALMACENAR y un documento, cero planes/lotes/expedientes/raíces/PDF/recepciones/correcciones nuevos. Sin repetir rechazo, recuperar, detener, limpiar, borrar, cambiar permisos/perfiles o reenviar. Primer fallo inesperado detiene; retry0/workers1/max-failures1. Si ya existe intento de ALMACENAR/INCORPORAR, documento o un estado distinto del previsto, el guion se detiene antes de escribir. El presupuesto HTTP original no se amplía: esta propuesta corresponde a una ventana distinta que todavía necesita autorización expresa.

## Recorrido implementado

1. Validar manifiesto v2 cerrado y el PDF original por bytes/SHA. Referenciar la ventana productora solo como procedencia de la carpeta, nunca como autorización. Consumir la ventana nueva antes de conectar cuando esté autorizada.
2. Reutilizar preflight Egresos: cuenta/empresa/destino/publicación/proveedor/fuente1846 y SQL11. La raíz debe existir una sola vez. NIT/beneficiario se comparan en memoria, sin guardarse o imprimirse.
3. Comprobar vínculo117→65, contexto, una raíz/un archivo, expediente confirmado, valores efectivos, ausencia de intentos activos o almacenamiento previo, ausencia física de documento y original SHA. La única corrección debe pertenecer a65/88/4131 y conservar original, propietario, empresa, nivel y nombre esperado.
4. Comprobar por SELECT la identidad/fecha/nombre/destino del expediente existente. Resolver exactamente una operación diagnóstica de rechazo CONFLICTO_REVISION/INCIERTO del archivo autorizado y leerla por la API habitual.
5. Consultar el nombre para revalidar retención/elegibilidad y revisiones contra el snapshot. Enviar un solo ALMACENAR, con clave nueva, al mismo archivo. No cambiar nombre ni repetir el rechazo.
6. Reutilizar DOC117 para verificar documento/inventario/gabinete/incorporación e índices por IDs, unicidad y un único intento confirmado; comprobar vínculo del intento con la corrección versión1.
7. Consultar rechazo histórico y confirmación de almacenamiento, cursor e invariantes del negocio. Reutilizar runReadWindow con verifyReopen=false: no se hacen recargas adicionales ni se afirma haber repetido reapertura/nueva sesión. Las comprobaciones reales de esas acciones permanecen en la evidencia parcial anterior.
8. En finally, verificar cero deltas de planes/lotes/expedientes, delta documental0..1 ante error o1 ante éxito, original/corrección/detención intactos. Publicar COMPLETE/FAILED con fase cerrada. Los controles finales no tienen cuota extra ni compensan una escritura; si fallan, no hay PASS.

## Reutilización y funciones

Se conserva el CLI/spec DOC111 y su login/CSRF/transporte/puente ODBC/lease. No hay otro ejecutor autenticado ni conexión paralela. `--egresos-profile`v1 conserva su recorrido productor. El v2 exige además DOC111_AUTH_EGRESOS_EXISTING y egresosExistingWindow coincidentes, y limita a uno los contextos del navegador. El productor rechaza v2 para impedir que se use por error para crear recursos.

| Función | Ruta bajo tools/e2e | Parámetros/retorno y responsabilidad |
| --- | --- | --- |
| validateWindow/readMaterial | tests/support/doc131-egresos.cjs | Manifiesto/perfil; v2 cerrado con procedencia e IDs existentes, PDF verificado |
| qualify/createBudget | tests/support/doc131-egresos.cjs | Query y ventana; preflight con raíz existente, máximo una sesión y mismos límites HTTP/SELECT/tiempo |
| runExistingWindow | tests/support/doc131-egresos-continuation.cjs | Sesión/perfil/PDF/manifiesto/autorización/query; un almacenamiento permitido y controles DOC111/114/117/131 |
| runReadWindow | tests/support/doc131-diagnostico.cjs | verifyReopen booleano optativo, true por defecto; false omite solo la reapertura y devuelve reopenUnchanged=false |
| safeResult/safeBudget/safeNameControl | support/doc131-egresos-continuation.cjs; scripts/run-doc111-importacion-carpetas.cjs | Resultado acotado a IDs, cero creaciones/correcciones y una sesión; fase sin cuerpos, filas privadas o credenciales |
| spec vigente | tests/doc111-importacion-carpetas.spec.cjs | Selecciona productor v1 o continuación v2, misma ventana consumible, huellas y DLL antes/después |

## Verificación local y pendientes

145/145 pruebas compartidas DOC118/125/127/130/131 PASS con Nodev24.12.0: siete protocolos nuevos de continuación y uno adicional de preflight existente. Incluyen cero recargas, ausencia de envío ante revisión/huella/corrección/raíz/fecha/plan distintos, intento/documento previo, timeout después de una sola solicitud, fallo físico/diagnóstico/postflight, aislamiento de concesión y una sola sesión. Después se comprobó de nuevo el rechazo explícito de v2 en el productor: siete protocolos de continuación PASS. Todos usan transportes/SELECT controlados, no IIS/MySQL real.

`--check` PASS con el PDF real45405 bytes, SHA3f7f7b1c60b905a11b57935ed57b4b9cd70e8de8e30194a59626f065913004ac, y el manifiesto nuevo. Discovery Playwright:3 casos en el mismo spec, sin ejecución. Sintaxis y whitespace revisados. No hubo cambios VB/UI/DLL y no se repitieron MSBuild o el harness nativo sin motivo. La DLL candidata sigue e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b.

Estado operativo excluido: `.tmp/doc131-egresos-existing-26c0ad11464a/` contiene profile.json/window.json/launch-args.json; localizador `.tmp/doc131-egresos-existing-current.json`. No contiene credenciales. Logs locales `.tmp/doc131-existing-first.log`, doc131-existing-regression.log y doc131-existing-final.log. Los originales de la parada anterior se conservan separados.

La preparación no prueba el estado actual de65/4131 ni confirma un documento. Antes de ejecutar se requiere autorización de esta ventana nueva y entrada de credenciales exclusivamente en la consola privada existente. D03/otras variantes siguen pendientes; esta continuación no convierte la ventana detenida en PASS ni cierra por sí sola D01–D05.5.10/6.3 siguen abiertas,37/39 tareas.
