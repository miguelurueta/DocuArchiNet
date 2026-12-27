# DOC-137 — Revisión final previa al archivo

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Revisión sobre HEAD 02ff1ca1a83c9c80416c57f8865510345cff80bb; los cambios de este corte son documentales.

| Dimensión | Resultado |
|---|---|
| Completitud | 34/34 tareas, 14 requisitos y 31 escenarios inventariados |
| Corrección | Requisitos mapeados a código y pruebas; evidencias por capa y límites conservados |
| Coherencia | Ciclo por contenedor, gates existentes y almacenamiento preservados; diagrama actualizado al adaptador final |

## Correspondencia comprobada

| Requisitos | Implementación / comprobación |
|---|---|
| RQ-01/02 | SessionContinuityService.IsActive, refresh_session.ProcessRequest, firmas legacy y fixtures compiladas |
| RQ-03/04 | session-workflow.js: intervalo 60000, inFlight, regreso/bfcache y separación 401/403/503; session-continuity-client.test.cjs |
| RQ-05 | Registro en cuatro hosts, delegación de iframes; session-continuity-hosts.test.cjs y ciclo real IIS 6/6 |
| RQ-06/07 y Operación después de la última renovación | TryBuildImportContext rechaza antes de composición; API/adaptador preservan diagnóstico; pruebas compiladas/import y 401 real |
| RQ-08 | SignOut en Finally, Clear/Abandon y Forms; pruebas de logout/auditoría y aviso entre ventanas |
| RQ-09 | intent-client.readPending, GetImportIntent y progressAdapter; tres casos DOM y recuperación real de referencia existente 26/26 |
| RQ-10 | Cuatro fuentes/configuración protegidas sin cambios y runtime observado sin modificar; política efectiva y tráfico medidos, sin nueva consulta SQL del heartbeat |
| RQ-11 | Evidencia aislada, compilada y autenticada separada; aceptación manual explícita y público fuera de alcance por el usuario |
| RQ-12 | Reversión por archivos y contrato DOC-138 documentados; no implementación automática de fase 2 |
| Ciclo real de contenedores | Pruebas de hosts, ventana dependiente controlada y ciclo real IIS; sin ampliar negocio de respuesta |

## Correcciones documentales de esta revisión

El resumen técnico y la matriz de pruebas conservaban el corte antiguo de 28/34. Se actualizan al resultado final, sin alterar informes históricos. El flujo de texto aún nombraba reconciliation.adapt en la reapertura; ahora refleja progressAdapter.adapt y ambos terminales Completada/Completado realmente implementados.

No hay cambios de producto/tests desde adb1dfa8, último commit de implementación probado. Cuatro fuentes/configuración protegidas coinciden con la línea base de recuperación. La DLL principal observada al iniciar esta revisión tiene SHA256 9cc7cfae9fa793664644683a984cda428c4f1de5c9a22b17907584d96a56ddbd, diferente de la línea base histórica a11c01aa y de la candidata aislada c52b413e. Se registra esta diferencia sin atribuir su autoría ni restaurar/recompilar la DLL; las E2E históricas siguen identificando su candidata real y el video por sí solo no acredita una versión instalada. Las pruebas no se vuelven a ejecutar para cambios documentales. El [corte final](../../../Actualizacion/Sesion/Validacion/Fase01/32-CierreValidacionAlcance.md) reúne las evidencias originales.

## Límites y preparación de entrega

Sin hallazgos críticos nuevos en el alcance revisado. Permanecen los límites explícitos de los ensayos: pérdida controlada de Get sobre intención existente, no una nueva importación interrumpida; sesión real de 35 minutos, no varias horas en el portal externo; fallo de auditoría por conversión, no caída SQL. No son pruebas pendientes del alcance aceptado ni autorizan a extrapolar resultados.

El delta de especificación añade 14 requisitos y 31 escenarios a una capacidad nueva; la especificación principal aún no existe en este corte. Sincronización/archivo/PR se ejecutan sólo tras resolver la elección solicitada al usuario. No se afirma publicación, fusión, despliegue o cierre Jira.

La primera validación formal detectó 15 etiquetas de identidad ausentes: los cinco documentos tenían ticket/cambio/clasificación en una frase. Se ajustan a las tres etiquetas literales exigidas por el contrato sin cambiar sus valores ni el contenido técnico. El primer FAIL se conserva en la bitácora local; no se cambia el validador ni se omite esa comprobación.
