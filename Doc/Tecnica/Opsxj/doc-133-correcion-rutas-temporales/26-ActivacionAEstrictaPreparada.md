# DOC-133: activación de A preparada, pendiente de autorización

Fecha: **2026-12-09 UTC**. Continuación autorizada de la preparación de A. El paquete está en la carpeta principal y el ejecutor admite ICWork existente. **45/47**:8.3 preparada pero sin ejecutar;8.6 sigue pendiente. No se instaló A, creó mantenimiento, reinició IIS, consultó SQL ni ejecutó HTTP o autenticación de aplicación durante esta preparación.

## Paquete y baseline conservado

| Elemento | Identificación |
| --- | --- |
| Ventana nueva | `a86d7546b99d0fd7f31a5dbd41c8b70e` |
| Paquete | `f838d77d4408091a619200297176d69b` |
| Estado | `PREPARED_NOT_AUTHORIZED` |
| Candidato A, SHA256 | `4bf075d19271740bfe8401cc3327a7a6da17f89a2fc60a0f89c0083acdd04360` |
| Retorno compatible con A, SHA256 | `395f043e8d89261539f1bfa3029100bc2f2ffc3b894b2f25d7d2c69f255c1915` |
| DLL actual en disco, SHA256 | `f15834c0cceaa78b4e914eec9a09d7e7fd2536a38b67c0d0c2f87033dfe97f4e` |

El origen de la DLL actual sigue sin confirmar. Se preservaron **dos copias completas de los seis archivos actuales y sus ACL** en `original/` y `original-reserve/` del paquete. No se presupone que df036095... siga en disco ni se atribuye a una compilación de A el cambio anterior observado a13:51:46UTC. Las copias originales son custodia, no el destino automático de recuperación: una interrupción de instalación usa el retorno compatible que conserva A.

Los seis archivos coordinados son DLL, PDB, tres JS de ImportacionCarpetas y `Gestion/WebFormProducionDocumental.aspx`. Sólo DLL/PDB difieren del baseline; los cuatro archivos de cliente coinciden. Paquete y ventana contienen candidato/retorno y snapshots vinculados por SHA256 de **1.000 entradas de compilación**, evidencia de persistencia estricta de ambas DLL y lectores de los dos protocolos. Se reutilizan las sondas y compilaciones del [corte25](25-OpcionAEstrictaImplementada.md); no se presenta un build nuevo.

Artefactos excluidos de Git:

- `.tmp/doc133-main-package-f838d77d4408091a619200297176d69b/package.json`, snapshots, custodia original y conjuntos candidato/retorno.
- `.tmp/doc133-main-deploy-a86d7546b99d0fd7f31a5dbd41c8b70e/deployment.json`, `source-inputs.json`, `strict-proof.json` y `authorization-proposal.json` con **authorized=false**.
- `.tmp/doc133-A-runtime-preparation.json`, observación IIS/ICWork sólo de lectura a14:34:01UTC.
- `.tmp/doc133-A-main-prepared-latest.json` y `.tmp/doc133-A-deployment-preparation-checks.json`, índices/resultados saneados de preparación.

No existen autorización ejecutiva, claim ni journal de despliegue para esta ventana. Los cuatro respaldos que utiliza el guardián durante la ejecución se crean y verifican de nuevo al iniciar una activación autorizada; las copias de preparación no sustituyen ese paso.

## Adaptación del ejecutor

La variante de manifiesto **version2/STRICT_A** conserva el motor de seis archivos, guardián independiente, CAS de bytes, mantenimiento propio, exclusión por AppDomain y commit permanente. Mantiene separados el formato histórico version1 y la ventana nueva; no modifica ni reutiliza e9.

`run-doc133-main-deployment.cjs` liga el paquete a su snapshot de fuentes propio, pruebas de ambas DLL y diez archivos del ejecutor. Rechaza cambios de fuentes/pruebas, hashes de otro candidato/retorno, ventana consumida o una concesión que no incluya conservación de ICWork y custodia del baseline observado de origen no confirmado. El comando `--check` no escribe autorización/claim ni consume la ventana.

