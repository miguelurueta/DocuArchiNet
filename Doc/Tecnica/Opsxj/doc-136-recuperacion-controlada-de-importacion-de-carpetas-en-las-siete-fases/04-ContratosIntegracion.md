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

Estos contratos se usan en los endpoints descritos a continuación. El despliegue y la validación SQL real siguen pendientes.

## Endpoints implementados en fuente

Los tres métodos ConsultarRecuperacionRecepcion, RecuperarRecepcion y ConsultarResultadoRecuperacionRecepcion están en WebServiceImportacionCarpetas.RecuperacionRecepcion.vb. Usan WebMethod EnableSession=True, ScriptMethod UseHttpGet=False y EjecutarEntradaOperativa con el guard operativo existente. La composición reutiliza ImportacionCarpetasUpload.CrearServicio; no comparte el servicio de confirmación de planes que carece del puerto de recepción de archivos. Los constructores de seis y siete parámetros siguen disponibles; se añade uno de ocho para componer esta capacidad.

El API JavaScript reconoce esos nombres y clasifica solo RecuperarRecepcion como mutación. Un corte de transporte no la repite; conserva incertidumbre y permite consultar la clave. El formulario y la recuperación tras recarga siguen pendientes de integración en la UI. La publicación de endpoints en fuente no implica haber desplegado la DLL en IIS.

## Protocolo de pantalla de recepción

EstadoLoteImportacionResultado agrega recuperacionRecepcionVersion (UInteger, 1 en ServicioConsultaImportacion.Consultar). Los contratos de consulta y mutación de recepción son los implementados en RecuperacionRecepcionDtos.vb; no se agregan tokens, rutas ni comprobantes físicos al JSON público.

La persistencia del navegador contiene exactamente loteId, archivoId y claveOperacion, con alcance por referencia de contexto. No contiene acción, revisiones, snapshot, File ni comando ejecutable. Su lectura inicia exclusivamente consultas. Los resultados históricos deben ser REGISTRADO y contener uno de los pares VERIFICADA/ARCHIVO_RECIBIDO o CERRADA_SIN_EFECTOS/RECEPCION_CERRADA_SIN_EFECTOS; un resultado ajeno o incompatible conserva la referencia para diagnóstico.

## Decisión aditiva de confirmación

ConsultaConfirmacionImportacionResultado mantiene planId/confirmada/loteId/nivelRef y agrega decisionVersion=1, accionDisponible, motivoCodigo, revisionEsperada nullable y planHashEsperado. Acciones/motivos: CONSULTAR_LOTE/LOTE_CONFIRMADO; DIAGNOSTICO/CONFIRMACION_NO_CONCLUYENTE; REINTENTAR_CONFIRMACION/MISMO_PLAN_REVISABLE; PREPARAR_REVISION/PLAN_VENCIDO_SIN_LOTE. Sólo REINTENTAR_CONFIRMACION lleva revisión y huella para el comando existente.

ImportacionCarpetas.normalizarDecisionConfirmacion acepta la respuesta positiva del servidor anterior y trata su respuesta negativa como diagnóstico. No convierte confirmada=false aislado en autorización para confirmar ni preparar otro plan. Las referencias persistidas siguen conteniendo sólo los IDs ya soportados; los comandos no se restauran desde almacenamiento del navegador.

## Frontera disponible para prueba manual

La DLL activa local contiene ConsultarRecuperacionRecepcion, RecuperarRecepcion, ConsultarResultadoRecuperacionRecepcion y ConsultarConfirmacionLote. Conserva recuperacionRecepcionVersion y decisionVersion en sus DTOs. El POST sin cookies ni credenciales a la consulta de recepción con IDs sintéticos obtiene HTTP 401 y SESION_REQUERIDA. No se llamó al método mutante del sitio ni se inició sesión automáticamente.

## ConsultarRecuperacionCreacion (implementado)

Solicitud: loteId, raizId, intentoId numéricos positivos. Respuesta: loteId, raizId, intentoId, revisionLote, revisionRaiz, accionDisponible, motivoCodigo y expedienteId/relacionNivelId únicamente con identidad acreditada por el diario. Pares cerrados: VERIFICAR/CREACION_IDENTIDAD_OBSERVADA; CONSULTAR_LOTE/CREACION_YA_CONFIRMADA; CONSULTAR_LOTE/CREACION_RESERVA_SIN_INICIO; ASISTIDA/CREACION_SIN_PRUEBA_SUFICIENTE. Estos resultados de consulta usan HTTP 200; errores conservan mapeo existente de sesión, entrada, permiso y revisión. El token de reclamación y evidencia privada no se publican. El lote anuncia recuperacionCreacionVersion=1.

## Contratos de reevaluación implementados

ConsultarReevaluacionValoresArchivo recibe loteId/archivoId y devuelve loteId, raizId, archivoId, revisionLote, revisionArchivo, elegible y motivoCodigo. ReevaluarValoresArchivo agrega revisionLoteEsperada, revisionArchivoEsperada y claveOperacion; devuelve referencias, revisiones y FIJADOS/VALORES_FIJADOS o RECHAZADO/VALORES_INCOMPATIBLES. ConsultarResultadoReevaluacionValoresArchivo recibe loteId, archivoId y claveOperacion; devuelve REGISTRADO con resultado o SIN_RESULTADO_CONFIRMADO sin permiso implícito para repetir.

Se usa la composición y autorización existentes de MATERIALIZAR_VALORES. Los tres ASMX mantienen sesión, POST, CSRF y RespuestaPerfilImportacion; las denegaciones y conflictos mantienen su mapeo HTTP. Los resultados de negocio de consulta y reevaluación son HTTP 200 y se discriminan por estado/código. No se publican SQL, rutas físicas, conexiones, valores privados del proveedor ni tokens. El lote anuncia reevaluacionValoresVersion=1.

## Consulta V2 extendida — tarea 10

ConsultarRecuperacionDocumentoV2 recibe el contrato existente: loteId, intentoId, revisionLoteEsperada, revisionArchivoEsperada. Añade a los diez campos de respuesta anteriores capacidadVersion=1 y confirmacionDisponible (booleano). RETORNO_CANDIDATO solo es válido con RETORNO_OBSERVADO, creación confirmada, revisiones coincidentes y cierreDisponible=false. DOCUMENTO_YA_CONFIRMADO requiere RESULTADO y ambas capacidades falsas. Un cliente nuevo acepta también el contrato anterior sin ofrecer la acción positiva nueva. Servidor y activos versionados deben publicarse juntos.

RecuperarDocumentoV2 conserva el contrato de resultado: documentoConfirmado/CONFIRMADO/DOCUMENTO_CONFIRMADO con documentoId e inventarioId válidos, o cierreSinInvocacion/RECHAZADO/EJECUCION_CERRADA_SIN_INVOCACION sin esos IDs. El código del sobre debe coincidir con el resultado. No hay endpoint de reintento automático ni parámetros para forzar el cierre. La consulta posterior usa las referencias del mismo intento, no una nueva clave.

HTTP según WebServiceImportacionCarpetas.EstadoHttp: éxito/capacidad negativa 200; SESION_REQUERIDA 401; ACCESO_DENEGADO y SOLICITUD_NO_VERIFICADA 403; CONFLICTO_REVISION, RESULTADO_INCIERTO, OPERACION_EN_CURSO y CONTENIDO_DISTINTO 409; CAPACIDAD_NO_DISPONIBLE 503; ERROR_INTERNO 500; otros códigos de rechazo no mapeados 400. Se conserva el mapeo completo existente para 413, 415, 422 y 429.
