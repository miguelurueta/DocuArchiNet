<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Diseño DOC-131 — Diagnóstico persistente separado del control

## Context

Inspección documental sobre `52722329`,2026-12-01, carpeta principal. Ver proposal.md y contexto Jira. Sin conexión a aplicación/BD. Los artefactos generados existían pero contenían copias del prompt y tareas genéricas; su existencia no aprobaba el diseño.

`EjecutarEntradaOperativa` y el handler real `generic_control/ImportacionCarpetasUpload.ashx.vb` generan operacionId y usan HttpContext.Items. `Registrar` conserva marcadores cerrados en TraceListeners; `Adjuntar` comparte incidencias solo en la petición. Coordinadores y adaptadores capturan fallos de escritor/verificación/checkpoint y pueden terminar con un resultado posterior: registrar solo el catch del ASMX perdería esas causas. `detalleErrorOperacion`/`ultimaOperacion` residen en memoria y `diagnosticoBloqueo` advierte que una consulta reabierta no incluye el error original.

No existen `webservice/WebServiceImportacionCarpetas.ashx.vb` ni `ComposicionConsultaImportacion.vb`: la recepción y la consulta se componen en las rutas reales inventariadas abajo. La nueva capacidad no requiere esas capas ficticias.

## Goals / Non-Goals

Conservar observaciones comprobadas y permitir consultarlas con autoridad vigente sin cambiar el resultado ni el diario de negocio. Capturar metadatos seguros de mutaciones; las lecturas existentes y la consulta diagnóstica permanecen SELECT. Errores anteriores a ejecutar código autorizado, caída del proceso antes del flush, infraestructura totalmente caída y fallos exclusivos del navegador pueden carecer de registro durable. Se muestra ese límite, no una causa inventada.

No implementar DOC130 otra vez, nuevos permisos/roles, gates de experiencia moderna, trabajadores desatendidos, reparación documental, limpieza/purga automática, reemplazo de PDF ni almacenamiento de excepciones completas.

## Decisions

### D-01 — Identidad y observación histórica

Un diagnóstico conserva la operación observada, sus referencias comprobadas y su fecha, separado del estado vigente y de las evidencias documentales.

Garantía RQ-01: El historial no sustituye plan, intento, bytes, nombre corregido, IDs, revisiones ni acciones vigentes.

Evidencia inspeccionada: ServicioPerfilImportacion.vb: DiagnosticoOperacionImportacion; ImportacionCarpetas.js: ultimaOperacion.

### D-02 — Clasificación y certeza

Separar clasificación del incidente y certeza del efecto. Usar prueba del coordinador/checkpoint, nunca tipo de excepción, timeout, antigüedad o escritorVivo como prueba de ausencia de efecto.

Garantía RQ-02: Una espera sin evidencia de error no se presenta como fallo demostrado; un acuse perdido no permite repetir un efecto.

Evidencia inspeccionada: CoordinadorImportacionCarpetas.Documento.vb y .Creacion.vb: captura y lectura posterior; ImportacionCarpetasApi.js: detalleOperacion.

### D-03 — Captura en los límites existentes

Acumular observaciones tipadas durante la petición y finalizar una sola captura después de que termine la operación principal, incluidos los errores absorbidos por adaptadores/coordinadores.

Garantía RQ-03: La captura cubre ASMX operativo y recepción multipart autorizadas; las consultas no generan registros ni recursión diagnóstica.

Evidencia inspeccionada: WebServiceImportacionCarpetas.asmx.vb: EjecutarEntradaOperativa; generic_control/ImportacionCarpetasUpload.ashx.vb: ProcessRequest; adaptadores existentes.

### D-04 — Persistencia aislada y una fila por operación

Añadir una tabla independiente ra_integracion_diagnostico, una fila inmutable por operacionId del servidor, mediante conexión/transacción separadas y después del commit o rollback principal.

Garantía RQ-04: Un rollback de negocio no borra el diagnóstico que pudo registrarse; no se añaden eventos al diario de control ni se reescriben evidencias.

Evidencia inspeccionada: Sql/02-carga-carpetas-mysql51.sql: intento/evento; MySqlImportacionCarpetasRepository.CorreccionNombre.vb: HistorialNombreSinInicio.

