# DOC-133: arnés de reparación y laboratorio offline

Fecha: 2026-12-11, America/Bogota. El usuario responde «autorizado» a preparar 14.3 en LOCAL, cuenta141/empresa2/nivel7. Esas referencias quedan confirmadas. Se implementa y compila la entrada nativa de reparación y se prepara una copia offline propia. **74/80 tareas**, sin cerrar 14.3 por preparación o pruebas con dobles.

## Preparación observada

| Elemento | Resultado |
|---|---|
| Ventana nueva | `4e55ed21b3754b40a99f3654292c73fb` |
| Estado | `PREPARED_OFFLINE_FIXTURE_REQUIRED`, sin consumo |
| Propósito | `RESTORATION_INTEGRATION`, diferente del recorrido PREPARADO |
| Carpeta local excluida | `.tmp/doc133-lab-4e55ed21b3754b40a99f3654292c73fb/` |
| Contenidos declarados copiados | 8494; sin copiar App_Data operativo |
| Candidato / retorno | `c4e8d4ba…2179` / `5fcea07e…4c21`, cinco lectores acreditados |
| Binario inicial del sitio offline | Retorno compatible; candidato preparado sin activar |
| IIS / HTTP / SQL / autenticaciones | Sin cambios / 0 / 0 / 0 |
| DLL principal instalada | Conserva SHA256 `c4e8d4ba0f5ef9d116122825b86cd8c23035c83b1363e63a520524b3208c2179` |

La carpeta site conserva configuración local excluida de Git; no se imprime su contenido. Conserva los orígenes de base configurados en LOCAL; la separación preparada es de archivos/sitio/pool. Puerto8135, sitio/pool propios y URL del manifiesto son una propuesta offline, no una instalación o disponibilidad comprobada. No se reinicia el pool principal ni se modifica ICWork.

La invocación inicial directa de PowerShell fue rechazada por la política de firma antes de crear la copia. La repetición con permiso de herramienta usa ExecutionPolicy Bypass sólo en ese proceso; no cambia la política global. La preparación termina correctamente.

Evidencias excluidas: `preparation-inputs.json`, `runtime.json`, `reader-proof.json`, `preparation-result.json`, `native/harness.json` y logs nativos. `preparation-authorization.json` registra la autorización recibida y su alcance de preparación. Las propuestas de scope y autorización ejecutiva siguen sin identidades documentales y con authorized=false. No existen `window.claim.json`, `installation.json`, `native-restoration-scope.json` ni `restoration-authorization.json` ejecutivos.

## Implementación del arnés

`tests/ImportacionCarpetasRestauracionDocumentoIntegrationTests.cs` añade `RunDoc133RestorationRepositoryIntegration`, entrada explícita del arnés Framework existente, sin endpoint web ni cambios de producto. Exige scope cerrado, contexto141/2/7, revisiones positivas, huella del ambiente y DLL, runtime propio sin enlaces y preservación de recursos antes de conectar. Relee autoridad, permisos de nivel/gabinete y metadatos nativos; la fixture debe pertenecer al plan DOC120 del run autorizado, con una raíz y dos archivos y los mismos IDs de documento/inventario.

La entrada carga la revisión/capacidad y la ruta mediante los métodos reales del repositorio. Exige al menos una diferencia textual verificable; un documento sin diferencias no acredita el ensayo de reparación. Mantiene guardas NTFS durante cada transacción, aplica `PersistirRestauracionDocumento`, `PersistirReconciliacion`, auditoría y consolidación reales, y compara huellas de filas tras cada rollback. Una carrera de dos competidores exige un ganador; dos consultas posteriores verifican el resultado durable sin volver a aplicar el efecto. Comprueba pausa, hermano e identidad física conservados.

El arnés no prepara o resetea intentos mediante SQL, no introduce diferencias mediante UPDATE de prueba, no invoca almacenamiento, no crea documentos y no limpia recursos. Necesita recibir una fixture nueva elegible, creada y registrada por el recorrido de preparación correspondiente. El resultado de una ejecución futura se limita a `PASS_REAL_RESTORATION_FIXTURE`: devuelve `fullCharsetMatrixVerified=false`, no un PASS integral de 14.3.

Presupuestos internos:15min,48 transacciones y2048 SELECT instrumentados. Este último contador incluye controles/catálogos del adaptador instrumentado; no representa todas las lecturas internas del repositorio. La ejecución futura necesita además la supervisión del conductor y su alcance de fixture; no se ejecutó en este corte.

El puente tipado admite la entrada nueva mediante Step RESTORE. Antes de resolver conexiones exige propósito de reparación, autorización ejecutiva propia ligada por SHA256 al manifiesto/scope, fixtureRunId coincidente e identidades positivas. Una autorización de preparación no habilita RESTORE. El conductor y la consola antiguos de PREPARADO rechazan este propósito antes de HTTP, entradas privadas o claim; no pueden producir un PASS de reparación ejecutando el escenario anterior.

## Verificación local

`node --test tests/doc133-restoration-integration-guards.test.cjs tests/doc133-laboratory-preparation.test.cjs tests/doc133-laboratory-native-bridge.test.cjs tests/doc133-laboratory.test.cjs tests/doc133-cierre-lote-return.test.cjs`: **18 PASS, cero omisiones**. Compila el arnés, comprueba bindings estáticos/de instancia, rechazo previo a la conexión y frontera PowerShell tipada de las tres entradas. Rechaza una autorización de preparación y una fixture ajena antes de cargar conexiones; comprueba también separación de escenarios, selección explícita y retorno de cinco lectores.

La misma prueba ejecuta los **20 casos de restauración locales existentes**, con SQL/catálogos/transacciones dobles y guardas NTFS reales. El arnés offline conserva además sus logs de guardas/regresión. Las corridas se solapan: no sumar como casos únicos ni presentar la compilación de la entrada como una ejecución MySQL real. Parser PowerShell y sintaxis Node PASS.

## Pendiente real

El siguiente paso técnico es integrar la provisión de la fixture nueva con su documento incierto y diferencias textuales acreditadas, sellar sus IDs/revisiones/origen y completar la matriz de charset/NULL/espacios/CAS en MySQL real. No adoptar como fixture recursos históricos ni fabricar causalidad o elegibilidad. El ambiente y la cuenta ya están confirmados; no hace falta volver a preguntar por esas referencias.

Hasta observar esa ejecución siguen abiertas 14.3 y las otras cinco tareas (8.6,14.4,15.3,15.4,16.7). No se acredita reparación, importación, cierre operativo, E2E autenticada o aceptación integral. La ventana536c3395 y las demás ventanas históricas permanecen consumidas.
