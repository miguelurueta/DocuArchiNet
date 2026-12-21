<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12,D-13,D-14,D-15,D-16 -->
# Tareas DOC-136

Plan de implementación. Ninguna casilla representa trabajo funcional ejecutado. Complejidad S/M relativa; cada tarea tiene un resultado principal y su comprobación. La prioridad inicial es recepción y diagnóstico. Las dependencias por grupo se completan antes de integrar su UI.

## 1. Compatibilidad y contratos base

- [ ] 1.1 [S] Capturar hashes y rutas de las superficies protegidas. Área/archivos: `workflow/ClassAlmacenamiento.vb; Web.config; controles compartidos`. Origen: D-01, RQ-01. Verificación: un manifiesto de línea base permite comparar exactamente esas superficies.
- [ ] 1.2 [M] Definir DTOs tipados de decisión y resultado de recuperación de recepción. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/; Modelo/ProduccionDocumental/ImportacionCarpetas/`. Origen: D-16, RQ-16. Verificación: serialización compatible y rechazo de IDs, revisiones o acciones inválidas.
- [ ] 1.3 [M] Agregar la lectura idempotente de resultados de recuperación por clave y recurso. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository*.vb`. Origen: D-16, RQ-16. Verificación: misma clave y solicitud devuelve el resultado; otra solicitud produce conflicto.
- [ ] 1.4 [S] Verificar rechazo de contexto ajeno en los nuevos puertos de recuperación. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasContextAdapter.vb; tools/e2e/labs/doc136-importacion/verify-contratos.ps1`. Origen: D-01, RQ-01. Verificación: usuario, empresa y destino ajenos no acceden ni modifican evidencia.

## 2. Diagnóstico del fallo original

- [ ] 2.1 [M] Conservar la excepción original al clasificar fallos del staging. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb`. Origen: D-11, RQ-11. Verificación: un fallo de IO conserva su causa interna y el código público compatible.
- [ ] 2.2 [M] Registrar el punto específico del fallo de recepción. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb`. Origen: D-11, RQ-11. Verificación: directorio, apertura, escritura, validación, renombrado y checkpoint se distinguen.
- [ ] 2.3 [M] Persistir el diagnóstico técnico privado sin depender de TraceListener. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioPerfilImportacion.vb:DiagnosticoOperacionImportacion`. Origen: D-11, RQ-11. Verificación: con cero listeners existe diagnóstico correlacionado o fallo explícito del canal sin cambiar negocio.
- [ ] 2.4 [S] Probar redacción y fallo del canal técnico. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-diagnostico.ps1`. Origen: D-11, RQ-11. Verificación: rutas privadas y credenciales no aparecen en la respuesta y el negocio conserva su resultado.

## 3. Clasificación y exclusión de recepción

- [ ] 3.1 [M] Implementar la clasificación tipada del temporal y del escritor. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion*.vb`. Origen: D-04, RQ-04. Verificación: completo, parcial, ausente, ocupado e insuficiente producen decisiones distintas.
- [ ] 3.2 [M] Agregar una guardia de recepción conservable durante la recuperación. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/; Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion*.vb`. Origen: D-04, RQ-04. Verificación: la guardia acredita exclusión y no se libera antes de la decisión transaccional.
- [ ] 3.3 [M] Comprobar la reclamación vigente dentro de la exclusión antes de escribir. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb; Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.vb`. Origen: D-04, RQ-04. Verificación: una solicitud que esperaba la guardia no escribe tras invalidarse su reclamación.
- [ ] 3.4 [M] Registrar la versión de protocolo y los hitos del escritor de recepción. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository*.vb`. Origen: D-16, RQ-16. Verificación: la auditoría distingue intentos compatibles de históricos sin acreditación.
- [ ] 3.5 [M] Probar la carrera entre receptor esperando y cierre de recuperación. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-recepcion.ps1`. Origen: D-04, RQ-04. Verificación: solo la reclamación vigente puede escribir y no se produce interbloqueo.

## 4. Confirmación del PDF ya recibido

