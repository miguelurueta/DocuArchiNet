# DOC-133: laboratorio detenido y lectura de su fixture preparada

Fecha: 2026-12-12, America/Bogota. Tras la revisión del alcance y la aclaración sobre riesgo de datos, el usuario indica «continua». Se registra la autorización de instalación/provisión/reparación de la ventana4f9b6c59 y se instala su sitio/pool propio. La ejecución se detiene durante la provisión: **STOPPED / DOC133_FIXTURE_STORAGE_OUTCOME_UNEXPECTED**. No entra en RESTORE. **77/80 tareas**, con14.3/14.4/15.3 abiertas.

## Instalación y ejecución observadas

| Elemento | Resultado |
|---|---|
| Ventana consumida | `4f9b6c59891e4ef08c17605a5dc6c6e9` |
| Concesión | Texto «continua», ligada al manifiesto3f77b9eb, contexto LOCAL/141/empresa2/nivel7 y presupuestos del corte60 |
| Sitio/pool instalado | `DOC133Lab-4f9b6c59891e4ef08c17605a5dc6c6e9`, LOCAL:8136 |
| Instalación | `INSTALLED_COMPATIBLE_BASELINE`, `2026-12-12T11:34:53.5669300Z`; SQL=false, mainPoolChanged=false |
| Progreso | LOGIN11:36:05.736Z; PROVISIONING_RESTORATION_FIXTURE11:36:55.177Z |
| Parada | Resultado11:37:23.476Z; consola11:37:24.547Z |
| Presupuesto observado | 266HTTP,3SELECT de control, una sesión; detenido por UNEXPECTED_FAILURE |
| Credenciales | Introducidas en consola privada enmascarada, liberadas; console-state indica credentialsCleared=true |
| Runtime propio | runtimeRestored=true; los seis journals están RESTORED/restored=true y los seis hashes coinciden con el retorno preparado |
| DLL propia después | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| DLL principal conservada | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |

El sitio/pool de laboratorio queda instalado con assets compatibles y los datos de prueba se conservan para revisión. No se elimina la fixture ni se repiten sus operaciones. La instalación y el conductor no dirigen comandos de reinicio/activación al pool principal. Esta comprobación local de archivos no constituye una consulta actual de los datos ajenos al laboratorio.

Referencias capturadas: plan142, lote82, raíz105, archivos14965/14966, expediente722 y relación1146. El marcador propio identifica archivo14965/intento27361 y ARGUMENT_SELECTED/writerCompleted=false. El flujo alcanzó la llamada del seleccionado después de pasar la expectativa CONFIRMADO del hermano; el marcador sólo acredita selección del argumento antes de llamar al escritor. **No acredita por sí mismo que esa llamada terminara o produjera una diferencia textual.**

El error de almacenamiento puede corresponder a un estado distinto del esperado o a una forma de respuesta no prevista. La versión ejecutada no guardaba ese estado concreto. No reconstruirlo como CONFIRMADO o INCIERTO a partir del error genérico ni afirmar cuántos documentos quedaron realmente confirmados. No existen scope/concesión/claim/resultado/error ejecutivos de RESTORE: la integración de reparación, sus rollbacks y carrera no se ejecutaron.

La revisión de código muestra una limitación posible del productor: el parámetro NombreDocumento alimenta el campo NOMBRE del gabinete; el escritor obtiene NombreArchivo del File.Name y lo pasa a su almacenamiento interno. El marcador no demuestra que una columna NOMBRE exista o que el parámetro altere índice/listado en este destino. Esa hipótesis necesita leer la fixture y su esquema actual; **no se declara causa confirmada, regresión del producto o corrupción de los datos existentes**. No cambiar el escritor o los datos para satisfacer el ensayo.

## Custodia de evidencia

Antes de editar fuentes se verifica la cápsula, concesión, inventarios de fuentes/nativos, estado de consola, presupuesto, seis retornos y DLL principal. Resultado **PASS_PRESERVED_STOPPED_RESTORATION_EVIDENCE**, `2026-12-12T11:41:26.278Z`, cero conexiones nuevas. Se conservan:

| Artefacto de la ventana | SHA256 |
|---|---|
| laboratory.json | `3f77b9eb06fbc5e9c8e8b8c61d31805a3955fbb51553a42036dfd14222d9a99e` |
| fixture-authorization.json | `9cc480fe0db3886380b441f65934ea8b7dc11989d8003035e83ef55acd262347` |
| e2e-result.json | `9a60e12e70e46f684c9d950c786c3230eea805e43f0e17c1f3dd4aab02b09150` |
| references.ndjson | `607872b88c60c873a6bc570554550437f6e2ee7a2be2fb30947a498497d09f68` |
| fault.claim.json | `8b27e612cc28fa56e9cf23fd8168f97461a867ebb552f2ec41f110092c31879f` |

