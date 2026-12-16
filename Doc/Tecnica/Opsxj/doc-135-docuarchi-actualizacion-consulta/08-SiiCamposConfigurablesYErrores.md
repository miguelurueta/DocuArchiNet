# DOC-135: campos de expediente y errores de importacion SII

La importacion rechazaba sujetos sin identificacion o razon social mediante una condicion fija, aunque el campo fuera opcional. La ejecucion ahora obtiene todos los campos de `ra_auto_campo_unico_expediente` y aplica sus banderas `estado_obligatorio` y `estado_unico`.

| Unico | Obligatorio | Comportamiento |
|---|---|---|
| 0 | 0 | Opcional; no identifica el expediente. |
| 0 | 1 | Exige valor; no participa en la busqueda. |
| 1 | 0 | Participa si trae valor; vacio se omite. |
| 1 | 1 | Exige valor y participa en la busqueda. |

La busqueda combina los valores unicos presentes mediante AND y conserva el gabinete. Exige al menos un criterio efectivo y rechaza dos coincidencias. Cada inscripcion conserva sus propios valores; se confirma la consulta configurada y el indice XML fisico antes de relacionar. Los vacios opcionales se conservan, sin reemplazarlos por cero. La creacion comparte exclusion por base y gabinete para evitar carreras entre criterios parciales. El preflight incluye todas las banderas y la creacion contrasta los metadatos vigentes. No hay migracion ni cambios automaticos a la configuracion de datos.

El error publico conserva codigo, mensaje completo, significado, reintentabilidad y referencia. La ejecucion conserva la intencion/version autorizadas antes de resolver el expediente. El modal representa esos datos mediante texto seguro, sin truncar ni ejecutar reintentos automaticos. Los errores internos se traducen a codigos publicos y no publican SQL, excepciones ni credenciales.

Verificacion del 2026-12-16: compilacion completa 0 errores/310 advertencias; 96 comprobaciones compiladas, 125 regresiones y 20 pruebas Chromium correctas. Los escenarios HTTP de estas comprobaciones son controlados: no acreditan almacenamiento real ni sustituyen 10.8. Comandos reproducibles:

`node --test tests/doc135-sii-configured-fields.behavior.test.cjs`

`npm.cmd --prefix tools/e2e exec -- playwright test tests/doc135-sii-execution-errors.spec.cjs --reporter=line`

La E2E negativa anterior de tarea 220611 se conserva aparte y sigue siendo evidencia del defecto original. No se ha desplegado esta correccion en produccion. Se conservan los cambios previos de Gabinetes.

Ensayo autenticado posterior del 2026-12-16, tarea LOCAL 220611: el runner existente rechazo el recurso durante su preflight con `E2E_RESOURCE_CONSUMED`, antes de invocar la importacion. No acredita la correccion real. La DLL original (SHA256 `548924ede1f7384404ae7d2f6d2d495ea8b932579280334928727422f562a82a`) y Web.config quedaron restaurados/verificados. La evidencia nueva se conserva separada en el workspace local, `_build/doc135-sii-implementacion/real-220611-1797424683117/real-evidence-220611.json`. No se eliminaron antecedentes ni se altero el recurso consumido. 10.8 sigue pendiente de otro recurso LOCAL asignado a la cuenta autorizada.

Los cinco scripts modificados de API, intencion, adaptador/vista de progreso y UI tienen version de cache renovada en Webworkflow.aspx.vb.

Flujo tecnico solicitado el 2026-12-16: `09-FlujoTecnicoRecuperacionSii.txt` simula la correccion de recuperacion por intencion/item/efecto sobre las clases y metodos reales. Distingue [A] implementado, [P] propuesto y [D] contratos pendientes, incluye ramas normal/ENLASE, filtros, permisos y el HTTP 200 funcional real de ASMX. La recuperacion adicional aun no esta implementada. Este archivo debe actualizarse contra las firmas, decisiones, errores HTTP y pruebas finales, y entregarse dentro del mismo DOC-135; no acredita cierre de 10.8 ni E2E.
