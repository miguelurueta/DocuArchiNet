<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11 -->
# DOC-132 — Diseño de nombre del listado documental

## Estado verificado del alcance final

126/126 tareas completadas,11 requisitos/66 escenarios con código y evidencia identificados, corrección conjunta desplegada y aprobación funcional del usuario registrada. Los apartados históricos siguientes conservan sus checkpoints: la prohibición original de cambiar el escritor tuvo la excepción acotada D-09 aprobada para observar su Catch, y la ausencia original de DDL fue ampliada por D-11 con dos tablas RA acreditadas. Ninguna excepción autoriza repetir el escritor ni modificar silenciosamente índices/PDF. La verificación de cierre y los cinco documentos técnicos reflejan ese alcance final, separando pruebas locales, ventanas reales y límites aceptados.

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

La acción explícita propuesta en D-11 constituye una capacidad distinta para corregir valores de índices antes del primer almacenamiento. No cambia esta composición ni hace que Corregir nombre recalcule los segmentos del plan.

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

Preparación de17.4 del2026-12-04: reutilizar el decorador nativo de prueba `Doc118PerdidaAcuseV2` en fase OBSERVAR, mediante overlay temporal exclusivamente del enlace V2. El proyecto productivo y el escritor compartido permanecen intactos. El binding de laboratorio fija una raíz de ventana única, archivo A/bytes/hash, cuenta141/empresa2 y publicación35/56; adquiere claim durable antes del primer callback y deja pasar las operaciones ajenas. No recibe activación por HTTP ni añade flags públicos. Dos respaldos/ACL y el guardián independiente existente restauran la DLL definitiva al terminar, al morir el propietario o a los600s. El ensayo de copias se ejecuta sólo en `.tmp`. La E2E reutiliza la spec/driver/planes/controles DOC111 y exige evidencia SQL V2 RETORNO_OBSERVADO, acuse válido perdido/cerrado/no ocupado y documento físico único antes de recibir B. B queda RECIBIDO/NO_INICIADO; A y su intento conservan exactamente la incertidumbre, sin recuperación/repetición. El laboratorio y sus pruebas locales no acreditan la ventana real ni completan17.4.

## D-11 — Corrección explícita de índices antes del almacenamiento

Revisión posterior del2026-12-04, D-10/RQ-10 y D-11/RQ-11: reproducida la reserva sin corrección que intentaba serializar Nothing. La comparación debe tratar explícitamente ausencia de ambos, rechazar presencia unilateral y mantener JSON/huella exactos para correcciones presentes, sin modificar el serializador global. La caracterización nativa también demuestra que pérdida del acuse OBSERVAR mantiene EN_CURSO persistido;17.4 exige una incertidumbre persistida y deberá utilizar el verificador existente sin confirmación, conservando el retorno y dejando registrar el resultado INCIERTO. El binding de laboratorio de esa variante todavía no está implementado ni autorizado. No modificar la guarda de escritor vivo para acomodar el escenario anterior. Evidencia doc132-reserva-sin-correccion-20261204.md.

Preparación posterior de la misma variante: binding temporal implementado y probado nativamente, fuera del proyecto productivo; verificador original true una vez, confirmación retenida sólo en solicitud71/5157/94 con claim durable y scope de HttpContext eliminado al salir. Persistencia normal conserva evento V2 de retorno y resultado incierto; E2E consulta ambos antes de recibir B5158 y compara A/raíz/índices después. El runner reutilizado permite continuación exclusiva del lote71 existente con preflight SELECT y cero nuevos planes/lotes/expedientes/recepción A. Candidato temporal a3553224/ensayo de restauración/94 pruebas locales PASS; todavía sin autorización ni ejecución real. DLL definitiva9c265b51 activa. Evidencia doc132-continuacion71-preparada-20261204.md;17.4/18.20 abiertas.

