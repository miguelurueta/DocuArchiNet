<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Tareas DOC-128 — Fecha inicial por importación

Las casillas completadas indican implementación y verificación correspondiente; 7.7 incluye la aceptación real aplicable por ventanas autorizadas. Estado36/36 tras fe2ea769 PASS, con evidencia de cada fallo/continuación preservada. La QA manual visual local de Codex está registrada PASS y el gobierno local pasa; el cambio está archivado y su especificación principal sincronizada. El refinamiento técnico está en refinement.md; [inventario único](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md#doc128-inventario). Complejidad relativa S/M. [Verificación final y matriz FI](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#verificacion-final-doc128).

## 1. Compatibilidad previa

- [x] 1.1 [M] Fijar serialización y huellas históricas de perfil, partes RAICES y planes de esquemas 1/2 antes de ampliar modelos. Área/archivos: `tests/doc110-perfil-importacion-behavior.test.cjs`, `tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc128-compatibilidad.json`. Origen: D-01, RQ-01. Verificación: FI-01/FI-02 con bytes canónicos y hashes esperados estables capturados del código previo, no recalculados para aceptar el cambio.

- [x] 1.2 [S] Registrar el resultado de congelación de almacenamiento sin alterar baseline o verificador. Área/archivos: `tools/diagnostico/verify-radicacion-storage-freeze.cjs`, `Doc/Diagnostico/radicacion-interna/almacenamiento-intocable-baseline.json`. Origen: D-01, RQ-01. Verificación: node tools/diagnostico/verify-radicacion-storage-freeze.cjs informa 10 archivos y 24 funciones intactos.

## 2. Fuente y contrato

- [x] 2.1 [M] Restringir la estructura IMPORTACION al único destino y combinación de controles autorizados. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb`, `Services/ProduccionDocumental/ImportacionCarpetas/ValidadorPerfilImportacion.vb`. Origen: D-02, RQ-02. Verificación: ensayo de estructura acepta la regla válida y rechaza cada destino/campo incompatible sin exigir fecha al publicar.

- [x] 2.2 [S] Añadir fechaInicialImportacion opcional al DTO de raíz con omisión localizada de Nothing. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb`. Origen: D-03, RQ-03. Verificación: deserialización cerrada acepta String/ausencia y rechaza tipos ajenos; serialización omite Nothing.

- [x] 2.3 [S] Añadir FechaInicialImportacion opcional a raíz y ejemplo con omisión localizada de Nothing. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb`, `Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb`. Origen: D-03, RQ-03. Verificación: round-trip conserva fecha canónica y los documentos históricos no incorporan claves null.

- [x] 2.4 [M] Resolver la nueva fuente desde el ejemplo tipado conservando validación de fecha civil y rango. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb`. Origen: D-03, RQ-03. Verificación: FI-05 acepta año bisiesto/rango 1000–9999 y rechaza ausencia, hora, fecha imposible o año fuera de rango.

- [x] 2.5 [S] Conservar la fecha al copiar los ejemplos de ensayo y emitir diagnóstico comprensible. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb`. Origen: D-02, RQ-02. Verificación: FI-03 ensayo publicado sin fecha de lote posible; ejemplo explícito resuelve y ejemplo sin fecha rechaza con campo identificado.

## 3. Preparación

- [x] 3.1 [M] Aplicar validación global de fecha según snapshot a todas las raíces de la solicitud. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb`. Origen: D-04, RQ-04. Verificación: FI-04/FI-06 dos lotes independientes funcionan; ausencia, discrepancia y valor ajeno al modo bloquean también en parcial antes de confirmar.

- [x] 3.2 [M] Transportar la fecha en las proyecciones clásicas y segmentadas hasta ResolverRaiz. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb`. Origen: D-04, RQ-04. Verificación: FI-07 Resultado.Elementos RAIZ contiene fecha canónica, FuenteTipo IMPORTACION y TipoValor FECHA.

- [x] 3.3 [S] Conservar la fecha al registrar y reconstruir solicitudes de partes RAICES/ARCHIVOS. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb`. Origen: D-05, RQ-05. Verificación: FI-07 round-trip Registrar/InventarioDePartes/Validar no pierde la propiedad.

- [x] 3.4 [M] Comprobar todas las partes RAICES antes de validar cualquier subconjunto o reutilizar un resultado. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb`. Origen: D-05, RQ-05. Verificación: FI-06 fechas distintas en partes no consecutivas se rechazan al validar RAICES y ARCHIVOS, incluso en retorno idempotente.

- [x] 3.5 [M] Revalidar la coherencia global al sellar bajo la revisión y el bloqueo existentes. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb`, `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb`. Origen: D-05, RQ-05. Verificación: parte concurrente no permite guardar validación/sellado obsoleto y ningún plan mixto se persiste.

- [x] 3.6 [M] Probar conservación de fecha y huellas en canonización, clonado, fragmentación y reconstrucción. Área/archivos: `tests/doc110-perfil-importacion-behavior.test.cjs`, `Services/ProduccionDocumental/ImportacionCarpetas/CanonizadorManifiestoImportacion.vb`, `Services/ProduccionDocumental/ImportacionCarpetas/PlanSegmentadoImportacionJson.vb`. Origen: D-01, RQ-01. Verificación: FI-02/FI-07 conservan hashes previos y fecha nueva en cada recorrido sin exigir igualdad entre hashes de esquemas distintos.

## 4. Recuperación y consumidores

- [x] 4.1 [S] Definir el campo opcional de respuesta y su proyección HTTP localizada para preparación clásica, estado y revisión segmentada. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb`, `DTOs/ProduccionDocumental/ImportacionCarpetas/PreparacionSegmentadaDtos.vb`, `webservice/WebServiceImportacionCarpetas.asmx.vb`. Origen: D-06, RQ-06. Verificación: fechaInicialImportacion omitida fuera del modo y en estado sin raíces tanto en JSON persistido como en el cuerpo ASMX; JsonProperty por sí solo no acredita HTTP y la forma histórica permanece igual.

- [x] 4.2 [M] Proyectar fecha coherente desde raíces persistidas y desde el plan en consultas autorizadas. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb`, `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb`. Origen: D-06, RQ-06. Verificación: FI-08 antes de guardar raíces no hay fecha recuperada; después se devuelve la guardada sin mutación ni nueva consulta de proveedor.

- [x] 4.3 [M] Demostrar consumo del valor del plan y herencia de fecha sin alterar el creador. Área/archivos: `tests/doc110-perfil-importacion-behavior.test.cjs`, `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoCreacionExpedienteImportacion.vb`, `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb`. Origen: D-07, RQ-07. Verificación: FI-10/FI-11 adaptador recibe la fecha elegida, mantiene rechazo inicial>final e índice heredado; reintento incierto no repite efectos.

- [x] 4.4 [M] Verificar confirmación y recuperación con el nuevo origen mediante el validador común. Área/archivos: `tests/doc110-perfil-importacion-behavior.test.cjs`, `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb`, `Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb`. Origen: D-07, RQ-07. Verificación: FI-11 plan nuevo confirmado/reanudado no se recalcula desde reloj o versión actual y no modifica expedientes existentes.

## 5. Editor del perfil

- [x] 5.1 [M] Ofrecer el nuevo origen únicamente para fecha inicial y normalizar sus controles. Área/archivos: `js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js`. Origen: D-08, RQ-08. Verificación: FI-03 interacciones reales del DOM generan FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10 sin datos incompatibles ni cambios de otras fuentes.

- [x] 5.2 [S] Mostrar obligatoriedad efectiva de fecha inicial preservando el valor histórico de Obligatoria. Área/archivos: `js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js`. Origen: D-08, RQ-08. Verificación: FI-12 abrir una regla histórica Obligatoria=false no ensucia el formulario ni cambia payload/huella y deja visible que es requerida.

- [x] 5.3 [M] Ampliar las pruebas del editor y ensayo para el nuevo origen y sus regresiones de acceso. Área/archivos: `tests/doc110-perfil-importacion-editor.test.cjs`, `tests/doc110-perfil-importacion-client.test.cjs`. Origen: D-08, RQ-08. Verificación: FI-03/FI-12 preservan grupos contraídos, agregar visible, foco, teclado y publicación de solo lectura.

## 6. Ventana de importación

- [x] 6.1 [M] Añadir calendario vacío, etiqueta, ayuda y error asociado solo para el perfil del nuevo modo. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`, `js/gestion/ImportacionCarpetas/ImportacionCarpetas.css`. Origen: D-09, RQ-09. Verificación: FI-12 teclado/móvil permiten elegir fecha; el perfil histórico no exige calendario.

- [x] 6.2 [M] Copiar la única fecha elegida al manifiesto sin conversiones UTC ni propiedades vacías para perfiles antiguos. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js`. Origen: D-09, RQ-09. Verificación: FI-04/FI-05 cada raíz lleva la fecha exacta y el payload antiguo omite la clave.

- [x] 6.3 [M] Invalidar plan y consentimiento al cambiar fecha/perfil/inventario con nueva preparación y clave. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js`, `js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js`. Origen: D-09, RQ-09. Verificación: FI-09 respuestas tardías no habilitan confirmar y las partes previas permanecen intactas.

- [x] 6.4 [M] Mostrar fecha revisada o recuperada y distinguir selección local sin persistir. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js`, `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`, `js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js`. Origen: D-06, RQ-06. Verificación: FI-08 recuperación con/sin partes muestra el estado correcto sin fecha como autoridad en localStorage, sesión o globales.

- [x] 6.5 [M] Ampliar regresión de ventana contra calendarios, invalidación y respuestas tardías. Área/archivos: `tests/doc111-importacion-carpetas-client.test.cjs`, `tests/doc120-segmentada-browser.test.cjs`. Origen: D-09, RQ-09. Verificación: FI-08/FI-09/FI-12 se prueban por acciones y respuestas observables, incluido lote confirmado sin edición.

## 7. Integración y pruebas

- [x] 7.1 [M] Ampliar los casos de particionado y recuperación conservando límites actuales. Área/archivos: `tests/doc120-preparacion-segmentada.test.cjs`, `tests/doc120-preparacion-tamano.test.cjs`. Origen: D-05, RQ-05. Verificación: FI-06/FI-07/FI-08 incluyen partes distantes, presupuesto de tamaño con la nueva propiedad y pérdida de respuesta sin replay.

- [x] 7.2 [M] Ampliar negativos de autoridad, recurso ajeno y JSON cerrado en el arnés existente. Área/archivos: `tests/doc110-perfil-importacion-behavior.test.cjs`, `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasRequestGuard.vb`. Origen: D-10, RQ-10. Verificación: FI-13 rechaza permiso/propietario/ámbito/CSRF/tipo desconocido y consulta sin efectos.

- [x] 7.3 [M] Integrar los escenarios FI en las suites E2E de perfiles e importación existentes. Área/archivos: `tools/e2e/tests/doc110-perfil-importacion.spec.cjs`, `tools/e2e/tests/doc111-importacion-carpetas.spec.cjs`, `tools/e2e/tests/support/doc111-importacion-carpetas.cjs`, `tools/e2e/tests/support/doc114-plan-importacion.cjs`, runners DOC110/111/113/114 existentes. Origen: D-11, RQ-11. Verificación: selectores FI-03, PLAN-FI y UI-FECHA con autenticación/configuración/SELECT/reporteros compartidos; evidencia de fecha conservada, preparación clásica/segmentada y rechazo sin inserción comprobados con dobles locales. Descubrimiento Playwright y regresión vigente185/185 correctos; ventana real acotada completada con evidencia y continuaciones, sin repetir escrituras; PLAN-FI-NEG integrado para17 rechazos; ejecución posterior con12 correctos y fallo HTTP500 en object-date, documentado en7.7; la aceptación integral aplicable se completó después en7.7, con sus ventanas y límites documentados.

- [x] 7.4 [S] Versionar únicamente recursos cliente modificados mediante las referencias de la página existente. Área/archivos: `Gestion/WebFormProducionDocumental.aspx`. Origen: D-12, RQ-12. Verificación: referencias sirven editor, calendario y preparación compatibles con el backend de la misma entrega.

- [x] 7.5 [M] Compilar el proyecto real net461 con MSBuild y configuración del proyecto. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj`. Origen: D-11, RQ-11. Verificación: build Debug|AnyCPU completo con salidas aisladas; ningún VB nuevo sin Compile explícito, sin reemplazar bin/DLL de IIS activo.

- [x] 7.6 [M] Ejecutar sintaxis JavaScript y suites de comportamiento afectadas y registrar resultados. Área/archivos: `tests/doc110-perfil-importacion-behavior.test.cjs`, `tests/doc110-perfil-importacion-editor.test.cjs`, `tests/doc110-perfil-importacion-client.test.cjs`, `tests/doc111-importacion-carpetas-client.test.cjs`, `tests/doc120-preparacion-segmentada.test.cjs`, `tests/doc120-preparacion-tamano.test.cjs`, `tests/doc120-segmentada-browser.test.cjs`. Origen: D-11, RQ-11. Verificación: node --check en cada JS modificado y node --test con resultados FI identificados, sin equivalencia artificial entre mocks e integración.

- [x] 7.7 [M] Ejecutar aceptación E2E autenticada y regresión real únicamente con autorización específica. Área/archivos: `tools/e2e/AGENT-RUNBOOK.md`, `suites E2E existentes`. Origen: D-11, RQ-11. Verificación: FI-01–FI-14 aplicables completados por ventanas autorizadas contra IIS local/GESTOR/empresa2, con SELECT antes/después y evidencia saneada; fe2ea769 cierra el último caso de respuesta tardía real,182 SELECT/254 HTTP/6 ASMX/postflight completo/sin retry. Planes108/109 sin confirmar, primera respuestaA retenida/cambioB/entregaB→A/rechazoA y referenciaB intacta. Núcleo cliente publicado con XHR real; barrera del diálogo y nueva clave segmentada tienen pruebas complementarias explícitas. Carga individual, Egresos, rango y herencia físicos acreditados; conservar recursos y fallos originales. No implica QA manual registrada ni archivo.

Los cortes siguientes son históricos y conservan el estado de cada ventana; el estado vigente36/36 se encuentra arriba y en la verificación final.

Corte posterior de7.7: ventana operativa2fe10584 autorizada14/14 PASS sobre51ff92e4,63 SELECT/270 HTTP/23 ASMX/una sesión, sin mutaciones/retry y postflight completo. Incluye UI histórica, planes94/95/97, recuperaciones13/14 y ocho rechazos CSRF/origen/JSON.93 conserva evidencia nativa con contexto sintético y queda excluido de HTTP; los cinco recursos positivos coinciden con apertura actual. Credenciales liberadas y autorización consumida. [Resultado y cobertura restante](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#resultado-lectura-operativa). Mantener7.7 abierta35/36 por escenarios integrales fuera de esta ventana; conservar los fallos originales sin reclasificarlos.

Alcance operativo aclarado por el usuario: siempre una sola empresa, empresa2 en este ambiente. FI-13 queda preparado en96adc57a/revisión2 con seis lecturas negativas, dos cuentas de empresa2 y SELECT por empresa/login. No solicitar o ejecutar cuentas de otra empresa; ese cruce queda NO_EJECUTADO por estar fuera del alcance solicitado, sin contarlo como PASS ni como pendiente de esta instalación. Las guardas de empresa del producto siguen vigentes.7.7 permanece abierta por la cobertura aplicable aún pendiente, sin E2E real nueva por esta aclaración.

Corte posterior FI-13:96adc57a/revisión2 consumida y detenida en calificación de la segunda cuenta tras dos SELECT; seis casos NO_EJECUTADO, cero login/HTTP/sesiones/escrituras/retry, sin baseline/postflight y credenciales liberadas. Búsqueda solicitada por el usuario d3fad917... completada con tres SELECT de empresa2:136 con permiso, al menos30 candidatas sin permiso, incluida194; sin consultar contraseñas de aplicación. [Evidencia y límites](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#fi13-cuentas-encontradas). No confundir candidatas con sesiones acreditadas ni repetir la ventana; quedan pendientes las credenciales de las cuentas elegidas y la cobertura aplicable de7.7.

Continuación4687d01b/revisión3: selección por IDs136/194 validada con134 pruebas locales y SELECT real, sin introducir logins. La ejecución se detuvo en el primer login136 con credenciales rechazadas; seis casos FI-13 NO_EJECUTADO, sin retry o ASMX de importación.60 SELECT/100 HTTP, postflight completo/cuentas y recursos intactos, credenciales liberadas y manifiesto CONSUMED_STOPPED. [Evidencia](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#fi13-login-rechazado). Una continuación exige credenciales de aplicación vigentes; no consultar contraseñas o cambiar permisos.7.7 sigue abierta35/36,14/14 real anterior preservado.

Resultado posterior f169f620/revisión4: el usuario confirmó disponibilidad de credenciales vigentes; cuentas136/194 de empresa2 y ambos logins acreditados, FI-13 de lecturas6/6 PASS sobre95/97/13 con403 ACCESO_DENEGADO/datos nulos.60 SELECT/496 HTTP/6 ASMX/dos sesiones, sin negocio escrito o retry y postflight completo. Credenciales liberadas y ventana CONSUMED_PASS; paradas anteriores intactas. [Evidencia y límites](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#fi13-lecturas-pass). Mantener7.7 abierta35/36 por la cobertura aplicable restante; este resultado no acredita revocación o endpoints de escritura ajenos ni los demás FI pendientes.14/14 previo preservado, una sola empresa.

## 8. Documentación y entrega

- [x] 8.1 [S] Actualizar contrato final y tabla de funciones en la documentación vigente. Área/archivos: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md`, `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Exploracion/14-fecha-inicial-por-importacion.md`. Origen: D-12, RQ-12. Verificación: cada función creada/modificada incluye ruta, ubicación, parámetros y responsabilidad/retorno; inventario único enlazado.

- [x] 8.2 [S] Documentar publicación coordinada y retorno conservando lectores de operaciones nuevas. Área/archivos: `Doc/Tecnica/Opsxj/doc-128-importacion-actualiza-fecha-inicial/01-ResumenTecnico.md`, `Doc/Tecnica/Opsxj/doc-128-importacion-actualiza-fecha-inicial/04-ContratosIntegracion.md`. Origen: D-12, RQ-12. Verificación: la guía impide retorno incompatible con preparaciones/lotes abiertos sin migración o conversión silenciosa.

- [x] 8.3 [S] Consolidar evidencia por FI con estado, comando, resultado y límite real. Área/archivos: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/`, `Doc/Tecnica/Opsxj/doc-128-importacion-actualiza-fecha-inicial/05-PruebasEvidencia.md`. Origen: D-11, RQ-11. Verificación: matriz distingue EJECUTADO_OK/FALLIDO/NO_EJECUTADO y conserva datos de ejecución y secretos fuera de Git.

- [x] 8.4 [S] Validar artefactos y congelación final antes del cierre. Área/archivos: `openspec/changes/doc-128-importacion-actualiza-fecha-inicial/`, `tools/diagnostico/verify-radicacion-storage-freeze.cjs`. Origen: D-01, RQ-01. Verificación: openspec validate --strict, auditoría opsxj de refinement, git diff --check y D-RI-07 correctos; no archivar con integración exigida sin verificar.
