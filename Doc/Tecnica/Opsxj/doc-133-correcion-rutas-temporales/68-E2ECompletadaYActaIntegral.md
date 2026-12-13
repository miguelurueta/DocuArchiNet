# DOC-133: E2E completada y acta integral

Fecha: 2026-12-12, America/Bogota. El usuario pide continuar y terminar tras recomendar conservar la regla vigente. Se completa el recorrido real sobre la misma fixture84, sin otra provisión. **80/80 tareas**: 14.4 y 15.3 completadas. No se amplía D-14 ni se modifica código productivo para hacer pasar el ensayo.

## Resultado y secuencia observada

| Paso sobre lote84 | Resultado acreditado |
|---|---|
| Provisión y reinicio inicial, ventana0da7 | Tres archivos:14969 incierto,14970 confirmado,14971 pendiente; expediente724. El resultado histórico permanece STOPPED por reapertura. |
| Recuperación, ventana0cf4 | Reinicio del pool propio8138; consulta desde interfaz moderna y snapshot sin cambios. |
| Continuidad antes de reparar | Rechazo seguro RETORNO_NO_ACREDITADO, sin mutación. |
| Reparación desde interfaz |14969 queda COMPLETADO, mismo documento19283/inventario36992, sin volver al escritor;14970 y14971 intactos y pausa conservada. |
| Primer acuse perdido | Tras éxito confirmado del servidor se suprime sólo la respuesta de reparación; recarga y consulta durable recuperan identidad/resultado sin otro efecto. |
| Continuidad después de reparar | Se levanta sólo la pausa; archivos, intentos e identidades intactos. |
| Segundo acuse perdido | Recarga y consulta durable recuperan la continuidad sin repetirla. |
| Último guardado, ventana493c | Se revalidan ambos archivos completos y14971 recibido/NO_INICIADO/sin intento o resultado; se almacena14971 una vez. |
| Estado final | Tres archivos COMPLETADOS, tres documentos distintos y exactamente un intento ALMACENAR por archivo; los dos documentos previos y su historia se conservan. La recarga final no cambia el snapshot. |

La recuperación0cf4 llegó al marcador UI_STORE_PENDING_ONCE después de todas las aserciones de reparación, continuidad, acuses y consultas durables. Terminó **STOPPED/DOC133_THREE_UI_RESPONSE_MISSING**, budget.firstCode=BROWSER_SCOPE: el gate de prueba exigía32hex para todas las claves, mientras la acción productiva de guardado genera web_ más32hex. No se convierte esa ejecución detenida en PASS ni se altera su evidencia. Se corrige exclusivamente el gate de AvanzarLote y una prueba Chromium ejecuta el generador real de la interfaz y valida la admisión de esa solicitud exacta.

La ventana final sólo permite AvanzarLote/ALMACENAR para14971 con revisión vigente y clave web_ canónica, una sola vez. Su preflight confirma que el último guardado no ocurrió; no repite reparación, continuidad, reinicio, recepción o provisión. **PASS_THREE_FILE_RECOVERY_E2E** informa la evidencia combinada ligada de ambos segmentos y distingue sus contadores. El estado final de los tres archivos queda comprobado en la misma sesión IIS autenticada.

Intentos finales conservados: e6df quedó sin ejecución al cerrarse la consola privada; fe97 terminó STOPPED/DOC111_LOGIN_INPUT_REQUIRED,100HTTP/6SELECT/una sesión, antes del guardado, con retorno y credenciales verificados; su causa concreta no quedó capturada. ffc2 accedió, revalidó los dos confirmados y el pendiente y terminó STOPPED al esperar la acción,340HTTP/11SELECT/una sesión, sin resultado confirmado de almacenamiento. Se preservan las tres evidencias y concesiones. La continuación final vuelve a acreditar que14971 sigue NO_INICIADO/sin intento/resultado antes de permitir el único envío.

El acceso DOC133 espera ahora load del formulario y comprueba los campos sólo en memoria antes del único postback; los demás consumidores conservan commit por defecto. El host sólo proyecta loginObservation de enums cerrados ante otro rechazo. Tras cada recarga se consulta la capacidad vigente del archivo mediante ConsultarContinuidadSegura antes de habilitar ALMACENAR; esa consulta no levanta la pausa ni almacena. Se restituye el paso existente del conductor completo, sin ampliar D-14 o cambiar el producto.

## Ventanas, presupuestos y custodia

| Ventana | Resultado / uso observado |
|---|---|
|0cf419100a891af772bd90430bf91cc3 | STOPPED al último envío;551HTTP/46SELECT/1sesión. Reparación y continuidad/acuses completos antes del marcador final. |
|493c4b00b65164c6b9070b09ecfbf0d2 | PASS final;442HTTP/21SELECT/1sesión;1almacenamiento/1documento,0planes/lotes/expedientes/recepciones/restauraciones/continuidades/reinicios nuevos. |

