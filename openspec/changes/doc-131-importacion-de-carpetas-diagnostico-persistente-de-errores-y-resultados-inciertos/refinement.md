<!-- opsxj:refinement version=1 state=approved -->
# Refinamiento DOC-131 —2026-12-01

## Fuente y alcance

Ticket DOC-131, perfil legacy-webforms-vb, inspección sobre52722329 en la carpeta principal. Fuente íntegra: [contexto Jira](specs/importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/jira-context.md). Continuación solicitada por el usuario: refinamiento de propuesta/diseño/requisitos/tareas. Revisión técnica por Codex; approved acredita la planificación contrastada, sin firma humana de pruebas, implementación, DDL, despliegue ni E2E.

## Contexto inspeccionado

Se contrastaron los puntos de entrada y captura, resultado posterior de coordinadores, consulta/autoridad, diario e historial DOC130, handler multipart real, DTOs, panel de diagnóstico y suites/ejecutor existentes. Inventario completo en design.md: rutas existentes comprobadas y nuevos archivos identificados como propuestas. Contexto autorizado efímero y traza no constituyen persistencia pública. La matriz distingue un efecto confirmado del acuse de diagnóstico.

## Decisiones aprobadas

| ID | Decision verificable | Evidencia de codigo | Design | Requirement | Tasks |
|---|---|---|---|---|---|
| D-01 | Un diagnóstico conserva la operación observada, sus referencias comprobadas y su fecha, separado del estado vigente y de las evidencias documentales. | ServicioPerfilImportacion.vb: DiagnosticoOperacionImportacion; ImportacionCarpetas.js: ultimaOperacion. | D-01 | RQ-01 | Origen: D-01, RQ-01 |
| D-02 | Separar clasificación del incidente y certeza del efecto. Usar prueba del coordinador/checkpoint, nunca tipo de excepción, timeout, antigüedad o escritorVivo como prueba de ausencia de efecto. | CoordinadorImportacionCarpetas.Documento.vb y .Creacion.vb: captura y lectura posterior; ImportacionCarpetasApi.js: detalleOperacion. | D-02 | RQ-02 | Origen: D-02, RQ-02 |
| D-03 | Acumular observaciones tipadas durante la petición y finalizar una sola captura después de que termine la operación principal, incluidos los errores absorbidos por adaptadores/coordinadores. | WebServiceImportacionCarpetas.asmx.vb: EjecutarEntradaOperativa; generic_control/ImportacionCarpetasUpload.ashx.vb: ProcessRequest; adaptadores existentes. | D-03 | RQ-03 | Origen: D-03, RQ-03 |
| D-04 | Añadir una tabla independiente ra_integracion_diagnostico, una fila inmutable por operacionId del servidor, mediante conexión/transacción separadas y después del commit o rollback principal. | Sql/02-carga-carpetas-mysql51.sql: intento/evento; MySqlImportacionCarpetasRepository.CorreccionNombre.vb: HistorialNombreSinInicio. | D-04 | RQ-04 | Origen: D-04, RQ-04 |
| D-05 | Registrar una sola vez, con apertura y comando acotados, sin retry, nueva transacción de negocio, trabajo en segundo plano ni escritura compensatoria. | DiagnosticoOperacionImportacion.Registrar: trace aislado; respuesta operativa y checkpoints V2 existentes. | D-05 | RQ-05 | Origen: D-05, RQ-05 |
| D-06 | Reutilizar autoridad de sesión/importación, propietario, empresa, destino y recurso; agregar una consulta de solo lectura con cursor estable y pertenencia revalidada. | ServicioConsultaImportacion.vb: Autorizar/ConsultarConfirmacion; MySqlImportacionCarpetasRepository.Consulta.vb: SELECT sin FOR UPDATE. | D-06 | RQ-06 | Origen: D-06, RQ-06 |
| D-07 | Integrar el historial en Ver error y diagnóstico y en la consulta de la ventana moderna; mantener separados observación local, historial servidor y estado actual. | ImportacionCarpetasVista.js: diagnosticoBloqueo; ImportacionCarpetas.js: consultar/action; fixture doc120-importacion-browser.cjs. | D-07 | RQ-07 | Origen: D-07, RQ-07 |
| D-08 | Anunciar solo la capacidad diagnóstica nueva; conservar clientes anteriores, lectores y representaciones históricas de plan/evidencia. | ImportacionCarpetasApi.js: sobre; ServicioConsultaImportacion; Gestion/WebFormProducionDocumental.aspx; compatibilidad DOC128/DOC130. | D-08 | RQ-08 | Origen: D-08, RQ-08 |
| D-09 | Reutilizar catálogo de códigos/campos y construir una representación tipada; nunca almacenar ni publicar texto de excepción, SQL, conexiones, tokens, rutas físicas o payloads originales. | DiagnosticoOperacionImportacion.Publicar/CampoSeguro/Incidencia/Registrar; tests/ImportacionCarpetasMensajesBehaviorTests.cs. | D-09 | RQ-09 | Origen: D-09, RQ-09 |
| D-10 | Entregar SQL manual simple MySQL5.1 y guía de preflight/capacidad/retorno; limitar tamaño y costo por solicitud, sin purga automática nueva. | Sql/02-carga-carpetas-mysql51.sql; Sql/10-instalar-correccion-nombre-mysql51.sql; ServicioConsultaImportacion.DiagnosticarRetencion. | D-10 | RQ-10 | Origen: D-10, RQ-10 |
| D-11 | Ampliar suites y ejecutores existentes con escenarios de persistencia/consulta y un plan E2E por ventana, diferenciando evidencia real previa de las garantías nuevas. | tests/doc120-diagnostico-bloqueo.test.cjs; tests/doc120-parada-diagnostico.test.cjs; harness net461; runner DOC111 y soporte DOC119/DOC117. | D-11 | RQ-11 | Origen: D-11, RQ-11 |
| D-12 | Documentar contratos, rutas, funciones, cobertura, comandos y límites; registrar en la carpeta principal y comunicar Git/remoto. | AGENTS.md; Doc/Tecnica/Opsxj; Diseno/design.md; Validacion; manifiesto OPSXJ. | D-12 | RQ-12 | Origen: D-12, RQ-12 |

