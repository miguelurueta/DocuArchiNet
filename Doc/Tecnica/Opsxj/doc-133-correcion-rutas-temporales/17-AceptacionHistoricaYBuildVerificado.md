# DOC-133: excepción histórica aceptada y build verificado

Fecha: 2026-12-08. **43/47 tareas verificadas**. Se completa 9.2 con el criterio explícitamente aceptado; quedan abiertas 8.3–8.6.

## Aceptación exacta

El usuario respondió **«aceptado»** a la propuesta de conservar exclusivamente las siete líneas de diagnóstico del commit DOC-132 `d6fe8b464b581f35a0d9df44d34b4408df53d99a`, mantener escritor/baseline intactos y documentar el FAIL conocido. La decisión se registra como **D-12-EXC-DOC132-01** en [16-ExcepcionHistoricaAceptada.json](16-ExcepcionHistoricaAceptada.json). No concede autorización de despliegue ni efectos de negocio.

D-12, RQ-12, refinement.md y el criterio de 9.2 reflejan esta aceptación. La captura Jira original permanece histórica. La restricción de cambios nuevos en el escritor y en las fuentes protegidas sigue vigente; la aceptación no permite retirar el observador para hacer pasar el congelamiento.

## Verificación de la disposición

| Comprobación | Resultado |
| --- | --- |
| Verificador D-RI-07 original, antes/después | Mismo **FAIL** en archivo protegido y función AlmacenamientoDocumentoProduccionDocumental; no se etiqueta como PASS. |
| Procedencia del bloque | Siete líneas exactas de DOC-132; eliminándolas sólo en memoria, el archivo completo coincide con el origen congelado. |
| Escritor actual | Igual al commit DOC-132; SHA256 en bytes `54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb`. |
| Baseline original | Sin cambios; commit de referencia `95d7c8d377a960e551b62757c21c50d441e205d5`, SHA256 normalizado `3002def2fad3146eadd05c646a162d72d47b2b9f918ea6aa7f896e05e54e77fd`. |
| Otras fuentes/funciones congeladas | Huellas originales conservadas. |
| Disposición aceptada | `PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED`, `exceptionAccepted=true`, `dispositionAccepted=true`, **`frozenGuardPass=false`**, `deploymentAllowed=false`. |

El control complementario lee el registro cerrado de aceptación y exige identidad, alcance DOC-133, commit/huellas, siete líneas y prohibición de despliegue/efectos. La baseline queda ligada también a constantes originales para impedir una referencia nueva. Sin registro válido, con hashes distintos, aceptación ampliada, cambio de otro campo protegido o retiro del observador, la disposición se rechaza. No cambia el verificador original ni su baseline.

Evidencia local: `.tmp/doc133-exception-original-before.json`, `doc133-exception-original-after.json` y `doc133-exception-provenance-after.json`. Los dos informes originales coinciden; los archivos protegidos mantienen sus bytes.

## Compilación y regresión

Compilación nueva de la aplicación, salida aislada y sin instalación:

```powershell
MSBuild.exe GestionDocumental-Docuarchi.net.vbproj /t:Build /nologo /m:1 /v:minimal /p:Configuration=Debug /p:UseSharedCompilation=false /p:OutputPath=.tmp/doc133-exception-validation-build/bin/ /p:IntermediateOutputPath=.tmp/doc133-exception-validation-build/obj/
```

Resultado: **exit 0, cero errores, 309 advertencias**. Log `.tmp/doc133-exception-build.log`. DLL de esta validación: `b831b7fe25fe6e82e82ac6303ae5fdc1af09a86bf67b225b0fc0b8bd122a7633`. Los 1.000 inputs de producto conservan las huellas de la compilación ya probada en laboratorio. El candidato y retorno del paquete preparado conservan sus hashes/pruebas de lectores; esta compilación adicional no se instaló.

`node --check` PASS para los tres scripts de producto y el control de procedencia. **124 regresiones PASS** en `.tmp/doc133-accepted-exception-regression.log`, incluidas cinco de procedencia/aceptación, contratos físicos, inventario conservador, nueve casos Chromium, protocolos, CSRF, lectores compilados y regresiones DOC131/DOC132. Los conjuntos anteriores se solapan; no sumar sus cantidades. La prueba que simula retirar el observador comprueba que un PASS hipotético del guard original tampoco autoriza cambiar el fuente aceptado.

## Estado operativo conservado

El paquete principal `fe9f126d3278b21bd840d26df09dd277` mantiene su snapshot original. Su sidecar `acceptance-readiness.json` registra la disposición aceptada y el build, con estado **PREPARED_PENDING_DEPLOYMENT_WINDOW**: exclusión de actividad/permisos efectivos ICWork sin acreditar y `deploymentAuthorized=false`. Se comprobó que los seis archivos activos siguen coincidiendo con las copias originales. No se modificó IIS, ACL, App_Data ni datos de negocio en este corte.

El control de 76/10213 anterior terminó OWNER_CHANGED tras un SELECT; no se ha repetido ni se han obtenido contexto, revisiones, diario o elegibilidad nuevos. Identificar el contexto real antes de otra inspección focal. La aceptación de D-12 no amplía el alcance de ese recurso ni permite limpiar flags, cerrar o almacenar.

Siguiente trabajo pendiente: ventana propia de despliegue 8.3, revalidación 8.4, eventual cierre 8.5 y continuidad 8.6 con sus evidencias/autorizaciones respectivas. Se conserva el laboratorio 77 completado y no se repiten sus efectos. No mergear a main, archivar OpenSpec ni cerrar Jira por esta aceptación parcial.
