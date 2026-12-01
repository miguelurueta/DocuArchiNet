# DOC130: reutilización de pruebas y alcance de aceptación revisado

Estado vigente2026-12-01: aceptación acumulada confirmada expresamente por el usuario;33/33 y sin repetir N04 en IIS. [Acta y límites](doc130-aceptacion-cierre-20261201.md). Los seguimientos anteriores se conservan como historia.

Seguimiento N04: [encadenamiento local de recuperación/corrección/guardado](doc130-recuperacion-encadenamiento-local-20261201.md),15 casos nativos PASS y un cierre real anterior localizado en DOC111. La recuperación cambió desde la prueba previa; no se marca una nueva E2E ni se cierra5.6 automáticamente con la evidencia acumulada.

Decisión del usuario2026-12-01: excluir la repetición real sobre lotes antiguos y buscar las pruebas de concurrencia y otra cuenta ya realizadas en otros tickets. No se abrieron consolas, sesiones o consultas de aplicación/BD;0 efectos nuevos. Se conservaron los resultados STOPPED y los datos de lotes63/64.

## Dictamen por escenario

| Caso | Decisión vigente | Evidencia que lo sostiene |
|---|---|---|
| N01, propietario / otra cuenta | Reutilizar la garantía común de aislamiento, con revisión y prueba nativa específica; no pedir otra sesión real para repetirla. | DOC120 QA real, denegación de lectura y CSV en dos lotes; tres métodos compartidos de pertenencia/bloqueo idénticos por hash; consulta y corrección DOC130 rechazadas para otro propietario de la misma empresa antes de datos privados o efectos en el harness actual. |
| N02, corregir / consultar por clave | Conservar la evidencia DOC130 ya obtenida. | Lotes63/64, historial, original y nombre efectivo comprobados; no volver a corregir estos archivos para certificar una repetición. |
| N03, concurrencia | Aceptación acumulada del criterio funcional; no repetir la carrera por falta de recepción de ambas respuestas del guion. | DOC120: dos sesiones HTTP solapadas, un ganador/un rechazo/revisión antigua rechazada. DOC130: IIS200/409 y una sola versión de corrección persistida; CAS nativo actual de segunda corrección en ambas permutaciones del ganador. El timeout del guion y su STOPPED permanecen registrados. |
| N03, entrega de respuesta perdida | Conservar el recorrido DOC130 de consulta de clave previo al almacenamiento. | Continuación del lote64: checkpoint, respuesta omitida al driver y consulta de la misma clave sin reenviar; versión3 almacenada y verificada por21 SELECT. |
| N04, almacenamiento corregido | Resultado funcional confirmado; no reenviar el guardado. | Documento19272/inventario27312, único intento7988 y vínculo a versión3, nombre DOC130-final.pdf, original/huella y nombres históricos conservados. |
| N04, recuperar antes de corregir | Aceptación acumulada expresa del usuario2026-12-01; sin nueva ventana real ni E2E conjunta PASS. | DOC111 confirma el cierre real5 con código específico; el test nuevo compone cierre/corrección/guardado con staging real y persistencia doble. Los métodos de recuperación actuales difieren del código previo; no equivale a una E2E nueva de los tres pasos. |
| N05, lote antiguo sin corrección | Excluido de la E2E real por decisión del usuario; NO se marca como PASS. | Permanecen las pruebas locales de JSON/huellas históricas, contratos y regresiones sin corrección. No se eliminan lectores, compatibilidad ni pruebas existentes. |

## Prueba real reutilizada de DOC120

[Dictamen original](doc120-qa-recuperacion-concurrencia-20261119.md) y [JSON primario](doc120-qa-recuperacion-concurrencia-20261119.json): corrida `5f7af8f5354a4fca5e2eb5c7a53b4b4d`, fuentes `2c37beef`, estado **PASS_QA_WITH_LIMITS**, cerrada, credenciales liberadas y secretos no registrados.

- `results.concurrentReservation`: dos sesiones, `overlappingHttp=true`, `winners=1`, `rejected=1`, `staleRejected=true`; archivo121/documento16285 único.
- `results.privacy`: `otherReadDenied=true`, `otherCsvDenied=true`, `lots=2`; el dictamen registra cuatro403/ACCESO_DENEGADO sin datos.
- `results.uiRecovery`: recarga y consulta de resultados previos sin repetir efectos; no constituye una reserva sin inicio seguida de corrección de nombre.