Aceptación posterior:4241d47b9bb5 autorizada y PASS sobre78730b7f, lote71/A5157/B5158. Un escritor/documento5921/inventario27324/intento8020 y recepción B manteniendo A INCIERTO con retorno duradero, raíz/índices/historia conservados y B sin almacenamiento.252HTTP/119SELECT/una sesión; cero planes/lotes/expedientes/correcciones/recuperaciones nuevos, sin retry/fallo inesperado. Definitivo9c265b51 restaurado/secretos liberados.17.4 acreditada; doc132-aceptacion-final-20261204.md registra18.20/matriz RQ-11 y límites reales/locales. No cambia el diseño del predicado de escritor vivo ni introduce el binding en producto;120/120 tareas, sin archivo/cierre Jira automático.

Origen: D-11, RQ-11; amplía D-04/RQ-04, D-06/RQ-06 y D-08/RQ-08. Propuesta técnica de la tarea18.1 sobre afb9a42a, preparada al retomar DOC-132 el2026-12-03. No está implementada ni acredita DDL, despliegue o aceptación real. El usuario había solicitado registrar la corrección como tarea y proteger el contrato actual con un test; esa caracterización16/16 conserva su alcance. Los apartados históricos que indican índices intactos/sin DDL describen la composición del nombre y las entregas anteriores; esta ampliación propone una excepción explícita únicamente para valores de índices elegibles antes del escritor. No amplía la excepción del Catch compartido.

### Fronteras inspeccionadas y archivos propuestos

