# DOC-133: preparación del laboratorio con paquetes explícitos

Fecha: 2026-12-11, America/Bogota. Continuación del corte52. Se revisan las seis tareas pendientes y se corrige la preparación local necesaria antes de la integración real de 14.3. **74/80**, sin tareas adicionales cerradas, nueva instalación ni ejecución de negocio.

## Hallazgos y corrección acotada

`prepare-doc133-laboratory.ps1` copiaba siempre dependencias de `.tmp/doc133-causal-build` y la variante `.tmp/doc133-compatible-return-final`, aunque ya existe una entrega posterior instalada. `doc133-laboratory-runtime.cjs.prepare` también seleccionaba implícitamente ese candidato antiguo. Esas rutas históricas no representan una selección actual verificable.

El preparador ahora exige `CandidateRoot`, `CompatibleRoot` y `ReaderProof`. Antes de crear el directorio del sitio o copiar contenidos, comprueba que las compilaciones estén dentro de `.tmp`, sin enlaces/junctions en sus ancestros, binarios o carpeta bin, con DLL/PDB presentes y ambas DLL ligadas a una prueba válida de los cinco lectores. Registra las entradas verificadas en `preparation-inputs.json`, local y excluido de Git.

El módulo compartido exige también `prepare(manifestFile, readerProofFile, {candidateRoot})`: no hay selección implícita de una compilación antigua. Su nueva comprobación `--check-preparation <candidateRoot> <compatibleRoot> <readerProofFile>` sólo lee archivos; no instala, inicia IIS, usa HTTP o abre SQL. Las ventanas históricas no se modifican ni se vuelven a preparar.

Se mantiene la validación de todos los lectores y del retorno. La preparación local no concede autorización ejecutiva, ni acredita que una prueba se haya realizado. El paquete activo de corte52 permanece instalado y no fue recompilado o sustituido.

## Evidencia local

La comprobación de las entradas actuales termina **PREPARATION_INPUTS_VERIFIED**, cinco protocolos:

| Elemento seleccionado | SHA256 DLL |
|---|---|
| Candidato de `.tmp/doc133-character-review-build-01fec9d4b3084b068d39db9af2761be2` | `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |
| Retorno de `.tmp/doc133-delivery-return-2b7f044d` | `5fcea07e56324d6ad0301738a05fef50a1a1686640bcca5992018c8412844c21` |

Se lee, sin modificar, la prueba v4 de la ventana consumida536c3395; se usa como evidencia de lectores por hash, no como autorización o ventana nueva. El informe queda en `.tmp/doc133-laboratory-current-inputs-check.json`.

`tests/doc133-laboratory-preparation.test.cjs`: **7 pruebas nuevas PASS**. Comprueban selección explícita, carpeta fuera de `.tmp`, DLL/PDB incompletas, prueba v3 insuficiente, bytes alterados, junction, rechazo PowerShell antes de crear el sitio, ausencia de efectos ante selección faltante y preparación de seis archivos con cinco protocolos sin activar. Los escenarios se agrupan en siete pruebas; no son casos MySQL reales.

`node --test tests/doc133-laboratory-preparation.test.cjs tests/doc133-laboratory.test.cjs tests/doc133-cierre-lote-return.test.cjs`: **13 PASS**, sin omisiones. Parser PowerShell y sintaxis Node PASS. Sólo se crean fixtures propias bajo `.tmp`; sin cambios de ACL, mantenimiento real, IIS, HTTP o SQL.

La primera corrida incluyó `doc133-return-readers.test.cjs` y falló: suponía que `bin` activo carecía del lector PREPARADO. Tras corte52, esa premisa es falsa. Se conserva el resultado histórico fallido y se corrige la selección de la prueba: exige `DOC133_READER_PREVIOUS`, `DOC133_READER_CANDIDATE` y `DOC133_RETURN_BUILD`, todos aislados y explícitos. Sin esas entradas se declara omitida con el motivo, como las otras sondas de DLL; no infiere incompatibilidad del runtime.

La repetición explícita usa la DLL histórica custodiada en `.tmp/doc133-main-package-fe9f126d3278b21bd840d26df09dd277/original/bin/GestionDocumental-Docuarchi.net.dll`, candidato y retorno actuales: **PASS**, sin omisiones. Conserva los rechazos del downgrade sin lector, del estado durable desconocido y de cambios externos; acredita lectura de los dos protocolos originales y retención de historia sintética. No se atribuyen cinco lectores a esa sonda parcial. La huella de la DLL activa se comprueba antes y después. El log nativo y resultado permanecen en `.tmp/doc133-readers-…`.

Las corridas se solapan; no sumar sus totales como pruebas únicas. La calificación previa de cinco lectores sobre DLL completas sigue documentada en corte51.

## Alcance que falta para 14.3

El arnés real actual `RunDoc133PreparedRepositoryIntegration` y el puente `invoke-doc133-laboratory-native.ps1` cubren PREPARADO, sus cinco rollbacks y concurrencia. No cubren `PersistirRestauracionDocumento`. La suite de restauración usa SQL/catálogos/transacciones dobles y guardas NTFS reales; tampoco satisface 14.3. No se debe ejecutar el recorrido antiguo y declarar aprobada la reparación.

La prueba de 14.3 debe ligar la fixture nueva, cuenta, origen RA/DA y esquema autorizados al paquete actual y conservar evidencia de:

| Caso real requerido | Comprobación |
|---|---|
| Reparación y rollback | Fallos por escritura textual, confirmación, auditoría y consolidación revierten texto, revisiones y eventos en la misma transacción |
| Charset y comparación | Unicode representable, NULL/espacios y CAS binario; rechazo previo de valores no representables, sin normalización |
| Carrera de dos competidores | Un ganador; el perdedor no agrega escritura ni auditoría duplicada |
| Original y documento existente | Guardas NTFS vigentes hasta commit; mismos IDs, bytes, hash y relaciones, cero llamadas al escritor durante reparación |
| Acuse perdido | Consulta de resultado durable sin repetir el efecto |

Antes de preparar esa fixture falta confirmar el laboratorio MySQL/NTFS y la cuenta de prueba. Las referencias históricas LOCAL/141/empresa2/nivel7 no son una autorización nueva ni prueba de que exista una base desechable separada. No se ha creado una nueva ventana, sitio, pool, plan, lote, documento o reserva.

14.4 añade el recorrido IIS autenticado de tres archivos; 8.6/15.4 conservan la revalidación y el alcance propio para casos históricos; 16.7 conserva su E2E de cierre; 15.3 exige evidencia integral ligada a la entrega. Ninguna se cierra con esta preparación.
