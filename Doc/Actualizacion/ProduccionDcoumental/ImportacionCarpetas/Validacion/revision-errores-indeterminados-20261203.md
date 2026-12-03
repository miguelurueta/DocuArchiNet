# Revisión de errores indeterminados de importación — 2026-12-03

Reapertura por grabación120018: DIAG-IC-27 — la reserva de recepción rechazaba PENDIENTE_VERIFICACION incluso con procesamiento independiente ofrecido, ocultándolo como conflicto de revisión. [Reproducción y corrección](doc132-video120018-recepcion-independiente-20261203.md), tareas17.1–17.4. El guardado histórico del4134 sin causa conserva su límite; el PASS anterior no acredita este escenario.

Estado final: DIAG-IC01–26 tienen corrección y evidencia local según sus límites. La aceptación real de16.7 pasó en69/5155, sin repetir almacenamiento;92/92 tareas. [Evidencia de la ventana nueva](doc132-diagnosticos-e2e-20261203.md). Las excepciones desconocidas conservan clasificación no determinada; no se promete identificar cualquier causa interna.

Petición: identificar y marcar dentro del código dónde se pierde la causa de un fallo. Base revisada:8851958b. Alcance:ImportacionCarpetas, coordinadores, adaptadores de creación/documento, repositorio de control, límite legacy, captura de diagnóstico, ASMX y transporte de interfaz. No es una auditoría de todos los módulos de la aplicación ni una ejecución sobre datos reales.

Se insertan26 comentarios `TODO(DIAG-IC-NN)` y2 comentarios `DIAG-IC-RESGUARDO-NN` en18 archivos de código. Cada TODO identifica la pérdida y la información que debe conservar una implementación posterior. Son26 puntos de diagnóstico mejorable, no26 fallos nuevos reproducidos ni26 archivos del usuario dañados. Estas anotaciones no implementan las correcciones pendientes.

Buscar desde la raíz del repositorio: `rg -n 'TODO\(DIAG-IC-' Services Infrastructure webservice js/gestion/ImportacionCarpetas`.

## Prioridad de implementación

**A:** se absorbe/reemplaza una excepción, falta el diagnóstico de una rama o no se identifica un acuse incompatible. **B:** ya existe un rechazo/motivo general, pero falta distinguir la subcomprobación o categoría. La prioridad no concede permiso para repetir efectos ni reducir las validaciones de seguridad.

| Marca | Prioridad | Archivo / punto | Información que se pierde |
|---|---|---|---|
| DIAG-IC-01 | A | CoordinadorImportacionCarpetas.Reconciliacion.vb / Catch de completar nombre y verificar | Excepción absorbida; solo devuelve resuelta=False. |
| DIAG-IC-02 | A | Mismo archivo / resultado del verificador | Nothing y estado no confirmado sin motivo propio. |
| DIAG-IC-03 | A | Mismo archivo / guardar reconciliación | Excepción de persistencia absorbida antes de leer el estado. |
| DIAG-IC-04 | A | CoordinadorImportacionCarpetas.Documento.vb / lectura final | Fallo al actualizar la vista, distinto de fallo del guardado. |
| DIAG-IC-05 | A | CoordinadorImportacionCarpetas.Creacion.vb / lectura final | Fallo al consultar el resultado de creación. |
| DIAG-IC-06 | A | AdaptadorExpedienteImportacion.vb / retorno legacy | Retorno no confirmado o IDs incompletos sin excepción. |
| DIAG-IC-07 | A | Mismo archivo / comprobación del expediente | Verificación falsa sin motivo. |
| DIAG-IC-08 | A | Mismo archivo / RegistrarSalida | Acuse Nothing o incompatible sin excepción. |
| DIAG-IC-09 | A | AdaptadorDocumentoImportacion.vb / checkpoint V1 | Acuse ausente o diferente sin excepción. |
| DIAG-IC-10 | A | AdaptadorDocumentoImportacion.ProtocoloV2.vb / checkpoint V2 | Acuse ausente o diferente sin excepción. |
| DIAG-IC-11 | B | PerfilImportacionCatalogAdapter.Documento.vb / LeerAlmacenamientoConNombreListado | False agrupa clasificación, metadatos, filas, nombres, formatos e índices. |
| DIAG-IC-12 | B | VerificadorReconciliacionImportacion.vb / Verificar | Nothing agrupa inelegibilidad, ciclo y comprobación física. Alimenta DIAG-IC-02. |
| DIAG-IC-13 | B | CoordinadorImportacionCarpetas.RecuperacionV2.vb / comprobar evidencia | Ausencia no acreditada y comprobación fallida comparten NoPermitida. |
| DIAG-IC-14 | A | ServicioRecepcionImportacion.vb / catches de recepción | Causa original sustituida por Incierto tras crear la copia; excepción general también sustituida. |
| DIAG-IC-15 | A | Mismo archivo / RegistrarFallo | Fallo del propio registro de fallo sin observación independiente. |
| DIAG-IC-16 | A | CoordinadorImportacionCarpetas.Staging.vb / verificar originales | En parcial se conserva ID sin motivo; el Catch general reemplaza la excepción por capacidad no disponible. |
| DIAG-IC-17 | A | ServicioConsultaImportacion.Limpieza.vb / aplicar limpieza | Diario, apertura, eliminación y acuse comparten LIMPIEZA_NO_CONFIRMADA. |
| DIAG-IC-18 | A | MySqlImportacionCarpetasRepository.vb / VerificarEsquema y ComprobarCoincidencias | Excepciones traducidas a NoDisponible sin categoría técnica original. |
| DIAG-IC-19 | A | Mismo archivo / Operar | Apertura, consulta y commit comparten traducción; se pierde el número original del driver. |
| DIAG-IC-20 | B | Mismo archivo / LeerPersistido | JSON/contrato inválido presentado como dependencia no disponible. |
| DIAG-IC-21 | B | DiagnosticoOperacionImportacion.Persistencia.vb / Captura.Observar | Excepciones distintas de IO/rechazos conocidos se agrupan como ERROR_NO_CLASIFICADO. |
| DIAG-IC-22 | A | Mismo archivo / Captura.Finalizar | Fallo al persistir diagnóstico produce NO_CONFIRMADO sin motivo técnico independiente. |
| DIAG-IC-23 | A | WebServiceImportacionCarpetas.asmx.vb / instalar captura operativa | Fallo de instalación solo deja NO_DISPONIBLE. |
| DIAG-IC-24 | A | Mismo archivo / Ejecutar de administración | Catch general sin registro de la excepción. EjecutarOperativo sí registra. |
| DIAG-IC-25 | B | PerfilImportacionCatalogAdapter.NombreListado.vb / NombreListadoConflicto | El motivo visible no distingue fila ausente/duplicada, nombre cambiado, UPDATE=0 y lectura posterior. |
| DIAG-IC-26 | B | AdaptadorDocumentoImportacion.Legacy.vb / límite con ClassAlmacenamiento | Retorno libre/IDs sin causa estructurada de los pasos del escritor compartido. |

