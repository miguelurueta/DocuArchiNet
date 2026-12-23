<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16 -->
## Context

DOC-136 — Recuperación controlada de importación de carpetas en las siete fases.

Estado vigente: implementación del alcance actual verificada localmente; revisión documental final pendiente. Los apartados de planificación y cortes fechados conservan su carácter histórico. Perfil tecnológico: legacy-webforms-vb. Impacto: cross_cutting. Fuente funcional íntegra: specs/recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases/jira-context.md. El prompt de Jira corresponde a este DOC, no ordena crear otra incidencia.

El lote 85/archivo 14972/intento 27374 es evidencia histórica de recepción incierta, no un fixture modificable. La inspección local encontró recepción INCIERTO, efecto NO_INICIADO, bytes_recibidos y staging_ref vacíos y ausencia de la carpeta temporal. Los permisos actuales de IIS y el espacio actual no prueban las condiciones del 15 de diciembre.

## Goals / Non-Goals

Recuperar resultados ya confirmados, ofrecer acciones verificables por fase y conservar una resolución asistida cuando falte evidencia. No se promete que toda incertidumbre pueda resolverse automáticamente. No se modifica almacenamiento definitivo, configuración global ni importación SII.

## Decisions

### D-01 — Frontera y compatibilidad

El cambio se limita a importación de carpetas de Gestión Documental, con ASP.NET Web Forms, VB.NET, ASMX/ASHX y JavaScript existente. ClassAlmacenamiento.vb, Web.config, conexiones globales, controles compartidos, SII y DOC-135 quedan fuera de edición.

Evidencia del comportamiento actual: `generic_control/ImportacionCarpetasUpload.ashx.vb:ProcessRequest; WebService/WebServiceImportacionCarpetas.asmx.vb:EjecutarEntradaOperativaNucleo`. Resultado exigido: RQ-01.

### D-02 — Preparación y recuperación de selección

Conservar la continuación segmentada en la misma ventana y la consulta de preparación persistida. Después de recargar, comunicar cuándo se necesita una nueva revisión y reseleccionar originales; no fingir reanudación del inventario local perdido. Una preparación sellada con lote lleva al lote existente.

Evidencia del comportamiento actual: `js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js:crear; js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:consultar-preparacion; Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb:Consultar`. Resultado exigido: RQ-02.

### D-03 — Confirmación sobre el mismo plan

La consulta positiva recupera el lote. Para una respuesta negativa se obtendrá una decisión consistente bajo la misma serialización por plan que ConfirmarPlan: reintentar el mismo plan revisable con revisión/huella verificadas, preparar una nueva revisión si está vencido sin lote, o mantener diagnóstico si no hay prueba suficiente. confirmada=false aislado no autoriza un reinicio. No crear un segundo lote.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb:Confirmar; Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb:ConsultarConfirmacion; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb:ConfirmarPlan`. Resultado exigido: RQ-03.

### D-04 — Clasificación y exclusión de recepción

Separar estado de recepción y efecto documental. Clasificar completo verificable, parcial, ausente, escritor activo, rechazo conocido y evidencia insuficiente. Una comprobación negativa exige exclusión física y validación fresca de intento/token/revisiones; nunca depende de edad o timeout. El nuevo receptor comprobará la vigencia de su reclamación dentro de la exclusión y antes de escribir. No esperar una exclusión física reteniendo una transacción de base de datos.

Evidencia del comportamiento actual: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb:Recibir,BloquearLote; Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb:Recibir; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb:ReservarIntento`. Resultado exigido: RQ-04.

### D-05 — Confirmación de recepción comprobada

