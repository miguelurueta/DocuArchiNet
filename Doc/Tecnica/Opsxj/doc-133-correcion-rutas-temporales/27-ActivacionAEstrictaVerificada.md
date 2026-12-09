# DOC-133: A instalada y verificada en LOCAL

Fecha: **2026-12-09 UTC**. El usuario respondió **«autorizado»** a la propuesta concreta del [corte26](26-ActivacionAEstrictaPreparada.md): activación LOCAL, mantenimiento propio máximo900s y tres comprobaciones públicas, sin operaciones documentales. Se ejecutó una sola vez la ventana **a86d7546b99d0fd7f31a5dbd41c8b70e**, paquete **f838d77d4408091a619200297176d69b**.

Resultado **PASS/COMMITTED**, finalizado **2026-12-09T14:58:28.050Z** (**09:58:28 Bogotá**). **8.3 completa;46/47 tareas**. Sólo8.6 continúa pendiente. La autorización quedó registrada antes del claim y la ventana está consumida: no repetir el wrapper, `--activate` ni las concesiones históricas.

## Resultado de instalación

| Comprobación | Evidencia |
| --- | --- |
| Revalidación previa | PASS:1.000 entradas de compilación, diez archivos del ejecutor, paquete/pruebas y baseline actual coincidentes |
| Aplicación | `Default Web Site/GestionDocumental-Docuarchi.net`, carpeta principal del repositorio |
| Identidad/pool | `DefaultAppPool`, ApplicationPoolIdentity; sin reinicio del pool compartido |
| Exclusión | Tres observaciones **IIS_WMI_APPDOMAIN** con conteo0 bajo mantenimiento propio |
| Instalación | Seis archivos con hashes del candidato; journal COMMITTED a14:58:19.294Z |
| Accesibilidad | Tres GET públicos a gestor.aspx: localhost,127.0.0.1 y::1, todos200 y controles de acceso esperados |
| Mantenimiento | Retirado; no quedan `app_offline.htm` ni bloqueo del paquete |
| ICWork | Misma identidad NTFS y descriptor de propietario/grupo/DACL; Modify heredable del pool, sin Deny; no creada ni modificada |
| Efectos del ejecutor | Cero SQL, sesiones autenticadas, operaciones documentales o cambios de configuración IIS |

Antes del mantenimiento la inspección observó un AppDomain de esta aplicación; las tres muestras cero posteriores acreditaron su descarga antes de copiar. No se interpretó un contador desconocido como exclusión. Los tres GET son verificación pública de accesibilidad, no una E2E autenticada ni una prueba de escritura de la identidad IIS.

## Binarios y retorno

| DLL | SHA256 |
| --- | --- |
| A instalada | `4bf075d19271740bfe8401cc3327a7a6da17f89a2fc60a0f89c0083acdd04360` |
| Retorno compatible que conserva A | `395f043e8d89261539f1bfa3029100bc2f2ffc3b894b2f25d7d2c69f255c1915` |
| Baseline observado preservado | `f15834c0cceaa78b4e914eec9a09d7e7fd2536a38b67c0d0c2f87033dfe97f4e` |

Los seis archivos son DLL, PDB, tres JS de ImportacionCarpetas y `Gestion/WebFormProducionDocumental.aspx`. DLL/PDB cambian; el contenido de los otros cuatro coincide. La comprobación posterior verifica **dos respaldos originales y dos compatibles por archivo**, y que las ACL de los archivos instalados coinciden con ambos respaldos originales. Se conservan además las dos copias de custodia de la preparación. El origen del baseline previo sigue sin atribuirse a una compilación manual; la autorización de esta ventana incluyó conservarlo sin resolver esa atribución.

No se utilizó el retorno durante esta instalación satisfactoria. Permanece certificado por las pruebas del corte25 para ambos protocolos y persistencia documental estricta. Los originales son custodia, no un retorno automático a la política anterior. Restaurar archivos no revierte auditoría, cierres ni documentos confirmados. No restaurar la DLL previa incompatible3875c316... ni repetir e9.

## Verificación posterior

Postflight de lectura a **15:09:36UTC**: **PASS_EVIDENCE_VERIFIED**. Confirma los seis hashes/ACL, respaldos, ausencia de mantenimiento/bloqueo, mapeo y pool Started e ICWork sin cambios. No envió nuevas solicitudes HTTP ni consultó SQL.

La sonda nativa existente se ejecutó sobre **la DLL instalada en bin**, selector `--doc133-reconciliation-binary <dll> STRICT`: **PASS**, «compiled reconciliation strict: passed; SQL delegates only; no database or runtime mutation». Ejecuta la persistencia de la DLL completa mediante delegados; comprueba tres escrituras simuladas y conservación de marcadores antes de consolidar. No invoca el endpoint IIS ni sustituye una integración MySQL real de reconciliación.

Verificación final local a **15:10:38UTC**: fuentes y ejecutor coincidentes, evidencia consumida COMMITTED, seis archivos/respaldos y disposición histórica del escritor acreditados. Se mantiene `PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED`: baseline/escritor sin edición, mismo FAIL original conocido. No se amplía la excepción D-12 ni se acepta excepción causal D-06.

Las23 pruebas locales del ejecutor y las pruebas/build de A del corte25 siguen siendo evidencia previa, no ejecuciones nuevas de este despliegue. La actualización posterior de documentación se valida con OpenSpec estricto y `git diff --check`.

Artefactos locales excluidos de Git:

- `.tmp/doc133-main-deploy-a86d7546b99d0fd7f31a5dbd41c8b70e/authorization.json`, claim, journal, `result.json`, `icwork-permissions.json`, `postflight.json`, `final-verification.json` y respaldos.
- `.tmp/doc133-A-main-deployed-latest.json`, resumen de activación y verificación.
- `.tmp/doc133-activate-A-authorized.cjs`, wrapper **consumido**, y utilidades de postflight/evidencia. No relanzar la activación.

## Pendiente conservado

**8.6: continuidad real de10213**. No se consultó ni modificó el estado de negocio durante esta ventana:20163 conserva su cierre histórico y no se repitió almacenamiento ni reconciliación de19093/9678. El último control operativo previo continúa siendo la evidencia de los cortes22–24, no un snapshot nuevo obtenido con este despliegue.

A conserva la incertidumbre cuando el antecedente no está acreditado; **no acredita por sí misma el marcador genérico123447 ni libera raíz99/lote76**. Las relaciones de documento11455/inventario32858 comprobadas parcialmente no sustituyen catálogo/PDF/atribución causal completos. La revisión de esas evidencias y cualquier reconciliación, reanudación o guardado de10213 requieren su alcance y verificaciones propios. No se declara aceptación integral, merge, archivo OpenSpec o cierre Jira.
