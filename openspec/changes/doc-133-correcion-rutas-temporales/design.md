<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16,D-17,D-18 -->
## Context

Corte32: lectura LOCAL autorizada66a1 acredita mismo origen RA/DA y ocho tablas base InnoDB para el caso conservado, sin DDL o mutaciones. Índice250/latin1/noNULL, listado255/latin1/nullable; el gabinete no tiene columna NOMBRE. La reparación D-15 conserva la detección nativa de presencia/configuración y no genera SQL para columnas ausentes. Se satisface origen/motor en ese destino; no se acredita aún PDF, comparación completa o elegibilidad de reparación. Detalle y límites:32-CapacidadRealVerificada.md. No agrega excepciones ni condiciones por ID al producto.

Continuación del usuario posterior al corte30: promover e implementar localmente la ampliación de recuperación operativa. Las decisiones D-13–D-17 siguientes y RQ-13–RQ-17 desarrollan la propuesta; no conceden despliegue, consultas operativas o efectos sobre76. D-06/D-12 se conservan. Los párrafos que califican la propuesta como pendiente son el antecedente de esta promoción.

Corte30: análisis/propuesta de recuperación operativa solicitado por el usuario. [Documento de ampliación pendiente](propuesta-recuperacion-operativa.md) y corte técnico30 detallan continuidad independiente conservando incertidumbre, diagnóstico único, reparación textual del documento existente y compatibilidad del editor con cierre PREPARADO. No sustituyen D-06/D-08/D-11 ni son decisión de implementación aceptada;18 tareas y13 escenarios propuestos, estado desplegado46/47 sin cambios.

DOC-133 formaliza la corrección del prompt16 revisado. La evidencia histórica y la captura Jira están separadas de este diseño. El alcance inicial fue planificación/documentos; las autorizaciones posteriores cubren las implementaciones descritas y el usuario autoriza D18 con «implementa» el2026-12-10. Intervenciones reales conservan su alcance concreto. .NET Framework4.6.1, VB.NET, WebForms/ASMX, JavaScript y MySQL5.1 se conservan.

## Goals / Non-Goals

Prevenir rutas excesivas, cerrar sólo intentos demostrablemente no invocados y presentar acciones precisas por archivo. Se excluyen alteraciones al escritor congelado, traslado de originales, DDL, cambios globales de rutas largas, recuperación por nombre y repetición automática. Las decisiones se identifican con D-01–D-12 y corresponden a RQ-01–RQ-12.

## D-01 — Copia V2 con propietario y ciclo de vida

Nueva raíz exclusivamente para trabajo V2: App_Data/ICWork/<GUID32>/<nombre efectivo>. El .bin permanece en App_Data/ImportacionCarpetas con su referencia actual; contenido, nombre efectivo y nombre de listado no se transforman. El límite autorizado del nombre sigue siendo el existente.

Agregar el puerto interno opcional IAlmacenTrabajoPrivadoImportacion con ValidarRutaTrabajo(contexto,nombre) y AbrirCopiaTrabajo(contexto,stagingRef,nombre) As ICopiaTrabajoImportacion. El objeto expone Ruta, Validar y Dispose. La composición productiva V2 exige el puerto; no se cambia la firma V1 CrearCopiaTrabajo ni se atribuye capacidad nueva a proveedores V1/dobles que no la implementen. Enlazar la copia mediante Using en AlmacenarV2 hasta que escritor y checkpoints hayan terminado, incluso ante excepciones.

Cada GUID tiene un archivo de propiedad/lease abierto sin compartición y se fija su directorio por handle sin FILE_SHARE_DELETE. Crear la copia con CreateNew, hash y Flush existentes. No seguir reparse points ni permitir destinos fuera de la raíz exacta, UNC o volúmenes no acreditados por el proveedor. La identidad de IIS debe poder crear y retirar sus propias copias; ACL heredada se verifica en laboratorio/despliegue, sin otorgar permisos globales desde la aplicación.

Dispose retira únicamente el archivo exacto y marcador/directorio propios tras terminar la invocación; no usa borrado recursivo indiscriminado. Si el escritor consumió la copia, no la recrea. Un fallo de limpieza se registra como diagnóstico operativo y no cambia el resultado documental ya confirmado. Tras caída, un retiro de huérfano exige adquirir en exclusiva su lease, comprobar identidad/propiedad y antigüedad mínima de 24 horas; no abrir por edad solamente ni barrer carpetas de originales. La primera implementación expone ese retiro mediante el mantenimiento existente o una utilidad local acotada, sin job de borrado periódico nuevo. GUID anterior sin prueba de pertenencia se conserva para inspección.

## D-02 — Preflight antes del claim y error cerrado

Componer el validador del puerto de trabajo en CoordinadorImportacionCarpetas.Documento.vb antes de ReservarIntento, después de resolver el nombre efectivo y de descartar un replay histórico. Calcular la ruta con un componente de 32 caracteres, equivalente al GUID real; comprobar canonización, componente y longitud total bajo el runtime objetivo. Rechazar ruta de archivo >=260 caracteres o directorio >=248 en compatibilidad legacy, además de las restricciones de nombre vigentes. No dar por válida una raíz de instalación porque el caso actual mida 159.

La validación inicial es de ruta/capacidad, sin crear un intento ni prometer permisos o espacio inmutables. AbrirCopiaTrabajo repite contención y validaciones bajo handles y vuelve a verificar espacio/contenido. RUTA_TRABAJO_NO_ADMITIDA es código/motivo cerrado nuevo en servidor y cliente, con explicación pública sin ruta física. Capturar PathTooLongException antes del Catch IOException genérico. Un fallo posterior a PREPARADO se mantiene como evidencia de etapa sin suponer cierre automático; una interrupción de proceso no se convierte en rechazo conocido.

Ampliación 17.1 autorizada con «continua con la tarea siguiente»: adelantar la comprobación a Preparar revisión, antes de confirmar el lote. CalcularPlan comparte esta comprobación con las partes ARCHIVOS de la preparación segmentada. Componer un validador interno del nombre completo, ruta y representación documental desde ambas fábricas existentes; una composición ausente produce incidencia bloqueante, sin validar positivamente el archivo. Reutilizar ExigirNombre/ValidarLongitudTrabajo con la raíz real de la aplicación y LeerRepresentacionDocumental con SELECT de metadatos acotados, cacheados sólo durante la preparación. No crear directorios, archivos, expedientes, recepciones ni intentos para esta comprobación.

