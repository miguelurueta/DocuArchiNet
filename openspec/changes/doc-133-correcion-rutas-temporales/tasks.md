<!-- opsxj:refinement-traceability version=1 artifact=tasks decisions=D-01,D-02,D-03,D-04,D-05,D-06,D-07,D-08,D-09,D-10,D-11,D-12 -->
# Tareas atómicas DOC-133

Estado de implementación: sin iniciar. Estas tareas describen trabajo futuro; el refinamiento no autoriza código, despliegue ni efectos reales. S/M expresan complejidad relativa, no duración. Cada tarea tiene un entregable y una verificación principal.

Dependencias: 1 antes de usar copias; 2 antes del cierre; 3 antes de consolidar cierres; 4 antes de UI; 5 depende de 2–4; 6 antes de ejecutar ventanas nuevas; 7 usa las capas correspondientes y precede a 8. Las tareas de build/congelamiento de 9 se ejecutan antes de publicar y su documentación se actualiza durante cada etapa. Laboratorio real, despliegue e intervención conservada requieren autorizaciones distintas y no heredan permisos históricos.

La tarea de continuidad real no autoriza un reproceso si el intento no puede cerrarse o la raíz tiene otras causas. En ese caso registrar la limitación y conservar bloqueo; no modificar expectativas ni darla por completada.


## 1. Ruta privada y preflight

- [ ] 1.1 [M] Definir el puerto opcional y el lease de copia V2. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasTrabajoInterfaces.vb`. Origen: D-01, RQ-01. Verificación: el adaptador sólo obtiene Ruta/Validar/Dispose y los proveedores V1 mantienen su contrato.
- [ ] 1.2 [M] Materializar la copia íntegra en ICWork con propietario exclusivo. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Trabajo.vb`. Origen: D-01, RQ-01. Verificación: nombre efectivo, bytes y hash coinciden y un enlace/ruta ajena no crea la copia.
- [ ] 1.3 [M] Acotar el retiro de copias propias y huérfanas acreditadas. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Trabajo.vb`. Origen: D-01, RQ-01. Verificación: lease vivo y copia ajena se conservan; retiro elegible no toca originales ni cambia resultado confirmado.
- [ ] 1.4 [M] Mantener el lease de trabajo hasta terminar escritor y checkpoints. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.ProtocoloV2.vb`. Origen: D-01, RQ-01. Verificación: éxito, error y copia consumida liberan sólo el trabajo propio sin cambiar el orden V2.
- [ ] 1.5 [M] Implementar cálculo y validación de ruta bajo límites legacy. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.Trabajo.vb`. Origen: D-02, RQ-02. Verificación: archivo de 260 o directorio de 248 se rechazan y un nombre válido no se trunca.
- [ ] 1.6 [M] Componer el preflight antes de reservar un intento documental. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Documento.vb; Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionDocumentoImportacion.vb`. Origen: D-02, RQ-02. Verificación: ruta incompatible produce cero ReservarIntento; replay histórico no abre copia.
- [ ] 1.7 [S] Registrar la causa cerrada RUTA_TRABAJO_NO_ADMITIDA. Área/archivos: `catálogos de diagnóstico de ImportacionCarpetas y js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-02, RQ-02. Verificación: servidor y cliente reconocen el código sin publicar ruta ni detalle privado.

## 2. Evidencia y cierre especializado

- [ ] 2.1 [M] Clasificar PREPARADO con diario canónico completo y gate ausente. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionPreparado.vb`. Origen: D-03, RQ-03. Verificación: pausa/expediente poblado califican sólo con prueba íntegra; AUTORIZADO y diario desconocido deniegan.
- [ ] 2.2 [M] Definir la guardia especializada con prueba histórica y actual separadas. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionPreparadoImportacion.vb`. Origen: D-04, RQ-04. Verificación: el contrato no acepta evidencia HTTP ni modifica los tipos V2 históricos.
- [ ] 2.3 [M] Acreditar archivo y ancestros mediante handles NTFS exclusivos. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.RecuperacionPreparado.vb`. Origen: D-04, RQ-04. Verificación: objeto reemplazado con mismos bytes y escritor vivo impiden adquirir la guardia.
- [ ] 2.4 [M] Revalidar la raíz y prueba durable usando su época histórica. Área/archivos: `Infrastructure/ProduccionDocumental/ImportacionCarpetas/AlmacenStagingImportacion.RecuperacionPreparado.vb`. Origen: D-04, RQ-04. Verificación: el mismo objeto tras reinicio califica y otra raíz/volumen falla sin reescribir el checkpoint.
- [ ] 2.5 [M] Implementar el codec cerrado del evento RECUPERAR_PREPARADO_V1. Área/archivos: `Modelo/ProduccionDocumental/ImportacionCarpetas/RecuperacionPreparadoImportacion.vb`. Origen: D-05, RQ-05. Verificación: campos extra, hashes inválidos o versión desconocida son rechazados sin cambiar el codec V2.
- [ ] 2.6 [M] Persistir el cierre con CAS y guarda hasta commit. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionPreparado.vb`. Origen: D-05, RQ-05. Verificación: una transacción conserva pausa, cierra intento, libera archivo y agrega un único evento sin writer.
- [ ] 2.7 [M] Leer el historial del cierre antes de evaluar una nueva recuperación. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.RecuperacionPreparado.vb`. Origen: D-05, RQ-05. Verificación: replay tras nueva reclamación devuelve historia sin guardas, revisiones ni eventos adicionales.
- [ ] 2.8 [M] Enlazar la especialización en la operación RecuperarDocumentoV2. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionPreparado.vb y .RecuperacionV2.vb; Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionReconciliacionImportacion.vb`. Origen: D-03, RQ-03. Verificación: la rama no dispone de writer y la vía positiva/general conserva su resultado y guardas.

## 3. Consolidación causal

- [ ] 3.1 [M] Definir el evaluador puro de incertidumbres vigentes y antecedentes atribuibles. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.Consolidacion.vb`. Origen: D-06, RQ-06. Verificación: creación sin prueba o antecedente no explicado conservan incertidumbre.
- [ ] 3.2 [M] Aplicar el mismo evaluador en consolidación focal e integral. Área/archivos: `Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.ConsolidacionFocal.vb y consolidación integral`. Origen: D-06, RQ-06. Verificación: ambas rutas coinciden para causa resuelta, causa ajena, claim huérfano y pausa conservada.

