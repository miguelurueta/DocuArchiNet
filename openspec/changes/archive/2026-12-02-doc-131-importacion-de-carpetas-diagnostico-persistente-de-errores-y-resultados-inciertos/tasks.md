<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Tareas DOC-131

Implementación local comprobada,37/39 tareas completas; aceptación operativa y cierre final pendientes. S/M indican complejidad relativa. Rutas abreviadas se resuelven por el inventario único de design.md. El marcado no autoriza DDL, despliegue o E2E.

## 1. Contratos y esquema

- [x] 1.1 [S] Capturar fixtures históricos y del sobre HTTP antes de ampliarlos. Área/archivos: `tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/`. Origen: D-08, RQ-08. Verificación: Sin diagnóstico se conservan las huellas de plan/evidencia y los consumidores anteriores.
- [x] 1.2 [M] Definir observación, certeza y política diagnóstica tipadas. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/DiagnosticoPersistenteImportacion.vb`. Origen: D-01, RQ-01. Verificación: No admite IDs inventados ni estado actual como si fuera observación histórica.
- [x] 1.3 [S] Definir proyección pública y DTO cerrado de consulta. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/DiagnosticoImportacionDtos.vb`. Origen: D-09, RQ-09. Verificación: Campos extra, códigos privados y referencias incompatibles se rechazan.
- [x] 1.4 [M] Entregar SQL11 manual de una tabla y su guía. Área/archivos: `Sql/11-diagnostico-persistente-mysql51.sql;11-aplicacion-diagnostico-persistente.md`. Origen: D-10, RQ-10. Verificación: Definición MySQL5.1, índices y repetición revisados sin ejecutar DDL.
- [x] 1.5 [M] Detectar capacidad y definición física diagnóstica. Área/archivos: `MySqlImportacionCarpetasRepository.Diagnostico.vb`. Origen: D-08, RQ-08. Verificación: Tabla ausente/incompatible informa indisponibilidad sin bloquear negocio.

## 2. Captura y persistencia

