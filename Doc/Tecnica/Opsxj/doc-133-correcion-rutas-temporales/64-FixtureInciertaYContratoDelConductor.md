# DOC-133: fixture incierta y contrato del conductor

Fecha: 2026-12-12, America/Bogota. El usuario responde «autorizado» al corte63. Se instala el sitio/pool propio8137 y se ejecuta una vez la ventana1e5f. La provisión se detiene antes de la reparación nativa. Una lectura de control separada de la misma fixture nueva confirma el estado INCIERTO y las diferencias textuales buscadas. **77/80 tareas**,14.3/14.4/15.3 abiertas.

## Ejecución autorizada y parada

| Comprobación | Resultado |
|---|---|
| Ventana consumida | `1e5f216fbaeeffda63c3e6381b2a3832` |
| FixtureRunId | `421a32ddb40f49cf535a0672d64f9361` |
| Manifiesto SHA256 | `f5a474f0826b74e150ef87c0ec4e905ca44fc7a79302e20bf8fecd41947947ba` |
| Instalación | Sitio/pool `DOC133Lab-1e5f216fbaeeffda63c3e6381b2a3832`, localhost8137, aplicación `/GestionDocumental-Docuarchi.net/`; sin cambio del pool principal |
| Candidato / retorno | `0350d79e7df6e1d1b897412ff8ccc3f52fff6d1d54c1fafd884a192b731cc566` / `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| Estado / código | **STOPPED / DOC111_OPERATION_NOT_CONFIRMED**, etapa PROVISIONING_RESTORATION_FIXTURE |
| Presupuesto observado |267HTTP,3SELECT de control y una sesión de aplicación |
| Referencias creadas | Plan143/lote83/raíz106, archivos14967–14968, expediente723/relación1147 |
| Marcador seleccionado | Archivo14967/intento27366, ARGUMENT_SELECTED, argumentType=RutaArchivoAlmacenar, copySha256 de la fixture677bytes, writerCompleted=false |
| Fin | `2026-12-12T12:54:26.989Z`; credenciales liberadas `12:54:28.072Z` |

El resultado histórico no conserva cuerpo HTTP, estado HTTP, código servidor o storageOutcome concretos. No se añaden retrospectivamente. El marcador acredita la selección de la ruta adicional; el estado documental se obtiene de la lectura posterior.

**No se ejecutó RESTORE ni se solicitó la detención del lote.** No existen fixture.json sellado, scope/concesión derivados o claim/resultado/error nativos. El sitio/pool y los datos propios permanecen conservados. Se restauraron los seis assets a retorno compatible;12 respaldos concordantes y credenciales liberadas. Verificación independiente sólo de archivos `12:54:57.763Z`: PASS_PRESERVED_STOPPED_RESTORATION_EVIDENCE.

## Controles de la misma fixture

La autorización del usuario ya incluye controles SQL sobre la fixture nueva LOCAL/141/2/7. Se completan exclusivamente esos controles en una ventana separada231b, con concesión y presupuesto propios de12SELECT/600s, ceroHTTP/sesiones de aplicación/mutaciones. No se repite la provisión, no se reutiliza el claim de1e5f y no se toma su presupuesto remanente. La concesión liga el manifiesto nuevo y el hash de la autorización padre; la cuenta SQL de lectura se solicita otra vez en consola privada porque el recolector anterior liberó sus valores. No se autoriza otra reparación mediante esta lectura.

Ventana **231b8cdc4cc642d79ebae261edb21fc3**, READ_COMPLETE_RESTORATION_FIXTURE:12SELECT/dos recorridos coincidentes, desde `2026-12-12T12:58:57.964Z` hasta `12:59:49.638Z`. Credenciales liberadas, ceroHTTP/sesiones de aplicación/mutaciones.

| Hecho observado | Resultado |
|---|---|
| Lote83 | PENDIENTE_VERIFICACION, detencionSolicitada=false |
| Archivo14967 / intento27366 | INCIERTO, sin fin, referencia activa y resultado INCIERTO concordante |
| Identidad documental seleccionada | Documento19281/inventario36990/expediente723; pertenencia e IDs correlacionados |
| Hermano14968 | COMPLETADO, documento/inventario positivos y distintos del seleccionado |
| Índice / listado | Ambos difieren del nombre original de la fixture; proyección MySQL UTF-8 y comparación exacta |
| Columna NOMBRE del gabinete | Existe; valor/visibilidad no consultados |
| Diario V2 | Reserva, inicio, autorización, retorno observado y resultado RESULTADO_INCIERTO; cinco eventos |
| PDF / reparación | Sin lectura física nueva del PDF ni reparación ejecutada |

Verificación independiente sin conexión `2026-12-12T13:00:15.638Z`: PASS_RESTORATION_FIXTURE_READ_EVIDENCE_VERIFIED. La diferencia textual se generó deliberadamente en la fixture nueva del ensayo. No demuestra regresión de casos aceptados, no certifica elegibilidad de reparación completa ni sustituye la guarda física del original.

## Corrección local del arnés

La fachada ASMX devuelve un sobre HTTP409/ok=false/RESULTADO_INCIERTO cuando AvanzarLote observa INCIERTO. El conductor compartido rechazaba ese sobre antes de que el provisionador pudiera validar el estado esperado. Una prueba local con ese contrato reproduce DOC111_OPERATION_NOT_CONFIRMED, un envío simulado y cero reintentos/HTTP/SQL reales; no reconstruye la respuesta histórica.

`doc111-importacion-carpetas.cjs` admite ahora una expectativa explícita DOC133_RESTORATION_UNCERTAIN. Antes de enviar exige URL del laboratorio, ventana explícita coincidente, raíz y seleccionado propios, dos archivos distintos, fase ALMACENAR, revisión y clave válidas. Después exige el sobre409 exacto y los13campos del DTO público, referencias positivas y concordantes, INCIERTO y repeticion=false. Devuelve una proyección sin alias. El modo normal conserva su rechazo y la expectativa previa de OPERACION_EN_CURSO. No hay cambios de producto, endpoint, escritor o estado SQL.

El provisionador arma esa expectativa sólo para el seleccionado; el hermano conserva la expectativa normal. El lector existente admite ahora únicamente las dos correlaciones exactas conocidas82/83 y comprueba los artefactos de su padre correspondiente; no permite elegir IDs libres. Los paquetes consumidos conservan sus fuentes ligadas al momento de ejecución, sin reencuadrar manifiestos después de estos cambios.

**71 pruebas locales PASS**, sin omisiones, en una corrida conjunta de11suites: recuperación V2, conductor DOC133, fixture, lectura, integración, preparación, puente, laboratorio, continuidad, CSRF y matriz textual. Incluyen el conductor real con transporte simulado, rechazo por defecto, rechazo de otros recursos/sobres, ausencia de reintentos y esquema de respuesta contrastado con el DTO VB. Las corridas anteriores se solapan y no se suman. Un doble de prueba que descartaba el tercer argumento fue actualizado para transmitir y comprobar la expectativa nueva. No hay otra compilación/instalación productiva o ensayo real por estas pruebas.

## Custodia y trabajo pendiente

| Artefacto | SHA256 |
|---|---|
|1e5f fixture-authorization.json | `88b6d16244c998a5dcf80f49d348029b4e8ed183d6116ad37d87aa23d6c9ae0e` |
|1e5f e2e-result.json | `a542adaba43c59b133aac4fdbb912e178625daab945d77392f67dfd4fe3a28f2` |
|1e5f references.ndjson | `00371a1e51cea873184e653c7c5ea67055b133953bf45ac1bbb7aba263acff4a` |
|231b proposal.json | `1edf8bd2ce53ef3fcb3978b87285c1f16cdef68eac7b6e8e9277dbd5c304c5ed` |
|231b result.json | `78cff4736a8b76bf43f22e18269903606f3c6176dc6911f487930e97a9227cbe` |
| Vista comparada sólo en memoria | `71407966b856725a2eb6f5e1d098ccadc81ad26b5999c0cc5a2cc61b83b8c5d6` |

Evidencias excluidas de Git en `.tmp/doc133-lab-1e5f216fbaeeffda63c3e6381b2a3832/` y `.tmp/doc133-fixture-read-231b8cdc4cc642d79ebae261edb21fc3/`. Postflight `13:04:30.473Z` PASS_POSTFLIGHT_PRESERVED_EVIDENCE: artefactos inmutables concordantes, seis assets/12respaldos verificados, ninguna copia adicional del helper pendiente, edición preexistente del vbproj conservada y DLL principal `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` intacta. Cero nuevas conexiones para ese postflight. Evidencias4f9b/237c conservadas; no se interviene82 o los casos aceptados.

**1e5f y231b consumidas: no repetir ni alterar manifiestos/concesiones/resultados, reusar presupuestos o volver a almacenar14967.** El siguiente trabajo técnico es preparar una continuación sobre la fixture83 existente, con identidad física8137, pausa legítima, scope y ventana nuevos, sin crear otro plan/lote/expediente/documento. Este corte no implementa o declara ejecutable esa continuación ni deriva otra concesión de reparación.14.3 aún requiere MySQL/NTFS integral/rollback/carrera;14.4 conserva la E2E de tres archivos y15.3 su vínculo integral. No cerrar o archivar DOC-133.
