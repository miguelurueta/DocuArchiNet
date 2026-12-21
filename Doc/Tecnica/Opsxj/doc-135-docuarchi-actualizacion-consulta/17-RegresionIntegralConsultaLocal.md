# Regresion ampliada de consulta en IIS local

La sesion LOCAL/Yadira/MERCANTIL reutiliza los seis recorridos implementados en doc135-cabinet-readonly.cjs y la navegacion normal de run-doc135-consulta-gabinete.cjs. Las ultimas ejecuciones aceptadas suman **954 comprobaciones**; el complemento verifica ambas exportaciones. Hubo login manual, diagnostico y repeticiones dirigidas; no se presenta como una corrida integral desatendida ni se borran intentos fallidos.

| Recorrido | Resultado | Comprobaciones |
|---|---|---:|
| Consulta/ciclo de vida y dependencia ausente | PASS | 83 |
| Avanzada: sugerencias, Contiene y Rango | PASS | 22 |
| Responsive, seleccion y diez cierres de detalle | PASS | 66 |
| Paginacion 50/100, visor/versiones e indice Cancelar | PASS | 104 |
| Campos configurados y diez reaperturas | PASS | 225 |
| Doce medidas/orientaciones y zoom nativo 200 % | PASS | 454 |

El recorrido de campos inventaria 26, comprueba 26 y consulta 26; 0 selectores y 0 controles deshabilitados conservan su frontera declarada. Se verifican 10 reaperturas de avanzada y 10 peticiones observadas de sugerencias de Matricula. No equivale a ejercitar el autocomplete real de todos los tipos/selectores ni permisos de otra identidad.

Se conserva la seleccion al redimensionar y se limpia al cambiar pagina/orden. Se comprueban tres ciclos de visor/Versiones y cancelacion del indice en escritorio/movil, retorno de foco/bloqueo de scroll y ausencia de listeners antiguos. El visor acredita apertura/URL del documento vigente; no decodificacion binaria de cada PDF. Hay doce tamanos/orientaciones y zoom Chrome medido por CDP=2, sin emularlo con CSS/DPR. Los seis recorridos aceptados terminan sin excepciones JS/dialogos ni POST no permitidos; los casos negativos previstos conservan sus errores y recuperacion.

## Defectos descubiertos y cambios finales

1. El change del datalist nativo podia llegar al perder foco despues de Enter: disparaba otra consulta, invalidaba la fila y quitaba Detalle. La traza conserva query con fromSuggestion=true tras input-change. La nueva regresion falla antes con 3 solicitudes en lugar de 2; despues pasa y exige tambien una seleccion diferente y una busqueda explicita nuevas. bindAutocomplete suprime solo la seleccion nativa del mismo termino/campo ya aplicado en loading/ready/empty; cambio de borrador, error, otro valor y Enter/Buscar conservan su recorrido.
2. En IIS, el detalle conservaba la transformacion de fade translate(0,-25%): dialog.top=-176.5, transform=matrix(1,0,0,1,0,-200.5), cierre.y=-171.7, scroll cero y transicion inactiva. Persistia tras 350 ms. Un intento de reset de scroll no resolvio el problema y se retiro; consulta-gabinete-detail.js queda sin cambios respecto a HEAD anterior. La solucion final es exclusivamente transform:none; transition:none en #doc135_detail .modal-dialog. La regresion de detalle largo reproduce la regla heredada y falla antes; despues exige cabecera visible/puntero y cuatro reaperturas dentro de iframe. La prueba espera la apertura completa de Bootstrap antes de cerrar, conservando las aserciones. No cambian Bootstrap global, tabla compartida, framework o controles.
3. Los observadores/fixtures de algunas pruebas seguian contando/atendiendo solo ASMX. Ahora el observador reconoce la ruta ASHX de sugerencias del mismo sitio, sin contar query, GET, otros destinos ni parametros adicionales. La fixture HTTP usa el ASHX real del QueryClient; las respuestas siguen sinteticas en loopback. No se retiran aserciones para producir PASS.

## Exportacion y regresiones de codigo

En un contexto separado con sesion autenticada copiada solo en memoria, la capacidad adicional permite exclusivamente preparar/consultar la exportacion del gabinete vigente; no guardado ni borrado de documentos. Una preparacion y una consulta de estado producen dos XLSX: pagina y filtrado, cada uno con seis filas/31 columnas. Se leen los bytes descargados con SheetJS y se contrastan encabezados y celdas con la pagina, normalizando fechas: cero diferencias y cero formulas. 10 comprobaciones del complemento pasan. No se utiliza Microsoft Excel ni se acredita volumen grande/concurrencia de exportacion.

La version definitiva pasa **106 pruebas Node/Chromium**, cero fallos/skips, incluyendo 852 comprobaciones compiladas de consultas y 175 de SII; estas ultimas no son una importacion SII real. Paquete verificado por el arnes existente. Los negativos HTTP de red/401/403/503/JSON/timeout/cancelacion/vacio son fixtures de Chromium, con reloj virtual para el limite cliente de 15 s; no se presentan como negativos reales de permisos en IIS ni carga SQL. No se repiten ediciones/eliminaciones efectivas sobre documentos en esta sesion; indice se cancela y exportar genera sus archivos habituales.

## Trazabilidad y limites

Evidencia privada: C:/Users/maum_/source/repos/_build/doc135-full-read-e2e/run-1797614385300/result.json (historico completo), accepted-result.json (matriz aceptada), responsive-geometry.json, read-trace.json, capturas enmascaradas por recorrido y export-actions.json. Logs/casos rojo-verde y comando completo en C:/Users/maum_/source/repos/_build/doc135-full-read-e2e/. SHA256 del resultado historico=d0ada49804131aebcd1b6a4b9d347e39774ea049f6c9fc1306098d375ef8a4c7; del log definitivo=9794cb7fe60dc496434df1785b227f5ce7330f6e5e1d18e15b2438ce9dce2da4. El resumen mantiene 8 intentos fallidos anteriores; sus aserciones no se suman al resultado aceptado. No se guardan credenciales/cookies/cadenas de conexion/cuerpos de servicio ni se habilitan HAR/trace. Los XLSX se verifican en memoria y se retiran al cerrar su contexto.

Solo instalacion local. ClassAlmacenamiento.vb, Web.config y DLL activa permanecen iguales al inicio de esta bateria, comprobados por hashes en cada recorrido. La correccion de metadatos ya instalada es la del informe 16; este cambio agrega el guard del autocomplete y CSS especifico del detalle, con versionado local del cliente. Flujo actualizado en 14. Tareas 16.37/16.38 cerradas para este alcance; 7.3/7.4/14.17 integrales, permisos negativos reales, versiones con carga/vacio/error aun no implementadas, 8.4/7.1 millones y homologacion/despliegue productivos conservan sus pendientes.