## Requisitos verificables

| ID | Resultado observable | Escenario | Riesgo/compatibilidad |
|---|---|---|---|
| RQ-01 | El historial no sustituye plan, intento, bytes, nombre corregido, IDs, revisiones ni acciones vigentes. | Escenarios RQ-01 en spec.md. | Control D-01 desarrollado en design.md y verificación en tasks.md. |
| RQ-02 | Una espera sin evidencia de error no se presenta como fallo demostrado; un acuse perdido no permite repetir un efecto. | Escenarios RQ-02 en spec.md. | Control D-02 desarrollado en design.md y verificación en tasks.md. |
| RQ-03 | La captura cubre ASMX operativo y recepción multipart autorizadas; las consultas no generan registros ni recursión diagnóstica. | Escenarios RQ-03 en spec.md. | Control D-03 desarrollado en design.md y verificación en tasks.md. |
| RQ-04 | Un rollback de negocio no borra el diagnóstico que pudo registrarse; no se añaden eventos al diario de control ni se reescriben evidencias. | Escenarios RQ-04 en spec.md. | Control D-04 desarrollado en design.md y verificación en tasks.md. |
| RQ-05 | Una falla o un acuse incierto del diagnóstico no cambia ok/codigo/HTTP/datos del negocio y nunca repite un escritor ni libera una reserva. | Escenarios RQ-05 en spec.md. | Control D-05 desarrollado en design.md y verificación en tasks.md. |
| RQ-06 | Una referencia de operación no otorga acceso; otra cuenta incluso en la misma empresa no lee el diagnóstico ajeno. | Escenarios RQ-06 en spec.md. | Control D-06 desarrollado en design.md y verificación en tasks.md. |
| RQ-07 | Respuestas tardías, recarga y filtros no mezclan recursos; solo las acciones actuales del servidor habilitan corregir, verificar, recuperar o continuar. | Escenarios RQ-07 en spec.md. | Control D-07 desarrollado en design.md y verificación en tasks.md. |
| RQ-08 | Sin esquema o diagnóstico previo se informa ausencia o indisponibilidad, sin bloquear el negocio ni inventar un error original. | Escenarios RQ-08 en spec.md. | Control D-08 desarrollado en design.md y verificación en tasks.md. |
| RQ-09 | Las respuestas y el historial solo contienen códigos, mensajes controlados, referencias y contexto permitido, con límites explícitos y referencia técnica segura. | Escenarios RQ-09 en spec.md. | Control D-09 desarrollado en design.md y verificación en tasks.md. |
| RQ-10 | DDL y mantenimiento requieren autorización propia; se conservan diagnósticos existentes y la falta de una política diagnóstica aprobada no autoriza borrar. | Escenarios RQ-10 en spec.md. | Control D-10 desarrollado en design.md y verificación en tasks.md. |
| RQ-11 | Los dobles no acreditan commit/rollback real; las autorizaciones, datos y excepciones de DOC130 no se transfieren a DOC131. | Escenarios RQ-11 en spec.md. | Control D-11 desarrollado en design.md y verificación en tasks.md. |
| RQ-12 | El refinamiento no acredita implementación, migración, despliegue ni E2E. DOC130 continúa cerrado y sus vínculos/recuperación se preservan. | Escenarios RQ-12 en spec.md. | Control D-12 desarrollado en design.md y verificación en tasks.md. |

## Resultado del refinamiento

Doce decisiones/requisitos, cobertura específica y reutilización explícita; sin cambios de producto. No trasladar autorizaciones, secretos, lotes o excepciones de DOC130. Auditoría: `npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-131 --sync`; estructura: `openspec.cmd validate doc-131-importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos --strict`. El gobierno integral permanece pendiente de implementación y evidencias reales.
