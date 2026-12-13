# DOC-133: continuidad visible del archivo seleccionado

Fecha:2026-12-10. Estado: **LOCAL_VISIBLE_CONTINUITY_INSTALLED_VERIFIED**. Instalación finalizada19:57:01UTC, verificación independiente19:57:28UTC.66/71 tareas, cinco pendientes de aceptación real.

## Grabación y diagnóstico

`Grabación 2026-12-10 144336-revisar-continudidad.mp4`,49,73s, muestra lote76/archivo10213 RECIBIDO/NO_INICIADO y el mensaje Hay pendientes candidatos. Al confirmar, el servidor comprobará la exclusión de los intentos inciertos. El resultado no queda visible al pulsar Revisar continuidad; el usuario recorre la lista y encuentra también un editor anterior. No se observa confirmación de levantar pausa o almacenamiento de10213. No se atribuye un rechazo nuevo del servidor ni una falla de datos a este video.

La consulta ya conservaba archivoId10213. El defecto estaba en presentación: continuidad se agregaba después de listas y no tenía foco propio. La regresión con994 archivos y viewport1106×842 falla antes del cambio: título/acción fuera del viewport, sin foco y panel después de listas. Pasa después.

Como antecedente visual separado, la grabación115908 ya mostró9678 COMPLETADO con documento11455. Eso no acredita que10213 esté almacenado ni cierra integración MySQL o aceptación integral.

## Corrección

| Área/función | Cambio | Garantías |
|---|---|---|
| ImportacionCarpetas.js, revisar-continuidad/pagina-continuidad | Marca continuidadSeguraFoco tras respuesta de la consulta existente. | Conserva archivoId, revisión y paginación; ninguna solicitud de almacenamiento automática. |
| ImportacionCarpetas.js, continuar-pendientes-seguros/consultar | Marca foco tras la consulta posterior a levantar pausa; lo limpia al consultar de nuevo. | Sigue requiriendo confirmación explícita y conserva consulta durable ante respuesta perdida. |
| ImportacionCarpetasVista.js, render | Coloca el panel antes de editores/listas, identifica el archivo seleccionado y enfoca su título una sola vez. | Conserva propuestas de editores abiertos; no descarta datos por navegar al resultado. |
| ImportacionCarpetasVista.js, acción del panel | Ofrece Almacenar sólo este archivo cuando coincide lote/revisión, el recurso es elegible y accionesRecurso permite ALMACENAR. | Reutiliza fase/AvanzarLote con el ID seleccionado. Sin permiso o capacidad vigente no ofrece almacenamiento. |
| WebFormProducionDocumental.aspx | Actualiza versiones de Vista/controlador a doc133-continuidad-visible-20261210-1. | Carga conjunta del cliente actualizado. |

No cambia VB, DTO, contratos HTTP, consultas SQL, esquema, lectores ni escritor. El almacenamiento posterior conserva la autorización y revalidaciones nativas. Levantar la pausa conserva las incidencias independientes; la acción de guardar sigue siendo otra decisión del usuario.

## Verificación y paquete

50 pruebas browser/API/flujo/alcance aprobadas, cero fallos/omisiones. Ocho casos de continuidad cubren consulta/cancelación, pausa, almacenamiento explícito, doble clic, respuesta perdida, reapertura, permiso y resultado visible con lista larga. En el recorrido seleccionado se emiten únicamente ContinuarPendientesSeguros y, tras otro clic, AvanzarLote para10213. Se conservan incierto9678 y confirmado10212 del fixture. Son servicios simulados; no E2E autenticada o almacenamiento operativo.

Build completo aislado:0 errores/309 advertencias. Candidato DLL `be906b1e74a79756e8cbef99e11d35ab56c82e11d33aca7374d9fb6d1076a126`; retorno compatible `10c968618ddb34f295da130127e68efa487b7c605f67ecbc00d5d16fbf752a46`. Lectores de cuatro protocolos y60 vectores nativos de dirección aprobados. Fuentes compiladas sin cambios de este corte; no se repitió el harness completo de comportamiento nativo, porque el cambio es de JS/ASPX.

Ventana nueva3a73ed14570bb5b45002bb97d511fa14 y paquete57d576b22877610ccee7a8231574682b autorizados/consumidos: PASS/committed. Se verificaron seis assets instalados,1015 inputs compilados,12 respaldos originales y12 copias compatibles. Baseline observada9e5814a4... preservada; retorno compatible10c96861.... Tres observaciones AppDomain cero bajo mantenimiento propio antes de instalar, mantenimiento retirado y tres GET públicos HTTP200 con controles de acceso. Identidad/ACL de ICWork conservadas. Cero SQL/login/operaciones documentales y sin reiniciar pool. No reutiliza8891 ni otra ventana consumida.

## Prueba manual posterior

Ctrl+F5, consultar76 y Revisar continuidad10213. El panel Continuidad del archivo10213 debe aparecer enfocado sin recorrer las listas. Si el servidor permite levantar la pausa, confirmar esa acción; la consulta posterior debe volver a mostrar el panel. Almacenar sólo este archivo aparece únicamente si la acción está vigente y requiere otro clic. El resultado de10213 debe comprobarse antes de declarar resuelto el caso. Continúan pendientes8.6,14.3,14.4,15.3 y15.4.
