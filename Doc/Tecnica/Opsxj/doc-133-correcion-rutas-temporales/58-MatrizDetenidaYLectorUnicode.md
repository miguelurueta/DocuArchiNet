# DOC-133: matriz detenida y lector Unicode corregido localmente

Fecha: 2026-12-12, America/Bogota. El usuario responde «autorizado» a la propuesta del corte57 para la ventana `567aa5420cb89533cf037b8ced11d080`. Se registra la concesión ligada al SHA256 exacto del manifiesto y al presupuesto aprobado. La ejecución real se detiene con **STOPPED / DOC133_TEXT_ROUNDTRIP_FAILED**; no acredita una matriz MySQL aprobada. **77/80 tareas**; 14.3, 14.4 y 15.3 permanecen abiertas.

## Ejecución observada y custodia

Se abre una consola privada para introducir cuenta SQL LOCAL y contraseña mediante el recolector enmascarado existente. Sin login de aplicación o HTTP. La autorización permite sólo tres tablas temporales InnoDB, máximo 1024 comandos, 128 transacciones y 600 segundos de matriz, con cero escrituras de negocio. El ejecutor valida fuentes, archivos nativos, destino y concesión antes del claim nativo y de conectar.

| Evidencia de la ventana consumida | Resultado |
|---|---|
| Claim del ejecutor | `2026-12-12T10:31:32.268Z` |
| Fin observado | `2026-12-12T10:31:45.054Z` |
| Resultado y error nativo | Ambos conservan `DOC133_TEXT_ROUNDTRIP_FAILED` |
| Credenciales | Estado y resultado indican `credentialsCleared=true`; no se guardan ni publican valores |
| Verificación posterior, sin SQL | `PASS_PRESERVED_STOPPED_EXECUTION`, `2026-12-12T10:33:33.894Z` |
| Bindings comprobados antes de editar fuentes | Autorización, inventarios completos de fuentes y archivos nativos coinciden con el manifiesto |
| DLL principal conservada | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |
| Reutilización denegada | `--check` devuelve `DOC133_TEXT_WINDOW_CONSUMED` |

La versión ejecutada no registraba charset/campo ni contadores parciales al fallar. El código identifica una discrepancia en lectura tras una escritura confirmada sobre una tabla temporal, pero **no se conoce la fase concreta dentro de la matriz, el número de casos terminados ni el total de comandos efectuados**. No reconstruir esos datos como hechos ni declarar los 27/36/9/12 casos aprobados. Los cambios SQL de esa entrada se limitan por código a sus tablas temporales; no hay writer, reparación de documentos, auditoría de negocio o intervención en los casos aceptados. La conexión usa pooling=false y bloques using; el proceso nativo finaliza. No se abre otra sesión para inspeccionar datos o repetir el fallo.

Manifiesto, autorización, claim, native.claim, resultado, error y verificación permanecen en `.tmp/doc133-text-matrix-567aa5420cb89533cf037b8ced11d080/`, excluida de Git. La comprobación posterior se ejecutó antes de modificar las fuentes; tras las correcciones esas fuentes ya no coinciden con el manifiesto histórico. No modificar la concesión, el manifiesto, los binarios nativos o el resultado de la ventana consumida.

| Archivo preservado | SHA256 |
|---|---|
| proposal.json | `07b1d07d9e99c8960dd687d8e1915db2a2ac0df11fd5e31059593469d165eb1e` |
| result.json | `f58a3c44144c9cb59803dc9688224a19691c923a999d86b966f3fca481f59955` |
| native-error.json | `1d84bfa086b3c19643c7079251746f920a2d50c8f6cc3e567e5158c051d4cf22` |

## Corrección local del arnés

El lector del ensayo utilizaba SELECT directo de las tres columnas textuales. El producto ya proyecta Unicode explícito desde MySQL por la discrepancia conocida del controlador histórico: latin1 de MySQL admite cp1252, mientras `CharSetMap` del driver devuelve ISO-8859-1. La prueba local reproduce que el guion largo de `Órdenes—café.pdf` se interpreta de forma distinta sin proyección. Esta carencia del arnés es verificable; **su correspondencia con el punto exacto que detuvo la ejecución sigue sin confirmarse**, al faltar diagnóstico parcial de aquel intento.

