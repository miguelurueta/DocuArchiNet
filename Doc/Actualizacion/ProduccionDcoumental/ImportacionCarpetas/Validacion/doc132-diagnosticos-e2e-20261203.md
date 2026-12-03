# DOC-132 — Aceptación real de diagnóstico y recuperación

Resultado revisado: **PASS**, tarea16.7 completada;92/92 tareas. Autorización explícita para activar el candidato en IIS local y ejecutar con cuenta141/empresa2 y recursos nuevos. Corresponde a la ampliación de diagnóstico; las ventanas históricas conservan sus resultados propios.

## Ventana y candidato

- Ventana consumida: `eff0fea4776a2bd8c20078fe18cb60da`.
- Fuentes ejecutadas: `1aafc0891314ded5cada12efaaf0bd0f619c67a9`; incorpora el escritor aprobado en d6fe8b46 y la conexión final del selector E2E.
- DLL activa: `b79e6735b3b802eab306f1e435ec6cc5e127ed97ddc955f69135dc1ac9b7ab1a`.
- PDB activo: `8e04c357c16a5f605ad639f7c356deba45a2ad2d00aacd3925cc2c37871fb504`.
- Activación con cuatro respaldos verificados y ACL conservadas; entrada sin autenticar HTTP200. Sin recompilar producto por la conexión del selector.
- Ejecución16:31:34.558Z–16:40:31.887Z del2026-12-03; exit0 y secretos liberados.

## Recursos y controles

| Recurso | Referencia |
| --- | --- |
| Perfil nuevo / publicación |34 /55 |
| Plan / lote |123 /69 |
| Raíz / archivo |92 /5155 |
| Documentos nuevos / correcciones confirmadas |1 /1 |

La fuente26/publicación40 conserva su contenido. Conteos del alcance: planes0→1, lotes0→1, expedientes42→43 y documentos3226→3227. POSTFLIGHT y SOURCE_POSTFLIGHT COMPLETE. Documento verificado por sus IDs, nombre de listado79-CLIENTE y original/nombre técnico conservados. Ningún lote anterior se utilizó para provocar fallos.

## Comportamientos acreditados

El selector existente DOC111 con `--listing-profile` y `--listing-diagnostic` compone los helpers DOC130/131/132. Envía una sola corrección con revisión antigua:409/CONFLICTO_REVISION esperado, diagnóstico REGISTRADO y negocio/nombre intactos. Después confirma una corrección válida y almacena una vez.

El guion retiene la entrega del acuse al consumidor después de que el servidor confirmó. Consulta el checkpoint por SELECT y reconcilia el mismo intento sin reenviar ALMACENAR. Comprobación por IDs, original y nombres PASS; exactamente un documento nuevo.

Con una concesión nueva de solo lectura dentro de la misma sesión consulta los diagnósticos del rechazo y almacenamiento. Verifica causa CONFLICTO_REVISION, correlación por archivo/operación, certeza, cursor, reapertura y huella de negocio sin cambios. diagnosticRejected, historyRead, expectedCauseVerified, cursorVerified, businessUnchanged, recovery y reopenUnchanged son verdaderos.

Presupuesto: **564 HTTP,109 SELECT,una sesión**, dentro de600/160/1 y15min. Sin fallo inesperado ni retry. Controles con cuenta de lectura; sin DDL, limpieza o cambios de permisos.

## Evidencia y límites

Evidencia excluida en `.tmp/doc132-diagnostic-eff0fea4776a/`: aprobación, manifiestos sin secretos, resumen, salida saneada, exit y review-pass.json. La revisión contrasta concesiones/huellas, candidato activo, resultado cerrado, conteos, controles, presupuestos y liberación de secretos sin otra sesión ni SQL nuevo. Activación y respaldos en `.tmp/doc132-diagnostico-20261203/activation-writer/`.

Validación local:47 grupos de diagnóstico y regresión nativa2/2; cliente/Chromium69/69, revisión posterior Chromium8/8;45 protocolos del encadenamiento tras fallo inicial. Build .NET4.6.1 sin errores,308 advertencias preexistentes; auditoría del escritor admite solo las siete líneas aprobadas, con SQL y firmas iguales.

La E2E acredita rechazo, historia, corrección y recuperación del acuse. Las categorías internas del Catch y fallos del observador se prueban con el bloque de producción extraído y dobles nativos; no se provocaron fallos internos de base/disco en IIS. Una excepción desconocida conserva su límite de identificación. Este PASS no certifica todos los fallos posibles.

Ventana consumida: **no repetir ni volver a almacenar69/5155**. Conservar recursos/evidencias. Las claves antiguas de activación no están presentes en Web.config; páginas Workflow sin cambios por esta entrega. El registro final de Git/gobierno es documental y no ejecuta otra prueba real.
