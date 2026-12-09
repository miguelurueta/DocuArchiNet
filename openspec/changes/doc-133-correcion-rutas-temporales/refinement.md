<!-- opsxj:refinement version=1 state=approved -->

# Refinamiento DOC-133 — rutas temporales y recuperación verificable

## Fuente y alcance

Actualización de D-12 aceptada por el usuario el 2026-12-08: `D-12-EXC-DOC132-01`, exclusivamente las siete líneas históricas de diagnóstico del commit DOC-132 d6fe8b46. Se conservan escritor, baseline y FAIL original; el control estricto de procedencia permite documentar la disposición de 9.2. No autoriza desplegar ni intervenir datos. El registro de aceptación queda en `Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/16-ExcepcionHistoricaAceptada.json`; esta decisión no altera RQ-01–RQ-11 ni la prohibición de diferencias adicionales.

- Ticket: DOC-133 — CORRECION-RUTAS-TEMPORALES.
- Cambio: doc-133-correcion-rutas-temporales; perfil legacy-webforms-vb; impacto cross_cutting.
- Fuente local: [prompt 16](../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/16-prompt-correccion-ruta-temporal-recuperacion.md), commit 4f961184; revisión estructural PASS con cero bloqueantes/mayores/menores y aviso informativo.
- Fuente Jira original: [jira-context.md](specs/correcion-rutas-temporales/jira-context.md), conservada sin reescribir.
- Estado approved se refiere al refinamiento técnico solicitado y su trazabilidad. No representa aceptación E2E ni autorización para implementar o intervenir datos.

## Contexto inspeccionado

La revisión de código confirma PREPARADO → CrearCopiaTrabajo → autorización durable → escritor; la retención del original vive hasta salir de AlmacenarV2. Autorizar comprueba estado, evidencia, reclamación y revisiones dentro de la transacción. AbrirGuardiaV2 exige la misma época. La identidad NTFS combina volumen, índice de archivo y fecha de creación; ProveedorRef vincula época y raíz física. La recuperación negativa general exige expediente vacío y lote sin pausa. La consolidación focal conserva INCIERTO por su propio estado; la UI prioriza la raíz y puede mostrar creación cuando el bloqueo real es documental.

La evidencia histórica LOCAL del 7 de diciembre de 2026 sitúa 76/10213/20163 en PREPARADO con pausa y otros documentos. La raíz 99 ya tenía incertidumbre anterior. No se reconsultó la base en este refinamiento. No se asegura elegibilidad ni liberación completa del lote.

El arnés local previo aprobó 118 casos de protocolo/browser simulado/lease y 2 entradas del arnés .NET, sin MySQL operativo ni IIS. No se atribuyen como aceptación de DOC-133 implementado.

## Decisiones aprobadas

Ampliación solicitada por «continua» tras el corte30: D-13–D-17/RQ-13–RQ-17 en design/spec y tareas10–15. Se autoriza implementación y verificación local; no efectos operativos. D-13: comparación completa y diagnóstico sólo lectura; D-14: continuidad independiente con exclusión acreditada; D-15: reparación textual transaccional del mismo documento; D-16: editor y cierre canónico compartido; D-17: integración/retorno y aceptación por interfaz. Las47 tareas anteriores conservan su evidencia histórica.

| ID | Decisión verificable | Evidencia de código | Design | Requirement | Tasks |
|---|---|---|---|---|---|
| D-01 | Copias V2 privadas en App_Data/ICWork/<GUID>/<nombre efectivo>, con lease exclusivo y retiro acotado. | AlmacenStagingImportacion.CrearCopiaTrabajo; AdaptadorDocumentoImportacion.AlmacenarV2. | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | Prevalidar longitud real antes de reservar; repetir validación al copiar y publicar causa cerrada. | CoordinadorImportacionCarpetas.Documento.vb: AlmacenarArchivoMedido; catálogos de diagnóstico. | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Especializar PREPARADO mediante prueba completa de no invocación; conservar la recuperación V2 general. | MySqlImportacionCarpetasRepository.ClasificarRecuperacionV2; AdaptadorDocumentoImportacion.ProtocoloV2.vb. | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Reacreditar PREPARADO entre épocas sólo en NTFS local con identidad física y raíz originales verificadas. | AlmacenStagingImportacion.AbrirGuardiaV2, AbrirOriginalV2 e IdentidadNativaV2. | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Cerrar con CAS, guarda hasta commit y auditoría versionada; preservar pausa e historial idempotente. | PersistirRecuperacionDocumentoV2; MySqlImportacionCarpetasRepository.DocumentoV2.vb. | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Recalcular incertidumbre por causas vigentes y evidencia de creación, con igual regla focal e integral. | MySqlImportacionCarpetasRepository.ConsolidacionFocal.vb; CoordinadorImportacionCarpetas.Consolidacion.vb. | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Consultar elegibilidad focal en el ASMX existente sin conceder un claim ni exponer evidencia interna. | webservice/WebServiceImportacionCarpetas.asmx.vb; DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb. | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Distinguir fase real y separar cierre, reanudación sin coordinación masiva y guardado seleccionado. | ImportacionCarpetas.js: bloqueoFlujo, accionesRecurso y reanudarLote; ImportacionCarpetasApi.js. | D-08 | RQ-08 | Origen: D-08, RQ-08 |
| D-09 | Reutilizar E2E y agregar alcance explícito para recursos existentes sin falsear discardable. | tools/e2e/tests/support/doc111-importacion-carpetas.cjs: createDriver/assertAuthorizations; conductor DOC118. | D-09 | RQ-09 | Origen: D-09, RQ-09 |
| D-10 | Exigir matriz nativa, transaccional, browser y E2E con evidencia diferenciada y regresión. | Pruebas StagingV2/RecuperacionV2/PersistenciaV2; suites DOC118/DOC120/DOC131/DOC132. | D-10 | RQ-10 | Origen: D-10, RQ-10 |
| D-11 | Desplegar en ventana propia y probar retorno compatible; el downgrade no deshace commits documentales. | Runbook E2E; doc117-runtime-lease.test.cjs; diario cerrado de recuperación. | D-11 | RQ-11 | Origen: D-11, RQ-11 |
| D-12 | Mantener escritor congelado, compatibilidad histórica, documentación y compilación de aplicación. | workflow/ClassAlmacenamiento.vb; GestionDocumental-Docuarchi.net.vbproj; documentación técnica DOC133. | D-12 | RQ-12 | Origen: D-12, RQ-12 |

