# DOC-135: verificación real del proveedor y diagnóstico

Fecha: 2026-12-18. 16.14 completa al nivel declarado; sin instalar candidato.

El timeout real se clasifica correctamente: MySql.Data devuelve MySqlException número 0 y una excepción TimeoutException interna. El catálogo existente recorre esa cadena y produce GAB_QUERY_TIMEOUT. No fue necesario cambiar PublicError ni otra fuente de la aplicación.

## Ensayo reutilizable

tools/e2e/labs/doc135-query/DiagnosticProviderTests.cs invoca Query/Suggestions y el repositorio VB compilados. verify-diagnostics.ps1 compila la fixture dentro del build privado bajo .tmp, comprueba etiqueta Docker y host/puerto/base autorizados y escribe un manifiesto con hashes de fuente, runner, DLL, proveedor y evidencia. La prueba no se añade a endpoints ni acepta SQL desde requests. La autenticación y permisos de la fixture son sintéticos.

| Caso, para ambos recorridos | Código público | Etapa | Frontera comprobada |
|---|---|---|---|
| Timeout SELECT SLEEP(2), CommandTimeout=1 | GAB_QUERY_TIMEOUT | EXECUTE | Conector y servidor reales; MySQL 0 y TimeoutException interno |
| SELECT sobre tabla reservada ausente | GAB_QUERY_UNAVAILABLE | EXECUTE | MySQL real 1146, tratado como no catalogado |
| Apertura a loopback cerrado sin credenciales | GAB_QUERY_UNAVAILABLE | CONNECTION | Conector real 1042 |
| Dos filas con maximumRows=1 | GAB_QUERY_INVALID_RESPONSE | READ | Reader real; se rechaza exceso, sin devolver parcial |
| Dispose controlado | GAB_QUERY_UNAVAILABLE | DISPOSE | Wrapper cierra conexión real y lanza IOException |
| Gabinete sin permiso | GAB_QUERY_FORBIDDEN | AUTHORIZE | Adapter real con identidad/allowlist sintéticas |
| Metadatos configurados sin tabla física | GAB_QUERY_UNAVAILABLE | METADATA | Dos SELECT de catálogos reales vacíos y adapter real |

Son 14 casos. Otros dos casos hacen fallar el sink durante un timeout real para comprobar que la respuesta original sigue intacta aunque no haya archivo. Las consultas exitosas de recuperación se ejecutan explícitamente sobre la misma instancia y no generan eventos de error. Se comprueba una sola llamada al repositorio por intento: EsReintentable no inicia un retry automático.

## Resultados

- **154 comprobaciones / 14 casos PASS**, más los dos casos de sink indisponible incluidos en ese conteo. Código, mensaje completo, reintentabilidad, referencia y etapa coinciden; secretos centinela/nombre de tabla no se serializan en eventos.
- **24 conexiones de factory abiertas y liberadas**; el preflight usa su propia conexión con Using. Son 24 planes SELECT fijos de fixture más un SELECT de preflight, sin DDL/DML. No se trata de un conteo de todas las operaciones internas del conector.
- Los 1.151 casos Gabinetes (incluidos 229 GAB), 175 SII y el paquete se volvieron a verificar en build aislado. Así se renueva la cobertura de concurrencia, cuotas, rotación, permisos del sink, redacción y causa primaria de los cortes 24/25. Dos pruebas Node del validador de evidencia también PASS; un exit 0 o un PASS vacío no basta.
- El runner compara matriz completa para Query/Suggestions y rechaza mensajes arbitrarios, referencias discordantes, recuperación ausente y conexiones sin liberar. Las fuentes de la fixture/runner/validador/prueba quedan incluidas en el snapshot del runner compilado existente.
- No se recompiló/instaló la DLL de IIS principal: permanece B1C1AC8E51BC52A3EF85820437ECE533D3C51A13ED6515CFECB25EC3F87E9492. No se ejecutaron nuevas importaciones o mutaciones de documentos ni cambios de SQL/producto.

La prueba CommandTimeout es real. El fallo de Dispose se induce en un recurso de fixture que primero llama al Dispose real de su conexión: no demuestra un fallo espontáneo de MySqlConnection.Dispose. La autorización usa ReadIdentity/Resolve reales pero con sesión y permisos sintéticos, sin login de usuarios de la aplicación ni cambios a permisos de la base. No se afirma cancelar SQL porque el cliente recibió error; el conector mantiene su comportamiento existente y puede realizar su propia cancelación.

## Evidencia y límites

Build nativo: .tmp/doc135-behavior-CwwVGW/evidence.json (SHA 5ae250aeee64b54bf2397c978720d5f07d840d79cf4b4525e6ca9833202f4fc5), DLL candidata c09b6c771a7bb3d45174962161fc636918cb46c448867541ef8d3c632890843e, base 650728bf6082ae6f3c987c513af7f6d738bcac8b. Proveedor: D:/imagenesda/DocuachiNet/DocuArchiNet/.tmp/doc135-query-lab/gab-diagnostic-provider-4d6ba1ea30a043fb804b1e94ffb4b468.json (SHA ae6b562effd9bcbe75b25ddbb4fc17b71e243171d8590b1a9ca4f7fb4c283bd4). Manifiesto: .tmp/doc135-query-lab/gab-diagnostic-provider-latest.json. Artefactos de preparación en C:/Users/maum_/source/repos/_build/doc135-gab-provider/probe.json y compiled.log; el probe inicial fue una lectura separada anterior al ensayo versionado, no se suma a sus 154 comprobaciones.

Las pruebas HTTP del corte 25 no se repitieron ni se suman a esta corrida: el código productivo es el mismo. Este ensayo no acredita ASMX real para cada código, E2E visual, login/permisos productivos, SLA o rendimiento sobre siete millones de filas. Tampoco certifica motor/collation/versiones de producción. Los gates 3.4/7.2/16.18 y los restantes del DOC siguen con sus evidencias pendientes. El paquete es privado y anterior al commit, sin certificar un SHA final de publicación.