El máximo vigente del nombre completo sigue siendo 160 caracteres incluida `.pdf`, aunque las reglas extraigan sólo algunos segmentos. La ruta de trabajo usa App_Data/ICWork/GUID32 y los límites 259/247; un destino documental menor también bloquea. Comprobar nombre original en índice de expediente y columna NOMBRE del gabinete cuando exista, y el nombre de listado resuelto en su columna real; columna opcional ausente no se exige. La incidencia utiliza las identidades/campo existentes y muestra longitud actual/máximo admitido sin rutas privadas. El cliente sólo reconstruye detalles numéricos de longitud con formato cerrado; no muestra mensajes técnicos arbitrarios. EvaluarElegibilidad conserva PARCIAL_PERMITIDO y COMPLETO_OBLIGATORIO por expediente/lote. Recepción, confirmación y guardado conservan sus revalidaciones; 17.2 permanece separada para ampliar la validación de caracteres en valores resueltos/catálogos.

## D-03 — Rama PREPARADO acreditada

Crear una especialización interna RecuperacionPreparadoImportacion sin alterar AbrirGuardiaV2 ni ComprobarAusenciaRecuperacionV2 generales. Despachar a ella sólo cuando está compuesta y el intento satisface su clasificador. Conservar recuperación positiva y guardas V1/V2 generales.

El comando de verificación especializado PrepararCierrePreparado conserva EsVerificacion=true y permite raíz PARCIAL/INCIERTO sólo para PREPARADO acreditado. PrepararRecuperacionV2 general mantiene su exigencia de EXPEDIENTE_CONFIRMADO. No se habilita un comando escritor ni se cambia el estado de la raíz para superar esa condición.

Precondiciones: propietario/empresa/nivel/destino autorizados; lote EN_CURSO aunque tenga detención solicitada; identidad del expediente respaldada por creación confirmada; archivo RECIBIDO con hash/bytes y valores efectivos; intento ALMACENAR/WEB_DOCUMENTO en EN_CURSO, sin fin y referenciado por el archivo; archivo EN_CURSO sin resultado; evidencia y diario canónicos con un INICIAR_ALMACENAMIENTO_V2 correspondiente y cero AUTORIZAR_INVOCACION_DOCUMENTAL, retorno, resultado y cierres anteriores. El token de reclamación, solicitud y hashes se leen del servidor. Diario incoherente, filas faltantes, mezcla V1/V2 o acción documental desconocida deniegan.

La prueba de no invocación combina ese diario completo, el único camino V2 al escritor que exige autorización durable, la retención exclusiva del mismo original y la revalidación transaccional del claim. No exige que el expediente esté vacío y no busca ausencia por nombre. Una pausa solicitada no impide el cierre de control. AUTORIZADO sin retorno nunca entra en esta rama; aunque un conteo sea cero permanece bloqueado.

## D-04 — Revalidación nativa entre épocas

Agregar un puerto específico AbrirGuardiaPreparado sobre IAlmacenStagingRecuperacionPreparadoImportacion. No quitar la comparación de época del puerto V2 general. Aceptar únicamente proveedor NTFS_LOCAL_V2 y mismo NTFS local acreditado; la prueba histórica se obtiene del diario validado, nunca del cliente.

Bajo handles abiertos sin seguir enlaces, abrir el .bin existente con FileShare.None y fijar sus ancestros. Validar ruta, bytes, SHA256 y la identidad nativa exacta (serial de volumen, índice de archivo y fecha de creación) contra IdentidadFisicaHash. Para acreditar la raíz original, recalcular ProveedorRef usando la identidad física actual de esa raíz y la época histórica del checkpoint con el mismo algoritmo/orden de serialización. Debe coincidir con el valor durable; una coincidencia de contenido no sustituye estas dos identidades.

La guardia nueva conserva por separado la prueba histórica acreditada y la observación actual con época actual. No reescribe NodoRef, ProveedorRef, Inicio ni el checkpoint. Su auditoría interna contiene hashes de ambas pruebas y del checkpoint. Un original reemplazado por bytes iguales, volumen/raíz distintos, enlaces, prueba incompleta o plataforma no compatible se deniega.

Un ejecutor V2 vivo conserva el original abierto hasta salir de AlmacenarV2 y hace fallar FileShare.None. Si perdió esa retención antes de autorizar, el cierre CAS invalida su estado/claim; su posterior AutorizarInvocacion debe fallar sin llegar al escritor. Verificar ambos casos con procesos independientes. Una exclusión no demostrada significa CAPACIDAD_NO_DISPONIBLE/OPERACION_EN_CURSO y cero escrituras, nunca una excepción basada en autorización del operador.

## D-05 — Transacción y auditabilidad

Reutilizar RecuperarDocumentoV2(solicitud) para la mutación: sólo loteId, intentoId, revisionLoteEsperada y revisionArchivoEsperada. No añadir rutas, épocas, IDs documentales ni declaraciones de ausencia al request.

Mantener la guarda hasta commit/rollback. En una transacción bloquear en el orden existente lote → raíz → archivo → intento/diario; releer, reautorizar y comparar revisión de lote/archivo, hash de vista, solicitud, token, estado, evidencia y diario. Permitir la pausa pero no cambiar su valor. Actualizar intento RECHAZADO con fin y resultado EJECUCION_CERRADA_SIN_INVOCACION; archivo NO_INICIADO sin resultado documental ni marca activa; incrementar las revisiones correspondientes; consolidar con D-06. DocumentoId/InventarioId permanecen nulos para este cierre. No hay writer ni mutaciones RA/DA documentales.

Agregar en ra_integracion_evento la acción RECUPERAR_PREPARADO_V1 con documento cerrado Version=1: Resultado (forma existente), CheckpointHash, PruebaHistoricaHash, PruebaActualHash, ContextoHash, SnapshotHash, RevisionLoteAnterior y RevisionArchivoAnterior. La fila existente identifica actor, lote, intento y archivo. Los hashes de prueba vinculan las observaciones originales/actuales y su identidad nativa; la prueba completa no viaja a HTTP. Evento y resultado se escriben atómicamente; ningún DDL ni columna nuevos.

