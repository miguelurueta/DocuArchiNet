# DOC-131 — Verificación y propuesta de aceptación acotada

Estado vigente2026-12-02: **ACEPTACIÓN ACOTADA APROBADA** por respuesta expresa «acepto». [Acta y cierre técnico](doc131-aceptacion-cierre-20261202.md). Los hallazgos de completitud siguientes corresponden al corte anterior5bd80155 y se conservan como historia; la aceptación resuelve5.10, y la entrega local actualiza6.3/gobierno/Git. No convierte las variantes no corridas en una E2E nueva ni supone Jira/merge/archivo ya realizados. Sin nuevas conexiones, sesiones o efectos sobre lotes50/52/63/64/65.

## Dictamen de verificación

Se aplicó [openspec-verify-change](../../../../../.codex/skills/openspec-verify-change/SKILL.md), que indica «If incomplete tasks exist: Add CRITICAL issue for each incomplete task». Es una regla de verificación de completitud; no exige aprobación humana por sí misma. La necesidad de decidir el alcance pendiente procede del diseño DOC131 y de sus escenarios reales no ejecutados, no de una autorización transferida desde DOC130.

| Dimensión | Resultado |
| --- | --- |
| Completitud |37/39 tareas;12 requisitos y35 escenarios inventariados; aceptación5.10 y entrega6.3 abiertas |
| Corrección |Se localizaron rutas de implementación y pruebas para los12 requisitos; E2E Egresos acotada PASS, D02–D05 con límites reales pendientes |
| Coherencia |Tabla independiente, autoridad existente, certeza conservadora, consulta SELECT y experiencia moderna; no se detectó una función nueva pendiente de implementar en el ámbito revisado |
| Gobierno local |68 comprobaciones PASS y6 FAIL: tareas abiertas, revisión de otro SHA y cuatro evidencias ligadas a SHAs anteriores |
| Revisión actual |Sin cambios de producto/DLL/estado documental; no se hicieron otras E2E o consultas de BD |

Los35 escenarios son el inventario de la especificación, no35 ejecuciones MySQL/IIS. La trazabilidad siguiente agrupa su implementación/cobertura por requisito y conserva el alcance de cada evidencia.

| Requisito | Implementación revisada | Evidencia y límite |
| --- | --- | --- |
| RQ-01 Identidad/historia | DTOs/Modelo DiagnosticoPersistente; ServicioConsultaImportacion.Diagnostico; panel de historial | Error histórico y guardado confirmado leídos en65/4131; referencias ausentes y estado observado separados en native/cliente |
| RQ-02 Certeza | Captura.ObservarEstado/Finalizar |27 casos nativos y rechazo real INCIERTO; ninguna excepción se convierte por sí sola en NO_INICIADO |
| RQ-03 Captura existente | ASMX EjecutarEntradaOperativa; handler Upload.ProcessRequest |Finalización tras delegado/recepción en el harness; rechazo y guardado durables reales; lecturas sin mutación |
| RQ-04 Persistencia aislada | GuardarDiagnostico; conexión AutoEnlist=False; índice único |Persistencia real del rechazo y del éxito; rollback/idempotencia ejercitados localmente, no una prueba destructiva adicional de MySQL |
| RQ-05 Fallo del registrador | Captura.Finalizar; apertura/comando2s |Fallo/timeout local conserva respuesta y un solo intento; no se provocó caída real del registrador |
| RQ-06 Autoridad/cursor | ServicioConsultaImportacion.Diagnostico; predicado SQL del repositorio |Dueño, nueva sesión y cursor reales; otro propietario/revocación/append nativos; otra cuenta del endpoint nuevo no ejecutada en IIS |
| RQ-07 Interfaz | ImportacionCarpetas.js/Vista/CSS |QA/Chromium previa de foco390/1280, cierre/reapertura/respuesta tardía; JS idéntico al corte probado |
| RQ-08 Compatibilidad | Capacidad de esquema; cliente normalizarDiagnosticos |Historial vacío, capacidad ausente, lote completado y sobre anterior con fixtures; no se borró tabla real para probar ausencia |
| RQ-09 Proyección | ProyectarDiagnostico; DTO cerrado; catálogo cliente |Límites16KiB/4puntos/16incidencias y marcadores privados rechazados en pruebas; solo salida saneada de las E2E |
| RQ-10 Migración/retención | SQL11 y guía; ValidarEsquemaDiagnostico |Preflight real de definición antes de almacenar; ausencia/incompatibilidad locales; sin purga o DDL nuevo |
| RQ-11 Reutilización | CLI/spec/driver DOC111; DOC117/119; matriz D01–D05 |Dos ventanas con estados separados; no se convierte STOPPED en PASS ni se transfiere autorización |
| RQ-12 Entrega | Documentación, evidencia local OPSXJ, Git |Evidencia registrada y código revisado; aceptación completa/publicación/merge/archivo aún no realizados |

## Hallazgos y acciones

**CRITICAL C1 — Tarea5.10 abierta**, tasks.md:54. D01 está ejecutado de forma acotada, pero D02–D05 conservan variantes reales pendientes. Antes de marcarla completa debe existir una decisión expresa sobre la propuesta de abajo o evidencia nueva de esas variantes. No se solicita ni lanza otra E2E automáticamente.

**CRITICAL C2 — Tarea6.3 abierta**, tasks.md:61. Después de resolver C1, completar revisión/evidencias ligadas al candidato final y entrega Git/remoto. La rama feature/DOC-131 todavía no está publicada; no hay merge ni archivo autorizado por esta revisión.

