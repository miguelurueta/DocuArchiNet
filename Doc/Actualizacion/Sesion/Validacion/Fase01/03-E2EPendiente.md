# DOC-137 — alcance y estado de validación

El usuario autorizó el laboratorio IIS local con YADIRA.DUQUE-ABO para lectura y logout. La ejecución del 2026-12-25 finalizó; [acta real](06-E2EIISLocal.md). Sitio/pool propios detenidos y runtime principal conservado. Base real: http://localhost:8140/GestionDocumental-Docuarchi.net/.

| Escenario | Evidencia actual | Criterio restante |
|---|---|---|
| E01 | PASS: 35 minutos reales, PDF nativo y cinco filas/criterios conservados al regresar; configuración InProc 10 min / Forms 30 min | [Resultado y límites](18-SesionProlongada35m-20261226.md); no acredita suspensión del equipo o reciclado de IIS |
| E02 | PASS: corrida separada con 65000 ms en segundo plano y modal SII productivo, ResolveCapabilities/QueryItems reales sin Error | No acredita horas en el portal externo; [resultado y límites](20-RetornoConsultaSII-20261226.md) |
| E03 | Logout real, eliminación de ticket y rechazo 401 con significado/referencia antes del siguiente heartbeat | Recorrido completo del importador ante pérdida de respuesta no ejecutado |
| E04 | PASS en contexto IIS autenticado: 403/503 inyectados en navegador y Chromium offline, recuperación real sin logout falso | No simula caída real de IIS/ACL del servidor; [alcance y resultados](11-PDFYTransporte-20261226.md) |
| E05 | PASS IIS: cierre real del principal vuelve inaccesibles sus contextos hijos; la consulta conserva PDF/criterios y renueva | No afirma recarga de consulta sin opener ni negocio ajeno al recorrido |
| E06 | PASS: intención de 5251 recuperada tras perder la primera respuesta Get; referencia retirada, snapshots estables y cero Create/Execute | Referencia inicial controlada sobre intención existente; no nueva ejecución interrumpida. [Resultado](26-Recuperacion5251Verificada-20261226.md) |
| E07 | 12/12 autenticados PASS: consultas, selección, detalle, TIF y PDF reales, ambas exportaciones, móvil/sesión | Acceso público NO APLICA por confirmación del usuario; aceptación manual aprobada. [PDF confirmado y diagnóstico corregido](11-PDFYTransporte-20261226.md) |
| E08 | PASS IIS: todos los contenedores cerrados, 65 s sin renovaciones ni logout; control 200 hasta logout explícito y luego 401 | [Evidencia 6/6 y límites](16-CicloVentanasIIS-20261226.md); sin abrir formularios de negocio de respuesta |
| E09 | 2 responsables, sin heartbeat de iframe; 23 muestras IIS y tiempos medidos | Espera bajo importación larga no se infiere de medición en reposo |

Reutilizados LOGIN_SELECTORS del helper authenticated-workflow-session.cjs y los contratos/guardas del runner DOC-135. La confirmación final abrió el contenedor por su ruta nativa y el campo de opción ya existente; no acredita clic completo del menú que tuvo timeout. No se usaron ventanas/fixtures mutables consumidas de DOC-133/135/136 ni contraseñas/cookies persistidas. Hubo reintentos del arnés y se conservan sus contadores y fallos separados.

La autorización de lectura no habilita provisión, importación, reparación o reejecución mutable de E06. Antes de esa prueba hace falta concretar sus datos/efectos y su autorización. No marcar manual_qa, archivar o cerrar Jira por la confirmación breve.

Actualización 2026-12-26: las dos corridas adicionales cerraron sesión correctamente; no amplían el alcance mutable de E06. [Resultados visibles y limitaciones](09-E2EVisual-20261226.md).

Actualización de auditoría: 5.1 completada con fallo de conversión previo a SQL, Finally real de logout en IIS, Clear/Abandon y 401 posterior. [Evidencia y límites](13-LogoutAuditoriaYRespuesta-20261226.md). Estado actual: 30/34 tareas verificadas; manual_qa pendiente.

