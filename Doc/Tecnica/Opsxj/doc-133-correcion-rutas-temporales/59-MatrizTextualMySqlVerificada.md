# DOC-133: matriz textual verificada en MySQL real

Fecha: 2026-12-12, America/Bogota. El usuario responde «autorizado» a la nueva ventana `fcca8c4afcaa3e0fc81c6eb291ecebf6` del corte58. La ejecución termina **PASS_REAL_MYSQL_TEXT_MATRIX** y la comprobación posterior sin conexión termina **PASS_REAL_MYSQL_TEXT_MATRIX_EVIDENCE_VERIFIED**. **77/80 tareas**: este resultado aporta evidencia parcial real a 14.3, sin completar reparación integral/concurrencia, 14.4 o 15.3.

## Resultado observado

| Comprobación real | Resultado |
|---|---|
| Destino | LOCAL, DSN MembershipUsers, puerto3306; origen ligado por SHA256; servidor `5.1.37-community` |
| Tablas de ensayo | Tres tablas temporales InnoDB privadas de una conexión sin pooling; ASCII, latin1 y UTF-8 |
| Escritura y lectura | 27 roundtrips coincidentes sobre nombre de índice, listado y nombre técnico, desde NULL, vacío y texto; apóstrofo, cp1252 y Unicode BMP representables según charset |
| CAS binario | 36 rechazos de valores obsoletos: mayúsculas, espacios finales y NULL/vacío en ambos sentidos; filas de ensayo conservadas |
| Rollback textual | Nueve ensayos: fallo tras cada una de tres actualizaciones, en cada charset; mismos valores previos tras rollback |
| Preflight | 12 valores rechazados sin UPDATE de ensayo; longitud, controles y caracteres no representables |
| Presupuesto consumido | 298 comandos SQL instrumentados y 72 transacciones, frente a máximos1024/128 |
| Escrituras de negocio / HTTP / sesiones de aplicación / writer | 0 / 0 / 0 / 0 |
| Claim / fin | `2026-12-12T10:42:44.063Z` / `2026-12-12T10:43:03.978Z` |
| Intervalo total observado | 19915ms, incluida la introducción privada; no es una medición aislada del tiempo SQL |
| Credenciales | Introducidas en consola privada enmascarada, mantenidas en memoria y liberadas; estado y resultado indican `credentialsCleared=true` |

La concesión nueva liga ambiente, propósito, ventana, destino, SHA256 del manifiesto y presupuesto exactos. No reutiliza la ventana567aa542. El conductor y el puente validan esos bindings antes del efecto. No se inicia sesión de aplicación, instala producto, cambia mantenimiento o reinicia IIS. La DLL principal conserva `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179`; el cambio preexistente del vbproj queda conservado fuera del commit.

Los controles son SELECT. CREATE TEMPORARY TABLE, INSERT y UPDATE pertenecen sólo a las tablas de ensayo con identificador aleatorio de la ventana, sin tablas permanentes o recursos de negocio. La conexión usa pooling=false y se dispone al salir; no se ejecuta limpieza SQL ni otra sesión para inspeccionar tablas. Los contadores instrumentan las sentencias del arnés y los BeginTransaction, sin atribuirles las instrucciones internas del protocolo de conexión, COMMIT o ROLLBACK.

## Evidencia independiente de archivos

La verificación posterior termina `2026-12-12T10:43:48.482Z`, con cero conexiones nuevas. Comprueba inventarios completos y hashes de fuentes/archivos nativos, concesión, manifiesto, claim nativo, resultado cerrado exacto, estado de credenciales, presupuestos y DLL principal. El resultado no contiene error nativo. La ausencia de mantenimiento también se comprueba localmente. La ventana queda **CONSUMIDA: no repetir, reutilizar presupuesto restante ni modificar sus artefactos originales**.

| Artefacto excluido de Git | SHA256 |
|---|---|
| proposal.json | `acab5470bb8989c5857a8718411383881cb349b9fc59fe7731f0a2722092b2f5` |
| result.json | `49f76b5573698c8885ec102258c908b43e1d34577107f656d8b165722591f9c4` |
| authorization.json | `b4478a6069fc5ff4ac479a5ca4b052e8c657d8af93b9e65c17801ed1d70bdc19` |
| claim.json | `967c85dac2ae6b153e643763641c35f8bb7deceb1ca7b415721b42ad9e1bf963` |

La evidencia de ejecución, `verification.json` y el verificador local permanecen en `.tmp/doc133-text-matrix-fcca8c4afcaa3e0fc81c6eb291ecebf6/`, excluida de Git. No se guardan o imprimen cuentas, contraseñas, conexiones, filas de negocio o cuerpos HTTP. La evidencia del intento567aa542 detenido continúa intacta y no se sustituye por el resultado positivo.

## Alcance acreditado y pendiente

Se ejecuta la primitiva SQL real de `AplicarTextoRestauracion`, sustituyendo sólo el identificador de tabla por el temporal y conservando parámetros, columnas, filtros de identidad/propietario y CAS. El transporte SQL y las transacciones son reales. El lector usa la proyección Unicode explícita corregida en58, sin sustituir o normalizar valores.

El modelo de control y las identidades son sintéticos; los metadatos de preflight proceden de dobles. La inspección de charset/collation de las tablas temporales es real. El nombre de gabinete se ensaya como columna de la fixture temporal, sin afirmar que exista en un gabinete operativo. No se ejecuta la transacción completa de restauración con control/auditoría, no se compite por un intento real y no se acredita una fixture documental MySQL/NTFS sellada.

El resultado conserva explícitamente `fullRestorationFixtureVerified=false`, `concurrentRepairVerified=false` y `controlAuditRollbackVerified=false`. Tampoco permite atribuir retrospectivamente charset/campo o contadores al fallo567aa542: aquel resultado carece de ese diagnóstico. Esta ejecución demuestra que la matriz actual pasa; no demuestra por sí sola la causa exacta del fallo anterior.

Continúa pendiente en14.3 provisionar/sellar la fixture nueva del corte54 y ejecutar todos los fallos del flujo completo, rollback de control/auditoría y carrera con un ganador, preservando identidad/PDF y cero writer.14.4 conserva la E2E IIS automatizada de tres archivos con continuidad, reparación y un guardado seleccionado, incluyendo recarga/acuse perdido.15.3 conserva el vínculo integral entre esa evidencia y la entrega ya instalada; no falta repetir la instalación por esta evidencia parcial. Laboratorio4e55ed21 offline y casos aceptados76/99/9678/10213 conservados.

Las fuentes del ejecutor no cambian en este corte. Las diez pruebas locales del corte58 continúan como evidencia diferenciada, sin presentarlas como otra ejecución real o sumar casos superpuestos. Esta entrega sólo añade evidencia/documentación: no corresponde recompilar o instalar la aplicación. Se comprueban OpenSpec estricto y diff --check; no se archiva o cierra DOC-133.