Orden sugerido:01–03 y12 para que Verificar intento explique por qué no resuelve;04–10 y14–16 para separar fallo de escritura, comprobación y lectura;18–24 para conservar causas técnicas y fallos del diagnóstico;11,13,17,25–26 para aumentar precisión por subcomprobación. El escritor compartido requiere revisar sus consumidores antes de cambiar su contrato.

## Lo que debe conservarse

- RESGUARDO-01: interrupción/cancelación/caída de proceso puede impedir registrar una excepción. El diario durable y la posterior comprobación siguen siendo necesarios.
- RESGUARDO-02: respuesta ilegible, timeout y corte de red no demuestran que el servidor no haya guardado. Se conserva incertidumbre y consulta de la misma referencia.
- INCIERTO describe certeza del efecto; el diagnóstico describe la causa. Conocer la causa no autoriza pasar a CONFIRMADO ni a RECHAZADO sin evidencia.
- La corrección previa de latin1/UTF-8 y el registro de excepciones V2 siguen presentes. Los comentarios09–10 identifican ramas sin excepción que todavía no producen su propio motivo;25 pide detalle adicional del conflicto ya identificado.
- Un diagnóstico seguro debe conservar operación, fase, punto, referencias autorizadas y códigos cerrados. No debe publicar SQL, valores de índices, rutas, credenciales o Exception.Message. Si falla su persistencia, no debe intentar registrarse recursivamente en el mismo canal caído.

## Verificación de esta entrega

## Matriz de implementación D-09 / RQ-09

Ampliación posterior al registro de comentarios. Cada caso usa contexto autorizado sintético y conserva código principal, certeza, IDs y número de efectos salvo el diagnóstico aditivo. N=nativo en harness DOC110, H=captura/persistencia DOC131, B=Chromium DOC131/DOC120. La comprobación primaria de cada corrección se suma a las invariantes anteriores; riesgo y función constan en la tabla de hallazgos. No se presume ejecutado un caso por figurar aquí.

