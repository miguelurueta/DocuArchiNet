# DOC-133: fixture confirmada, sin reparación ejecutada

Fecha: 2026-12-12, America/Bogota. El usuario indica «continua» a la propuesta de lectura237c del corte61. Se registra una concesión propia de sólo lectura y se ejecutan12SELECT en dos recorridos coincidentes. Resultado **READ_COMPLETE_RESTORATION_FIXTURE**, con comprobación independiente de artefactos **PASS_RESTORATION_FIXTURE_READ_EVIDENCE_VERIFIED**. **77/80 tareas**,14.3/14.4/15.3 abiertas.

## Resultado real

| Comprobación | Resultado observado |
|---|---|
| Ventana consumida | `237c9a67e9930a27884db56d6da17172` |
| Contexto leído | LOCAL/usuario141/empresa2/nivel7, perfil24/versión38, plan142/lote82/raíz105, fixtureRunIdbb31c0d08cc640459c4a7d32116db425 |
| Lote y archivos | Lote82 COMPLETADO; seleccionado14965 y hermano14966 COMPLETADOS |
| Intento seleccionado |27361 CONFIRMADO, resultado CONFIRMADO, con fin y sin referencia activa en el archivo |
| Documento seleccionado |19279/inventario36988, expediente722; identidad y pertenencia correlacionadas por IDs |
| Índice y listado | Ambos coinciden exactamente con el nombre original de la fixture, proyectados desde MySQL a UTF-8 |
| Columna NOMBRE del gabinete | Existe. No se consultaron su valor o visibilidad; no afirmar coincidencia de todos los campos técnicos por esta lectura |
| Pausa | detencionSolicitada=false |
| Diario del seleccionado | Cinco eventos: RESERVAR_INTENTO, INICIAR_ALMACENAMIENTO_V2, AUTORIZAR_INVOCACION_DOCUMENTAL, OBSERVAR_RETORNO_DOCUMENTAL y RESULTADO_ALMACENAMIENTO_V2/DOCUMENTO_CONFIRMADO |
| Efectos de la lectura |12SELECT, ceroHTTP, sesiones de aplicación o mutaciones; no reparación, recepción, almacenamiento o consulta física de PDF |
| Credenciales | Entrada SQL privada enmascarada, mantenida en memoria y liberada; estado y resultado indican credentialsCleared=true |
| Inicio / fin | `2026-12-12T12:03:43.161Z` / `2026-12-12T12:04:25.723Z` |

Se verifica que el hermano tiene documento/inventario positivos y distintos de los del seleccionado, sin exponer sus textos. La comprobación de la raíz cubre identidad, fixture y pertenencia; su estado no forma parte de la proyección saneada. El resultado mantiene pdfBytesVerified=false y reparacionEjecutada=false.

El escenario INCIERTO que esperaba el productor del corte60 no está presente: el intento de esa fixture quedó confirmado y los nombres de índice/listado coinciden. Esto aclara el bloqueo de aceptación del arnés; no demuestra una regresión de los casos funcionales aceptados ni una reparación real aprobada. La respuesta HTTP original que provocó la parada no se guardó, y esta lectura no reconstruye su cuerpo retrospectivamente.

La presencia de NOMBRE descarta su ausencia como explicación específica de esta fixture. La revisión de código del61 sigue mostrando que NombreDocumento alimenta el campo del gabinete, mientras NombreArchivo procede de File.Name; las coincidencias observadas de índice/listado son hechos actuales. No se conoce aquí el valor/visibilidad del campo NOMBRE ni se certifica por inferencia qué transformación concreta hizo ineficaz el productor. Antes de otro ensayo mutable hay que revisar cómo generar una diferencia verificable en una fixture nueva, sin modificar el escritor o convertir por SQL un documento confirmado en incierto.

## Custodia y verificación independiente

Comprobación posterior `2026-12-12T12:07:22.513Z`: concesión, manifiesto, fuentes, artefactos de la ventana padre, dos recorridos,12SELECT, cero efectos, estado de credenciales y DLL principal coinciden. **Cero conexiones nuevas** para esa verificación. La DLL principal conserva `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`.

| Evidencia excluida de Git | SHA256 |
|---|---|
| proposal.json | `385e94b60338dfee07b5c175fe46a33785e880b43bdb83ad80993c436375dca0` |
| result.json | `7e0f43d4bfd468858835029dfde50352926b790124f9fbdadd14cf90d817dd10` |
| authorization.json | `18d8bb9f09f18f6060a932ddeae7eee4aa68b2f806bdfb1c92fc63e235cd9a8e` |
| Vista completa comparada sólo en memoria | `c55532b6e8d9e7a701dfcc267abb08e41126527ca6ca2d22ef0f7ff36d42b2b0` |

La evidencia permanece en `.tmp/doc133-fixture-read-237c9a67e9930a27884db56d6da17172/`. No se guardan filas SQL, nombres documentales, datos del contexto privado, cuentas, claves, conexiones o cuerpos HTTP. El resultado del laboratorio4f9b detenido y su marcador siguen intactos. **237c está consumida: no repetir ni alterar su manifiesto/concesión/resultado.** No se reutiliza el presupuesto del laboratorio anterior o de ventanas históricas.

No hay nuevas fuentes del ejecutor, build, instalación o pruebas locales en este corte documental. Las19pruebas locales del61 quedan diferenciadas del resultado real actual; no se presentan como otras19consultas o una reparación. Se verifican OpenSpec estricto y diff --check. La edición preexistente del vbproj queda conservada fuera del commit.

El lote82 se conserva confirmado, sin reparar, reanudar, pausar, repetir almacenamiento o limpiar recursos. Los casos aceptados76/99/9678/10213 no fueron objeto de estas consultas. La matriz textual real59 continúa acreditada;14.3 mantiene pendiente la reparación integral/rollback/carrera sobre una fixture elegible,14.4 la E2E de tres archivos y15.3 su vínculo integral. No se archiva o cierra DOC-133.