### D-05 — Fallo del registrador sin compensación

Registrar una sola vez, con apertura y comando acotados, sin retry, nueva transacción de negocio, trabajo en segundo plano ni escritura compensatoria.

Garantía RQ-05: Una falla o un acuse incierto del diagnóstico no cambia ok/codigo/HTTP/datos del negocio y nunca repite un escritor ni libera una reserva.

Evidencia inspeccionada: DiagnosticoOperacionImportacion.Registrar: trace aislado; respuesta operativa y checkpoints V2 existentes.

### D-06 — Consulta autorizada y paginada

Reutilizar autoridad de sesión/importación, propietario, empresa, destino y recurso; agregar una consulta de solo lectura con cursor estable y pertenencia revalidada.

Garantía RQ-06: Una referencia de operación no otorga acceso; otra cuenta incluso en la misma empresa no lee el diagnóstico ajeno.

Evidencia inspeccionada: ServicioConsultaImportacion.vb: Autorizar/ConsultarConfirmacion; MySqlImportacionCarpetasRepository.Consulta.vb: SELECT sin FOR UPDATE.

### D-07 — Interfaz y acciones vigentes

Integrar el historial en Ver error y diagnóstico y en la consulta de la ventana moderna; mantener separados observación local, historial servidor y estado actual.

Garantía RQ-07: Respuestas tardías, recarga y filtros no mezclan recursos; solo las acciones actuales del servidor habilitan corregir, verificar, recuperar o continuar.

Evidencia inspeccionada: ImportacionCarpetasVista.js: diagnosticoBloqueo; ImportacionCarpetas.js: consultar/action; fixture doc120-importacion-browser.cjs.

### D-08 — Compatibilidad y ausencia de detalle

Anunciar solo la capacidad diagnóstica nueva; conservar clientes anteriores, lectores y representaciones históricas de plan/evidencia.

Garantía RQ-08: Sin esquema o diagnóstico previo se informa ausencia o indisponibilidad, sin bloquear el negocio ni inventar un error original.

Evidencia inspeccionada: ImportacionCarpetasApi.js: sobre; ServicioConsultaImportacion; Gestion/WebFormProducionDocumental.aspx; compatibilidad DOC128/DOC130.

### D-09 — Proyección pública cerrada

Reutilizar catálogo de códigos/campos y construir una representación tipada; nunca almacenar ni publicar texto de excepción, SQL, conexiones, tokens, rutas físicas o payloads originales.

Garantía RQ-09: Las respuestas y el historial solo contienen códigos, mensajes controlados, referencias y contexto permitido, con límites explícitos y referencia técnica segura.

Evidencia inspeccionada: DiagnosticoOperacionImportacion.Publicar/CampoSeguro/Incidencia/Registrar; tests/ImportacionCarpetasMensajesBehaviorTests.cs.

### D-10 — Límites, retención y migración

Entregar SQL manual simple MySQL5.1 y guía de preflight/capacidad/retorno; limitar tamaño y costo por solicitud, sin purga automática nueva.

Garantía RQ-10: DDL y mantenimiento requieren autorización propia; se conservan diagnósticos existentes y la falta de una política diagnóstica aprobada no autoriza borrar.

Evidencia inspeccionada: Sql/02-carga-carpetas-mysql51.sql; Sql/10-instalar-correccion-nombre-mysql51.sql; ServicioConsultaImportacion.DiagnosticarRetencion.

### D-11 — Pruebas específicas y reutilización

Ampliar suites y ejecutores existentes con escenarios de persistencia/consulta y un plan E2E por ventana, diferenciando evidencia real previa de las garantías nuevas.

Garantía RQ-11: Los dobles no acreditan commit/rollback real; las autorizaciones, datos y excepciones de DOC130 no se transfieren a DOC131.

Evidencia inspeccionada: tests/doc120-diagnostico-bloqueo.test.cjs; tests/doc120-parada-diagnostico.test.cjs; harness net461; runner DOC111 y soporte DOC119/DOC117.

### D-12 — Entrega verificable

Documentar contratos, rutas, funciones, cobertura, comandos y límites; registrar en la carpeta principal y comunicar Git/remoto.

