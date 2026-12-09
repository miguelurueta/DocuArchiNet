# DOC-133: revisión documental implementada y capacidad real pendiente

Seguimiento: la lectura66a1 fue autorizada y completada en el [corte32](32-CapacidadRealVerificada.md):50SELECT, mismo origen y ocho tablas base InnoDB, sin escrituras. Su ventana está consumida. Lo siguiente conserva el estado de preparación del corte31; no reutilizar esa propuesta como autorización nueva.

Fecha: 2026-12-09. Continuación del usuario posterior a la propuesta30. Se promueven D-13–D-17/RQ-13–RQ-17 y24 tareas adicionales. Este corte implementa y verifica seis de ellas; no completa la recuperación operativa ni la tarea histórica8.6.

## Comportamiento implementado

`ConsultarRevisionDocumento` es una consulta autorizada del documento existente por lote/intento. Usa el proyector nativo de verificación, incluidas las correcciones vinculadas y el objetivo durable de nombre de listado. No toma expected, tablas, rutas o SQL del navegador. No dispone de puertos de reserva, writer, reconciliación ni asignación de listado.

El comparador recoge todas las diferencias y conserva por separado nombre técnico del gabinete, nombre del índice del expediente y nombre del listado. Texto/NULL se comparan ordinalmente sin normalización; DECIMAL conserva la equivalencia numérica histórica. El Boolean anterior utiliza el mismo resultado y registra únicamente el primer motivo/campo seguro, nunca actual/esperado privados. Identidad, esquema o cardinalidad incompletos no producen una revisión positiva.

La capacidad consulta identidad de RA/DA y ocho tablas: lote, raíz, archivo, intento, evento, inventario, índice y gabinete. Exige el mismo servidor/base y tablas InnoDB; comprueba tipo, charset, nulabilidad y longitud de las columnas textuales autorizadas. También rechaza CHAR con espacios finales no conservables. Esta capacidad de metadatos **no concede reparación**: faltan la identidad del PDF documental, exclusión y transacción de negocio.

La observación protegida con MachineKey caduca en cinco minutos. Vincula contexto, snapshot, vista/revisiones, esquema y hash de todas las comparaciones; el token no contiene los valores privados. Se releen control y comparación sin caché antes de responder. Un comando futuro tendrá que revalidar todo bajo locks; esta consulta no pretende ser un snapshot transaccional. La salida está acotada a256 campos,4096 caracteres por valor y el límite JSON nativo; exceso produce revisión incompleta.

ASMX conserva sus guardas existentes de sesión, permiso, propietario, CSRF y entrada cerrada. La captura persistente de diagnóstico se omite exclusivamente para esta consulta. La UI muestra valores mediante texto escapado, conserva espacios/Unicode/NULL y ofrece cerrar la revisión. No incorpora un botón de reparación anticipado ni guarda esta información en almacenamiento del navegador.

## Cierres y continuidad interna

El lector compartido de nombre/índices reconoce la reserva antigua cerrada y `RECUPERAR_PREPARADO_V1` completo. Reutiliza los codecs y el lector histórico de recuperación; no confía sólo en el código final ni exige dos eventos a V2. Rechaza actor/recurso ajeno, auditoría modificada, inicio incompleto o invocación autorizada. Se acota a200 intentos y al diario individual completo. La política global del editor todavía no se sustituye:12.2 permanece pendiente.

Se añade un clasificador interno del retorno incierto V2 conocido: requiere creación y procedencia acreditadas por el loader, claim vigente, cinco eventos canónicos, IDs, snapshot/contexto/valores/recepción y revisiones coherentes. No confirma el efecto ni limpia marcadores. El puerto separado de exclusión fija el original NTFS y sus ancestros, acredita identidad/contenido/raíz histórica y conserva la exclusión durante una sección crítica. No relaja `AbrirGuardiaV2`, no concede otro gate y no se conecta todavía a una acción de levantar pausa.

El constructor de staging conserva una copia del sello de control interno, que antes perdía por JsonIgnore. Las copias e interfaces históricas de recuperación mantienen su política. No se altera el escritor congelado ni se agregan eventos de negocio nuevos en este corte.

## Evidencia local y límites