El JSON no conserva la empresa de la segunda cuenta; no se inventa una E2E histórica entre dos cuentas de empresa2 ni se atribuye aislamiento entre empresas. La condición actual de otro propietario dentro de la misma empresa se comprobó localmente sobre los endpoints nuevos, además de revisar el filtro SQL compartido. No se modifica el permiso para que otra cuenta pueda consultar lotes ajenos.

DOC110 también contiene carreras reales de proveedor ([matriz](doc110-estados-concurrencia-proveedor-20261027.md)), pero usa otro agregado/tablas y otra facultad administrativa. No se usa como sustituto del CAS de la corrección; DOC120 y la evidencia específica DOC130 son una base más cercana.

## Equivalencia comprobada, sin afirmar identidad de todo el binario

Se extrajeron los métodos completos de `MySqlImportacionCarpetasRepository.vb` desde el commit de la QA DOC120 `2c37beef` y desde la carpeta principal actual; se normalizaron CRLF/LF y espacios externos. Los tres métodos resultaron idénticos, no solamente semejantes por nombre:

| Método | SHA256 idéntico en ambos cortes |
|---|---|
| `ObtenerContextoLote` | `aee0724ca9c0c9f2b6faee7a15a569f74d8911d3ef07120d61f657f505c96508` |
| `BloquearLoteRecepcion` | `3a7bed52415b17a09901c945090dd8684db136ba343644ea0c1ad69869caa15f` |
| `CargarArchivoRecepcion` | `3b23ffed0aa6841aa8d4a6e9575ab76bf0fb14a24dc251b403bdabc90606ec9a` |

El primero filtra lote/solicitante/ámbito. El segundo aplica el mismo propietario/ámbito/nivel bajo FOR UPDATE. El tercero filtra archivo y lote con propietario/ámbito/nivel antes de devolverlo. `VistaNombreAutorizada` de DOC130 llama al primero y vuelve a comparar usuario/ámbito/contexto; `ConsultarCorreccionNombre` y `CorregirNombreArchivo` pasan ambos por esa ruta. El repositorio de corrección entra por el bloqueo compartido y compara revisiones/versiones dentro de su transacción.

No se afirma equivalencia de todos los escritores, endpoints o binarios, ni todas las intercalaciones de conexiones SQL. Si cambia esta ruta de autorización, el bloqueo o el CAS, se revisa de nuevo la aplicabilidad de la evidencia; no se heredan autorizaciones, sesiones o presupuestos de las corridas anteriores.

## Comprobación nueva, solo local

Dos casos añadidos al harness existente `ImportacionCarpetasCorreccionNombreBehaviorTests.cs`:

1. `other_owner_same_company_cannot_read_or_correct`: actor distinto con PuedeImportar en el mismo ámbito; ambas operaciones rechazan ACCESO_DENEGADO antes de leer correcciones, resolver destino, abrir el original o escribir/reservar/almacenar.
2. `second_correction_same_revision_has_one_winner`: los dos posibles ganadores sobre versión1 producen versión2; la solicitud perdedora con revisión antigua rechaza CONFLICTO_REVISION y conserva historial/ganador.

Harness completo .NET Framework **2/2 pruebas envolventes PASS**; recorrido dirigido DOC130 **14 casos PASS**, incluyendo los dos nuevos, y los esquemas guardado/manual con nueve incompatibilidades cada uno. Son verificaciones locales con dobles; la concurrencia nativa es decisión secuencial sobre revisiones, no una nueva prueba MySQL. Los202/202 del soporte JS anterior se conservan sin repetir esa suite, cuyo código no cambió en esta revisión.

Logs y comprobación reproducible excluidos de Git: `.tmp/doc130-implementacion/reuse-native-final.log`, `reuse-doc130-only.log` y `reuse-evidence.json`. Sin cambios de producto, esquema, DLL, permisos o datos; sin E2E real nueva.

## Estado de aceptación

El usuario respondió «aceptado» a la propuesta de cerrar N04 con evidencia acumulada sin otra E2E.5.6 completada por esa decisión y5.10 por la verificación documental/gobierno/Git:33/33. No se declara otra corrida completa PASS ni se archiva DOC130. Los límites del lector SQL y del recorrido conjunto IIS quedan aceptados, no probados. El resultado funcional del lote64 sigue confirmado y su presupuesto consumido. [Acta de cierre](doc130-aceptacion-cierre-20261201.md).
