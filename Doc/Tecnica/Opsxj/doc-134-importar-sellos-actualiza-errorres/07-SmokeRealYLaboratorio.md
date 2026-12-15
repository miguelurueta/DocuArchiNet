# Smoke real y preparación de integración DOC-134

Este documento conserva el corte de preparación. La autorización posterior, ejecución, fallo inicial del test ENLASE, repetición dirigida y retiro del laboratorio se registran en `08-IntegracionIISAutorizada.md`. Estado actual30/34; solo falta recurso ENLASE válido para aceptación integral.

## Aceptación real de lectura: PASS

Ambiente autorizado: `https://localhost/GestorIA/`, IIS local. Cuenta indicada por el usuario: `yadira.duque-abo`, verificada mediante ingreso manual y servicios oficiales de identidad/contexto. Sin lectura de contraseñas, exportación de cookies, storageState o trazas de autenticación. Producto instalado: f71b164a5bad0427be72ba1e8fedfd288ab3184d; DLL SHA256 b5648efc4aaf79449aee0ae255f7ebb546155a89f4c644fa52e1932bc5befeb1.

| UTC 2026-12-15 | Tarea / recibo / barras | Resultado visible | Correlación | Controles de consulta |
| --- | --- | --- | --- | --- |
|14:08:34|220607 / S002470180 /18333884|Tres filas, SII_ITEMS_READY; Error nulo|ui-1797343712577|18/18 iguales|
|14:15:30|220607 / S002470180 /18333884|Tres filas, estado resultados, recibo vigente|ui-1797344129315|18/18 iguales|
|14:16:51|220610 / S002554261 /18357362|Cero filas, estado vacío, SII_INSCRIPTIONS_EMPTY; Error nulo|ui-1797344211315|18/18 iguales|

Mensaje vacío comprobado: «SII no encontró inscripciones disponibles para el código de barras 18357362.». La consulta real recorrió UI→ASMX→clienteHTTP→SII; no se sustituyó el DTO ni la respuesta del proveedor.

La repetición del caso con sellos respondió a la expiración de la primera ventana controlada. Se conservó su primera evidencia. En `live-ready-query.json` el campo status contiene el texto UI, no un veredicto; sus condiciones se comprobaron y la segunda corrida registra verdict=PASS explícito. No se descartó ni reescribió la primera corrida.

Telemetría comprobada por tres SELECT parametrizados: seis registros, token y consulta para cada correlación. Los tres tokens devolvieron0000; las dos consultas con sellos0000 y la vacía9999. Todos registran Exitoso=True, Error nulo y Retry=False. HttpStatus está nulo en esos registros; no se infiere un valor ausente. Esto prueba escritura de telemetría en el ambiente actual; no diagnostica retrospectivamente por qué la tabla estaba vacía.

También se conservaron nodos reales de preview/preparación de las tres filas de A, se cerró A y se consultó B vacía. Invocar los handlers antiguos produjo cero llamadas getPreview/preflightImport/createImportIntent. B mantuvo cero filas, su recibo, catálogo vacío y paneles de preparación/preview ocultos.

## Alcance de ausencia de efectos

Cada consulta tiene snapshots antes/después de nueve controles SELECT por cada tarea: estado/asignación, intenciones, elementos, transiciones, expedientes, relaciones, caché, índices y auditoría. Los tres pares dieron18/18 iguales. La publicación también había dado18/18 iguales.

La navegación oficial para retomar y cerrar tareas sí cambia estado y fecha de selección. La comparación de toda la sesión, incluida esa preparación/limpieza, conserva resultado FAIL16/18: difieren las dos huellas de estados de tarea por esos cambios. No se presenta como una sesión íntegramente inmutable ni se cambia la línea base para ocultarlo. Al finalizar ambas tareas estaban en estado1, usuario219; no se importaron documentos ni se invocó almacenamiento. La ausencia de efectos acreditada corresponde a las consultas, con navegación medida aparte.

