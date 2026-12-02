# Inventario de implementación — DOC-110/111, revisión DOC-112

Estado vigente, 2026-11-02: rutas de la tabla comprobadas en el repositorio local. La existencia del archivo no acredita despliegue en todos los ambientes. La [matriz final DOC-111](../Validacion/doc111-matriz-final-20261102.md) distingue aceptación real, comprobación local/estática y capacidades no ejecutadas. Base integrada de referencia: main `40c5f55e`; la revisión documental no cambia el código.

La tabla conserva propietarios de la guía 00 y expande las rutas exactas. SQL permanece manual; la presencia de un script no acredita instalación en otro ambiente. Los parciales son partes de los mismos servicios/repositorios. No se crean capas ni un host desatendido por este inventario.

| Archivo exacto (relativo al repositorio) | Estado al 2026-11-02 | Propietario | Responsabilidad y consumidor |
|---|---|---|---|
| Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb | Existente; evidencia final DOC-111 | 04/07-A | Contexto operativo, manifiesto, snapshots, estados/resultados; servicios/repositorio. |
| Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasInterfaces.vb | Existente; evidencia final DOC-111 | 04/07-A | Puertos de perfil operativo, política, repositorio, staging y efectos; 06–11. |
| DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb | Existente; evidencia final DOC-111 | 06/07/10/11 | Requests/sobre y páginas; ASMX/ASHX y cliente. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasContextAdapter.vb | Existente; evidencia final DOC-111 | 06 | Identidad activa/empresa/facultad/recursos, sin administración implícita. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasRequestGuard.vb | Existente; evidencia final DOC-111 | 06/07-B | JSON/multipart y token por propósito/contexto; fachadas operativas. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorPerfilImportacionOperativa.vb | Existente; evidencia final DOC-111 | 06 | Lectura de publicación y valores con autoridad operativa; preparación/confirmación. |
| Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionInterfaces.vb | Existente; evidencia final DOC-111 | 02/06 | Puerto de lectura por propósito, sin otra configuración de perfil. |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb | Existente; evidencia final DOC-111 | 02/06 | Preservar semántica ADMINISTRACION; no convertir PuedeAdministrar en atajo. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlPerfilImportacionRepository.vb | Existente; evidencia final DOC-111 | 02/06 | Reutilizar lectura autorizada mediante puerto operativo, manteniendo mutaciones administrativas. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.vb | Existente; evidencia final DOC-111 | 02/06 | Reutilizar validación/consulta de catálogo sin exigir facultad administrativa al importador. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/MySqlProveedorDatosIndices.vb | Existente; evidencia final DOC-111 | 02/06 | Motor de consulta compatible; no elevar privilegios ni eludir política RA. |
| Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb | Existente; evidencia final DOC-111 | 02/06/08/09 | Resolución pura y diferidos, códigos textuales; evitar duplicar reglas. |
| Services/ProduccionDocumental/ImportacionCarpetas/LimitesImportacionCarpetas.vb | Existente; evidencia final DOC-111 | 04/06/07 | Política servidor validada/inyección; sin cuota no se habilita capacidad. |
| Services/ProduccionDocumental/ImportacionCarpetas/CanonizadorManifiestoImportacion.vb | Existente; evidencia final DOC-111 | 06 | Canonización, identidades, completitud y límites; preparación/recepción. |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | Existente; evidencia final DOC-111 | 06 | Abrir/preparar, contexto fijo, valores/elegibilidad/snapshot; fachada. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb | Existente; evidencia final DOC-111 | 07-A | Plan/confirmación/recepción/intentos/eventos/consulta; 06–11. |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb | Existente; evidencia final DOC-111 | 07-B | Confirmar/recibir y reconciliar parte/fila; ASMX/ASHX. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb | Existente; evidencia final DOC-111 | 07-B | Stream/contención/hash/cuota, original retenido y copias; recepción/09. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorExpedienteImportacion.vb | Existente; evidencia final DOC-111 | 08 | Fase de creación con comando explícito, inicio durable e incertidumbre; puerto estrecho ICreacionExpedienteImportacion, sin endpoint. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorExpedienteImportacion.Legacy.vb | Existente; evidencia final DOC-111 | 08 | Composición con autoridad/catálogos/repositorio y llamada nombrada a Conservación; conserva IDs ByRef en Finally. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ResultadoCreacion.vb | Existente; evidencia final DOC-111 | 10 | Checkpoint de creación en intento/raíz/lote/evento, repetición exacta e incertidumbre; mismo repositorio y tablas. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Barreras.vb | Existente; evidencia final DOC-111 | 10 | Evaluación pura de recepción por EXPEDIENTE/LOTE o parcial contra inventario confirmado, sin efectos. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Staging.vb | Existente; evidencia final DOC-111 | 10 | Revalidación física y autoridad antes de una reserva de creación; conserva rechazados/inciertos y no invoca adaptadores. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Creacion.vb | Existente; evidencia final DOC-111 | 10 | Una fase por raíz: recurso propio, idempotencia, preparación/reserva, relectura y creador con retención física; sin bucle documental o endpoint. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb | Existente; evidencia final DOC-111 | 10 | Una fase por archivo, histórico antes del disco, barreras compartidas, retención de originales y lectura del checkpoint; sin cierre de raíz/lote o endpoint. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Consolidacion.vb | Existente; evidencia final DOC-111 | 10 | Cálculo puro de estados desde todos los originales y pruebas terminales, sin fuentes/efectos o reconciliación automática. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reconciliacion.vb | Existente; evidencia final DOC-111 | 10.8 | Reconciliación explícita por intento/revisión con autoridad vigente y evidencia conocida; sin nuevos efectos. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Operaciones.vb | Existente; evidencia final DOC-111 | 10.11 | Fachada de una fase por recurso y proyección pública de reconciliación; sin encadenar efectos. |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.Limpieza.vb | Existente; evidencia final DOC-111 | 11.7 | Política explícita, revalidación y retiro de un original completo; consultas y diagnóstico no lo invocan. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Limpieza.vb | Existente; evidencia final DOC-111 | 11.7 | Bloqueo/rutas/hash privados y comprobación final SELECT, sin alterar almacenamiento legacy o exponer endpoint. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionLimpiezaOriginalImportacion.vb | Existente; evidencia final DOC-111 | 11.7 | Bloqueo/rutas/hash privados y comprobación final SELECT, sin alterar almacenamiento legacy o exponer endpoint. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Limpieza.vb | Existente; evidencia final DOC-111 | 11.7 | Diario preparado/concluido en eventos existentes, vista completa bloqueada y recuperación sin borrar metadatos. |
| tools/e2e/tests/support/doc111-importacion-carpetas.cjs | Existente; evidencia final DOC-111 | 13.4 | Capacidades y controles SELECT; sesión/transporte existentes, sin reenvío incierto. |
| tools/e2e/tests/doc111-importacion-carpetas.spec.cjs | Existente; evidencia final DOC-111 | 13.5 | Un recorrido REC-01/02 por EXPEDIENTE, LOTE y PARCIAL; aceptaciones reales con límites según matriz final. |
| tools/e2e/scripts/run-doc111-importacion-carpetas.cjs | Existente; evidencia final DOC-111 | 13.6–13.7 | Selector del paquete existente, --check sin efectos, autorización TTY y resumen saneado. |
| js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | Existente; evidencia final DOC-111 | 12.11 | Fases explícitas, detención/verificación sin replay y rama por relaciones confirmadas mediante helper existente, sin cambiar selección o duplicar nodos. |
| js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js | Existente; evidencia final DOC-111 | 12.11 | Fases explícitas, detención/verificación sin replay y rama por relaciones confirmadas mediante helper existente, sin cambiar selección o duplicar nodos. |
| js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js | Existente; evidencia final DOC-111 | 12.11 | Fases explícitas, detención/verificación sin replay y rama por relaciones confirmadas mediante helper existente, sin cambiar selección o duplicar nodos. |
| js/gestion/WebFormProducionDocumental.js | Existente; evidencia final DOC-111 | 12.11 | Fases explícitas, detención/verificación sin replay y rama por relaciones confirmadas mediante helper existente, sin cambiar selección o duplicar nodos. |
| webservice/WebServiceImportacionCarpetas.Composicion.vb | Existente; evidencia final DOC-111 | 10.11 | Avance/detención/reconciliación con guard operativo y composiciones existentes; alcance real/local según matriz final. |
| webservice/WebServiceImportacionCarpetas.asmx.vb | Existente; evidencia final DOC-111 | 10.11 | Avance/detención/reconciliación con guard operativo y composiciones existentes; alcance real/local según matriz final. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Reconciliacion.vb | Existente; evidencia final DOC-111 | 10.8 | Vista correlacionada, confirmación canónica CAS y consolidación en la misma transacción; replay sin eventos. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consolidacion.vb | Existente; evidencia final DOC-111 | 10 | Lectura acotada bajo bloqueo y consolidación CAS/eventos en transacción de checkpoint; conserva IDs, política, señal y totales. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDocumentoImportacion.vb | Existente; evidencia final DOC-111 | 10 | Mismos autoridad/repositorio/staging/límites y adaptador documental; sin modificar configuración o habilitar un worker. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCreacionImportacion.vb | Existente; evidencia final DOC-111 | 10 | Autoridad/repositorio/staging/adaptador existentes, mismas políticas servidor; no modifica configuración ni agrega rutas HTTP. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb | Existente; evidencia final DOC-111 | 06/10 | Materializa un archivo tras creación confirmada, resuelve solo pendientes y conserva valores previos; repetición sin proveedores. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Valores.vb | Existente; evidencia final DOC-111 | 07-A/10 | Vista propia comprobada por IDs y checkpoint CAS de valores/procedencia o rechazo; mismas tablas, sin escritura documental. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionPerfilImportacionOperativa.vb | Existente; evidencia final DOC-111 | 06/10 | Misma construcción de catálogo/proveedor/política para selección, preparación y materialización; sin nuevas rutas/configuración. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Barreras.vb | Existente; evidencia final DOC-111 | 10 | Lectura acotada de metadatos de raíz/archivo bajo bloqueo común; consulta previa y revalidación antes de iniciar creación. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoCreacionExpedienteImportacion.vb | Existente; evidencia final DOC-111 | 08 | Composición inmutable desde lote/raíz/intento y valores resueltos; preparación interna para el adaptador, sin invocación legacy. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Creacion.vb | Existente; evidencia final DOC-111 | 08 | Lectura de nombres por IDs confirmados y comprobación inversa bajo el alcance legacy; gabinete autorizado y responsable interno, sin efectos. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb | Existente; evidencia final DOC-111 | 09 | Comando inmutable, reserva nueva, copia PDF consumible con original retenido, llamada nombrada única y checkpoint; evidencia de efectos según matriz final. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.Legacy.vb | Existente; evidencia final DOC-111 | 09 | Comando inmutable, reserva nueva, copia PDF consumible con original retenido, llamada nombrada única y checkpoint; evidencia de efectos según matriz final. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb | Existente; evidencia final DOC-111 | 09 | Archivo/intento/snapshot y valores fijados, compatibilidad Integer/texto y conflictos con campos automáticos/técnicos. |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb | Existente; evidencia final DOC-111 | 09 | Nombres físicos, clase electrónica/PDF y SELECT de documento/inventario/incorporación/nombres/índices; no incorpora otra vez. |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Documento.vb | Existente; evidencia final DOC-111 | 10 | Inicio durable y resultado documental en intento/archivo/lote/evento, idempotencia y preservación de incertidumbre; sin nuevas tablas. |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.vb | Existente; evidencia final DOC-111 | 10 | Reclamo, una fase, barreras, detención/reconciliación; fachada. |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb | Existente; evidencia final DOC-111 | 11 | Lectura/páginas/CSV y diagnóstico/mantenimiento con política. |
| webservice/WebServiceImportacionCarpetas.asmx | Existente; evidencia final DOC-111 | 06–11 | Misma fachada; no servicio web paralelo. |
| generic_control/ImportacionCarpetasUpload.ashx | Existente; evidencia final DOC-111 | 07-B | Entrada multipart propia, no handler compartido. |
| generic_control/ImportacionCarpetasUpload.ashx.vb | Existente; evidencia final DOC-111 | 07-B | Guard y delegación, sin coordinación documental. |
| Gestion/WebFormProducionDocumental.aspx | Existente; evidencia final DOC-111 | 05 | Contenedor/entrada propios sin segundo árbol/formulario. |
| Gestion/WebFormProducionDocumental.aspx.vb | Existente; evidencia final DOC-111 | 05/06 | Contexto de apertura sin redirigir lotes por Session. |
| js/gestion/ImportacionCarpetas/InventarioImportacion.js | Existente; evidencia final DOC-111 | 05 | Colección File/raíces/identidades; manifiesto y selección repetible. |
| js/gestion/ImportacionCarpetas/ImportacionCarpetas.css | Existente; evidencia final DOC-111 | 05 | Estilos encapsulados, foco/adaptación. |
| Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/02-carga-carpetas-mysql51.sql | Existente; evidencia final DOC-111 | 07-A | DDL operativo/permiso revisado y manual; sin DDL runtime. |
| Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/02-aplicacion-carga-carpetas.md | Existente; evidencia final DOC-111 | 07-A | Pre/postcontroles SELECT, recuperación y límites de repetición. |
| tests/ImportacionCarpetasBehaviorTests.cs | Existente; evidencia final DOC-111 | Por capacidad | Modelo/servicio/guard, transiciones y fallos; arnés Framework existente. |
| tests/doc111-importacion-carpetas-client.test.cjs | Existente; evidencia final DOC-111 | 05/12 | Comportamiento cliente/contratos, reutilizando utilidades existentes. |
| tests/PerfilImportacionBehaviorTestRunner.cs | Existente; evidencia final DOC-111 | 12 | Invocar pruebas nuevas sin sustituir familias DOC-110. |
| tools/e2e/package.json | Existente; evidencia final DOC-111 | 12 | Comando focal; mismas dependencias/configuración/reporteros. |
| GestionDocumental-Docuarchi.net.vbproj | Existente; evidencia final DOC-111 | Cada entrega | Compile/Content de archivos efectivamente implementados, no incluir fixtures/secretos. |

