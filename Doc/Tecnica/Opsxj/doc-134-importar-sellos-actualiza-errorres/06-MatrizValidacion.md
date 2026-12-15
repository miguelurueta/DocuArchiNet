# Matriz rigurosa de regresión, integración y aceptación DOC-134

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Niveles y matriz

| Nivel | Qué debe ejecutar | Qué no acredita ese nivel | Criterio de salida |
| --- | --- | --- | --- |
| U: comportamiento | Clasificador/cliente VB.NET realmente compilados con dependencias simuladas; módulos JS productivos | Regex sobre fuentes no prueba semántica ni retry | Casos de contrato y negativos completos;0FAIL/0 skip |
| I: integración | ASMX/DTO/servicios/client HTTP productivos frente a stub SII; fallos controlados de recorder y sink | Inyectar solo un DTO final no prueba la cadena | Código original/mensajes/correlación/retry/contadores y deadline comprobados |
| B: navegador local | Chromium con assets productivos, clic normal, DOM y handlers | page.route de ASMX no demuestra token de backend | Mensaje/acción correctos, contexto vigente y ausencia de filas antiguas |
| E: E2E completa | Navegador->WebForms/ASMX->clienteHTTP->stub controlado en ambiente aislado autorizado | Video anterior o tests de registro del runner no son una E2E de la corrección | Diez escenarios ejecutados con evidencias por caso |
| A: aceptación real | Smoke de lectura con referencia con sellos y sin resultados; cuentas/ambiente autorizados | Un caso en Insomnia no prueba la UI publicada | Mensajes, contexto y controlesSELECT antes/después correctos |
| R: regresión | Suite completa afectada, verificador frontend y DOC-83, más capas de almacenamiento/preview/ENLASE | Un subconjunto verde no sustituye la suite |0FAIL/0 skip y B-01 resuelto por evidencia revisable |

### Contrato de pruebas de comportamiento

Los fixtures son sintéticos y las aserciones verifican salidas y efectos, no copian la implementación. Cada caso tiene id, entrada, contexto, resultado/código/mensaje esperado, secuencia HTTP esperada y contadores de efectos. Cubrir código/mensaje/propiedad ausentes; inscripciones null/objeto/string; mensaje conocido con array no vacío; mayúsculas/espacios inocuos;9999 desconocido;0000conmensaje contradictorio;0/1/varias inscripciones;0/1/2sellos505; soportes518/519; formato no soportado y JSON malformado.

Retry cubre9998->0000confilas/vacío;9998->9998;9998->renovación fallida;token inicial inválido;otro9999;cancelación antes/entre llamadas;deadline agotado. En todos se comprueban secuencia, máximo2 tokens/2 consultas y cero efectos. Una respuesta vacía no se reintenta. El presupuesto no se reinicia al renovar.

Contexto cubre A->B con éxito/vacío/error, reconsulta de A, cerrar/reabrir, cambios proveedor/capacidad, callback exitoso/fallido tardío y referencias a handlers antiguos. Verificar contador, recibo, texto, fila, catálogo, selección, preparación, preview, estado de botones y cero llamadas de handlers invalidados. La lista externa de documentos almacenados no cambia.

Seguridad/diagnóstico cubre HTML, scripts, rutas, conexiones, tokens y URLs firmadas sintéticos; comprobar ausencia en DOM/evidencias/logs. Fallo SQL/sink no altera éxito/error/empty ni causa retry. Comparar código SII original, causa interna, correlación y resultado agregado tras recuperación.

### Matriz de E2E obligatoria