- [x] 2.1 [M] Implementar el buffer acotado de una petición. Área/archivos: `DiagnosticoOperacionImportacion.Persistencia.vb;ServicioPerfilImportacion.vb`. Origen: D-03, RQ-03. Verificación: Varios puntos producen una observación final con causa principal y detalle limitado.
- [x] 2.2 [M] Clasificar certeza desde resultados comprobados. Área/archivos: `DiagnosticoOperacionImportacion.Persistencia.vb`. Origen: D-02, RQ-02. Verificación: Timeout y excepción genérica nunca demuestran NO_INICIADO o fallo documental.
- [x] 2.3 [M] Implementar INSERT independiente e idempotente por operación. Área/archivos: `MySqlImportacionCarpetasRepository.Diagnostico.vb`. Origen: D-04, RQ-04. Verificación: Rollback principal no arrastra el registro propio y un duplicado no sobrescribe identidad.
- [x] 2.4 [M] Aislar fallos y límites de espera del registrador. Área/archivos: `DiagnosticoOperacionImportacion.Persistencia.vb;ComposicionDiagnosticoImportacion.vb`. Origen: D-05, RQ-05. Verificación: Fallo/acuse incierto/timeout conservan resultado y ejecutan un solo intento diagnóstico.
- [x] 2.5 [S] Componer dependencias productivas con las conexiones vigentes. Área/archivos: `ComposicionDiagnosticoImportacion.vb`. Origen: D-12, RQ-12. Verificación: El buffer/finalizador/lector tienen consumidores concretos sin configuración paralela.
- [x] 2.6 [M] Integrar captura y finalización en la entrada ASMX. Área/archivos: `webservice/WebServiceImportacionCarpetas.asmx.vb`. Origen: D-03, RQ-03. Verificación: Se finaliza después de operación/transacciones y las consultas nunca insertan.
- [x] 2.7 [M] Integrar captura en el handler de recepción existente. Área/archivos: `generic_control/ImportacionCarpetasUpload.ashx.vb`. Origen: D-03, RQ-03. Verificación: Recepción rechazada conserva diagnóstico seguro sin efecto documental.
- [x] 2.8 [M] Vincular contexto validado de preparación y confirmación. Área/archivos: `ServicioPreparacionImportacion.vb;ServicioPreparacionSegmentadaImportacion.vb;ServicioRecepcionImportacion.vb`. Origen: D-01, RQ-01. Verificación: Fallos previos al lote solo usan el contexto autorizado; ausencia no fabrica lote/intento.
- [x] 2.9 [M] Vincular fallos absorbidos y resultado de creación. Área/archivos: `CoordinadorImportacionCarpetas.Creacion.vb;AdaptadorExpedienteImportacion.vb`. Origen: D-03, RQ-03. Verificación: Error de escritor/verificación/checkpoint permanece sin una segunda creación.
- [x] 2.10 [M] Vincular fallos absorbidos y resultado de almacenamiento. Área/archivos: `CoordinadorImportacionCarpetas.Documento.vb;AdaptadorDocumentoImportacion.vb`. Origen: D-03, RQ-03. Verificación: Diagnóstico preserva la causa y la certeza final sin repetir escritor o checkpoints.
- [x] 2.11 [S] Añadir metadato HTTP optativo de persistencia diagnóstica. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/PerfilImportacionDtos.vb`. Origen: D-05, RQ-05. Verificación: OK/HTTP/datos de negocio idénticos ante falla del registro y cliente anterior compatible.

## 3. Consulta y autoridad

- [x] 3.1 [M] Implementar SELECT de historial por cursor estable. Área/archivos: `MySqlImportacionCarpetasRepository.Diagnostico.vb`. Origen: D-06, RQ-06. Verificación: Ventana hastaId/antesDeId y tamaño+1 sin OFFSET, COUNT global o FOR UPDATE.
- [x] 3.2 [M] Reautorizar contexto, padre y recurso de cada consulta. Área/archivos: `ServicioConsultaImportacion.Diagnostico.vb`. Origen: D-06, RQ-06. Verificación: Otra cuenta de la misma empresa, ámbito o permiso revocado no obtiene datos.
- [x] 3.3 [M] Proyectar historial sin derivar acciones o estado actual. Área/archivos: `ServicioConsultaImportacion.Diagnostico.vb`. Origen: D-01, RQ-01. Verificación: Consulta devuelve solo historia y no cambia estado/revisión/evidencia.
- [x] 3.4 [S] Exponer ConsultarDiagnosticosImportacion mediante el guard vigente. Área/archivos: `webservice/WebServiceImportacionCarpetas.asmx.vb`. Origen: D-06, RQ-06. Verificación: POST con sesión/token y forma cerrada; sin acceso administrativo alternativo.

## 4. Interfaz y compatibilidad

- [x] 4.1 [S] Anunciar capacidad y registrar los archivos nuevos. Área/archivos: `Gestion/WebFormProducionDocumental.aspx;.aspx.vb;GestionDocumental-Docuarchi.net.vbproj`. Origen: D-08, RQ-08. Verificación: Compile/Content correctos y servidor anterior conserva el flujo existente.
- [x] 4.2 [S] Añadir transporte de consulta y estado público del registro. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-09, RQ-09. Verificación: Sin retry ni texto privado y sobre anterior admitido.
- [x] 4.3 [M] Cargar historial del servidor con barreras de vigencia. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js`. Origen: D-07, RQ-07. Verificación: Cerrar/recargar/nueva sesión recuperan historia sin mezclar respuestas de otro recurso.
- [x] 4.4 [M] Presentar historial y estado actual separados en el detalle. Área/archivos: `ImportacionCarpetasVista.js;ImportacionCarpetas.css`. Origen: D-07, RQ-07. Verificación: Fecha/causa/certeza/paginación accesibles sin habilitar acciones por un error histórico.
- [x] 4.5 [M] Conservar lectura y negocio cuando falta esquema o detalle. Área/archivos: `ServicioConsultaImportacion.Diagnostico.vb;ImportacionCarpetas.js`. Origen: D-08, RQ-08. Verificación: Ausencia de historia distinta de indisponibilidad y sin causa inventada.

## 5. Verificación específica