- [ ] 4.1 [M] Consultar la elegibilidad de recuperación de una recepción. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion*.vb`. Origen: D-05, RQ-05. Verificación: devuelve capacidad según intento y evidencia sin mutar la recepción.
- [ ] 4.2 [M] Confirmar el completo verificado con la identidad del intento resuelta en servidor. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion.vb:ReconciliarRecepcion`. Origen: D-05, RQ-05. Verificación: INCIERTO/NO_INICIADO pasa a RECIBIDO únicamente con evidencia válida.
- [ ] 4.3 [M] Exponer los endpoints tipados de consulta y recuperación de recepción. Área/archivos: `WebService/WebServiceImportacionCarpetas*.vb; DTOs/ProduccionDocumental/ImportacionCarpetas/`. Origen: D-05, RQ-05. Verificación: POST con sesión, CSRF y autorización publica solo campos del contrato.
- [ ] 4.4 [M] Probar respuesta perdida antes y después del commit de recepción. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-recepcion.ps1`. Origen: D-05, RQ-05. Verificación: la repetición devuelve la misma recepción sin transferir ni duplicar contenido.

## 5. Cierre seguro y reenvío de recepción

- [ ] 5.1 [M] Acreditar el cierre sin efectos con guardia y revisiones vigentes. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion*.vb; Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository*.vb`. Origen: D-06, RQ-06. Verificación: ausencia o parcial por sí solos no autorizan el cierre.
- [ ] 5.2 [M] Persistir el cierre auditado de recepción en una transacción. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository*.vb`. Origen: D-06, RQ-06. Verificación: finaliza solo el intento elegible y libera su referencia conservando parciales.
- [ ] 5.3 [M] Exponer consulta del resultado del cierre por clave. Área/archivos: `WebService/WebServiceImportacionCarpetas*.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion*.vb`. Origen: D-16, RQ-16. Verificación: recupera un commit sin repetir la decisión de cierre.
- [ ] 5.4 [S] Mantener resolución asistida para históricos sin protocolo acreditado. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/ServicioRecepcionImportacion*.vb`. Origen: D-06, RQ-06. Verificación: el intento 27374 se usa solo como referencia y no se desbloquea por ausencia.
- [ ] 5.5 [M] Habilitar reselección de un rechazo de recepción elegible. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js`. Origen: D-06, RQ-06. Verificación: solo una capacidad vigente permite vincular el original para reenviar.
- [ ] 5.6 [M] Separar el nuevo envío del cierre de recepción. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-06, RQ-06. Verificación: cerrar no envía y el envío posterior obtiene una reclamación nueva.
- [ ] 5.7 [M] Probar parcial, ausencia, rechazo, escritor activo y doble recuperación. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-recepcion.ps1`. Origen: D-06, RQ-06. Verificación: no hay liberación indebida ni duplicado de intento confirmado.

## 6. Acciones de recepción y mensajes en pantalla

- [ ] 6.1 [M] Distinguir recuperación de recepción de reconciliación documental. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:accionesRecurso,bloqueoFlujo`. Origen: D-12, RQ-12. Verificación: INCIERTO de recepción con efecto NO_INICIADO no depende de RECONCILIAR documental.
- [ ] 6.2 [M] Mostrar verificar, cerrar o resolución asistida según capacidad vigente. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-12, RQ-12. Verificación: cada acción explica su efecto y requiere una decisión distinta para reenviar.
- [ ] 6.3 [M] Conservar referencias y consultar una recuperación sin respuesta. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-12, RQ-12. Verificación: recargar y doble clic no vuelven a ejecutar una mutación incierta.
- [ ] 6.4 [M] Probar accesibilidad y responsive de las acciones de recuperación. Área/archivos: `tests/doc136-recuperacion.browser.test.cjs; js/gestion/ImportacionCarpetas/ImportacionCarpetas.css`. Origen: D-12, RQ-12. Verificación: foco, teclado y anchos móvil/escritorio mantienen accesibles las acciones.

## 7. Preparación y confirmación del lote

- [ ] 7.1 [S] Aclarar la continuidad de preparación después de recargar. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:consultar-preparacion; js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-02, RQ-02. Verificación: distingue misma ventana, revisión sellada, lote existente y nueva revisión necesaria.
- [ ] 7.2 [M] Probar preparación pausada, sellada y vencida tras recarga. Área/archivos: `tests/doc120-preparacion-segmentada.test.cjs; tests/doc136-recuperacion.browser.test.cjs`. Origen: D-02, RQ-02. Verificación: consultar o reseleccionar no confirma ni transfiere PDF.
- [ ] 7.3 [M] Obtener una decisión consistente de confirmación bajo serialización por plan. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Consulta.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb`. Origen: D-03, RQ-03. Verificación: no ofrece preparar otro plan mientras una confirmación serializada del mismo plan puede quedar confirmada.
- [ ] 7.4 [M] Extender el resultado de consulta de confirmación con una acción verificable. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion.vb`. Origen: D-03, RQ-03. Verificación: un cliente anterior sigue leyendo confirmada y el nuevo no usa false como prueba negativa.
- [ ] 7.5 [M] Ofrecer reintentar el mismo plan o preparar revisión según decisión del servidor. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js:verify; js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-03, RQ-03. Verificación: una confirmación perdida deja una salida explícita sin un lote adicional.
- [ ] 7.6 [M] Probar confirmaciones concurrentes y respuesta perdida. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-confirmacion.ps1`. Origen: D-03, RQ-03. Verificación: dos solicitudes del mismo plan producen un solo lote y el vencido no crea otro.

