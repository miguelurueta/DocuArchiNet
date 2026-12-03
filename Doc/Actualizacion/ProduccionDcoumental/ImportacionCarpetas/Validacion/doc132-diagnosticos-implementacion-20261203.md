# DOC-132 — Implementación de diagnóstico seguro de importación

Entrega reabierta por la grabación120018: se detectó una incompatibilidad de recepción independiente no cubierta por el PASS de un PDF. Las tareas17.1–17.4 y [la revisión de la grabación](doc132-video120018-recepcion-independiente-20261203.md) documentan la corrección y su aceptación pendiente. El estado92/92 siguiente es el checkpoint anterior.

Estado final: **92/92 tareas**, candidato activo en IIS local y E2E real PASS sobre69/5155, ventana eff0fea4776a. [Aceptación real y límites](doc132-diagnosticos-e2e-20261203.md). Los apartados de preparación conservan el estado de sus checkpoints anteriores; las dependencias de15.3 y16.7 ya están resueltas con la evidencia posterior explícita.

## Alcance y base

Ampliación D-09/RQ-09 solicitada sobre db4db700. Se conservan las45 tareas originales y sus resultados históricos. La matriz DIAG-IC01–26 y las tareas8–16 registran el alcance nuevo, sin presentar una marca como una corrección ya ejecutada.

Antes del producto se ejecutaron2/2 pruebas del harness nativo y41/41 pruebas cliente/Chromium sobre ese estado. Artefactos, logs y datos sintéticos están excluidos en `.tmp/doc132-diagnostico-20261203/`; las pruebas enfocadas del harness reutilizado registran además su salida en `.tmp/doc132-implementacion-20261202/native-runs.ndjson`. No se ejecutaron SQL real, login ni E2E autenticada durante la implementación local.

## Comportamiento implementado

- Reconciliación: se observan excepciones, resultado no confirmado, ciclo/elegibilidad/comprobación física y checkpoint perdido, sin alterar la devolución ni volver al escritor.
- Creación y almacenamiento V1/V2: retornos no confirmados/IDs incompletos, comprobaciones falsas y acuses Nothing/incompatibles tienen motivo aun sin excepción.
- Comprobación documental:12 retornos falsos conservan sus predicados y observan la familia/campo lógico. Identidad, clasificación, metadatos, cardinalidad, nombres, índices y formatos siguen verificándose sin escrituras. Asignación del nombre conserva el motivo general anterior y añade cinco subcausas, preservando código principal, CAS, intención y comparación exacta con codificación común.
- Lectura posterior: el fallo queda separado del efecto. Se conservan sus IDs y el estado durable; la proyección de respaldo puede seguir INCIERTO cuando no se pudo acreditar una lectura final. No se fuerza CONFIRMADO por el diagnóstico ni se invalida el registro durable.
- Recepción, originales parciales y limpieza: se conserva la causa anterior a su traducción y la referencia `ARCHIVO:id` del inventario autorizado. La retirada identifica apertura, diario, eliminación o fase final sin repetir la eliminación.
- Repositorio: conserva traducciones públicas y observa esquema, consulta, apertura, operación, commit y contrato persistido inválido. Los casos locales con conexión sintácticamente inválida terminan antes de abrir conexión; las fases de consulta/commit se prueban mediante el observador interno, no se presentan como transacciones SQL reales.
- Captura/ASMX: categorías técnicas acreditadas por tipo, registro independiente cuando falla la historia o su instalación y observación del límite administrativo. La traza independiente no vuelve al repositorio ni altera la respuesta.
- Interfaz:55 motivos nuevos y17 puntos adicionales proceden de catálogos cerrados VB/JS. Campos documentales y referencias numéricas se presentan con etiquetas legibles tanto en el aviso inmediato como en historia. Mensajes desconocidos, campos libres, IDs fuera de rango y marcadores privados no se muestran.

No se agregan endpoints, DTO públicos, tablas, estados, reintentos ni permisos. La captura mantiene sus límites de cuatro puntos y16 incidencias. Los cambios no reescriben diagnósticos históricos vacíos.

## Frontera legacy antes de la aprobación del escritor

`ClassAlmacenamiento.AlmacenamientoDocumentoProduccionDocumental` existía antes del importador y comparte consumidores. Su firma devuelve String e IDs por referencia. Se acreditaron nueve códigos literales cerrados en el mismo método: archivo no disponible, expediente, contexto, clase, fecha, índice, extensión, persistencia y rechazo general de almacenamiento. El adaptador traduce únicamente igualdad exacta con esas constantes; no interpreta mensajes Multi-TIFF libres, SQL ni Exception.Message. Un código desconocido declara que no existe causa interna verificable.