- [x] 5.1 [M] Ampliar el harness nativo con persistencia y fallo del registrador. Área/archivos: `tests/ImportacionCarpetasDiagnosticoPersistenteBehaviorTests.cs;PerfilImportacionBehaviorTestRunner.cs`. Origen: D-05, RQ-05. Verificación: Confirmación/rollback/duplicado/timeout sin cambios de control ni segundo escritor.
- [x] 5.2 [M] Añadir casos nativos de autoridad y cursor. Área/archivos: `mismo harness existente y nuevo parcial de pruebas`. Origen: D-06, RQ-06. Verificación: Aislamiento, orden estable y lecturas solo SELECT con proveedores controlados.
- [x] 5.3 [M] Ampliar los fixtures Chromium existentes para historia durable. Área/archivos: `tests/doc131-diagnostico-browser.test.cjs;tests/support/doc120-importacion-browser.cjs`. Origen: D-07, RQ-07. Verificación: Reapertura, teclado/foco390px, respuestas tardías y acciones actuales conservadas.
- [x] 5.4 [M] Verificar proyección y compatibilidad cliente/servidor. Área/archivos: `tests/doc131-diagnostico-persistente.test.cjs;tests/ImportacionCarpetasMensajesBehaviorTests.cs`. Origen: D-09, RQ-09. Verificación: Datos privados, detalle extenso y sobre anterior comprobados con fixtures.
- [x] 5.5 [M] Regresar control, nombre y pérdida de acuse con suites existentes. Área/archivos: `tests/ImportacionCarpetasCorreccionNombreBehaviorTests.cs;ImportacionCarpetasPerdidaAcuseV2BehaviorTests.cs;doc120-recuperacion-interfaz.test.cjs`. Origen: D-04, RQ-04. Verificación: Diario exacto y guardado único preservados; sin prueba real implícita.
- [x] 5.6 [M] Extender casos diagnósticos del ejecutor E2E actual. Área/archivos: `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs;tests/doc111-importacion-carpetas.spec.cjs;support/doc111-importacion-carpetas.cjs`. Origen: D-11, RQ-11. Verificación: Manifiesto cerrado y --check rechazan falta de autorización sin login/runner nuevo.
- [x] 5.7 [S] Preparar matriz de evidencia reutilizable y ventana acotada D01–D05. Área/archivos: `tools/e2e/fixtures/doc131-diagnostic-cases.json;tests/doc131-e2e-reuse.test.cjs;AGENT-RUNBOOK.md`. Origen: D-11, RQ-11. Verificación: Recursos/efectos/presupuesto precisos y cada garantía separa real/reutilizada/pendiente.
- [x] 5.8 [M] Ejecutar suites locales específicas y registrar fallos/resultados. Área/archivos: `tests y harness net461 existentes`. Origen: D-11, RQ-11. Verificación: Persistencia, consulta y regresión pertinentes PASS con logs y huellas; mocks distinguidos.
- [x] 5.9 [S] Compilar el proyecto completo net461 con archivos nuevos. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj`. Origen: D-12, RQ-12. Verificación: MSBuild sin errores con advertencias registradas, sin desplegar automáticamente.
- [x] 5.10 [M] Completar aceptación operativa autorizada de persistencia y consulta. Área/archivos: `ejecutor E2E reutilizado;controles SELECT por ventana`. Origen: D-11, RQ-11. Verificación: D01–D05 con evidencia específica, primer fallo sin retry; sin heredar permisos/datos de DOC130. Aceptación acotada expresa del usuario2026-12-02: evidencia real acumulada y reutilización específica, sin nuevas E2E de D02–D05; límites conservados en el acta.
- [x] 5.11 [M] Realizar QA visual de diagnóstico e historial. Área/archivos: `ventana moderna con fixtures y API controlada existentes`. Origen: D-07, RQ-07. Verificación: Lectura clara, foco/teclado, pantalla estrecha y confirmación vigente conservada.

## 6. Entrega y cierre

- [x] 6.1 [S] Actualizar contratos, funciones y cobertura con resultados reales. Área/archivos: `Diseno/design.md;Validacion/;Doc/Tecnica/Opsxj del cambio`. Origen: D-12, RQ-12. Verificación: Cada función tiene ruta/ubicación/parámetros/retorno y cobertura ejecutada distinguida.
- [x] 6.2 [S] Revisar instalación, crecimiento, retención y retirada de la capacidad. Área/archivos: `Sql/11-aplicacion-diagnostico-persistente.md`. Origen: D-10, RQ-10. Verificación: DDL manual y tabla/historial conservados; ninguna purga automática nueva.
- [x] 6.3 [S] Validar, registrar y comunicar la entrega y su sincronización. Área/archivos: `artefactos OpenSpec;Git de carpeta principal`. Origen: D-12, RQ-12. Verificación: Gobierno/refinement con evidencias exigidas, tareas cerradas y remoto comprobado antes de archivo. Cierre técnico local con procedencia revalidada; publicación/merge/Jira y sincronización de especificación para archivo se comunican por separado, sin atribuirlos al PASS E2E.

Aceptación y límites: [acta2026-12-02](../../../../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc131-aceptacion-cierre-20261202.md). Las variantes reales no repetidas no se marcan como nuevas pruebas PASS.