`doc133-main-icwork.ps1` lee el directorio exacto con handle NTFS de metadatos y verifica volumen, índice físico y creación; rechaza enlaces. Comprueba el SID de `IIS APPPOOL\DefaultAppPool`, Modify heredable, ausencia de reglas Deny y SHA256 del descriptor de propietario/grupo/DACL. Una sustitución del directorio, cambio de identidad o ACL detiene. No inventaría ni elimina contenido de trabajo y no ensaya escritura del runtime.

`doc133-main-iis.ps1` verifica esos valores durante la inspección y otra vez bajo mantenimiento propio. En version2, `PrepareICWork` **verifica y conserva**: no ejecuta creación ni Set-Acl sobre ICWork. El comportamiento de preparación de un directorio nuevo permanece reservado a version1. Mapeo real confirmado por appcmd: aplicación `Default Web Site/GestionDocumental-Docuarchi.net`, carpeta principal, `DefaultAppPool` Started con ApplicationPoolIdentity. Esto no acredita exclusión actual ni qué assembly tiene cargado un AppDomain; la exclusión se debe demostrar durante la activación.

## Verificación realizada

**23 pruebas locales PASS, cero fallos/omitidas**:

- `doc133-main-deployment-scope.test.cjs`: concesión precisa, pruebas estrictas de candidato/retorno y cambios en snapshot/fuentes.
- `doc133-main-icwork.test.cjs`: identidad/ACL NTFS reales en `.tmp`, lectura sin mutación, sustitución, cambio de ACL, falta de Modify, Deny y junction.
- `doc133-main-deployment.test.cjs`: seis archivos, retorno completo, respaldos, muerte real del propietario/guardián independiente, límites, bloqueo, mantenimiento ajeno y cambios externos.
- `doc133-main-request-control.test.cjs` y `doc133-storage-provenance.test.cjs`: exclusión acreditada y disposición histórica exacta del escritor.

La primera ejecución restringida se detuvo al preparar una ACL Deny en un directorio de ensayo por falta de SeSecurityPrivilege; la misma suite pasó completa con elevación, sin modificar ICWork del sitio. Las lecturas IIS y la copia de ACL de custodia también necesitaron elevación. No hubo intento de activación ni efectos de negocio en esas negativas de preparación.

Comprobación real de lectura `--check`: **PASS**, seis archivos y1.000 entradas; ICWork existente conserva identidad, descriptor y Modify. Cero SQL/HTTP/autenticación/mantenimiento. La disposición del congelamiento sigue `PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED`; el verificador original conserva su FAIL conocido y no se amplía D-12.

```powershell
node tools/e2e/scripts/run-doc133-main-deployment.cjs --check .tmp/doc133-main-deploy-a86d7546b99d0fd7f31a5dbd41c8b70e/deployment.json
```

## Alcance concreto que queda por autorizar

**LOCAL, sólo esta aplicación**, ventana a86d7546...: instalar permanentemente el conjunto de seis archivos, con mantenimiento propio por un máximo de **900 segundos**, tres observaciones cero del AppDomain antes de copiar, respaldos dobles de originales/retorno y guardián independiente. Después del commit, como máximo **tres GET públicos sin autenticación** a gestor.aspx por localhost/127.0.0.1/::1. No se reinicia el pool compartido.

La autorización debe reconocer que el baseline f15834c0... tiene origen aún no confirmado y queda preservado en dos copias. ICWork y sus ACL se conservan; cambio de identidad/permisos/fuentes/binarios exige detener y revisar. Si falla antes del commit tras comenzar la copia, recuperación al conjunto compatible estricto A; si falla el chequeo público después del commit, conservar instalación comprometida y detener para revisión, sin downgrade silencioso. La restauración de binarios no revierte historia ni documentos.

La propuesta excluye SQL del ejecutor, sesiones autenticadas, reconciliación19093, reanudación, recepción y almacenamiento10213, y cualquier excepción causal. **A no acredita el marcador123447 ni promete desbloquear raíz99/lote76.** Esa revisión y la continuidad de10213 mantienen sus decisiones y ventanas propias.

La autorización propia de activación procede de D-11 del diseño, que establece «la activación principal exige autorización propia». Las ventanas históricas están consumidas y no conceden esta instalación. Esta preparación queda completa; falta decidir y ejecutar el alcance anterior.