| ID | Recorrido | Aserciones |
| --- | --- | --- |
| SII-DIAG-E2E-01 | Abrir consulta con `0000` y varias inscripciones | Lista visible completa de sellos `505`; soportes `518`/`519` excluidos; tarea y recibo correctos. |
| SII-DIAG-E2E-02 | Abrir consulta con el `9999` conocido sin resultados | Aviso informativo específico, lista vacía, sin código técnico como explicación principal ni controles habilitados para importar. |
| SII-DIAG-E2E-03 | Abrir consulta con `0000` y array vacío | Estado vacío informativo y contexto actualizado; cero preparación o ejecución. |
| SII-DIAG-E2E-04 | Primer `9998`, renovación y consulta exitosa | El usuario llega al listado; stub confirma exactamente dos tokens y dos consultas; ningún endpoint de ejecución invocado. |
| SII-DIAG-E2E-05 | `9998` repetido o renovación fallida | Fin acotado, mensaje comprensible y referencia visible; cero tercer intento y cero ciclo de reconsulta automática. |
| SII-DIAG-E2E-06 | Otro `9999`, acceso rechazado, timeout o respuesta inválida | Cada variante tiene explicación y acción apropiadas; no se convierte en ausencia de inscripciones; no expone respuestas crudas. |
| SII-DIAG-E2E-07 | Inscripción sin sello o con sellos ambiguos | Aviso funcional de falta/ambigüedad; no aparece una selección arbitraria o un documento importado. |
| SII-DIAG-E2E-08 | Reproducir la grabación: A con tres sellos, cerrar, abrir B y fallar; repetir con B vacía, respuesta tardía de A y reconsulta fallida de la misma tarea | Desde el inicio de cada consulta desaparecen las tres filas y su contador; no se conserva el recibo de A ni una selección/preparación/preview anterior. No hay botones de filas antiguas operables; handlers invalidados tampoco hacen llamadas de preview, preflight o creación de intención. |
| SII-DIAG-E2E-09 | Consulta con falla controlada de telemetría | El resultado funcional se conserva; diagnóstico alternativo verificable por correlación; no se repite HTTP ni se ejecutan mutaciones de negocio. |
| SII-DIAG-E2E-10 | Abrir y cerrar el modal compartido de ENLASE | Continúan su contexto, estados y acciones correctos; sin heredar clasificación de sellos ni disparar importación/asignación. |

El caso08 debe incluir respuestas tardías de A, reconsulta fallida de la misma tarea y handlers conservados, con capturas antes/durante/después. El stub registra contadores por operación, nunca tokens ni cuerpos sensibles. Las variantes negativas se fuerzan solo en ambiente aislado autorizado; no se provoca indisponibilidad o fallasSQL en producción.

## Comandos y evidencia de regresión

- Suite completa: tools/validation/Verify-ImportarServicioWebModern.ps1; selecciona tests/importar-servicio-web-*.test.cjs. En la baseline se usó node --test con esa misma selección de126 archivos.
- Frontend: tools/validation/Verify-ImportarServicioWebFrontend.ps1.
- Vecinos y políticaE2E: npm.cmd --prefix tools/e2e run test:doc83:regression. Sus pruebas de registro/política no se reportan como E2E real.
- Unitarios/integración nuevos: tests/importar-servicio-web-query-diagnostics.behavior.test.cjs y tests/importar-servicio-web-query-diagnostics-ui.test.cjs, con harness compilado y fixtures documentados en design.
- E2E: registrar comando/perfil DOC-134 en plataforma run-workflow-e2e-platform.cjs y ejecutar doc134-sii-query-diagnostics.spec.cjs mediante Playwright existente. Documentar el comando exacto que se implemente, sin inventar que ya existe.
- Build: MSBuild del proyecto .NET Framework 4.6.1 y paquete de publicación aislado bajo.tmp; validar Compile/Content y assets versionados. No publicar pruebas ni staging.

Cada corrida guarda SHA, fechaUTC, nivel, comando, conteos PASS/FAIL/skip, IDs de casos, capturas saneadas y contadores. Una captura por sí sola no acredita secuencia HTTP ni ausencia de escrituras. La salida detallada privada queda en ubicaciones excluidas; el resumen versionado no contiene secretos.

## Baseline y bloqueos

B-01 RESUELTO por procedencia y corrección estricta de expectativas (detalle05). Referencia histórica: baseline 2026-12-15 12:32 UTC, SHA928e794ca58e2149a16f4ecfa9303bae341286b4;126 archivos;534 pruebas;530 PASS/4 FAIL/0 skip. Fallos y hashes en05-PruebasEvidencia.md. Investigar procedencia y resolver expectativa o defecto demostrado de forma trazada antes de aceptar la regresión. No omitir casos, actualizar constantes sin evidencia, ni modificar ClassAlmacenamiento por este ticket.