## 4. Consulta y transporte

- [ ] 4.1 [S] Definir el DTO cerrado de consulta de elegibilidad y motivos. Área/archivos: `DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb`. Origen: D-07, RQ-07. Verificación: sólo aparecen los campos de D-07 y respuestas previas/snapshots conservan representación.
- [ ] 4.2 [M] Proyectar elegibilidad indicativa con lectura focal autorizada. Área/archivos: `Services/ProduccionDocumental/ImportacionCarpetas/CoordinadorImportacionCarpetas.RecuperacionPreparado.vb y repositorio.RecuperacionPreparado.vb`. Origen: D-07, RQ-07. Verificación: leer no abre original, crea claim ni escribe negocio y una revisión antigua no concede elegibilidad.
- [ ] 4.3 [M] Exponer ConsultarRecuperacionDocumentoV2 en el ASMX existente. Área/archivos: `webservice/WebServiceImportacionCarpetas.asmx.vb y .Composicion.vb`. Origen: D-07, RQ-07. Verificación: sesión/CSRF/permiso/propietario inválidos rechazan sin revelar datos ni crear un servicio paralelo.
- [ ] 4.4 [M] Validar consulta y recuperación V2 en el cliente existente. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js`. Origen: D-07, RQ-07. Verificación: IDs/revisiones/códigos y acuses se validan estrictamente sin retry en mutaciones.

## 5. Interfaz por archivo

- [ ] 5.1 [M] Seleccionar el bloqueo documental con creación acreditada. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js: bloqueoFlujo; ImportacionCarpetasVista.js`. Origen: D-08, RQ-08. Verificación: raíz INCIERTO con archivo activo muestra guardado y no inventa creación fallida.
- [ ] 5.2 [M] Agregar confirmación y estados de Cerrar intento sin guardado. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js y ImportacionCarpetasVista.js`. Origen: D-08, RQ-08. Verificación: cancelar no envía; doble clic envía una vez y respuesta ambigua exige consultar sin almacenar.
- [ ] 5.3 [M] Separar la reanudación de lote de la coordinación masiva en este recorrido. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js: flujo de reanudarLote`. Origen: D-08, RQ-08. Verificación: la decisión explícita de reanudar sólo consulta el estado posterior y no inicia otros archivos.
- [ ] 5.4 [M] Habilitar un guardado posterior limitado al archivo seleccionado. Área/archivos: `js/gestion/ImportacionCarpetas/ImportacionCarpetas.js: accionesRecurso y despacho ALMACENAR`. Origen: D-08, RQ-08. Verificación: otra decisión de usuario despacha un único recurso/revisión si el servidor lo permite; cierre solo nunca guarda.