Ejecución, configuración, concesiones, marker, journals y verification.json permanecen en `.tmp/doc133-lab-4f9b6c59891e4ef08c17605a5dc6c6e9/`, excluida de Git. No se guardan cuentas, contraseñas, cookies, conexiones o cuerpos HTTP. **Ventana consumida: no repetir, reutilizar presupuesto restante o modificar sus artefactos originales.** La verificación de fuentes corresponde al momento anterior a los cambios locales posteriores, no a un rebinding del paquete.

## Mejora local y propuesta de lectura

El provisionador/host añaden para ejecuciones futuras storageOutcome cerrado: rol del archivo, ID, estado esperado y estado observado, representando una respuesta desconocida como UNKNOWN. No incorpora mensajes/valores arbitrarios ni modifica el resultado histórico. Este cambio sólo mejora la evidencia de parada; no repite almacenamiento o corrige datos.

Nueva ventana **237c9a67e9930a27884db56d6da17172**, `SQL_READ_ONLY_RESTORATION_FIXTURE`, `PREPARED_NOT_AUTHORIZED`. Manifiesto `.tmp/doc133-fixture-read-237c9a67e9930a27884db56d6da17172/proposal.json`, SHA256 `385e94b60338dfee07b5c175fe46a33785e880b43bdb83ad80993c436375dca0`. Liga fuentes actuales, manifiesto/resultado/verificación/referencias/marcador de la ventana detenida y DLL principal.

Propone sólo lectura SQL LOCAL/141/2/7 de plan142/lote82/raíz105/archivos14965–14966/intento27361: máximo12SELECT/600s, ceroHTTP/sesiones de aplicación/mutaciones. Seis SELECT parametrizados en dos recorridos coincidentes: contexto y snapshot, ambos archivos, intento seleccionado, códigos de su diario, presencia de columna NOMBRE y nombres de índice/listado proyectados a UTF-8. Las tablas físicas se relacionan por IDs de documento/inventario/expediente/empresa/actor; no se busca un documento por nombre. El resultado público sólo conserva estados, IDs, códigos, booleanos de coincidencia y huellas, sin textos privados. No abre PDF, ejecuta reparación o concede capacidad por el diagnóstico.

Requiere autorización propia antes de `--execute` y sólo dos entradas SQL privadas, sin otro login de aplicación. La preparación no crea authorization.json, claim.json, state.json o result.json. No reutiliza los177SELECT restantes del ensayo detenido. Una preparación intermedia6c648ab8 se invalidó antes de autorización/claim/SQL al ajustar el prefijo al contrato ODBC compartido; no usarla. La propuesta237c incorpora el prefijo permitido y una prueba que recorre el validador de transporte real con ejecución simulada.

```powershell
node tools/e2e/scripts/inspect-doc133-restoration-fixture.cjs --check .tmp/doc133-fixture-read-237c9a67e9930a27884db56d6da17172/proposal.json
# Sólo tras aprobación específica y en consola privada:
node tools/e2e/scripts/inspect-doc133-restoration-fixture.cjs --execute .tmp/doc133-fixture-read-237c9a67e9930a27884db56d6da17172/proposal.json
```

Verificación local: `node --test tests/doc133-restoration-fixture-inspection.test.cjs tests/doc133-restoration-fixture.test.cjs tests/doc133-restoration-integration-guards.test.cjs`: **19PASS, cero omisiones**. Incluye19 pruebas del lector/provisión/autoridad y guardas, con los20 casos nativos de restauración existentes ejecutados como parte del arnés con SQL doblado/NTFS local; no sumar como casos independientes. Sintaxis CJS, diff --check y OpenSpec estricto pasan. Sin cambios VB, instalación adicional o nuevo build de aplicación en esta mejora de herramientas; edición preexistente del vbproj conservada fuera del commit.

La matriz real59 permanece acreditada.14.3 requiere todavía la reparación integral real;14.4 mantiene la E2E de tres archivos y15.3 su vínculo integral. El caso funcional original sigue aceptado; esta parada del laboratorio no prueba una regresión de los casos conservados. No se archiva o cierra DOC-133.
