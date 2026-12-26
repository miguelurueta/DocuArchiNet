# DOC-137 — PDF y pérdida de transporte: confirmación del 2026-12-26

## Resultado actual

**12/12 criterios de consulta/visores aprobados y 4/4 comprobaciones adicionales de sesión/transporte aprobadas.** La aplicación no cambió respecto de b3d69bd9. Se reutilizó el mismo candidato VB y JS, en el IIS local autorizado, YADIRA.DUQUE-ABO / WORKFLOW REGISTRO, gabinete MERCANTIL. El ensayo no importa sellos, cambia tareas ni escribe SQL manual.

| Prueba | Resultado real | Alcance |
|---|---|---|
| 403 | PASS: unavailable, cinco filas conservadas, sin aviso de caducidad; vuelve a active con HTTP 200 | Respuesta 403 inyectada sólo en la ruta heartbeat del navegador autorizado |
| 503 | PASS: no cierra sesión; recuperación real HTTP 200/active:true | Respuesta 503 inyectada sólo en ese navegador, no una caída real de IIS |
| Sin red | PASS: no expira; conserva cinco filas; vuelve a active al restaurar conexión | Chromium setOffline(true/false), sin apagar red del equipo ni servidor |
| Sesión terminada | PASS: ResolveCapabilities real responde 401; el cliente de producto muestra aviso, código, significado y referencia | 22 ms de solicitud; 8 heartbeats antes y 8 después: no esperó el siguiente minuto. No se llamó Execute ni al proveedor SII |
| PDF 9772 | PASS: descarga real 50781 bytes, cabecera PDF y hash idéntico al archivo almacenado; visor nativo muestra 1 página / success | Chromium visible dentro de Docuarchi; captura 16-native-open.png |

## Corrección del diagnóstico anterior

Los 536 bytes capturados inicialmente por el observador de Chromium no acreditaban que el archivo ni la respuesta HTTP original fueran PDF inválidos. La inspección de sólo lectura del documento existente confirmó 50781 bytes, %PDF- en offset 0 y SHA256 10e27d874f284c2089215903dbffb6921f2e5c128daf1a17f10a6ff6301a3df4. Una petición HTTP directa con la sesión del ensayo devolvió exactamente esos bytes y ese hash.

El arnés bloqueaba recursos locales del visor nativo: primero chrome-extension y luego chrome://resources. Al permitir únicamente GET a los recursos del visor PDF conocido de Chromium y chrome://resources/theme, el componente pdf-viewer cargó con pageCount=1 y loadState=success. No se abrió la política de orígenes HTTP externos ni se cambió el producto para aprobar el caso.

Se hizo primero una comprobación aislada del visor nativo con una copia privada de lectura. Se identifica como diagnóstico sin autenticación, no como prueba de la interfaz Docuarchi. Después se repitió en la aplicación IIS real y ésa es la evidencia de aceptación del PDF. Permanecen los intentos previos FAIL/BLOCKED; no se reescriben como PASS.

## Sesión y límites

La corrida de transporte duró 36704 ms autenticados, 297 solicitudes interceptadas y tres verificaciones adicionales por APIRequestContext. La confirmación PDF duró 6223 ms, 289 interceptadas y tres adicionales. Las dos terminaron con logout YES y heartbeat HTTP 401/active:false. No se guardó contraseña ni cookies. Las cinco superficies protegidas conservaron sus hashes y se detuvo sólo el sitio/pool propio.

Se completa 7.3 con su alcance explícito de transporte controlado en navegador conectado a IIS y rechazo 401 real. No acredita una caída de infraestructura o error 403 originado realmente por ACL del servidor. La parte autenticada de 7.7 está completa; falta confirmar el enlace público aplicable antes de cerrar esa casilla. No se declara aceptación manual del usuario.

Siguen pendientes 5.1 (fallo de auditoría), 7.2 (lectura prolongada/SII durante horas), 7.4 (respuesta dependiente), 7.6 (recuperación incierta con fixture mutable y autorización) y 7.7 (sólo acceso público aplicable). 29/34 tareas verificadas. DOC-137 no se cierra; DOC-138 no se inicia.

## Evidencia

[Resumen estructurado](12-PDFYTransporteResumen.json). Originales privados: C:/Users/maum_/source/repos/.tmp/doc137-hosted-faults-20261226 y doc137-native-iis-20261226. El JSON conserva hashes de resultados y runners. Informe visual actualizado: C:/Users/maum_/source/repos/.tmp/doc137-visible-results-20261226.html. Las capturas y el contenido del PDF permanecen fuera de Git.