Garantía RQ-12: El refinamiento no acredita implementación, migración, despliegue ni E2E. DOC130 continúa cerrado y sus vínculos/recuperación se preservan.

Evidencia inspeccionada: AGENTS.md; Doc/Tecnica/Opsxj; Diseno/design.md; Validacion; manifiesto OPSXJ.

## Alternativas revisadas

Se descarta depender solo de memoria/sessionStorage: no conserva el detalle entre sesiones. Reutilizar únicamente el resultado del intento pierde rechazos anteriores a reservar y mensajes absorbidos. Reutilizar Trace como base pública no aporta paginación/autorización ni prueba de persistencia. Añadir eventos diagnósticos a ra_integracion_evento cambia conteos y predicados exactos usados por recuperación y DOC130; además el rollback principal puede perderlos. Por ello se añade una tabla de observabilidad sin modificar ese diario. No se crea un servicio de logging general ni un ejecutor alternativo.

## Contrato de captura y certeza

Inicializar un buffer por operacionId existente. Solo fijar contexto después de sesión/token y autorización vigente de destino/recurso: usuario/empresa/nivel provienen del servidor, nunca del DTO. Las referencias de petición son candidatas hasta verificar su pertenencia. Un rechazo de acceso no genera detalle consultable del recurso ajeno. Sin contexto vinculable se conserva respuesta/traza segura y se informa NO_VINCULABLE; no se fabrica plan/lote/intento.

Acumular hasta4 puntos cerrados y16 incidencias públicas; conservar primera causa, resultado final observado y contadores de detalle limitado. Registrar mutaciones autorizadas terminadas, incluso confirmadas, para poder consultar su resultado cuando el acuse se pierda. No registrar solicitudes de consulta, lecturas de partes, descargas ni cada iteración interna. Las excepciones siguen el saneamiento actual y los adaptadores conservan sus checkpoints; no se los vuelve a llamar desde el registrador.

Clasificación: RECHAZO_CONOCIDO, FALLO_TECNICO, ERROR_NO_CLASIFICADO, RESULTADO_OBSERVADO; una comunicación perdida es observación local, no fallo técnico del servidor deducido. Certeza observada: NO_INICIADO solo con prueba, PENDIENTE, INCIERTO o CONFIRMADO según el resultado comprobado, nunca según excepción/HTTP/edad. CONFIRMADO siempre corresponde a la fase observada: recepción confirmada no significa documento almacenado ni lote completado. En una respuesta confirmada con error histórico ambos datos se conservan. Si falta evidencia de certeza, usar INCIERTO, no un rechazo cierto.

Finalizar después de retornar o salir por excepción de la operación y después de disponer sus transacciones. El buffer no hace SQL desde el escritor. Usar una conexión independiente de RA, sin transacción ambiente y sin locks/FKs sobre filas de negocio. Nunca inicializar un escritor, recuperar, detener o cambiar revisión para conseguir un diagnóstico.

Política propuesta: una fila por operacionId, hasta16KiB de documento ASCII canónico escapado,4 puntos y16 incidencias. El recorte de colecciones se declara en detalleLimitado; no se cortan IDs/códigos. Apertura y comando con espera máxima2s cada uno, un intento, sin retry; comprobar soporte real del proveedor al implementar. Si el registro no confirma su acuse se informa NO_CONFIRMADO, que admite que la fila sí exista. REGISTRADO requiere acuse comprobado; NO_DISPONIBLE indica esquema/capacidad ausente; NO_VINCULABLE indica falta de contexto autorizado. Ninguno reemplaza código/HTTP/datos del negocio. Si falla el buffer, se devuelve la misma certeza y una limitación segura.

## Persistencia propuesta

Nueva ra_integracion_diagnostico: diagnostico_id INT UNSIGNED autoincremental; operacion_ref CHAR(32) ASCII único; ambito_ref, usuario_ref, nivel_ref VARCHAR(128) ASCII; sello_destino BINARY(32); plan_id/lote_id/raiz_id/archivo_id/intento_id INT UNSIGNED NULL solo si comprobados; fase/codigo_publico/clasificacion/certeza en vocabulario cerrado; ocurrido_utc DATETIME UTC; diagnostico_doc TEXT ASCII canónico con máximo16KiB.

