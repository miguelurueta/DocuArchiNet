# DOC-132: lote71 detenido antes de reservar almacenamiento

La ventana autorizada `dcf1f5de1a76b9915122b327b95ff490` terminó CONSUMED_STOPPED sobre `7bea54bdc66c368a793c3d7c0f1cd06957f895a2`. Alcanzó plan126/lote71/raíz94/archivos5157–5158; ALMACENAR respondió503/CAPACIDAD_NO_DISPONIBLE antes de crear un intento de almacenamiento. La inyección deliberada del acuse V2 no llegó a ejecutarse. No repetir esa consola ni crear otro lote para diagnosticar.17.4 y18.20 permanecen abiertas:118/120.

## Recorrido real y restauración

IIS local/cuenta141/empresa2, perfil35/56 existente. La prueba preparó y comprobó el plan126, confirmó el lote71, recibió A5157, creó el expediente y materializó sus valores; conservó B5158 pendiente de recepción. El control de ausencia de documentos previo a ALMACENAR pasó. Se verificó procesamiento independiente antes de solicitar almacenamiento. No se presenta el ID del expediente porque no quedó registrado en las referencias conservadas.

La solicitud ALMACENAR falló con `DOC111_OPERATION_NOT_CONFIRMED`, HTTP503 y código público CAPACIDAD_NO_DISPONIBLE. Presupuesto261HTTP/20SELECT/una sesión, detenido al primer fallo inesperado, sin retry. Resultado final2026-12-04T15:39:00.213Z; secretos liberados. La DLL definitiva `1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969` fue restaurada y verificada; dos respaldos/ACL y guardián permanecen en la evidencia excluida. El escritor protegido conserva SHA256 `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb`.

Los registros IIS, leídos sin cookies, querystrings ni nuevas solicitudes, acreditan PrepararPlan200/1361ms, ConfirmarPlan200/398ms, recepción A200/1054ms, CREAR_EXPEDIENTE200/863ms, MATERIALIZAR_VALORES200/356ms y el último AvanzarLote503/632ms. El orden del guion fija esa última solicitud como ALMACENAR. No es una medición de almacenamiento completado.

## Control técnico independiente exclusivamente SELECT

Ventana nueva `6351d4785a91af7f2c0b50b409122709`, autorizada mediante herramienta y cuenta MySQL dedicada de lectura: PASS,8 SELECT, cero HTTP/sesiones de aplicación/efectos, secretos liberados, final2026-12-04T15:48:39.943Z. No reutilizó los secretos ni la concesión E2E consumida. Se comprobó pertenencia exacta a71/126/56/141/2/7/94 y ambos archivos.

| Dato | Resultado |
| --- | --- |
| Lote71 |EN_CURSO, sin detención |
| A5157 |RECIBIDO/NO_INICIADO, revisión4, sin intento activo |
| B5158 |PENDIENTE/NO_INICIADO, revisión1, sin intento activo |
| Intentos ALMACENAR de A/B |cero |
| Intento de recepción A |8018, CONFIRMADO, terminado |
| Diagnóstico de almacenamiento |`f1f4f8e42e21451684f8f865399e991a` |
| Código/clasificación/certeza |CAPACIDAD_NO_DISPONIBLE / RECHAZO_CONOCIDO / NO_INICIADO |
| Detalle persistido disponible |OPERACION_CONTROL_FALLIDA |
| Columna del listado |registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO: varchar255/latin1, tabla base InnoDB |
| Orígenes del control ODBC |coincidencia comprobada en memoria; no publica servidor/base ni acredita por sí sola las conexiones de la sesión de aplicación |
| Antes/después |archivos e intentos idénticos; DLL definitiva intacta |

El protocolo requiere una reserva durable antes de entrar al escritor. La ausencia de intentos ALMACENAR, la certeza NO_INICIADO y la ausencia del claim/resultado del decorador sitúan el fallo antes del punto de inyección. No hay un intento incierto de almacenamiento que recuperar. No se consulta ni modifica negocio de68/70.

El diagnóstico disponible no conserva una excepción interna o punto suficiente para identificar la condición exacta que falló dentro del control. La compatibilidad de la columna del listado quedó probada, sin que eso descarte todas las demás guardas. No se adjudica el fallo a una tabla, SQL, carácter o callback particular por inferencia, ni se modifica una guarda para obtener PASS. La revisión debe aislar ese control antes de autorizar otro almacenamiento.

## Mejora local de trazabilidad E2E

El driver ya adjuntaba la operación al error, pero el host sólo conservaba HTTP/código público. Ahora el host registra operación/fase y el driver conserva operacionId/estado de persistencia cuando cumplen el contrato público. No conserva el cuerpo, mensajes, cookies ni credenciales. Un caso nuevo con un valor privado sintético comprueba que esos datos no viajan con el error.180/180 pruebas locales PASS en13 suites; sin nueva ejecución autenticada ni cambio VB/SQL/DLL después del STOPPED. Esta mejora no reescribe los resultados históricos ni completa17.4.

Evidencia excluida: `.tmp/doc132-reception-dcf1f5de1a76/console-result.json`, `e2e-result.json`, `references.ndjson`, `runtime-lease.json`, `iis-operations.json`, `protocol-diagnostic.tap` y `.tmp/doc132-storage-read-6351d4785a91/console-result.json`. Los resultados de preparación/ensayo locales y el PASS SELECT no equivalen a un PASS del escenario de recepción B con A incierto.
