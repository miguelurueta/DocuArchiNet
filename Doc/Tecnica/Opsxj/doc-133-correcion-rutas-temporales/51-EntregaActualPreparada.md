# DOC-133: entrega actual preparada para ventana propia

Fecha: 2026-12-11, America/Bogota. El usuario solicita «continua» tras completar 17.2. Se avanza la preparación local de 15.3; las seis tareas restantes requieren validación/entrega real. Estado: **74/80, sin tareas adicionales cerradas**.

## Paquete y alcance revisable

- Ventana: `536c33956d4ad71b5b1e8321205b7089`.
- Paquete: `667bdc517d2955db6657e94aceb60fec`.
- Código de aplicación: commit `2b7f044d`, incluidas las validaciones iniciales de 17.1/17.2.
- Aplicación propuesta: LOCAL, `Default Web Site/GestionDocumental-Docuarchi.net`, pool `DefaultAppPool`, raíz principal del repositorio.
- Estado real: **PREPARED_NOT_AUTHORIZED**; sin authorization.json, window.claim.json, deployment-journal.json ni app_offline.htm.

El paquete atómico conserva los seis archivos del ejecutor existente: DLL/PDB, ImportacionCarpetas.js, ImportacionCarpetasApi.js, ImportacionCarpetasVista.js y WebFormProducionDocumental.aspx. Los cuatro archivos de interfaz conservan sus bytes actuales. La propuesta concede sólo instalación con mantenimiento propio acotado a900s, respaldos dobles del original observado y retorno compatible certificado. La DLL original observada tiene origen no certificado y es custodia, no el retorno automático tras historia nueva.

ICWork existente se conserva por identidad NTFS y ACL; no se recrea ni cambia permisos. Cero SQL del ejecutor, autenticaciones, operaciones documentales o reinicio del pool; como máximo tres GET públicos posteriores. Una activación para validación manual LOCAL no acredita MySQL real, E2E autenticada o aceptación integral de 15.3.

## Huellas y custodia local

| Elemento | SHA256 |
|---|---|
| DLL candidata | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |
| DLL de retorno compatible | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| DLL activa observada, conservada | `f1f3968879d909fa968ae45a3e5d7a372fa95bf7ac917cfee28669fbd92d8fa9` |
| Manifiesto de paquete | `c26efe55aee38bbc526d29be5e617c292d8f26d88f4f7fc13892c17c09e88686` |
| Manifiesto de ventana | `ca867784c5c5c4e84d4790ece7ec853a5ac1df33e8ef1d9735479e86297caaf8` |
| Inventario de 1022 inputs | `83e222d5a4a80428a8e18d48872e5899a4f7e355233e82af2003965ebc673aa5` |
| Prueba de persistencia estricta/lectores | `4b4e388d6541d28874b3fb0cc1d97e49be35c0e4c3519fb27afc83877ee8775f` |

Manifiesto de ejecución en `.tmp/doc133-main-deploy-536c33956d4ad71b5b1e8321205b7089/deployment.json`; propuesta de autorización con authorized=false en `authorization.proposed.json` del mismo directorio. Binarios/logs/propuestas permanecen excluidos de Git. El cambio local previo del vbproj sigue conservado fuera de esta entrega y ligado por el inventario de inputs.

## Verificaciones realizadas

Retorno recompilado con `build-doc133-compatible-return.cjs` en `.tmp/doc133-delivery-return-2b7f044d`: build PASS sin instalar. Cuatro sondas del arnés existente, con SQL delegado: reconciliación STRICT en candidato y retorno, lectura de los cuatro protocolos anteriores en ambas DLL y lector de cierre integral en ambas. Prueba v4 acredita cinco protocolos por hash. El binario histórico de custodia se usa únicamente como referencia de la prueba de lectores; no se reutiliza una ventana consumida.

`node --test tests/doc133-main-deployment.test.cjs tests/doc133-main-deployment-scope.test.cjs tests/doc133-main-icwork.test.cjs tests/doc133-main-request-control.test.cjs tests/doc133-cierre-lote-return.test.cjs`: **20 PASS**. El montaje del paquete aún declaraba v3 sin closureReader; se actualiza sólo ese montaje a v4 y se agrega el caso que rechaza v3 antes de respaldos o mantenimiento. El ejecutor y la política de retorno no se debilitan. La prueba que escribe ACL/junctions de fixtures necesita privilegios fuera del sandbox; se ejecuta exclusivamente en .tmp. Los fallos iniciales se distinguen del resultado repetido positivo.

`node tools/e2e/scripts/run-doc133-main-deployment.cjs --check .tmp/doc133-main-deploy-536c33956d4ad71b5b1e8321205b7089/deployment.json`: **PASS**, seis archivos, 1022 inputs, disposición histórica exacta D-12 e identidad/ACL de ICWork concordantes, realExecution=false. La primera consulta IIS dentro del sandbox fue denegada; la repetición autorizada de sólo lectura fuera del sandbox aprobó. No se ejecutó --activate ni se creó una autorización ejecutiva.

La comprobación de metadatos de ICWork no crea directorios o contenidos ni cambia ACL. Se conserva el FAIL original del congelamiento con la excepción histórica exacta; no se concede una excepción nueva. La DLL activa no cambió durante build, sondas, pruebas o preflight. No hubo SQL operativo, login, sesión HTTP, creación documental o intervención en lotes conservados.

## Paso pendiente

La tarea15.3 exige «autorización nueva y resultado observado». Esta acta presenta la ventana concreta para decidir su activación; falta esa autorización y, para el cierre integral del cambio, la evidencia real restante. No marcar15.3/14.3/14.4/15.4/16.7/8.6 completas por pruebas locales o una futura instalación manual.