Agregar lector de historial específico antes del clasificador de intentos activos. Validar su esquema, vínculo con el inicio original, resultado final y última posición, sin aceptar un evento desconocido como prueba suficiente. Un replay autorizado devuelve el mismo cierre con repeticion=true antes de abrir guardas y sin tocar una reclamación posterior. Las revisiones antiguas no permiten una primera ejecución. Dos cierres concurrentes producen un solo commit; el segundo observa historia coherente o conflicto, nunca doble auditoría. Cada fallo intermedio revierte intento, archivo, lote, evento y consolidación.

## D-06 — Incertidumbre por causas

Extraer un único evaluador puro de causas empleado por consolidación focal e integral. Para levantar incertidumbre propagada exigir creación del expediente confirmada y concordante, ausencia de claim de creación, ausencia de originales/recepciones/archivos inciertos, de intentos activos o inciertos pertinentes, de marcas huérfanas y de identidades/resultados contradictorios. Rechazos técnicos cerrados no equivalen a efecto incierto.

Una raíz INCIERTO o lote PENDIENTE_VERIFICACION no son por sí solos una nueva causa perpetua; tampoco se borran sin explicar su origen. Consultar eventos relevantes de forma acotada e identificar su causa/recurso/intento. Si un marcador previo no puede atribuirse a causas comprobadas y resueltas, conservar incertidumbre y motivo público verificable. No deducir creación por ID no nulo ni borrar intentos históricos. El evento anterior a 20163 en raíz 99 requiere esta revisión: no se promete que el cierre de 10213 baste.

Implementación: CONSOLIDAR_ESTADO histórico no siempre identifica la causa/intento y se conserva como antecedente desconocido. CONSOLIDAR_CAUSAS_V1 acredita exclusivamente una nueva propagación con todas sus causas documentales conocidas, creación concordante y ausencia de contradicciones/marcas huérfanas. Vincula contexto, snapshot, plan/huella, recurso/revisión, intentos y hashes de reclamación, resultado inicial e identidad. El codec admite como máximo 128 causas y 131072 caracteres; el lector global admite 128 causas y 256 eventos posteriores, con una fila testigo. Un exceso, actor ajeno, versión/código desconocidos o nueva incertidumbre mantienen bloqueo. No hay DDL ni cambio de snapshots/DTO públicos.

La proyección focal sin antecedente v1 conserva el marcador con el mismo evaluador puro sin cargar el manifiesto o todos los documentos. Una incertidumbre nueva o un antecedente potencial deriva a la evaluación integral y su prueba de creación/resultados; no se deduce creación por un ID no nulo para liberar marcadores. La vía integral persiste únicamente cambios de estados/revisiones y auditoría bajo la transacción existente, preservando pausa. Las transiciones adicionales INCIERTO→PARCIAL/COMPLETADA de raíz y PENDIENTE_VERIFICACION→EN_CURSO de lote pertenecen a agregados acreditados; no cambian las barreras de intento/efecto incierto. La incertidumbre anterior de raíz 99 no queda acreditada por introducir este formato.

Después de un cierre, otros intentos activos mantienen EN_CURSO; incertidumbre ajena mantiene PENDIENTE_VERIFICACION; sin esas causas y con pausa se obtiene DETENIDO. No ofrecer reanudación hasta que las reglas existentes lo permitan.

Decisión A del usuario, «continua con la A»,2026-12-09: en reconciliación documental positiva no desmarcar raíz ni lote antes de la consolidación común. Persistir sólo intento/archivo confirmados y el incremento CAS de revisión del lote, conservando su estado y la revisión/estado de raíz. GuardarReconciliacion continúa consolidando dentro de la misma transacción. Un marcador genérico o no atribuible conserva su incertidumbre; causas versionadas acreditadas pueden resolverse mediante el evaluador común, respetando pausa y recursos ajenos. La reconciliación de creación conserva su transición propia vinculada al claim de raíz. No se acepta excepción causal para76/99/19093 y confirmar9678 no concede reanudación/almacenamiento de10213.

## D-18 — Verificación y cierre explícitos (autorizado 2026-12-10)

El usuario solicita «implementa» tras confirmar la propuesta Verificar y cerrar lote. D06 se amplía exclusivamente mediante esta operación explícita. La consolidación automática y la reconciliación individual conservan decisión A. Se resuelve el marcador mediante evidencia integral actual y un evento nuevo, sin inventar causalidad histórica, borrar eventos, excepciones por IDs o DDL.

VerificarCerrarLote(loteId,revisionEsperada,claveOperacion) y ConsultarResultadoCierreLote(loteId,claveOperacion) reutilizan ASMX/sesión/CSRF y autoridad RECONCILIAR. Confirmación explícita en UI. Presupuesto300segundos/10000documentos/128raíces, ScriptTimeout360 sólo de este método y transporte390segundos. Una transacción SERIALIZABLE bloquea los controles y verifica todo; no se certifican fragmentos de distintas peticiones. Origen RA/DA único, tablas base InnoDB, creación nativa, relaciones, correspondencia única documento/inventario, valores/nombres efectivos, recepción, resultados y ausencia de claims/duplicados/incertidumbre actual. El evaluador puro omite sólo la permanencia de marcadores históricos en esta ruta explícita; su ruta ordinaria no cambia.

Cada PDF se abre por dirección nativa, con directorios fijados y FileShare.None; se compara cabecera/bytes/SHA256. Todos los handles se conservan hasta después del commit/rollback, sin recursión por documento. No hay almacenamiento ni UPDATE documental. Tras reautorizar y revalidar guardas se actualizan raíz/lote por CAS y se emite CERRAR_LOTE_VERIFICADO_V1: codec cerrado, contexto/plan/snapshot, revisiones, marcadores previos y hash incremental de pruebas ordenadas. Misma clave/solicitud devuelve historia; otra solicitud con la clave se rechaza. Consulta de resultado nunca reejecuta. Denegación señala código/raíz/archivo sin modificar estados o auditoría de cierre. Agotamiento del presupuesto conserva bloqueo.

Verificación real de motores, ventana333c2f99 propia autorizada/consumida (dos SELECT, cero mutaciones):32 tablas observadas; sólo SYSTEM1RUT es MyISAM. No se migra. La operación mantiene LOCK TABLES SYSTEM1RUT READ en una conexión privada sin pool, adquirida antes de la transacción de control y liberada después de commit/rollback. SET SESSION wait_timeout360 y comprobación de CONNECTION_ID evitan vencimiento silencioso o reconexión. Esta conexión no inicia transacciones. La consulta exacta de ubicación omite su FOR UPDATE porque está protegida por el READ externo; ninguna otra consulta pierde locks. Toda otra tabla base consultada exige InnoDB. Sin privilegio de bloqueo/liveness se deniega, sin DCL automática. La consulta de resultado y el replay ya confirmado no necesitan esta guarda. El bloqueo de rutas permite lecturas y posterga cambios de configuración mientras dura la verificación, máximo300segundos.

