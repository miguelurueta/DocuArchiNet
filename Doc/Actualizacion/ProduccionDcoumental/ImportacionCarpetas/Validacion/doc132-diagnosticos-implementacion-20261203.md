# DOC-132 — Implementación de diagnóstico seguro de importación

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

## Frontera legacy y dependencia pendiente

`ClassAlmacenamiento.AlmacenamientoDocumentoProduccionDocumental` existía antes del importador y comparte consumidores. Su firma devuelve String e IDs por referencia. Se acreditaron nueve códigos literales cerrados en el mismo método: archivo no disponible, expediente, contexto, clase, fecha, índice, extensión, persistencia y rechazo general de almacenamiento. El adaptador traduce únicamente igualdad exacta con esas constantes; no interpreta mensajes Multi-TIFF libres, SQL ni Exception.Message. Un código desconocido declara que no existe causa interna verificable.

La traducción se ejecuta en el parcial base del adaptador ya incorporado al harness nativo; el límite invocador permanece en su parcial Legacy. Los casos nuevos prueban los nueve códigos, retorno desconocido, nombres/IDs y una sola invocación. El escritor conserva SHA256 `77d96def65f27c95817524dc2be25e2a0bcaf3e3a3035ff0be3828e818347a8c`.

El Catch interno del escritor sigue descartando la excepción original y devolviendo PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO. Ese detalle de DIAG-IC-26/15.3 permanece pendiente bajo la protección del diseño. Se preparó una propuesta de una línea excluida en `.tmp/doc132-diagnostico-20261203/shared-writer-proposed.patch`, comprobada con `git apply --check`, que registraría la excepción solo con una captura de importación activa. No está aplicada ni autorizada por el mero hecho de existir. Requiere ampliar el alcance protegido y validar sus consumidores antes de considerarse resuelto.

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

## Registro y compuerta de cierre

La implementación y sus pruebas se registraron en cae0034c y se sincronizaron en `feature/DOC-132` con divergencia0/0. La revisión posterior de16.9 es un checkpoint documental, no cierre del ticket. OpenSpec estricto y refinement pasan; la validación completa debe seguir bloqueada por las tareas15.3 y16.7. La evidencia local se registra con su SHA, identificando el QA visual como sintético y sin sustituir la prueba real.

La auditoría mecánica confirma literales SQL idénticos en18 archivos VB afectados, firmas públicas ASMX iguales y SHA del escritor protegido intacto. La comparación de advertencias conserva307 avisos BC y el aviso MSBuild restante (308 totales). El candidato compilado está en `.tmp/doc132-diagnostico-20261203/build/bin/`; todavía no sustituye la DLL activa de IIS.