| DIAG-IC | Fallo inyectado / entrada | Salida adicional esperada | Suite |
|---|---|---|---|
| 01 | Completar nombre/verificación lanza | Punto y causa de comprobación; resuelta=False | N/H |
| 02 | Verificador Nothing/no confirmado | Motivo de resultado sin confirmar; no confirmación | N/H |
| 03 | Guardar reconciliación pierde acuse | Motivo de checkpoint; lectura reconoce estado durable | N/H |
| 04 | Lectura documental final cae tras confirmar | Causa de lectura posterior; guardado conservado | N/H/B |
| 05 | Lectura de creación final cae | Causa de lectura posterior; expediente conservado | N/H |
| 06 | Respuesta no YES o IDs incompletos | Motivos distintos de retorno de creación | N/H |
| 07 | Comprobación de expediente False | Motivo de discrepancia de creación | N/H |
| 08 | Acuse de creación Nothing/distinto | Motivo de acuse ausente/incompatible | N/H |
| 09 | Acuse documental V1 Nothing/distinto | Motivo de acuse; un escritor | N/H |
| 10 | Acuse documental V2 Nothing/distinto | Motivo de acuse; retorno durable intacto | N/H |
| 11 | Cada familia de discrepancia física | Causa/campo lógico identificable sin valores | N/H |
| 12 | Ciclo, elegibilidad o verificación distintos | Motivos por rama; resultado Nothing conservado | N/H |
| 13 | Ausencia no probada/comprobación falsa | Motivos de evidencia distintos sin liberar reserva | N/H |
| 14 | Copia completa y confirmación fallida | Motivo anterior a sustituir respuesta incierta | N/H |
| 15 | Registro de fallo de recepción cae | Traza independiente con operación y etapa, sin recursión | N/H |
| 16 | Original parcial rechazado o IO | Motivo y Campo ARCHIVO:id autorizado; mismo inventario | N/H/B |
| 17 | Apertura, diario, eliminación o acuse fallan | Motivo de etapa y LIMPIEZA_NO_CONFIRMADA conservado | N/H |
| 18 | Conexión/esquema o consulta fallan | Categoría segura y número técnico permitido; mismo rechazo | N/H |
| 19 | Open/consulta/commit fallan | Etapa diferenciada; commit no implica rollback | N/H |
| 20 | Documento persistido JSON inválido | Motivo de contrato inválido sin contenido del documento | N/H |
| 21 | Timeout, driver, permisos, IO y desconocida | Categorías acreditadas; desconocida conserva fallback | H |
| 22 | Guardar diagnóstico lanza | NO_CONFIRMADO y traza segura; negocio idéntico | H |
| 23 | Instalar captura lanza | NO_DISPONIBLE y traza independiente | N/H |
| 24 | Excepción administrativa | Registro seguro por operación y respuesta compatible | N/H |
| 25 | Fila ausente/duplicada, anterior cambiado, UPDATE0 o lectura distinta | Subcausa cerrada con CONFLICTO_REVISION | N/H |
| 26 | Retorno legacy parcial o excepción interna | Etapa acreditable y tipo seguro; solo inserción autorizada del Catch, retorno/SQL idénticos; desconocido conserva límite | N/H |

Base ejecutada antes del producto sobre db4db700:2/2 nativas en `baseline-native.log` y41/41 cliente en `baseline-client.log`, dentro de `.tmp/doc132-diagnostico-20261203/`. Sin login, red autenticada, SQL real ni modificación de lotes del usuario.

## Estado posterior de implementación

DIAG-IC01–25 tienen implementación y casos observables en el harness existente; el detalle de cada rama, invariantes y resultados está en [acta de implementación](doc132-diagnosticos-implementacion-20261203.md). Los comentarios TODO de esos puntos pasan a referencias DIAG-IC resueltas en el código. DIAG-IC26 traduce nueve códigos exactos y, tras la aprobación acotada del2026-12-03, observa la excepción original del Catch compartido solo con captura activa. La tarea15.3 pasa sus casos de tipo seguro, privacidad, retorno idéntico, un escritor y fallo del observador; se ejecuta el Catch extraído, no el cuerpo SQL real. Las excepciones desconocidas conservan su límite de identificación. La E2E16.7 permanece pendiente.

Resultado local:2/2 nativas,69/69 cliente/Chromium,41/41 protocolos E2E sin red y build aislado sin errores. La prueba real16.7 y su aceptación permanecen pendientes de una nueva ventana autorizada. Los resultados reales anteriores de DOC132 no cubren esta ampliación. No se ha escrito sobre lote68/archivo4134.

Solo comentarios y este índice; ninguna instrucción ejecutable, contrato, predicado SQL, permiso, estado, retry o escritor modificado. Comprobación mecánica del diff: inserciones de comentarios exclusivamente en los18 archivos,26 IDs únicos consecutivos y2 resguardos; contenido ejecutable idéntico a HEAD base. `git diff --check` y sintaxis JS comprobados. No se requiere recompilar/activar IIS ni ejecutar E2E autenticada o SQL para estas anotaciones. Evidencia local excluida en `.tmp/revision-diagnosticos-20261203/`.
