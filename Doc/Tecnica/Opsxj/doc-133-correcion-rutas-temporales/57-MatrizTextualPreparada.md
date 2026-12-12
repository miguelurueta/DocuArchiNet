# DOC-133: matriz textual MySQL preparada

Fecha: 2026-12-12, America/Bogota. Continuación de 14.3 tras «continua». **77/80 tareas**, con 14.3, 14.4 y 15.3 abiertas. Se completa la preparación local del arnés textual que estaba sin commit. La ejecución MySQL está **NO_EJECUTADA**: no hay autorización ejecutiva para esta ventana nueva.

## Propuesta concreta

| Elemento | Alcance preparado |
|---|---|
| Ventana | `567aa5420cb89533cf037b8ced11d080` |
| Estado comprobado | `PREPARED_NOT_AUTHORIZED`; `--check`: `CHECK_PASS_NO_CONNECTION` |
| Propósito | `MYSQL_TEMPORARY_TEXT_MATRIX`, LOCAL, DSN `MembershipUsers`, puerto 3306, origen ligado por SHA256 |
| Manifiesto excluido de Git | `.tmp/doc133-text-matrix-567aa5420cb89533cf037b8ced11d080/proposal.json` |
| SHA256 del manifiesto | `07b1d07d9e99c8960dd687d8e1915db2a2ac0df11fd5e31059593469d165eb1e` |
| Presupuesto máximo | Tres tablas temporales InnoDB, 1024 comandos, 128 transacciones y 600 segundos de matriz |
| Efectos sobre negocio / HTTP / sesiones de aplicación | 0 / 0 / 0 |
| DLL principal conservada | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |

Los CREATE TEMPORARY TABLE, INSERT y UPDATE de ensayo se limitan a tres tablas con el identificador aleatorio de la ventana, privadas de una única conexión sin pooling. Los controles son SELECT; no se crea o modifica ninguna tabla permanente. Las tablas temporales desaparecen al cerrar la conexión. Se requiere una cuenta SQL LOCAL con acceso al destino y CREATE TEMPORARY TABLES; sus credenciales se introducirán en consola privada mediante el recolector existente, en memoria, sin publicarlas ni guardarlas. No hay login de aplicación, instalación, mantenimiento o reinicio de IIS.

El archivo de autorización, si el usuario aprueba la ejecución, deberá ligar versión, ventana, propósito, ambiente, hash exacto del manifiesto, destino y presupuesto completo. Esta preparación no crea `authorization.json`, `claim.json`, `native.claim`, `state.json` o `result.json` en la ventana propuesta. Las fixtures locales de pruebas de rechazo usan otras carpetas aleatorias; sus concesiones sintéticas no autorizan esta ventana. La autorización anterior de preparación LOCAL/141/empresa2/nivel7 y el laboratorio offline 4e55ed21 permanecen conservados; no se consumen ni se trasladan a esta prueba SQL.

## Cobertura preparada y sus límites

`tests/ImportacionCarpetasRestauracionTextoMySqlTests.cs` utiliza el método de producción `AplicarTextoRestauracion`. Sólo sustituye el identificador de tabla por la tabla temporal, conservando columnas, parámetros, filtros de identidad/propietario y comparación binaria con conversión a UTF-8. El modelo de control y las identidades son sintéticos; los metadatos del preflight se suministran mediante dobles. Las columnas y collations de las tres tablas temporales se comprobarán mediante SELECT real.

| Matriz prevista, todavía sin ejecutar | Aserción exigida |
|---|---|
| ASCII / latin1 / UTF-8; índice, listado y nombre de gabinete | 27 escrituras y lecturas coincidentes, desde NULL, vacío y texto; apóstrofo, acentos, cp1252 y Unicode BMP según charset |
| CAS obsoleto | 36 rechazos: mayúsculas, espacios finales y NULL/vacío en ambos sentidos; filas conservadas |
| Rollback de cambios textuales | Nueve ensayos: fallo tras cada una de tres actualizaciones, en cada charset; valores previos idénticos |
| Preflight | 12 valores rechazados por longitud, controles o caracteres no representables, sin UPDATE de ensayo |