Conectar la verificación de recepción a un endpoint específico reutilizando las validaciones de ReconciliarRecepcion y ConfirmarRecepcion. El servidor obtiene la identidad del intento, sin pedir token privado al navegador. Confirmar un completo exige contenido, bytes, formato y pertenencia; un commit previo con respuesta perdida devuelve el resultado existente.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb:ReconciliarRecepcion; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb:ConfirmarRecepcion; js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:accionesRecurso`. Resultado exigido: RQ-05.

### D-06 — Cierre de recepción sin efectos y reenvío separado

Cerrar solo una recepción acreditada sin completo confirmado, sin invocación documental y sin escritor capaz de continuar. La exclusión y el control de reclamación de D-04 deben mantenerse hasta el commit del cierre. Persistir auditoría y resultado idempotente, finalizar el intento anterior y liberar su referencia. Conservar parciales como evidencia y no reenviar por cerrar. La interfaz permite reselección de un rechazo conocido elegible, sin convertir el tipo de rechazo en permiso universal. Los históricos sin prueba del protocolo permanecen asistidos.

Evidencia del comportamiento actual: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb:RegistrarFalloRecepcion,ValidarReservaRecepcion; js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:validarReseleccion,enviar; js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js:recibir`. Resultado exigido: RQ-06.

### D-07 — Creación con evidencia suficiente

Reutilizar RetomarCreacion exclusivamente para una reserva sin inicio acreditado y ReconciliarIntento para una creación incierta con identidad verificable. Conservar el expediente confirmado. Si no quedaron IDs suficientes o la invocación sigue indeterminada, mostrar la causa y las referencias para resolución asistida; no crear otro expediente ni buscar por nombre para declarar equivalencia.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reanudacion.vb:RetomarCreacion; Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reconciliacion.vb:PuedeReconciliar; Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorExpedienteImportacion.vb:Crear`. Resultado exigido: RQ-07.

### D-08 — Reevaluación de índices rechazados

Agregar una reevaluación explícita para el rechazo conocido VALORES_INCOMPATIBLES, con recepción confirmada, expediente vigente, sin valores efectivos fijados y sin historia de inicio documental. Resolver las reglas del snapshot fuera de la transacción; persistir éxito o nuevo rechazo mediante comparación de revisiones y auditoría idempotente. El éxito fija valores y deja NO_INICIADO; no almacena. No habilitar edición genérica de campos ni cambiar el perfil confirmado.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb:MaterializarArchivo; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Valores.vb:PersistirValoresArchivo; Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb:MotivoBloqueo`. Resultado exigido: RQ-08.

### D-09 — Recuperación documental por fase V2

Reutilizar las capacidades actuales y distinguir reserva sin inicio, PREPARADO, AUTORIZADO sin retorno, RETORNO_OBSERVADO e INCIERTO con identidad. Ampliar la consulta de capacidades y el cliente para confirmar un retorno observado cuando lo acredita RecuperarDocumentoV2; no pasar ese resultado por la rama de cierre PREPARADO. AUTORIZADO sin retorno conserva diagnóstico y bloqueo. La restauración de metadatos mantiene su alcance actual y no reemplaza un PDF.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb:RecuperarDocumentoV2; Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionPreparado.vb:ConsultarRecuperacionDocumentoV2; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionV2.vb:ClasificarRecuperacionV2`. Resultado exigido: RQ-09.

### D-10 — Cierre integral y respuesta perdida

Conservar VerificarCerrarLote y ConsultarResultadoCierreLote, sus límites y auditoría. El cierre se ofrece solo cuando no hay intentos activos y los documentos son verificables. Una respuesta perdida se consulta por la misma clave; si no existe cierre confirmado, se refresca antes de otra decisión. No convertir recursos pendientes en completados para cerrar.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioCierreLoteImportacion.vb:VerificarCerrar,ConsultarResultado; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CierreLote.vb:VerificarCerrarLote; js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:consultar-resultado-cierre-lote`. Resultado exigido: RQ-10.

### D-11 — Diagnóstico técnico original y mensaje público

Conservar la excepción original en la cadena interna y registrar tipo, HResult/código nativo permitido, punto de fallo y correlación en un canal privado del módulo. Distinguir directorio, apertura, escritura, validación, renombrado y checkpoint. El canal no depende de que exista un listener de Trace y su fallo no cambia el negocio. La UI recibe código, significado y referencia, sin rutas privadas, SQL ni credenciales. La evidencia pública histórica no se reescribe.