| Estado | Área/ruta | Cambio propuesto |
| --- | --- | --- |
| Existente | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Conservar CamposNombre, preimágenes y semántica de nombre; exponer helpers de transacción solo donde lo requiera el guardado conjunto |
| Nuevo propuesto | `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionIndicesImportacion.vb` | Corrección versionada, autorización de campos, huellas y vínculo a intento independientes |
| Nuevo propuesto | `DTOs/ProduccionDocumental/ImportacionCarpetas/CorreccionIndicesDtos.vb` | Contratos operativos cerrados de consulta y confirmación |
| Nuevo propuesto | `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionIndices.vb` | Reautorización, elegibilidad, retención y validación de la propuesta completa |
| Nuevo propuesto | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCorreccionIndicesImportacion.vb` | Componer los mismos puertos de identidad, catálogo, repositorio y staging; ningún ejecutor adicional |
| Nuevo propuesto | `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionIndices.vb` | Consulta focal, CAS, auditoría, reconocimiento y vínculo durable |
| Nuevo propuesto | `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ProyeccionValoresAlmacenamientoImportacion.vb` | Componer una copia de valores históricos, nombre DOC130 e índices corregidos |
| Existente | `PerfilImportacionCatalogAdapter.Documento.vb`, `ComandoAlmacenamientoCarpetas.vb`, `CoordinadorImportacionCarpetas.Documento.vb` | Validar/consumir una misma proyección confiable; nombres técnicos y objetivo DOC132 independientes |
| Existente | Parciales `CorreccionNombre`, `Documento`, `DocumentoV2`, `RecuperacionV2`, `Reconciliacion` y `Consolidacion` del repositorio/coordinador | Reconstruir la versión ligada al intento, sin reinterpretar evidencia histórica |
| Existente | `webservice/WebServiceImportacionCarpetas.asmx.vb`, `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`, `ImportacionCarpetas.js`, `ImportacionCarpetasVista.js` | Nueva acción operativa en el mismo archivo y resultado consultable por clave |
| Nuevo propuesto | `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-correccion-indices-mysql51.sql` | Crear exclusivamente las dos tablas nuevas descritas abajo; sin reparar datos |
| Existente | `GestionDocumental-Docuarchi.net.vbproj`, harness DOC110 y suites DOC130/132 | Registrar archivos nuevos y ampliar runners existentes |

Las rutas abreviadas de parciales se resuelven en los directorios ya inventariados. Son propuestas de producto, no rutas presentes ni evidencia de pruebas ejecutadas.

### Elegibilidad y campos editables

Reutilizar la autoridad de VistaNombreAutorizada y reautorizar en consulta y antes del commit: usuario propietario del lote, empresa/ámbito, nivel, gabinete y permisos operativos vigentes. Otra cuenta, aun de la misma empresa, no hereda propiedad. La consulta del editor es una proyección operativa autorizada; no amplía el historial genérico ni publica índices en el diagnóstico.

Exigir PDF RECIBIDO, bytes/hash/staging íntegros retenidos y comprobados, valores efectivos fijados y procedencia focal acreditada, expediente confirmado, efecto NO_INICIADO y ningún resultado ni intento activo del archivo/raíz. Reutilizar las barreras de DOC130 para lotes/raíces y escritor/incertidumbre; no ampliar aquí estados aceptados para corregir. HistorialSinInicio debe acreditar ausencia de efecto: una reserva cerrada mediante la recuperación existente SIN_INICIO puede admitirse; una reserva viva, mero vencimiento o historia incompleta no. Consulta no cierra reservas ni completa recuperaciones. Un documento ya iniciado, incierto o confirmado es de solo lectura.

Primera entrega acotada: solo referencias INDICE_GABINETE unívocas del snapshot del lote con FuenteTipo=ARCHIVO, TipoValor=TEXTO, ya resueltas, sin proveedor y con una columna física de texto compatible en el catálogo autorizado actual. La regla puede usar SEGMENTO o COMPLETO; MODELO es un ejemplo, nunca un nombre/ID constante. Quedan fuera TIPOLOGIA, CAMPO_EXPEDIENTE, clasificación, identificadores internos, todos los campos automáticos de EsCampoAutomatico, NOMBRETITULAR y cualquier columna que el escritor no consuma literalmente. No conceder edición por conocer el nombre SQL, por el texto del mensaje ni por estar visible un botón. Exigir coincidencia de regla, valor, metadatos y permiso; duplicidad, renombre físico o catálogo cambiado rechazan. Otros tipos/fuentes quedan explícitamente fuera de esta primera capacidad.

Validar en servidor obligatoriedad, TipoValor, LongitudMaxima del snapshot, longitud/charset físico vigente, ValorCompatible y TextoLegacy. Conservar tildes y caracteres españoles representables; no quitar comillas, recortar, normalizar, truncar ni convertir tipos automáticamente. Los límites estructurales reutilizan los máximos de reglas/solicitudes ya vigentes; motivo obligatorio de1..500 caracteres sin controles y clave ASCII de1..64 como DOC130. El cliente no elige columna SQL, actor, autoridad, hash ni versión resultante.

### Contrato y confirmación conjunta

Proponer dos métodos ASMX aditivos: `ConsultarCorreccionIndices` y `CorregirIndicesArchivo`, dentro de EjecutarEntradaOperativa y la envoltura RespuestaPerfilImportacion existentes. Mantener métodos/DTO de nombre y almacenamiento históricos; ninguna activación por listas de usuarios ni indicador global.

Consulta por loteId/archivoId y claveOperacion opcional: devolver elegibilidad/código, revisiones de lote/archivo, versiones de índices/nombre, nombre original/efectivo, referencias y etiquetas autorizadas, tipo/límites, valor histórico y valor efectivo anterior, incidencias asociadas a campo y resultado de esa clave si existe. Los valores pertenecen solo al editor autorizado de ese archivo; el diagnóstico general conserva exclusivamente campo/causa segura. No devolver SQL, rutas, JSON privado, huellas de conexión ni valores de otros archivos. Consultar no escribe auditoría/correcciones/negocio ni reserva el escritor.

Confirmación: loteId, archivoId, revisionLoteEsperada, revisionArchivoEsperada, versionIndicesEsperada, versionNombreEsperada, claveOperacion, motivo y cambios con DestinoRef/valorAnteriorEsperado/valorPropuesto. Rechazar duplicados, claves desconocidas, cambios vacíos o sin diferencia ordinal; ordenar canónicamente por referencia para la huella. Servidor carga tipo y destino. Ofrecer además nombrePropuesto opcional, introducido y confirmado por el usuario; ausencia conserva el nombre vigente y no crea versión DOC130. Si está presente debe cambiar el nombre y pasar el validador DOC130 íntegro.

Esto resuelve el bloqueo circular del incidente: el nombre original y MODELO pueden contener comillas. Validar la proyección final conjunta antes de persistir permite corregir ambos explícitamente en una sola confirmación. Una edición solo de índices con nombre aún inválido informa el campo NOMBRE y no guarda parcialmente; Corregir nombre por sí solo conserva su rechazo cuando MODELO sigue inválido. El formulario muestra los cambios de nombre e índices por separado y exige motivo/confirmación del conjunto. No recalcula segmentos desde el nombre propuesto.

Proyección: clonar ValoresEfectivos históricos; aplicar la proyección automática NOMBRE DOC130 sin modificar su función/preimagen; aplicar únicamente las referencias de índices autorizadas de la versión elegida. La corrección es un mapa acumulado completo respecto de la base histórica, con anterior/nuevo por cambio y huella de la base; no necesita recorrer toda la historia para almacenar. Campos omitidos conservan su corrección vigente, nunca vuelven silenciosamente al original. Toda copia JSON recompone las propiedades privadas desde evidencia durable; no aceptar como prueba el objeto recibido del cliente o una propiedad JsonIgnore en memoria.

### Persistencia propuesta y dependencia de esquema

Se requieren dos tablas RA nuevas compatibles con MySQL5.1, InnoDB, IDs INT UNSIGNED, hashes BINARY(32) y JSON canónico ASCII escapado en LONGTEXT. No alterar tablas de índices DA, el plan ni las tablas DOC130. Es una dependencia nueva explícita, pendiente de SQL revisado y aplicación separada autorizada; no ejecutar DDL desde aplicación ni con la cuenta SELECT.

- `ra_integracion_indice_correccion`: archivo_id/version como PK; lote_id, raiz_id, clave_operacion, solicitud_hash, datos_doc, evento_id y creado_utc. Unicidad por archivo/clave y evento; índice lote/archivo/version y FK RESTRICT hacia archivo, lote, raíz y evento, siguiendo DOC130. Documento: contexto autorizado, referencias de plan/snapshot y huella histórica, mapa acumulado, cambios anterior/nuevo, motivo, actor/fecha, versiones de nombre/índices, revisiones anteriores/resultantes y resultado reproducible.
- `ra_integracion_intento_indice`: intento_id como PK; archivo_id/version, datos_doc y huella; índice/FK hacia archivo+versión de corrección y FK al intento, RESTRICT. El documento liga contexto, archivo/raíz/lote, intento, preimagen anterior de la solicitud, versión/huella de índices, nombre DOC130, objetivo DOC132 y valores finales. Ninguna versión vigente posterior sustituye este vínculo.

Bajo el bloqueo de lote vigente y una sola transacción RA: reautorizar, recargar estado/historia/catálogo, comparar revisiones/versiones/valores anteriores y retención verificada, reconocer primero una clave ya confirmada, insertar versión/evento propio CORREGIR_INDICES_ARCHIVO, y hacer CAS de revisiones de archivo/lote. Si se confirmó un nombre conjunto, insertar también su versión/evento DOC130 en esta misma transacción compartiendo los helpers, sin llamar un método que haga otro commit. Archivo y lote aumentan una sola revisión cada uno por operación conjunta; ambos registros remiten a la misma operación. Un fallo revierte todas esas escrituras; no se invoca escritor ni se cambia certeza documental. Originales, snapshot, valores históricos y datos del gabinete permanecen intactos.

Misma clave y solicitud canónica/contexto exactos: consultar/reconocer el resultado original, aun si el archivo luego fue almacenado y se limpió staging; reautorizar antes de revelarlo, sin exigir otra corrección ni crear versión/evento. Misma clave con otra propuesta/motivo/versiones/contexto rechaza OPERACION_REUTILIZADA. Pérdida de acuse no acredita rollback: interfaz conserva solicitud/clave, bloquea nuevas mutaciones y ofrece consultar resultado; no reenvía automáticamente. Reenvío explícito, si corresponde tras consultar, conserva exactamente esa solicitud. Una clave de nombre y otra de índices pertenecen a operaciones tipadas diferentes.

Comprobar esquema por metadatos, incluidas claves/FK/engine, antes de ofrecer edición. Sin marca de corrección de índices, la ruta histórica no depende de las tablas nuevas. Con evento/vínculo de índices existente y esquema/evidencia ausentes o incompatibles, rechazar antes de ejecutar/confirmar; nunca volver a los valores originales. El rollback de código con operaciones corregidas exige drenarlas o mantener lector compatible; retirar el editor no autoriza borrar tablas ni evidencia.

### Reserva, almacenamiento y recuperación

Mantener las preimágenes y vínculos DOC130/DOC132 exactos. Orden de composición: hash histórico de almacenamiento; envoltura de nombre DOC130 cuando exista; envoltura de objetivo DOC132 cuando exista; nueva envoltura INDICES_ALMACENAMIENTO_V1 únicamente si hay corrección de índices. La envoltura nueva incluye hash previo, identidad/version/huella de corrección y huella de valores finales. Sin corrección nueva no se añade propiedad ni envoltura y los fixtures históricos deben ser idénticos byte a byte. No hacer que el hash interno DOC130 vea valores MODELO corregidos ni reutilizar CamposNombre para ellos.

Dentro de la misma reserva RA se vuelve a leer la corrección confiable y se inserta el vínculo por intento con su versión exacta. Reserva de otra versión o falta/duplicidad/manipulación del vínculo rechaza antes del escritor. Ajustar validadores DOC130/DOC132 para acreditar las envolturas de su intento sin reinterpretar los vínculos antiguos. Consulta del archivo antes de reservar usa la versión vigente; un intento ya reservado usa siempre la versión ligada. La proyección nueva se consume en comando, datos legacy, prueba de nombre listado y comprobador físico; no solo en la pantalla.

V1 y V2 pasan los valores efectivos proyectados al mismo escritor existente, una sola vez. Mantener NombreOriginal, NombreEfectivo, título del listado desde el original, staging/hash/bytes, tipología y relaciones. Este alcance no cambia SQL/firma/cuerpo del escritor ni su validación histórica de texto. Los valores de índices llegan a DA exclusivamente en el primer almacenamiento ordinario; guardar una corrección no ejecuta UPDATE sobre gabinete/inventario.

V1 durable, retorno V2, reconciliación, recuperación de reservas SIN_INICIO, nombre listado y consolidación deben reconstruir y verificar la misma versión ligada. Pérdida de acuse tras corregir/reservar/almacenar conserva las fases actuales; nunca deducir ausencia de efecto para permitir otra edición ni repetir escritor. No editar índices durante recuperación de un efecto iniciado. Si falta prueba durable, conservar incertidumbre con motivo seguro, sin reparar al consultar.

### Interfaz, publicación y matriz de aceptación

En el detalle del archivo recibido, acción separada Corregir índices; mostrar elegibilidad y causa incluso cuando sea solo lectura. Etiquetas desde catálogo autorizado; campo/causa explícitos cuando renombrar no basta. Históricos y propuesta visibles como texto escapado, campos automáticos/clasificación fuera del editor, motivo y confirmación de antes/después. Si el nombre necesita corrección, mostrar su entrada opcional diferenciada dentro de la confirmación conjunta. Tras éxito refrescar revisiones y cerrar borrador conservando filtros/página/foco; no almacenar ni reanudar automáticamente. Ante acuse incierto preservar borrador/clave y ofrecer consulta. Comprobar render con1021 archivos, filtros, cambio de lote, respuesta tardía y reapertura en nueva sesión autorizada. API/Vista/controlador deben publicar una misma versión de caché para evitar capacidades mezcladas.

| Caso | Evidencia primaria propuesta |
| --- | --- |
| Nombre válido y MODELO inválido; renombrar conserva rechazo sin mutación | Ampliar la caracterización existente en `ImportacionCarpetasCorreccionNombreBehaviorTests.cs` |
| Corregir solo MODELO con nombre válido; corregir nombre+MODELO juntos; un campo inválido revierte todo | Mismo coordinador/proyector/catálogo reales con repositorio/staging controlados; sin renombrado implícito |
| Tildes, límites, obligatoriedad, charset y TextoLegacy; campos protegidos/proveedor/tipos excluidos | Catálogo/validador reales; ninguna sanitización silenciosa |
| Autoridad ajena/revocada, catálogo cambiado, revisiones obsoletas, historia incompleta y efecto iniciado | Suites nativas existentes; cero mutación/escritor en cada rechazo |
| Dos confirmaciones, clave exacta/reutilizada, commit o acuse perdido y consulta posterior | Persistencia y protocolos con dobles; resultado durable único y consulta sin escritura |
| Orden de corrección nombre/índices, versiones posteriores y cuatro combinaciones con/sin DOC130/DOC132 | `ImportacionCarpetasNombreListadoBehaviorTests.cs`; fixtures y preimágenes históricos intactos |
| Cortes de reserva/retorno/V1/V2 y recuperación; evidencia ausente/manipulada; esquema retirado | `ImportacionCarpetasRecuperacionV2BehaviorTests.cs` y suites de acuse existentes; una invocación total del escritor |
| Edición, error por campo, confirmación conjunta, filtros/foco/1021 y petición incierta | Ampliar `tests/doc130-correccion-nombre.test.cjs` y navegador DOC131/120 existentes |
| Integración de instalación y valores DA efectivos | Reutilizar E2E DOC111/130/132 con un recurso nuevo y un almacenamiento; controles SELECT, ventana propia, primer fallo inesperado detiene/sin retry |

Separar implementación/pruebas locales, build, publicación y ventana real. No reutilizar lote68/4141 para provocar efectos ni cerrar17.4 con este escenario de un archivo. El número de escenarios locales no autoriza múltiples escrituras remotas. La propuesta y el plan atómico son el entregable de18.1; la edición funcional y su aceptación siguen pendientes en18.2–18.20.

### Estado local de D-11 al2026-12-03

Las rutas VB/DTO/SQL propuestas arriba ya existen y están registradas en vbproj/harness; implementación local18.2–18.17. La persistencia sigue siendo propuesta de instalación: el SQL no se ejecutó y la DLL activa conserva su hash previo. El contrato nuevo incorpora por campo capacidadHash opaco del servidor y capacidadEsperada en la confirmación, ligado a snapshot, referencia/columna física, tipo, charset, longitud y obligatoriedad. La versión privada conserva ese sello por valor; consulta/confirmación/validación de almacenamiento lo contrastan con metadatos vigentes. No se acepta elegir un hash arbitrario ni se usa como permiso: el servidor lo calcula de nuevo. Así se acredita también un cambio de columna con el mismo ID entre consulta, confirmación y escritor. No se amplían contratos históricos.

La confirmación conjunta usa una clave interna tipada de nombre derivada de la operación de índices para evitar colisiones con claves públicas DOC130; comparte la transacción RA y aumenta una revisión de archivo/lote. La lectura posterior de un archivo completado con corrección exige además su vínculo de intento confirmado. La prueba focal independiente se ejecuta sin cambiar sus datos históricos. Reutilización E2E parcial implementada: transporte DOC111 admite las dos operaciones solo con ventana/recurso/solicitud exactos y control SELECT snapshotIndices; DOC132 expone runIndicesCorrection sin crear runner. Falta componer la ventana completa tras seleccionar recursos elegibles;18.18 sigue pendiente.

Evidencia y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-indices-implementacion-local-20261203.md`. No cambiar a posteriori el significado de los PASS anteriores ni atribuir aceptación real a pruebas con dobles.

