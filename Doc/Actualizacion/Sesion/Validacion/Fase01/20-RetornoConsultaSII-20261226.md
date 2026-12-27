# DOC-137 — Regreso a la consulta de sellos SII

**PASS de E02.** IIS local DOC137SessionLab, Chromium visible y cuenta YADIRA.DUQUE-ABO / WORKFLOW REGISTRO. El usuario indicó continuar con 7.2 y realizó el login manual. No se conserva contraseña ni valores de cookies.

El iframe real Webworkflow recuperó del servidor la tarea **220615** ya seleccionada. No se seleccionó ni asignó otra tarea, ni se inyectaron claves de Session o IDs en los controles. La primera corrida se detuvo al esperar la referencia histórica 220612 y observar 220615: cero llamadas al proveedor, logout confirmado. Su evidencia se conserva separada. Un segundo intento obtuvo HTTP 200 y un sello real, pero no acreditó visualización: el arnés cargó el iframe sin activar su contenedor visible. También se conserva como STOPPED; se corrigió sólo la navegación del arnés, sin cambiar producto.

La corrida final entró por el menú nativo «Flujos y tareas», verificó el contenedor visible y dejó Workflow en segundo plano **65000 ms reales** y volvió al modal productivo mediante ImportarServicioWebUi.open. ResolveCapabilities y QueryItems usaron ASMX y validaciones reales del servidor. El modal terminó en **resultados**, con **1 fila** y sin aviso de sesión caducada. El regreso hasta completar la consulta tardó **831 ms** en esta ejecución; no es un benchmark general. Todas las respuestas SII observadas fueron HTTP 200 sin Error. Logout final confirmado y petición posterior HTTP 401/active:false.

No se invocó PreflightImport, CreateImportIntent, ExecuteImportIntent, asignación de tareas o envío de respuestas. La protección del navegador rechaza esos comandos y el formulario WebFormRespuestaRadicado.aspx. Esta corrida no prueba ausencia global de escrituras internas: las lecturas al proveedor pueden generar su auditoría operativa normal. No hubo SQL manual ni cambios de código/configuración. Las lecturas ajenas de listado/contador de notas quedaron bloqueadas por la lista de operaciones permitidas; no se acredita aquí una regresión del módulo de notas.

E01 ya acredita 35 minutos reales en la [corrida anterior](18-SesionProlongada35m-20261226.md). E02 es una ejecución autenticada **separada**, con otra pestaña simulada y duración registrada; no se presenta como una sesión de horas en el portal SII ni como continuación de la sesión de E01.

Avance: **32/34**. 7.2 completada combinando las evidencias independientes E01/E02; quedan 7.6 y 7.7. Aceptación manual, publicación y cierre de Jira pendientes.

[Resumen estructurado y hashes](21-RetornoConsultaSIIResumen.json). Capturas y originales privados: C:/Users/maum_/source/repos/.tmp/doc137-sii-return-1798325123776/. La captura exitosa, cuando existe, es 02-sii-modal-after-return.png. No se desplegó la aplicación principal ni se cambió almacenamiento.
