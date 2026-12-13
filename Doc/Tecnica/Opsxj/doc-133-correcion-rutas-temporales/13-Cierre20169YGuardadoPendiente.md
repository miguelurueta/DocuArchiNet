# DOC-133: cierre HTTP de 20169 confirmado; guardado pendiente

Ejecución: 2026-12-08 UTC. Avance: **41/47**. La integración MySQL de 7.5 sigue acreditada; 7.7 permanece abierta hasta completar y verificar el almacenamiento elegido.

## Ventana d724 autorizada y consumida

`d724b13b522a43f4cbf4032966644d92` ejecutó exclusivamente el laboratorio LOCAL, cuenta 141/empresa 2/nivel 7, lote 77/archivo 10589. Conservó el staging del sitio `DOC133Lab-e991938a769c4396bc7f4fff430999d2`, expediente 718, raíz 100, relación 1142 y hermano 10590. No repitió productores, recepciones, preparación nativa ni integración.

Antes de ejecutar se verificaron los 1.000 inputs del build y los seis archivos del paquete. Los tres GET públicos respondieron 200 por localhost, IPv4 e IPv6. El control SELECT inicial aceptó sólo los intentos 20168 cerrado y 20169 activo, con las revisiones y la pausa esperadas; el documento físico del hermano pasó su comprobación.

| Paso real | Resultado |
| --- | --- |
| Consulta autenticada y consulta desde UI | 20169 reconocido como PREPARADO candidato, creación confirmada y cierre disponible. |
| Cancelar el cierre desde UI | Sin mutación. |
| Cierre desde UI | `EJECUCION_CERRADA_SIN_INVOCACION`, `cierreSinInvocacion=true`, `documentoConfirmado=false`. |
| SELECT posterior al cierre | Archivo `NO_INICIADO`, pausa conservada y mismo hash de recursos protegidos. |
| Reanudar desde UI | Respuesta válida; sólo se enviaron cierre y reanudación entre las mutaciones habilitadas. |
| Comprobación del listado | Falló antes del guardado porque el actor leyó una propiedad inexistente. |
| Retorno | Seis archivos y doce respaldos compatibles verificados; sin mantenimiento propio. Credenciales liberadas y sitio/pool propio detenido. |

Parada: `UI_RESUME_SELECTED / DOC133_LAB_RESUME_STORED_AUTOMATICALLY`, a las 04:49:44 UTC. Presupuesto: 352 HTTP, 50 SELECT y una sesión; los tres GET públicos son previos al presupuesto del escenario. No se envió `AvanzarLote` desde esta ejecución. El código de fallo no demuestra almacenamiento automático: el guardia comparaba `chosen.estadoEfecto`, mientras `driver.pages()` conserva el DTO público que usa `estado`. La igualdad siempre fallaba por `undefined`. El listado y el SQL emplean contratos distintos; no normalizar retrospectivamente el resultado consumido.

El cierre y la respuesta de reanudación están acreditados. El estado durable posterior a reanudar debe comprobarse de nuevo antes de cualquier guardado. No declarar un documento creado ni inventar sus IDs. No repetir d724, cerrar de nuevo 20169, reanudar otra vez ni preparar otro intento de prueba. 76/10213 siguen fuera del alcance.

## Corrección y regresión sin conexión real

El actor comprueba ahora `estado=NO_INICIADO`, raíz/archivo exactos, `tieneIntentoActivo=false`, sin intento activo ni documento. Una respuesta con `estadoEfecto` sin `estado` se rechaza como contrato inválido. La prueba Chromium que ya separa cierre, reanudación y guardado ejecuta esta misma comprobación con el DTO del listado; también rechaza archivo completado, otro claim, documento y raíz distintos.

La continuación del lote reabierto usa las acciones oficiales: **Ver acciones** del archivo elegido y después **Almacenar archivo**, con fase ALMACENAR e ID exactos. No se introduce una selección oculta en el modelo ni se hace clic forzado. Una nueva prueba Chromium acredita un único `AvanzarLote` del archivo seleccionado, sin repetir cierre o reanudación. Un ensayo previo detectó que era necesario seleccionar primero «Ver acciones»; quedó corregido antes de preparar otra ejecución real.

El modo de guardado permite sólo ese envío y bloquea cierre/reanudación aun si se armasen por error. Antes del efecto exige ambas clausuras durables, ausencia de intentos posteriores, lote sin pausa y archivo recibido/pendiente sin resultado. La consulta autenticada de 20169 debe devolver `RESULTADO / INTENTO_CERRADO`, creación confirmada y cierre no disponible. Después exige un único intento de almacenamiento nuevo confirmado, conservación de los intentos/eventos previos, hermano, metadatos del original y correcciones; verifica el documento e inventario físicos y el lote completo.

**97 regresiones PASS**, incluidas nueve de navegador: `.tmp/doc133-storage-only-regression-final.log`. La primera ejecución de esa regresión detectó la selección de acciones pendiente (96/97); el resultado final pasa 97/97. No sumar cantidades solapadas. No cambió código del producto, escritor, SQL ni paquete compilado.

## Ventana preparada, sin ejecutar

`20db3e5b002db27ed99a25a936978c26`: mismo LOCAL/141/empresa 2/nivel 7 y recursos 77/100/718/1142/10589/10590. `selectedStorageProof` referencia d724; mantiene la procedencia de preparación/reinicio de 948 y de integración de 42. No altera resultados anteriores ni transforma sus STOPPED en PASS.

Alcance máximo nuevo: **un envío de almacenamiento de 10589 y un documento; cero cierres, reanudaciones, preparaciones nativas de prueba, integración, productores, PDF, recepciones y almacenamientos de 10590**. Máximos 600 HTTP/180 SELECT/una sesión/15 minutos. Conservar todos los recursos; primer fallo detiene sin retry. Nueva consola privada, lease, respaldos y autorización propios. No se ha abierto consola ni consumido esa ventana.

El runbook exige nueva autorización después de la parada. No mergear a main, archivar, cerrar Jira ni intervenir 76/10213. El congelamiento de 9.2 conserva su fallo preexistente DOC132; no cambiar baseline para ocultarlo.
