# DOC-133: consulta autenticada del cierre existente

Fecha:2026-12-12, America/Bogota. **16.7 completada;77/80 tareas**. La consulta ASMX real devuelve dos veces el cierre previamente aceptado, sin volver a ejecutar VerificarCerrarLote. Se combina esta evidencia con la aceptación manual46 y la lectura independiente55; permanecen pendientes14.3,14.4 y15.3.

## Resultado observado

Ventana `7d1fba2d2c5ee3162b343aaf218dd3c9`, LOCAL principal, cuenta141/empresa2/nivel223, lote76/raíz99. Aprobación de plataforma del comando concreto de consola privada; credenciales de aplicación y SQL introducidas enmascaradas, mantenidas en memoria y liberadas al terminar. El login se califica por SELECT contra el usuario activo141 y su permiso de importación antes de abrir la sesión. Se conserva el formulario/sesión/CSRF y el cliente JavaScript de producción.

Estado **PASS_AUTHENTICATED_EXISTING_CLOSURE_READ**; fin `2026-12-12T05:05:30.550Z` (00:05:30 de Bogotá). Verificación posterior de artefactos **PASS_AUTHENTICATED_RESULT_EVIDENCE_VERIFIED**, `2026-12-12T05:05:39.205Z`, sin conexiones adicionales.

| Comprobación | Resultado |
|---|---|
| ConsultarResultadoCierreLote | Dos POST reales, HTTP200/200, misma referencia y mismo resultado; sin reintentos automáticos. |
| Estado devuelto | Lote76, revisión8502, COMPLETADO, cerrado=true, repeticion=true, archivosVerificados=994, totalArchivos=994, LOTE_CERRADO_VERIFICADO. |
| Auditoría existente | Evento134960 y marcador123447 conservados y ligados. La clave de operación se obtiene del servidor, sólo en memoria, y no aparece en el resultado saneado. |
| Antes/después | Coinciden las huellas de lote/raíz, revisiones, contexto/snapshot, agregados de archivos/intentos/eventos, auditoría y los dos archivos/tres intentos seleccionados. |
| Identidades seleccionadas | 9678/19093/documento11455/inventario32858 y10213/20546/documento11990/inventario33395;20163 sigue cerrado sin invocación. |
| Presupuesto consumido | 7SELECT de control,194 solicitudes HTTP contadas, un contexto de aplicación, dos consultas del resultado y cero comandos de mutación documental. |
| Runtime | DLL activa `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` conservada; sin mantenimiento, despliegue o reinicio. |

Los194 HTTP incluyen login, recursos y la navegación intermedia abortada; no representan194 llamadas al cierre. Se permite una lectura vacía de ObtenerEstado del segundo factor. Tras el acuse del login se omite una navegación a la página de inicio, evitando sus menús/contadores y comandos ajenos; el helper compartido abre directamente Producción con la sesión real. No se fabrica una respuesta de página o servicio.

El contador994 se consulta de la auditoría del cierre ya realizado. Esta lectura no vuelve a abrir los994 PDF ni repite la comprobación física integral. La conservación antes/después se refiere al estado documental observado, sin afirmar ausencia de registros propios del inicio de sesión.

## Herramientas y pruebas

`tools/e2e/scripts/read-doc133-closure-result.cjs` prepara, comprueba y consume una ventana de un solo uso. Liga por SHA256 fuentes, página/cliente, configuración, DLL, perfil y evidencia55; reutiliza la entrada privada, ODBC SELECT, sesión y presupuesto existentes. Máximos:8SELECT,600HTTP, una sesión, dos lecturas del resultado, cero mutaciones y900segundos. Un fallo detiene, sin reusar la ventana o reenviar efectos.

`tools/e2e/tests/support/doc133-closure-result-read.cjs` cierra el alcance141/2/223/76, califica cuenta, lee tres SELECT parametrizados antes y después y permite sólo la consulta de resultado con su payload exacto. El cliente real valida sobre/contrato/CSRF y únicamente devuelve al arnés campos públicos sin clave/token. Se bloquean VerificarCerrarLote, almacenamiento, reparación, recuperación, reanudación y otros POST de negocio.

`tests/doc133-closure-result-read.test.cjs`:17PASS locales; cliente de producción con transporte simulado, resultados contradictorios, identidad/estado/clave cambiados, errores sin reintento, límites y bloqueo de efectos. Incluye la supresión de navegación intermedia debajo del contador HTTP compartido. Corrida combinada con `tests/doc133-final-evidence.test.cjs`: **28PASS**, cero omisiones; no sumar corridas solapadas. `node --check` de ambos CJS PASS. No cambian VB/proyecto/cliente de producto: no corresponde recompilar o instalar la aplicación por esta herramienta de lectura.

## Intentos previos conservados

| Ventana consumida | Resultado y alcance observado |
|---|---|
| `8937918647376cf777fa73b057f7ee4d` | STOPPED por BROWSER_SCOPE antes del acuse de login:4SELECT,96HTTP, un contexto, cero consultas de resultado y cero comandos de importación. El permiso del arnés omitía la consulta automática ObtenerEstado del login; se agregó únicamente esa lectura vacía acotada. |
| `50ec3289a9e3a81572728f7a1dab4341` | STOPPED por BROWSER_SCOPE al navegar después del login:4SELECT,142HTTP, un contexto, cero consultas de resultado y cero comandos de importación. Acuse200/campos privados coincidentes; la huella de ruta bloqueada identifica en fuentes web_service_lista_item_menu. Se evita cargar esa página intermedia, sin permitir su API. |

Ambas detenciones y sus resultados originales quedan intactos; no acreditan16.7 ni un fallo funcional del cierre. Las credenciales se liberaron en cada una. Total de las tres ventanas:15SELECT,432HTTP, tres contextos y sólo dos consultas del resultado, ambas en la última. No reutilizar ninguna de ellas ni su presupuesto remanente.

## Huellas y límites finales

| Evidencia de la ventana positiva | SHA256 |
|---|---|
| Manifiesto | `76efc31d870bd5e5d1e28872435fe3e43cf01b984cff5e51eb941bcf791da546` |
| Resultado saneado | `e0b18cdde697549b542163f537a6306053e959e32fb5b61ff32958d47106eea1` |
| Estado documental comparado en memoria | `be9daa68a3d1c0ddeb7fac705a7b881f31de627c484b0a9c6af90baf5bfa55b8` |
| Auditoría existente comparada en memoria | `ec8408f6980faa7b4802ea33b5308a277f12dc8dc70fb880618f28895a91561b` |
| Resultado55 ligado | `12be31ab7c7d603bd1a2ac54ad1399923b23492aa4bdff0a7b829d2af00881d8` |

Propuesta, autorización, claim, estado, consola privada, resultado y verificación permanecen excluidos en `.tmp/doc133-result-read-7d1fba2d2c5ee3162b343aaf218dd3c9/`. No se guardan filas SQL, cuerpos HTTP, formularios, cookies, credenciales o cadenas de conexión. La verificación final comprueba hashes, autorización, contadores, estado y conservación del binario; no abre otra sesión.

Con46/55/56 queda acreditado16.7 sin repetir el cierre o almacenamiento aceptados.14.3 conserva la matriz MySQL/NTFS de reparación/rollback/charset/concurrencia;14.4 conserva el recorrido de tres archivos de la ampliación;15.3 conserva el vínculo integral con esa evidencia de laboratorio. El laboratorio4e55ed21 sigue offline y no se declara completo ni archivado DOC-133.
