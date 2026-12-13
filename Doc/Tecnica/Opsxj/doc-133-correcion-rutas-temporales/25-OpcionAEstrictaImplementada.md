# DOC-133: opción A implementada y compilada, sin activación

Fecha: **2026-12-09 UTC**. Decisión explícita del usuario: **«continua con la A»**. Se mantiene D-06 estricto; no se acepta excepción causal para76/99/19093. La corrección está en la carpeta principal, probada y compilada aisladamente. No se ejecutó reconciliación, reanudación, almacenamiento o despliegue.

## Corrección

En `MySqlImportacionCarpetasRepository.Reconciliacion.vb`, la rama documental de `PersistirReconciliacion` ahora:

- Confirma el intento y el archivo, conserva IDs/resultado normalizado y libera únicamente su reclamación.
- Conserva estado **y revisión** de raíz, sin adelantar INCIERTO→EXPEDIENTE_CONFIRMADO.
- Incrementa la revisión del lote mediante CAS, conservando su estado y la detención solicitada.
- Deja a `GuardarReconciliacion` ejecutar la consolidación común dentro de la misma transacción, después de registrar la confirmación documental.

Un documento confirmado puede convivir con raíz INCIERTO/lote PENDIENTE_VERIFICACION si su antecedente sigue desconocido. Una causa versionada concordante y resuelta puede liberar el agregado mediante el mismo evaluador que ya usan las rutas focal/integral. Una prueba de raíz no acredita por sí sola el lote ni viceversa. Pausa, causas ajenas, CAS y replay se conservan.

La rama de reconciliación de **creación** conserva su transición propia vinculada al claim de raíz; la suite nativa completa verifica ese recorrido. No se cambiaron escritor, snapshots/DTO públicos, UI, DDL, endpoints o reglas de recuperación positiva V2. No se generó procedencia retroactiva para123447.

## Evidencia de regresión

Antes de corregir producto se añadió una prueba sobre la persistencia real compilada: falló con **«Document reconciliation clears the unknown root before the causal evaluator»**. El log RED permanece en `.tmp/doc133-A-red.log`.

Después del cambio pasan **28 casos causales nativos**, frente a21 anteriores. Los siete adicionales comprueban que la persistencia no desmarca agregados, marcadores desconocidos con ambas pausas, prueba sólo de raíz o sólo de lote, causa acreditada con un hermano pendiente, replay y fallos de los tres CAS documentales. El fallo CAS prueba estado/auditoría mediante dobles; no se presenta como un rollback MySQL real nuevo.

Las fixtures positivas de reconciliación ahora incluyen antecedentes creados durante una propagación sintética nueva. Las negativas omiten esos antecedentes; ninguna fixture fuerza después de confirmar el archivo los estados saludables de raíz/lote. El checkpoint documental tiene tres escrituras protegidas en lugar de las cuatro anteriores; la actualización del estado de raíz corresponde a la consolidación, cuando esté acreditada.

La **suite nativa completa DOC110/DOC111/DOC118/DOC120/DOC128/DOC130/DOC131/DOC132/DOC133** pasó: dos pruebas Node, con sus casos internos .NET. Se corrigió un problema previo del runner de pruebas: los guards de integración que requieren cwd del workspace se ejecutan por su selector explícito; el runner ordinario conserva cwd de fixtures. El selector continúa ejecutándose en `doc133-causal.test.cjs`, sin abrir conexiones.

Regresión final: **112 pruebas Node PASS, cero fallos/omitidas**, en `.tmp/doc133-A-regression.log`. Incluye28 casos causales, las tres sondas de DLL completas, navegador sintético, contratos/ventanas/lectores SQL de diagnóstico, regresiones DOC131/DOC132 y cinco controles de procedencia del escritor. Los conjuntos se solapan: no sumar sus cantidades como pruebas independientes.

## Build y DLL completas

Compilación de producto en `.tmp/doc133-strict-A-build-2b041640c5c6`: **cero errores/309 advertencias**, MSBuild aislado con OutputPath/IntermediateOutputPath propios y UseSharedCompilation=false. Se ligaron1000 inputs de producto, sin cambios durante el build; los seis archivos activos coincidieron antes/después. No se instaló la salida.

