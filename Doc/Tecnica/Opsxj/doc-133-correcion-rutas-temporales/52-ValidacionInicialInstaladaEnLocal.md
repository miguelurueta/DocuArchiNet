# DOC-133: validación inicial instalada en LOCAL

Fecha: 2026-12-11, America/Bogota. Tras la propuesta concreta del [corte51](51-EntregaActualPreparada.md), el usuario responde «autorizado». Se ejecuta una sola vez la instalación para pruebas manuales de las validaciones de 17.1/17.2. Resultado observado: **PASS / COMMITTED**, mantenimiento retirado y verificación posterior **PASS_EVIDENCE_VERIFIED**. Estado del cambio: **74/80; seis tareas pendientes**, sin cierres adicionales por esta instalación.

## Autorización y ejecución

- Ventana consumida: `536c33956d4ad71b5b1e8321205b7089`.
- Paquete: `667bdc517d2955db6657e94aceb60fec`; código de aplicación `2b7f044d`.
- Aplicación: LOCAL, `Default Web Site/GestionDocumental-Docuarchi.net`, pool `DefaultAppPool`, carpeta principal del repositorio.
- Autorización registrada: `2026-12-12T00:24:36.580Z`; fin de instalación: `2026-12-12T00:26:02.022Z` (19:26:02 del 11 de diciembre en Bogotá).
- Alcance: DEPLOY_ONLY, mantenimiento propio máximo900s, seis archivos, respaldos dobles y retorno compatible certificado. Se acepta expresamente custodiar la DLL previa observada de origen no certificado.

El preflight de sólo lectura se repitió satisfactoriamente antes de `--activate`. El ejecutor observó tres veces cero dominios de la aplicación bajo su mantenimiento propio antes de sustituir archivos. El diario terminó COMMITTED y `app_offline.htm` quedó ausente. No se reinició el pool.

Se instalaron DLL/PDB, `ImportacionCarpetas.js`, `ImportacionCarpetasApi.js`, `ImportacionCarpetasVista.js` y `WebFormProducionDocumental.aspx`; los cuatro últimos conservan sus bytes previos. Las seis huellas coinciden con el candidato. El cambio local previo del vbproj se conserva fuera del commit de esta entrega.

## Verificación observada y custodia

| Comprobación | Resultado |
|---|---|
| Archivos instalados | 6/6 SHA256 concordantes y ACL conservadas |
| Respaldos originales | 12/12, dos por archivo, concordantes con las huellas previas |
| Retornos compatibles | 12/12, dos por archivo, concordantes con el retorno certificado |
| ICWork existente | Identidad NTFS y ACL conservadas; sin recreación ni cambio de permisos |
| Disponibilidad pública | Exactamente 3 GET sin autenticar, HTTP200 y controles esperados en localhost, IPv4 e IPv6 |
| SQL / sesiones autenticadas / reinicio de pool | 0 / 0 / no |
| Mantenimiento residual / HTTP adicional de verificación | Ausente / 0 |

La verificación posterior se limita a archivos, metadatos y evidencia existente; termina `2026-12-12T00:27:03.4062920Z`. No crea una sesión de aplicación ni prueba escritura con identidad IIS. La comprobación HTTP acredita disponibilidad pública, no aceptación funcional autenticada.

| Elemento | SHA256 |
|---|---|
| DLL instalada | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |
| DLL de retorno compatible | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |
| DLL original custodiada, origen no certificado | `f1f3968879d909fa968ae45a3e5d7a372fa95bf7ac917cfee28669fbd92d8fa9` |
| Manifiesto de ventana | `ca867784c5c5c4e84d4790ece7ec853a5ac1df33e8ef1d9735479e86297caaf8` |
| Manifiesto de paquete | `c26efe55aee38bbc526d29be5e617c292d8f26d88f4f7fc13892c17c09e88686` |

Evidencia local excluida de Git: `.tmp/doc133-main-deploy-536c33956d4ad71b5b1e8321205b7089/`, incluidos `approval-record.json`, `authorization.json`, `deployment.json`, `window.claim.json`, `deployment-journal.json`, `result.json` y `final-verification.json`. Los binarios y respaldos permanecen en sus ubicaciones locales excluidas. El corte51 conserva la historia anterior a la autorización.

La ventana está **consumida: no repetir ni modificar sus manifiestos, autorización o resultado**. Una nueva instalación exige otra ventana y revalidación; el retorno automático certificado se conserva como respaldo y no se ejecutó.

## Prueba manual disponible y límites

En Preparar revisión ya están instaladas las comprobaciones de nombre completo, longitud/ruta/capacidad y caracteres incompatibles de valores realmente consumidos por reglas, proveedores y catálogos, tanto en preparación clásica como segmentada. Para revisar los nombres problemáticos, comprobar la incidencia por archivo/campo antes de confirmar la importación. Las comillas simples y otros caracteres incompatibles producen el rechazo previsto para su recorrido; los caracteres admitidos conservan su valor. La integridad del perfil sigue determinando qué recursos pueden importarse.

Las pruebas locales de implementación constan en los cortes [49](49-ValidacionInicialDelNombre.md) y [50](50-CaracteresAntesDeImportar.md); la calificación de candidato/retorno y las 20 pruebas del ejecutor, en el [51](51-EntregaActualPreparada.md). Esta ventana no ejecutó importaciones, cierres, reparaciones ni operaciones sobre lotes conservados, y no acredita aún la prueba manual de estas validaciones.

Permanecen abiertas 8.6, 14.3, 14.4, 15.3, 15.4 y 16.7. La autorización nueva y el resultado de instalación quedan acreditados para este alcance de 15.3; integración/laboratorio, E2E autenticada y aceptación integral conservan sus requisitos pendientes.
