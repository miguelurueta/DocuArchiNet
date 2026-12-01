<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Diseño DOC-130 — Nombre efectivo versionado

## Context

Inspección sobre `6004671b` en la carpeta principal, 2026-11-30. No se consultó la base operativa ni se autenticó la aplicación.

`AlmacenarArchivoMedido` valida `archivo.NombreOriginal` antes de reservar. La reserva y el inicio vuelven a leer revisiones bajo mutex de lote. `ComandoAlmacenamientoCarpetas` valida ese mismo nombre y exige que NOMBRE automático coincida con él. Los adaptadores clásico/V2 usan NombreOriginal para la copia, el escritor y el retorno; `LeerAlmacenamiento` lo contrasta con documento/inventario/gabinete. Por eso renombrar solo en UI o en Windows deja el error o rompe las comprobaciones.

`MaterializarValoresArchivo` utiliza NombreOriginal para reglas de fuente ARCHIVO y devuelve sin recalcular los valores ya fijados. El plan y sus huellas son históricos. El contrato V2 tiene forma cerrada y huellas canónicas; agregar campos a evidencias existentes modificaría su interpretación. Se decide persistir la corrección y el vínculo del intento por separado y adaptar consumidores explícitamente.

`PersistirCierreReservaSinInicio` acepta exactamente una reserva y ningún evento de inicio; conserva la detención y consolida dentro de la misma transacción. Su resultado no demuestra por sí solo que otro intento del archivo no haya producido efectos: la elegibilidad debe revisar el historial completo relevante. La señal escritorVivo también incluye RESERVADO; la solicitud de comprobación debe conservar el comportamiento de `8dea91d9`.

## Goals / Non-Goals

Resolver desde la ventana existente el nombre incompatible de un PDF recibido y conservar su registro, contenido, expediente y totales. El alcance no incluye eliminar/reemplazar bytes, cambiar tipología o índices ya fijados, admitir comillas, rehacer el plan o implementar DOC-131.

## Decisions

### D-01 — Identidad e historia inmutables

Persistir una corrección versionada fuera del plan y del original recibido; nombre efectivo = última corrección autorizada o NombreOriginal si no existe ninguna.

Garantía RQ-01: Cambiar el nombre conserva ArchivoId, RaizId, LoteId, ClienteArchivoId, RutaRelativa/RutaHash, NombreOriginal, staging, bytes, hash, expediente e inventario original.

Evidencia inspeccionada: ImportacionCarpetasModels.vb: ArchivoImportacionCarpetas; PerfilImportacionJson.HuellaPlan; AlmacenStagingImportacion.ExigirArchivo.

### D-02 — Autoridad operativa

Consultar y corregir mediante la sesión, token operativo, propietario, empresa y destino actuales; reautorizar antes del commit bajo el mismo orden de bloqueo del lote.

Garantía RQ-02: Una sesión caducada o un recurso ajeno se rechaza sin datos del archivo ni cambios; empresa proviene del contexto servidor aunque la instalación use una sola empresa.

Evidencia inspeccionada: ImportacionCarpetasRequestGuard; WebServiceImportacionCarpetas.EjecutarEntradaOperativa; CoordinadorImportacionCarpetas.ReautorizarFase; MySqlImportacionCarpetasRepository.AutorizarOperacion.

### D-03 — Elegibilidad antes del guardado

Aceptar solo RECIBIDO y NO_INICIADO, original conservado, raíz EXPEDIENTE_CONFIRMADO o PARCIAL con identidad de expediente comprobada y sin intento activo; exigir lote EN_CURSO, DETENIDO o PARCIAL sin escritores ni incertidumbres. Revisar historial/diario y admitir como antecedente únicamente ausencia de inicio o cierre RESERVA_CERRADA_SIN_INICIO probado.

Garantía RQ-03: RESERVADO requiere Recuperar archivo primero. EN_CURSO, INCIERTO, CONFIRMADO, un efecto previo incompatible o evidencia insuficiente impiden corregir; la antigüedad y escritorVivo no demuestran ausencia de efecto.

Evidencia inspeccionada: MySqlImportacionCarpetasRepository.Reconciliacion: PersistirCierreReservaSinInicio; CoordinadorImportacionCarpetas.MaterializarValoresArchivo; ControlArchivoIndependienteImportacion.EsNoDisponible.

### D-04 — Persistencia y concurrencia

Añadir historial append-only ra_integracion_nombre_correccion; serializar corrección y reserva con el mutex lote→raíz→archivo, CAS de revisiones y clave de operación única por archivo. Corrección, auditoría e incrementos de revisión de archivo/lote forman una sola transacción.