## 6. Infraestructura E2E reutilizada

- [ ] 6.1 [M] Agregar autorización EXISTING_PREPARED al driver compartido. Área/archivos: `tools/e2e/tests/support/doc111-importacion-carpetas.cjs`. Origen: D-09, RQ-09. Verificación: la ventana exacta funciona sin discardable=true y suites descartables/readOnly mantienen sus restricciones.
- [ ] 6.2 [M] Integrar el selector de ventana en la CLI existente. Área/archivos: `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs; tools/e2e/tests/support/doc133-preparado.cjs`. Origen: D-09, RQ-09. Verificación: --check no pide credenciales ni red; modos ambiguos/ventanas consumidas fallan antes de efectos.
- [ ] 6.3 [M] Verificar por identidad física documental y proteger recursos hermanos. Área/archivos: `tools/e2e/tests/support/doc111-importacion-carpetas.cjs: controles SELECT; doc133-preparado.cjs`. Origen: D-09, RQ-09. Verificación: IDs exactos verifican el documento entre varios y las huellas de hermanos/índices se conservan.
- [ ] 6.4 [M] Acotar lectura focal o paginada y presupuesto del historial. Área/archivos: `tools/e2e/tests/support/doc133-preparado.cjs y controles DOC131 reutilizados`. Origen: D-09, RQ-09. Verificación: más de 1000 filas no produce dump, ampliación silenciosa ni falso PASS.

## 7. Pruebas de comportamiento e integración

- [ ] 7.1 [M] Agregar regresión nativa de ruta y ciclo de vida de copia. Área/archivos: `tests/ImportacionCarpetasTrabajoBehaviorTests.cs y arnés .NET existente`. Origen: D-10, RQ-10. Verificación: matriz 259/260, directorio límite, raíz larga, nombre máximo, enlaces, consumo y limpieza satisface RQ-01/RQ-02.
- [ ] 7.2 [M] Probar guardas históricas con procesos NTFS independientes. Área/archivos: `tests/ImportacionCarpetasRecuperacionPreparadoBehaviorTests.cs; patrón StagingV2`. Origen: D-10, RQ-10. Verificación: otra época del mismo objeto califica y reemplazo/retención/otra raíz bloquean.
- [ ] 7.3 [M] Probar que un ejecutor rezagado no atraviesa el gate tras cierre. Área/archivos: `tests/ImportacionCarpetasRecuperacionPreparadoBehaviorTests.cs; pruebas PersistenciaV2`. Origen: D-10, RQ-10. Verificación: el checkpoint CAS cerrado impide AutorizarInvocacion y el contador writer queda en cero.
- [ ] 7.4 [M] Probar atomicidad, replay y revocaciones con el arnés de recuperación. Área/archivos: `tests/ImportacionCarpetasRecuperacionPreparadoBehaviorTests.cs; RecuperacionV2BehaviorTests.cs`. Origen: D-10, RQ-10. Verificación: cada fallo entre escrituras/consolidación revierte y replay no altera un intento nuevo.
- [ ] 7.5 [M] Extender integración MySQL de laboratorio a la recuperación real. Área/archivos: `tests/ImportacionCarpetasRecuperacionPreparadoIntegrationTests.cs; patrón RepositoryIntegrationTests.cs`. Origen: D-10, RQ-10. Verificación: ventana autorizada demuestra rollback real y un solo ganador concurrente sin writer.
- [ ] 7.6 [M] Agregar navegador con servicios simulados para el flujo seleccionado. Área/archivos: `tests/doc133-recuperacion-browser.test.cjs; soportes DOC120 y diagnóstico DOC131`. Origen: D-10, RQ-10. Verificación: se cumplen cancelación/acuse/doble clic/fase real/pausa y cero coordinación masiva.
- [ ] 7.7 [M] Ejecutar E2E integrada en recursos de laboratorio autorizados. Área/archivos: `selector DOC111 extendido y tools/e2e/tests/support/doc133-preparado.cjs`. Origen: D-10, RQ-10. Verificación: IIS autenticado demuestra cierre, reinicio y continuidad por archivo con efectos/IDs saneados.
- [ ] 7.8 [M] Verificar regresión de Q2/Q3, nombres DOC132 y contratos históricos. Área/archivos: `suites DOC118/DOC120/DOC131/DOC132 y pruebas V1/V2 existentes`. Origen: D-10, RQ-10. Verificación: AUTORIZADO sin retorno sigue bloqueado y documentos/snapshots/nombres previos conservan semántica.