## Registro histórico por componente — cortes 2026-10-28 a 2026-10-30

Los párrafos siguientes conservan la procedencia de cada corte. Expresiones como «pendiente», «deshabilitado», «sin carga real» o «candidato» describen ese instante y quedan subordinadas al estado vigente y a la matriz final del 2026-11-02. En particular, la exclusión XML adicional fue descartada por el usuario y no es un bloqueo vigente. La función de almacenamiento compartida y SII se conservan.


Verificación estructural DOC-111, 2026-10-28: el parcial `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Verificacion.vb` añade lectura por IDs conocidos y queda incluido en Compile/arnés. No es otro repositorio, no modifica legacy ni expone endpoint. Adelanta parte de 9.4 sin cerrarla ni invocar creación. La revisión de helpers y metadatos históricos se documenta en 15; controles SELECT en el documento SQL existente. Evidencia `Validacion/doc111-verificacion-expediente-local-20261028.md`; 9.3/9.4 abiertas, avance total 95/130.

Retención DOC-111, 2026-10-28: el servicio de consulta y sus DTO existentes incorporan diagnóstico paginado en seco de referencias registradas. No hay archivos productivos, repositorios, endpoints, configuración o permisos nuevos. El reloj es inyectable para pruebas; la duración opcional proviene de composición servidor. El puerto de consulta no dispone de borrado ni acceso a disco. Contrato 02 y `Validacion/doc111-retencion-diagnostico-local-20261028.md`; 11.7 permanece pendiente y almacenamiento intacto.

Recuperación DOC-111, 2026-10-28: se amplían el mismo puerto/repositorio/servicio/ASMX de consulta con ConsultarConfirmacionLote por plan, y el guard emite un espacio opaco para pistas del navegador ligado al contexto. El controlador existente persiste solo IDs, admite consulta por lote y vincula File reseleccionado a un recurso pendiente explícito. No se añaden tablas, archivos productivos, bibliotecas ni plataforma de pruebas. El archivo real de pruebas cliente es `tests/doc111-importacion-carpetas-client.test.cjs`, ampliado para 13.1–13.3. Contrato 02 y `Validacion/doc111-recuperacion-local-20261028.md`; 12.11 y efectos permanecen pendientes.

Interfaz DOC-111, 2026-10-28: se implementan `J/ImportacionCarpetasApi.js`, `J/ImportacionCarpetasVista.js`, `J/ImportacionCarpetas.css`, se amplía el controlador y se reutiliza el inventario previamente implementado. Se incluyen como Content. Producción añade RenderImportacionCarpetas/PreRender y un disparador de menú que delega en el módulo; ActivaCargaArchivos permanece intacto. El servicio de consulta expone su máximo de página ya configurado. Pruebas existentes de cliente se amplían con transporte simulado y Chromium local, sin runner/login/configuración nuevos. Evidencia `Validacion/doc111-interfaz-local-20261028.md`; 12.10/12.11 siguen pendientes y los writers documentales no se modifican.

Consulta DOC-111, 2026-10-28: se implementan `S/ServicioConsultaImportacion.vb` y el parcial `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consulta.vb` del mismo repositorio. Se registran Compile y arnés Framework existente. El ASMX incorpora consulta de lote/recursos y exportación CSV de página mediante guard operativo. Acciones públicas de lectura conservadoras, política explícita de tamaño de página y proyección sin evidencia privada. Contrato 02 y `Validacion/doc111-consulta-exportacion-local-20261028.md`; no se implementan limpieza ni efectos documentales.