Inventario previo de rutas y consumidores:

| Archivo | Responsabilidad/capa | Condición |
|---|---|---|
| DTOs/ProduccionDocumental/ImportacionCarpetas/CierreLoteImportacionDtos.vb | Requests y response cerrados | Nuevo |
| Modelo/ProduccionDocumental/ImportacionCarpetas/CierreLoteImportacion.vb | Límites, auditoría y codec | Nuevo |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioCierreLoteImportacion.vb | Autoridad, ejecución e historial | Nuevo |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Consolidacion.vb | Evaluación integral explícita sin cambiar consolidación ordinaria | Existente |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CierreLote.vb | Transacción, controles nativos, guardas, CAS y evento | Nuevo |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consolidacion.vb | Persistencia común de estados | Existente |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCierreLoteImportacion.vb | Autoridad/orígenes privados | Nuevo |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/GuardiaRutaCierreLoteImportacion.vb | Exclusión READ de configuración legacy MyISAM, conexión privada sin pool | Nuevo |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/LecturasCierreLoteImportacion.vb | Reutilizar consultas compartidas dentro de la transacción y revalidarlas antes del CAS | Nuevo, corrección de rendimiento corte45 |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoCreacionExpedienteImportacion.vb y ComandoAlmacenamientoCarpetas.vb | Componer comprobaciones de resultados ya confirmados sin relajar comandos de efecto/reconciliación | Existentes |
| webservice/WebServiceImportacionCarpetas.asmx.vb | Dos operaciones de producto | Existente |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb | Capacidad candidata del lote | Existente |
| js/gestion/ImportacionCarpetas/ImportacionCarpetas.js, ImportacionCarpetasApi.js, ImportacionCarpetasVista.js | Contrato, confirmación, ejecución y consulta tras pérdida de acuse | Existentes |
| Gestion/WebFormProducionDocumental.aspx, GestionDocumental-Docuarchi.net.vbproj | Versiones y registro explícito de nuevos VB | Existentes |
| tests/ImportacionCarpetasCierreLoteBehaviorTests.cs, tests/doc133-cierre-lote-browser.test.cjs | Integridad, CAS/rollback, NTFS y navegador | Nuevos |

Instalar no ejecuta cierre76. E2E autenticada y mutación real requieren su alcance concreto;994/994 anterior no sustituye esa evidencia.

Corte45: la prueba manual del usuario agotó300segundos con305/994 verificados, última referencia9900. No acredita un defecto de ese PDF. Se conservan presupuesto y atomicidad; se eliminan consultas repetidas de esquema/catálogos en la misma transacción. LecturasCierreLoteImportacion acota512 entradas por SQL/parámetros, devuelve copias y no reutiliza consultas de documento/inventario/archivo/intento/lote ni FOR UPDATE/LOCK IN SHARE MODE. Se relee cada entrada compartida antes del CAS y se rechazan cambios de filas, NULL o columnas/tipos. Las comprobaciones de valores siguen ejecutándose para cada archivo. MantenerVigencia limita el heartbeat SQL de la ruta a250ms; Validar sigue siendo una lectura forzada y se ejecuta antes y después de persistir, con guarda READ y PDF conservadas hasta el commit. No se conservan aprobaciones parciales ni datos entre peticiones y no se amplía el timeout. La UI describe agotamiento global y última referencia en revisión sin atribuirle corrupción.

## D-07 — Consulta focal operativa

Añadir ConsultarRecuperacionDocumentoV2 al mismo WebServiceImportacionCarpetas.asmx, como consulta de producto para mostrar una acción fundada, no endpoint de pruebas. Request cerrado con los cuatro campos ya usados en recuperación; reusar validadores canónicos de IDs/revisiones. Aplicar sesión, CSRF, permiso y propietario/contexto del recurso. Leer estado/diario por intento con presupuesto focal; no escribir auditoría de negocio, crear directorios, tomar un claim ni invocar original/escritor.

Response cerrado: loteId, raizId, archivoId, intentoId, revisionLote, revisionArchivo, faseObservada, creacionConfirmada, cierreDisponible y motivo. Motivos enumerados: PREPARADO_CANDIDATO, INTENTO_CERRADO, EVIDENCIA_INSUFICIENTE, INVOCACION_AUTORIZADA_SIN_RETORNO, OPERACION_ACTIVA, REVISION_DESACTUALIZADA o CAPACIDAD_NO_DISPONIBLE. PREPARADO_CANDIDATO es elegibilidad de metadatos: la respuesta no garantiza que pueda adquirirse la guarda ni que el permiso siga vigente. Un historial de cierre válido devuelve fase RESULTADO, cierreDisponible=false e INTENTO_CERRADO; una primera solicitud con revisiones antiguas se rechaza con conflicto sin devolver una capacidad favorable.

No cambiar forma/serialización de snapshots ni respuestas focales v1/v2 existentes. Registrar nuevo DTO y operación en catálogos/validadores server, cliente y E2E. La mutación vuelve a verificar absolutamente todas las condiciones y puede denegar tras una consulta favorable.

## D-08 — UI y selección explícita

bloqueoFlujo usa el intento documental activo y evidencia/consulta de creación para escoger la fase; una raíz INCIERTO con creación verificada no se etiqueta automáticamente CREAR_EXPEDIENTE. Cargar elegibilidad al revisar el archivo; no inferirla de IDs o mensajes.

Botón nuevo Cerrar intento sin guardado, con confirmación del alcance/pausa, usa RecuperarDocumentoV2 y mantiene original y documentos anteriores. Cancelar no despacha; doble clic queda deshabilitado; cerrar espera respuesta; acuse ajeno o perdido exige consultar y no reenvía. Tras éxito refrescar lote/archivo/raíz y comunicar que no se confirmó un documento.

Conservar CerrarReservaSinInicio para reservas sin inicio; no redirigirlo a esta rama. Separar tres decisiones: cerrar; reanudar el lote si está permitido; guardar el archivo elegido. Para este recorrido la reanudación usa ReanudarLote sin llamar iniciarCoordinacion, y una acción posterior ALMACENAR despacha sólo el recurso elegido con su revisión vigente. La reanudación general preexistente conserva su comportamiento fuera de este recorrido. Si quedan otras causas, sólo se permite consultar. No modificar automáticamente nombre ni índices de 10213.

