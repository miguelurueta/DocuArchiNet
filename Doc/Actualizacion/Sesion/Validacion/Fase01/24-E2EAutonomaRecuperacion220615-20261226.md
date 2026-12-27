# DOC-137 — E2E autónoma de recuperación sobre 220615

**Ejecutada y detenida por verificación fallida; no PASS.** Se empleó Chromium visible en el IIS local DOC137SessionLab. La credencial se suministró una vez en una entrada segura, sólo en memoria. El arnés hizo automáticamente el login, abrió el menú real Workflow y preparó el contexto; no requirió clics del usuario en el navegador ni cambió autenticación o permisos del producto.

## Recorrido observado

1. Login de YADIRA.DUQUE-ABO / WORKFLOW REGISTRO y heartbeat autenticado.
2. Tres SELECT de control localizaron la intención 0ccd1de9de964ad3a0d1f06fd86f8db8 y el documento 5250. La tarea tenía una fila abierta asignada al actor 219; el iframe aún mostraba selección 0.
3. Una selección normal mediante el comando existente preparó la tarea 220615 automáticamente. No se reasignó una tarea de otro usuario ni se forzaron claves de Session o estados por SQL.
4. Se colocó una referencia mínima controlada en sessionStorage apuntando a la intención real ya existente. No procede de una nueva ejecución interrumpida.
5. Al abrir el modal se ofreció consultar el estado, sin Execute automático. Se perdió deliberadamente la primera respuesta real de GetImportIntent después del HTTP 200. La referencia permaneció y reabrir el modal no reejecutó la importación.
6. La segunda consulta real devolvió HTTP 200, estado **Recuperable** y **DOCUMENT_PHYSICAL_RESOURCE_MISSING**. El DTO ocultó DocumentId conforme a la regla del mapper. Por ello falló la expectativa de recuperar el documento disponible 5250 y se detuvo el escenario.

Hubo **18 comprobaciones aprobadas y 1 fallida**. Se enviaron dos GetImportIntent, cero CreateImportIntent y cero ExecuteImportIntent. La selección normal de la tarea durante la preparación puede actualizar su selección y la auditoría del flujo; no se afirma ausencia global de escrituras. Los tres SELECT contabilizados son controles del lector temporal, no el total de lecturas internas del producto.

## Hallazgos

- **Evidencia del gabinete no confirmada.** La tabla de intención/ítem decía Completada y cuatro efectos Confirmado, pero la proyección autoritativa devolvió Recuperable. MySqlImportReconciliationRepository.DocumentoFisicoExiste verifica por SELECT que exista exactamente un ID en el gabinete; no comprueba bytes de disco. El error por sí solo no prueba pérdida de un PDF ni identifica todavía si el registro falta, está duplicado o tiene otro problema de evidencia.
- **Presentación de recuperación defectuosa.** La captura muestra literalmente undefined. ImportarServicioWebUi.open entrega reconciliation.adapt(response) a progressView.renderResult, que espera visibleState, summary e isTotalSuccess. No se corrigió producto dentro de este lanzamiento; debe resolverse el contrato de presentación y comprobarse sin regresión.

La prueba terminó antes de la comparación SQL final, de comprobar la referencia tras la segunda lectura y del heartbeat posterior al logout. No se acreditan esas aserciones. El lector temporal se retiró y el logout devolvió YES. El sitio/pool del laboratorio se detuvo; el sitio principal siguió activo. Las cinco superficies protegidas conservaron la huella de inicio de esta revisión, incluida la DLL principal a11c01aa. Se mantuvo la candidata cda0e72f en el laboratorio, sin despliegue a la aplicación principal.

## Pendiente para 7.6

Verificar la evidencia del gabinete para 5250 por lectura, resolver el contrato de presentación y repetir el recorrido con una intención local cuyo documento esté disponible. No se deben modificar flags, inventar un archivo ni repetir una importación para convertir esta ejecución en PASS. Si hace falta una nueva importación de prueba, debe concretarse y autorizarse por separado.

Avance **32/34**, con 7.6, 7.7 y aceptación manual pendientes. [Resumen, aserciones y hashes](25-E2EAutonomaRecuperacionResumen.json). Captura real privada: C:/Users/maum_/source/repos/.tmp/doc137-autonomous-recovery-1798329110772/stopped-native-ui.png. Resultado STOPPED original conservado. No se modificó ClassAlmacenamiento.vb, configuración ni código productivo.

## Aclaración posterior del usuario

El usuario confirmó que había eliminado el sello de esta prueba. Por tanto, DOCUMENT_PHYSICAL_RESOURCE_MISSING es coherente con la eliminación y no se clasifica como una regresión de almacenamiento. El arnés esperaba un documento disponible y utilizó una referencia cuyo sello ya se había eliminado: ese criterio no podía pasar con estos datos. Se conservan sin alterar el STOPPED y las aserciones originales; esta aclaración no acredita las comprobaciones posteriores que no llegaron a ejecutarse.

Sigue siendo un defecto real la presentación undefined del resultado de recuperación. Corresponde corregir ese contrato visual y distinguir la prueba del recurso eliminado de una prueba positiva con un documento vigente. No se restauró el sello, no se cambiaron flags ni se repitió la importación. 7.6 continúa pendiente; 32/34.
