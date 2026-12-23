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

## Recepción protegida implementada

El repositorio productivo implementa IReclamacionRecepcionProtegidaRepository. ServicioRecepcionImportacion.Recibir identifica las nuevas reservas con ejecutor WEB_R1_ más un GUID en minúsculas. Los consumidores anteriores que no implementan ese puerto mantienen su recorrido y el prefijo anterior; la ausencia del protocolo no acredita un cierre negativo.

RecibirProtegido exige IAlmacenRecepcionProtegidaImportacion y conserva IExclusionRecepcionImportacion mediante Using hasta después de ConfirmarRecepcion. Si falta esa capacidad, rechaza con CAPACIDAD_NO_DISPONIBLE sin recurrir al escritor anterior. AlmacenStagingImportacion usa el mismo recepcion.lock para ambos caminos, de modo que también excluye al receptor previo.

La comprobación ocurre dentro de la guardia, después de capacidad y antes de abrir el .part. ComprobarReclamacionRecepcion reautoriza, bloquea lote/archivo en una transacción corta y vuelve a leer el intento. Exige mismo token, IDs, revisión del archivo y referencia activa; protocolo reconocido; recepción RECIBIENDO, efecto NO_INICIADO, intento EN_CURSO sin fin; lote no detenido y estado admitido. En PENDIENTE_VERIFICACION exige el control y la procedencia focal verificada. Registra RECEPCION_ESCRITOR_V1 y actualiza la revisión del lote usando los helpers existentes. La transacción termina antes de escribir el PDF; no se espera la guardia mientras se retienen filas SQL.

ConsultarTemporalRecepcion no crea carpetas ni recepcion.lock, y no modifica control. Devuelve AUSENTE, PARCIAL, COMPLETO_VERIFICADO, AMBIGUO, OCUPADO o NO_COMPROBADO. OCUPADO significa que la exclusión está tomada; una observación no permite inferir por sí sola quién la retiene ni conceder un reintento. Un completo exige tamaño, hash y estructura PDF válidos. Las pruebas devuelven copias y excluyen StagingRef de su serialización. Una decisión futura deberá repetir la comprobación conservando la guardia; la consulta no es una autorización de cierre.

El replay de una recepción incierta verifica el completo y el contenido reenviado sin escribirlo. Su confirmación conserva la guardia. La ruta ya RECIBIDO verifica y devuelve lo existente sin una nueva reserva. Se mantienen los estados y códigos de rechazo/incertidumbre del receptor anterior. El punto nuevo RECEPCION_RECLAMACION permite ubicar un rechazo de la comprobación vigente.

## Precisión de auditoría del escritor

El helper existente RegistrarEventoRecepcion conserva accion=RECEPCION. El hito del escritor cooperante se distingue en codigo=RECEPCION_ESCRITOR_V1 y en el prefijo WEB_R1_ del ejecutor. La constante se llama CodigoInicio para reflejar la columna real. El nuevo lector de resultados de recuperación usa otra acción: RECUPERACION_RECEPCION; no confunde ese resultado con el hito del escritor.

## Decisión y persistencia de recuperación implementadas

ConsultarRecuperacionRecepcion vuelve a autorizar y carga una vista de lote, archivo, intento y actividad documental. La consulta física no crea carpetas/lock ni cambia control. Puede ofrecer VERIFICAR ante un completo comprobado, CERRAR_SIN_EFECTOS ante ausencia/parcial con protocolo WEB_R1_ y pruebas negativas adicionales, o REENVIAR para un rechazo terminal conocido sin efectos. Ninguna capacidad consultada autoriza una mutación futura sin volver a comprobarla.

La decisión exige origen RECEPCION, IDs de lote/raíz/archivo coherentes, intento activo EN_CURSO/INCIERTO sin fin, recepción RECIBIENDO/INCIERTO, efecto NO_INICIADO, revisiones vigentes y ausencia acreditada de actividad ALMACENAR/identidad documental. El cierre exige además no tener bytes/hash/referencia de recepción registrados. Un histórico sin protocolo no se libera por tiempo o falta de archivo. La reselección solo admite códigos de rechazo conocidos y el último intento terminal; no se ofrece si el lote está detenido.

