# DOC-133: resultado visible de revisión y comprobación

Fecha: 2026-12-09, hora de Bogotá. Corrección de interfaz a partir de la grabación local `Grabación 2026-12-09 193943-intento.mp4` aportada por el usuario. No acredita reparación de datos ni aceptación integral.

## Hallazgo comprobado

La grabación muestra lote76, raíz99, archivo9678 INCIERTO, intento19093 y documento11455. Al pulsar **Revisar documento existente**, aparece «Revisión del documento consultada», pero el panel de diferencias queda fuera de la zona visible. Después se usa **Ver acciones → Verificar intento**, que responde «El documento existe, pero no se pudo confirmar el nombre del listado», con referencia `389b1f12584a4e5ae322df5316a83ec0`.

El video no muestra una solicitud de **Comprobar reparación** ni **Restaurar y verificar**. Por tanto, no demuestra un fallo de esa reparación ni permite deducir los valores actuales de las columnas. La verificación anterior mantiene pendiente el intento; no corresponde volver a almacenar este PDF.

La vista insertaba la revisión y la comprobación al final de las listas y recuperaba el desplazamiento/foco del botón de origen. La prueba nueva reproduce el fallo con25 filas,994 resultados y ventana1112×848: antes de corregir fallan visibilidad del título, botón, posición y foco. Los tests anteriores usaban clicks de Playwright que desplazan automáticamente al destino y no detectaban este defecto.

## Corrección y pruebas

La revisión aparece antes de las listas. La comprobación de reparación aparece antes de la revisión. Cada respuesta enfoca su título y desplaza su panel una sola vez, al finalizar la consulta; permite llegar por Tab al botón siguiente. Cerrar la comprobación devuelve el foco a la revisión. Una revisión nueva descarta la comprobación anterior. La página cambia la versión de los dos scripts para solicitar los archivos actualizados.

Las suites DOC133/API/restauración/revisión/continuidad/recuperación/despliegue y regresiones DOC120/fidelidad/salida/DOC131 pasan **76/76**, cero omisiones. Incluyen las dos regresiones de listas largas, comparación exacta/escape de textos, cancelación, doble click y acuse perdido. Tras añadir la comprobación por Tab y versionar los scripts, la repetición focal pasa6/6. Son pruebas sintéticas sin red autenticada, SQL operativo ni writer real.

## Disponibilidad LOCAL y límite del binario

La aplicación LOCAL sirve los archivos de la carpeta principal. Se verificaron dos GET públicos de los JavaScript con versión `doc133-revision-visible-20261209-1`: ambosHTTP200 y SHA256 idéntico al archivo probado. Un tercer GET del acceso público devuelveHTTP200 y formulario de contraseña; no se inició sesión. La página ASPX y los dos scripts corregidos están en la carpeta principal.

**La DLL observada actualmente difiere de la instalación del corte35.** SHA256 actual: `8b1ffad8c29142ebd072b70125fd9fe90e1dc2d00a614253dce4423b9a8c7132`, modificación2026-12-10T00:26:55UTC. Su origen no está atribuido. La comprobación que exigía la DLL360224e8... se detuvo antes de HTTP o escritura de runtime. La verificación posterior se limita expresamente a la interfaz y conserva la DLL/PDB/config observadas, con hashes estables antes/después. No certifica esa compilación ni reutiliza la autorización, lectores o ventana9240.

Evidencia excluida de Git: `.tmp/doc133-ui-visible-41675626a5e05ca4d03b95cfdce05a59/verification.json`, con hashes/alcance y copias verificadas de los tres archivos anteriores, obtenidas por lectura del candidato previamente instalado. No hubo instalación de DLL/PDB, mantenimiento, reinicio de pool, SQL operativo, sesión autenticada, reparación, reconciliación ni almacenamiento por el agente. La ventana9240 permanece consumida.

## Prueba manual

1. Recargar Producción documental con **Ctrl+F5** y consultar lote76.
2. En archivo9678/documento11455, pulsar **Revisar documento existente**. El título, valores actuales/esperados y, cuando la capacidad lo permite, **Comprobar reparación** deben quedar a la vista.
3. Pulsar **Comprobar reparación** para consultar la elegibilidad. Si el servidor la acredita, revisar los textos antes de decidir **Restaurar y verificar**. Esta última es una operación distinta de **Verificar intento**.
4. Si la capacidad se deniega, conservar su mensaje exacto. Si la reparación queda sin acuse, usar **Consultar resultado de restauración**.

Continúan66/71 tareas:8.6,14.3,14.4,15.3 y15.4 pendientes. No se afirma que11455 esté reparado o10213 almacenado. [Instalación previa, histórica](35-LocalDisponibleParaPruebaManual.md).