La traducción se ejecuta en el parcial base del adaptador ya incorporado al harness nativo; el límite invocador permanece en su parcial Legacy. Los casos nuevos prueban los nueve códigos, retorno desconocido, nombres/IDs y una sola invocación. El escritor conserva SHA256 `77d96def65f27c95817524dc2be25e2a0bcaf3e3a3035ff0be3828e818347a8c`.

En el checkpoint2031066e, el Catch interno descartaba la excepción original y devolvía PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO. DIAG-IC-26/15.3 seguía pendiente bajo la protección del diseño. La propuesta excluida en `.tmp/doc132-diagnostico-20261203/shared-writer-proposed.patch`, comprobada con `git apply --check`, aún no estaba aplicada ni autorizada. El apartado siguiente registra la aprobación posterior y su resultado, sin atribuirlos a ese checkpoint histórico.

## Cambio acotado del escritor aprobado — 2026-12-03

Tras explicar el cambio concreto, el usuario respondió «aprobado». D-09/RQ-09 y15.3 incorporan exclusivamente siete líneas dentro del Catch de AlmacenamientoDocumentoProduccionDocumental: comprobar captura activa y observar la excepción en ESCRITOR_DOCUMENTO, con Try/Catch independiente. El retorno sigue siendo PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO. Sin captura no se emite diagnóstico; un fallo al consultarla o registrar no escapa al escritor. No cambia SQL, firma, IDs, almacenamiento, transacción ni cuerpo exitoso.

El harness existente extrae y ejecuta el Catch real del archivo de producción con la captura real. Cubre timeout, permiso, IO y excepción desconocida, privacidad, ausencia de HttpContext/captura y la combinación con el adaptador: conserva primera causa, resultado incierto y una sola invocación. Un segundo probe ejecuta el mismo bloque con observador sustituido para provocar fallo de consulta/registro. No se ejecuta el cuerpo SQL del escritor ni se presenta esta prueba como integración real con IIS/DA.

La prueba nueva falló primero con el Catch anterior (`writer-red.log`) y pasó tras la inserción (`writer-green.log`:47 grupos). La regresión nativa completa pasa2/2 y la compilación completa .NET4.6.1 aislada pasa, con las mismas308 advertencias (307 BC). `writer-audit.json` compara todo el archivo con2031066e más exactamente la inserción autorizada; SQL y firmas ASMX permanecen idénticos. Logs y candidato están excluidos bajo `.tmp/doc132-diagnostico-20261203/`, en `writer-regression-native.log`, `writer-build.log` y `writer-build/bin/`.

Con ello15.3 queda validada localmente. Una excepción desconocida conserva clasificación no determinada: no se promete identificar cualquier causa, campo o daño. La aprobación del escritor no ejecuta16.7. El candidato de esta ampliación todavía no se ha activado en IIS; queda pendiente la ventana real separada.

## Pruebas y límites

Resultados del código local:

| Comprobación | Resultado | Evidencia excluida |
|---|---|---|
| Harness nativo completo reutilizado |2/2 PASS, incluye43 grupos de diagnóstico DOC131 y regresión de creación/recepción/V1/V2/nombres/recuperación | regression-native.log |
| Cliente, catálogo y Chromium |69/69 PASS | regression-client.log |
| Protocolos E2E reutilizados DOC131/132 y Egresos |41/41 PASS sin red | e2e-protocol-final.log |
| Build .NET Framework4.6.1 aislado | Sin errores;308 advertencias, igual cantidad que base anterior | build.log |

Se conservan fallos funcionales previos a cada unidad en foundation-red, reconciliation-red, adapters-red, physical-red, io-red, repository-red, asmx-red, legacy-red y projection-red. Hubo un ajuste de integración del harness: el observador legacy se ubicó en el parcial ya compilado, sin sustituir el escritor. La prueba de refresco se ajustó a la semántica histórica de la proyección incierta, comprobando que los IDs y el estado durable confirmado permanecieran; no se cambió producto para fabricar una lectura final.