Continuación posterior: el control SELECT confirmó el esquema y el candidato fue activado en IIS local con cuatro respaldos; HTTP200 sin autenticación.18.18 quedó preparada como selector versión5 del runner DOC111, componiendo el recorrido DOC130 con corrección conjunta, un guardado, vínculo de índices e historia confirmada DOC131. Se deriva un perfil nuevo de29/54 con seis reglas sin proveedores y campos547/551; preflight rechaza columnas omitidas obligatorias. Plan/material/límites y115/115 pruebas locales en `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-indices-e2e-plan-20261203.md`. El apartado anterior registra el estado previo; la activación y estas pruebas no completan18.19. No se ejecutó una E2E nueva ni se cambió el escritor.

Estado posterior2026-12-04:18.19 acreditada por efecto único real y control SELECT independiente PASS de70/5156, documento5920/inventario27323/intento8017 CONFIRMADO. La corrección conjunta llegó al gabinete y sus vínculos/historia/publicaciones se verificaron sin repetir escritor; NOMBRE físico ausente se trató conforme al contrato opcional ya existente del producto.145/145 protocolos locales PASS; lectura final41 SELECT/cero HTTP/efectos, fuente8c035318 y DLL4f0dae20 intacta. El acuse de ALMACENAR se perdió por331,6s frente a180s: conservar STOPPED/SOURCE_POSTFLIGHT FAILED y los límites de historia API/reapertura/perfil mutable. [Acta final de datos](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-indices-validacion-final-20261204.md).114/116;17.4 y18.20 abiertas, sin cierre ni archivo del DOC.