Índices propuestos: contexto(ambito_ref,usuario_ref,nivel_ref,diagnostico_id), lote(ambito_ref,usuario_ref,lote_id,diagnostico_id), recurso(lote_id,archivo_id,diagnostico_id), plan(plan_id,diagnostico_id), único operacion_ref. Sin FK a plan/lote/intento: evita bloquear la observabilidad con una transacción principal y permite una observación autorizada anterior a reservar. La lectura comprueba pertenencia vigente de cada referencia solicitada. No es auditoría documental ni evidencia de ausencia de efecto. No se inserta Exception.Message, stack, SQL, parámetros, nombres/rutas físicas, payload original, conexiones ni driver privado en la fila.

Un duplicado de operacion_ref conserva la fila inicial: no se actualiza y no se dispara otro efecto. Probar concordancia de identidad; una colisión incompatible falla como registro no confirmado, nunca reasigna dueño. Un rollback de la transacción propia del registrador no afirma que la fila se guardó. La capacidad comprueba definición física, no solo existencia de tabla. El crecimiento es proporcional a peticiones mutadoras, no a lecturas; la retención de staging no se reutiliza para borrar diagnósticos. Sin política diagnóstica aprobada no hay purga automática; documentar el costo de crecimiento y el mantenimiento futuro separado.

## Consulta pública propuesta

Nuevo WebMethod `ConsultarDiagnosticosImportacion` en el ASMX operativo, con DTO propio y el guard existente. Entrada cerrada: nivelRef obligatorio; loteId o planId opcionales mutuamente excluyentes; tipoRecurso/recursoId coherentes con su padre; operacionId opcional de32hex; antesDeId/hastaId como IDs canónicos opcionales; tamanoPagina20 por defecto, máximo100 y nunca mayor que la política existente. Sin actor, empresa, sello, rutas ni mensajes aportados por cliente.

Sin padre se lista únicamente el contexto autorizado del propietario/nivel, incluidos fallos previos al lote. Con padre, reutilizar ObtenerContextoPlan/ObtenerContextoLote, destino y AutorizarRecursos; con recurso verificar su pertenencia. La misma empresa no habilita otro propietario. El filtro de correlación no sustituye esos controles. Consulta SELECT sin FOR UPDATE; orden diagnostico_id DESC, límite superior fijado en primera página, cursor exclusivo anterior y LIMIT(tamaño+1). No COUNT global, OFFSET ni carga de manifiestos por cada fila; no se publica un total no comprobado.

Salida: capacidad/disponibilidad, elementos con diagnosticoId/operacionId/fecha/fase/código/clasificación/certezaObservada/referencias comprobadas/incidencias seguras/detalleLimitado, hastaId y siguienteCursor. Historial vacío se distingue de capacidad no disponible; ni uno ni otro demuestra que una operación no llegó. Los mensajes se fabrican desde catálogo. El estado actual y acciones se obtienen con ConsultarLote/ConsultarRecursoLote existentes para el recurso seleccionado, sin una consulta por cada registro. Las revisiones/lecturas se muestran por separado; una lectura fallida no revoca una confirmación histórica ni habilita continuar.

Respuesta de mutación: metadato HTTP aditivo opcional `diagnostico` con operacionId y estadoPersistencia. Conservar ok/codigo/mensaje/incidencias/datos y probar deserialización de clientes anteriores. No añadir campos a plan ni evidencias V2. El metadato no autoriza leer otra cuenta. Servidor anterior sin anuncio mantiene el flujo anterior; esquema ausente no bloquea una importación ya disponible.

## Interfaz

Usar el panel existente de diagnóstico con sección de historial, recurso/fase/fecha, causa conocida o clasificación explícita y referencia. Cerrar/recargar vuelve a consultar al servidor; no depender de ultimaOperacion para recuperar historia. Conservar el mensaje local de transporte por separado si existe: no enviarlo a persistencia como hecho del servidor. Mostrar estado actual usando la consulta existente y preservar sus acciones. Consultar diagnóstico no llama Recuperar, Corregir nombre, Reanudar ni Continuar. Usar barrera por ventana/lote/recurso/cursor/operación para respuestas tardías; texto escapado, foco y teclado/pantalla390px. Un historial completo puede paginarse, sin desbordar la vista ni convertir un error antiguo en aviso actual de fallo.