La prueba física pertenece por identidad de objeto a la guardia que la produjo. ValidarPrueba comprueba esa pertenencia y la referencia derivada del contexto/intento actuales; una prueba de consulta, otra guardia o una observación anterior no sirve para cerrar. El servicio mantiene esa guardia durante GuardarRecuperacionRecepcion. El repositorio bloquea lote/archivo, busca primero un resultado de la misma clave y solicitud, vuelve a cargar la evidencia de control y exige la decisión con las revisiones actuales. No hace hash/lectura extensa del PDF dentro de la transacción.

VERIFICAR reutiliza ConfirmarRecepcionNucleo, extraído sin cambiar el recorrido anterior. CERRAR_SIN_EFECTOS termina solo el intento elegible como RECHAZADO y libera su referencia activa mediante UPDATE condicionado por token, revisión, estado y campos de recepción nulos. No toca el parcial, el expediente ni la función compartida de almacenamiento. La confirmación/cierre y el evento RECUPERACION_RECEPCION se guardan juntos. El lote conserva su estado y detención; cerrar no envía ni reanuda.

Si la respuesta de persistencia es incierta, el coordinador responde RESULTADO_INCIERTO y conserva la causa original en diagnóstico. ConsultarResultadoRecuperacionRecepcion recupera el resultado auditado sin volver al escritor. Una repetición exacta devuelve ese resultado; otra solicitud con la misma clave produce conflicto. SIN_RESULTADO_CONFIRMADO no prueba rollback ni permite repetición automática.

## Consumo de capacidades de recepción

ServicioConsultaImportacion.Consultar publica recuperacionRecepcionVersion=1 como versión de protocolo. El cliente anterior ignora la propiedad y un servidor anterior no activa las acciones nuevas. La elegibilidad sigue residiendo en ServicioRecepcionImportacion y en la transacción del repositorio.

ImportacionCarpetas.normalizarRecuperacionRecepcion valida contexto, recurso, intento activo, estados y revisiones, y proyecta sólo acciones y mensajes conocidos. capacidadRecepcion invalida una lectura si cambia la revisión del lote o del archivo. reenvioRecepcionDisponible requiere REENVIAR vigente, ausencia de intento/documento y lote sin detención. El servidor vuelve a comprobar todo al recibir o recuperar; el cliente no concede autoridad.

RecuperarRecepcion se solicita una vez por decisión. Antes de enviarlo, el cliente guarda sólo loteId/archivoId/claveOperacion bajo la referencia de contexto de la ventana. Si no puede conservarla, no solicita la mutación. Una respuesta perdida o inválida mantiene el bloqueo de nuevas mutaciones; consultar el lote consulta también ConsultarResultadoRecuperacionRecepcion. SIN_RESULTADO_CONFIRMADO no es permiso de reintento. Un 401/403 cierra el transporte existente y exige renovar contexto antes de otra llamada.

## Decisión de confirmación

MySqlImportacionCarpetasRepository.ConsultarConfirmacion ahora llama CargarPlan con bloquear=True, la misma fila y orden que ConfirmarPlan; después busca el lote por plan en esa transacción. La lectura conserva su naturaleza SELECT y no cambia plan, lote ni reclamaciones. ConfirmacionLecturaImportacion.DecisionSerializada sólo se acredita en ese puerto; un resultado negativo sin esa prueba sigue en DIAGNOSTICO. La exclusión y su carrera real con ConfirmarPlan requieren la validación SQL de 7.3/7.6.

ServicioConsultaImportacion.ConsultarConfirmacion conserva identidad, destino y autorización antes de proyectar. ProyectarDecisionConfirmacion prioriza el lote confirmado, aunque el plan ya haya vencido. Una lectura serializada REVISABLE sin lote y vencida permite PREPARAR_REVISION. Si sigue vigente, tiene revisión/huella válidas y PuedeConfirmar, permite REINTENTAR_CONFIRMACION del mismo plan. Los demás casos no conceden reintento. El comando existente ConfirmarPlan revalida revisión, huella, permisos, vigencia y coincidencias; su transacción devuelve el lote por plan si otro confirmador ya lo creó.