### D-11/RQ-11: lectura de metadatos sin JOIN de catálogos — continuación2026-12-04

Reapertura por grabación140117 del2026-12-04: el rechazo de ValidarNombreDocumento ya incluye una causa cerrada, pero ValidarArchivoIndicesCorregidos la sustituye por ex.Codigo=CONFIGURACION_INVALIDA. Conservar TEXTO_LEGACY_INVALIDO/NOMBRE_ARCHIVO_INVALIDO internos y campo NOMBRE al envolver; no exponer mensajes libres ni relajar el rechazo. El editor de índices debe reutilizar doc130-name/doc130-name-fields para que cada índice/nombre/motivo ocupe su bloque, distinguir placeholder de propuesta y orientar a corregir nombre e índice juntos. El código cliente puede contextualizar causas cerradas en ese campo y enfocar también un rechazo NOMBRE_ARCHIVO_INVALIDO sin incidencias, preservando borrador/confirmación explícita y sin nuevos contratos/endpoints/SQL/escritor. Actualizar referencias de caché del cliente afectado.20.1–20.6 separan reproducción, causa, presentación, caché, regresión/build y activación; el PASS histórico de120 tareas no cubría esta interacción de68/4141.

La investigación solicitada aisló un cuello de botella medido, no una deducción del total331,6s:13 SELECT de metadatos en ventana81731085057218bf4621c0856da3a4c7, secretos liberados/cero efectos. El JOIN de KEY_COLUMN_USAGE con REFERENTIAL_CONSTRAINTS tardó11112,7ms para nombre y9930,4ms para índices. Dos lecturas acotadas por esquema/tablas devolvieron las mismas siete relaciones en9,2ms y7,3ms; el validador real de la DLL activa aceptó ambas representaciones. El repositorio base ya sigue ese patrón sin JOIN en MySQL5.1.

Cambiar exclusivamente la carga de relaciones de los dos validadores: conservar consultas de tablas/columnas/índices, leer claves y reglas separadamente, componer por esquema/tabla/constraint y pasar las mismas ocho columnas al mismo validador. Mantener ordinales, referencias y reglas; duplicados no se deduplican, claves NULL no coinciden y metadatos incompletos no acreditan capacidad. No cachear ni eliminar revalidaciones, no cambiar transacciones, contratos, hashes, permisos, datos o escritor. Usar un helper común en CorreccionNombre para ambos dominios y el harness nativo existente. La comparación de datos reales y las pruebas del helper deben preceder a activación. Un build aislado y una lectura autenticada autorizada posterior son evidencia separada; no repetir almacenamiento de70/5156 para medir.

La mejora medida corresponde a consultas de catálogo. No afirmar que el tiempo total de ALMACENAR baja a esos milisegundos ni declarar probado un nuevo almacenamiento.19.1–19.4 hacen explícita esa entrega y sus límites;17.4 sigue independiente.
