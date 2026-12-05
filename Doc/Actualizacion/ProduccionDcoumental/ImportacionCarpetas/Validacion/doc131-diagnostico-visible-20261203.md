# Importación: detalle de diagnóstico visible — 2026-12-03

Revisión de `Grabación 2026-12-03 074422-no-dice-nada-el-error.mp4` (77,67 segundos). Fotogramas y evidencia local excluidos de Git en `.tmp/review-import-error-20261203/`.

## Lo observado

Lote68 PENDIENTE_VERIFICACION; carpeta91, expediente709 y archivo4134 INCIERTO, con referencia de documento5913. Contadores de la grabación:1/1021 PDF recibidos,1/1 expediente y0/1021 guardados confirmados. Una referencia de documento no acredita que todos los pasos de almacenamiento hayan terminado.

El aviso “No se pudo completar la fase” queda sustituido por “Nombre consultado. Corregir no almacena ni reanuda la importación”. Al abrir el diagnóstico histórico de guardado, se alcanzan a ver el título y la fecha; la causa, certeza y código quedan fuera de la vista. La grabación no permite determinar la causa exacta del fallo del servidor ni confirma si corresponde reconciliar o reparar otra condición.

## Defecto y corrección

`consultarDiagnosticos` marca el historial con focus al iniciar la consulta. La vista enfocaba el encabezado y consumía esa marca durante la carga, antes de que llegara el detalle; al completarse la respuesta no lo enfocaba. Ahora conserva la marca mientras carga y, al terminar, enfoca y desplaza el primer diagnóstico o su error de consulta. El foco se identifica visualmente. Se conserva la navegación por teclado y el historial vacío/no disponible.

La advertencia del estado actual PENDIENTE_VERIFICACION/hayIncertidumbre se mantiene aunque la última respuesta sea una consulta informativa del nombre. Incluye las referencias del bloqueo disponibles y conserva el mensaje de la consulta. Los registros históricos INCIERTO explican que una referencia no confirma todos los pasos y remiten a las acciones actuales, sin conceder recuperación ni cambiar el estado a partir de la historia.

No cambian el transporte, la proyección segura de causas/códigos, las reglas de recuperación, la escritura documental o el servidor VB. No se ejecutó ALMACENAR, ReconciliarRecurso, recuperación o SQL sobre68/4134. La revisión de la causa persistida del servidor requiere delimitar la cuenta/empresa de esa ejecución; el estado INCIERTO se conserva.

## Verificación

Reutilización de fixtures y suites existentes, sin login, HTTP real o base de datos. Reproducción en Chromium con1021 archivos simulados, respuesta de historial demorada y consulta informativa del nombre. Fallos anteriores conservados en browser-before-fix.log; la ampliación del fixture ASMX conserva el fallo intermedio por faltar el campo mensaje y su corrección. Captura sintética de visibilidad: causa/certeza por encima del pie del diálogo, sin inferir de ella la causa del lote real.

40/40 PASS en `regression-ui-accepted.log`:

- doc131-diagnostico-browser: detalle visible, foco tras respuesta demorada y aviso tras consultar el nombre; historial vacío/no disponible, teclado, respuesta tardía de otro lote y lote completado anterior.
- doc131-diagnostico-persistente: proyección segura, certeza y consulta sin repetir mutaciones.
- doc120-parada-diagnostico/doc120-diagnostico-bloqueo: parada, diagnóstico y acciones existentes.
- doc130-correccion-nombre: consulta/corrección y resultados pendientes existentes.

Los casos nuevos verifican cero comandos de negocio y que no se muestran marcadores de texto privado del servidor. Sintaxis JS y diff sin errores. Cambio de JS/CSS servido desde la carpeta principal; no requiere otra DLL. Para ver el cambio en una página ya abierta se debe recargar sus recursos y consultar nuevamente el lote existente.