| Artefacto | SHA256 |
| --- | --- |
| Candidato A | `4bf075d19271740bfe8401cc3327a7a6da17f89a2fc60a0f89c0083acdd04360` |
| Retorno compatible con A | `395f043e8d89261539f1bfa3029100bc2f2ffc3b894b2f25d7d2c69f255c1915` |

El retorno se compiló desde las mismas fuentes de producto con la composición de retorno existente; conserva la corrección A y lectores de ambos protocolos nuevos. Sondas mediante reflexión ejecutan **la persistencia real de cada DLL completa con delegados SQL**, no conexiones: candidato y retorno realizan tres escrituras simuladas y no adelantan estado de agregados. El binario observado en `bin` reproduce la política anterior de cuatro escrituras simuladas. Otra sonda acredita incompatibilidad del binario original previo y lectura correcta de ambos protocolos en candidato/retorno. No se restauró ninguna DLL sobre el sitio.

Pruebas/artefactos en `.tmp/doc133-A-binary-proof-hDVoA7/`, incluido `proof.json` y el retorno en `compatible-return/bin/`; metadatos actuales en `.tmp/doc133-A-binary-proof-latest.json` y `.tmp/doc133-strict-A-latest-build.json`. Las sondas de producción también son reproducibles mediante `doc133-causal.test.cjs` con DOC133_A_CANDIDATE_DLL, DOC133_A_RETURN_DLL y DOC133_A_LEGACY_DLL explícitos; sin artefactos se informa esa comprobación como omitida, nunca como realizada.

El control de procedencia mantiene **PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED**, mismo FAIL original y siete líneas históricas aceptadas. Escritor/baseline/resto de fuentes protegidas intactos. Esa excepción D-12 no concede despliegue ni cambia la decisión A sobre causalidad.

## Cambio observado en el binario activo

Al verificar `bin` se observó SHA256 **f15834c0cceaa78b4e914eec9a09d7e7fd2536a38b67c0d0c2f87033dfe97f4e**, diferente del despliegue e9 histórico df036095.... DLL/PDB tienen fecha **13:51:46 UTC**, anterior a la edición de producto A (**14:02:03 UTC**) y al build aislado (**14:09:00–14:09:08 UTC**). Su origen se consultó al usuario, sin inferir que haya sido una compilación manual.

Se conservaron esos bytes durante compilación/sondas; no se sobreescribieron, restauraron ni atribuyeron a una activación de A. La sonda describe el archivo en disco, no acredita qué assembly tiene cargado un AppDomain IIS. Una nueva preparación de despliegue debe tomar un baseline actual y revalidar mapeo, ACL/ICWork existente y retorno, sin repetir e9 o las ventanas consumidas.

## Estado y siguiente etapa

Se reabre **8.3** exclusivamente para la nueva versión A: la evidencia PASS del despliegue anterior se conserva histórica. El avance vigente es **45/47**, pendientes **8.3 activación de A** y **8.6 continuidad real**.3.2 queda verificada con la integración corregida y9.2 con este build/disposición del congelamiento.

No hay autorización nueva de despliegue o reconciliación. No se amplió el alcance sobre9678,19093,10213 o el lote76. La última observación operativa sigue siendo lote5491 pausado, raíz99 INCIERTO y19093 INCIERTO con referencias coincidentes parcialmente;20163 sigue cerrado. Aplicar A **no acreditará por sí solo** el origen de123447 ni liberará automáticamente esa raíz. Antes de cualquier efecto se requieren comprobaciones completas y condiciones actuales; una nueva integración MySQL/E2E de esta ruta necesita su ventana propia.

OpenSpec estricto y `git diff --check` PASS. La verificación final del congelamiento conserva la misma disposición aceptada; la DLL en `bin` sigue f15834c0... al terminar las comprobaciones locales. El diagnóstico de su origen queda pendiente de respuesta, sin impedir la entrega del código/artefactos aislados.