## 8. Despliegue, retorno y caso conservado

- [ ] 8.1 [M] Ensayar activación y restauración completa en directorio aislado. Área/archivos: `patrón tests/doc117-runtime-lease.test.cjs y utilidades runtime existentes`. Origen: D-11, RQ-11. Verificación: respaldos, hashes, caída del propietario y cambio externo satisfacen el contrato de restauración.
- [ ] 8.2 [M] Acreditar compatibilidad de lectura antes y después del evento v1. Área/archivos: `lector de historial nuevo y paquete de retorno de laboratorio`. Origen: D-11, RQ-11. Verificación: el binario anterior incompatible no se restaura tras un cierre; forward fix conserva datos e historia.
- [ ] 8.3 [M] Preparar y ejecutar el despliegue sólo en ventana autorizada. Área/archivos: `runbook del módulo, paquete backend/cliente y permisos ICWork`. Origen: D-11, RQ-11. Verificación: hashes/respaldos/caché/ACL y ausencia de mantenimiento acreditan el despliegue, sin afirmar solicitudes cero por un contador desconocido.
- [ ] 8.4 [M] Revalidar la elegibilidad real de 76/10213 y otras causas por lectura. Área/archivos: `controles SELECT focales de la ventana EXISTING_PREPARED`. Origen: D-11, RQ-11. Verificación: informe saneado identifica intento actual, revisiones y cada causa de raíz 99 antes de proponer efectos.
- [ ] 8.5 [M] Cerrar el intento real únicamente con ventana operativa propia. Área/archivos: `RecuperarDocumentoV2 para los IDs recién revalidados`. Origen: D-11, RQ-11. Verificación: máximo un cierre, cero recepciones/documentos/planes nuevos y pausa/documentos ajenos conservados, o rechazo explicado sin bypass.
- [ ] 8.6 [M] Validar continuidad real de 10213 sólo con decisión y efectos adicionales autorizados. Área/archivos: `UI seleccionada y controles de documento/inventario por ID`. Origen: D-11, RQ-11. Verificación: reanudación si procede y como máximo un ALMACENAR/documento elegido; otras causas bloquean sin ampliar el alcance.

## 9. Compatibilidad, build y documentación

- [ ] 9.1 [S] Registrar los archivos de implementación nuevos en el proyecto. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj`. Origen: D-12, RQ-12. Verificación: MSBuild encuentra los tipos nuevos por el patrón existente sin modificar el escritor.
- [ ] 9.2 [M] Compilar la aplicación y verificar el congelamiento del escritor. Área/archivos: `GestionDocumental-Docuarchi.net.vbproj; tools/diagnostico/verify-radicacion-storage-freeze.cjs`. Origen: D-12, RQ-12. Verificación: MSBuild aislado, node --check y verificador antes/después pasan con comandos y advertencias registrados.
- [ ] 9.3 [S] Actualizar los cinco documentos técnicos y guías existentes. Área/archivos: `Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales; Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas`. Origen: D-12, RQ-12. Verificación: contratos/funciones/operación/reversión describen lo realmente implementado y pruebas no ejecutadas conservan su motivo.
- [ ] 9.4 [S] Validar trazabilidad y registrar cierre sólo con evidencia suficiente. Área/archivos: `artefactos DOC133, opsxj y evidencias saneadas`. Origen: D-12, RQ-12. Verificación: refine/OpenSpec estricto pasan y no se declara aceptación integral sin build/integración/E2E requeridos.
