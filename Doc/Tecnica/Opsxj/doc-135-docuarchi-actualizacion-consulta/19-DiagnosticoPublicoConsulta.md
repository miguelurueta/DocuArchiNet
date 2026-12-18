# DOC-135: diagnostico publico de consulta

Fecha: 2026-12-18. Tarea 16.11 / UI-QUERY-ERRORS-01. Solo instalacion local.

El listado conservaba mensaje/referencia pero omitia Codigo; el autocomplete sustituia los errores por un aviso generico y la presentacion nativa no tenia estado visible. Ahora ambos proyectan Codigo, MensajeVisible completo y Correlacion publica segura cuando estan disponibles. El error de sugerencias termina con Puedes escribir el valor. No agrega Significado ni cambia DTO, endpoints, consultas SQL o importacion SII.

QueryState conserva referencias de respuestas funcionales invalidas y las identifica como GAB_QUERY_INVALID_RESPONSE. QueryTable usa formatQueryError y textContent, limpia filas/seleccion y libera controles. Autocomplete distingue error de Empty, no publica mensajes arbitrarios de excepciones de transporte, cancela sin mostrar fallo y descarta callbacks antiguos. Mantiene minimos/debounce/limites previos, escritura, teclado y una sola suscripcion. El estado usa role=status y aria-live=polite; conserva/restaura aria-describedby original. Un blur custom conserva la geometria y el texto terminado para no desplazar Buscar/Cerrar; si estaba esperando, limpia el anuncio de carga.

Assets state/client/table versionados como 20261218-doc135-errors1 en ASPX y empaquetador. CSS limitado al formulario. Tabla compartida, almacenamiento, backend, configuracion y DLL activos intactos.

## Evidencia

- Tres regresiones nuevas fallan antes: codigo omitido en listado y diagnostico no representado en sugerencias nativas/listbox. Despues pasan.
- Regresion ampliada final: 88 pruebas Node/Chromium PASS, cero fallos/skips, incluyendo cuatro contratos globales, responsive/iframe/tactil, detalle, colapso, teclado, errores de transporte, cancelacion y generacion. Una corrida anterior detecto tres fallos de puntero al retirar el espacio del aviso durante blur; se conserva ese resultado y se corrige la causa sin relajar aserciones.
- Dos casos adicionales PASS: respuestas funcionales malformadas conservan referencia y recuperan consulta; un mensaje largo en avanzada permite Buscar/Cerrar al primer clic en 1280x900 y 390x844. La primera fixture de este ultimo usaba texto en una matricula INT y rechazo la consulta; se corrigio su dato a un entero sin cambiar la validacion.
- IIS real: 18 comprobaciones PASS en LOCAL/yadira.duque-abo/MERCANTIL, navegacion por menu y backend sin sustituir. Para forzar el negativo se envia deliberadamente un campo inexistente en una lectura, tanto query como suggestions. HTTP200/GAB_QUERY_INVALID, mensaje y referencia coinciden exactamente con el estado visible. Se vuelve a consultar/sugerir correctamente sin recarga. Hay cuatro lecturas de consulta y tres de sugerencias, cero postbacks, solicitudes bloqueadas o errores JavaScript. El caso invalido se invoca desde el conductor: no se presenta como una opcion alcanzable por el selector normal.

La matriz de siete codigos, texto literal, transporte desconocido, cancelacion y error antiguo se ejercita en Chromium con frontera controlada; IIS acredita INVALID y recuperacion, sin afirmar los demas negativos reales. El aviso cabe en movil. No se ejecuta carga, edicion, borrado, DDL ni importacion SII.

Evidencia privada bajo C:/Users/maum_/source/repos/_build/doc135-query-errors: red.log, green.log, regression.log, regression-fixed.log, additional.log, additional-fixed.log y iis-1797627733430/result.json. Este ultimo incluye huellas de los tres scripts, ASPX y DLL activa. SHA256 DLL = e8c8b0ef860074fc0cf58cc55f28a50028d15503a8ce7035aef1bc2826b871cc. No contiene credenciales/cookies/cadenas de conexion ni cuerpos con filas documentales.

Se cierra 16.11; 16.17 avanza con cinco pruebas nuevas. Fechas, Versiones, diagnostico privado GAB (16.12..16.14), escala, homologacion productiva y aceptacion integral conservan sus pendientes. Flujo actualizado en informe 14.
