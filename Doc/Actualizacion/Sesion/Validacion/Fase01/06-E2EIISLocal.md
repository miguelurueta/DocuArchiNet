# DOC-137 — Validación autenticada en IIS local

Fecha: 2026-12-25. Cuenta autorizada por el usuario: YADIRA.DUQUE-ABO, módulo WORKFLOW REGISTRO. Ambiente: DOC137SessionLab, http://localhost:8140/GestionDocumental-Docuarchi.net/. Lectura y logout; sin importaciones, cambios de tareas ni SQL manual. Login/auditoría normales de acceso sí forman parte del recorrido autorizado.

## Resultados observados

- Sesión mantenida durante **610008 ms (10 min 10 s)** con timeout InProc efectivo de 10 minutos. Se observaron **23 respuestas HTTP 200 / active:true**: 11 de principal, 12 de consulta independiente. Ninguna renovación provino del iframe Docuarchi.
- Después de cerrar el principal, la consulta independiente permaneció abierta y renovó su sesión. No se probó recargar el contenedor cuando ya no existe opener ni se declara autonomía para acciones legacy que lo requieren.
- Logout ASMX confirmado con YES. Se observó sólo como booleano la instrucción de eliminación del ticket Forms; no se guardó su valor ni ninguna cookie.
- Antes del siguiente heartbeat, ResolveCapabilities respondió HTTP 401 con SESSION_AUTHENTICATION_REQUIRED, Significado y referencia doc137-post-logout. El heartbeat posterior respondió HTTP 401 / active:false. No se invocó Execute ni se creó intención. El aviso de esta prueba se activó por logout explícito; el aviso disparado por fetch 401 del importador se acredita además con pruebas de cliente, no como una importación SII real.
- La confirmación visual posterior terminó **PASS, 18/18 comprobaciones**: consulta exacta MATRÍCULA 510323 en MERCANTIL, **5 filas en estado ready**, conservación de la lista, independencia del contenedor y logout/401 correctos. Su observación visual fue de 30 s; no se presenta como lectura visual de documentos durante diez minutos.
- IIS W3C confirmó 23 heartbeats exitosos del intervalo largo: mínimo **1 ms**, promedio **13,74 ms**, p95 **6 ms**, máximo **278 ms**. Es duración HTTP total; no aisla espera de Session, SQL o cola ni reproduce una importación larga concurrente.

## Incidencias del arnés conservadas

La preparación inicial usó la aplicación en / y encontró la restricción legacy de rutas relativas superiores. Se instaló dentro del mismo sitio propio con la ruta virtual original /GestionDocumental-Docuarchi.net, sin modificar masters ni código para eludirla. El selector contenía dos módulos con Workflow; se utilizó el valor exacto WORKFLOW REGISTRO.

Hubo cuatro accesos autenticados: dos intentos detenidos, una medición de sesión correcta con limitación visual y la confirmación final PASS. El primero se detuvo por el estado de consulta; no confirmó logout antes de cerrar navegador. El segundo encontró un timeout al automatizar el menú y sí confirmó logout de limpieza. No se borran ni se presentan como pruebas aprobadas. El pool propio fue detenido al finalizar, eliminando cualquier estado InProc restante sólo de ese laboratorio.

La medición larga devolvió Ready desde el servidor, pero el arnés bloqueaba los CDN de Bootstrap Table y la UI mostró que no podía cargar la tabla. Se corroboró la dependencia en el ASPX y con una comprobación anónima de assets. En la confirmación breve se permitieron únicamente GET de los assets CDN declarados por la aplicación y sus fuentes; la tabla mostró cinco documentos sin cambios en BootstrapTable compartido, CSS o framework.

Tiempo autenticado acumulado de los cuatro intentos: **793.469 s** (aprox. 13 min 13 s). Los contadores de HTTP fueron por corrida: 354, 149, 276, 273; total capturado 1052, más dos verificaciones finales de heartbeat que usaron el contexto de petición. La preparación había propuesto un solo acceso/500 peticiones: los reintentos del arnés no se ocultan como una única corrida ni como 500 peticiones totales. Cada corrida permaneció por debajo de 500.

## Corrección de contexto incluida en DOC-137

La revisión detectó que GAB_QUERY_SESSION_EXPIRED también identifica falta de identidad/grupo Docuarchi, aunque la sesión Workflow siga vigente. Un DTO HTTP 200 con ese código ahora fuerza check(true) en el responsable: active:true conserva la sesión; 401 la finaliza. HTTP 401 real o SESSION_AUTHENTICATION_REQUIRED siguen avisando directamente. Dos pruebas nuevas cubren ambos casos; no se cambió GabineteQueryAuthorizationAdapter ni los handlers protegidos. Este hallazgo no se presenta como la causa del fallo visual de Bootstrap Table.

## Evidencia y límites

[Resumen estructurado](07-E2EResumen.json), [métricas W3C](08-MetricasHeartbeat.json), [flujo técnico](02-FlujoTecnico.txt). Logs y capturas originales permanecen en C:/Users/maum_/source/repos/.tmp/doc137-live-session*, junto con la copia del runner ejecutado; las imágenes de datos no se incorporan a Git.

Regresión local actual: **659/659 PASS**. Fixture de sesión: **100 aserciones PASS**. Regresión compilada de criterios/diagnóstico SII: **177 aserciones PASS**; una expectativa antigua FORBIDDEN se actualizó al rechazo específico de autenticación, añadiendo trazabilidad e intención. El candidato VB se compiló en salida aislada; DLL SHA256 cda0e72fb88e0fa4e2399c8f15760782aae481b50af0f278fc7c465769cbff69. Las cinco superficies protegidas siguen coincidiendo con su línea base.

Se detuvo únicamente el sitio/pool de laboratorio. La aplicación principal conserva su DLL original y no se desplegó en producción. La sesión real de varias horas, Forms renovándose más allá de su timeout de 30 minutos, los visores PDF/TIF completos, la ventana de respuesta con tarea seleccionada, fallos hospedados 403/503/red, el logout con fallo de auditoría y la recuperación de una intención incierta no se acreditan por este ensayo. La aceptación manual corresponde al usuario. DOC-137 continúa abierto.
