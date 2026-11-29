<!-- opsxj:refinement-traceability version=1 artifact=design decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Diseño DOC-128 — Fecha inicial por importación

## Context

La mejora amplía el módulo actual; no reimplementa componentes 02/05/06/07/08/10–12 ni depende del ejecutor 13. Se contrastó el encargo conservado en jira-context.md con resolvedor, validadores, proyecciones, persistencia segmentada, consumidores y editor actuales. Perfil tecnológico: legacy-webforms-vb.

El [inventario único de rutas](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md#doc128-inventario) está en el diseño vigente y es la precondición de implementación. Identifica responsabilidades, consumidores y condición existente/nueva. Este documento desarrolla decisiones; no acredita código implementado.

## Goals / Non-Goals

Cada importación que use la nueva fuente recibe una fecha civil elegida por el usuario para sus expedientes nuevos, independiente de otras importaciones de la misma publicación. Debe sobrevivir a preparación, confirmación y recuperación conservando contratos anteriores.

Quedan fuera: editar expedientes existentes, fecha final, retención, almacenamiento, SII, carga individual, nuevos proveedores/consultas, cambios globales de serialización/límites, DDL, despliegues y edición de la fecha de un lote confirmado. CONSTANTE sigue siendo el literal del perfil.

## Decisions

### D-01 — Compatibilidad antes de cambiar modelos (RQ-01)

La primera tarea captura expectativas sintéticas del código anterior: JSON canónico y huellas de perfil, parte RAICES, manifiesto, plan esquema 1 y fragmentos/plan esquema 2, además de un estado recuperable sin raíces. Se conservan como fixtures estables; no se regeneran para legitimar un cambio de hash.

Añadir propiedades con JsonProperty(NullValueHandling:=NullValueHandling.Ignore) localizado en cada propiedad nueva. No cambiar Ajustes(), Ordenar(), algoritmo de huella o número de esquema. Los hashes de documentos nuevos incluyen el valor de ejecución; una fecha distinta debe producir huella de inventario/plan distinta. No exigir igualdad de hashes entre esquemas 1 y 2, cuyos dominios son distintos.

D-RI-07 protege workflow/ClassAlmacenamiento.vb completo y funciones de nueve archivos más. Su baseline permanece intacta. Verificador ejecutado durante el refinamiento: 10 archivos y 24 funciones correctos; repetir tras la implementación.

### D-02 — Fuente del perfil sin valor de lote (RQ-02)

FuenteTipo=IMPORTACION se admite exclusivamente con DestinoTipo=CAMPO_EXPEDIENTE y DestinoRef=FECHA_INICIAL. Exigir TipoValor=FECHA, EtapaResolucion=PREFLIGHT, Extraccion=COMPLETO, FormatoFecha=yyyy-MM-dd y LongitudMaxima=10.

No admitir Proveedor, PropiedadExpediente, ValorConstante, Separador, Posicion de segmentación o QuitarExtension para ese origen; normalizar los controles al elegirlo con los valores vacíos/cero ya usados por el contrato. RecortarEspacios no puede convertir entradas no canónicas en fechas válidas: el dato de ejecución se valida exactamente. La estructura se comprueba en servidor con ValidarEstructura, no solo en el editor.

ValidadorPerfilImportacion.Validar ya resuelve CONSTANTE aparte de la estructura al publicar. Conservar esa separación: publicar IMPORTACION no pide una fecha de lote inexistente; Ensayar sí la exige. ServicioPerfilImportacion.Ensayar debe copiar la propiedad nueva al preparar sus ejemplos. No crear proveedor ni consultar datos para obtenerla.

### D-03 — Contrato opcional y fecha civil exacta (RQ-03)

Campos previstos, sin sustituir los existentes:

| Contenedor | Propiedad String opcional | Uso |
| --- | --- | --- |
| RaizManifiestoImportacionSolicitud | fechaInicialImportacion | Entrada HTTP clásica y parte RAICES. |
| RaizManifiestoImportacion | FechaInicialImportacion | Persistencia/canonización del manifiesto y partes. |
| EjemploPerfilImportacion | FechaInicialImportacion | Entrada tipada del resolvedor y ensayo. |
| PreparacionImportacionResultado | fechaInicialImportacion | Resumen de revisión clásica. |
| EstadoPreparacionPlanResultado | fechaInicialImportacion | Recuperación desde raíces guardadas. |
| RevisionPlanSegmentadoResultado | fechaInicialImportacion | Resumen/revisión del plan persistido. |

En los documentos Newtonsoft se omiten cuando son Nothing mediante atributos locales; cliente antiguo/modo anterior omite la clave en lugar de enviar vacío o fecha implícita. El decodificador por reflexión de PerfilImportacionJson ya acepta solo miembros conocidos y tipos exactos: añadir propiedades no habilita coerción numérica ni objetos/arrays.

Corrección del enlace ASMX tras el HTTP500 real: únicamente PrepararPlan y RegistrarPartePreparacion reciben el contenedor del dispatcher como Object. XmlElement(Type:=GetType(DTO existente)) conserva el esquema XML tipado de entrada; se verifica contra la firma anterior con XmlReflectionImporter/XmlSchemaExporter. La representación enlazada solo aporta presencia, mediante una instancia vacía del DTO correspondiente: nunca se usa como dato de negocio. EjecutarEntradaOperativa conserva resolver sesión/autoridad, CSRF/origen/límites, LeerJson(Of DTO) cerrado desde el cuerpo original y códigos/envoltura existentes. Así objetos/arrays alcanzan el rechazo controlado sin cambiar propiedades String, serialización global, endpoints, autenticación, contratos del creador o escritores. La comprobación local de binding y esquema no sustituye validar el dispatcher HTTP servido después de un despliegue autorizado.

La respuesta ASMX usa RespuestaPerfilImportacion.datos As Object y su serialización HTTP no queda cubierta por JsonProperty. Aplicar una proyección localizada de datos para los tres resultados afectados en WebServiceImportacionCarpetas.asmx.vb: conservar sus campos actuales y añadir fechaInicialImportacion únicamente si existe, usando un objeto/diccionario serializable por la infraestructura actual. No cambiar el serializador global, la envoltura de respuesta ni otras operaciones. Verificar tanto JSON persistido como el cuerpo HTTP real; un ensayo exclusivo de PerfilImportacionJson no demuestra omisión en ASMX.

Validar longitud exacta 10, representación yyyy-MM-dd y DateTime.TryParseExact con cultura invariante/DateTimeStyles.None, manteniendo el rango que aplica el servidor: años 1000–9999. No convertir a UTC, utilizar Date.today ni inferir un día desde nombres. Se rechazan cadenas con hora, blancos extra o fechas imposibles. El nuevo origen no añade restricciones de pasado/futuro.

### D-04 — Preparación clásica y valor RAIZ (RQ-04)

Implementar una comprobación común de fecha de importación en ServicioPreparacionImportacion, reutilizable por la preparación segmentada y su revalidación bajo bloqueo. Recibe snapshot y raíces; no consulta catálogos/proveedores ni produce efectos.

Si el snapshot usa IMPORTACION para FECHA_INICIAL, exigir fecha válida en cada raíz y una sola fecha para todas. Cualquier ausencia/invalidación/discrepancia es global: rechazar la preparación antes de producir un plan confirmable en COMPLETO_OBLIGATORIO y PARCIAL_PERMITIDO. No utilizar UnidadesElegibles para ocultar diferencias. Si no usa la nueva fuente, cualquier valor no nulo recibido para esta finalidad se rechaza.

CalcularPlan y CalcularRaicesSegmentadas deben conservar el campo al proyectar DTO/modelo; ResolverRaiz lo pasa al ejemplo tipado. Resolver produce ValorReglaPerfilImportacion con FuenteTipo=IMPORTACION, TipoValor=FECHA, valor canónico y el mismo contrato de procedencia del resolvedor; se guarda en Resultado.Elementos de ámbito RAIZ. Conservar diagnóstico por campo y relación inicial <= final.

La publicación identifica origen, no el valor. No incorporar fecha a Snapshot.Configuracion, Snapshot.Reglas, huella de publicación ni comparación MismaPublicacion. Dos lotes simultáneos usan su propio manifiesto.

### D-05 — Integridad de todas las partes y concurrencia (RQ-05)

Registrar serializa raíces con el nuevo campo. InventarioDePartes ya deserializa el modelo completo y debe preservarlo. Las dos reconstrucciones de solicitud en Validar (RAICES y ARCHIVOS) y las proyecciones de CalcularRaicesSegmentadas requieren el mismo transporte.

Validar ya carga todas las partes RAICES pero calcula solo una parte o raíces de ciertos archivos. Comprobar uniformidad sobre el inventario completo de raíces antes de ese subconjunto, antes de iniciar resolución y antes de devolver un resultado VALIDADA reutilizado. No basta comparar filas de la parte actual. Conservar exigencia de partes RAICES completas y contiguas y conteo total antes de validar.

Sellar vuelve a comprobar todas las raíces antes de aceptar fragmentos. En GuardarValidacionParte y SellarPreparacion conservar CargarPreparacion(..., True), ExigirBorrador/revisionEsperada y transacción: volver a verificar la coherencia sobre partes leídas bajo el bloqueo cuando se guarda el resultado. Conservar comparación HuellaInventario del plan con partes bloqueadas. Una parte concurrente incrementa revisión e invalida la escritura obsoleta; no añadir SQL fuera del repositorio ni prometer que una lectura del servicio tiene exclusión transaccional.

Mantener tamaño de partes, presupuesto total y máximo de entradas. La propiedad nueva cuenta dentro del tamaño; particionar más cuando corresponde, nunca aumentar límites.

### D-06 — Fecha recuperada desde documentos, no desde referencias (RQ-06)

Estado proyecta la fecha exclusivamente de raíces persistidas y coherentes. Con al menos una raíz guardada puede mostrar su fecha solo tras validar todas las raíces disponibles; la validación/sellado sigue exigiendo el conjunto completo. Con cero partes RAICES, omitir la propiedad y no presentar dato recuperado. La UI necesita elección explícita para continuar o iniciar una preparación nueva.

ResumenRevision y la respuesta clásica proyectan el valor desde el manifiesto/valores del plan ya comprobados. Reutilizar sus consultas, autorización y paginación; no añadir endpoints ni devolver todo el inventario para mostrar un solo dato. Fechas incoherentes producen error, no selección de la primera raíz.

Para un lote confirmado la revisión/los valores persistidos del plan siguen siendo autoridad. Mantener ServicioConsultaImportacion como consumidor a verificar; no ampliar sus lecturas, snapshot o esquema de lote si la revisión existente ya entrega el dato necesario. No agregar la fecha a localStorage, sesión del servidor o variables globales como fuente de verdad. El estado temporal de la ventana representa selección sin persistir y la distingue visualmente.

### D-07 — Creación, verificación y herencia existentes (RQ-07)

ComandoCreacionExpedienteImportacion ya asigna FechaInicial = campos("FECHA_INICIAL").Valor y compara fuente/tipo con la regla mediante ValidarValorResuelto. Ampliar el resolvedor común para aceptar el nuevo origen; verificar el comando sin cambiar firma pública o escritor legacy.

ServicioRecepcionImportacion y CoordinadorImportacionCarpetas.Valores conservan plan/snapshot y solo resuelven valores diferidos autorizados. IMPORTACION es PREFLIGHT, nunca se recalcula en ejecución, recuperación o reintento. Probar con reloj y publicación cambiados, y adaptador de prueba que observe el valor efectivo.

Preservar índices que heredan FECHA_INICIAL mediante su contrato EXPEDIENTE ya existente; sin crear reglas automáticas ni proveedores. Mantener rango inicial/final, barreras de escritura incierta y no actualizar expedientes existentes.

### D-08 — Editor de perfil y ensayo (RQ-08)

addRule/sync muestran «Fecha indicada al importar» solo para CAMPO_EXPEDIENTE:FECHA_INICIAL. Cambiar a ese modo normaliza los campos fijados en D-02 y deshabilita los incompatibles. Cambiar destino exige volver a un origen permitido de forma explícita, nunca guardar una regla inválida escondida.

Agregar fecha opcional al ensayo de ejemplo únicamente cuando la regla la requiere y transportarla como EjemploPerfilImportacion.FechaInicialImportacion. Publicar no consume ese valor como configuración.

El resumen de FECHA_INICIAL debe decir requerida aunque la regla histórica tenga Obligatoria=false, coincidiendo con Convertir. La mera carga, renderizado o lectura no cambia Obligatoria, payload, dirty baseline ni huella. Conservar reglas contraídas, accesibilidad/foco, agregar visible, mensajes detallados y publicaciones de solo lectura. La mejora no depende de rediseñar la administración (prompt 13).

### D-09 — Ventana, revisión y respuestas tardías (RQ-09)

Detectar el nuevo modo en las reglas del snapshot publicado seleccionado. Mostrar un calendario inicialmente vacío, etiqueta «Fecha inicial de los expedientes» y ayuda «Se aplicará a todos los expedientes nuevos de esta importación». Asociar error al campo, foco y navegación por teclado; conservar móvil y grupos existentes.

El estado local de la ventana guarda temporalmente la selección; al construir solicitud se copia exactamente a cada raíz. Perfiles anteriores omiten la propiedad. Mostrar la fecha efectiva en revisión tanto clásica como segmentada y al recuperar el dato persistido, con distinción de una selección todavía local.

Fecha, perfil e inventario forman parte de la identidad de revisión. Reutilizar la generación/token de vigencia vigente en ImportacionCarpetas y live/vigente del motor segmentado para descartar respuestas antiguas, limpiar confirmable/plan/consentimiento y cancelar el motor local al cambiar cualquiera. Si existe una preparación iniciada, conservar sus partes y usar nueva clave y nueva preparación para la nueva selección; no sobrescribir partes ni reutilizar consentimiento.

El ID local de preparación sirve solo como referencia. Las operaciones de resultado incierto se resuelven por consulta autorizada sin repetir escrituras. Tras confirmar, mostrar fecha del plan sin ofrecer edición, también en pausa/reanudación.

### D-10 — Seguridad, alcance y consultas (RQ-10)

Conservar ADMINISTRAR_PERFILES_IMPORTACION frente a IMPORTAR_CARPETAS y la autoridad por propietario/ámbito/nivel/recurso. El ASMX y RequestGuard existentes releen el JSON cerrado, verifican sesión/CSRF/origen/límites y delegan autorización. No agregar flags, listas de usuarios/grupos ni endpoints de prueba.

Alcance operativo aclarado por el usuario: siempre una sola empresa, empresa2 en el ambiente DOC128. La aceptación real FI-13 usa otros usuarios/propietarios y falta de permiso dentro de esa empresa; no exige cuenta o E2E de otra empresa. El cruce entre empresas se registra NO_EJECUTADO por estar fuera del alcance solicitado y no como PASS o bloqueo pendiente de esta instalación. Se conservan los filtros y las comprobaciones de empresa del producto y su regresión local.

Pruebas negativas deben comprobar ausencia de filtraciones/efectos y mismas reglas para la fecha. Consultar estado/revisión no cambia tarea, estado o auditoría ni llama adaptadores. Controles de integración únicamente SELECT; ningún SQL aplicado automáticamente.

### D-11 — Evidencia por escenario y verificación real (RQ-11)

Reutilizar tests/doc110-perfil-importacion-behavior.test.cjs para ejercitar VB de producción, editor/client DOC110, cliente DOC111 y suites de segmentación/tamaño/navegador DOC120. No acreditar persistencia con búsqueda de cadenas; comprobar round-trip y comportamiento. Añadir fixtures estables previos sin actualizar expectativas para esconder regresiones.

Ampliar suites DOC110/DOC111 y soporte DOC114 dentro de tools/e2e, con sus login, configuración, validadores y reporteros. No crear Playwright, runner, .env o autenticación paralelos. Pruebas locales/dobles complementan integración real; no la sustituyen.

Después de implementar: node --check por JS cambiado, node --test de suites afectadas, MSBuild del proyecto real Debug|AnyCPU net461 con salidas de validación aisladas para no sustituir DLL activas y D-RI-07. Un arnés VB aislado no sustituye la compilación de la aplicación.

E2E autenticada/carga exige autorización explícita por ambiente/cuentas/datos/efectos y lectura del runbook vigente; ninguna autorización previa se hereda. Crear evidencia saneada por FI-01–FI-14 con EJECUTADO_OK/FALLIDO/NO_EJECUTADO y motivo. Con integración exigida no ejecutada, implementación/archivo no se declaran completados.

### D-12 — Publicación, documentación y retorno (RQ-12)

Planificar publicación conjunta de backend net461 y recursos cliente, versionados en Gestion/WebFormProducionDocumental.aspx mediante sus query strings existentes. La regla de perfil activa el modo, sin otro gate. No habilitar publicaciones nuevas antes de contar con lectores y ejecutores compatibles.

Retorno: una aplicación anterior rechaza IMPORTACION y miembros JSON nuevos. No hacer downgrade ciego mientras haya preparaciones/planes/lotes de este modo abiertos; conservar lector compatible para consultar/recuperar y terminar o resolver las operaciones por el proceso existente antes de retirar soporte. No borrar ni convertir silenciosamente reglas/fechas o alterar snapshots.

Inventario único en Diseno/design.md, enlazado desde exploración. No se proponen archivos VB nuevos; de aparecer una necesidad demostrada, actualizar inventario y registrar Compile/Content en GestionDocumental-Docuarchi.net.vbproj antes de compilar. Documentar tabla de funciones finales con ruta, ubicación, parámetros y responsabilidad/retorno y actualizar guías existentes sin duplicar documentación del módulo.

## Risks / Trade-offs

- Repetir la fecha por raíz evita DDL y requiere comprobación global; D-04/D-05 impiden mezclas.
- Serializar Nothing como null alteraría huellas previas; D-01/D-03 exigen omisión por propiedad y fixtures anteriores.
- Parte VALIDADA tiene retorno temprano y la validación procesa subconjuntos; D-05 cubre ambas rutas y escritura bajo revisión.
- Referencia recuperada sin raíces no contiene fecha; D-06 impide inventarla.
- Respuesta tardía podría validar selección antigua; D-09 liga vigencia y nueva clave.
- Código antiguo no lee el modo nuevo; D-12 limita el retorno hasta conservar recuperación compatible.

## Cobertura y estado

| Escenarios Jira | Decisiones | Verificación principal |
| --- | --- | --- |
| FI-01, FI-02 | D-01, D-03, D-12 | Compatibilidad previa y huellas con omisión localizada. |
| FI-03 | D-02, D-08 | Publicación/ensayo/editor. |
| FI-04 | D-04, D-09 | Aislamiento de fechas por lote. |
| FI-05 | D-03 | Fecha canónica, bisiesto, rango, tipo y zona horaria. |
| FI-06, FI-07 | D-04, D-05 | Validación global, proyecciones, persistencia y reconstrucción. |
| FI-08 | D-06 | Pausa, recuperación con/sin raíces y pérdida de respuesta. |
| FI-09 | D-09 | Invalidación, nueva clave y respuesta tardía. |
| FI-10, FI-11 | D-07 | Rango, herencia y consumo del plan/reintento. |
| FI-12 | D-08, D-09 | Accesibilidad, obligatoriedad y solo lectura. |
| FI-13 | D-10 | Autorización, JSON y consultas sin efectos. |
| FI-14 | D-01, D-11, D-12 | D-RI-07 y regresión real autorizada. |

Las 36 tareas de tasks.md tienen área, complejidad y verificación, con origen D/RQ. Implementación local realizada el 2026-11-27: modelos/DTOs opcionales, fuente/resolución, validación global clásica/segmentada, comprobación bajo bloqueo al registrar/validar/sellar, recuperación y proyección ASMX, editor/calendario e invalidación. No se añadieron archivos VB o DDL. La comprobación al registrar se adelantó al INSERT bajo el bloqueo existente para no persistir una parte discordante y descubrirla solo al proyectar la respuesta.

MSBuild real net461 completado con salida aislada, regresión local vigente185/185 y D-RI-07 intacto. La ventana acotada autorizada contra IIS completó publicación, preparación clásica/segmentada, calendario y dos importaciones documentales; los fallos originales y sus continuaciones se conservan en la [evidencia por FI](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md). PLAN-FI-NEG ejecutó12 rechazos reales correctos y falló en el caso13 por HTTP500 en el enlace de objeto JSON al DTO tipado de ASMX; se conserva la copia parcial31/48. La corrección se publicó posteriormente con autorización: continuación7/7 PASS y control SELECT final completado, conservando los recursos anteriores. La matriz17 queda verificada por tramos y se añaden dos probes segmentados; la invocación original conserva su fallo.185 pruebas locales y build real respaldan las fuentes publicadas. Este corte es histórico. La cobertura aplicable restante se completó después con las ventanas autorizadas de autoridad, recuperación, UI, carga individual, Egresos, rango/herencia y respuesta tardía fe2ea769. Estado36/36; [verificación final](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#verificacion-final-doc128). Se conservan las limitaciones de cada corrida y no se simula QA manual ni archivo.

## Archivo local — 2026-11-29

Cambio completado y archivado con36/36 tareas, QA visual local de Codex y gobierno PASS. Especificación principal sincronizada en openspec/specs/importacion-actualiza-fecha-inicial/spec.md:12 requisitos/31 escenarios, texto normativo sin cambios respecto del delta. Se conservan los límites y la procedencia de cada evidencia real/local; no se repite ninguna ventana consumida.
