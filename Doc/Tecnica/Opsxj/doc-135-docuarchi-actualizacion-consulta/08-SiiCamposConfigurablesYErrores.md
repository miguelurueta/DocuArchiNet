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
