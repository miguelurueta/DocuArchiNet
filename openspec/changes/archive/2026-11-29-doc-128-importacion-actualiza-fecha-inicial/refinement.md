<!-- opsxj:refinement version=1 state=approved -->

# Refinamiento DOC-128 — Fecha inicial elegida al importar

## Fuente y alcance

- Ticket: DOC-128 — IMPORTACION-ACTUALIZA-FECHA-INICIAL.
- Cambio: doc-128-importacion-actualiza-fecha-inicial. Perfil tecnológico: legacy-webforms-vb, .NET Framework 4.6.1, WebForms/VB.NET, JavaScript, ASMX y MySQL 5.1.
- Fuente conservada: [jira-context.md](specs/importacion-actualiza-fecha-inicial/jira-context.md). Alcance: avanzar el refinamiento en la ejecución autorizada por «continua»; sin implementación ni despliegue.
- Decisiones funcionales del prompt 14 y exploración 14, contrastadas con el código de esta carpeta principal a partir de ff9d3823. El prompt 13 no es dependencia y el prompt 15 es independiente.
- Revisión técnica realizada por Codex el 2026-11-27. state=approved acredita decisiones de diseño y trazabilidad; no acredita tareas terminadas, autorización E2E, aceptación de integración ni aprobación de despliegue.

## Contexto inspeccionado