Garantía RQ-04: Una carrera deja una sola versión nueva; una repetición idéntica devuelve su resultado duradero incluso si una corrección posterior ya existe, sin sobrescribirla. Reusar clave con otro payload se rechaza.

Evidencia inspeccionada: MySqlImportacionCarpetasRepository.Control: ReservarIntentoDocumental/BloquearLoteRecepcion; RegistrarEventoControl; Sql/02-carga-carpetas-mysql51.sql.

### D-05 — Nombre fijado por intento

Añadir vínculo inmutable ra_integracion_intento_nombre para intentos con corrección, creado en la misma transacción que RESERVAR_INTENTO; fijar versión, nombre y proyección documental. Incluir su huella en SolicitudHash solo en la nueva ruta corregida; conservar la fórmula histórica sin corrección.

Garantía RQ-05: Preflight, reserva y checkpoints usan la misma revisión. Recuperar o verificar usa el vínculo del intento; un vínculo requerido ausente o discrepante produce rechazo o incertidumbre, nunca fallback silencioso al nombre actual.

Evidencia inspeccionada: CoordinadorImportacionCarpetas.Documento: AlmacenarArchivoMedido; MySqlImportacionCarpetasRepository.Control: ReservarIntentoDocumental; DocumentosAlmacenamientoV2Importacion.Preparar/Leer.

### D-06 — Validación del nombre

Reutilizar ValidarNombreDocumento y TextoLegacy; exigir PDF, longitud/capacidad/charset del destino, contención y compatibilidad Windows. Rechazar comillas, rutas, caracteres de control, nombres de dispositivo y colisiones incompatibles. Mostrar errores antes de reservar.

Garantía RQ-06: No quitar la restricción de comillas ni truncar/normalizar silenciosamente. Igual nombre en archivos distintos no prueba duplicidad: se conservan IDs, expediente y las reglas reales del destino.

Evidencia inspeccionada: ComandoAlmacenamientoCarpetas.ValidarNombreDocumento/ValidarDatos; ComandoCreacionExpedienteImportacion.TextoLegacy; PerfilImportacionCatalogAdapter.PrepararDatosAlmacenamiento/ValorCompatible.

### D-07 — Índices y tipología

Mantener ValoresPlan y ValoresEfectivos fijados como históricos y resolver ARCHIVO desde NombreOriginal. Proyectar por separado ValoresAlmacenamiento; solo el campo físico automático NOMBRE adopta el nombre efectivo, con valor anterior/nuevo y mapeo auditados. Tipología y demás índices no se recalculan por renombrar.

Garantía RQ-07: Una proyección requiere correspondencia única de metadatos y revalidación del catálogo vigente. Si otro índice derivado sigue siendo inválido o se pretende cambiar clasificación, rechazar sin alterar su procedencia.

Evidencia inspeccionada: CoordinadorImportacionCarpetas.Valores: MaterializarValoresArchivo; ResolvedorReglasPerfilImportacion.Resolver; ComandoAlmacenamientoCarpetas.ValidarDatos/EsCampoAutomatico; PerfilImportacionCatalogAdapter.Documento.

### D-08 — Consumo documental coherente

El comando de almacenamiento expone nombre efectivo y ValoresAlmacenamiento congelados, sin sustituir Archivo.NombreOriginal. Aplicarlos en copia, llamada legacy, retorno, gabinete, inventario, incorporación, comprobación final y reconciliación, conservando el hash de los bytes retenidos.

Garantía RQ-08: Los checkpoints V2 vinculan ValoresHash con la proyección fijada y conservan RecepcionHash/Original. Confirmación y consolidación actualizan el mismo archivo; no se reutiliza una carga externa como prueba.

Evidencia inspeccionada: AdaptadorDocumentoImportacion.ValidarCopia; AdaptadorDocumentoImportacion.ProtocoloV2/Legacy; PerfilImportacionCatalogAdapter.LeerAlmacenamiento; AlmacenStagingImportacion.Recuperacion; MySqlImportacionCarpetasRepository.DocumentoV2.

### D-09 — Interfaz y continuación explícita

Añadir Corregir nombre al detalle moderno existente con original, efectivo, motivo y explicación sobre índices. Consultar elegibilidad servidor, confirmar una sola mutación y refrescar el mismo recurso. Corregir no almacena ni levanta la detención.

Garantía RQ-09: Doble clic bloqueado, respuesta tardía descartada por lote/archivo/revisión/operación. Con acuse incierto consultar por clave; sin auto retry. Conservar Recuperar archivo, Reanudar importación y Continuar importación y resolución fuera de filtros.

