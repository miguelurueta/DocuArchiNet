<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10 -->
# DOC-132 — Diseño de nombre del listado documental

## Contexto y alcance

Inspección del repositorio principal sobre 58834545. Perfil legacy-webforms-vb/.NET 4.6.1/MySQL 5.1. Única columna documental transformada: registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO. No cambiar workflow/ClassAlmacenamiento.vb, firmas legacy, bytes/rutas/nombres originales, índices de gabinete, NOMBRETITULAR, ra_cert_indice_expediente.segundo_nombre, permisos o política de integridad. Sin configuración, recorrido y huellas históricos exactos. No se requiere que el gabinete tenga NOMBRE.

La publicación del prompt no era implementación. La implementación local continúa sobre 9757ed07; la evidencia vigente está en doc132-implementacion-local-20261202.md. Se ejecutaron compilación, pruebas nativas y cliente/Chromium con dobles, sin DDL, despliegue, login ni consultas reales. El contexto Jira se conserva íntegro como fuente histórica.

## PRECONDICIONES DE RUTAS

Inventario actualizado a la implementación local. Los cinco archivos VB nuevos están registrados en el vbproj y el harness; los casos C# nuevos están registrados en sus runners existentes. Los parciales conservan las dependencias de su clase y no duplican el escritor.