`TextMatrixReadValues` añade `CONVERT(... USING utf8)` para NOMBRE, segundo_nombre y SEGUNDO_NOMBRE_DOCUMENTO. Conserva los valores originales, NULL, vacío, espacios finales y comparación exacta; no normaliza ni altera UPDATE, parámetros, filtros, CAS o presupuesto. El mismo helper sirve para roundtrip, CAS y rollback. Las guardas locales comprueban los cinco valores de referencia en las tres columnas usando el codec del driver instalado y un puerto SQL doblado; no constituyen una repetición MySQL.

Se añade `Doc133TextMatrixFailure` con diagnóstico cerrado de fase, charset, campo y contadores intentados de comandos/transacciones/tablas registradas, además de casos ya completados. No incluye conexiones, valores ni excepciones internas privadas. El puente PowerShell conserva sólo esas claves permitidas y el ejecutor CJS valida sus enumeraciones y límites antes de incorporarlas a la evidencia saneada. Estos datos se aplicarán a una ejecución futura; no se agregan retrospectivamente al resultado consumido.

Comando local:

```powershell
node --test tests/doc133-text-matrix.test.cjs tests/doc133-restoration-integration-guards.test.cjs tests/doc133-laboratory-native-bridge.test.cjs
```

**10 PASS, cero omisiones**: recompila las fuentes finales, verifica las tres primitivas SQL de producción, el lector Unicode del arnés, NULL/espacios/casing, diagnósticos sin valores privados, rechazo de presupuestos ampliados, ventanas consumidas y frontera nativa de restauración. Incluye los 20 casos existentes de restauración con SQL doblado/NTFS local; no sumar como casos independientes de la corrida. Sintaxis CJS, parser PowerShell y diff --check PASS. Sin cambios VB/producto o instalación; no corresponde un nuevo build de aplicación. La edición preexistente del vbproj se conserva fuera del commit. D-RI-07 mantiene FAIL histórico y sólo la disposición exacta aceptada D-12-EXC-DOC132-01.

## Nueva propuesta revisable, todavía sin ejecutar

| Elemento | Propuesta |
|---|---|
| Ventana | `fcca8c4afcaa3e0fc81c6eb291ecebf6` |
| Estado | `PREPARED_NOT_AUTHORIZED`; `--check`: `CHECK_PASS_NO_CONNECTION` |
| Manifiesto | `.tmp/doc133-text-matrix-fcca8c4afcaa3e0fc81c6eb291ecebf6/proposal.json` |
| SHA256 | `acab5470bb8989c5857a8718411383881cb349b9fc59fe7731f0a2722092b2f5` |
| Destino y máximos | LOCAL / MembershipUsers / 3306; tres tablas temporales, 1024 comandos, 128 transacciones, 600 segundos |
| Escrituras de negocio / HTTP / sesiones de aplicación | 0 / 0 / 0 |

Conserva los casos previstos 27roundtrips/36rechazos CAS/9rollback textuales/12rechazos de preflight y las limitaciones del corte57. El arnés compilado incorpora el lector y diagnóstico nuevos. Sin authorization.json, claim, estado, resultado o credenciales en esta ventana. Se necesita autorización propia porque cambian manifiesto/binarios y la ventana anterior quedó consumida tras el primer fallo. La aprobación de 567aa542 no se copia ni extiende.

```powershell
node tools/e2e/scripts/run-doc133-text-matrix.cjs --check .tmp/doc133-text-matrix-fcca8c4afcaa3e0fc81c6eb291ecebf6/proposal.json
# Sólo tras autorización específica y desde consola privada:
node tools/e2e/scripts/run-doc133-text-matrix.cjs --execute .tmp/doc133-text-matrix-fcca8c4afcaa3e0fc81c6eb291ecebf6/proposal.json
```

No se completa 14.3 por esta corrección local o por preparar otra ventana. Incluso una matriz textual futura aprobada dejará pendientes reparación completa, rollback de control/auditoría y concurrencia sobre fixture propia; 14.4 y el vínculo integral de 15.3 mantienen sus criterios. Laboratorio4e55ed21 offline y casos reales aceptados conservados. No hay nueva instalación, archivo de OpenSpec o cierre Jira.
