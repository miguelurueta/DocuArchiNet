# DOC-136 — Contratos e integración

- Ticket: DOC-136
- Cambio OpenSpec: doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases
- Clasificacion: cross_cutting

## Contratos e integraciones

Se conserva RespuestaPerfilImportacion, POST, sesión, guardas CSRF y autorización en servidor. Los contratos propuestos de recepción contienen referencias y revisiones, una acción explícita y clave de operación; nunca aceptan token privado o ruta del cliente. Las consultas de capacidades no sustituyen revalidación antes de modificar. La confirmación del lote y la capacidad V2 reciben extensiones aditivas para conservar clientes anteriores. Las recuperaciones usan SQL parametrizado y auditoría de tablas existentes, sin funciones JSON ni DDL. La reevaluación de índices no cambia el contrato de campos editables ni el perfil confirmado. La compilación y el paquete deben incluir explícitamente cualquier archivo nuevo. D-01, D-03, D-05, D-08, D-09 y D-16 sustentan estas fronteras.

## Contratos implementados de recepción

ConsultarRecuperacionRecepcionSolicitud contiene loteId, archivoId e intentoId opcional. RecuperarRecepcionSolicitud exige además intentoId, revisionLoteEsperada, revisionArchivoEsperada, claveOperacion y accion VERIFICAR o CERRAR_SIN_EFECTOS. ConsultarResultadoRecuperacionRecepcionSolicitud contiene loteId, archivoId y claveOperacion. El validador rechaza revisiones cero, referencias inválidas, claves fuera del alfabeto ASCII admitido y acciones distintas; no elige una acción por defecto. Estos DTOs no admiten tokens ni rutas.

ConsultaRecuperacionRecepcionResultado distingue estadoRecepcion y estadoEfecto, y contiene revisiones, clasificación, acciones, motivoCodigo y mensaje. RecuperacionRecepcionResultado representa el resultado auditado de una acción con sus referencias y revisiones. ConsultaResultadoRecuperacionRecepcionResultado devuelve REGISTRADO y un resultado, o SIN_RESULTADO_CONFIRMADO sin resultado. Este último estado no acredita ausencia de ejecución ni concede un reintento.

El servicio ConsultarResultadoRecuperacionRecepcion resuelve nuevamente el contexto y autoriza el recurso. El repositorio lee ra_integracion_evento filtrando lote, archivo, acción, actor y clave, con LIMIT 2. La clave se parametriza y escapa el subrayado literal con ESCAPE '='. No se usan funciones JSON ni tablas nuevas. El documento privado se valida contra contexto, snapshot, referencias, revisiones y resultado; otra solicitud con la misma clave produce conflicto. La respuesta contiene únicamente el DTO público.

Estos contratos y la lectura interna están implementados; la publicación de endpoints y el escritor de recuperación siguen pendientes.