## 8. Recuperación de creación de expediente

- [ ] 8.1 [M] Publicar el motivo de no elegibilidad de creación incierta. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Reconciliacion.vb; Services/ProduccionDocumental/ImportacionCarpetas/ServicioConsultaImportacion*.vb`. Origen: D-07, RQ-07. Verificación: distingue reserva retomable, identidad conocida y evidencia insuficiente.
- [ ] 8.2 [S] Mostrar la resolución asistida sin ofrecer otra creación. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-07, RQ-07. Verificación: un intento iniciado sin IDs mantiene bloqueo y referencias sin botón de duplicación.
- [ ] 8.3 [M] Probar equivalencia de RetomarCreacion y reconciliación existentes. Área/archivos: `tests/doc120-retomar-creacion.test.cjs; tools/e2e/labs/doc136-importacion/verify-matriz.ps1`. Origen: D-07, RQ-07. Verificación: la recuperación no crea un segundo expediente ni cambia IDs confirmados.

## 9. Reevaluación de índices rechazados

- [ ] 9.1 [M] Definir la capacidad de reevaluación del rechazo VALORES_INCOMPATIBLES. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb`. Origen: D-08, RQ-08. Verificación: solo permite PDF recibido, expediente válido y ausencia de inicio documental.
- [ ] 9.2 [M] Resolver nuevamente las reglas del snapshot sin modificar estados durante el cálculo. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Valores.vb; CoordinadorProveedorIndices`. Origen: D-08, RQ-08. Verificación: la resolución usa el perfil confirmado y no recalcula valores ya fijados.
- [ ] 9.3 [M] Persistir el resultado auditado de reevaluación mediante comparación de revisiones. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Valores.vb`. Origen: D-08, RQ-08. Verificación: éxito fija el conjunto completo y un nuevo rechazo conserva evidencia sin almacenar.
- [ ] 9.4 [M] Exponer la reevaluación explícita en endpoint y contrato. Área/archivos: `WebService/WebServiceImportacionCarpetas*.vb; DTOs/ProduccionDocumental/ImportacionCarpetas/`. Origen: D-08, RQ-08. Verificación: repetición por clave devuelve el resultado sin consultar otra vez al proveedor.
- [ ] 9.5 [M] Ofrecer reevaluar índices sin ampliar la edición manual de campos. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-08, RQ-08. Verificación: un rechazo elegible tiene salida y los campos fuera del contrato siguen protegidos.
- [ ] 9.6 [M] Probar rechazo recuperable y rechazo no elegible. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-indices.ps1; tests/doc136-indices.browser.test.cjs`. Origen: D-08, RQ-08. Verificación: se conservan PDF, expediente y snapshot; un inicio documental bloquea reevaluación.

## 10. Recuperación de almacenamiento V2

- [ ] 10.1 [M] Proyectar capacidades diferentes para PREPARADO y RETORNO_OBSERVADO. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionPreparado.vb`. Origen: D-09, RQ-09. Verificación: AUTORIZADO sin retorno no se presenta como cierre ni confirmación disponible.
- [ ] 10.2 [M] Separar en el cliente cierre sin invocación y confirmación de retorno conocido. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-09, RQ-09. Verificación: una respuesta con documento no pasa por la validación de cierre PREPARADO.
- [ ] 10.3 [M] Presentar acciones documentales y límites según fase V2. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-09, RQ-09. Verificación: distingue recuperar reserva, cerrar preparado, confirmar retorno y revisar metadatos.
- [ ] 10.4 [M] Probar retorno observado con respuesta de recuperación perdida. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-documento.ps1`. Origen: D-09, RQ-09. Verificación: los mismos IDs se confirman una vez sin llamar al escritor.
- [ ] 10.5 [M] Verificar regresión de restauración y cierre de preparado. Área/archivos: `tests/doc133-recuperacion-browser.test.cjs; tests/doc133-restauracion-browser.test.cjs`. Origen: D-09, RQ-09. Verificación: restaurar no reemplaza el PDF y cerrar PREPARADO no confirma documento.

## 11. Cierre y continuidad independiente

- [ ] 11.1 [M] Conservar la recuperación del cierre por la misma clave. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; Services/ProduccionDocumental/ImportacionCarpetas/ServicioCierreLoteImportacion.vb`. Origen: D-10, RQ-10. Verificación: una respuesta perdida se resuelve consultando auditoría antes de otra decisión.
- [ ] 11.2 [M] Mostrar la causa y recurso que impiden cerrar. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js`. Origen: D-10, RQ-10. Verificación: un pendiente o límite de verificación permanece visible y no aparece como completado.
- [ ] 11.3 [M] Probar cierre sin respuesta, límite y documentos pendientes. Área/archivos: `tests/doc133-cierre-lote-browser.test.cjs; tools/e2e/labs/doc136-importacion/verify-matriz.ps1`. Origen: D-10, RQ-10. Verificación: la consulta no repite el cierre y se conservan límites y estados.
- [ ] 11.4 [S] Conservar el pendiente excluido al continuar otros recursos. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js; Services/ProduccionDocumental/ImportacionCarpetas/ServicioContinuidadSeguraImportacion.vb`. Origen: D-13, RQ-13. Verificación: continuar otros no muestra el archivo excluido como recuperado.
- [ ] 11.5 [M] Probar continuidad con observación vencida y escritor vivo. Área/archivos: `tests/doc133-continuidad-browser.test.cjs; tools/e2e/labs/doc136-importacion/verify-matriz.ps1`. Origen: D-13, RQ-13. Verificación: no cambia recursos excluidos ni reanuda con una observación inválida.