## Inventario único de rutas

Las siguientes rutas son relativas a la raíz. Existente no significa que la capacidad nueva esté implementada. Los nuevos archivos siguen siendo propuestas hasta la fase de aplicación; no se crean en este refinamiento.

| Estado | Ruta | Responsabilidad/consumidor |
|---|---|---|
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb` | Contexto/IDs/estados; conservar huellas y modelos históricos. |
| Existente | `DTOs/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionDtos.vb` | Sobre RespuestaPerfilImportacion; metadato HTTP aditivo opcional de persistencia. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb` | DiagnosticoOperacionImportacion; catálogo/proyección/traza; permitir parcial de captura. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb` | Contexto autorizado antes del lote y resultado de preparación. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb` | Contexto y referencias de preparación segmentada sin copiar partes/manifiesto. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb` | Referencia autorizada de recepción; no fabricar intento ni contenido. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb` | Autorizar y lectura actual; reutilizar sin efectos. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Creacion.vb` | Referencia de la reserva y resultado observado en catches. |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb` | Referencia de archivo/intento y resultado observado en catches. |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorExpedienteImportacion.vb` | Puntos de escritor/verificación/checkpoint existentes. |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb` | Puntos de escritor/verificación/checkpoint existentes. |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasRequestGuard.vb` | Reutilizar sesión/token/origen/forma cerrada; no leer payload otra vez. |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb` | Conexión RA y autoridad compartidas; no cambiar diario. |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consulta.vb` | SELECT autorizado y sin FOR UPDATE. |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Consumidor protegido: diario exacto de cierre sin inicio. |
| Existente | `webservice/WebServiceImportacionCarpetas.asmx.vb` | EjecutarEntradaOperativa, CrearConsultaOperativa y nuevo WebMethod. |
| Existente | `webservice/WebServiceImportacionCarpetas.PreparacionSegmentada.vb` | Entradas segmentadas; excluir consultas de la captura durable. |
| Existente | `webservice/WebServiceImportacionCarpetas.Composicion.vb` | Composición actual; frontera de dependencias de captura. |
| Existente | `generic_control/ImportacionCarpetasUpload.ashx.vb` | Handler real de recepción: ProcessRequest y CrearServicio. |
| Existente | `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js` | Transporte y catálogo público; consulta nueva sin retry. |
| Existente | `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js` | Estado de historial, recarga y barreras de respuestas tardías. |
| Existente | `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js` | diagnosticoBloqueo y panel de historial. |
| Existente | `js/gestion/ImportacionCarpetas/ImportacionCarpetas.css` | Foco/paginación/respuesta estrecha del panel existente. |
| Existente | `Gestion/WebFormProducionDocumental.aspx` | Anuncio de capacidad diagnóstica, sin gate de experiencia moderna. |
| Existente | `Gestion/WebFormProducionDocumental.aspx.vb` | Composición/bootstrap de disponibilidad diagnóstica. |
| Existente | `GestionDocumental-Docuarchi.net.vbproj` | Registrar Compile/Content de cada archivo nuevo. |
| Nuevo propuesto | `Modelo/ProduccionDocumental/ImportacionCarpetas/DiagnosticoPersistenteImportacion.vb` | Observación tipada, política acotada y puertos de escritura/lectura. |
| Nuevo propuesto | `DTOs/ProduccionDocumental/ImportacionCarpetas/DiagnosticoImportacionDtos.vb` | Solicitud cerrada, historial público y estado de persistencia. |
| Nuevo propuesto | `Services/ProduccionDocumental/ImportacionCarpetas/DiagnosticoOperacionImportacion.Persistencia.vb` | Buffer por petición, saneamiento y finalización aislada. |
| Nuevo propuesto | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.Diagnostico.vb` | Autorización y consulta pública paginada. |
| Nuevo propuesto | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Diagnostico.vb` | INSERT propio y SELECT paginado de una tabla. |
| Nuevo propuesto | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDiagnosticoImportacion.vb` | Factory productiva y delegados de pruebas. |
| Nuevo propuesto | `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-diagnostico-persistente-mysql51.sql` | Un CREATE TABLE IF NOT EXISTS simple; no ejecución automática. |
| Nuevo propuesto | `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-aplicacion-diagnostico-persistente.md` | Preflight SELECT, capacidad, retención y retorno. |
| Nuevo propuesto | `tests/ImportacionCarpetasDiagnosticoPersistenteBehaviorTests.cs` | Casos nuevos en el harness Framework existente. |
| Nuevo propuesto | `tests/doc131-diagnostico-persistente.test.cjs` | Contratos cliente/ASMX/capacidad sin red real. |
| Nuevo propuesto | `tests/doc131-diagnostico-browser.test.cjs` | Ampliación de fixtures Chromium DOC120. |
| Nuevo propuesto | `tests/doc131-e2e-reuse.test.cjs` | Prueba local de protocolo del ejecutor reutilizado. |
| Nuevo propuesto | `tools/e2e/fixtures/doc131-diagnostic-cases.json` | Casos y límites, sin secretos o IDs históricos fijos. |