## D-09 — Reutilización E2E

Corte29: la primera lectura seleccionada1219 se detuvo por DOCUMENT_VALUES_INVALID, sin desglose de campo. El control DOC111 conserva la misma condición de rechazo pero permite un observador opcional de13booleanos; el lector/CLI conserva sólo esas claves y sus fallos en el resultado, sin valores privados. No se reescribe ni reejecuta1219. Nueva lectura30c7 requiere su concesión propia, mismos límites y contexto; la instrumentación diagnóstica no cambia causalidad ni autoriza efectos.

Diagnóstico previo a8.6,corte28: lector `doc133-selected-metadata-inspection.cjs` reutiliza `doc133-known-effect-inspection.cjs` y `createSelectControls.verifySelectedDocument`, sin activar el coordinador mutable. La CLI `inspect-doc133-selected-metadata.cjs` reutiliza consola privada/ODBC existentes con manifiesto/concesión propios ligados a fuentes/perfil/DLL. Dos observaciones iguales, hasta32índices/128SELECT/600s; límites, cambios u overlays sin proyección nativa detienen. No certifica bytes PDF, catálogo nativo completo o causalidad y no concede mutaciones. La lectura propuesta121974608243a5290774250880dbadc8 sigue sin ejecutar; no reusa a776 ni autoriza inferir origen de123447.

Extender el selector existente run-doc111-importacion-carpetas.cjs con --prepared-recovery-window <manifest.json>, excluyente de productores, corrección, recepción y ventanas históricas. Nuevo soporte doc133-preparado.cjs reutiliza openSession, transporte/CSRF, controles SELECT, reporteros y presupuestos existentes.

Modo EXISTING_PREPARED explícito; no falsear discardable=true ni llamar al preparador de fallos Q1 sobre 76. Manifiesto cerrado: ventana/ambiente/cuenta/contexto, lote/raíz/archivo/intento y revisiones revalidados, huellas de candidato/configuración, operaciones y presupuestos concedidos. Extender la autorización del driver con ese modo; conservar el modo descartable anterior sin cambios. La consulta nueva puede usarse en readOnly, recuperar/guardar no.

Cierre real: cero perfiles/publicaciones/planes/lotes/expedientes/recepciones/correcciones/documentos nuevos; como máximo una solicitud de recuperación. Un almacenamiento posterior requiere otra decisión/alcance explícitos, y, si la pausa lo exige, autorización adicional para una ReanudarLote sin coordinación. Nunca reintentar tras transporte ambiguo ni ampliar presupuesto. Para replays, carreras y fallos usar laboratorio con recursos autorizados.

Los snapshots actuales no son utilizables sin adaptación: un control exige exactamente un documento por expediente, otro cero y el historial tiene límite de 1000 filas. Verificar nuevos resultados por DocumentoId/InventarioId y conservar las huellas de hermanos/índices; controles focales o paginados con límite explícito. Sin dumps privados ni búsquedas de ausencia por nombre.

Para consulta sin efectos sobre historial grande, la variante de manifiesto version2 añade inspectionMode=FOCAL y exige INSPECT. Reutiliza el inventario SQL acotado de estado/causas antes y después, con huellas en memoria y máximo23SELECT incluida la cuenta. Su informe diferencia expresamente verificación focal de historial completo/hermanos físicos, que no acredita. Desbordes con lookahead o cambios detienen, sin ampliar ni reutilizar ventanas consumidas. Esta variante no habilita CLOSE ni sustituye las verificaciones de hermanos/índices y guardas físicas previas a efectos.

Para un cierre con historial grande, version3 añade historyPageRows=500, exige CLOSE y pausa conservada y permite máximo80páginas compartidas por snapshot bajo180SELECT/600HTTP/una sesión/900s. Mantiene las seis familias completas de huellas y el diario focal antes/después, sin adoptar las afirmaciones limitadas de version2 como prueba de hermanos. La paginación y autorización son propias de la ventana nueva; version1 conserva sus límites. La consulta previa se revalida, sólo se permite un cierre y cualquier límite/fallo/acuse ambiguo detiene sin retry; no concede reanudación ni almacenamiento.

## D-10 — Verificación

La matriz de spec.md incluye ruta 259/260, raíz larga/nombre máximo, aislamiento/limpieza, etapas PREPARADO/AUTORIZADO/RETORNO_OBSERVADO, guardas interproceso, época distinta, objetos reemplazados, pausa/expediente poblado, permisos/CAS, rollback por escritura, replay, incertidumbres ajenas y UI. Las pruebas .NET con SQL/tx dobles se reportan separadas del laboratorio MySQL real y de E2E IIS autenticada.

Reutilizar StagingV2, RecuperacionV2, PersistenciaV2, RecuperacionHttpV2, RepositoryIntegration, SegmentedRepositoryIntegration y suites DOC118/120/131/132. Extender el patrón de inyección de fallos hacia recuperación real; las pruebas previas de confirmación/reserva no acreditan por sí solas rollback de esta operación. El conductor Q1/Q2/Q3 conserva integrationPass=false hasta contar con evidencia real en su host.

El laboratorio debe demostrar especialmente que Q2 sigue bloqueado y Q3 conserva su verificación anterior. Para 76/10213, leer primero las condiciones actuales, preservar los demás recursos y detenerse ante la primera divergencia. La cuenta/ambiente/efectos de una E2E nueva requieren autorización propia tras leer AGENTS.md y el runbook. No se ejecutan en este refinamiento.

## D-11 — Despliegue y retorno

Preparación A,2026-12-09: la variante version2/STRICT_A del ejecutor usa snapshots propios de1.000 entradas y pruebas vinculadas de ambas DLL, y conservación de ICWork existente. `doc133-main-icwork.ps1` acredita identidad NTFS/descriptor de propietario-grupo-DACL/SID Modify heredable sin Deny, y rechaza sustituciones o enlaces. Inspección y preparación bajo mantenimiento verifican esos valores sin crear directorio ni cambiar ACL. El baseline observado f15834c0... tiene origen no confirmado y se custodia por duplicado con sus ACL; el retorno automático conserva la corrección A, no desmarca agregados y entiende ambos protocolos. Ventana a86d7546b99d0fd7f31a5dbd41c8b70e preparada sin autorización/consumo; e9 permanece histórica.23 pruebas locales y --check sólo de lectura PASS. Véase corte26; la activación y los efectos de negocio conservan autorizaciones separadas.