## Requisitos verificables

| ID | Resultado observable | Escenario o criterio de aceptación | Riesgo/compatibilidad |
|---|---|---|---|
| RQ-01 | Una copia V2 preserva nombre, longitud y SHA256 sin alterar el .bin ni sus referencias. | Escenarios RQ-01 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-01; conservar negativas y compatibilidad histórica. |
| RQ-02 | Ruta incompatible rechazada sin intento nuevo; sin rutas privadas en el mensaje. | Escenarios RQ-02 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-02; conservar negativas y compatibilidad histórica. |
| RQ-03 | No autorización, retorno ni resultado en diario canónico; documentos previos no impiden por sí solos el cierre. | Escenarios RQ-03 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-03; conservar negativas y compatibilidad histórica. |
| RQ-04 | Otro proceso puede recuperar sólo el mismo objeto bajo guarda exclusiva; reemplazo o escritor reteniendo bloquean. | Escenarios RQ-04 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-04; conservar negativas y compatibilidad histórica. |
| RQ-05 | Intento RECHAZADO, efecto NO_INICIADO y marca activa libre, sin writer; repetir no cambia revisiones. | Escenarios RQ-05 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-05; conservar negativas y compatibilidad histórica. |
| RQ-06 | Una causa resuelta deja de perpetuarse; causas ajenas y antecedentes no explicados conservan bloqueo. | Escenarios RQ-06 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-06; conservar negativas y compatibilidad histórica. |
| RQ-07 | Consulta autorizada devuelve capacidad y motivo por intento/revisiones; mutación revalida toda la prueba. | Escenarios RQ-07 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-07; conservar negativas y compatibilidad histórica. |
| RQ-08 | Recuperar no inicia efectos; guardar requiere otra decisión y sólo despacha el archivo elegido. | Escenarios RQ-08 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-08; conservar negativas y compatibilidad histórica. |
| RQ-09 | Ventana cerrada permite sólo operaciones y recursos concedidos; suites descartables mantienen sus guardas. | Escenarios RQ-09 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-09; conservar negativas y compatibilidad histórica. |
| RQ-10 | Ningún PASS local sustituye MySQL real o aceptación autenticada no ejecutados. | Escenarios RQ-10 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-10; conservar negativas y compatibilidad histórica. |
| RQ-11 | Restauración no pierde datos; tras consumir el nuevo evento se mantiene lector compatible o se hace forward fix. | Escenarios RQ-11 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-11; conservar negativas y compatibilidad histórica. |
| RQ-12 | Sin DDL ni cambios al escritor; sólo artefactos en este refinamiento y evidencia de build exigida al implementar. | Escenarios RQ-12 de spec.md y verificaciones atómicas en tasks.md. | Aplicar D-12; conservar negativas y compatibilidad histórica. |

## Reglas de trazabilidad y límites

Cada D-XX está desarrollado en design.md, requerido en spec.md y asociado a tareas con Origen. Las decisiones de seguridad no se sustituyen por autorización operativa: si una identidad o exclusión no puede probarse, la especialización deniega y conserva la evidencia. Los hechos sobre 76/10213 se revalidan antes de cualquier operación real. No se ejecutan mutaciones SQL manuales ni se cambia Web.config o LongPathsEnabled.

El alcance de recursos existentes en E2E exige permiso propio, distinto del ensayo descartable. La consulta de elegibilidad es indicativa; el cierre vuelve a validar la prueba dentro de sus guardas. Recuperar y guardar son decisiones distintas, con reanudación explícita si procede.

## Resultado del refinamiento

Diseño técnico definido sin marcadores vacíos. La implementación permanece sin iniciar en tasks.md. Validar con `npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-133 --sync` y `openspec.cmd validate doc-133-correcion-rutas-temporales --strict`. La aplicación se construirá y la aceptación real se evaluará sólo en sus etapas autorizadas.