Corte de control DOC-111, 2026-10-28: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Control.vb` es parte de la misma clase/repositorio y se registra como Compile junto con el arnés existente. Añade reserva documental y señal de detención; el coordinador integra autorización de esta última. Son capacidades internas sin invocación legacy ni endpoint nuevo. Evidencia y límites en `Validacion/doc111-reserva-detencion-local-20261028.md`; 10.9 sigue parcial y almacenamiento intacto/deshabilitado.

Carga individual: ActivaCargaArchivos, IniLoadPerson y FileUploadHandler compartidos. SII, sus adaptadores/repositorios/contratos y tablas no se modifican. Crear un archivo por fase solo al implementar su responsabilidad; no crear stubs para completar el inventario.

Registrar_Expediente_Conservacion y AlmacenamientoDocumentoProduccionDocumental son candidatos a invocación acotada; esta lista no los certifica como adaptadores seguros. La caracterización previa puede impedir usarlos y debe registrar una operación inferior compatible antes de habilitar efectos.

No se inventaría host/proyecto 13. Mantener estados y contratos en documentos comunes; cualquier cambio se refleja en consumidores, tareas y pruebas. La selección de nombres propuesta aquí está sujeta a revisión del refinamiento antes de código.

Transiciones y aislamiento DOC-111, 2026-10-28: `S/CoordinadorImportacionCarpetas.vb` implementa exclusivamente la tabla cerrada de las seis dimensiones; el repositorio aplica su validación a recepción. No invoca adaptadores ni implementa todavía barreras o ejecución documental. El almacenamiento permanece deshabilitado por la ventana de guardado XML posterior al commit y la falta de exclusión comprobada con escritores externos; TIFF/Multi-TIFF se rechaza. Caracterización en 15, estados en 03 y evidencia en `Validacion/doc111-transiciones-aislamiento-20261028.md`.

Actualización DOC-111, 2026-10-28: `ServicioPreparacionImportacion.vb` implementa apertura, cálculo y persistencia del plan; `ServicioRecepcionImportacion.vb` incorpora confirmación revalidada (recepción de bytes aún pendiente). `MySqlImportacionCarpetasRepository.vb` mantiene un único repositorio y añade lectura preventiva de candidatos y referencia autorizada del plan. El ASMX existente incorpora PrepararPlan/ConfirmarPlan a su dispatcher operativo. Los componentes VB están registrados en Compile. Contratos vigentes en 02/06 y evidencia en `Validacion/doc111-plan-confirmacion-20261028.md`; no se añaden tablas, runners ni endpoints de adaptadores documentales.

Staging DOC-111, mismo día: `I/AlmacenStagingImportacion.vb` implementa el puerto interno de recepción/verificación/copia con recursos de servidor, escritura acotada, PDF validado con iTextSharp existente y original retenido independiente. Se registra Compile y se prueba con streams/archivos sintéticos en el arnés Framework previo. No se integra aún al servicio o al handler multipart ni confirma filas de recepción. Evidencia: `Validacion/doc111-staging-privado-20261028.md`.

Recepción DOC-111, corte posterior del mismo día: se integra staging al servicio mediante IRecepcionArchivosImportacionRepository, implementado en el repositorio operativo existente. Se añaden lectura autorizada archivo/lote, reserva de intentos RECEPCION, confirmación transaccional, reenvío y reconciliación interna. El handler previsto `generic_control/ImportacionCarpetasUpload.ashx[.vb]` se incluye como Content/Compile y delega guard/servicio. El resultado del intento incorpora evidencia tipada de recepción. No se habilitan reclamaciones documentales, otros repositorios, migraciones o configuración automática. Evidencia local: `Validacion/doc111-recepcion-integrada-local-20261028.md`; MySQL/HTTP reales pendientes.

## Delta DOC-113 — ventana integrada, 2026-11-03

Se reutilizan las rutas de producto del inventario, incluyendo etapas, estado, API, vista, inventario y seguimiento ya integrados por DOC-111. El único archivo de producto corregido en este corte es ImportacionCarpetas.js: validación de datos anidados y retorno de foco. Las nuevas rutas fueron propuestas en refinamiento y ahora existen localmente; no acreditan aceptación real.

| Archivo exacto | Estado | Propietario | Responsabilidad |
|---|---|---|---|
| tools/e2e/tests/doc113-ventana-importacion.spec.cjs | Implementado localmente; real NO_EJECUTADO | 05 / DOC-113 | UI-01/02/03 por gestos reales, controles SELECT y evidencia saneada. |
| tools/e2e/tests/support/doc113-ventana-importacion.cjs | Implementado localmente | 05 / DOC-113 | Selección en árbol existente, fixtures, frontera de operaciones y controles reutilizados. |
| tools/e2e/scripts/run-doc113-ventana-importacion.cjs | Implementado localmente | 05 / DOC-113 | Selector fino con consola/credenciales/proceso hijo compartidos, sin login o plataforma paralelos. |
| tests/doc111-importacion-carpetas-client.test.cjs | Ampliación de suite existente | 05 / DOC-113 | Respuestas malformadas y retirada del host; 15 pruebas locales aprobadas. |
| tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs | Ampliación compatible | 05 / DOC-113 | Autorización, saneamiento, delegación y controles; 43 pruebas locales aprobadas. |
| tools/e2e/tests/support/doc110-code-evidence.cjs | Extensión compatible del helper existente | 05 / DOC-113 | Ámbito de evidencia explícito; el ámbito predeterminado DOC-110 se conserva. |

El comando se registra en tools/e2e/package.json y reutiliza su configuración/reporteros, openSession y authenticated-workflow-session, interactive-e2e-console y el puente DSN SELECT existentes. No se añade .env ni se duplican catálogos/repositorios.

## Delta DOC-114 — preparación existente y pruebas focales

Propietario 06. Se reutilizan ServicioPreparacionImportacion (Abrir/ListarPerfiles/CalcularPlan/Preparar/EvaluarElegibilidad), CanonizadorManifiestoImportacion, CoordinadorProveedorIndices y ResolvedorReglasPerfilImportacion; DTOs operativos y WebServiceImportacionCarpetas existentes. Autoridad/guard/catálogos en Infrastructure/ProduccionDocumental/ImportacionCarpetas; MySqlImportacionCarpetasRepository.GuardarPlan/ObtenerPlan es el repositorio único de 07. No se añade motor, DTO, tabla, protocolo fragmentado ni efecto documental.

| Ruta exacta | Estado actual | Responsabilidad / consumidores |
|---|---|---|
| tools/e2e/tests/support/doc114-plan-importacion.cjs | Implementado localmente; no E2E real | Cliente de preparación con presupuesto/operaciones acotadas, aserciones y SELECT del plan/ausencia de efectos. |
| tools/e2e/fixtures/doc114-plan-cases.json | Metadatos sintéticos locales | Dos formatos, valores/incidencias, políticas y negativos; necesita contraste con publicaciones autorizadas antes de ejecutar. |
| tools/e2e/tests/doc114-plan-importacion.spec.cjs | Propuesto, no creado | PLAN-01/02/03 sobre servidor real con evidencia propia. |
| tools/e2e/scripts/run-doc114-plan-importacion.cjs | Propuesto, no creado | Selector fino delegado en consola/proceso compartidos. |
| tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs | Ampliado localmente | Tres regresiones de autorización, resultado/identidad/diferidos y controles SELECT. |

Se reutilizan package.json/playwright.config.cjs/reporteros, openSession/authenticated-workflow-session, interactive-e2e-console y doc32-e2e-odbc. El cliente HTTP seguro es safePost de doc110-safe-request.cjs, sin retries. No se ejecuta runRec ni se duplica autenticación. El puente de revocación DOC-110 existente solo actúa sobre ADMINISTRAR_PERFILES_IMPORTACION: no prueba revocación de IMPORTAR_CARPETAS sin una extensión compatible o procedimiento operativo concreto y autorizado. No se ejecutó ese puente.

### DOC-114 — estado del soporte focal

Las rutas propuestas de suite y selector ya existen localmente: tools/e2e/tests/doc114-plan-importacion.spec.cjs y tools/e2e/scripts/run-doc114-plan-importacion.cjs. Complementos concretos: tools/e2e/profiles/doc114-plan-session.profile.example.json (datos de sesión ilustrativos) y tools/e2e/tests/doc114-permission-bridge-local.ps1 (prueba sin BD del puente por AST). La extensión compartida afecta doc110-permission-db.ps1 y doc110-permission-revocation.cjs, manteniendo el modo administrativo y agregando únicamente el permiso operativo con autorización/recuperación separadas. El inventario anterior describía el corte inicial; no acredita nuevas rutas pendientes cuando esta nota las identifica como locales. Ninguna de estas implementaciones locales implica E2E real, cambios de permisos o publicación.

### DOC-114 — publicador de recursos

`tools/e2e/tests/support/doc114-published-test-profiles.cjs` prepara únicamente las dos copias autorizadas. Reutiliza `createProfileAdministrator` extraído de `doc111-partial-profile.cjs` y el modo lector de `doc114-plan-importacion.cjs`. Regresión específica en `tools/e2e/tests/doc114-published-test-profiles.test.cjs`; no añade backend, configuración de despliegue ni preparación automática de planes. Alcance y evidencia: `Validacion/doc114-recursos-propuestos-20261103.md` y `Validacion/doc114-publisher-local-20261103.json`.

### DOC-114 — versión adicional por referencia

`tools/e2e/tests/support/doc114-reference-test-version.cjs` ejecuta el delta autorizado del perfil B, reutilizando `createProfileAdministrator` y el lector operativo. `tools/e2e/tests/doc114-reference-test-version.test.cjs` cubre autorización, alcance, historial y operaciones inciertas. No cambia backend ni catálogos; evidencia en `Validacion/doc114-b-version-ready-20261103.json`.

### DOC-114 — controles SELECT y fases

`tools/e2e/tests/doc114-plan-controls.test.cjs` verifica el control por empresa del inventario, correlación con gabinete/documento/expediente, diagnóstico cerrado y detención anterior al HTTP cuando falla un control. `runPlanSession` informa fases al checkpoint de la suite sin valores privados. Evidencia: `Validacion/doc114-plan01-controls-fix-20261103.json`.

### DOC-114 — equivalencia de serializadores

`comparePreparationDocuments` del soporte focal compara documentos persistidos frente a ASMX respetando solo los atributos NullValueHandling.Ignore de Proveedor/Procedencia. `tools/e2e/tests/doc114-plan-serialization.test.cjs` asegura que los otros campos, IDs y procedencias configuradas sigan siendo estrictos. Evidencia: `Validacion/doc114-plan11-review-ready-20261103.json`.

### DOC-114 — continuación sin repetir preparación

El soporte focal añade readExisting/validateResumePlan para revalidar el primer caso PLAN-01 por ID/huella y SELECT; el runner transmite la referencia sin alterar el perfil base ni añadir otra plataforma. Suite y selector distinguen planes conservados de llamadas nuevas y registran referencia/progreso. Tres pruebas locales en el driver acreditan seis nuevas preparaciones y primer plan intacto, rechazo de deriva/alcance y límites del selector. Evidencia: `Validacion/doc114-plan01-resume-ready-20261103.json`.

### DOC-114 — cierre técnico y procedencia

Suite y selector focales ejecutados con PASS real PLAN-01/02/03; planes11–23 conservados y permiso operativo restaurado. Sin archivos VB/proyecto/DDL/SII/configuración de producto modificados. Las extensiones de soporte/test son del prompt06, reutilizando autenticación/consola/configuración/SELECT/puente del repo. Informe actual y matriz6RQ/17escenarios: `Validacion/doc114-final-report-20261103.md` y `Validacion/doc114-requirement-coverage-20261103.json`. Los apartados previos de propuestas/no ejecución son cortes históricos.


## Delta DOC-115 — refinamiento de 07-A/07-B, 2026-11-03

Este corte propone verificación diferencial; no implementa ni ejecuta recepción. El diseño OpenSpec referencia este mapa y los contratos comunes sin sustituirlos.

| Ruta exacta | Propietario | Estado | Responsabilidad / consumidores |
| --- | --- | --- | --- |
| Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/02-carga-carpetas-mysql51.sql | 07-A | Existente | Esquema único; repositorio operativo; usuario aplica manualmente |
| Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/02-aplicacion-carga-carpetas.md | 07-A | Existente | Pre/postcomprobaciones y recuperación DDL |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.vb | 07-A | Existente | Plan, lote, inventario, recepción e intentos; 06–11 consumen sus puertos |
| Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasInterfaces.vb | 04/07 | Existente | Puertos compartidos consumidos por servicio/coordinador |
| DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb | 06/07/10/11 | Existente | ConfirmarPlan/RecibirArchivo y respuestas; ASMX/ASHX |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb | 07-B | Existente | Autoridad/confirmación/recepción/reconciliación interna |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb | 07-B | Existente | Original retenido, hash, cuota y exclusión; 09 consume referencia controlada |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasRequestGuard.vb | 06/07-B | Existente | Protección JSON/multipart compartida |
| generic_control/ImportacionCarpetasUpload.ashx.vb | 07-B | Existente | Handler del receptor; no sustituye handler legacy |
| webservice/WebServiceImportacionCarpetas.asmx.vb | 02/06/07/10/11 | Existente | Fachada pública; sin endpoints adicionales de prueba |
| tests/ImportacionCarpetasBehaviorTests.cs | 07/10 | Existente | Caracterización con dobles/staging real, no MySQL real |
| tools/e2e/tests/doc115-recepcion-importacion.spec.cjs | 07-B | Nuevo implementado localmente | Escenarios RECIB-01/02/03 en config existente |
| tools/e2e/tests/support/doc115-recepcion-importacion.cjs | 07 | Nuevo implementado localmente | Soporte mínimo; delega sesión y autoridad existentes |
| tools/e2e/scripts/run-doc115-recepcion-importacion.cjs | 07-B | Nuevo implementado localmente | Selección de escenarios sin autenticación paralela |
| tools/e2e/fixtures/doc115-recepcion-cases.json | 07-B | Nuevo implementado localmente | Casos sintéticos sin perfiles productivos fijos |
| tests/doc115-recepcion-contracts.test.cjs | 07 | Nuevo implementado localmente | Regresión local de selección/controles/saneamiento |
| Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc115-recepcion-plan.md | 07 | Nuevo en refinamiento | Matriz de casos/estado, responsable y límites |

Actualización DOC-115: la aprobación posterior habilitó implementación local. Las cinco rutas nuevas de pruebas/soporte ya existen; el producto VB y el DDL permanecen sin cambios. La extensión de tools/e2e/tests/support/doc114-plan-importacion.cjs solo admite scopes RECIB en su cliente de preparación y conserva consumidores PLAN. Las ejecuciones MySQL y HTTP siguen sin autorización específica.


## DOC-115 — modo de integración 07-A, 2026-11-04

| Ruta | Propietario | Estado | Responsabilidad / consumidores |
| --- | --- | --- | --- |
| tests/ImportacionCarpetasRepositoryIntegrationTests.cs | 07-A | Nuevo local | Parcial del harness C# existente; transacciones reales bajo autorización, no endpoint |
| tests/doc115-07a-runner.test.cjs | 07-A | Nuevo local | Guards de autorización y compatibilidad de modos, sin BD |
| tools/e2e/scripts/support/doc115-repository-integration.ps1 | 07-A | Nuevo local | Ejecución acotada y controles SELECT; invocado por el runner existente |
| tools/e2e/scripts/run-doc111-persistence.ps1 | 07-A | Existente ampliado | Modo Doc115; modos previos conservan sus autorizaciones originales |

El compilador existente incluye la nueva parcial, sin proyecto ni referencias de producto nuevos. RunRollbackIntegration conserva su firma anterior y agrega una sobrecarga de test que recibe el plan confirmado, eliminando la dependencia del ID fijo 1 para el modo nuevo. La ruta normativa de contratos y el esquema operativo único se conservan.

## Diagnóstico ODBC del ejecutor DOC-115

| Ruta | Propietario | Estado | Responsabilidad |
| --- | --- | --- | --- |
| tools/e2e/scripts/support/doc115-readonly-failure.ps1 | 07-A | Nuevo, validado localmente y en ejecución | Clasificación cerrada ODBC para el ejecutor, sin SQL ni secretos |

Cierre técnico DOC-115 del 2026-11-04: 07-A y RECIB-01/02/03 ejecutados con resultados saneados. La tabla nueva es soporte de pruebas, no una operación pública ni una capa de producto adicional. Ver los informes de fase en Validacion/.

## Delta DOC-116 — aceptación local

Fuente de revisión: copia local principal. No se altera el adaptador existente. Estado y límites en Validacion/doc116-e2e-local-20261105.md.

| Ruta | Estado | Propietario y responsabilidad |
| --- | --- | --- |
| tools/e2e/tests/support/doc116-expedientes-importacion.cjs | Implementado y verificado localmente; no acredita aceptación real | 08 / DOC116; soporte, selector o prueba acotada de creación según su ruta |
| tools/e2e/tests/doc116-expedientes-importacion.spec.cjs | Implementado y verificado localmente; no acredita aceptación real | 08 / DOC116; soporte, selector o prueba acotada de creación según su ruta |
| tools/e2e/scripts/run-doc116-expedientes-importacion.cjs | Implementado y verificado localmente; no acredita aceptación real | 08 / DOC116; soporte, selector o prueba acotada de creación según su ruta |
| tools/e2e/fixtures/doc116-expedientes-cases.json | Implementado y verificado localmente; no acredita aceptación real | 08 / DOC116; soporte, selector o prueba acotada de creación según su ruta |
| tests/doc116-expedientes-contracts.test.cjs | Implementado y verificado localmente; no acredita aceptación real | 08 / DOC116; soporte, selector o prueba acotada de creación según su ruta |
| tests/doc116-tree-selector.test.cjs | Implementado y verificado localmente; no acredita aceptación real | 08 / DOC116; soporte, selector o prueba acotada de creación según su ruta |

El comando se agrega al paquete E2E existente. El puente local administrativo permanece intacto y EXP03 no se ejecuta sin mutador seguro; no se copia la variante de main sobre el archivo local. No se añaden endpoints de falla ni otro creador.

### DOC116 — permiso de nivel compuesto localmente

Se agregan tools/e2e/scripts/support/doc116-level-permission.ps1, tools/e2e/tests/doc116-level-permission-local.ps1 y tests/doc116-level-permission.test.cjs. Se amplían de forma acotada el puente doc110-permission-db.ps1 y su cliente doc110-permission-revocation.cjs, preservando las variantes existentes de cada copia. EXP03 queda compuesto con recuperación y lectura independiente, no ejecutado contra MySQL. Estado/evidencia actual: Validacion/doc116-exp03-local-20261105.md. No cambia producto/almacenamiento ni se importan cambios de main sobre la copia local.

### DOC116 — corte consolidado de aceptación 2026-11-05

Implementados setup/selector/suite de creación y factoría nativa compartida doc116-level-bridge.cjs. EXP01 PASS real, EXP02 cliente PASS parcial y EXP03 PASS real con permiso 629 restaurado. No hay cambios del creador/almacenamiento ni garantías nuevas del XML descartado. Matriz/SHAs/bloqueos vigentes: Validacion/doc116-expedientes-matriz.md y doc116-verificacion-final-20261105.json. EXP02 interno sigue NOT_COMPOSED/NO_EJECUTADO; aceptación global/archivo bloqueados. Los cortes anteriores permanecen históricos.

<a id="doc128-inventario"></a>

## DOC128 — Inventario previo de fecha inicial por importación

Refinamiento técnico del 2026-11-27, base local ff9d3823. Este es el único inventario detallado de rutas DOC-128; la exploración y OpenSpec lo enlazan. «Modificar» es una previsión de implementación, no una afirmación de código cambiado. El prompt 13 no es dependencia y el 15 es independiente.

| Archivo exacto | Condición | Responsabilidad / consumidores | Origen |
| --- | --- | --- | --- |
| DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb | Modificar existente | Raíz HTTP y resumen clásico opcionales; ASMX y preparación. | D-03/D-06 |
| DTOs/ProduccionDocumental/ImportacionCarpetas/PreparacionSegmentadaDtos.vb | Modificar existente | Estado/revisión opcionales; consultas y ventana. | D-06 |
| Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb | Modificar existente | Raíz persistible; canonizador, partes y plan. | D-03 |
| Modelo/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionModels.vb | Modificar existente | Ejemplo tipado; ensayo y resolvedor. | D-03 |
| Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb | Modificar existente | Estructura y resolución; publicación, preflight y validador común. | D-02/D-03/D-07 |
| Services/ProduccionDocumental/ImportacionCarpetas/ValidadorPerfilImportacion.vb | Verificar; ajustar solo con necesidad demostrada | Publicación valida estructura sin exigir fecha de lote; administración. | D-02 |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb | Modificar existente | Copia del ejemplo y diagnóstico; ensayo administrativo. | D-02/D-08 |
| Services/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionJson.vb | Verificar sin cambiar algoritmo/ajustes globales | Lector cerrado, publicación y huella plan1; repositorios/servicios. | D-01/D-03 |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorProveedorIndices.vb | Verificar sin ampliar consultas | Paso del ejemplo y procedencia; ensayo y resolución operativa. | D-02/D-07 |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | Modificar existente | Comprobación común, proyecciones y ResolverRaiz; ASMX y segmentación. | D-04/D-06 |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb | Modificar existente | Registrar/Validar/Sellar/Estado/Revision; preparación segmentada y consultas. | D-05/D-06 |
| Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb | Modificar existente | Control bajo bloqueo en validación/sellado; partes/inventario; servicio segmentado. | D-05 |
| Services/ProduccionDocumental/ImportacionCarpetas/CanonizadorManifiestoImportacion.vb | Verificar sin cambiar contrato global | Preservación de propiedad y tamaño; preparación clásica/segmentada. | D-01/D-04 |
| Services/ProduccionDocumental/ImportacionCarpetas/PlanSegmentadoImportacionJson.vb | Verificar sin cambiar algoritmo | Clonado/fragmentos/reconstrucción/huellas; plan esquema2 y recuperación. | D-01/D-05 |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb | Verificar sin cambiar contratos | Confirmación del plan; entrada operativa existente. | D-07 |
| Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb | Verificar sin recalcular PREFLIGHT | Materialización diferida y herencia; coordinador. | D-07 |
| Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb | Verificar sin ampliar inventarios | Consulta/confirmación del lote; ventana de recuperación. | D-06/D-07/D-10 |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoCreacionExpedienteImportacion.vb | Verificar sin modificar escritor o firma | Consume ValoresPlan y validador común; adaptador de creación. | D-07 |
| Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasRequestGuard.vb | Verificar sin relajar controles | JSON cerrado/CSRF/límites; entrada ASMX. | D-10 |
| webservice/WebServiceImportacionCarpetas.asmx | Verificar sin nueva entrada | Servicio existente; clientes perfil/importación. | D-10 |
| webservice/WebServiceImportacionCarpetas.asmx.vb | Modificar proyección y enlace de PrepararPlan; sin nuevo endpoint | Contenedor JSON Object con XmlElement del DTO para XML; presencia tipada y cuerpo releído por guard cerrado existente; proyección localizada de respuesta. | D-03/D-06/D-10 |
| webservice/WebServiceImportacionCarpetas.PreparacionSegmentada.vb | Modificar enlace de RegistrarPartePreparacion | Evita convertir objetos/arrays de fecha antes del guard; mantiene DTO interno, XML tipado, límites y ejecución existentes. | D-05/D-10 |
| webservice/WebServiceImportacionCarpetas.Composicion.vb | Verificar sin cambiar activación | Composición de servicios; ASMX. | D-10 |
| js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js | Modificar existente | Nuevo origen, normalización, ejemplo y obligatoriedad efectiva; administración. | D-08 |
| js/gestion/ImportacionCarpetas/PerfilImportacionEditor.css | Verificar; ajustar solo si accesibilidad lo exige | Presentación del editor conservada; administración. | D-08 |
| js/gestion/ImportacionCarpetas/PerfilImportacionApi.js | Verificar sin otro cliente | Transporta ejemplo tipado; editor. | D-08 |
| js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | Modificar existente | Fecha por ventana/raíz, invalidación y recuperación; vista/motor. | D-09/D-06 |
| js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js | Modificar existente | Particionado/vigencia/recuperación; ventana. | D-05/D-09 |
| js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js | Modificar existente | Calendario, revisión y distinción de persistencia; usuario. | D-09/D-06 |
| js/gestion/ImportacionCarpetas/ImportacionCarpetas.css | Modificar solo estilos necesarios | Calendario accesible/móvil dentro de la ventana existente. | D-09 |
| js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js | Verificar sin otro cliente | Payload/respuestas y nuevos diagnósticos de fecha; mismo cliente/transporte. | D-03/D-10 |
| js/gestion/ImportacionCarpetas/InventarioImportacion.js | Verificar sin rediseñar inventario | Cambios de inventario invalidan revisión; ventana. | D-09 |
| Gestion/WebFormProducionDocumental.aspx | Modificar existente | Versiones de recursos cambiados; carga de interfaz. | D-12 |
| GestionDocumental-Docuarchi.net.vbproj | Verificar; no VB nuevo previsto | Compile/Content y build real net461; MSBuild/publicación. | D-11/D-12 |
| tests/doc110-perfil-importacion-behavior.test.cjs | Ampliar existente | VB real, huellas, resolución, persistencia y consumidores con dobles. | D-01–D-07/D-10/D-11 |
| tests/PerfilImportacionReglasBehaviorTests.cs | Ampliar existente | Casos .NET de compatibilidad y nueva fuente; runner de comportamiento DOC110. | D-01/D-02/D-03 |
| tests/PerfilImportacionServiceBehaviorTests.cs | Ampliar existente | Copia tipada del ensayo con clasificación, publicación y ausencia de escrituras en ensayo. | D-02/D-08 |
| tests/ImportacionCarpetasPreparacionSegmentadaBehaviorTests.cs | Ampliar existente | Casos .NET de preparación, recuperación, consumidores y respuestas; runner DOC110. | D-04–D-07/D-10 |
| tests/ImportacionCarpetasBehaviorTests.cs | Ampliar arnés existente | Binding JavaScriptSerializer con firmas reales, rechazo HTTP de objetos/arrays, guard/CSRF/sesión/límites y equivalencia de esquema XML de entrada. | D-03/D-06/D-10 |
| tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc128-compatibilidad.json | Nuevo sintético; capturado antes de ampliar modelos | Expectativas sintéticas capturadas antes de ampliar modelos; arnés de comportamiento. | D-01 |
| tests/doc110-perfil-importacion-editor.test.cjs | Ampliar existente | Editor/normalización/obligatoriedad/accesibilidad; publicados comprueban bloqueo efectivo de todos los campos mediante :disabled, incluido fieldset. | D-08 |
| tests/doc110-perfil-importacion-client.test.cjs | Ampliar existente | Contrato del ensayo/errores/cliente. | D-08 |
| tests/doc111-importacion-carpetas-client.test.cjs | Ampliar existente | Calendario por perfil y revisión obsoleta. | D-09 |
| tests/doc120-preparacion-segmentada.test.cjs | Ampliar existente | Partes, fecha única y recuperación/idempotencia. | D-05/D-06 |
| tests/doc120-preparacion-tamano.test.cjs | Ampliar existente | Presupuesto de tamaño con el campo opcional. | D-05 |
| tests/doc120-segmentada-browser.test.cjs | Ampliar existente | Interacciones, recarga y respuesta tardía; UI-HISTORICO alterna CONSTANTE/CARPETA e IMPORTACION sin preparar. | D-01/D-06/D-09 |
| tests/support/doc120-segmentada-browser.cjs | Ampliar existente | Respuesta sintética de estado/revisión con fecha para pruebas del navegador sin HTTP. | D-06/D-09 |
| tests/support/doc120-coordinacion-browser.cjs | Ampliar opción de fixture existente | Perfil sintético con fuente IMPORTACION para recorrer ventana real de navegador sin servidor. | D-09 |
| tools/e2e/tests/doc110-perfil-importacion.spec.cjs | Ampliar existente | Publicación/ensayo/reglas históricas; suite E2E actual. | D-11 |
| tools/e2e/tests/doc111-importacion-carpetas.spec.cjs | Ampliar existente | FI de importación/recuperación; suite E2E actual. | D-11 |
| tools/e2e/tests/support/doc111-importacion-carpetas.cjs | Ampliar existente | Fixtures/operaciones y controles SELECT; suite actual. | D-11 |
| tools/e2e/tests/support/doc114-plan-importacion.cjs | Ampliar existente | Preparación/revisión y comprobaciones del plan; suites existentes. | D-11 |
| tools/e2e/tests/doc114-plan-controls.test.cjs | Ampliar existente | Lectura histórica de ambos esquemas, aislamiento SELECT y rechazo de fragmentos alterados, sin HTTP. | D-01/D-11 |
| tools/e2e/tests/support/doc119-second-accounts.cjs | Ampliar existente | Calificar solo la cuenta introducida en consola para otro propietario o falta de permiso dentro de una misma empresa; SELECT sin contraseñas ni enumeración de cuentas. | D-10/D-11 |
| tools/e2e/tests/doc119-second-accounts.test.cjs | Ampliar existente | Contrato de identidad/permiso, duplicados, SELECT parametrizado y errores sin datos privados para FI-13. | D-10/D-11 |
| tests/ImportacionCarpetasPlanCompatibilityProbe.cs | Ampliar existente | Modo offline de documento persistido con canonizador y reconstrucción de la DLL real; conserva el modo sintético DOC120. | D-01/D-11 |
| tools/e2e/scripts/check-doc120-plan-compatibility.cjs | Ampliar existente | Compilar el probe existente contra una DLL con SHA explícito y revisar un documento local excluido de Git, sin SQL/HTTP/despliegue. | D-01/D-11 |
| tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs | Ampliar existente | Guardas locales de configuración/contratos E2E opcionales de fecha; sin credenciales o red. | D-11 |
| tools/e2e/scripts/run-doc110-profile-session.cjs | Ampliar existente | Selección FI-03, consola y DSN SELECT compartidos. | D-11 |
| tools/e2e/scripts/run-doc111-importacion-carpetas.cjs | Ampliar existente | Conserva y exige evidencia de fecha del recorrido real. | D-11 |
| tools/e2e/profiles/doc114-import-date-negatives.profile.example.json | Nuevo fixture ilustrativo | PLAN-FI-NEG en DOC114 existente: contrato de fecha, rechazo global parcial y propiedad ajena al perfil histórico; sin lotes o documentos. | D-11 |
| tools/e2e/scripts/run-doc114-plan-importacion.cjs | Ampliar existente | Selector PLAN-FI y referencias saneadas de preparación/plan. | D-11 |
| tools/e2e/tests/doc114-plan-importacion.spec.cjs | Ampliar existente | PLAN-FI con autenticación y huellas del alcance segmentado. | D-11 |
| tools/e2e/profiles/doc114-import-date-session.profile.example.json | Nuevo fixture en infraestructura existente | Ejemplo sintético PLAN-FI; no contiene autorización ni credenciales. | D-11 |
| tools/e2e/scripts/run-doc113-ventana-importacion.cjs | Ampliar existente | Selector UI-FECHA y efectos de preparación acotados. | D-09/D-11 |
| tools/e2e/tests/doc113-ventana-importacion.spec.cjs | Ampliar existente | Fecha en interfaz servida, con assets verificados. | D-09/D-11 |
| tools/e2e/tests/support/doc113-ventana-importacion.cjs | Ampliar existente | Calendario, invalidación, revisión y controles SELECT; UI-HISTORICO sin preparaciones ni confirmaciones. UI-FECHA puede observar una respuesta real antes de entregarla, sin repetir POST ni forzar controles deshabilitados. | D-01/D-09/D-11 |
| tools/e2e/AGENT-RUNBOOK.md | Leer; autorización independiente obligatoria | Ventana específica ambiente/cuentas/datos/efectos; ejecución real. | D-11 |
| tools/diagnostico/verify-radicacion-storage-freeze.cjs | Intocable; ejecutar | Verificación D-RI-07; refinamiento e implementación. | D-01 |
| Doc/Diagnostico/radicacion-interna/almacenamiento-intocable-baseline.json | Intocable; leer | Baseline de 10 archivos y 24 funciones; verificador. | D-01 |

No se propone ningún VB nuevo ni DDL. Si surge una necesidad de archivo nuevo, actualizar este inventario y registrar Compile/Content explícito en GestionDocumental-Docuarchi.net.vbproj; colocarlo en disco no basta.

Los artefactos completados y archivados están en openspec/changes/archive/2026-11-29-doc-128-importacion-actualiza-fecha-inicial/ (proposal, design, refinement, tasks, governance y spec), y las cinco fichas de gobierno en Doc/Tecnica/Opsxj/doc-128-importacion-actualiza-fecha-inicial/. La evidencia nueva de esta etapa se registra en Validacion/doc128-refinamiento-20261127.md. Son documentación y no amplían el módulo.

### Contrato y secuencia

Origen IMPORTACION exclusivo de CAMPO_EXPEDIENTE:FECHA_INICIAL, tipo FECHA, etapa PREFLIGHT, extracción COMPLETO, formato yyyy-MM-dd y longitud 10. El perfil no guarda fecha del lote; cada raíz lleva un String opcional omitido cuando Nothing. Comprobar uniformidad global en clásico y entre todas las partes segmentadas antes de validar/sellar, manteniendo revisión y bloqueo actuales. El creador continúa leyendo ValoresPlan; almacenamiento intacto.

Secuencia: capturar JSON/huellas anteriores, ampliar fuente/modelos/proyecciones, comprobar persistencia/recuperación, integrar calendario/invalidación y ejecutar compilación/regresión. No sustituir DLL del IIS activo ni ejecutar cargas, SQL o despliegues por este refinamiento. Publicación coordinada y retorno requieren lectores compatibles para operaciones nuevas abiertas.

### DOC128 — Funciones implementadas localmente

Implementación de 2026-11-27; las líneas se refieren a esta entrega. Se reutilizan los archivos inventariados, sin VB nuevo ni cambio de Compile. La nueva fuente se valida también al registrar partes bajo bloqueo para evitar persistir una parte discordante y descubrir el error solo al construir la respuesta.

| Función | Ruta | Línea | Parámetros | Responsabilidad/retorno |
| --- | --- | --- | --- | --- |
| ValidarEstructura | Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb | 15 | reglas | Valida destino y controles exclusivos de IMPORTACION; devuelve incidencias. |
| Resolver | Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb | 74 | reglas, ejemplo | Lee fecha tipada sin inferencias ni recorte de fechas no canónicas; devuelve valores/incidencias. |
| EsFechaImportacion | Services/ProduccionDocumental/ImportacionCarpetas/ResolvedorReglasPerfilImportacion.vb | 190 | valor | Helper nuevo; comprueba yyyy-MM-dd exacto y rango vigente; Boolean. |
| Ensayar | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb | 68 | contexto, perfilId, version, ejemplos | Conserva fecha al copiar ejemplos con clasificación; ensayo sin escrituras. |
| CalcularPlan | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | 57 | solicitud, esquemaDoc | Proyecta fecha y comprueba uniformidad global; PlanImportacionCarpetas. |
| ResolverRaiz | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | 120 | contexto, snapshot, clasificacion, raiz, resultado | Pasa fecha al ejemplo y conserva salida RAIZ del resolvedor. |
| CalcularRaicesSegmentadas | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | 136 | solicitud | Conserva y valida fechas antes de resolver raíces de una parte. |
| Preparar | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | 173 | solicitud | Devuelve fecha desde el manifiesto guardado junto con la revisión. |
| FechaImportacion | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionImportacion.vb | 189 | snapshot, raices, permitirSinRaices | Helper nuevo y puro; fecha uniforme o excepción global; Nothing sin raíces solo en consulta. |
| Registrar | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb | 44 | s | Serializa fecha de raíces y valida la parte antes de persistir. |
| Validar | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb | 80 | s | Comprueba todas las raíces antes del subconjunto o retorno idempotente; conserva proyecciones. |
| Sellar | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb | 114 | s | Recomprueba fecha global antes de construir el plan. |
| Estado | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb | 183 | p, tipo, pagina | Proyecta solo fecha comprobada desde las raíces persistidas. |
| ResumenRevision | Services/ProduccionDocumental/ImportacionCarpetas/ServicioPreparacionSegmentadaImportacion.vb | 201 | p, tipo, pagina | Proyecta fecha del plan completo; no elige una raíz arbitraria. |
| RegistrarParte | Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb | 120 | contexto, id, revision, parte | Comprueba candidatas RAICES bajo bloqueo antes del INSERT; conserva idempotencia. |
| GuardarValidacionParte | Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb | 150 | contexto, id, revision, tipo, numero, sello, fragmentos | Control global bajo bloqueo de cabecera antes de guardar resultados; conserva CAS. |
| SellarPreparacion | Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Preparacion.vb | 206 | contexto, id, revision, clave, original | Comprueba fecha en partes bloqueadas antes de comparar inventario y guardar plan. |
| PrepararPlan | webservice/WebServiceImportacionCarpetas.asmx.vb | 43 | solicitud As Object, XmlElement del DTO original | El contenedor enlazado solo acredita presencia; LeerJson sigue leyendo el cuerpo como DTO cerrado antes de preparar. |
| RegistrarPartePreparacion | webservice/WebServiceImportacionCarpetas.PreparacionSegmentada.vb | 17 | solicitud As Object, XmlElement del DTO original | Mismo tratamiento para partes RAICES; conserva política, revisión, límites y persistencia existentes. |
| EjecutarEntradaOperativa | webservice/WebServiceImportacionCarpetas.asmx.vb | 148 | solicitud, accion | Usa la proyección localizada de las tres respuestas; conserva guard, envoltura y códigos HTTP. |
| Doc128InputMapping | tests/ImportacionCarpetasBehaviorTests.cs | 2076 | method, baseline opcional | Importa metadatos reales XML de entrada y la firma tipada anterior para comparación. |
| Doc128InputSchema | tests/ImportacionCarpetasBehaviorTests.cs | 2082 | mapping | Exporta el esquema XML de los parámetros, sin servicio HTTP o SQL. |
| Doc128XmlRequest | tests/ImportacionCarpetasBehaviorTests.cs | 2086 | mapping, dto | Serializa la solicitud XML para comparar bytes y deserializar al DTO original. |
| Doc128AsmxBindingCases | tests/ImportacionCarpetasBehaviorTests.cs | 2090 | sin parámetros | Binding .NET con firmas reales, guard/400 cerrado, negativos de autoridad y equivalencia XML; no es E2E IIS. |
| Run | tests/ImportacionCarpetasBehaviorTests.cs | 2901 | sin parámetros | Ejecuta también el caso de binding dentro del arnés de comportamiento existente. |
| compileBehaviorHarness | tests/doc110-perfil-importacion-behavior.test.cjs | 17 | directory | Referencia Framework System.Xml para comprobar esquema/serialización y exige la salida del caso nuevo. |
| ProyectarFechaPreparacion | webservice/WebServiceImportacionCarpetas.asmx.vb | 427 | datos | Helper nuevo; omite solo fechaInicialImportacion ausente en tres DTOs, preservando demás campos. |
| fechaImportacionValida | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 8 | value | Helper nuevo; valida fecha civil sin conversiones Date/UTC. |
| requiereFechaImportacion | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 14 | profile | Helper nuevo; detecta la regla publicada exclusiva de fecha inicial. |
| crear | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 17 | inventory | Estado por ventana: selección de fecha, época de revisión y copia por raíz; no altera inventario. |
| refresh | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 395 | session | Descarta motor con ticket inválido y calcula visibilidad del calendario. |
| action | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 702 | session, name, value | Fecha/perfil/inventario invalidan plan; consulta fecha guardada y compara eco del plan. |
| change | js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js | 143 | event | Propaga selección del calendario por el controlador existente. |
| render | js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js | 256 | model | Calendario etiquetado/obligatorio, error asociado y fecha visible; la restauración final prioriza el calendario inválido. |
| render | js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js | 326 | profile | Ensayo con fecha tipada opcional, independiente de la configuración. |
| addRule | js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js | 451 | rule, expanded | Origen restringido, sync normaliza nuevos controles y resumen muestra obligatoriedad efectiva sin cambiar la regla histórica. |
| crear | js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js | 37 | options | Rechaza diferencias de fecha del cliente y conserva eco de fecha en resultado de revisión. |
| seleccionarPerfil | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 23 | versionId | Limpia selección de fecha al cambiar de publicación; invalida revisión. |
| limpiarPerfil | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 28 | sin parámetros | Limpia perfil/fecha y ticket de preparación. |
| seleccionarFechaImportacion | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 29 | value | Método nuevo; comprueba fecha y cambia la generación sin mutar una preparación guardada. |
| iniciarPreparacion | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 34 | sin parámetros | Copia fecha elegida a raíces del nuevo ticket; omite campo en perfiles anteriores. |
| montar | js/gestion/ImportacionCarpetas/ImportacionCarpetas.js | 301 | host, deps | Suscripción de inventario limpia la fecha de plan al invalidar revisión. |
| syncExampleDate | js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js | 414 | sin parámetros | Helper nuevo; muestra dato de ensayo solo si la regla lo requiere; listener ligado al cuerpo de reglas. |
| sync | js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js | 540 | changed | Restringe opción IMPORTACION y normaliza tipo/formato/longitud, sin reescribir en lectura. |
| updateSummary | js/gestion/ImportacionCarpetas/PerfilImportacionEditor.js | 571 | sin parámetros | Muestra obligatoriedad efectiva sin alterar Obligatoria histórica. |
| readRevision | js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js | 75 | sin parámetros | Exige eco de la fecha seleccionada y lo conserva en el resultado agregado. |

| importDatePlan | tools/e2e/scripts/run-doc110-profile-session.cjs | 7 | root, args | Valida recursos y selecciona FI-03 en el Playwright existente; --check no autentica. |
| runImportDate | tools/e2e/scripts/run-doc110-profile-session.cjs | 28 | root, args, runtime | Consola compartida, DSN SELECT, resultado obligatorio, referencias saneadas y secretos efímeros. |
| fixture | tools/e2e/tests/doc110-perfil-importacion.spec.cjs | 17 | sin parámetros | Valida la huella del fixture revisado antes de crear recursos. |
| create | tools/e2e/tests/doc110-perfil-importacion.spec.cjs | 38 | browser | Abre la navegación vigente antes de crear el perfil descartable. |
| call | tools/e2e/tests/doc110-perfil-importacion.spec.cjs | 58 | auth, method, payload | POST compartido sin redirecciones ni reintentos. |
| snapshot | tools/e2e/tests/doc110-perfil-importacion.spec.cjs | 74 | versionId | Reutiliza DSN SELECT; conserva la conexión histórica para otras invocaciones. |
| safeResult | tools/e2e/scripts/run-doc111-importacion-carpetas.cjs | 25 | line, mode, requireImportDate | Conserva importDateVerified y lo exige en perfiles con fecha. |
| reopen | tools/e2e/tests/support/doc111-importacion-carpetas.cjs | 231 | loteId | Recarga con domcontentloaded, espera el acceso moderno y reutiliza consult de DOC119 para abrir el lote. |
| runCompletedVerification | tools/e2e/tests/support/doc111-importacion-carpetas.cjs | 465 | driver, controls, profile, bytes, loteId | Verifica un lote completado EXPEDIENTE o LOTE por lectura; comprueba fecha física antes/después de reabrir, sin repetir efectos. |
| safeCompletedVerification | tools/e2e/scripts/run-doc111-importacion-carpetas.cjs | 130 | line, mode, requireImportDate | Conserva y exige la prueba de fecha del lote completado cuando el perfil la declara. |
| main | tools/e2e/scripts/run-doc111-importacion-carpetas.cjs | 54 | args, runtime | Permite --verify-lot en EXPEDIENTE/LOTE con efectos desactivados; usa consola privada y reporte existentes. |
| safePlanObservation | tools/e2e/tests/support/doc114-plan-importacion.cjs | 16 | value | Conserva solo operación, HTTP, código permitido, forma y presencia de datos; admite registro/revisión y un ID diagnóstico válido, nunca cuerpo/cabeceras. |
| planResponseError | tools/e2e/tests/support/doc114-plan-importacion.cjs | 21 | code, operation, response, body | Construye error cerrado con observación saneada también ante JSON inválido; añade solo domainRejected=true ante ok=false/datos nulos, sin causa privada. |
| registerDatePartsConcurrently | tools/e2e/tests/support/doc114-plan-importacion.cjs | 539 | clients, requests | Libera dos registros RAICES con revisión común; exige una aceptación y un409 de dominio, sin retry, y devuelve solo la prueba de ganador/fecha/revisión. |
| assertOperationalPlanContext | tools/e2e/tests/support/doc114-plan-importacion.cjs | 516 | context, opening, identity, nivelRef | Califica un recurso para lectura HTTP positiva comparando identidad, permiso, nivel, ruta y sello con AbrirImportacion actual; falla antes de consultar el plan y expone solo booleanos, sin sustituir autoridad del servidor. |
| assertAuthorityReadDenial | tools/e2e/tests/support/doc114-plan-importacion.cjs | 532 | value, rejected | Exige rechazo explícito,403 ACCESO_DENEGADO, envoltura válida y datos nulos para revisión/preparación; solo devuelve observación saneada. |
| validateAuthorityReadAccount | tools/e2e/tests/support/doc119-second-accounts.cjs | 33 | row, role, owner | Exige cuenta activa inequívoca de la misma empresa, otro propietario y permiso acorde con uno de dos roles; retorna IDs y rol, sin login o datos privados. |
| readAuthorityReadAccount | tools/e2e/tests/support/doc119-second-accounts.cjs | 42 | query, login, role, owner | Consulta exclusivamente empresa y login privado introducido, con parámetros y máximo dos filas; valida perfil/login únicos y sanitiza errores SELECT. |
| readAuthorityReadAccountById | tools/e2e/tests/support/doc119-second-accounts.cjs | 51 | query, userRef, role, owner | Consulta empresa e ID fijados; devuelve prueba de rol separada del login canónico efímero, con identidad/perfil únicos y errores saneados, sin consultar contraseñas. |
| openSession | tools/e2e/tests/support/doc111-importacion-carpetas.cjs | 108 | browser, profile, environment, authorization, runtime | Reutiliza login/observaciones; modo explícito solo lectura permite conservar sesión sin control para comprobar denegaciones posteriores, sin diagnóstico automático ni token inventado. |
| createPreparationClient | tools/e2e/tests/support/doc114-plan-importacion.cjs | 88 | auth, profile, scope, onReference, options | Cliente existente con review de solo lectura; conserva última observación saneada y detiene al primer fallo sin retry, sin cambiar solicitudes o rechazos exigidos. |
| validateReviewResources | tools/e2e/tests/support/doc114-plan-importacion.cjs | 72 | resources | Lista cerrada y copiada de planes/revisiones y preparaciones existentes para un lector HTTP sin mutaciones. |
| validateReviewRequest | tools/e2e/tests/support/doc114-plan-importacion.cjs | 79 | operation, payload, resources | Limita métodos, identidad de recurso, revisión, páginas y forma JSON antes del POST de lectura. |
| assertPreparation | tools/e2e/tests/support/doc114-plan-importacion.cjs | 155 | data, request, expected | Comprueba fecha, fuente y tipo; exige omisión fuera del modo. |
| prepareSegmented | tools/e2e/tests/support/doc114-plan-importacion.cjs | 184 | client, c, onReference | Múltiples partes, consulta antes/después de raíces, validación, sellado y revisión paginada real. |
| readStored | tools/e2e/tests/support/doc114-plan-importacion.cjs | 244 | planId, expectedHash | SELECT acotado por usuario/empresa/nivel/versión; devuelve documentos originales y reconstrucción verificada de ambos esquemas, sin exigir vigencia para lectura histórica. |
| verifyPlan | tools/e2e/tests/support/doc114-plan-importacion.cjs | 275 | data, request | Reutiliza readStored y compara manifiesto/resultado del plan recién preparado. |
| readExisting | tools/e2e/tests/support/doc114-plan-importacion.cjs | 287 | planId, expectedHash | Reanuda por lectura usando la reconstrucción compartida, también para esquema2. |
| StoredPlan | tests/ImportacionCarpetasPlanCompatibilityProbe.cs | 33 | input | Valida canonización/hash/roundtrip usando modelos y reconstrucción de producción; errores cerrados sin documentos privados. |
| StoredSelfTest | tests/ImportacionCarpetasPlanCompatibilityProbe.cs | 72 | folder | Dos documentos sintéticos y siete corrupciones/identidades inválidas contra el lector compilado, sin consultas. |
| Main | tests/ImportacionCarpetasPlanCompatibilityProbe.cs | 97 | args | Conserva ida sintética DOC120 y selecciona modos offline sin imprimir excepciones privadas en lectura persistida. |
| historicalPlan | tools/e2e/tests/doc114-plan-controls.test.cjs | 65 | schema | Doble SELECT con documentos históricos y fragmentos, que verifica parámetros de aislamiento y permite corrupción controlada. |
| doc128PlanRuntime | tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs | 76 | session | Doble HTTP/SELECT existente: esquema explícito, cantidad real de resultado y consulta por preparación más plan. |
| doc114SyntheticRuntime | tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs | 292 | session | Doble anterior conserva esquema1 explícito al compartir el lector histórico. |
| storedPlan | tools/e2e/scripts/check-doc120-plan-compatibility.cjs | 5 | values | Modo offline --stored-plan/--dll/--sha256; entradas locales excluidas y copia de DLL en .tmp, sin alterar IIS. |
| readSnapshot | tools/e2e/tests/support/doc114-plan-importacion.cjs | 295 | planId | Lee snapshot persistido con identidad, ámbito, nivel y versión acotados. |
| publication | tools/e2e/tests/support/doc114-plan-importacion.cjs | 300 | sin parámetros | Huella por lectura de versión y reglas antes/después de PLAN-FI/PLAN-FI-NEG. |
| verifyRejectedPreparation | tools/e2e/tests/support/doc114-plan-importacion.cjs | 305 | response, c | SELECT acredita que la parte rechazada no quedó guardada ni cambió revisión o plan. |
| validateDateNegatives | tools/e2e/tests/support/doc114-plan-importacion.cjs | 324 | session | Helper nuevo: exige17 negativos concretos, tres publicaciones y manifiestos válidos salvo el dato de fecha bajo prueba. |
| assertDateNegativePublication | tools/e2e/tests/support/doc114-plan-importacion.cjs | 354 | serialized, profile, index | Helper nuevo: comprueba por SELECT origen IMPORTACION/histórico y política completa/parcial antes del primer POST. |
| validateSession | tools/e2e/tests/support/doc114-plan-importacion.cjs | 362 | session | Exige parejas y negativos de PLAN-FI o la matriz cerrada PLAN-FI-NEG; conserva matrices históricas. |
| runPlanSession | tools/e2e/tests/support/doc114-plan-importacion.cjs | 452 | auth, session, authorization, query, onReference, options | Ejecuta la selección y contrasta valores, rechazos, publicación intacta y ausencia de efectos documentales. |
| safeLine | tools/e2e/scripts/run-doc114-plan-importacion.cjs | 15 | line, scenario | Conserva IDs e indicadores; PLAN-FI-NEG exige17 rechazos, cero planes e indicadores de contrato/parcial/histórico. |
| main | tools/e2e/scripts/run-doc114-plan-importacion.cjs | 32 | args, runtime | Consola y selectores existentes; ancla el título final para separar PLAN-FI de PLAN-FI-NEG; --check no autentica. |
| validateOptions | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 8 | profile, options | UI-HISTORICO exige versión histórica sin fecha de ejecución y alternativa distinta; conserva validación de fechas y confirmación bloqueada. |
| assertAuthorization | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 24 | options, auth, profile | Exige efectos para UI-FECHA y los prohíbe en UI-HISTORICO. |
| allowedOperation | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 32 | operation, options | UI-HISTORICO solo permite AbrirImportacion/ListarPerfilesImportacion; conserva preparación acotada en UI-FECHA. |
| guardRequests | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 33 | page, options, profile, runtime | Valida antes del transporte; UI-HISTORICO/UI-FECHA conservan contador exterior mediante fallback. Hook opcional UI-FECHA permite observar respuesta de un único fetch sin retry; error aborta entrega y registra violación. |
| inspectPendingDateUi | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 66 | page, profile, payload, response, onReference | Verifica respuesta preparada y registra ID antes de comprobar barreras reales de edición/confirmación durante la espera; devuelve prueba saneada sin cuerpos ni token. |
| createUiControls | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 119 | query, profile | SELECT comprueba fecha de manifiesto y ValoresPlan; huella para conservar la primera revisión. |
| runDateUi | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 147 | page, profile, options, controls, fixtures, guard, onReference, runtime | Calendario vacío, error asociado/foco, móvil, dos fechas y primer plan inalterado; testeado con Chromium local. |
| runHistoricalUi | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 176 | page, profile, options, runtime | Calendario ausente en histórico y visible/vacío en IMPORTACION, cuatro cambios sin conservar fecha anterior; cero archivos, planes o confirmaciones. |
| runUi | tools/e2e/tests/support/doc113-ventana-importacion.cjs | 191 | page, profile, options, auth, controls, fixtures, onReference, runtime | Reutiliza apertura/SELECT; admite observador opcional en el guard UI-FECHA. UI-HISTORICO devuelve además el conteo de consultas del catálogo, sin payloads. |
| parseArgs | tools/e2e/scripts/run-doc113-ventana-importacion.cjs | 6 | args | Añade --alternate-date al selector existente. |
| safeLine | tools/e2e/scripts/run-doc113-ventana-importacion.cjs | 16 | line, scenario | UI-HISTORICO exige calendario ausente, aislamiento y cuatro cambios; cero preparaciones/confirmaciones; descarta campos privados. |
| main | tools/e2e/scripts/run-doc113-ventana-importacion.cjs | 30 | args, runtime | Consola y configuración existentes, selector con título final exacto; --check de UI-HISTORICO no autentica. |

Ampliación E2E del 2026-11-27: se reutilizan los runners DOC110/111/113/114. PLAN-FI recorre cuatro preparaciones válidas (dos fechas por ambos transportes) y cinco rechazos; una preparación rechazada conserva las dos partes de raíces anteriores y no persiste la tercera. Solo metadatos, sin confirmaciones o envíos PDF. UI-FECHA prepara dos revisiones con fechas diferentes y conserva la primera; el antiguo --confirm de DOC113 se rechaza porque la acción moderna autoriza más efectos. El recorrido de ejecución documental permanece en DOC111. El ejemplo de sesión usa test.invalid y recursos sintéticos, sin autorización operativa.

Compilación real net461 y regresión local completadas. La ventana autenticada autorizada en IIS local ya publicó el perfil30/version47 y verificó preparación clásica/segmentada y calendario. La cobertura integral FI-01–FI-14 permanece pendiente; los resultados y continuaciones se conservan en la [evidencia vigente](../Validacion/doc128-implementacion-local-20261127.md). No hay despliegue o sustitución de DLL del IIS.


## DOC130 inventario

Refinamiento 2026-11-30 sobre `6004671b`. Implementación local verificada; el inventario no acredita despliegue ni validación real. [Decisiones y contratos](../../../../../openspec/changes/archive/2026-12-01-doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/design.md) y [tareas](../../../../../openspec/changes/archive/2026-12-01-doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/tasks.md).

| Ruta exacta relativa al repositorio | Estado | Responsabilidad y consumidores |
| --- | --- | --- |
| `Modelo/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreImportacion.vb` | Implementado local; ver evidencia | Historial, vista autorizada, proyección documental y puerto estrecho; coordinador/repositorio/adaptadores. |
| `DTOs/ProduccionDocumental/ImportacionCarpetas/CorreccionNombreDtos.vb` | Implementado local; ver evidencia | Solicitudes/respuestas cerradas; ASMX y cliente existente. |
| `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.CorreccionNombre.vb` | Implementado local; ver evidencia | Elegibilidad, lectura y una corrección; composición ASMX. |
| `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.CorreccionNombre.vb` | Implementado local; ver evidencia | Historial, CAS/idempotencia y vínculo de intento bajo el mutex existente. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionCorreccionNombreImportacion.vb` | Implementado local; ver evidencia | Componer capacidades existentes sin otra entrada/login ni escritor. |
| `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Control.vb` | Implementado local; ver evidencia | Crear el vínculo en la misma reserva y contrastar revisión/huellas; coordinador documental. |
| `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb` | Implementado local; ver evidencia | Contrastar proyección fijada y vínculo en checkpoints; persistencia V2. |
| `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Reconciliacion.vb` | Implementado local; ver evidencia | Conservar reserva sin inicio y nombre fijado en reconciliación. |
| `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb` | Implementado local; ver evidencia | Preflight y SolicitudHash según versión; AlmacenarArchivoMedido. |
| `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb` | Verificado; sin cambio de fuente | Fuente ARCHIVO usa original y fijación histórica sin recalcular; proyección separada. |
| `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionV2.vb` | Implementado local; ver evidencia | Reconstruir contrato del intento corregido. |
| `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reconciliacion.vb` | Verificado; sin cambio de fuente | Autorizar comprobación del intento sin otra invocación documental. |
| `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.ReanudacionLote.vb` | Verificado; sin cambio de fuente | Corregir conserva detención; continuación sigue siendo explícita. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComandoAlmacenamientoCarpetas.vb` | Implementado local; ver evidencia | NombreEfectivo/ValoresAlmacenamiento; no sobrescribir NombreOriginal. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.vb` | Implementado local; ver evidencia | Copia, comparación de retorno y comprobación del PDF. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb` | Implementado local; ver evidencia | Mismo nombre/proyección en todo el protocolo durable. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.Legacy.vb` | Implementado local; ver evidencia | Pasar nombre efectivo al escritor y mantener limitaciones legacy. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.Documento.vb` | Implementado local; ver evidencia | Capacidad, NOMBRE automático y comprobación por IDs en destino. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionCatalogAdapter.RecuperacionV2.vb` | Verificado; sin cambio de fuente | Prueba de destino coherente con la versión del intento. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Recuperacion.vb` | Implementado local; ver evidencia | ValoresHash de proyección fijada y original retenido intacto. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/VerificadorReconciliacionImportacion.vb` | Verificado; sin cambio de fuente | Verificación con el contrato de nombre del intento. |
| `Infrastructure/ProduccionDocumental/ImportacionCarpetas/PersistenciaDocumentoV2Importacion.vb` | Verificado; sin cambio de fuente | Transportar comando completo a los checkpoints sin perder vínculo. |
| `Modelo/ProduccionDocumental/ImportacionCarpetas/DocumentosAlmacenamientoV2Importacion.vb` | Implementado local; ver evidencia | Preparar hashes desde la proyección sin cambiar forma V2 histórica. |
| `Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasModels.vb` | Implementado local; ver evidencia | Modelo histórico preservado; no añadir nombre mutable al plan. |
| `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js` | Implementado local; ver evidencia | Dos operaciones y errores; transporte existente sin retry. |
| `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js` | Implementado local; ver evidencia | Identidad/clave/revisiones, estado incierto y continuación separada. |
| `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js` | Implementado local; ver evidencia | Acción y formulario accesible dentro del detalle moderno. |
| `js/gestion/ImportacionCarpetas/ImportacionCarpetas.css` | Implementado local; ver evidencia | Edición y errores adaptables a pantalla estrecha. |
| `webservice/WebServiceImportacionCarpetas.asmx.vb` | Implementado local; ver evidencia | Dos operaciones mediante EjecutarEntradaOperativa y guard existente. |
| `Gestion/WebFormProducionDocumental.aspx` | Implementado local; ver evidencia | Versión de recursos, conserva entrada oficial. |
| `GestionDocumental-Docuarchi.net.vbproj` | Implementado local; ver evidencia | Compile/Content para nuevos archivos reales. |
| `tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs` | Implementado local; ver evidencia | Matriz nativa de invariantes y carreras; runner existente. |
| `tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc130-compatibilidad.json` | Implementado local; ver evidencia | Fixtures sintéticos de contratos y huellas anteriores. |
| `tests/doc130-correccion-nombre.test.cjs` | Implementado local; ver evidencia | Pruebas cliente con fixtures existentes. |
| `tests/PerfilImportacionBehaviorTestRunner.cs` | Implementado local; ver evidencia | Incluir suite nativa sin otro harness. |
| `tests/doc120-recuperacion-interfaz.test.cjs` | Verificado; sin cambio de fuente | Reserva realista escritorVivo=true y continuación separada. |
| `tools/e2e/tests/support/doc111-importacion-carpetas.cjs` | Implementado local; ver evidencia | Conductor ya existente para la ventana de importación. |
| `tools/e2e/tests/support/doc117-almacenamiento.cjs` | Implementado local; ver evidencia | Fases y comprobaciones de un documento por IDs. |
| `tools/e2e/tests/support/doc118-session-bridge.cjs` | Verificado; sin cambio de fuente | Autenticación/puente vigente, sin login paralelo. |
| `tools/e2e/fixtures/doc117-local-tests.json` | Verificado; sin cambio de fuente | Inventario de suites existentes; extender solo si corresponde. |
| `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/10-correccion-nombre-mysql51.sql` | Entregado; aplicación manual sin ejecutar | DDL manual de las dos tablas y precondiciones. |
| `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/10-instalar-correccion-nombre-mysql51.sql` | Entregado; aplicación manual sin ejecutar | Dos CREATE TABLE directos con las mismas columnas, índices y FK del contrato SQL10. |
| `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/10-aplicacion-correccion-nombre.md` | Entregado; aplicación manual sin ejecutar | Instalación, repetición, DDL parcial y retorno compatible. |
| `Gestion/WebFormProducionDocumental.aspx.vb` | Implementado local; ver evidencia | Anuncio de versión de contrato compatible con clientes anteriores. |
| `Services/ProduccionDocumental/ImportacionCarpetas/PlanSegmentadoImportacionJson.vb` | Implementado local; ver evidencia | Clonado de reconciliación preserva metadato privado. |
| `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb` | Implementado local; ver evidencia | Catálogo público VB/JS coherente. |
| `tests/ImportacionCarpetasCorreccionNombreSchemaTests.cs` | Implementado local; ver evidencia | Contrato de esquema derivado del SQL; sin ejecutar DDL. |
| `tests/doc130-e2e-reuse.test.cjs` | Implementado local; ver evidencia | Rechazo de alcance/ventana y transporte sin retry; casos locales. |
| `tools/e2e/fixtures/doc130-name-cases.json` | Implementado local; ver evidencia | N01–N05 propuestos; no ejecutados en ambiente real. |
| `tools/e2e/tests/support/doc130-correccion-nombre.cjs` | Verificado local; E2E real pendiente | Composición de un PDF sobre DOC111/114/117; no crea autenticación/transporte. |
| `tests/doc130-e2e-runner.test.cjs` | Verificado local; E2E real pendiente | Protocolo completo con conexiones sustituidas, fallos por fase y entrada CLI anterior. |
| `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs` | Verificado local; E2E real pendiente | Opción name-profile; conserva consola y spec anteriores. |
| `tools/e2e/tests/doc111-importacion-carpetas.spec.cjs` | Verificado local; E2E real pendiente | Ventana consumible, pin DLL y rama DOC130 en el spec existente. |

