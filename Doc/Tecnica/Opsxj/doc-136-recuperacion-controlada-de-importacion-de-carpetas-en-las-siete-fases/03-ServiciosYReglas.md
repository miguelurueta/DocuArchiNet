# DOC-136 — Servicios y reglas

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Servicios y reglas

ServicioRecepcionImportacion es la frontera para verificar un PDF temporal; ConfirmarRecepcion acredita bytes, contenido, pertenencia y el mismo intento. El cierre negativo propuesto requiere exclusión y comprobación de reclamación antes de liberar la referencia. Los históricos sin protocolo no se cierran por antigüedad ni falta de archivo. ConfirmarPlan conserva serialización por plan; MaterializarArchivo conserva el snapshot y solo se ampliará con reevaluación de un rechazo conocido sin inicio documental. RetomarCreacion y la recuperación V2 conservan sus condiciones de evidencia. La consulta no muta ni reanuda, y el cierre no corrige recursos pendientes. D-03 a D-10/D-13 y sus RQ describen los requisitos; los nombres nuevos del diseño son propuestas, no métodos existentes.

## Diagnóstico implementado en este bloque

AlmacenStagingImportacion.Recibir identifica RECEPCION_DIRECTORIO, RECEPCION_EXCLUSION, RECEPCION_CAPACIDAD, RECEPCION_APERTURA, RECEPCION_ESCRITURA, RECEPCION_VALIDACION y RECEPCION_RENOMBRADO. Los fallos IO/permisos conservan InnerException y CAPACIDAD_NO_DISPONIBLE. El lector PDF conserva su causa con ARCHIVO_RECHAZADO y clasificación conocida. El servicio mantiene su checkpoint CONFIRMACION_RECEPCION y las decisiones existentes de rechazo/incertidumbre. Registrar no concede reintentos ni cambia estados.

DiagnosticoOperacionImportacion.RegistrarTecnico llama al canal privado antes de recorrer Trace.Listeners. El archivo vive bajo la raíz física de la aplicación: App_Data/ImportacionCarpetas/Diagnosticos/yyyyMMdd/importacion-{operacionId}.jsonl; la fecha es UTC y el identificador exige 32 caracteres hexadecimales minúsculos. No hay una ruta de disco fija codificada. En IIS, App_Data continúa siendo privado.

Cada línea JSON contiene versionEsquema, ocurridoUtc, operacionId, fase, punto, version, codigo, causas y causasLimitadas. Cada causa contiene tipo de lista cerrada, hresult y nativo cuando corresponde. Se conserva un máximo de ocho causas, 8192 bytes por registro y 262144 bytes por archivo de operación. No se guardan Message, ToString, SQL, rutas, credenciales, cookies ni contenido de licencia. No hay limpieza automática del historial.

La escritura rechaza enlaces/reparse points, serializa la anexión dentro del proceso y puede devolver NO_DISPONIBLE por falta de permisos, contención entre procesos, capacidad u otro fallo de IO. El estado del canal queda en HttpContext.Items(DOC136_CANAL_TECNICO), de uso interno; no cambia la respuesta ni el estado documental. La posibilidad de registrar depende del almacenamiento privado disponible; el canal no convierte un fallo suyo en éxito de negocio.