Esta matriz no ejecuta el coordinador completo, la auditoría/control transaccional de restauración ni una carrera entre reparaciones. El resultado exige `fullRestorationFixtureVerified=false`, `concurrentRepairVerified=false` y `controlAuditRollbackVerified=false`. Aunque llegue a pasar, no completa por sí sola 14.3, no acredita 14.4 y no permite cerrar 15.3. Sigue faltando provisionar/sellar la fixture propia del corte54 y observar reparación/rollback completo/concurrencia reales, además de la E2E de tres archivos. No se reutilizan los recursos aceptados 76/99/9678/10213 para provocar fallos.

## Guardas y verificación local

`run-doc133-text-matrix.cjs` prepara el arnés Framework existente y liga inventarios completos de fuentes/ejecutor y archivos nativos, incluido el binario principal. Rechaza hashes, presupuestos, enlaces o ancestros con enlaces, manifiesto cambiado y ventanas consumidas. `invoke-doc133-text-matrix.ps1` vuelve a aplicar ese mismo validador con `--check-native` antes del claim nativo, resolución de credenciales o conexión, incluso si se invoca directamente. Cambiar simultáneamente el presupuesto del manifiesto y su concesión tampoco amplía los máximos del ejecutor.

Las guardas compiladas comprueban las tres sentencias emitidas por el método real, sus parámetros NULL y texto, los filtros y todas las columnas de identidad presentes en la fixture. Se corrige un caso de la matriz que usaba el texto literal `"null"`: ahora compara vacío contra NULL SQL y NULL contra vacío de forma explícita.

Comando combinado:

```powershell
node --test tests/doc133-text-matrix.test.cjs tests/doc133-restoration-integration-guards.test.cjs tests/doc133-laboratory-native-bridge.test.cjs tests/doc133-laboratory-preparation.test.cjs tests/doc110-perfil-importacion-behavior.test.cjs
```

Resultado: **19 PASS, cero omisiones**. Incluye el arnés nativo completo, las guardas reales de reflexión y los 20 casos de restauración existentes con SQL doblado/NTFS local. Tras ampliar la guarda de los tres UPDATE y corregir NULL, repetición focal `node --test tests/doc133-text-matrix.test.cjs`: **5 PASS**, con recompilación de las fuentes finales. Las corridas se solapan; no sumar sus casos como únicos. La primera corrida detectó una expectativa incorrecta del código de error del puente: la denegación ya ocurría antes del claim; se ajustó la aserción para reconocer el código cerrado emitido por el validador compartido.

Sintaxis CJS y parser PowerShell verificados. No cambian archivos VB, endpoints, clientes de producto o configuración de aplicación; no corresponde recompilar o instalar el producto por este arnés. Se conserva fuera del commit la edición preexistente del vbproj. D-RI-07 conserva su FAIL histórico del escritor; el control complementario confirma exclusivamente `D-12-EXC-DOC132-01`, baseline intacta, mismo escritor DOC132 y resto de fuentes protegidas sin cambios. No se amplía esa disposición.

Comprobación sin conexión y futura entrada ejecutiva:

```powershell
node tools/e2e/scripts/run-doc133-text-matrix.cjs --check .tmp/doc133-text-matrix-567aa5420cb89533cf037b8ced11d080/proposal.json
# Sólo tras autorización específica y desde consola privada:
node tools/e2e/scripts/run-doc133-text-matrix.cjs --execute .tmp/doc133-text-matrix-567aa5420cb89533cf037b8ced11d080/proposal.json
```

Antes de la ejecución real se debe revalidar el manifiesto; un cambio de fuentes o runtime obliga a una preparación y autorización nuevas. No modificar una propuesta autorizada o consumida. El código de salida, contadores y resultado saneado deberán observarse antes de atribuir ningún PASS MySQL. No se archiva ni cierra DOC-133 en este corte.