Evidencia privada excluida: `.tmp/doc134-refinement/live-ready-query.json`, `live-ready-second-window-query.json`, `live-empty-query.json`, `live-old-handlers.json`, `live-telemetry.json`, `controls-*.json` y `comparison-*.json`. No se publican datos de ejecución ni secretos.

## Laboratorio controlado: PREPARADO, NO EJECUTADO

Para completar los negativos se compiló un host derivado de prueba que conserva QueryItems, autenticación, tarea confiable, autorización, DTO, mapper, cliente y transporte productivos. Se sustituye únicamente la composición de dependencias del proveedor después de las validaciones. La implementación por defecto del nuevo método protegido delega al resolver original; no hay parámetro público ni interruptor de configuración productivo.

Componentes versionados:

- `tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/Doc134LabService.cs`: composición de prueba, proveedor HTTP loopback y recorder/sink observables; módulo que restringe acceso local y permite solo QueryItems/ResolveCapabilities del ASMX moderno.
- `tools/e2e/scripts/prepare-doc134-controlled-lab.cjs`: prepara aplicación/binarios aislados; no instala IIS. Requiere el paquete FileSystem ya verificado y la propuesta privada del ambiente.
- `tools/e2e/scripts/manage-doc134-controlled-lab.ps1`: Check, Install y Remove con rutas/hashes/propiedad estrictos. Instalación exige autorización concreta en el manifiesto. Retiro conserva archivos y evidencias.
- `tools/e2e/scripts/run-doc134-controlled-lab.cjs`: stub propietario, contexto Edge no persistente e ingreso manual; sin credenciales copiadas ni respuesta ASMX simulada.
- `tools/e2e/scripts/capture-doc134-query-controls.ps1`: SELECT parametrizados, DSN local preconfigurado, salida de conteos/huellas; sin filas crudas ni conexiones impresas.
- `tools/e2e/tests/support/doc134-controlled-tests.cjs`: escenarios01..09 y rechazo de contexto ENLASE; conteos backend, mensajes, contexto y controles antes/después de cada consulta principal.
- `tests/importar-servicio-web-query-stub.test.cjs`: cuatro pruebas HTTP del stub, incluidos escenarios tardíos independientes, conteos y token rechazado.

El Web.config hijo solo contiene rutas de control de prueba y módulo de lectura; hereda configuración del padre sin copiar secretos. Control/observaciones están fuera del webroot. La suite además bloquea preview/preflight/creación/ejecución por red. Retomar/cerrar las dos tareas sigue siendo navegación oficial con efectos conocidos, separada del intervalo de consulta.

Candidato preparado: `https://localhost/GestorIA/doc134-bf390d1a/`, pool propio, archivos bajo `.tmp/doc134-controlled-bf390d1a5b8244c3ae8380e88a5312b0`. No instalado. La autorización de los cinco archivos de GestorIA no se extiende a instalar este laboratorio. No se provocan fallos en SII real ni se modifica configuración del sitio principal.

Comandos de operación, únicamente después de autorizar ambiente/cuenta/recursos/ventana:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/e2e/scripts/manage-doc134-controlled-lab.ps1 -Manifest <manifiesto-privado> -Action Check
# Install requiere manifiesto autorizado y permisos IIS.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/e2e/scripts/manage-doc134-controlled-lab.ps1 -Manifest <manifiesto-privado> -Action Install
npm.cmd --prefix tools/e2e run test:doc134:controlled -- --account <cuenta-autorizada>
# Retirar la aplicación y pool propios, preservando evidencia.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/e2e/scripts/manage-doc134-controlled-lab.ps1 -Manifest <manifiesto-privado> -Action Remove
```

La preparación/compilación, el Check y las pruebas locales no acreditan E2E. Sigue pendiente ejecutar el laboratorio y disponer de una tarea/cuenta ENLASE válida autorizada para el caso10 positivo; rechazar ENLASE desde una tarea de sellos es solo una regresión negativa de permisos. Estado global:29/34 tareas; sin aceptación final, merge o archivo del cambio hasta completar la matriz.
