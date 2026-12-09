# DOC-133: consulta detenida por presupuesto y lector focal preparado

Fecha: **2026-12-09 UTC**. Estado **44/47**; 8.4–8.6 siguen pendientes. Despliegue principal del corte 19 conservado. No se acredita elegibilidad ni se propone aún un cierre.

## Ventana 49a autorizada y consumida

El usuario respondió «autorizado» a la propuesta concreta **49a22bc05eb57def8646bcbc44dadd79**: LOCAL principal, cuenta141/empresa2/nivel223, lote76/raíz99/archivo10213/intento20163, sólo lectura, máximo180SELECT/600HTTP/una sesión/900s. Se verificó la DLL activa **df036095ec6436b063cd9b37a4b67bce1b1ee7988cc6a699a7d620c3854ba820** y se usó la CLI DOC111 con consola privada, sin productores ni permisos de descarte o efectos.

Inicio del proceso de prueba: **12:41:36.380 UTC**. Resultado a **12:44:42.179 UTC**: **STOPPED / DOC111_PREPARED_HISTORY_BUDGET**, hijo con código1, credenciales liberadas. La autenticación y carga del token precedieron al snapshot inicial. El control que preserva el historial completo agotó sus **50 páginas compartidas** antes de terminar ese snapshot y, por orden del recorrido, **antes de enviar ConsultarRecuperacionDocumentoV2**.

No se envió cierre, reanudación, recepción o almacenamiento. Los SQL del control fueron SELECT. No hubo snapshot posterior completo, por lo que no se afirma haber comparado íntegramente todos los hermanos. Tampoco se registraron contadores HTTP/SELECT finales de esta ejecución; no se sustituyen por estimaciones. El modo E2E deshabilita screenshots, vídeo y trazas. No se guardaron credenciales, cookies o conexiones.

Evidencia excluida de Git: `.tmp/doc133-eligibility76-49a22bc05eb57def8646bcbc44dadd79/authorization.json`, `state.json`, `result.json` y lease consumido del ejecutor compartido. **No repetir esta ventana, elevar sus límites ni editar su resultado a PASS.** Las observaciones SQL previas del corte18 conservan su fecha; la ejecución detenida no las convierte en una revalidación completa actual.

## Corrección del control para una consulta focal

Se añadió una variante **version=2 / action=INSPECT / inspectionMode=FOCAL** al mismo manifiesto cerrado EXISTING_PREPARED. Sólo habilita `ConsultarRecuperacionDocumentoV2` en el driver. Version1 y sus controles completos siguen disponibles para las operaciones históricas; version2 rechaza CLOSE y cualquier efecto. No se cambiaron producto VB, DLL, IIS, ACL o documentos.

El lector reutiliza `doc133-existing-inspection.cjs` y hace **11 SELECT acotados antes y 11 después**: lote/contexto/propietario, raíz, archivo, intento activo, diario focal, marcador de incertidumbre, intentos y archivos pendientes, raíces inciertas y prueba de creación. El SELECT de verificación de cuenta suma **23 SELECT máximos**, ahora impuestos por el host para version2. No recorre los intentos/eventos cerrados de todo el lote ni lee masivamente el gabinete, inventario o índices.

Se conservan límites con lookahead: hasta16 eventos del intento; hasta128 intentos pendientes, archivos bloqueados y raíces inciertas, además de los límites focales de identidad. Si existe una fila adicional, cambia la referencia/revisión o aparece un estado desconocido, se detiene antes de declarar PASS. No se trunca el inventario a éxito ni se ensanchan límites. Se comparan las proyecciones y SHA256 de las filas focales en memoria; las filas y campos privados no se imprimen ni persisten.

El informe indica explícitamente `verificationScope=FOCAL_STATE_AND_CAUSES`, `focalStateUnchanged=true`, **`protectedHistoryVerified=false` y `siblingsVerified=false`**. No reutiliza la afirmación de hermanos completos del modo version1. Conserva las causas observadas, su incertidumbre causal, los motivos/fases públicos de elegibilidad y la pausa. Añade un marcador saneado de contadores finales y código de parada para las próximas ejecuciones; no aporta retrospectivamente contadores de 49a.

PREPARADO_CANDIDATO sigue siendo indicativo: la consulta no adquiere guardas físicas ni autoriza cierre. Las guardas NTFS y la revalidación atómica pertenecen a una operación CLOSE propia. La nueva modalidad focal no sustituye las comprobaciones de documentos/hermanos que se requieren antes de efectos. 9678/19093 y el marcador123447 conocidos no se limpian por inferencia; el próximo informe debe reobservar sus causas vigentes.

## Ventana nueva preparada, sin ejecutar

**225ce01b74d14021cda1e797f1d48bcc**, estado **PREPARED_NOT_AUTHORIZED**; version2/INSPECT/FOCAL, mismo ambiente principal y contexto141/2/223; recursos76/99/10213/20163, revisiones esperadas5489/5 y hash activo indicado arriba. Cualquier cambio detiene sin retocar automáticamente el manifiesto. Alcance: **23 SELECT, hasta600HTTP, una sesión y900 segundos**, cero efectos, cambios de IIS o permisos. La autorización consumida49a no concede esta ventana nueva.

```powershell
node tools/e2e/scripts/run-doc111-importacion-carpetas.cjs --profile .tmp/doc133-focal76-225ce01b74d14021cda1e797f1d48bcc/profile.json --scenario EXPEDIENTE --prepared-recovery-window .tmp/doc133-focal76-225ce01b74d14021cda1e797f1d48bcc/window.json --check
```

Resultado de preparación: **PASS / REAL_EXECUTION=false**. Sin login, bases reales, lease consumido ni credenciales. El ambiente y la cuenta de esta nueva E2E requieren autorización explícita según AGENTS.md y RQ-09; no se ejecuta como un retry automático de49a.

## Verificación local

**39 pruebas PASS**: `doc133-focal-inspection`, `doc133-e2e-window`, `doc133-existing-inspection`, `doc133-api` y `doc131-e2e-reuse`. Cubren contrato cerrado/permiso sólo lectura, consulta positiva y negativa, presupuesto agotado, cambio de otra causa o evidencia privada, rechazo antes del API, códigos/contadores saneados, limpieza de credenciales en la CLI simulada y regresión version1. Node --check del host y de la CLI PASS. Son pruebas locales, no una segunda E2E real.

OpenSpec estricto y `git diff --check` PASS. El código de producto permanece desplegado con su hash certificado; las modificaciones de esta continuación afectan únicamente al ejecutor E2E, sus pruebas y la documentación.
