# DOC-132 — Importación: nombre documental, diagnóstico y corrección de índices

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Servicios y reglas

ResolvedorNombreListadoDocumental comparte ensayo y preparación clásica/segmentada: conserva vacíos, orden original y separador literal, separa sólo la última extensión y no sanea resultados silenciosamente. El objetivo se sella por archivo fuera de Valores, se vincula a la huella y se lee focalmente por IDs.

AsignacionNombreListadoImportacion acredita capacidad y correspondencia física, registra intención RA, actualiza una columna DA por comparación binaria exacta/IDs y reconoce el resultado RA. Son commits distintos; la recuperación reautoriza y completa sólo la fase del mismo documento, sin otro escritor. V1 conserva retorno durable propio y V2 su diario existente.

Coordinador/catalogo de índices exigen propietario/empresa/nivel/permiso, PDF íntegro RECIBIDO, expediente confirmado, historial sin inicio y efecto NO_INICIADO. Campos editables: índices ARCHIVO/TEXTO no automáticos y sin proveedor, autorizados físicamente con capacidadHash recalculada. La persistencia conjunta usa CAS, versión y clave; conserva históricos y liga nombre/índices finales al intento. V1/V2/recuperación consumen esa misma proyección. La reserva trata explícitamente la ausencia de correcciones y rechaza presencia unilateral sin serializar null.

La recepción independiente admite el archivo pendiente en PENDIENTE_VERIFICACION sólo con procedencia focal y ausencia de escritor acreditadas por el comprobador existente. La aceptación real71/5157/5158 conservó A INCIERTO y recibió B sin recuperar ni reescribir A. No se debilitó esa guarda para acomodar el fallo de laboratorio.

Diagnóstico separa causa, certeza y estado. Captura/persistencia/traza contienen sus fallos y no conceden reintento. El rechazo de nombre conserva TEXTO_LEGACY_INVALIDO/NOMBRE_ARCHIVO_INVALIDO internos en Campo=NOMBRE; no publica mensajes privados. La excepción autorizada del Catch compartido sólo observa tipo/categoría con captura activa y conserva el retorno histórico.

[Matriz de RQ-11 y evidencia real](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-aceptacion-final-20261204.md), [causa null](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-reserva-sin-correccion-20261204.md), [recepción y diagnóstico](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-video120018-recepcion-independiente-20261203.md).