Evidencia del comportamiento actual: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb:Recibir,NoDisponible; Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb:DiagnosticoOperacionImportacion.RegistrarTecnico; Services/ProduccionDocumental/ImportacionCarpetas/DiagnosticoOperacionImportacion.Persistencia.vb:Captura`. Resultado exigido: RQ-11.

### D-12 — Acciones y consentimiento en la interfaz

Las acciones se calculan con el estado de la fase, las capacidades devueltas y revisiones actuales, no con una lista global de botones. Consultar, verificar, cerrar, reenviar y continuar son decisiones diferentes. Bloquear doble envío mientras se espera respuesta; después de recargar se consultan referencias, nunca una cola ejecutable. Mantener accesibilidad, foco y diseño responsive del modal existente.

Evidencia del comportamiento actual: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:accionesRecurso,bloqueoFlujo,consultar; js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js:diagnosticoBloqueo; js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js:crear`. Resultado exigido: RQ-12.

### D-13 — Continuidad independiente sin ocultar fallos

Reutilizar ConsultarContinuidadSegura y ContinuarPendientesSeguros únicamente en los estados ya acreditados por el servidor. Continuar otros recursos conserva sin resolver el recurso afectado y respeta la exclusión de escritores. Una recepción incierta no se declara recuperada porque otros documentos avanzan. Reanudar una pausa no procesa por sí mismo una cola.

Evidencia del comportamiento actual: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioContinuidadSeguraImportacion.vb:Consultar,Continuar; Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.ReanudacionLote.vb:ReanudarLote; js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:crearCoordinacion`. Resultado exigido: RQ-13.

### D-14 — Pruebas por estado y nivel de evidencia

Separar pruebas unitarias, integración con almacenamiento/SQL aislados, navegador simulado y E2E autenticada. Probar cortes antes/después de escribir/commit, concurrencia, respuesta perdida, recarga y denegaciones. Las 87 pruebas simuladas y siete comprobaciones anteriores son línea base, no aceptación de código nuevo. E2E real solo con ambiente y cuenta autorizados; el cierre exige evidencia real, no un PASS ficticio.

Evidencia del comportamiento actual: `tests/doc111-importacion-carpetas-client.test.cjs; tests/doc120-preparacion-segmentada.test.cjs; tests/doc120-retomar-creacion.test.cjs; tests/doc120-recuperacion-interfaz.test.cjs; tests/doc133-recuperacion-browser.test.cjs; tests/doc133-cierre-lote-browser.test.cjs`. Resultado exigido: RQ-14.

### D-15 — Despliegue, documentación y reversión

Publicar cliente, endpoints y receptor con control de reclamación como un conjunto compatible. El drenaje de solicitudes antiguas y la identificación del protocolo son condiciones de recuperación negativa, no un timeout implícito. No ejecutar despliegue sin autorización. Actualizar el flujo final desde el código y documentar rollback que preserve intentos/evidencia; si el runtime anterior no comprende nuevas transiciones, no usarlo para procesarlas.

Evidencia del comportamiento actual: `GestionDocumental-Docuarchi.net.vbproj; Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb:Recibir; Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/prompt-recuperacion-integral-importacion-carpetas-20261221.md`. Resultado exigido: RQ-15.

### D-16 — Persistencia acotada y auditoría idempotente

Reutilizar ra_integracion_plan, lote, raiz, archivo, intento, evento y diagnostico. Las recuperaciones escriben mediante repositorio, parámetros y transacciones cortas; comparan contexto, intento/token y revisiones. Un resultado ya persistido se devuelve por clave y recurso; una clave reutilizada con otra decisión se rechaza. No se requiere DDL ni tablas de respaldo en este diseño; no usar funciones JSON o sintaxis de versiones nuevas de MySQL.

Evidencia del comportamiento actual: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb:Operar,ConfirmarRecepcion,RegistrarFalloRecepcion; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionPreparado.vb; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Diagnostico.vb`. Resultado exigido: RQ-16.

