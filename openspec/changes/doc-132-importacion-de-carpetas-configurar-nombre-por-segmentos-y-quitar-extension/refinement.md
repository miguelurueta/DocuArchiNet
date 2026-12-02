<!-- opsxj:refinement version=1 state=approved -->

# DOC-132 — Refinamiento técnico

## Fuente y alcance

Ticket DOC-132; perfil legacy-webforms-vb. Inspección sobre 58834545 en la carpeta principal. [Fuente Jira íntegra](specs/importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension/jira-context.md) y prompt 03 del repositorio. La continuación solicitada concreta planificación, rutas y reutilización. approved acredita revisión técnica por Codex del diseño, requisitos y tareas; no firma humana de pruebas ni ejecución de producto, DDL, despliegue o E2E real.

## Contexto inspeccionado

PerfilImportacionJson usa JSON ASCII cerrado y huellas deterministas. ValoresElementoImportacion contiene solo Valores y Confirmar copia esos índices, por lo que el nuevo objetivo requiere transporte separado. El comprobador compara hoy nombre del inventario/índice/gabinete contra NombreEfectivo. ComposicionDocumentoImportacion compone V2; V1 conserva registro al final y necesita observación durable antes de la fase nueva. La guardia de conexiones comprueba estabilidad, no correspondencia física. El listado lee RA y el escritor DA. Diseño contiene inventario verificado de rutas existentes y nuevas propuestas.

## Decisiones aprobadas

| ID | Decisión verificable | Evidencia de código | Design | Requirement | Tasks |
| --- | --- | --- | --- | --- | --- |
| D-01 | Configuración opcional y compatible: NombreListadoDocumental se omite cuando no existe; modo COMPLETO o SEGMENTOS, separador literal, posiciones únicas 0..127 y QuitarExtension false en una configuración nueva. No es un índice ni un indicador global. | Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb; Services/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionJson.vb | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | Composición pura desde el original: Separar última extensión, dividir sin eliminar vacíos, seleccionar en orden original, unir con el mismo separador y anexar la extensión una vez si corresponde. Validar estructura y resultado en servidor; ensayo y preparación comparten resolvedor. | Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Objetivo sellado y acceso por archivo: El resultado opcional por archivo pertenece al plan y sus fragmentos; al confirmar se fija una prueba independiente por IDs en el diario existente. Reserva y recuperación leen esa prueba acotada, sin recalcular proveedores ni reconstruir el plan por cada archivo. | Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ControlFocal.vb | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Nombres independientes: Solo cambia registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO. NombreEfectivo, salida.NombreArchivo, gabinete, índice, formato, copia y bytes conservan la función DOC130. El nombre del listado siempre parte de NombreOriginal. | Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb; Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Intención y asignación idempotente en DA: Tras acreditar retorno y relaciones se registra intención durable ligada al intento. La operación DA bloquea por IDs, reautoriza, compara exactamente anterior/objetivo y actualiza una columna con parámetros. RA y DA tienen commits separados y reconocimiento posterior por evidencia. | Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Verificación y recuperación explícitas: Verificar retorno original antes de asignar y objetivo antes de confirmar. Recuperar únicamente la fase del mismo documento: ningún escritor adicional. V1 exige observación durable propia antes de asignar; si falta capacidad se rechaza antes del escritor, conservando V1 histórico. | Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb; Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Capacidad y origen comprobados: Acreditar capacidad real de columna e identidad física DA/RA antes del escritor y revalidar al asignar. GuardiaOrigenRecuperacionV2 solo prueba estabilidad de la sesión; no equivale a correspondencia. Sin prueba compatible se rechaza sin escritura alternativa. | Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionReconciliacionImportacion.vb; Gestion/ClassGaProducionDocumental.vb | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Caracterización y entrega progresiva: Fijar matriz, ejecutar base local y caracterización antes del producto, evidenciar fallos esperados de cada capacidad y comparar después. Reutilizar harness/E2E existentes, mantener escritor idéntico y separar evidencia local de ambiente real autorizado. | tests/doc110-perfil-importacion-behavior.test.cjs; tests/ImportacionCarpetasBehaviorTests.cs; tools/e2e/tests/doc111-importacion-carpetas.spec.cjs | D-08 | RQ-08 | Origen: D-08, RQ-08 |

## Requisitos verificables

| ID | Resultado observable | Escenario o criterio de aceptación | Riesgo/compatibilidad |
| --- | --- | --- | --- |
| RQ-01 | Configuración opcional del nombre | Ausencia compatible; Modos y posiciones; Estructura inválida; Persistencia del editor | Ruta sin configuración y evidencia histórica conservadas |
| RQ-02 | Composición del nombre original | Seis ejemplos; Orden y separador literal; Vacíos sin renumerar; Extensión y puntos; Límites de resultado; Ensayo sin efectos | Ruta sin configuración y evidencia histórica conservadas |
| RQ-03 | Objetivo persistido y sellado por archivo | Preparación clásica y segmentada; Manipulación detectada; Lectura focal; Fuente inmutable; Falta o duplicidad de prueba | Ruta sin configuración y evidencia histórica conservadas |
| RQ-04 | Independencia de destinos documentales | Campo exclusivo; Convivencia DOC130; Gabinete sin NOMBRE; Archivo y escritor intactos | Ruta sin configuración y evidencia histórica conservadas |
| RQ-05 | Asignación durable e idempotente | Intención antes de escritura; Asignación condicional; Ya satisfecho; Conflicto o revocación; Comparación binaria | Ruta sin configuración y evidencia histórica conservadas |
| RQ-06 | Recuperación por fase sin duplicar escritor | Retorno sin intención acreditada; Interrupción antes de asignar; Acuse DA o checkpoint perdido; Verificación por fase; V1 durable; Lecturas y consolidación | Una fase sin acreditar impide completar; nunca repetir escritor |
| RQ-07 | Capacidad y correspondencia del origen | Capacidad comprobada; Correspondencia no acreditada; Origen cambia después | Identidad física no acreditada bloquea antes del escritor |
| RQ-08 | Compatibilidad y verificación progresiva | Base antes del producto; Prueba nueva antes de su unidad; Consumidores y descarga; E2E real separada; Rollback de configuración | Ruta sin configuración y evidencia histórica conservadas |

## Resultado y trazabilidad

Ocho decisiones y requisitos, 38 escenarios, 45 tareas atómicas (16 S/29 M). Estado histórico del refinamiento: ninguna tarea de producto se marcaba ejecutada en esa revisión. La implementación posterior y el progreso actual se documentan en tasks.md y el acta local. Matriz, limitaciones de origen y cobertura de V1 explícitas. Criterio técnico de composición: orden original y mismo separador; no se atribuye aprobación del usuario a un orden arbitrario. Antes del producto se ejecutarán base/caracterización y los casos nuevos de su unidad. Sin cambios al escritor compartido ni a otras capacidades.
