# DOC-137 — Logout con fallo de auditoría y guarda de respuesta

Fecha: 2026-12-26. Base de producto: 8b7abc1f. Se añadieron pruebas; no cambió la aplicación, DLL activa, configuración, almacenamiento ni esquema/datos de negocio.

## Cierre ante fallo de auditoría — PASS

La prueba opt-in crea un handler temporal únicamente en DOC137SessionLab y lo elimina al terminar. Su código fuente C# se conserva como prueba bajo tests; no se agrega como contenido o endpoint al proyecto de producto. El handler exige llamada local, puerto 8140, ruta de aplicación exacta y una petición anónima. No emite un ticket de autenticación válido ni usa contraseña/cookies de usuarios.

Con una sesión anónima desechable y el identificador DOC137_INVALID_AUDIT_ID se invoca ClassGestorSesion.Cerrar_sesion_aplicacion_web. La conversión del argumento falla antes de entrar en InicioWorkflow.update_log_sesion_usuario_workflow(Integer); no se fuerza una caída de base de datos. La prueba exige observar el rechazo de ese marcador y que el estado siga presente antes del logout.

Se invoca por reflexión el método compilado real WebFormInicioDocuarchiGestion.ImageButtonSesion_Click. Su Finally ejecuta SessionContinuityService.SignOut. IIS confirmó:

| Comprobación | Resultado |
|---|---|
| Fallo de conversión de auditoría previo al método SQL | true |
| Marcador presente antes del cierre | true |
| Session.Clear al terminar | true |
| Contenedor de Session marcado Abandon | true |
| Instrucción de eliminación del cookie Forms emitida | true |
| Petición posterior: marcador anterior | ausente |
| Petición posterior: Id_Usuario_Workflow | 0, reiniciado por Global.Session_Start |
| Petición posterior: autenticación | false |

El mismo ensayo ejecuta WebServiceInicioGestor.web_service_sesion_end real: devuelve YES y confirma Clear, Abandon y eliminación del cookie. El heartbeat final responde 401/active:false. En esta fixture se observa la instrucción de borrar el ticket; la invalidación de un ticket de usuario autenticado ya está acreditada por las corridas anteriores. No se presenta esta sesión anónima como una E2E autenticada ni como un fallo real del servidor SQL.

La fixture se eliminó y una petición posterior a su URL devolvió 404. Se conservaron cuatro intentos fallidos del arnés: dos por conversión C# Object/string del servicio VB y dos por esperar que la identidad desapareciera cuando Session_Start la reinicia en cero. No eran fallos del producto; el resultado final separado fue 1/1 PASS. No se reetiquetan los intentos anteriores.

Con esta evidencia y los cierres reales autenticados previos se completa **5.1**. Quedan **30/34 tareas verificadas**.

## Ventana de respuesta — regresión controlada, 4/4 PASS

Se ejecutó el script real js/radicacion/WebFormContendorPage.js sobre un DOM controlado, sin sesión IIS ni tarea real. El contenedor radicador/WebFormContendorPage.aspx sondea cada 5400 ms determina_cambio_tarea_seleccionada; este sondeo lee el DOM del opener y no hace una llamada de renovación al servidor.

| Condición | Comportamiento existente verificado |
|---|---|
| Misma selección | Conserva iframe y estado |
| Selección cambia a cero | Redirige iframe a ../Gestion/WebFormContenidoCaducado.aspx |
| Selección cambia a otro valor no nulo | Actualiza el valor local; no recarga el iframe. La rama de recarga está comentada en producto |
| Opener nulo | La excepción de acceso invoca window.close sólo para la dependiente |

Ningún caso llamó fetch ni logout. No se cambió esta semántica, ni se afirma que la respuesta tenga autonomía cuando falta su padre. **7.4 permanece pendiente**: estas pruebas no sustituyen la cobertura completa del ciclo de ventanas del recorrido autorizado. Se retira la condición añadida de abrir una respuesta con una tarea real; no se debe entrar en el proceso de negocio de radicación para probar continuidad de sesión.

## Verificación y límites

Regresión dirigida: 18 PASS, cero FAIL y una omisión deliberada del ensayo IIS cuando no hay opt-in. Guarda de respuesta: 4 PASS. Ensayo IIS explícito: 1 PASS. No se suma la omisión como PASS ni se afirma que se repitieron las 659 pruebas históricas. El candidato de producto conserva SHA256 cda0e72fb88e0fa4e2399c8f15760782aae481b50af0f278fc7c465769cbff69; las cinco superficies protegidas siguen iguales.

[Resumen estructurado](14-LogoutAuditoriaYRespuestaResumen.json). Los resultados originales permanecen privados en C:/Users/maum_/source/repos/.tmp/doc137-audit-failure-iis-*-20261226. La prueba está en [runner IIS](../../../../../tests/session-continuity-logout-audit.iis.test.cjs), [fuente C#](../../../../../tests/SessionContinuityLogoutAuditBehaviorTests.cs) y [regresión de respuesta](../../../../../tests/session-continuity-response-window.test.cjs). La fixture se habilita sólo con DOC137_IIS_AUDIT_FIXTURE_AUTHORIZED=SI, manifiesto y salida privados explícitos.

No se ejecutó lectura de varias horas/SII (7.2), ciclo completo de ventanas del recorrido autorizado (7.4), recuperación mutable de intención (7.6) ni enlace público aplicable (parte restante de 7.7). manual_qa y cierre de DOC-137 siguen pendientes. DOC-138 no se inicia. Al terminar se detiene sólo el sitio/pool propio; no se publica ni despliega.

Corrección posterior del alcance: la guarda legacy se conserva como prueba de compatibilidad; abrir el formulario de respuesta y explorar sus escrituras fue una desviación del agente. Se retiró ese paso sin modificar el producto ni ejecutar cambios sobre ra_respuesta_radicado.