## Contratos y límites

Los contratos de esta sección son propuestos para DOC-136; no existen todavía salvo los métodos identificados como actuales. Se conserva RespuestaPerfilImportacion y su mapeo HTTP.

- Consulta de recepción propuesta: ConsultarRecuperacionRecepcion, con loteId, archivoId e intentoId opcional; obtiene contexto/intento en servidor. Devuelve revisiones observadas, clasificación, acciones elegibles y motivo. No recibe tokens privados ni rutas.
- Recuperación propuesta: RecuperarRecepcion con loteId, archivoId, intentoId, revisionLoteEsperada, revisionArchivoEsperada, claveOperacion y acción explícita VERIFICAR o CERRAR_SIN_EFECTOS. Reautoriza y reclasifica bajo exclusión; una capacidad consultada no es una autorización persistente.
- Resultado propuesto: ConsultarResultadoRecuperacionRecepcion con loteId, archivoId y claveOperacion. Permite resolver un commit sin respuesta y nunca vuelve al escritor.
- Ampliación aditiva propuesta de ConsultaConfirmacionImportacionResultado: acción disponible y motivo; revisión/huella del plan solo cuando el servidor permite reintentar el mismo plan. Clientes anteriores continúan leyendo los campos actuales.
- Reevaluación propuesta: ReevaluarValoresArchivo con loteId, archivoId, revisiones esperadas y claveOperacion. Conserva el snapshot; no convierte otros rechazos ni amplía campos editables.
- Consulta V2 actual: agregar capacidad de confirmación de retorno además de cierreDisponible; RecuperarDocumentoV2 conserva los resultados discriminados cierreSinInvocacion/documentoConfirmado.

Las operaciones mutadoras devuelven referencias y estados, nunca datos de conexión ni mensajes técnicos sin filtrar. Se preservan los códigos HTTP existentes; cualquier código nuevo debe incluir catálogo, significado público, mapeo HTTP y prueba.

## Orden de exclusión de recepción

1. Resolver autoridad y referencia del intento sin retener una transacción mientras se espera un lock físico.
2. Adquirir la guardia física del lote/archivo con rutas canónicas y sin enlaces. Todos los nuevos receptores usan la misma guardia.
3. Con la guardia retenida, releer la reclamación en una transacción corta y validar intento activo, token interno, revisión y protocolo. El receptor esperando una reclamación cerrada no puede comenzar su escritura.
4. Verificar completo/parcial/ausencia bajo la guardia. Para confirmación positiva se exige contenido íntegro; para cierre negativo se exige además la prueba del protocolo cooperante y ausencia de inicio documental.
5. Persistir confirmación o cierre con auditoría y comparación de revisiones; soltar la guardia después de confirmar o revertir. Una petición repetida recupera el resultado por clave.
6. No aplicar cierre negativo a intentos anteriores sin evidencia compatible. El despliegue debe drenar receptores antiguos; un lapso de tiempo no sustituye esa prueba.

## Persistencia y compatibilidad

Se reutilizan tablas ra_integracion_plan, ra_integracion_lote, ra_integracion_raiz, ra_integracion_archivo, ra_integracion_intento, ra_integracion_evento y ra_integracion_diagnostico. Los hitos versionados y resultados de recuperación se registran en la auditoría existente; no se añade DDL ni un campo ficticio lote_id a ra_integracion_archivo, cuya pertenencia se resuelve por raíz. No hay funciones JSON SQL ni sintaxis ajena al MySQL instalado. Los lectores actuales no deben reinterpretar evidencia documental como evidencia de recepción.

## Risks / Trade-offs

- Los intentos históricos pueden quedar en resolución asistida; no se falsea su recuperabilidad.
- Una nueva revisión de preparación no representa continuación del inventario local perdido.
- El proveedor de índices puede seguir devolviendo datos inválidos; una reevaluación vuelve a rechazar sin efectos documentales.
- Un bloqueo físico, falta de permiso o fallo de diagnóstico debe producir una explicación, no una liberación implícita.
- El estado AUTORIZADO sin retorno del almacenamiento mantiene incertidumbre; este DOC no modifica el escritor para deducir resultados.