Se leyeron AGENTS.md, guía 00, exploración 14, prompt 14, Diseno/design.md y contratos/servicios/consumidores actuales. El [inventario único](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Diseno/design.md#doc128-inventario) distingue existentes a modificar, consumidores a verificar y rutas nuevas de prueba propuestas.

El resolvedor admite cinco fuentes, exige FECHA_INICIAL aunque Obligatoria=false y valida año >=1000 con DateTime.TryParseExact. CalcularPlan, CalcularRaicesSegmentadas, Registrar y Validar proyectan raíces explícitamente: hay que conservar allí la propiedad. Validar ya lee todas las partes RAICES pero calcula un subconjunto, y devuelve temprano si una parte está VALIDADA. El repositorio revalida la revisión bajo FOR UPDATE y compara HuellaInventario al sellar. La implementación debe añadir el control global sin perder estas garantías.

ServicioPerfilImportacion.Ensayar copia el ejemplo y debe conservar el nuevo campo. PerfilImportacionJson valida tipos y miembros por reflexión: ampliar modelos no autoriza relajar su lector. La fecha del lote no pertenece a Snapshot.Configuracion/Reglas ni MismaPublicacion. El creador ya consume campos("FECHA_INICIAL").Valor de ValoresPlan y el validador común comprueba fuente y tipo: no requiere otro escritor.

D-RI-07 se verificó en esta revisión: EJECUTADO_OK, 10 archivos y 24 funciones sin diferencias. No se inspeccionó el esquema desplegado ni se ejecutaron autenticación, SQL o efectos documentales.

## Decisiones aprobadas

| ID | Decisión verificable | Evidencia de código | Design | Requirement | Tasks |
| --- | --- | --- | --- | --- | --- |
| D-01 | Capturar representaciones y huellas sintéticas anteriores antes de añadir propiedades; conservar CONSTANTE, esquemas 1/2 y D-RI-07. | PerfilImportacionJson.Huella/HuellaPlan; PlanSegmentadoImportacionJson.HuellaPlan/HuellaInventario; baseline D-RI-07. | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | Admitir IMPORTACION solo en CAMPO_EXPEDIENTE:FECHA_INICIAL, con FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10; publicar sin fecha de lote. | ResolvedorReglasPerfilImportacion.ValidarEstructura/Resolver; ValidadorPerfilImportacion.Validar. | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Añadir String opcional por raíz y ejemplo, omitido al ser Nothing; validar tipo cerrado y fecha canónica con el rango existente. | RaizManifiestoImportacionSolicitud; RaizManifiestoImportacion; EjemploPerfilImportacion; PerfilImportacionJson.ValidarForma; Convertir. | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Transportar la fecha a ResolverRaiz y Resultado.Elementos RAIZ; exigir una fecha única por lote y rechazar valores ajenos al nuevo modo globalmente. | ServicioPreparacionImportacion.CalcularPlan/CalcularRaicesSegmentadas/ResolverRaiz/EvaluarElegibilidad. | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Conservar todas las proyecciones RAICES; comprobar uniformidad global antes de validar subconjuntos, reutilizar validación o sellar, con revisión y exclusión existentes. | ServicioPreparacionSegmentadaImportacion.Registrar/Validar/Sellar; MySqlImportacionCarpetasRepository.GuardarValidacionParte/SellarPreparacion/InventarioDePartes. | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Proyectar la fecha opcional desde raíces persistidas o plan; sin raíces guardadas no declarar fecha recuperada ni continuar sin selección explícita. | ServicioPreparacionSegmentadaImportacion.Estado/ResumenRevision/Revision; DTO EstadoPreparacionPlanResultado y RevisionPlanSegmentadoResultado. | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Mantener ValoresPlan como autoridad en creación, verificación y reanudación; preservar FECHA_FINAL e índices heredados sin tocar escritores. | ComandoCreacionExpedienteImportacion constructor/ValidarValorResuelto; CoordinadorImportacionCarpetas.Valores; ServicioRecepcionImportacion. | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Mostrar el nuevo origen solo para FECHA_INICIAL; normalizar controles del nuevo modo y representar obligatoriedad efectiva sin reescribir reglas históricas. | PerfilImportacionEditor.addRule/sync/payload; ServicioPerfilImportacion.Ensayar copia EjemploPerfilImportacion. | D-08 | RQ-08 | Origen: D-08, RQ-08 |
| D-09 | Elegir una fecha vacía al inicio, copiarla a todas las raíces y usar la generación vigente para invalidar plan/consentimiento; cambios exigen nueva preparación y clave. | ImportacionCarpetas.transicionar/run; inventario.alCambiar; PreparacionSegmentadaImportacion.crear/live; ImportacionCarpetasVista.change/render. | D-09 | RQ-09 | Origen: D-09, RQ-09 |
| D-10 | Reutilizar permisos, propietario/ámbito, CSRF, límites y guard JSON existentes; consultas de fecha sin mutación ni inventarios completos. | ImportacionCarpetasRequestGuard.LeerJson/ValidarBase; WebServiceImportacionCarpetas.EjecutarEntradaOperativa; AutorizarPreparacion. | D-10 | RQ-10 | Origen: D-10, RQ-10 |
| D-11 | Ampliar arneses y E2E existentes por FI-01–FI-14; compilar aplicación real y separar resultados locales de integración autorizada. | tests/doc110-perfil-importacion-behavior.test.cjs; suites DOC111/DOC120; tools/e2e/AGENT-RUNBOOK.md. | D-11 | RQ-11 | Origen: D-11, RQ-11 |
| D-12 | Publicar backend y recursos compatibles juntos mediante el proceso existente; impedir regreso a lectores antiguos con operaciones nuevas abiertas; sin DDL o despliegue en este refinamiento. | Gestion/WebFormProducionDocumental.aspx recursos versionados; GestionDocumental-Docuarchi.net.vbproj Compile/Content; Diseno/design.md. | D-12 | RQ-12 | Origen: D-12, RQ-12 |

## Requisitos verificables

| ID | Resultado observable | Escenario o criterio de aceptación | Riesgo/compatibilidad |
| --- | --- | --- | --- |
| RQ-01 | Los perfiles, partes y planes anteriores conservan bytes canónicos, huellas y lectura. | FI-01, FI-02, FI-14; escenarios de spec.md | Compatibilidad y límites; control técnico D-01 desarrollado en design.md y tasks.md |
| RQ-02 | La publicación valida estructura y el ensayo exige una fecha explícita sin cambiar otras fuentes. | FI-03; escenarios de spec.md | Fuente estructural IMPORTACION; control técnico D-02 desarrollado en design.md y tasks.md |
| RQ-03 | Se rechazan fechas ausentes en el nuevo modo, imposibles, con hora, fuera de rango o de tipo incorrecto. | FI-02, FI-05; escenarios de spec.md | Fecha civil y contrato opcional; control técnico D-03 desarrollado en design.md y tasks.md |
| RQ-04 | Dos lotes de la misma publicación conservan fechas independientes y un lote incoherente nunca resulta confirmable. | FI-04, FI-06, FI-07; escenarios de spec.md | Preparación clásica y resolución; control técnico D-04 desarrollado en design.md y tasks.md |
| RQ-05 | Raíces de partes no consecutivas con fechas distintas bloquean preparación y sellado en ambos modos de integridad. | FI-06, FI-07; escenarios de spec.md | Integridad segmentada; control técnico D-05 desarrollado en design.md y tasks.md |
| RQ-06 | Pausa, recarga, consulta y reintento conservan la fecha persistida, distinguiéndola de una selección local. | FI-08; escenarios de spec.md | Recuperación desde persistencia; control técnico D-06 desarrollado en design.md y tasks.md |
| RQ-07 | La fecha enviada al creador coincide con el plan; se mantiene el rechazo de rango y la herencia ya configurada. | FI-10, FI-11; escenarios de spec.md | Consumo del plan y herencia; control técnico D-07 desarrollado en design.md y tasks.md |
| RQ-08 | Editor y ensayo conservan grupos contraídos, agregar visible, accesibilidad y versiones publicadas de solo lectura. | FI-03, FI-12; escenarios de spec.md | Editor y obligatoriedad efectiva; control técnico D-08 desarrollado en design.md y tasks.md |
| RQ-09 | Cambiar fecha, perfil o inventario impide confirmar revisiones anteriores y descarta respuestas tardías. | FI-04, FI-09, FI-12; escenarios de spec.md | Calendario e invalidación; control técnico D-09 desarrollado en design.md y tasks.md |
| RQ-10 | Sin autorización o con recurso ajeno/JSON desconocido se rechaza sin filtrar datos ni producir efectos. | FI-13; escenarios de spec.md | Autoridad y forma cerrada; control técnico D-10 desarrollado en design.md y tasks.md |
| RQ-11 | El cierre exige resultados por escenario y mantiene abierta toda verificación real sin autorización o ambiente. | FI-01–FI-14; escenarios de spec.md | Verificación y evidencia; control técnico D-11 desarrollado en design.md y tasks.md |
| RQ-12 | Guías y evidencia explican compatibilidad, funciones cambiadas y recuperación sin convertir documentos nuevos silenciosamente. | FI-02, FI-14; escenarios de spec.md | Publicación, retorno y documentación; control técnico D-12 desarrollado en design.md y tasks.md |

## Resultado y límites

Las decisiones D-01–D-12 se desarrollan en design.md, se verifican mediante RQ-01–RQ-12 y tienen tareas atómicas con origen. No hay una incompatibilidad funcional demostrada que exija cambiar alcance. Las comprobaciones futuras son obligaciones de implementación, no marcadores vacíos de planificación.

No se ejecuta E2E autenticada ni carga por esta autorización. Su ejecución exige ambiente, cuentas, datos y efectos explícitos conforme al runbook existente, sin reutilizar ventanas de DOC127 u otros tickets. La integración y la compilación del producto nuevo se registran NO_EJECUTADO durante esta etapa documental.

Comando de auditoría/sincronización: npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-128 --sync.

## Seguimiento de implementación local

Continuación autorizada del 2026-11-27: fuente, transporte, persistencia, recuperación y UI implementadas localmente, sin archivos VB nuevos. La comprobación de uniformidad se aplica también antes del INSERT de una parte bajo el bloqueo existente. Build real net461 y166 pruebas locales correctos; [evidencia por escenario](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md). La aprobación del diseño no concede autorización para E2E autenticada, cargas, SQL o despliegue; la aceptación real sigue abierta en 7.7.