| Estado | Ruta exacta | Responsabilidad y consumidores |
| --- | --- | --- |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb` | ConfiguracionPerfilImportacion; contrato opcional del perfil |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionInterfaces.vb` | Puertos de capacidad del nombre para ensayo administrativo y preparación operativa; mantener permisos separados |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionJson.vb` | Escribir/Leer/Huella/HuellaPlan; compatibilidad ASCII y forma cerrada |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ValidadorPerfilImportacion.vb` | Validación estructural al guardar/publicar |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb` | Extracción histórica SEGMENTO; preservar semántica |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb` | Ensayar/publicar y proyección del resultado |
| Existente | `DTOs/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionDtos.vb` | Ensayo de perfil; proyección aditiva |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlPerfilImportacionRepository.vb` | configuracion_doc y snapshots; no DDL |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb` | ValoresElementoImportacion y proyección interna de archivo |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb` | Resultado por archivo y política de integridad |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb` | Mismo resultado en preparación por partes |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/PlanSegmentadoImportacionJson.vb` | Fragmentos ELEMENTOS y hash |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb` | Persistencia y referencias segmentadas |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.PlanSegmentado.vb` | Reconstrucción y validación de partes existentes |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb` | Confirmación: vínculo plan/raíz/archivo; ValoresPlan copia solo lista |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ControlFocal.vb` | Patrón de prueba por recurso y lectura LIMIT 2 con índice existente |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb` | Copias JSON y NombreEfectivo; objetivo interno separado |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/ControlArchivoIndependienteImportacion.vb` | Pruebas focales históricas y preimágenes intactas |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb` | Reserva y recuperación de objetivo sellado |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDocumentoImportacion.vb` | Composición actual V2 y puertos privados |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb` | Ruta V1, observación previa y verificación final |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb` | Retorno durable antes del comprobador/checkpoint |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PersistenciaDocumentoV2Importacion.vb` | Puertos tipados; no fallback V1 |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Documento.vb` | Checkpoint V1 |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb` | Acuses después de commit y diario V2 |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb` | Recuperación explícita por intento/revisión |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionV2.vb` | Lectura y persistencia de recuperación |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RecuperacionV2.vb` | Verificación durante recuperación |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionReconciliacionImportacion.vb` | Guardia de estabilidad de orígenes, no equivalencia física |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb` | LeerAlmacenamiento SELECT; separar esperados por fase |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/VerificadorReconciliacionImportacion.vb` | Verificación física final; no reparaciones en lectura |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reconciliacion.vb` | Conservar operación explícita e idempotencia |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Consolidacion.vb` | No completar con asignación sin acreditar |
| Existente | `js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js` | Modo, posiciones desde 1, quitar extensión y ensayo escapado |
| Existente | `js/gestion/ImportacionCarpetas/PerfilImportacionEditor.css` | Solo si hacen falta estados/foco para nuevos controles |
| Existente | `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js` | Nombre previsto por archivo antes de confirmar |
| Existente | `GestionDocumental-Docuarchi.net.vbproj` | Registrar cada archivo VB nuevo explícitamente |
| Existente | `workflow/ClassAlmacenamiento.vb` | Referencia protegida: cero cambios |
| Existente | `Gestion/ClassGaProducionDocumental.vb` | Consumidor RA: SEGUNDO_NOMBRE_DOCUMENTO AS NOMBRE; cero cambios previstos |
| Existente | `Docuarchi/WebFormDaDescarga.aspx.vb` | Consumidor de nombre técnico/bytes; caracterizar sin cambiar su lógica |
| Existente | `tests/doc110-perfil-importacion-behavior.test.cjs` | Harness .NET real con dobles, ampliable sin segundo ejecutor |
| Existente | `tests/PerfilImportacionBehaviorTestRunner.cs` | Registro de pruebas de comportamiento nuevas |
| Existente | `tests/ImportacionCarpetasBehaviorTests.cs` | DocumentVerificationCases y escenarios de almacenamiento |
| Existente | `tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs` | Convivencia DOC130 |
| Existente | `tests/ImportacionCarpetasPreparacionSegmentadaBehaviorTests.cs` | Persistencia y transporte segmentado |
| Existente | `tests/ImportacionCarpetasRecuperacionV2BehaviorTests.cs` | Interrupciones y reconocimiento posterior |
| Existente | `tests/ImportacionCarpetasPerdidaAcuseV2BehaviorTests.cs` | Acuse perdido sin segunda invocación |
| Existente | `tests/doc110-perfil-importacion-editor.test.cjs` | Controles y serialización de editor |
| Existente | `tests/doc130-correccion-nombre.test.cjs` | Chromium controlado con UI DOC130 |
| Existente | `tests/doc131-diagnostico-persistente.test.cjs` | Regresión de consulta de historial y acuse perdido |
| Existente | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs` | Runner real existente; extensión acotada, nueva autorización |
| Existente | `tools/e2e/tests/doc111-importacion-carpetas.spec.cjs` | Composición de recorrido real existente |
| Existente | `tools/e2e/tests/support/doc111-importacion-carpetas.cjs` | Driver y controles de pertenencia |
| Existente | `tools/e2e/tests/support/doc117-almacenamiento.cjs` | Control físico por IDs; separar nombre técnico/listado |
| Existente | `tools/e2e/tests/support/doc130-correccion-nombre.cjs` | Precedencia y único escritor; conservar contrato anterior |
| Existente | `tools/e2e/tests/support/doc131-diagnostico.cjs` | Historia durable; no es prueba de la asignación nueva |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/NombreListadoDocumentalImportacion.vb` | Configuración, objetivo sellado e intención/acuse propios, opcionales |
| Existente | `Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorNombreListadoDocumental.vb` | Composición pura compartida por ensayo y preparación |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AsignacionNombreListadoImportacion.vb` | Coordinación de intención/DA/acuse en la misma importación |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.NombreListado.vb` | Capacidad del destino y UPDATE condicional DA con transacción propia |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.NombreListado.vb` | Objetivo/intención/acuse en ra_integracion_evento, lecturas por recurso |
| Existente | `tests/ImportacionCarpetasNombreListadoBehaviorTests.cs` | Casos nuevos ejecutados por harness DOC110 existente |
| Existente | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.Legacy.vb` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consolidacion.vb` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Control.vb` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Reconciliacion.vb` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionDocumentoV2Importacion.vb` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/ImportacionCarpetasAdaptadorV2BehaviorTests.cs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/ImportacionCarpetasPersistenciaV2BehaviorTests.cs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/ImportacionCarpetasStagingV2BehaviorTests.cs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/PerfilImportacionServiceBehaviorTests.cs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/doc117-known-document.test.cjs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/doc120-segmentada-browser.test.cjs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/document-streaming.test.cjs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/ImportacionCarpetasNombreListadoConsumerTests.cs` | Frontera reutilizada/registrada en implementación y pruebas locales |
| Existente | `tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc132-compatibilidad.json` | Captura canónica histórica antes de modificar producto |
| Existente | `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-implementacion-local-20261202.md` | Evidencia local y límites de aceptación real |
| Existente | `tools/e2e/tests/support/doc132-nombre-listado.cjs` | Ventana DOC132 sobre orquestadores y controles DOC111/114/117/130/131 |
| Existente | `tests/doc132-e2e-reuse.test.cjs` | Protocolos sin red del selector, preflight y recuperación del acuse |
| Existente | `tools/e2e/tests/doc114-plan-serialization.test.cjs` | Equivalencia null/omisión de los campos opcionales sin ocultar cambios reales |
| Existente | `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-ventana-autorizada-20261202.md` | Autorización actual, activación y límites de la corrida propia |

## Decisiones

### D-01 — Configuración opcional y compatible

NombreListadoDocumental se omite cuando no existe; modo COMPLETO o SEGMENTOS, separador literal, posiciones únicas 0..127 y QuitarExtension false en una configuración nueva. No es un índice ni un indicador global. Origen contractual: RQ-01. Evidencia: Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb; Services/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionJson.vb.

### D-02 — Composición pura desde el original

Separar última extensión, dividir sin eliminar vacíos, seleccionar en orden original, unir con el mismo separador y anexar la extensión una vez si corresponde. Validar estructura y resultado en servidor; ensayo y preparación comparten resolvedor. Origen contractual: RQ-02. Evidencia: Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb.

### D-03 — Objetivo sellado y acceso por archivo

El resultado opcional por archivo pertenece al plan y sus fragmentos; al confirmar se fija una prueba independiente por IDs en el diario existente. Reserva y recuperación leen esa prueba acotada, sin recalcular proveedores ni reconstruir el plan por cada archivo. Origen contractual: RQ-03. Evidencia: Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ControlFocal.vb.

### D-04 — Nombres independientes

Solo cambia registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO. NombreEfectivo, salida.NombreArchivo, gabinete, índice, formato, copia y bytes conservan la función DOC130. El nombre del listado siempre parte de NombreOriginal. Origen contractual: RQ-04. Evidencia: Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb; Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb.

### D-05 — Intención y asignación idempotente en DA

Tras acreditar retorno y relaciones se registra intención durable ligada al intento. La operación DA bloquea por IDs, reautoriza, compara exactamente anterior/objetivo y actualiza una columna con parámetros. RA y DA tienen commits separados y reconocimiento posterior por evidencia. Origen contractual: RQ-05. Evidencia: Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb.

### D-06 — Verificación y recuperación explícitas

Verificar retorno original antes de asignar y objetivo antes de confirmar. Recuperar únicamente la fase del mismo documento: ningún escritor adicional. V1 exige observación durable propia antes de asignar; si falta capacidad se rechaza antes del escritor, conservando V1 histórico. Origen contractual: RQ-06. Evidencia: Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb; Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb.

### D-07 — Capacidad y origen comprobados

Acreditar capacidad real de columna e identidad física DA/RA antes del escritor y revalidar al asignar. GuardiaOrigenRecuperacionV2 solo prueba estabilidad de la sesión; no equivale a correspondencia. Sin prueba compatible se rechaza sin escritura alternativa. Origen contractual: RQ-07. Evidencia: Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionReconciliacionImportacion.vb; Gestion/ClassGaProducionDocumental.vb.

### D-08 — Caracterización y entrega progresiva

Fijar matriz, ejecutar base local y caracterización antes del producto, evidenciar fallos esperados de cada capacidad y comparar después. Reutilizar harness/E2E existentes, mantener escritor idéntico y separar evidencia local de ambiente real autorizado. Origen contractual: RQ-08. Evidencia: tests/doc110-perfil-importacion-behavior.test.cjs; tests/ImportacionCarpetasBehaviorTests.cs; tools/e2e/tests/doc111-importacion-carpetas.spec.cjs.

## D-01 / D-02: contrato y algoritmo

ConfiguracionPerfilImportacion.NombreListadoDocumental será opcional, con NullValueHandling.Ignore y sin instancia por defecto. Su tipo contiene Modo, Separador, Posiciones y QuitarExtension. COMPLETO no admite parámetros de segmentación; SEGMENTOS exige separador de 1..16 caracteres y 1..128 posiciones distintas 0..127. UI muestra 1..128 y convierte una sola vez. QuitarExtension inicia false solo al crear la configuración nueva; ausencia no equivale a configuración COMPLETO.

ResolvedorNombreListadoDocumental recibe únicamente nombre original y configuración. Separa última extensión, conserva los puntos interiores y vacíos del split literal, valida posición/contenido útil, ordena posiciones por aparición y recompone con separador de entrada. No convierte segmentos a números, no recorta texto, no trunca ni sanea caracteres. Agrega la extensión una vez o la omite; sin extensión no la inventa. Las reglas existentes de admisión siguen controlando PDF. Reutilizar validaciones no equivale a cambiar la semántica histórica de Extraccion=SEGMENTO.

Resultado y errores se muestran como texto escapado con archivo/posición identificables. La capacidad del campo documental procede de sus metadatos reales; no se toma del NOMBRE opcional del gabinete. Una incidencia bloquea la unidad según COMPLETO_OBLIGATORIO/EXPEDIENTE/LOTE o PARCIAL_PERMITIDO existentes, sin omitir archivos silenciosamente.

## D-03: transporte y procedencia

ValoresElementoImportacion.NombreListadoDocumental será texto opcional fuera de Valores. Forma parte del resultado y la huella del plan y de los fragmentos ELEMENTOS. Leer/copiar/confirmar conserva y valida el objetivo contra el mismo manifiesto, perfil y archivo. ValoresPlan hoy copia solo la lista de índices: ampliarlo indirectamente perdería este valor.

Durante la confirmación, dentro de su transacción RA, fijar una prueba específica OBJETIVO_NOMBRE_LISTADO_V1 en ra_integracion_evento para cada archivo configurado, ligada a plan/hash/snapshot, clienteRaiz/clienteArchivo y IDs persistidos. Usar el índice de recurso existente y consultas por lote/archivo/acción LIMIT 2; ninguna fila o varias se rechazan. Validar la prueba contra las referencias selladas antes de proyectarla al comando. La confirmación puede recorrer el resultado una vez; almacenamiento/recuperación no reconstruyen el inventario completo por archivo. No modificar documentos/hash de ControlArchivoIndependienteImportacion ya emitidos. Una proyección interna JsonIgnore debe reconstruirse en cada frontera de copias JSON desde la prueba persistida: nunca tratarla como evidencia por sí misma.

La solicitud pública de almacenamiento sigue sin nombre objetivo: ignorar/rechazar inyección conforme al contrato cerrado. No leer otra publicación ni repetir proveedores. La reserva asocia objetivo/hash de prueba al mismo intento mediante documento/evento separado; si no hay configuración no genera eventos ni altera la preimagen histórica de solicitud.

## D-04 / D-05: secuencia durable y escritura delimitada

1. Reautorizar usuario/empresa/nivel/gabinete y acreditar capacidad/origen antes del escritor. Leer objetivo sellado y reservar con su procedencia.
2. Ejecutar una sola vez el escritor existente con NombreEfectivo y copia de trabajo de DOC130. Mantener salida.NombreArchivo como prueba técnica. Acreditar retorno durable con DocumentoId/InventarioId y relaciones originales antes de la fase nueva.
3. Confirmar una intención NOMBRE_LISTADO_INTENCION_V1 en el diario RA ligada al mismo intento/token/hash, objetivo, anterior esperado, origen acreditado y IDs. Bloqueo de lote/intento impide crear intenciones contradictorias. Acuse solo después del commit. Sin ese acuse no escribir en DA; consultar si se perdió la respuesta.
4. En una transacción MySQL DA propia, revalidar autoridad y origen, bloquear la fila documental por los dos IDs y verificar gabinete/expediente/empresa/relaciones. Leer/comparar ordinalmente, incluidos mayúsculas y espacios finales. UPDATE parametrizado solo de SEGUNDO_NOMBRE_DOCUMENTO, por IDs y comparación binaria exacta de anterior. Exigir conteo de filas correcto y comprobar valor dentro del mismo tx. Acreditar tablas/engine y charset para la capacidad; ninguna garantía se apoya en colación tolerante ni CHECK moderno.
5. Si anterior=objetivo, comprobar sin UPDATE. Si ya figura objetivo con la misma intención e identidad y relaciones exactas, reconocer estado satisfecho sin otra escritura; esto no atribuye autoría exclusiva a un cambio externo con el mismo texto. Otro valor produce conflicto y no se sobrescribe.
6. Tras commit DA, registrar NOMBRE_LISTADO_RESULTADO_V1 en RA y ejecutar comprobación final. Fallo o acuse perdido mantiene la fase sin confirmar; jamás compensa ni repite el escritor. RA/DA no forman una transacción distribuida. Los eventos nuevos tienen tipos propios; no cambiar JSON de evidencia V2 anterior ni interpretar toda acción como ResultadoEfectoImportacion.

La operación reside en el parcial PerfilImportacionCatalogAdapter.NombreListado.vb y recibe un comando interno sellado, no nombres libres de HTTP. AsignacionNombreListadoImportacion coordina los puertos privados existentes/ampliados. No modificar el escritor compartido, no añadir otra reserva documental, trigger o segunda orden del navegador. Lecturas de control/comprobación siguen siendo SELECT y nunca reparan.

## D-06: verificación, recuperación y V1

LeerAlmacenamiento conserva fase histórica por defecto. En fase preasignación se acredita nombre técnico del inventario; si ya consta objetivo con intención acreditada se reconoce ese estado sin exigir retroceder al anterior. En fase final, solo segundo_nombre del inventario usa objetivo sellado: nombre_indice y nombre visible del gabinete mantienen NombreEfectivo; siguen verificándose IDs, relaciones, índices, formato, original/hash. El estado original del inventario no acredita la fase nueva completa.

V2 extiende la secuencia después de ObservarRetorno confirmado y antes de RegistrarResultado. RecuperarDocumento usa el mismo intento/revisiones y una acción explícita: con intención sin efecto completa solo asignación; con efecto aplicado y acuse perdido lee/comprueba, reconoce y finaliza; con prueba insuficiente, valor ajeno o permiso revocado no escribe ni declara éxito. Reconciliación/consolidación exigen objetivo confirmado antes de COMPLETADO. Consultar/exportar/detallar nunca completa fases.

V1 actualmente registra su resultado al final, después del comprobador: no tiene la observación previa que necesita la nueva asignación. El checkpoint tipado de IDs/retorno y la transición convencional del archivo/intento a INCIERTO se confirman en una misma transacción RA antes de intención, sin convertir V1 en V2. Esto hace que una muerte tras el commit deje los IDs disponibles para ReconciliarRecurso; publicar solo un evento dejaba una ventana EN_CURSO no recuperable. El cierre normal reconoce ese checkpoint y confirma el mismo intento con CAS. Recuperación explícita reconoce el mismo retorno. La unidad configurada solo se admite si están compuestos esos puertos durables; de lo contrario CAPACIDAD_NO_DISPONIBLE antes del escritor. La implementación debe cubrir V1 configurado y no conformarse con rechazarlo silenciosamente como entrega completa. V1 sin configuración conserva exactamente el camino actual.

## D-07: origen y capacidad

El escritor usa DA y el listado Gestion/ClassGaProducionDocumental.vb usa RA. GuardiaOrigenRecuperacionV2 captura estabilidad de ambos en sesión, no igualdad física. La capacidad nueva reutiliza esa guardia y acredita mediante lecturas de metadatos la identidad del endpoint/base efectiva y de la tabla, además de longitud/charset/engine. En esta entrega solo se habilita cuando la correspondencia del mismo recurso físico es demostrable; alias no demostrados o bases distintas se rechazan antes del escritor. No inferir correspondencia por mismo ID, nombre, prefijo RA/DA o una sola propiedad de conexión. Nunca copiar ni actualizar una base alternativa. Conservar un sello interno de procedencia y revalidarlo, sin publicar cadenas, servidores o credenciales.

Dobles locales cubren orígenes compatibles/incompatibles; ninguna lectura real se ha efectuado. La correspondencia de una instalación requiere su ventana autorizada propia. Si la verificación técnica no permite demostrarla, queda como limitación y no se presenta la capacidad operativa como probada.

Contrato concreto del preflight: el parcial nuevo obtiene, por los puertos de consulta RA/DA existentes, DATABASE(), @@hostname, @@port y @@server_id del endpoint efectivo; contrasta además servidor/puerto/base normalizados del proveedor de conexión en memoria y exige tabla base InnoDB y metadatos compatibles de registro_producion_documental. Solo admite coincidencia de la identidad compuesta y del recurso, no un ID de servidor aislado ni un nombre lógico. Un alias o proxy que no permita acreditar esa igualdad se rechaza de forma conservadora. El sello interno incluye la identidad compuesta y el recurso validado, sin credenciales, y se vuelve a obtener bajo la guardia de sesión antes de la transacción DA. No persistir ni proyectar metadatos de conexión en evidencia pública. Las pruebas deben llamar este mismo código con dobles de consultas/conexión, no reproducir la política dentro del mock.

## D-08: pruebas y entrega

[Matriz y reutilización](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-refinamiento-20261202.md). Antes de producto: matriz, ejecución actual de línea base, fixtures históricos, caracterización observable y fallo esperado de cada unidad nueva. No certificar integración DA/IIS con dobles. La base y caracterización ya se ejecutaron antes del producto. La evidencia local no sustituye la ventana real pendiente.

Ampliar harness DOC110 real y sus casos C#/VB, editor/Chromium controlado y runner DOC111 para E2E futura. Separar esperados del nombre técnico/inventario en controles DOC117/DOC130; no invalidar modos anteriores. Ninguna ventana anterior, cuenta o lote consumido se reutiliza para efectos. No login, reintentos automáticos, DDL, despliegue ni E2E real por este refinamiento.

Rollback de configuración: publicar una nueva versión sin la propiedad solo afecta planes nuevos. Planes existentes conservan objetivo y su fase de recuperación; no borrar pruebas/intenciones ni revertir nombres ya aplicados. Retirar código requiere resolver operaciones configuradas en curso previamente. Sin DDL previsto, no se solicita al usuario crear tablas en esta etapa.

## D-09 — Diagnóstico verificable sin modificar el efecto

Ampliación solicitada el 2026-12-03 para DIAG-IC-01 a DIAG-IC-26. Origen contractual: RQ-09. La matriz de aceptación está en `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/revision-errores-indeterminados-20261203.md`. No se modifica la fuente Jira histórica ni se atribuye este alcance a la entrega original.

Reutilizar `incidencias`, `puntos`, `operacionId`, referencias autorizadas y certeza de DOC131. No añadir endpoints, DTO públicos, DDL, estados, permisos o un ejecutor. Los motivos nuevos pertenecen al catálogo cerrado VB/JS y cada frase explica el fallo y la acción sin SQL, rutas, valores de índices, credenciales ni mensajes libres del escritor. El código principal, valor booleano/Nothing, elegibilidad y transiciones existentes se conservan; el diagnóstico es una observación adicional y no concede reintento o confirmación. La captura conserva su primera causa y puede agregar puntos/motivos posteriores dentro de sus límites. Las denegaciones mantienen el filtro de detalles.

Registrar motivos también en ramas sin excepción: retorno no confirmado/IDs incompletos, comprobación falsa y acuse ausente o incompatible. En reconciliación y lecturas posteriores distinguir fallo de comprobación, checkpoint y refresco, conservando los IDs y cualquier efecto confirmado. Las subcomprobaciones físicas informan campos lógicos de un catálogo cerrado, nunca valores. En originales parciales se permite usar el Campo existente `ARCHIVO:<id autorizado>` para asociar la incidencia a su archivo; se valida su formato y se presenta como referencia, no como nombre o ruta libre.

La clasificación técnica distingue timeout, acceso al sistema de archivos, IO y driver mediante tipos/códigos conocidos. No adivinar una causa interna de una excepción desconocida ni analizar Exception.Message. En el repositorio se observa la fase y el número permitido del driver antes de traducir el error, manteniendo su traducción pública. Fallo durante commit conserva incertidumbre: ninguna excepción demuestra rollback.

Separar el observador de captura del canal de traza técnica existente. Si falla guardar un diagnóstico, instalar la captura o registrar un fallo de recepción, la traza independiente recibe operación, fase/punto y categoría/código técnico permitido. No consulta negocio, no vuelve al repositorio caído ni altera la respuesta; su propio fallo se contiene. La traza no publica contenido técnico en la interfaz. El usuario conserva la referencia y el estado de persistencia aun si la historia no pudo guardarse.

El adaptador legacy solo puede afirmar etapas y causas respaldadas por su retorno, IDs o excepciones estructuradas. La protección inicial de `workflow/ClassAlmacenamiento.vb` se amplía únicamente por la autorización acotada siguiente; sus firmas y el resto del cuerpo permanecen idénticos. Cortes de red/proceso no garantizan un diagnóstico persistido y requieren consultar el mismo intento. Nunca presentar la falta de evidencia como causa exacta conocida.

Verificación: línea base sobre db4db700 (2/2 nativas y41/41 cliente); casos nuevos por frontera antes de producto; comparación de certeza/códigos/IDs/escrituras y exclusión de marcadores privados. La E2E futura reutiliza DOC111/131/132 en ventana nueva autorizada, sin afectar lotes del usuario, con primer fallo inesperado detiene y sin retry. No trasladar PASS de la entrega original a esta ampliación.

### Autorización acotada del escritor compartido — 2026-12-03

El usuario respondió «aprobado» a la explicación y propuesta concreta del Catch de AlmacenamientoDocumentoProduccionDocumental. Se autoriza añadir siete líneas antes del retorno histórico: comprobar captura de importación activa y llamar Registrar(ex, ALMACENAMIENTO, punto ESCRITOR_DOCUMENTO), todo dentro de un Try/Catch independiente. Sin captura no se registra; si falla la consulta u observación se conserva PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO. No cambia SQL, firmas, IDs, retorno, cuerpo exitoso, transacción ni cardinalidad. Esta excepción prevalece sobre la protección original solo para esas líneas; la fuente Jira histórica se conserva.

La prueba nativa ejecuta el Catch extraído del archivo de producción con la captura real, sin ejecutar el cuerpo SQL del escritor. Un segundo probe del mismo bloque sustituye solo el observador para comprobar fallos de consulta y registro. Comparar todo el archivo con la base más la inserción exacta y compilar la aplicación completa. Una excepción desconocida mantiene su clasificación no determinada; no se publican mensajes libres. La autorización no ejecuta la ventana E2E de16.7 ni sustituye su aceptación real.

## D-10 — Recepción coherente con procesamiento independiente

RQ-10. Grabación120018 del2026-12-03: lote68 PENDIENTE_VERIFICACION; archivo4134 incierto, siguiente4135 PENDIENTE/NO_INICIADO; el cliente ofrece continuar pero ValidarReservaRecepcion excluye ese estado aunque exista control independiente. La guardia documental sí lo admite. Se corrige esta discrepancia reutilizando, bajo el bloqueo de lote existente, VerificarArchivoFocal y HayEscritorVivoFocal. No se infiere fin de un escritor por antigüedad; solo el retorno V2 duradero existente permite aislar una incertidumbre ajena. Se preservan reclamación/resultado del archivo incierto y se validan revisión, estado, detención y procedencia del receptor. SQL, firmas públicas y transacciones permanecen iguales.

Cada rechazo de la reserva informa un motivo cerrado de identidad, revisión, estado de lote/archivo, detención, procedencia o escritor activo, manteniendo código HTTP y certeza compatibles. Un registro histórico sin puntos/incidencias no acredita retrospectivamente su causa: consultar intento/evidencia actuales exige lectura propia, nunca repetir almacenamiento ni completar la historia por inferencia. La aceptación de un único PDF no cubre este caso;17.4 necesita su ventana propia.