Herramientas operativas preparadas: `tools/e2e/scripts/run-doc133-main-deployment.cjs` valida la ventana principal, hashes y autorización; `scripts/support/doc133-main-deployment.cjs` conserva la transacción de seis archivos, bloqueo entre procesos, commit permanente y recuperación al retorno compatible; `scripts/support/doc133-main-iis.ps1` verifica mapeo/identidad, mantenimiento/exclusión y ACL del directorio nuevo ICWork; `scripts/support/doc133-main-request-control.ps1` distingue solicitudes observadas de estado desconocido o ausencia de workers confirmada independientemente. Reutilizan las utilidades de ACL/huellas y los lectores certificados existentes. No reinician el pool compartido ni ejecutan SQL/login/operaciones documentales. Sus ensayos de bytes y procesos usan sólo .tmp; la activación principal exige autorización propia. Los controles de contexto e inventario `tools/e2e/tests/support/doc133-existing-inspection.cjs` son sólo SELECT y no conceden elegibilidad por JSON o referencias leídas.

Sin DDL. Publicar backend y cliente con cachés compatibles en ventana autorizada, respaldos y hashes. Pausa y exclusión de solicitudes se acreditan, no se infieren de un contador desconocido. Verificar la identidad/permisos de IIS en ICWork y mantener el lector del nuevo evento antes de intervenir intentos históricos.

Antes de cualquier cierre nuevo, se puede restaurar el conjunto exacto respaldado si el ensayo lo acredita. Tras persistir RECUPERAR_PREPARADO_V1, un binario anterior sin ese lector no es retorno compatible: mantener un paquete de compatibilidad/forward fix y no hacer downgrade destructivo. Ninguna restauración borra documento, evento o checkpoint ni recrea un intento cerrado. Ensayar lectura posterior al retorno tanto antes como después de un cierre, muerte del guardián/propietario y respuesta perdida. Usar leases/respaldos de laboratorio DOC117; no activar sus manifiestos históricos.

La misma restricción aplica a CONSOLIDAR_CAUSAS_V1. La variante de retorno se compila con overlay aislado: conserva ambos lectores y omite sólo la composición PREPARADO especializada. La prueba usa las DLL completas para leer fixtures canónicas antes/después del cierre y liga el resultado a sus hashes. withCompatibleReturn envuelve el lease y al guardián compartidos, verificando el hash original y los respaldos reales antes de restaurar. Debe recibir protocolos observados o posibles registrados antes del efecto; un estado desconocido impide restauración. La instalación real del paquete sigue requiriendo su ventana propia.

## D-12 — Inventario, funciones, compatibilidad y documentación

Antes de implementar registrar cada nuevo archivo en GestionDocumental-Docuarchi.net.vbproj. No tocar workflow/ClassAlmacenamiento.vb ni el baseline congelado. Verificar congelamiento antes/después, compilar la aplicación con MSBuild a salida aislada y comprobar JS mediante node --check; el arnés aislado no sustituye ese build. Conservar V1, codec/snapshot/nombres DOC132 y recuperación positiva.

**Excepción histórica aceptada por el usuario el 2026-12-08, D-12-EXC-DOC132-01:** se conserva exclusivamente el bloque de siete líneas de diagnóstico incorporado antes de DOC-133 por el commit DOC-132 `d6fe8b464b581f35a0d9df44d34b4408df53d99a`. No se modifica el escritor ni la baseline para aplicar esta decisión. El verificador D-RI-07 mantiene su FAIL original visible; la disposición de 9.2 admite ese fallo únicamente si el control complementario acredita origen exacto del bloque, igualdad del escritor con DOC-132, baseline original por commit/huella y resto de fuentes congeladas intactas. El registro cerrado `Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/16-ExcepcionHistoricaAceptada.json` documenta la aceptación; cualquier diferencia adicional o aceptación ampliada se rechaza. La disposición aceptada no es un PASS del congelamiento original ni concede permisos de despliegue o efectos.

El manifiesto exige evidencia unit, manual_qa, e2e, build y documentation antes de cerrar. La integración MySQL real se documenta explícitamente dentro de la evidencia de laboratorio/QA y no se reemplaza por el rótulo de una prueba con dobles. No registrar evidencia de esos tipos como ejecutada por completar este refinamiento.

### Archivos nuevos propuestos

| Ruta | Responsabilidad |
|---|---|
| Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasTrabajoInterfaces.vb | Puerto y lease de copia de trabajo. |
| Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionPreparadoImportacion.vb | Guardia especializada, prueba/auditoría y codec cerrado v1. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Trabajo.vb | Ruta corta, preflight, creación y retiro propios. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.RecuperacionPreparado.vb | Acreditación NTFS histórica/actual sin cambiar puerto general. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionPreparado.vb | Clasificador, consulta, CAS, historia y evento nuevos. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionPreparado.vb | Orquestación sin escritor y consulta autorizada. |
| tools/e2e/tests/support/doc133-preparado.cjs | Recorrido EXISTING_PREPARED sobre la infraestructura compartida. |
| Modelo/ProduccionDocumental/ImportacionCarpetas/CausasConsolidacionImportacion.vb | Procedencia causal interna y codec cerrado. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Causas.vb | Evaluador puro y emisión de procedencia sólo para propagaciones nuevas acreditadas. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Causas.vb | Lectura acotada, pruebas terminales y auditoría causal en la transacción existente. |
| tools/e2e/scripts/build-doc133-compatible-return.cjs | Variante MSBuild de retorno; no instala ni certifica por sí sola lectores. |
| tools/e2e/tests/support/doc133-retorno.cjs | Protección de retorno ligada a respaldos del lease y prueba de lectores. |

Pruebas nuevas propuestas: tests/ImportacionCarpetasTrabajoBehaviorTests.cs, tests/ImportacionCarpetasRecuperacionPreparadoBehaviorTests.cs, tests/ImportacionCarpetasRecuperacionPreparadoIntegrationTests.cs y tests/doc133-recuperacion-browser.test.cjs. Se integran en los arneses existentes; sus entradas de laboratorio real permanecen explícitas y no se invocan desde una suite local sin autorización.

### Archivos existentes afectados y funciones