| Comprobación | Resultado | Alcance |
|---|---|---|
| Comparador |27 casos puros PASS más matriz SELECT nativa | Unicode distinto, espacios, NULL, ceros textuales y DECIMAL invariante; sin DB |
| Servicio/ASMX |PASS en arnés nativo | permisos/CSRF, entrada cerrada, cambios durante lectura, token sin valores privados y cero captura persistente |
| Capacidad |PASS con SELECT simulados | origen, ocho motores, columnas ausentes/duplicadas, charset/longitud y CHAR final |
| Cierres |PASS nativo | antiguo y PREPARADO; evidencia/actor/recurso/gate alterados denegados |
| Exclusión |PASS sobre NTFS local | original retenido, reemplazo con mismos bytes y otro proceso/época; sellos/creación/SQL simulados |
| Suite nativa completa |2 entradas Node PASS | incluye los protocolos históricos y nuevos; SQL/writers de prueba |
| Regresiones seleccionadas |98 PASS | API, browser simulado, E2E reutilizable, ventanas, esquema y procedencia |
| Etiquetas de revisión |1 browser PASS posterior | campos comprensibles, texto escapado; sin red real |
| MSBuild aislado |0errores,309advertencias | DLL/PDB/Web.config activos conservados; sin activación |
| OpenSpec estricto |PASS | D-13–D-17 y24 tareas adicionales, aceptación integral pendiente |

Evidencia local excluida de Git:

- `.tmp/doc133-review-native-final.log` y `.tmp/doc133-review-regression-final.log`.
- `.tmp/doc133-review-browser-labels.log`.
- `.tmp/doc133-recovery-local-final-0e7a61f1c796480f88ae0dda0ee3466d/result.json` y `msbuild.log`.
- Candidato backend final `343e06a56bce556982ed26749de6447bcf0e99e97c0d3cfd57cd0ee489f4e661`.
- Seguimiento de capacidad: los identificadores físicos de metadatos admiten el casing que resuelve MySQL, manteniendo unicidad; los valores documentales siguen ordinales. Prueba focal posterior PASS en `.tmp/doc133-review-case-final.log`; build final posterior PASS. No se normalizan nombres privados.
- Runtime en disco observado antes/después: `7ac4cd6c5232a1c874bea6e6ad01cc56e735cfca9c93c3d3a8f3c976dac027a4`; origen de esa sustitución externa no acreditado. No se afirma qué DLL conserva cargada IIS.
- `.tmp/doc133-review-storage-provenance.json`: excepción exacta D-12 aceptada, escritor/baseline intactos respecto al origen DOC132, resto protegido PASS; FAIL original sigue visible, `deploymentAllowed=false`.

No hubo nueva conexión SQL, login de aplicación, reparación, reconciliación, levantamiento de pausa, almacenamiento o activación de DLL. Las pruebas locales no acreditan el esquema real ni la reparación de9678/19093 o el almacenamiento de10213. D-06 conserva el marcador genérico123447; no se declara COMPLETADO por estas capacidades.

## Siguiente dependencia: caracterización real de capacidad

Se reutiliza el ejecutor de lectura seleccionada, agregando el tipo cerrado `SQL_READ_ONLY_RECOVERY_SCHEMA`. La lectura comparte el control por IDs, observa las ocho tablas y tres columnas, y compara dos recorridos estables. Devuelve motores transaccionales/columnas y hashes; no expone nombres privados, conexiones, SQL ni concede capacidad de reparación. Normalmente50SELECT, máximo64,600s, ceroHTTP/sesiones de aplicación/mutaciones. Quince pruebas locales de esquema/ventana PASS en el corte; la regresión conjunta posterior está incluida arriba.

Ventana nueva **66a127504fe1f9b634a2d378ebfa0880**, propuesta local `.tmp/doc133-selected-metadata-66a127504fe1f9b634a2d378ebfa0880/proposal.json`; SHA256 `23eb605a764a520aded1fef54030953a6e5ff5b5e23318bfe0c8f61cd50d4e6b`. `--check` PASS; **PREPARED_NOT_AUTHORIZED**, sin claim/credenciales/SQL. Contexto LOCAL141/2/223,76/99/9678/19093,11455/32858/717/1141, revisiones5491/6. Se liga explícitamente al runtime7ac4... y diez fuentes de lectura; no se reusa ni modifica una autorización anterior. Una revisión distinta detiene la lectura.

Las ventanas1219 y anteriores siguen consumidas.30c7 conserva su parada histórica de preflight; no se reencuadra silenciosamente. La autorización de66a1 se solicita aparte conforme al runbook. La información real determinará si el destino permite la transacción propuesta o exige resolver primero su capacidad; no se supondrá InnoDB.

## Trabajo pendiente de la ampliación

Restan18 tareas adicionales: consulta de capacidad por recurso y continuación con CAS/auditoría/UI; aplicar esa capacidad al editor; lector estable del PDF documental; reparación textual/verificación/reconciliación A en una conexión/transacción; auditoría/replay/UI de reparación; prevención previa al claim; integración real, E2E de tres archivos, lectores/retorno/manifiesto de fuentes y despliegue propios. Continúa además8.6 histórica. No presentar el diagnóstico implementado o el conteo de pruebas como recuperación integral.