## Migration Plan

Integrar por grupos de tasks.md; primero contratos/diagnóstico y recepción, luego las otras fases. El paquete debe contener servidor y cliente compatibles. El caso real solo se consulta; la aceptación usa fixtures aislados y E2E autorizada. Rollback conserva filas, auditoría y archivos; nunca borra un intento para permitir reejecución.

## Decisiones operativas

No hay una decisión funcional abierta que requiera inventar un comportamiento. La cuenta y el ambiente de E2E local fueron autorizados por el usuario: LUZ.AGUILERA/141, empresa2/nivel223. El caso88 acredita seis recuperaciones de acuse y cierre normal COMPLETADO con capturas nativas; la recuperación especial de cierre no aplica a ese estado. La evidencia y sus límites se registran en05-PruebasEvidencia.md y06-MatrizRecuperacion.md. No se ha autorizado despliegue ni modificación del lote histórico.

## Archivos de verificación propuestos

Los nombres siguientes son entregables futuros del plan, no archivos existentes ni evidencia ejecutada: tools/e2e/labs/doc136-importacion/verify-contratos.ps1, verify-diagnostico.ps1, verify-recepcion.ps1, verify-confirmacion.ps1, verify-indices.ps1, verify-documento.ps1 y verify-matriz.ps1; tests/doc136-recuperacion.browser.test.cjs y tests/doc136-indices.browser.test.cjs; tools/e2e/scripts/package-doc136-recuperacion.cjs y run-doc136-recuperacion.cjs. Se reutiliza la infraestructura de compilación/pruebas y los fixtures del repositorio; no se agrega un framework global ni se conectan las pruebas aisladas a las cuentas reales.

## Actualización implementada: consulta de creación — 2026-12-22

ConsultarRecuperacionCreacion es una lectura explícita del coordinador de reconciliación. Recibe loteId, raizId e intentoId y reusa ValidarVistaReconciliacion, contexto, destino y autorización vigentes. No invoca creador, verificador ni checkpoint. Publica referencias y revisiones; ConfirmacionReconciliacionPersistida permite CONSULTAR_LOTE, PuedeReconciliar permite VERIFICAR y la reserva estructural sin inicio solicita actualizar la página para comprobar el predicado auditado de RetomarCreacion. Sin evidencia suficiente devuelve ASISTIDA. No modifica la reclamación ni concede retomabilidad por edad o por una reserva meramente estructural.

EstadoLoteImportacionResultado anuncia recuperacionCreacionVersion=1. El cliente nuevo consulta esta capacidad y vincula la respuesta al lote, carpeta, intento y revisiones de la página; la verificación de creación incierta requiere identidad observada. Un servidor anterior conserva sus acciones sin recibir el RPC nuevo. RetomarCreacion mantiene su predicado y reclamación anteriores; se muestran referencias de resolución asistida sin crear otro expediente. Los cierres asistidos históricos 5.8–5.21 quedan aplazados por decisión del usuario.

## Reevaluación de índices implementada — tareas 9.1–9.6

El coordinador de materialización expone ConsultarReevaluacionValoresArchivo, ReevaluarValoresArchivo y ConsultarResultadoReevaluacionValoresArchivo. La consulta mantiene autoridad por usuario, ámbito y destino; solo admite VALORES_INCOMPATIBLES, recepción confirmada, expediente válido, ausencia de intento activo y ausencia de historia ALMACENAR. No amplía la corrección manual de índices. El cálculo reutiliza MaterializarValoresArchivo sobre una copia de cálculo; los estados persistidos y valores del plan siguen intactos hasta comparar revisiones en el repositorio. Se consultan solo las dependencias diferidas y se preservan valores confirmados en el plan.