## Comportamiento transaccional acreditado

Los 15 casos SQL ejercitan las clases del producto contra MySQL real, con handles NTFS del staging temporal. Se acreditan auditoría RECEPCION_ESCRITOR_V1, cierre/resultado por clave, rollback antes del commit, verificación sin reescritura del PDF, nuevo intento de envío, rechazo conocido, ausencia con protocolo e histórico sin protocolo. Las carreras de escritor activo, reclamación tardía tras cierre y solicitudes de recuperación solapadas conservan un solo efecto y una auditoría; la segunda recuperación puede esperar la serialización o recibir conflicto/ocupación, y la consulta por clave conserva el resultado. No se exige un 429 inmediato como única salida.

La confirmación se probó con dos solicitudes concurrentes del mismo plan y una consulta durante la transacción retenida: un solo lote, lectura serializada sin falso negativo y rechazo de confirmación vencida sin crear lote. El entorno fue un contenedor exclusivo, no la base local de la aplicación.

## Consulta de creación implementada

CoordinadorImportacionCarpetas.ConsultarRecuperacionCreacion reutiliza el lector de ComposicionReconciliacionImportacion, ValidarVistaReconciliacion, ConfirmacionReconciliacionPersistida y PuedeReconciliar. El único chequeo adicional para la reserva es ExigirReservaRetomable, que no reemplaza el predicado SQL PredicadoRetomarCreacion ni autoriza ejecutar. El endpoint ASMX mantiene EjecutarEntradaOperativa con sesión, POST, CSRF y autorización vigente. Sin cambio de escritor ni persistencia de expediente.

## Reevaluación de valores: servicios y persistencia

CoordinadorImportacionCarpetas.ReevaluarValoresArchivo obtiene VistaReevaluacionValoresImportacion, reautoriza y consulta primero el resultado idempotente. ReevaluacionValoresImportacion.Motivo exige rechazo VALORES_INCOMPATIBLES sin efectos ni historia ALMACENAR. El lector conserva la clasificación física como metadatos de recepción; el almacenamiento posterior mantiene su comprobación física actual. MaterializarValoresArchivo reusa las reglas del snapshot para las dependencias diferidas en una copia de cálculo; no modifica reglas ni valores fijados.

MySqlImportacionCarpetasRepository.GuardarReevaluacionValores bloquea lote/raíz/archivo en el orden existente, consulta la clave antes de exigir revisiones, revalida relación y TRD del expediente y persiste valores o rechazo con CAS. Consolidación y auditoría REEVALUAR_VALORES se incluyen en la misma transacción. Un fallo de auditoría revierte valores, estado y revisiones. La consulta del resultado no ejecuta proveedor ni escritura. No se añade intento de almacenamiento ni se modifica ClassAlmacenamiento.vb.

## Verificación de las tareas 10–11

ConsultarRecuperacionDocumentoV2 reautoriza el recurso y devuelve capacidades distintas; los motivos nuevos son RETORNO_CANDIDATO y DOCUMENTO_YA_CONFIRMADO. Los lectores LeerHistorialPreparado y LeerHistorialRecuperacionV2 deciden la recuperación de un resultado antes de comparar las revisiones activas. RecuperarDocumento/RecuperarDocumentoV2, la guardia de original, la comprobación de relaciones y GuardarRecuperacionDocumentoV2 mantienen su implementación existente; no se invoca de nuevo el almacenador.

ServicioCierreLoteImportacion.VerificarCerrar/ConsultarResultado y ServicioContinuidadSeguraImportacion.Consultar/Continuar/ConsultarResultado se conservan. El cierre requiere todos los documentos confirmados y verificados; un límite devuelve cerrado=false e identifica el último recurso. La continuidad valida observación protegida con vigencia máxima de cinco minutos, contexto, revisión, página y huella actual, además de exclusión física conservada hasta el checkpoint. Ningún pendiente excluido pasa a recuperado por levantar la pausa.
