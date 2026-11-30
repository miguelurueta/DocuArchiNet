# DOC-130 — Reutilización E2E, 2026-11-30

Resultado posterior: [lote63 completado y documento confirmado por SELECT](doc130-resultado-real-lote63-20261130.md),
conservando la parada del guion E2E y sus límites de cobertura.

Estado posterior: [esquema verificado y DLL activa; E2E detenida en el contrato de fecha](doc130-esquema-activo-e2e-detenida-20261130.md).
El guion quedó corregido y131 pruebas locales pasaron; la E2E no se repitió.
Los apartados siguientes conservan los cortes previos.

## Ventana autorizada detenida durante captura privada

El usuario autorizó instalación SQL10, activación local y el recorrido de un PDF. Ventana `4a5c6eb1831cf7e2dfd9e4fcd120f066`, fuentes fijadas en `95c9ffaa`, consola20376: cerrada con código2 a2026-11-30T21:09:47.8188239Z. Dos SELECT concluidos identificaron la cuenta141/empresa2 y comprobaron la presencia de tablas/índice. El proceso se detuvo en PRIVATE_INSTALL_INPUT, antes de abrir el instalador, con DOC130_WINDOW_STOPPED; la causa concreta de la interrupción de captura no quedó registrada. No atribuirla a una clave incorrecta o falta de permisos comprobada.

Cero DDL, sesiones de aplicación, correcciones, planes/lotes/expedientes/documentos nuevos o ejecuciones E2E. La DLL activa conserva `578d663c9b1b21fe1dff33dbc672ba4b68e091f0675aeeba1b3ea533b3ff8a0f`. Credenciales liberadas; autorización y ventana registradas CONSUMED_STOPPED. Sin retry ni reapertura automática. El resumen excluido permanece en `.tmp/doc130-implementacion/e2e-window/execution-summary.json`; los apartados siguientes describen la preparación anterior.

Para continuar la instalación se necesita introducir una cuenta MySQL con permiso CREATE TABLE mediante la consola privada; la cuenta de los controles mantiene su función exclusivamente SELECT. No se pide ejecutar comandos ni compartir contraseñas por chat. Tareas31/33: 5.6 y 5.10 siguen abiertas.

Continuación sobre `7a2f40af`. Se conectó un recorrido de un PDF al comando y al spec E2E DOC111 existentes. No se creó otro login, transporte HTTP, escritor o ejecutor Playwright. Estado: preparación local verificada; E2E autenticada NO_EJECUTADA. DOC130 conserva 31/33 tareas, con 5.6 y 5.10 abiertas.

## Recorrido preparado y alcance

El comando `run-doc111-importacion-carpetas.cjs` admite `--name-profile` junto al perfil existente y escenario EXPEDIENTE o LOTE. El manifiesto cerrado fija ventana nueva, actor, empresa, nombre original/corregido, motivo y huella de la DLL candidata. El prefijo de la raíz debe corresponder a esa ventana; no acepta los modos de recuperación, verificación o degradación anteriores a la vez.

1. Comprueba DLL activa y autorizaciones antes de conectar. Consume la ventana mediante el almacén de leases existente, incluso si luego falla el primer SELECT. Tras el login compartido comprueba el anuncio del contrato DOC130.
2. Prepara un plan de una raíz y un PDF. DOC114 verifica por SELECT el contexto, manifiesto y huella antes de confirmar el único lote.
3. DOC111 recibe el PDF y crea/materializa el único expediente. Comprueba nombre inicial, elegibilidad, hash SHA-256 y tamaños recibidos contra el fixture existente.
4. Ejecuta una sola corrección y reutiliza la reapertura DOC119 a través del conductor DOC111. Consulta la misma clave; verifica original, intentos y detención intactos, y una nueva corrección enlazada al evento correspondiente.
5. Solicita ALMACENAR una sola vez y reutiliza el comprobador DOC117 por IDs de documento/inventario. Contrasta original, proyección automática y un único intento de almacenamiento confirmado.
6. Ejecuta controles finales SELECT independientes incluso ante fallo. Conserva el primer diagnóstico si también falla el control final; ese control se informa como FAILED. Un PASS del hijo necesita un único resultado de la misma ventana y un postflight COMPLETE.

No hay reintentos automáticos ni repetición del comando de corrección/almacenamiento. El hijo usa el mismo spec, un trabajador, `--retries=0` y `--max-failures=1`. No se borran recursos al terminar. Los efectos nuevos máximos son un plan, lote, expediente, PDF, corrección y documento; los contadores SELECT existentes verifican esos deltas.

La cobertura ejecutable preparada es lectura del propietario N01, roundtrip N02 y almacenamiento por IDs N04 **sin recuperación**. No acredita otra cuenta N01, concurrencia/acuse perdido N03, recuperación N04 ni regresión real del lote sin correcciones N05. El inventario N01–N05 conserva PROPOSED_NOT_EXECUTED; no cerrar 5.6 con este subconjunto.

## Corrección del soporte detectada

`verifyCorrectedNameStorage` recibía la respuesta ASMX camelCase y la pasaba al comprobador DOC117, que exige `DocumentoId` e `InventarioId`. Ahora valida y adapta únicamente esos IDs antes de delegar. La prueba rechaza IDs inválidos antes de llamar al comprobador. No cambia el producto ni el contrato ASMX.