Evidencia inspeccionada: ImportacionCarpetasApi.invocar; ImportacionCarpetas.js: acciones/operación vigente; ImportacionCarpetasVista: detalle y reservaLiberada; WebFormProducionDocumental.aspx.

### D-10 — Pruebas reutilizadas y E2E

Ampliar suites cliente, harness nativo y controladores E2E existentes. Ajuste de aceptación solicitado por el usuario2026-12-01: reutilizar la garantía común N01 y la aceptación acumulada N03 con prueba real previa, equivalencia del código compartido y pruebas específicas actuales; excluir N05 de la repetición E2E real sin retirar su cobertura local. N02 y almacenamiento corregido se sostienen en los resultados reales DOC130. El usuario aceptó expresamente cerrar N04 con cierre real previo y encadenamiento actual nativo, conociendo las diferencias de recuperación y la ausencia de recorrido conjunto IIS/lector SQL actual. Es aceptación limitada, sin equivalencia completa ni nueva E2E PASS. [Matriz y evidencia](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-reutilizacion-evidencia-20261201.md).

Garantía RQ-10: Mocks y build no sustituyen evidencia operativa de cambios específicos. Una prueba real anterior puede acreditar una garantía compartida si se comprueba su equivalencia y se documentan procedencia, alcance y límites; no se presenta como nueva E2E DOC130. Las exclusiones expresas se registran como tales, no como PASS. Primer fallo inesperado detiene, sin retry; controles antes/después exclusivamente SELECT y secretos efímeros fuera de Git.

Evidencia inspeccionada: tests/doc120-recuperacion-interfaz.test.cjs; tests/ImportacionCarpetasDocumentosV2BehaviorTests.cs; tools/e2e/tests/support/doc111-importacion-carpetas.cjs; doc117-almacenamiento.cjs; doc118-session-bridge.cjs.

### D-11 — Esquema y retorno

Entregar SQL manual MySQL 5.1 para las dos tablas InnoDB, verificando tipos/índices/charset, repetición e instalación parcial; no alterar JSON ni huellas históricas. Detectar capacidad incompleta y rechazar la corrección con mensaje explícito.

Garantía RQ-11: Instalar lectores antes de habilitar escrituras. Retorno a binarios antiguos queda impedido si hay correcciones o vínculos no compatibles; deshabilitar entradas nuevas conservando lectores/recuperación y aplicar corrección hacia adelante. DDL no se ejecuta en esta etapa.

Evidencia inspeccionada: Sql/02-carga-carpetas-mysql51.sql; Sql/09-control-focal-indice-mysql51.sql; MySqlImportacionCarpetasRepository.PreparacionEsquema; GestionDocumental-Docuarchi.net.vbproj.

### D-12 — Entrega y límites

Actualizar el inventario único, contratos, tabla de funciones, migración y evidencia por escenario; mantener DOC-131 independiente. Corregir no elimina, sustituye contenido, admite comillas ni altera el plan confirmado.

Garantía RQ-12: Registrar en Git lo verificado y comunicar sincronización; separar planificación, pruebas locales y ejecución real, sin utilizar el caso histórico como autorización.

Evidencia inspeccionada: Prompts/01-corregir-nombre-recibido.md; Diseno/design.md; Validacion/; Doc/Tecnica/Opsxj; AGENTS.md.

## Contratos propuestos

Dos operaciones en el ASMX existente: `ConsultarCorreccionNombre` y `CorregirNombreArchivo`. Son nombres nuevos de diseño; no existen en el producto en este corte. Ambas reutilizan `EjecutarEntradaOperativa`, sesión/token y `RespuestaPerfilImportacion`; no reciben actor, empresa, paths físicos ni IDs de documento aportados por el cliente.

Consulta: `{loteId, archivoId}` y, opcionalmente, `claveOperacion` para resolver un acuse perdido. Respuesta: identidad del recurso, nombre original/efectivo, versión de corrección (0 sin corrección), revisión de archivo/lote, elegible, motivos públicos, alcance sobre índices y resultado de esa clave si pertenece al recurso autorizado. El resultado histórico de una clave y la versión vigente se distinguen.

Mutación: `{loteId, archivoId, revisionArchivoEsperada, revisionLoteEsperada, versionCorreccionEsperada, claveOperacion, nombrePropuesto, motivo}`. IDs como strings canónicos, revisiones uint positivas y versión 0 inicial; clave `[A-Za-z0-9_-]{1,64}`. Nombre máximo 255 y límites más estrechos del destino; motivo obligatorio, máximo 500 caracteres sin controles. Forma cerrada, sin aceptar campos desconocidos. La mutación retorna la corrección confirmada y sus revisiones, nunca un documento guardado.

