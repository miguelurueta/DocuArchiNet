# DOC130: continuación de los casos pendientes del lote64

Resultado posterior: [lote64 completado, documento19272 verificado por IDs](doc130-resultado-real-lote64-20261130.md). Se conserva a continuación la preparación previa199/199; validación final del soporte202/202 y guion original STOPPED por timeout del almacenamiento, sin retry.

El usuario indicó «continua» después del diagnóstico y ajuste del timeout. Se conserva la autorización anterior de cuenta141/empresa2 en IIS local y se prepara una ventana nueva para los casos que no llegaron a ejecutarse: una corrección restante, acuse perdido por entrega al cliente, consulta de esa clave y un almacenamiento del mismo archivo4130. No se repite la carrera detenida ni se vuelve a usar su claim/lease.

## Presupuesto y precondiciones

Ventana `2285a487eeda9bc4babdfebadc2c957b`, manifiesto versión3 en el mismo CLI/spec DOC111. Lote64/raíz87/archivo4130/expediente706/relación1130, versión2 y nombres históricos `DOC130-N02.pdf`, `DOC130-carrera-B.pdf`. Original79.pdf/677bytes/huella del fixture existente. Una sesión de la misma cuenta; nueva versión3 con nombre `DOC130-final.pdf` y un documento como máximos. Cero planes/lotes/expedientes/PDF nuevos, DDL, despliegues, carreras repetidas o retry.

Antes del primer POST exige contexto/versión publicada47, integridad EXPEDIENTE, lote EN_CURSO sin detención, recepción RECIBIDO, efecto NO_INICIADO, ausencia de intentos de almacenamiento/incorporación, identidad de expediente exacta, hash/bytes/historial intactos y tipología/índices equivalentes a las expectativas existentes. Un cambio en esos datos detiene la ventana; no materializa ni libera/reanuda recursos para hacerlos elegibles.

Reutiliza `openSession`, `createDriver`, `assertEffective`, controles SELECT DOC111/114, interceptor DOC130 ya verificado y comprobador físico DOC117. La corrección usa90s por la ventana ampliada coincidente; demás operaciones30s, siempre retry0. Tras un único POST se suprime la entrega al cliente después del checkpoint SELECT y se resuelve por consulta de la misma clave. No se reenvía la corrección. Después de la acción explícita de almacenamiento exige un solo intento confirmado y vínculo a versión3/nombre final; comprueba nombres/índices físicos por IDs.

Los controles finales exigen planes/lotes/expedientes sin incrementos y documentos como máximo+1. Conservan el primer fallo incluso si un SELECT final falla. El resultado declara continuación parcial: cero raíces nuevas, una corrección nueva, tres totales, acuse perdido y almacenamiento; carrera/roundtrip anterior/otra cuenta/recuperación permanecen false.

## Verificación local

199/199 pruebas PASS, `--check` PASS sin conexión y sintaxis de spec/consola válida. Incluye recorrido completo con driver real sobre transporte sintético, presupuesto, interrupción antes de HTTP por original/historial/contexto/identidad/valores discordantes, parada sin retry y normalizadores del CLI. Log local excluido: `.tmp/doc130-implementacion/continuacion64-local-final.log`. OpenSpec estricto PASS;31/33 y5.6/5.10 permanecen abiertos.

La consola privada de esta ventana se prepara bajo `.tmp/doc130-implementacion/continuacion64-2285a487eeda/`; autorización por la continuación expresa, nuevas huellas de fuentes y lease consumible independiente. Las contraseñas se introducen allí, sin recuperarlas de ventanas cerradas ni guardarlas. Esta preparación local todavía no acredita ejecución real de los casos pendientes. Producto/DLL sin cambios.

| Función | Ruta / ubicación | Entrada y retorno |
|---|---|---|
| `validateExistingWindow` | `tools/e2e/tests/support/doc130-name-continuation.cjs:11` | Manifiesto v3/perfil; exige contrato cerrado y referencias/historial esperados. Consumida por `validateWindow` del soporte anterior. |
| `runExistingFileWindow` | Mismo archivo, línea21 | Sesión, perfil, fixture, manifiesto, autorización, SELECT y callbacks; compone casos no ejecutados y devuelve cobertura parcial explícita. Consumida por el spec DOC111. |
| `assertEffective` | `tools/e2e/tests/support/doc111-importacion-carpetas.cjs` | Valores fijados y expectativas; reutiliza comprobación previa de tipología/índices sin crear otro validador. |
| `safeNameResult` / `safeNameReference` | `tools/e2e/scripts/run-doc111-importacion-carpetas.cjs` | Línea, modo y manifiesto; v3 solo acepta los IDs existentes, presupuesto reducido y cobertura real de continuación. |

[Parada y causa anterior](doc130-n03-lote64-timeout-20261130.md) conservadas. N01 otro propietario, N04 recuperación y N05 histórico, así como recepción completa de las respuestas de la carrera, siguen pendientes.
