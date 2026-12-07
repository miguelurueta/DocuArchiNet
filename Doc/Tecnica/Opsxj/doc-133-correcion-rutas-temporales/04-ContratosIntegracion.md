# DOC-133 — Contratos e integración

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: contratos compilan y tienen pruebas locales; integración real pendiente.

## Contratos e integraciones

La mutación reutiliza RecuperarDocumentoV2 del ASMX existente. Request canónico: loteId, intentoId, revisionLoteEsperada, revisionArchivoEsperada. Sesión, CSRF, propietario/empresa/nivel, permiso, revisiones y evidencia del servidor se revalidan. El request no admite rutas, épocas, IDs documentales, pruebas o token de reclamación.

ConsultarRecuperacionDocumentoV2 es una consulta de producto en ese mismo servicio. Usa el request cerrado anterior y devuelve sólo loteId, raizId, archivoId, intentoId, revisionLote, revisionArchivo, faseObservada, creacionConfirmada, cierreDisponible y motivo cerrado. Es indicativa: ni abre claim ni concede capacidad para omitir guardas. La primera ejecución con revisión antigua falla; el replay de un cierre ya válido sigue sus reglas históricas. Las respuestas focales v1/v2 y los snapshots existentes no se alteran.

Los puertos nuevos de trabajo y guardia PREPARADO son internos, tipados y no convertibles en autoridad aportada por HTTP. La composición productiva provee las capacidades; no hay flags por usuarios/grupos. Proveedores sin capacidad acreditada deniegan el camino nuevo.

El evento RECUPERAR_PREPARADO_V1 utiliza ra_integracion_evento existente. Su codec versionado y el lector de historia se definen en D-05. Tras el primer evento, el paquete de retorno debe conservar ese lector: no se puede volver a un binario que no interprete el cierre ni borrar auditoría para hacerlo compatible.

D-09 extiende el transporte/selector DOC111 con modo EXISTING_PREPARED y manifiesto cerrado propio. No se declara descartable el lote 76 ni se reutilizan ventanas históricas. Los ensayos de fallos emplean sólo recursos de laboratorio autorizados. Los controles SELECT verifican documento/inventario exactos y preservan hermanos, sin exigir cero/un documento en todo el expediente.

La CLI existente acepta --prepared-recovery-window con action INSPECT o CLOSE. --check valida el perfil/manifiesto sin leer PDF, solicitar credenciales o conectar. CLOSE admite un solo RecuperarDocumentoV2 y ninguna creación, recepción, reanudación o almacenamiento; INSPECT también puede leer un cierre ya persistido. Ambas consumen un lease local propio antes del primer SELECT. La continuidad E2E real requiere su desarrollo/ventana separados y no está habilitada por este manifiesto.

Los controles seleccionados usan cursores de PK con 100 filas por página, una fila testigo y maximumPages explícito (1–50) para el conjunto del historial/negocio protegido. Superar el presupuesto falla; no se aumenta LIMIT ni se guarda un dump. El presupuesto exterior conserva 180 SELECT/600 HTTP/una sesión/15 minutos. Se comparan huellas de archivos/intentos/documentos/inventarios/índices ajenos, invariantes del original, pausa y diario focal. verifySelectedDocument conserva las verificaciones por IDs; verifyKnownDocument mantiene su condición histórica de un documento por expediente.