## 12. Validación integral y entrega

- [ ] 12.1 [M] Ejecutar la matriz de interrupciones contra SQL y staging aislados. Área/archivos: `tools/e2e/labs/doc136-importacion/verify-matriz.ps1`. Origen: D-14, RQ-14. Verificación: cada fase acredita estado, IDs y contador de invocaciones antes/después de los cortes.
- [ ] 12.2 [M] Compilar y empaquetar el candidato con todas las clases y activos nuevos. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj; tools/e2e/scripts/package-doc136-recuperacion.cjs`. Origen: D-15, RQ-15. Verificación: el paquete reproduce el código probado y conserva los hashes protegidos.
- [ ] 12.3 [M] Ejecutar E2E de recuperación con ambiente y cuenta autorizados. Área/archivos: `tools/e2e/scripts/run-doc136-recuperacion.cjs; matriz DOC-136`. Origen: D-14, RQ-14. Verificación: la evidencia distingue llamadas reales y simuladas y verifica ausencia de duplicados.
- [ ] 12.4 [S] Actualizar el flujo técnico final desde los métodos implementados. Área/archivos: `Doc/Tecnica/Opsxj/doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases/07-FlujoTecnico.txt`. Origen: D-15, RQ-15. Verificación: cada caja tiene método real, contrato, decisión y error del código final.
- [ ] 12.5 [S] Completar la matriz final de resultados y límites de recuperación. Área/archivos: `Doc/Tecnica/Opsxj/doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases/06-MatrizRecuperacion.md`. Origen: D-14, RQ-14. Verificación: cada estado tiene evidencia o una limitación explícita sin afirmar pruebas no ejecutadas.
- [ ] 12.6 [M] Verificar el procedimiento de actualización y reversión compatible. Área/archivos: `Doc/Tecnica/Opsxj/doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases/08-DespliegueRollback.md`. Origen: D-15, RQ-15. Verificación: el ensayo no elimina evidencia ni habilita receptores antiguos para reclamaciones nuevas.
- [ ] 12.7 [S] Validar trazabilidad y cierre documental del cambio. Área/archivos: `openspec/changes/doc-136-recuperacion-controlada-de-importacion-de-carpetas-en-las-siete-fases; documentación técnica DOC-136`. Origen: D-16, RQ-16. Verificación: OpenSpec y OPSXJ no aceptan tareas o evidencias de implementación sin terminar.