PersistirValoresArchivo conserva su firma y comportamiento ordinarios. El núcleo privado admite el rechazo de valores únicamente desde GuardarReevaluacionValores con la evidencia y revisiones comprobadas. La actualización y ra_integracion_evento se confirman en la misma transacción; no hay DDL de producción. El registro liga petición, contexto, snapshot y revisiones anteriores/nuevas; el lector comprueba también código y ausencia de intento en el evento. La repetición ya confirmada se devuelve antes de consultar el proveedor. Dos consultas de proveedor concurrentes previas al checkpoint no se convierten en efectos documentales: las revisiones y la clave serializan el resultado persistido.

El lote anuncia reevaluacionValoresVersion=1. El cliente ofrece una revisión de elegibilidad y requiere consentimiento separado para reevaluar. Conserva únicamente loteId, archivoId y claveOperacion en DOC136_VALORES_ por ámbito; una respuesta perdida se consulta, sin replay ni almacenamiento. La versión anterior del servidor no recibe estos RPC. El rechazo nuevo conserva PDF y expediente; el éxito permite solicitar almacenamiento posteriormente.

## Almacenamiento V2 y cierre verificados — tareas 10–11, 2026-12-22

ConsultarRecuperacionDocumentoV2 añade capacidadVersion=1 y confirmacionDisponible. Conserva cierreDisponible para PREPARADO; solo RETORNO_OBSERVADO clasificado con creación acreditada permite solicitar la confirmación existente. AUTORIZADO sin retorno no ofrece ninguna de las dos operaciones. La consulta comprueba contexto, autoridad e historial antes de exigir revisiones de un intento aún activo; un resultado auditado positivo se representa como DOCUMENTO_YA_CONFIRMADO, uno negativo como INTENTO_CERRADO. Consultar no comprueba físicamente el original ni adquiere la guardia; RecuperarDocumento conserva esas comprobaciones y el checkpoint existentes. No se modifica el escritor.

El cliente valida la extensión completa o acepta el contrato anterior de diez campos, sin habilitar confirmación nueva. Distingue documento confirmado y cierre sin invocación antes de actualizar la pantalla. La confirmación positiva conserva solo lote, archivo, intento y revisiones observadas en DOC136_DOCUMENTO_ por ámbito. Si se pierde la respuesta o falla la lectura posterior al acuse, consulta el mismo intento; no reproduce una mutación. Una capacidad contradictoria o la imposibilidad de conservar referencias impiden enviar la confirmación. Los mensajes y las acciones usan el modal existente a 390 y 1280 píxeles.

El bloque 11 reutiliza la implementación existente, sin cambiar lógica de cierre o continuidad. VerificarCerrarLote conserva autorización, integridad, límite de 10000 archivos/128 raíces/300 segundos, CAS y evento conjunto. ConsultarResultadoCierreLote usa la misma clave. ServicioContinuidadSeguraImportacion exige observación vigente y exclusiones actuales, levanta únicamente la pausa y conserva los pendientes excluidos; almacenar requiere otra solicitud explícita. Se verifican los casos nativos y del navegador sintético. La matriz SQL completa y la E2E autenticada siguen abiertas; históricos 5.8–5.21 continúan aplazados.

## Decisión de alcance — 2026-12-23

El usuario aclara que los intentos anteriores de importación de carpetas corresponden a pruebas y que no existe una necesidad de recuperar importaciones históricas de producción en este cambio. Por esa razón se cancela, en lugar de aplazar, la ampliación de resolución asistida histórica 5.8–5.21. Sus catorce tareas se conservan como decisiones canceladas, fuera del listado ejecutable y de los criterios de cierre de DOC-136; no se marcan como implementadas.

La recuperación del flujo actual y sus validaciones se mantienen. También se conservan los diagnósticos, las comprobaciones que rechazan evidencia insuficiente y las pruebas ya ejecutadas. La decisión no elimina lotes, intentos, archivos ni auditoría, y no cambia código de producto. La matriz SQL integral, E2E autenticada y validación de despliegue/cierre pendientes se refieren al alcance vigente, sin exigir un cierre de intentos históricos.