**WARNING W1 — Metadatos por SHA anteriores.** El auditor marca STALE la revisión497dd y encuentra unit/build/manual_qa497dd y E2E6af1fee7 frente a5bd80155. No indica un fallo nuevo de producto. Reconciliar su procedencia al cerrar, citando el corte realmente ejecutado y la equivalencia comprobada; no fingir build/QA/E2E nuevas solo para cambiar el SHA.

**WARNING W2 — Límites reales.** Acceso negativo de otra cuenta al endpoint nuevo, acuse deliberadamente suprimido de una mutación DOC131, consultas SQL/HTTP solapadas y vacío antes de la primera observación no se ejecutaron como una E2E adicional. Mantener esos límites en el acta, aunque se acepte el cierre acotado.

## Procedencia y equivalencia comprobadas

Comparación de todas las rutas de producto (Modelo/DTOs/Services/Infrastructure/webservice/generic_control/js/Gestion y vbproj) entre497dd y5bd80155: **ninguna diferencia**. La DLL activa conserva SHAe25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b. Por ello se conserva el build/QA anteriores, sin repetirlos por cambios exclusivos de soporte/documentación.

El parcial nativo DOC131 permanece idéntico desde430ec02f:27 casos. La E2E real ejecutada en6af1fee7 conserva exactamente codeShaaf2a6bd063a5f889b5c1d1f3d8554bb23e40aa7bf9f9e68c910ce357b725cef3 y driverSha1fd6e4e61883d9dda837eca778cace8c91eaa2af3cd46874a03a322479a69846 en la revisión actual. No se reutiliza únicamente porque coincida un nombre de función.

Se extrajeron otra vez los métodos completos del corte DOC1202c37beef y del actual, normalizando únicamente CRLF/LF y espacios exteriores:

| Método común | SHA256 idéntico |
| --- | --- |
| ObtenerContextoLote |aee0724ca9c0c9f2b6faee7a15a569f74d8911d3ef07120d61f657f505c96508 |
| BloquearLoteRecepcion |3a7bed52415b17a09901c945090dd8684db136ba343644ea0c1ad69869caa15f |
| CargarArchivoRecepcion |3b23ffed0aa6841aa8d4a6e9575ab76bf0fb14a24dc251b403bdabc90606ec9a |

La QA DOC1205f7af8f5354a4fca5e2eb5c7a53b4b4d acredita denegaciones403 y carrera real común. No conserva la empresa de la segunda cuenta; no se inventa esa identidad ni se afirma equivalencia de todo el endpoint nuevo. El caso nativo new_endpoint_rechecks_owner_and_revocation sí prueba el rechazo de otro propietario del mismo ámbito antes de leer diagnóstico, en memoria. [Procedencia y límites de DOC130](doc130-reutilizacion-evidencia-20261201.md).

Nueva prueba en el suite cliente vigente: acuse de AvanzarLote perdido, confirmación recuperada por consulta de archivo sin necesitar operacionId perdido, dos lecturas idénticas y exactamente un envío de guardado. **10/10 cliente PASS**, con transporte controlado. La primera corrida nueva omitió mensaje en el sobre sintético y fue rechazada correctamente como RESPUESTA_INVALIDA; se corrigió el fixture, no el producto, y ambos logs se conservan. Esta prueba une el consumidor diagnóstico actual con el tratamiento de acuse perdido; no acredita una supresión real adicional en IIS.

Artefactos locales excluidos: `.tmp/doc131-cierre-20261202/provenance.json`, governance.json, client-loss.log/client-loss-fixed.log y scripts de reproducción. La nueva prueba no requirió MSBuild, despliegue, credenciales, SQL o más pruebas sobre el lote65.

## Propuesta concreta pendiente de decisión

Aceptar DOC131 con la evidencia acumulada: diagnóstico real del rechazo/corrección, reapertura/nueva sesión ya comprobadas en la ventana productora, y almacenamiento único/original/historial/cursor/invariantes confirmados en la continuación65/4131; sumar las garantías nativas/cliente/Chromium actuales y la equivalencia de las rutas comunes.

| Caso | Cobertura que se propone aceptar | Límite que seguiría declarado |
| --- | --- | --- |
| D01 |EJECUTADO_ACOTADO, dos ventanas reales con procedencia separada |No prometer captura universal ni otros fallos no provocados |
| D02 |REUTILIZACIÓN_PROPUESTA: aislamiento común real DOC120 + prueba nativa del endpoint nuevo + invariantes reales DOC131 |No nueva sesión real de otra cuenta en este endpoint |
| D03 |REUTILIZACIÓN_PROPUESTA: guardado/historia/único escritor real DOC131 + cliente actual con pérdida de acuse controlada + garantía común DOC130 |No supresión real de la respuesta de una mutación DOC131 |
| D04 |REUTILIZACIÓN_PROPUESTA: cursor/correlación reales + append nativo + respuesta tardía Chromium |No nueva intercalación de conexiones reales concurrentes |
| D05 |REUTILIZACIÓN_PROPUESTA: ausencia/capacidad/compatibilidad en fixtures + lectura confirmada y cola vacía reales |La cola vacía no demuestra ausencia antes del primer diagnóstico de un fixture nuevo |

No se modifican los requisitos funcionales ni se marca una variante pendiente como PASS. La propuesta acepta los límites de validación real enumerados, manteniendo su cobertura local; no elimina implementaciones o tests. No supone cerrar Jira, archivar OpenSpec ni publicar/mergear la rama en este momento.

El [diseño](../../../../../openspec/changes/archive/2026-12-02-doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/design.md) exige que los estados de evidencia se registren «solo con decisión expresa y procedencia». La propuesta permanece pendiente hasta recibir esa decisión para DOC131; el «aceptado» histórico de DOC130 no se traslada. Mientras tanto:37/39, dos hallazgos críticos de completitud y ningún archivo/lote nuevo. No está listo para archivo.