Documentación de esta etapa: refinement/design/spec/tasks del cambio activo y cinco documentos `Doc/Tecnica/Opsxj` del mismo cambio. `Validacion/doc130-refinamiento-20261130.md` conserva la evidencia del refinamiento anterior; `Validacion/doc130-implementacion-local-20261130.md` registra las funciones y resultados de la implementación local. Los consumidores sin modificación se identifican en el inventario.

[Implementación y evidencia local DOC130](../Validacion/doc130-implementacion-local-20261130.md). Las rutas propuestas ya entregadas están registradas en el proyecto cuando requieren Compile; documentación y SQL son entrega manual en Git.

[Reutilización E2E DOC130](../Validacion/doc130-e2e-reutilizacion-20261130.md): 129/129 locales; conexión al ejecutor previo, sin E2E real.


## DOC-131 — Diagnóstico persistente separado del control

Refinamiento2026-12-01 sobre52722329; sin implementación, SQL, despliegue o E2E. [Diseño e inventario único](../../../../../openspec/changes/archive/2026-12-02-doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/design.md), [tareas atómicas](../../../../../openspec/changes/archive/2026-12-02-doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/tasks.md) y [dictamen de pruebas reutilizables](../Validacion/doc131-refinamiento-20261201.md). El inventario de ese diseño distingue rutas comprobadas y propuestas nuevas. El registro diagnóstico se finaliza fuera del control de negocio y no añade eventos a su diario; conserva DOC130 y recuperación.

[Implementación local DOC131 y límites](../Validacion/doc131-implementacion-local-20261201.md): buffer/persistencia/consulta/UI entregados,37/39; SQL/despliegue/E2E real pendientes. Los párrafos de refinamiento anteriores son históricos.


## DOC-132 — Nombre del listado documental

Refinamiento técnico sobre 58834545, sin implementación ni ejecución real. [Inventario único de rutas y decisiones D-01 a D-08](../../../../../openspec/changes/doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension/design.md) y [matriz y reutilización](../Validacion/doc132-refinamiento-20261202.md). El valor transformado se limita a registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO; escritor workflow/ClassAlmacenamiento.vb, nombres técnicos, índices y bytes siguen intactos. Contrato opcional del perfil/plan, intención durable y asignación DA explícita, recuperación por fase sin segundo escritor. La correspondencia DA/RA y el checkpoint V1 son condiciones expresas, no capacidades ya acreditadas.


### Implementación local DOC132

La continuación posterior al refinamiento está implementada y verificada localmente. [Evidencia y límites](../Validacion/doc132-implementacion-local-20261202.md). El retorno V1 y el estado recuperable se confirman en la misma transacción; V2 conserva su diario. Pendiente: ventana real propia y validación de correspondencia física DA/RA.