Errores: reutilizar ACCESO_DENEGADO/CONFLICTO_REVISION/SOLICITUD_INVALIDA y sus HTTP existentes; ampliar códigos públicos para NOMBRE_ARCHIVO_INVALIDO, CORRECCION_NO_PERMITIDA, OPERACION_REUTILIZADA y ESQUEMA_NO_DISPONIBLE manteniendo el sobre y mensajes saneados. Un fallo de transporte no se clasifica como rechazo cierto: consultar por clave antes de continuar. No añadir retry automático de escritura.

## Persistencia propuesta y transacción

`ra_integracion_nombre_correccion`: una fila inmutable por `(archivo_id, version)`, FK de archivo/lote/raíz coherentes, nombre original de referencia, nombre anterior, nombre propuesto, actor/empresa/destino, motivo, UTC, clave, huella de payload, evento de corrección y revisiones de entrada/salida. Clave única `(archivo_id, clave_operacion)` y acceso indexado a última versión. Verificar relación lote/raíz/archivo bajo mutex; los tipos numéricos deben igualar el esquema base. No introducir JSON nativo: documentos canónicos en texto según convenciones existentes y límites explícitos.

`ra_integracion_intento_nombre`: PK/FK intento, archivo, versión de corrección y huella/nombre/valores de almacenamiento fijados, mapeo comprobado y valores anterior/nuevo del automático NOMBRE. Solo se inserta junto con una reserva de archivo corregido; su diario referencia la misma versión/proyección. Una corrección posterior no muta esa fila. Versiones sin corrección conservan su ruta y preimagen de SolicitudHash; la ausencia de vínculo en un intento que requiere corrección es inconsistencia. Un intento anterior a la primera corrección conserva el original y su prueba histórica; su precedencia se demuestra por el orden del diario durable bajo mutex (evento de reserva anterior al primer evento de corrección), nunca solo por timestamps. No hereda la corrección actual.

La operación bloquea lote, raíz y archivo en el orden de `ReservarIntentoDocumental`. Reautoriza y comprueba esquema, pertenencia, revisiones, ausencia de escritores/incertidumbre y el historial antes de decidir. La repetición se resuelve por clave/payload autorizado antes de exigir revisiones ya consumidas; no modifica estado actual. Para una operación nueva, validar proyección y ausencia de colisiones antes del commit. Insertar historial, registrar `CORREGIR_NOMBRE_ARCHIVO`, aumentar revisiones de archivo/lote mediante CAS y devolver sus valores en la misma transacción. Estado, resultados, bytes, staging y detencion_solicitada quedan intactos. Dos nombres iguales sin cambio se rechazan sin crear una versión vacía.

No mantener una transacción SQL abierta durante operaciones físicas o llamadas legacy. Las comprobaciones externas de permisos/catálogo/destino se obtienen antes y se revalidan en el límite operativo; los datos/revisiones y su huella se contrastan dentro de la transacción. La autorización del escritor vuelve a comprobarlas antes del efecto, como hoy.

## Proyección y vínculo del intento

Separar en el comando `NombreEfectivo` y `ValoresAlmacenamiento` de `Archivo.NombreOriginal` y `Archivo.ValoresEfectivos`. La única sustitución documental permitida es NOMBRE automático cuando el mapeo físico autorizado lo acredita. Revalidar todas las reglas y capacidades sobre la proyección; no cambiar valores del plan ni reconsultar proveedores para recalcular tipología/índices por renombrar. Si esos valores son incompatibles, devolver un rechazo con el campo público; renombrar no los repara.

El coordinador consulta la corrección vigente antes de crear SolicitudHash. Para la ruta corregida, incluir versión/huella de nombre/proyección y revisión del archivo; el repositorio vuelve a derivar/contrastar todo al reservar. No confiar en un nombre enviado por el cliente para almacenar. El vínculo se recupera antes de construir comandos para guardar, verificar, finalizar o reconciliar. No mezclar una versión consultada antes de una carrera con otra leída después.

La evidencia V2 conserva su estructura y el original físico. Su ValoresHash corresponde a ValoresAlmacenamiento fijados; retención, preparación y repositorio deben comparar esa misma proyección, no los valores históricos sin adaptar. No reescribir documentos V2 existentes. Mantener el vínculo tras confirmación para consultas y comprobaciones futuras. Inventario documental de destino usa el efectivo; inventario de entrada, ruta de recepción y evidencias del original conservan el original. No atribuir un efecto por una búsqueda de nombre.

