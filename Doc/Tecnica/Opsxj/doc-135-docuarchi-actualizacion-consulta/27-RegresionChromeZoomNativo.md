# Regresion Chrome con zoom nativo — DOC-135 / 16.17

Fecha local: 2026-12-18. UI-NATIVE-REGRESSIONS-01 completa la regresion de componentes de navegador de 16.17. Chrome 158.0.8127.108, Windows, dos ventanas nuevas con perfiles privados; sin login, consultas de BD o cambios de documentos. 16.18 permanece abierta para su aceptacion real pendiente.

## Ejecucion reutilizable

Desde la raiz del repositorio, con las dependencias E2E/opsxj existentes y escritorio Windows disponible:

```powershell
node tools/e2e/scripts/run-doc135-native-regressions.cjs
```

El runner reutiliza responsiveCabinetFixture/versionPanelFixture y fixture/modern por declaraciones seleccionadas con AST. No ejecuta otras pruebas al cargarlas. Query/ajax usan los limites sinteticos de esas fixtures; no es un servidor IIS ni un backend real. En la fixture general se registra explicitamente el binder productivo de autocomplete, como en sus pruebas existentes: no acredita el arranque completo de LoadForm.

support/doc135-native-zoom.ps1 restringe teclas a un PID Chrome propio y titulo aleatorio DOC135-NATIVE, exige ventana unica y foco antes del reset y cada incremento. No usa portapapeles ni ventanas de usuario. Solo cierra sus navegadores nuevos; la sesion de inspeccion anterior permanece independiente. Un fallo de foco/metricas deja FAIL, sin sustituirlo por zoom CSS/pinch.

CDP comprueba dos veces zoom 1 -> 2, scale=1 y ancho CSS 1280 -> 640. Tras cada resize se exige nuevamente zoom=2/scale=1:

| Viewport configurado | Viewport CSS efectivo | Casos Versiones |
|---|---|---|
| 1280 x 900 | 640 x 450 | 5 |
| 780 x 840 | 390 x 420 | 5 |
| 1688 x 780 | 844 x 390 | 5 |

## Cobertura y resultados

- **111 pruebas Node/Chromium PASS**, cero fallos/omitidas. Incluyen UI, avanzada, ciclo de vida, contratos compartidos, runner y las tres pruebas del nuevo helper. Log local: C:/Users/maum_/source/repos/_build/doc135-native/regression.log.
- **117 comprobaciones nativas PASS**, 15 combinaciones Versiones/tamano, dos pruebas de zoom real. Sugerencia avanzada numerica/NIT por teclado/clic sin consulta automatica; rango/DATE, reapertura, borrador frente a filtro aplicado, cambio de campo con respuesta antigua, mensaje/codigo/referencia completos en movil y recuperacion explicita.
- Fecha DATETIME tipada en lista/detalle y nula como Sin dato; el valor raw ASMX permanece identico. Contraer busqueda libera espacio. Detalle/Versiones permanecen alcanzables al puntero dentro del padre iframe, sin desbordamiento horizontal.
- Versiones cubre carga diferida, vacio, error, timeout y filas con preview; cierre ignora resultado tardio, devuelve foco y no repite consulta al redimensionar/abrir Versiones. Cero errores JS/alerts inesperados.
- **10 pruebas dirigidas finales PASS**, cero omitidas, despues de agregar la fecha nula sintetica y corregir el marcador E2E. Son subconjunto de la suite, no diez pruebas adicionales. Las suites backend/SII/proveedor historicas no se repitieron en este corte.

La captura synthetic-native-zoom.png contiene solo datos sinteticos. Las fixtures bloquean assets ajenos: iconos/fuentes/imagenes ausentes no constituyen aceptacion de fidelidad visual productiva. Los intentos de preparacion fallidos permanecen separados de esta corrida PASS; no se transforman en positivos ni se suman sus contadores.

## Evidencia y alcance

Resultado: .tmp/doc135-native-1797641378290/result.json, SHA-256 af2d8adb2812c4b1604e818ae7130128d242cc44dc9c581f9d96d61ce06b46e3. Puntero privado: .tmp/doc135-native-latest.json. Final UTC: 2026-12-19T00:50:02.660Z.

Runner SHA-256 469deb75f022301caa5329c38003105236d547530c1cbb9067975b5e0c040da3; helper SHA-256 c780abbf488527dbe5a25b31cbd6247abbf9fdb43ab963153ba9dcd7aba2a467. El resultado conserva hashes de 26 fuentes/estilos y exige su igualdad antes/despues. Fuentes de producto, Bootstrap Table, helpers globales, framework, CSS compartido, Web.config y workflow/ClassAlmacenamiento.vb intactos. DLL instalada permanece B1C1AC8E51BC52A3EF85820437ECE533D3C51A13ED6515CFECB25EC3F87E9492; sin compilar, instalar o publicar candidato.

El unico ajuste del soporte E2E real es privateDiagnostic=NOT_CHECKED_IN_THIS_RUN, reemplazando la indicacion obsoleta de implementacion pendiente 16.12..16.14. No cambia sus solicitudes ni implica haber observado un archivo privado desde Chrome. La aceptacion autenticada con correlacion UI/evento, permisos/cache/sesion, consumidores vecinos, rendimiento y produccion conserva 16.18/14.16/14.17 y sus restantes gates. Completar 16.17 no cierra todo DOC-135.