Corrección de alcance solicitada por el usuario: la prueba 7.4 es de ciclo de ventanas, no de negocio de respuesta de radicación. Se retiró la solicitud de tarea y de autorización sobre ra_respuesta_radicado. No se ejecutó esa apertura ni se cambió la tabla. [Plan corregido](15-EjecucionPendiente-35mYRespuesta.md). El avance permanece 30/34.

Corte de ciclo de ventanas: 7.4 completada, 6/6 PASS en la confirmación final. [Resultado y primer intento conservado](16-CicloVentanasIIS-20261226.md). Avance actual: 31/34; sólo 7.2, 7.6 y 7.7 permanecen pendientes, además de aceptación manual.

Corte de sesión prolongada: 2100009 ms reales, estado/documento conservados, logout y 401 final. 7.2 conserva pendiente abrir la consulta SII al regresar (E02); E01 y retorno local verificados. [Evidencia](18-SesionProlongada35m-20261226.md). Avance actual: 31/34; quedan 7.2 (parte E02), 7.6, 7.7 y aceptación manual.

Corte E02: PASS de E02. Ver 20-RetornoConsultaSII-20261226.md. Avance 32/34; pendientes 7.6, 7.7 y aceptación manual.

Actualización E06: ejecución autónoma real detenida por evidencia no confirmada del documento 5250 (DOCUMENT_PHYSICAL_RESOURCE_MISSING), con primera respuesta Get perdida y segunda lectura segura. Sin Create/Execute. Se observó además undefined en el resultado visual. El contexto ya fue preparado automáticamente; ya no es el único impedimento. [Resultado y límites](24-E2EAutonomaRecuperacion220615-20261226.md). 7.6 permanece pendiente; 32/34.

Aclaración del usuario: eliminó el sello 5250; el código de recurso ausente es esperado y no prueba una regresión de almacenamiento. El fallo visual undefined sigue pendiente. No se cambia el resultado original ni el avance 32/34.

Corte actual: recuperación de 5251 aprobada, 7.6 completada. 33/34; sólo queda acceso público aplicable en 7.7 y aceptación manual.

Revisión pública: 17 archivos/dependencias inspeccionados sin incorporación del nuevo componente; sólo evidencia estática, sin E2E anónima. Falta confirmar aplicabilidad o proporcionar la URL pública local configurada. Ver 28-LimiteConsultaPublica-20261226.md. El avance sigue en 33/34.

## Prueba manual aportada por el usuario (2026-12-26)

Revisada la grabación de 97,067 segundos: preparación SII sobre tarea 220615, PDF de constancia, consulta Mercantil por igualdad y PDF 9062/9063 visibles. El cierre inmediato del modal está contemplado en el camino de éxito/proyección del código; el video no permite confirmar el DTO ni un nuevo ID persistido. Sin aviso de sesión en las muestras revisadas. Evidencia manual parcial, sin declarar caducidad/recuperación ni aprobación global. Ver 30-AceptacionManualVideo-20261226.md / 31-AceptacionManualVideoResumen.json. Continúan 33/34, acceso público aplicable en 7.7 y manual_qa global pendientes. Sin cambios de producto o datos.

## Aceptación manual confirmada por el usuario

El usuario respondió «todos fueron correctos» a la solicitud de aprobación de Workflow, importación SII y consulta documental. Se registra manual_qa PASS sobre los recorridos probados, con la grabación y las E2E previas como evidencia. No se repiten pruebas ni se modifica producto. Ver 30-AceptacionManualVideo-20261226.md / 31-AceptacionManualVideoResumen.json. Continúan 33/34: 7.7 conserva pendiente únicamente confirmar aplicabilidad/probar acceso público; esa confirmación no se infiere de la aprobación general. No se cierra ni archiva Jira.

## Corte final de alcance y aceptación

El usuario confirmó «todos fueron correctos» para los recorridos manuales y después precisó «no aplica por ahora consulta publica». Se registra acceso público NO APLICA únicamente para esta entrega, sin declarar una E2E pública ejecutada ni retirar ese módulo del producto. 7.7 completada con la regresión autenticada 12/12 ya acreditada y la exclusión explícita del recorrido público. **34/34 tareas completas; manual_qa aprobado.** Sin nuevas pruebas, cambios de aplicación, SQL, instalación o despliegue. Jira no se cierra ni se archiva automáticamente. Ver 32-CierreValidacionAlcance.md.