La corrección del nombre puede preceder a la materialización de índices: no ejecuta esa fase ni exige recalcular valores. Cuando aún no están fijados, la consulta explica que Preparar índices sigue siendo una precondición separada del guardado. Materializar conserva NombreOriginal; la proyección definitiva se valida y audita al reservar sobre los valores ya fijados. Si la corrección se consulta con valores fijados, puede mostrar su proyección como vista previa, sin que esa vista sustituya el vínculo transaccional del intento.

## Flujo de interfaz

Detalle de archivo → consultar elegibilidad → original/efectivo y explicación «La corrección cambia el nombre de almacenamiento; conserva la tipología y los índices del plan» → editar nombre y motivo → confirmar una corrección → consultar resultado. Cancelar no envía. Campos con etiquetas, errores asociados, foco restaurado y mensajes accesibles; no usar HTML sin escapar para nombres.

Ante reserva sin inicio, usar Recuperar archivo y consultar revisiones antes de corregir. Ante acuse perdido, mantener bloqueo local de mutación y consultar por la misma clave; no ofrecer guardar como si el rechazo fuera seguro. Cambiar filtros o cerrar/reabrir no borra el vínculo del recurso ni repite la operación. La continuación es otra acción explícita: Reanudar importación solo tras DETENIDO habilitado por servidor; Continuar importación conserva el recorrido de pausa existente.

## Risks / Trade-offs

Dos tablas adicionales evitan reescribir plan, recepción o evidencia V2, a cambio de comprobar un vínculo adicional en cada fase corregida. El mutex existente serializa correcciones y reservas; no se introduce otro lock incompatible. Se limita la corrección a un lote sin escritores/incertidumbre para evitar cambios con un guardado en vuelo; la UI explica el motivo y vuelve a consultar.

Los escritores legacy concatenan valores en parte de su ruta. Mantener TextoLegacy y el rechazo de comillas es obligatorio; toda nueva consulta de corrección usa parámetros. Corregir un nombre no garantiza que un índice derivado del original deje de ser inválido. Los gabinetes sin NOMBRE conservan el caso validado existente. La equivalencia de colisiones depende del destino (incluidos case/charset y dispositivo Windows); no imponer unicidad global por nombre de documento.

## Migration Plan

1. Capturar fixtures sintéticos de JSON/huellas y comportamiento sin corrección antes de ampliar modelos. Completar tabla de funciones e inventario.
2. Entregar `Sql/10-correccion-nombre-mysql51.sql` y guía manual: preflight SELECT, tipos y charset reales, InnoDB, claves/índices, comprobación de cada objeto y recuperación si solo se creó una tabla. CREATE IF NOT EXISTS no acredita definición correcta. DDL tiene commit implícito en MySQL 5.1; nunca simular rollback transaccional de esquema.
3. Verificar lectores y escritura nueva en ambiente descartable autorizado. Si no está listo el esquema, consulta indica capacidad no disponible y mutación rechaza; la importación sin corrección mantiene el contrato anterior. Para una ruta afectada por eventos CORREGIR_NOMBRE_ARCHIVO, pérdida de tablas/filas o vínculo requerido es inconsistencia y prohíbe fallback al original. Comprobar ese marcador durable existente al evaluar capacidad/lectura histórica. No habilitar la experiencia moderna por flags/listas de cuentas.
4. Implantación y E2E reales requieren autorización explícita. Conservar tablas y lectores si ya hay correcciones; para retirar la función, impedir nuevos comandos de corrección manteniendo recuperación. Evaluar intents corregidos y compatibilidad antes de cualquier retorno de binarios; preferir corrección hacia adelante.

## Open Questions

No quedan decisiones de producto sin definir en este corte. La definición física desplegada, las credenciales de prueba, el ambiente y datos descartables son comprobaciones/insumos de ejecución futuros; no se infiere su disponibilidad. El inventario y los tests deben comprobar los nombres de funciones propuestos al implementarlos.


## Implementación local — 2026-11-30

Implementados contratos, persistencia, vinculación de firma del intento, proyección, adaptadores/recuperación/consolidación y UI. Límite efectivo de 160 caracteres por staging; anuncio de contrato en bootstrap preserva servidores anteriores. 31/33 tareas locales, sin DDL, despliegue ni E2E reales. [Evidencia y límites](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-implementacion-local-20261130.md).

## Continuación E2E — 2026-11-30

Reutilizado el CLI/spec DOC111 mediante name-profile, controles DOC114, reapertura DOC119 y comprobador DOC117. 129/129 pruebas locales del soporte; subconjunto de un PDF preparado, sin conexiones, DDL ni despliegue. N01–N05 reales y cierre integral permanecen abiertos; 31/33. [Alcance ejecutable y límites](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc130-e2e-reutilizacion-20261130.md).