| Función/contrato | Ruta/ubicación | Parámetros | Cambio o retorno |
|---|---|---|---|
| ValidarRutaTrabajo / AbrirCopiaTrabajo | Nuevo puerto y parcial Trabajo.vb | contexto, stagingRef, nombre efectivo | Preflight puro y lease propietario; no tocar originales. |
| AlmacenarArchivoMedido | Services/.../CoordinadorImportacionCarpetas.Documento.vb | loteId, archivoId, revisión, clave | Invocar preflight antes de reservar. |
| AlmacenarV2 | Infrastructure/.../AdaptadorDocumentoImportacion.ProtocoloV2.vb | contexto, raíz, archivo, snapshot, intento, revisión, persistencia | Using de copia; orden de checkpoints y writer conservados. |
| Crear | Infrastructure/.../ComposicionDocumentoImportacion.vb | HttpContext | Componer puerto/preflight, sin flags de activación. |
| AbrirGuardiaPreparado | Nuevo parcial RecuperacionPreparado.vb del staging | contexto y prueba validada del servidor | Guardia exclusiva, prueba histórica más observación actual. |
| Clasificar / Persistir / LeerHistorialPreparado | Nuevo parcial de repositorio | vista, revisiones y guardia | Cierre transaccional y replay del evento v1. |
| RecuperarDocumentoV2 | Coordinador.RecuperacionV2.vb y ComposicionReconciliacionImportacion.vb | solicitud existente | Rama preparada especializada; V2 positiva intacta. |
| ConsultarRecuperacionDocumentoV2 | webservice/WebServiceImportacionCarpetas.asmx.vb y composición existente | request cerrado de recuperación | DTO saneado de elegibilidad; consulta sin mutación. |
| DTOs de solicitud/respuesta | DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb | IDs/revisiones y motivos cerrados | Nuevo response; snapshots y respuestas previas intactos. |
| EvaluarCausasConsolidacion | Coordinador.Consolidacion.vb y repositorio.ConsolidacionFocal.vb | evidencia/causas del recurso | Misma decisión para focal e integral, sin autorreferencia ciega. |
| bloqueoFlujo / recuperación / reanudación seleccionada | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js y Vista.js | modelo y recurso elegido | Fase correcta, tres decisiones independientes. |
| send / catálogos | js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js y diagnóstico server | operación, solicitud, respuesta | Nuevas operaciones/motivos sin mensajes privados. |
| createDriver / selector / controles | tools/e2e/tests/support/doc111-importacion-carpetas.cjs y scripts/run-doc111-importacion-carpetas.cjs | modo y ventana explícitos | Autorización de recurso existente, sin productor paralelo. |

Las rutas abreviadas ... conservan los prefijos completos del inventario y las fuentes de refinement.md; las tareas enumeran las áreas precisas. Actualizar los cinco documentos Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales y las guías existentes de ImportacionCarpetas. La captura Jira se conserva. Los resultados reales se adjuntan saneados con SHA/candidato, comandos, alcance y limitaciones; secretos y ejecución permanecen excluidos de Git.

## Risks / Trade-offs

La recuperación histórica puede seguir denegada aunque el diseño sea correcto: identidad previa insuficiente o una incertidumbre anterior no atribuible conservan bloqueo. No se garantiza recuperar 20163 antes de revalidarlo. Un volumen distinto o proveedor no NTFS requiere otro diseño, no una autorización de bypass. El evento nuevo obliga a conservar lector compatible tras su primer commit. La ruta corta no elimina todas las incompatibilidades: una instalación demasiado larga se rechaza anticipadamente. El mantenimiento de huérfanos es conservador y no certifica borrado masivo del staging.

## Delivery boundary

Este refinamiento entrega decisiones, requisitos y tareas. Los estados checked de planificación no son pruebas de implementación. No cambiar ni validar como ejecutado lo que exige IIS/MySQL/cuentas operativas. La implementación, despliegue y operación se mantienen como tareas sin iniciar, con autorización propia para efectos reales.

## D-13 — Revisión documental de sólo lectura

Promoción del corte30 por «continua». Extraer un comparador puro del verificador documental que conserve sus reglas y devuelva diferencias completas y tipadas: campo, actual/esperado, coincidencia y motivo. Usarlo desde la comprobación Boolean histórica y desde la consulta nueva, sin mantener un comparador de producción paralelo. No devolver valores privados a logs; la UI autorizada recibe únicamente los valores pertinentes al documento seleccionado. Nombre técnico, nombre de índice y listado son campos separados. NULL, espacio, mayúscula y Unicode se comparan ordinalmente; DECIMAL conserva la equivalencia numérica existente. Esquema/fila/identidad no verificables producen reporte incompleto y ninguna capacidad de reparación.

La consulta nueva obtiene esperados de proyección nativa de nombre/índices, plan y objetivo sellado; no llama CompletarNombreListado ni GuardarReconciliacion. Su contrato versionado liga contexto/recurso/revisiones/huellas/esquema y observación protegida de breve vigencia. Una lectura de capacidad de reparación verifica mismo origen/DB, motores InnoDB y representabilidad de cada destino de la allowlist mediante SELECT; ausencia de capacidad se informa sin DDL automático.

## D-14 — Continuidad independiente con incidencias conservadas

Añadir ContinuarPendientesSeguros, distinto de ReanudarLote legacy. Exige controles independientes íntegros, autorización, lote pausado/no terminal, revisión y observación concordantes, creación acreditada para cada ámbito elegible y exclusión actual de escritores. Clasificar diario V2 completo, identidad y claim de cada incierto; conteos de eventos, ID no nulo o antigüedad no bastan. Conservar las barreras de reserva de cada recurso y el estado incierto de los apartados. Antecedente histórico no explicado no se transforma en prueba; sólo avanzar ámbitos cuya independencia resulte acreditada.

La mutación levanta únicamente pausa, revisión y evento versionado bajo CAS del lote, sin consolidar estados a saludables ni tocar archivo/intento/documento. Idempotencia y consulta de resultado evitan reenviar ante acuse perdido. UI y servidor comparten capacidad por recurso; la rama seleccionada tras cierre no añade una prohibición global distinta. La coordinación procesa elegibles y excluye confirmados/inciertos, conservando incidencias y respetando nuevas pausas/revisiones. No se declara COMPLETADO el lote por esta operación.

## D-15 — Restauración textual del documento existente