B-02 parcialmente resuelto: ambiente, cuenta, recursos de sellos y laboratorio controlado autorizados y ejecutados. Solo falta un recurso ENLASE válido para el recorrido10 positivo y su alcance. Conservar ese recorrido BLOQUEADO y las evidencias ya comprobadas de I/E01..09/A, sin reutilizar el perfil histórico220587 como autorización.

## Estado de implementación local

| Nivel | Estado | Evidencia |
| --- | --- | --- |
| U | PASS |101 aserciones .NET;10 pruebas JS de estado/adaptación/plataforma; fixtures sintéticos |
| I parcial | PASS | HTTP productivo loopback con secuencia de cuatro llamadas; ASMX compilado y contrato de fallo/entrada inválida |
| I sellos completo | PASS | Cadena autenticada IIS→ASMX→cliente/transporte productivos→stub; códigos/mensajes/conteos y controles comprobados;08 |
| B | PASS |18 recorridos Chromium, markup/scripts productivos, capturas sintéticas; DTO ASMX simulado |
| E01..09 | PASS |18 variantes completas IIS, primera corrida;08 |
| E10b rechazo | PASS tras corregir test | Rechazo en ResolveCapabilities, cero QueryItems/proveedor; primera falla conservada;08 |
| E10 positivo | BLOQUEADO B-02 | Falta tarea/cuenta ENLASE válida; el rechazo no sustituye abrir/cerrar en contexto permitido |
| A con/sin sellos | PASS | Tres consultas reales; dos con3 filas y una vacía;18/18 controles iguales por consulta; detalle07 |
| R | PASS |549/549 oficial;28/28 frontend;191/191 DOC-83;0fallos/0omisiones; no sumar por superposición |
| Build/publicación | PASS | Debug/Release y FileSystem aislado; Compile/assets/binario y exclusiones verificados |

Los IDs01..09 tienen sus variantes ejecutadas en IIS. La primera corrida controlada dio18PASS/1FAIL/0skip; solo se repitió el rechazo10b tras corregir una espera del test, con1PASS/0FAIL/0skip. El caso10 positivo sigue BLOQUEADO. Detalle de capturas, controles y límites en08. No se convierte la suma de ambas corridas en una única corrida sin fallos ni en aceptación integral01..10.

## Criterios de salida

La revisión de refinamiento puede aprobar el plan con bloqueos documentados. La implementación no se considera aceptada hasta cumplir U/I/B/E/A/R, build/publicación y documentación por SHA;0FAIL/0 skip, sin escenarios ignorados. La matriz debe marcar cada variante PASS/FAIL/BLOQUEADO; no aceptar un agregado verde que oculte un caso. Los controles del ambiente son SELECT y prueban que tarea/documentos/expedientes/auditoría no cambiaron; nuevos intentos de telemetría se contabilizan aparte. Ante un fallo, conservar la primera evidencia y explicar cualquier repetición, sin ocultar flakiness con retries del runner.

Producto instalado:f71b164a5bad0427be72ba1e8fedfd288ab3184d. Fuente de producto del laboratorio7787ef65; ajustes del arnés y evidencia08. Estado:30/34 tareas; integración6.4 completa y aceptación integral pendiente de ENLASE positivo.

## Actualización de B-02 y publicación local

Ambiente real localizado:https://localhost/GestorIA/, carpeta C:\inetpub\GestorIA. Cuenta indicada por el usuario verificada mediante ingreso manual y servicios oficiales de identidad/contexto; tareas220607/220610 localizadas en su bandeja. La publicación de cinco archivos fue autorizada y aplicada;18 controlesSELECT iguales antes/después y ASMX real con entrada inválida PASS. Después del nuevo ingreso manual se ejecutó el smoke real completo con resultados correctos; detalle07.

B-02 permanece solo por el recurso ENLASE positivo. El laboratorio fue autorizado, ejecutado y retirado; ambos recursos volvieron a estado1/usuario219. Los cinco archivos de GestorIA siguen íntegros. Task7.4 conserva su pendiente por el alcance de ese recorrido restante. La navegación legítima retoma/cierra tareas y modifica estado/fecha; no se incluye en la afirmación de consultas sin efectos. La comparación global16/18 del smoke se conserva en07; los22 pares de controles del laboratorio suman396 comparaciones iguales, detalle08.