Los tests nativos se registran en PerfilImportacionBehaviorTestRunner.cs y doc110-perfil-importacion-behavior.test.cjs existentes; no hay otro proyecto de pruebas. Añadir a vbproj los nuevos Compile/Content. Para E2E ampliar run-doc111-importacion-carpetas.cjs, tests/doc111-importacion-carpetas.spec.cjs y support/doc111-importacion-carpetas.cjs con casos diagnósticos; reutilizar DOC119 para reapertura/autoridad y DOC117 para control físico. No crear login, configuración o .env paralelo.

## Pruebas y aceptación real por capacidad

Reutilizar los escenarios locales de mensajes, bloqueo reabierto, parada, consulta posterior confirmada, devolución de acuse V2 y fixtures nativos/Chromium existentes. Extenderlos con proveedor en memoria/SQL controlado para fallo del registrador, commit/rollback, captura múltiple/duplicate key, autoridad de otra cuenta misma empresa, y bytes de control idénticos. Eso no prueba un commit real de MySQL.

D01: fallo controlado autorizado antes de efecto y diagnóstico tras cerrar/recargar/nueva sesión. D02: consulta autorizada negativa y SELECT de invariantes sin mutación. D03: entrega de acuse suprimida al cliente y lectura posterior confirmada o incierta, sin segundo escritor. D04: consultas solapadas, cursor/tamaño/historial y correlación entre recursos. D05: ausencia de diagnóstico y regresión de lectura/recuperación/resultado confirmado. Cada estado se registra como EJECUTADO/REUTILIZADO/PENDIENTE/EXCLUIDO solo con decisión expresa y procedencia.

Plan de reutilización propuesto: encadenar D01 y D03 en un único lote/archivo nuevo autorizado; usar nombre rechazado antes de almacenar, corregirlo con DOC130 existente y permitir como máximo un guardado. Consultas y reaperturas se reutilizan entre D01/D02/D04; tamaño extremo/fallo del registrador/rollback se inyectan localmente, no en IIS. Garantías comunes de autoridad/concurrencia pueden reutilizar evidencia previa solo tras comparar código y cubrir el endpoint nuevo; no repetir indiscriminadamente suites enteras. Las exclusiones/aceptaciones limitadas de DOC130 no cierran DOC131 automáticamente. D05 puede comprobar historial ausente antes de la primera observación del mismo fixture y compatibilidad histórica local; cualquier cobertura real adicional se decide en el plan específico, sin reutilizar lotes63/64.

Antes de autenticar concretar manifiesto único de ambiente, cuentas, recursos, efectos, límites de HTTP/SELECT y tiempo; primer fallo inesperado detiene, retry0 y sin cleanup reparador. No hay autorización actual de una E2E nueva, escrituras SQL o despliegue. La aceptación no se cierra con los tests locales o documentos de este refinamiento.

## Migration Plan