Chromium con1021 archivos comprueba causa específica, campo y certeza visibles sobre el pie, foco posterior a la respuesta y cero comandos de negocio al consultar historia. Los consumidores históricos y las huellas canónicas se conservan en el harness completo. No se atribuye a estas pruebas una validación real de DA/MySQL/IIS.

## Escenario real preparado con E2E existentes

Se reutilizan `run-doc111-importacion-carpetas.cjs`, `doc111-importacion-carpetas.spec.cjs`, `doc132-nombre-listado.cjs`, `doc130-correccion-nombre.cjs` y `doc131-diagnostico.cjs`; no se crea otro runner. El callback anterior a la corrección solo se admite para DOC132 con `diagnosticFaultWindow` igual a la ventana y se rechaza antes de publicar un perfil si falta esa concesión. `proveExpectedStaleCorrection` realiza una sola solicitud con revisión antigua, exige409/CONFLICTO_REVISION y diagnóstico REGISTRADO, y compara negocio/nombre antes/después sin cambios. Una excepción diferente detiene la ejecución.

Ventana propuesta, todavía no ejecutada: IIS local, cuenta141/empresa2, nivel7, fuente26/publicación40 si sigue acreditada; un perfil aislado publicado, un plan/lote/raíz/PDF/expediente/documento nuevos; una corrección válida y un rechazo esperado por revisión antigua. El recorrido DOC132 retiene la entrega del acuse al consumidor, consulta su checkpoint y reconcilia el mismo documento sin otro almacenamiento. No simula que el servidor falló cuando su registro quedó confirmado.

Después se compone una ventana lectora independiente versión3 con nuevo nonce, productor, referencias y DLL fijados. Comprueba dueño, raíz única de ese productor, un intento ALMACENAR confirmado, causa esperada, reapertura, cursor e invariancia del negocio: cuatro consultas HTTP de historia y diez SELECT, sin efectos. El runner anterior y las ventanas DOC131 versión1/2 conservan su contrato. Los tests verifican rechazo de otra concesión/causa, un envío y parada al primer fallo inesperado.

Presupuesto global propuesto: máximo600 solicitudes,160 SELECT y una sesión autenticada; primer fallo inesperado detiene y sin retry. Credenciales solo por consola privada efímera y controles exclusivamente SELECT. No se reutilizan ventanas consumidas ni se provocan errores en lotes del usuario, incluido68/4134. Es una prueba real de entrega/consulta y recuperación del acuse; los cortes internos y subcausas se acreditan por separado con dobles nativos.

La ejecución real de16.7 necesita autorización específica de ambiente/cuenta/datos y candidato activo acreditado. La build aislada no es despliegue. La aceptación y el cierre de DOC-132 permanecen pendientes mientras no se resuelvan estas dependencias; ningún PASS histórico sustituye esta ventana.

Autorización posterior a d6fe8b46: el usuario autorizó activar el candidato en IIS local y ejecutar la E2E con cuenta141/empresa2 y un lote nuevo. La revisión del selector detectó que faltaba conectar el callback ya probado al recorrido real; se añadió `--listing-diagnostic`, limitado al productor DOC132 versión1. Compone el rechazo esperado, almacenamiento/recuperación e historia mediante los helpers existentes, una sesión y máximo160 SELECT/600HTTP. El lector usa una concesión nueva de solo lectura dentro de la misma corrida; el resultado exige causa, cursor y negocio intacto.45 protocolos locales PASS tras fallo inicial, incluyendo límites y parada sin retry. Cero cambios de producto compilado por esta conexión. La autorización y preparación aún no acreditan ejecución ni PASS real;16.7 continúa abierta hasta revisar el resultado.

## Registro y compuerta de cierre

La implementación inicial y sus pruebas se registraron en cae0034c y se sincronizaron en `feature/DOC-132` con divergencia0/0. El checkpoint documental2031066e mantenía pendientes15.3 y16.7. Después de la aprobación acotada,15.3 queda implementada y verificada; la validación completa debe seguir bloqueada por16.7. La evidencia local identifica su SHA y el QA visual sintético no sustituye la prueba real.

La auditoría inicial confirmó literales SQL idénticos en18 archivos VB afectados, firmas públicas ASMX iguales y escritor intacto. La auditoría posterior `writer-audit.json` permite solo las siete líneas autorizadas. La comparación de advertencias conserva307 avisos BC y el aviso MSBuild restante (308 totales). El nuevo candidato está en `.tmp/doc132-diagnostico-20261203/writer-build/bin/`; todavía no sustituye la DLL activa de IIS.