Ámbito: LOCAL141/2/7, perfil24/versión38; plan144/lote84/raíz107, archivos14969–14971, expediente724/relación1148. IIS8138 y staging pertenecen al dueño0da7050729fed5a29f84637116f43f09. Ambas continuaciones tienen manifiesto/concesión/claim/presupuesto propios y autorización ligada a la petición de terminar el mismo ensayo.

Ambas consolas liberaron las credenciales. Se restauraron y verificaron seis assets y doce respaldos por ventana; candidato5050a8cb y retorno5fcea07e, ambos con los cinco lectores acreditados. La compilación productiva es la cualificada en66: se verificaron otra vez sus entradas VB/C# inmutables; sólo cambian arnés y documentación. No hubo instalación nueva en la aplicación principal. DLL principal c4e8d4ba y edición preexistente del vbproj conservadas.

Verificación independiente final sin nuevas conexiones: **PASS_EXISTING_THREE_FILE_E2E_EVIDENCE_VERIFIED**, 2026-12-12T23:27:24.565Z. Los resultados, concesiones, claims, fuentes, configuración y artefactos padre están ligados por SHA256; el retorno y los dos respaldos de cada asset concuerdan. Las ventanas0da7/db77/0cf4/493c quedan consumidas: conservar datos/evidencias, no repetir mutaciones o usar presupuesto remanente. Lote83 reparado/pausado y los casos aceptados se conservan.

## Acta integral de15.3

| Criterio de entrega | Evidencia que lo cierra |
|---|---|
| Instalación autorizada y runtime actual | [52-ValidacionInicialInstaladaEnLocal.md](52-ValidacionInicialInstaladaEnLocal.md):536c3395, PASS/COMMITTED y verificación posterior; DLLc4e8d4ba conservada ahora. La falta anterior de E2E se completa con esta acta, sin otra instalación. |
| Casos existentes aceptados | [55-VerificacionFinalPorIdentidades.md](55-VerificacionFinalPorIdentidades.md): IDs e historia aceptados bajo su alcance propio, sin nuevas mutaciones por esta acta. |
| Charset y CAS reales | [59-MatrizTextualMySqlVerificada.md](59-MatrizTextualMySqlVerificada.md): tablas temporales ASCII/latin1/UTF-8,27roundtrips/36CAS/9rollback/12rechazos. |
| Reparación transaccional completa | [65-ReparacionRealYRollbackVerificados.md](65-ReparacionRealYRollbackVerificados.md): MySQL/NTFS reales,9puntos de rollback, un ganador concurrente, dos consultas durables; mismos IDs y cero writer/documentos nuevos. |
| E2E IIS de tres archivos | Esta acta: bloqueo → reparación → continuidad → guardado único; reinicio/recargas/dos acuses perdidos, confirmado conservado. |
| Retorno y compatibilidad | Cinco lectores de candidato/retorno y seis assets/doble respaldo comprobados; restaurar binarios no deshace los datos confirmados. Mantener retorno certificado5fcea07e y custodia original, nunca downgrade no acreditado. |

Regresión local final: **119pruebas PASS** en quince archivos DOC119/consulta/gates/fixture/lector/CSRF/continuación/preparación y sesiones autenticadas, sin omisiones. Incluye espera opcional del formulario completo, rechazo antes de enviar si un campo cambió y capacidad nueva tras recarga antes del guardado único. Las corridas focales y anteriores se solapan y no se suman. Los20casos nativos de67 permanecen evidencia con dobles, separados de las operaciones MySQL/NTFS reales de59/65. Congelamiento: se conserva el FAIL original y la excepción histórica exacta DOC132 de D-12; este trabajo no modifica escritor o baseline. OpenSpec estricto y diff --check se verifican antes de Git.

## Hashes de evidencia local excluida

| Artefacto | SHA256 |
|---|---|
| Manifiesto final | 128cd4737f56b1c55e067e9b361cbf16c32d2858d978a70a1f96694c04ad65d7 |
| Concesión final | 33318d61c9fe1170877bfdbef3031fa3bacac0d0e80463815f678b62591ea69b |
| Resultado final | 2345b336983f0d7781715b82b25f6bbe5bc7e10fbd10c796b7c691a309a2056b |
| Verificación final | 954a804c9248c853e2df55108a90e895ae3eeffb04b51054fd9c84ce89bf3ca2 |
| Manifiesto recuperación0cf4 |007206f987f1631c9495ff3634b3e130e29e846730abf8d2009ad2b152966411 |
| Resultado recuperación0cf4 |710283fd82b7d9cc8c37eeda0c17cfb979991d69eb19f8aad86255055d464590 |

Custodia en .tmp/doc133-lab-0cf419100a891af772bd90430bf91cc3/ y .tmp/doc133-lab-493c4b00b65164c6b9070b09ecfbf0d2/. Datos privados de snapshots sólo en memoria; la ejecución no registra credenciales, cookies o cadenas de conexión en sus resultados. Binarios, staging, configuración y ejecución permanecen excluidos de Git. Se completan las tareas del cambio; no se archiva OpenSpec ni se modifica Jira mediante esta acta.