1. Implementar lectores y detección de capacidad junto con SQL11 manual simple y guía de definición/índices/límites. No ejecutar DDL desde aplicación.
2. Verificar ausencia/incompatibilidad sin alterar el flujo operativo. Instalar una tabla solo en destino expresamente autorizado y comprobar con SELECT; MySQL5.1 no permite prometer rollback transaccional del DDL.
3. Compilar net461 y pasar las suites específicas más regresión de control/nombre/recuperación. Preparar despliegue revisable y ventana E2E acotada.
4. Publicar capacidad diagnóstica con la misma experiencia moderna; no añadir listas de usuarios ni flags de activación de importación. No cambiar permisos como parte del diagnóstico.
5. Para retirar, deshabilitar nuevas capturas por capacidad manteniendo tabla/lectura e importar con sus controles vigentes. No borrar diagnósticos ni modificar intentos para volver atrás.

## Risks / Trade-offs

Captura perdida antes del flush o almacenamiento caído: límite explícito, certeza de negocio intacta, traza cerrada existente; no promesa de observabilidad universal. Persistencia separada puede conservar solo parte del contexto: IDs solo comprobados y lectura actual independiente. Espera adicional: conexión/comando acotados y sin retry. Deriva de catálogo: códigos desconocidos se clasifican, nunca se publica texto privado. Crecimiento del historial: una fila por petición mutadora y consultas paginadas; mantenimiento/retención destructiva fuera de alcance hasta política expresa. El nuevo sobre HTTP requiere comprobación de clientes anteriores; planes/evidencias y diario se mantienen intactos.

No quedan decisiones de producto necesarias sin resolver. Definición física del destino, credenciales y presupuesto real se verifican al preparar la ejecución autorizada; no se presupone su disponibilidad.

## Aplicación local2026-12-01

Aceptación expresa2026-12-02: usuario «acepto» al alcance acumulado DOC131 y límites de variantes reales D02–D05. [Acta, procedencia y cierre técnico local](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-aceptacion-cierre-20261202.md).39/39 tareas técnicas; no se modifican requisitos funcionales ni se declaran nuevas E2E/otra cuenta/acuse suprimido/solapamiento/vacío inicial. La sincronización de especificación y archivo se evalúan aparte, sin considerarlos ya realizados. Los cortes inferiores conservan la evolución previa.

Continuación preparada2026-12-02 sobre65/4131 tras la parada por600HTTP: [manifiesto nuevo, recorrido y145 pruebas locales](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-egresos-continuacion-lote65-20261202.md). --egresos-profile v2 reutiliza el CLI/spec, concede solo almacenamiento pendiente y valida por SELECT original/corrección/estado previo. Una sesión, sin recargas adicionales y sin duplicar recursos o correcciones. El lector permite omitir una reapertura explícitamente y no la declara verificada. Ventana26c0ad11464a3ae710487d84b71b5589 no autorizada/consumida; no cierra5.10. Los párrafos inferiores conservan cortes previos.

Las rutas propuestas de producto ya están implementadas y registradas. [Resultado, funciones y pruebas](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-implementacion-local-20261201.md). La consulta sin padre solo selecciona registros sin plan/lote; así no elude la reautorización del gabinete. La extensión E2E entregada ahora es un segmento de lectura; la creación del fixture, rechazo controlado y supresión de entrega permanecen en la aceptación5.10, pendientes de manifiesto y autorización nuevos. Los límites globales propuestos aún requieren instrumentación antes de correr. El refinamiento previo se conserva como corte histórico.

Continuación Egresos2026-12-01: se compuso el productor en el CLI/spec vigente reutilizando el recorrido de un PDF DOC130, preflight DOC114, consulta DOC131 y controles DOC117/DOC119. [Manifiesto, funciones,8 protocolos nuevos/137 compartidos PASS y límites](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-egresos-ambiente-20261201.md#continuación-recorrido-productor-preparado). Presupuesto global instrumentado y --check del material real PASS; ejecución autenticada no autorizada/consumida. El rechazo de revisión conserva INCIERTO y no permite inferir NO_INICIADO; lector v2 explícito, v1 intacto. Acuse perdido y variantes adicionales conservan su aceptación propia.5.10 permanece abierta; el párrafo anterior conserva el corte de implementación inicial.