## Evidencia local

Comprobación final: **129/129 PASS**, siete suites existentes/ampliadas:

```powershell
node --test --test-concurrency=1 tests/doc130-e2e-runner.test.cjs tests/doc130-e2e-reuse.test.cjs tools/e2e/tests/doc111-importacion-carpetas-driver.test.cjs tests/doc117-known-document.test.cjs tests/doc117-almacenamiento.test.cjs tools/e2e/tests/odbc-select-rows.test.cjs tools/e2e/tests/e2e-test-resource-lifecycle.test.cjs
```

La prueba nueva recorre el protocolo completo con conexiones sustituidas e inyecta fallos en cada fase: no llega a efectos posteriores, no reintenta y conserva el primer diagnóstico. También cubre aislamiento de ventana, manifiesto cerrado, hash/tamaño discordantes, redacción, rechazo de resultado ajeno/incompleto y consumo irreversible de la ventana. Se reutilizan pruebas reales del puente ODBC con lector sintético, sin abrir DSN.

`--check` pasó con la preparación local; no abre consola, sesión, SQL ni consume ventana. El descubrimiento de Playwright desde `tools/e2e` seleccionó exactamente un test del spec DOC111 con EXPEDIENTE. El inventario de `test:doc117:local` incluye ambas suites DOC130; esta entrega ejecutó las siete suites indicadas, sin atribuir una corrida del inventario completo.

Logs, manifiesto de preparación, hashes y configuración no sensible permanecen excluidos en `.tmp/doc130-implementacion/`. Los resultados anteriores de producto/compilación pertenecen al corte `7a2f40af`; las fuentes de producto y la DLL activa no cambiaron en esta continuación. No se recompiló ni desplegó por cambios exclusivamente del soporte E2E.

## Activación pendiente

Preparada una ventana nueva para IIS local HTTPS/GESTOR, actor141/empresa2, nivel7 y publicación47 existente, con el PDF sintético de 677 bytes ya registrado en fixtures. Solo se copió la configuración no sensible; no se copiaron autorizaciones, sesiones ni secretos históricos. No se ha capturado ninguna credencial ni abierto conexión.

La DLL activa sigue con SHA-256 `578d663c9b1b21fe1dff33dbc672ba4b68e091f0675aeeba1b3ea533b3ff8a0f`; la candidata probada conserva `718c11bb41b974bc1ecd57fb58064e89d3600bc4fa61b3482755a2b1e355f20f`. La preparación identifica `runtimeReady=false`. Instalar el [SQL10 y sus precondiciones](../Sql/10-aplicacion-correccion-nombre.md), actualizar la aplicación y ejecutar la ventana requieren autorización específica de ambiente/cuentas/efectos conforme [AGENTS.md](../../../../../AGENTS.md). La confirmación se solicitó en esta continuación; no se infiere del silencio.

El comando privado ya está preparado con `--profile`, `--name-profile` y `--scenario EXPEDIENTE`; las credenciales se introducen mediante la consola compartida y se eliminan de su entorno al terminar. No pedir copiarlas al chat ni recuperarlas desde Web.config. Conservar la versión compatible con correcciones después de admitirlas; no restaurar automáticamente un lector anterior.

## Funciones del soporte

| Función | Ruta y ubicación | Parámetros / responsabilidad |
| --- | --- | --- |
| `validateWindow` | `tools/e2e/tests/support/doc130-correccion-nombre.cjs:10` | manifiesto, perfil: valida contrato cerrado y raíz nueva. |
| `runSingleFileWindow` | `tools/e2e/tests/support/doc130-correccion-nombre.cjs:20` | sesión, perfil, fixture, manifiesto, autorización, query, callbacks: compone el recorrido y controles finales. |
| `verifyCorrectedNameStorage` | `tools/e2e/tests/support/doc117-almacenamiento.cjs:45` | controles, vista, raíz, resultado, esperado, nombre: valida/adapta IDs y delega DOC117. |
| `parseArgs` | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs:7` | argumentos: admite name-profile y rechaza combinaciones incompatibles. |
| `main` | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs:55` | argumentos, runtime: consola/hijo anteriores, redacción y control final obligatorio. |
| `safeNameReference` | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs:174` | línea, modo, manifiesto: solo referencias de la misma ventana. |
| `safeNameControl` | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs:189` | línea, manifiesto: estado final cerrado COMPLETE/FAILED. |
| `safeNameResult` | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs:181` | línea, modo, manifiesto: acepta cobertura parcial explícita de la misma ventana. |
| `createDriver` | `tools/e2e/tests/support/doc111-importacion-carpetas.cjs:214` | sesión, perfil, autorización, opciones: preserva transporte y diagnóstico público cerrado. |
| `createSelectControls` | `tools/e2e/tests/support/doc111-importacion-carpetas.cjs:296` | query: snapshotNombre conserva hash HEX y exige vínculo de auditoría. |
| `safeNameFailureCode` | `tools/e2e/tests/support/doc130-correccion-nombre.cjs:81` | error: clasificación cerrada DOC130 para conservar categoría del comprobador sin mensajes privados. |

Huella agregada LF del soporte verificado: `2a714722f21abe550be38e00dea22ea527fd0983d98f9a685e1cbef1223547a1`. Resumen por archivo y log conservados en `e2e-reuso-resultado.json`, excluido de Git.