RestaurarMetadatosDocumento carece de writer. Sólo permite nombre técnico del índice, nombre físico del gabinete cuando corresponda al catálogo y listado del inventario, a sus esperados acreditados; nunca texto libre/tablas/rutas o valores elegidos por navegador. Exige identidad/propietario inequívocos, permiso documental, PDF original con lectura estable acreditada y capacidad transaccional de todas las tablas afectadas. Los componentes de streaming que permiten compartir escritura/borrado no son una retención de integridad suficiente. Una transformación del PDF exige una prueba específica, no una equivalencia inventada.

En una conexión/transacción, bloquear lote→raíz→archivo→intento→filas físicas, reautorizar/releer y comparar observación/revisiones/bytes actuales. Actualizaciones parametrizadas con CAS anterior y comparación binaria tras convertir ambos operandos a utf8. Auditar anterior/nuevo en negocio; verificar con el núcleo del comparador en la misma conexión y confirmar el mismo intento/archivo con consolidación A. No anidar conexiones del coordinador actual. Cualquier fallo revierte todo. Codificación no representable, tablas no transaccionales/orígenes diferentes, identidad dudosa o campo ajeno a la allowlist deniegan; no normalizar â/—/- ni modificar originales/huellas.

Corrección D-15,2026-12-10: el codec V2 ya permite RETORNO_OBSERVADO/INCIERTO con referencias documentales. La reparación puede acreditar ese retorno sólo con IDs positivos idénticos a los del resultado incierto, diario completo y las comprobaciones físicas/transaccionales anteriores; no exige que el retorno histórico haya confirmado unos metadatos que aún necesitan reparación. Usa un clasificador y una exclusión NTFS especializados, con núcleo compartido y condiciones conservadas. La continuidad mantiene su requisito anterior de retorno CONFIRMADO. El evento histórico permanece idéntico; la auditoría de restauración acredita la comprobación posterior. Rechazos del diario, referencias, recepción o contexto tienen códigos distintos de CONFLICTO_REVISION; un rechazo invalida la comprobación ofrecida hasta actualizar y revisar el recurso. No concede capacidad por presencia de IDs ni afecta AUTORIZADO sin retorno.

Corrección D-15 de ubicación física,2026-12-10: no existe una columna RUTA_ARCHIVO del inventario equivalente a la propiedad del DTO del escritor, y ruta_documento del índice histórico puede contener caracteres de control. Obtener la ubicación mediante la convención del lector de gabinete: raíz activa única SYSTEM1RUT, nombre de gabinete autorizado, DISC/IDEX del documento poseído e ID positivo; formato PDF contrastado con el catálogo nativo. Leer estas filas por la misma cn/tx después de bloquear inventario→gabinete→índice, sin conexiones legacy anidadas. La ruta construida debe ser canónica y mantener los tamaños nativos de carpeta/ID, acreditados contra sus funciones históricas. No modificar la ruta del índice ni reconstruir nombres de archivo del navegador. Las pruebas de restauración ejecutan también el cargador SQL de ubicación; la prueba física de consola no sustituye permisos/IIS autenticado.

## D-16 — Editor compatible con cierres canónicos

El editor conjunto DOC132 debe admitir reserva legacy cerrada sin inicio y cierre RECUPERAR_PREPARADO_V1 acreditado mediante sus codecs/historiales existentes, con archivo NO_INICIADO, sin efecto/documento y guardas de original. No admitir sólo Estado/Codigo ni aplicar el formato de dos eventos a V2. Elegibilidad por recurso bajo controles independientes; conservar la prohibición legacy sin prueba. La corrección sigue como overlay auditado y no almacena automáticamente.

## D-17 — Aceptación integrada, codecs y retorno

Reutilizar harness .NET, controles/driver/consola/reporteros E2E actuales. Ensayos locales y transaccionales reales diferenciados. La misma entrega debe demostrar continuar un pendiente manteniendo otro incierto, reparar/verificar un documento con cero writer y guardar seleccionado una vez, con carreras, fallos y acuse perdido. Nuevo codec de control/reparación debe ser leído por diagnóstico/recuperación/sufijo causal y retorno compatible; eventos desconocidos mantienen rechazo. Derivar inputs del proyecto, sin fijar1000, y no reutilizar ventanas consumidas o hashes de DLL observados anteriormente. Implantación y datos requieren sus ventanas propias; D-06/D-12 y escritor congelado no se amplían.

Corrección D-13/D-15, corte39: proyectar Unicode explícito desde MySQL para nombres documentales y CAST de índices, porque el controlador histórico decodifica latin1 como ISO-8859-1 en lugar de cp1252. No reparar datos para satisfacer una diferencia aparente de lectura. Mantener comparación exacta/NULL/espacios, CAS, esquema y controles. La lectura real acotada acredita esta discrepancia en9678; la regresión usa el codec instalado y SQL simulado. Ver39-LecturaUnicodeDelIndice.md.

Corte40 D-13/D-15: ofrecer Verificar intento en el panel coincidente sólo con identidad/revisiones y acción vigentes. En una verificación, tras acreditar retorno durable y objetivo, admitir listado ya coincidente antes de intención; registrar intención/resultado actuales, aplicar no-op documental y conservar la exigencia del resultado durable para reconciliar. No crear evidencia histórica, omitir el diario ni habilitar almacenamiento nuevo por un nombre coincidente. Mantener Unicode en el SELECT de asignación, filtros, locks y CAS. Ver40-VerificacionVisibleYListadoCoincidente.md.

Corte41 D-14: presentar y enfocar una sola vez continuidad antes de editores/listas, tanto al consultar como tras la consulta posterior al levantamiento explícito. Conservar selección y propuestas; ofrecer almacenamiento individual con capacidad y acción vigentes usando el handler fase existente, sin almacenar automáticamente ni ampliar el alcance de la pausa. Ver41-ContinuidadVisibleDelArchivoSeleccionado.md.

Corte42 D-14: la coordinación global debe obtener del servidor la capacidad del siguiente candidato recibido antes de cada fase, incorporarla al selector con revisión de raíces y renovarla después de lecturas integrales/focales. La consulta consume el presupuesto existente, conserva el ámbito por ID y omite sólo candidatos excluidos por servidor o decisión explícita del usuario. El contexto local de lectura lleva los IDs apartados sin ampliar HTTP. Mantener guardas de accionesRecurso, permisos, escritor, pausa, caducidad, revisiones y acuses. Ver42-ContinuidadDelCoordinadorGlobal.md.
