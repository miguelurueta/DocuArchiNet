# Prompt — Corregir el cierre explícito de sesión y caducar ventanas externas

## Objetivo y estado

Actúa como arquitecto senior de ASP.NET Web Forms, VB.NET, .NET Framework y JavaScript. Corrige la ruta del botón visible Cerrar sesión para que la invalidación se confirme en el servidor antes de navegar al login y las ventanas externas incorporadas queden en estado de sesión caducada.

Este DOC es independiente de DOC-137. Crear su seguimiento no autoriza a iniciar la implementación, abrir una orquestación ni desplegar. Esperar la instrucción de inicio del usuario. Mantener separado el alcance pendiente de DOC-138.

Leer primero `01-Diagnostico.md`, AGENTS.md y los consumidores reales. No suponer que navegar al login, pulsar un control oculto o probar directamente `announceLogout()` demuestra que el botón visible cierra la sesión.

## Recorrido y archivos comprobados

```text
Botón visible de salida
  -> Defaul/WebFormInicioDocuarchiGestion.aspx: sesion_cli()
  -> js/inicio/WebFormInicioDocuarchiGestion.js
  -> helper asíncrono existente en js/sesion/js_sesion_gestor.js
  -> webservice/WebServiceInicioGestor.asmx.vb: web_service_sesion_end
  -> auditoría existente + SessionContinuityService.SignOut
  -> respuesta de cierre confirmada
  -> DocuarchiSession.announceLogout()
  -> ventanas externas: sesión caducada / controles bloqueados
  -> ventana principal: navegación al login
```

El orden anterior es el comportamiento requerido; la integración de auditoría debe diseñarse a partir del código existente. No inventar clases ni endpoints adicionales. El evento servidor `ImageButtonSesion_Click` debe conservar un cierre seguro para sus consumidores y casos de fallo.

## Decisiones y requisitos

- D-01 / RQ-01: usar una ruta asíncrona confirmada para la salida visible; eliminar la carrera entre postback y redirección.
- D-02 / RQ-02: conservar la auditoría de cierre por módulo, a lo sumo una vez por acción, e invalidar siempre en el servidor aunque falle la auditoría. Revisar `ClassGestorSesion.Cerrar_sesion_aplicacion_web`, el evento WebForms y el ASMX antes de elegir la reutilización mínima.
- D-03 / RQ-03: propagar el cierre únicamente dentro de la misma aplicación y origen, usando la capacidad existente; los iframes siguen delegando. No incorporar elección de líder, testigos, credenciales ni datos de sesión en almacenamiento del navegador.
- D-04 / RQ-04: compartir o impedir solicitudes duplicadas por doble clic. No repetir automáticamente una mutación de cierre por timeout, red, error de parseo o acuse perdido.
- D-05 / RQ-05: distinguir cierre confirmado, fallo conocido y resultado no confirmado. No mostrar login como prueba de éxito ante error. Si se perdió el acuse, reutilizar la comprobación de sesión existente; no inventar un éxito ni reautenticar al usuario. Conservar el comportamiento de 401, 403 y 503 y sus diferencias.
- D-06 / RQ-06: al confirmar cierre, detener renovación y bloquear nuevas interacciones en los contenedores incorporados. Verificar que consulta, sugerencias, exportación y visualización rechacen nuevas operaciones sin sesión. No rediseñar endpoints que ya rechacen correctamente.
- D-07 / RQ-07: cerrar una pestaña o contenedor no debe cerrar la sesión global. Si no hay BroadcastChannel, conservar la revalidación existente por tiempo/foco y el rechazo al operar; documentar ese límite sin introducir nuevos bucles de llamadas.
- D-08 / RQ-08: verificar el botón real, no sólo helpers. Conservar login, segundo factor, selección de tarea, intención SII y resultados de operaciones ya iniciadas. No iniciar ni repetir importaciones al recuperar el acceso.

## Restricciones de implementación

1. No modificar `workflow/ClassAlmacenamiento.vb`, almacenamiento, tablas ni datos para conseguir una prueba positiva.
2. No cambiar IIS, Web.config, proveedor InProc, duración de Session/Forms Authentication, emisión legítima de tickets ni reglas de autorización de gabinete/tarea.
3. Reutilizar `hide_modal_sesion_end`, `Service_REST_sesion_end_gestor_async`, `SessionContinuityService.SignOut` y el controlador común cuando su contrato sea adecuado. Conservar auditoría sin duplicarla. No ampliar la cobertura a las 141 páginas ni a módulos fuera de esta corrección.
4. No tratar un 403, un 503, HTML desconocido o desconexión como sesión caducada. No emitir un ticket para ocultar el fallo.
5. Actualizar sólo las referencias de assets cambiados. Respetar el modo independiente de `workflow/WebFormContenedorPageWF.aspx` y la delegación de `Docuarchi/WebFormDaPrincipal.aspx`.
6. No usar sesiones, cookies, contraseñas, conexiones o datos personales en logs, Jira, Git o artefactos. Las evidencias deben contener estados y contadores saneados.
7. Las pruebas con transporte controlado no autentican contra IIS. Preparar por separado la E2E real; ejecutarla sólo con autorización vigente para ambiente, cuenta y efectos de login/logout/auditoría. No cambiar tareas ni documentos para esta prueba.

## Tareas propuestas para seguimiento

- [ ] 1.1 [S] Inventariar todas las entradas de cierre incorporadas. Área/archivos: principal ASPX/VB, `WebFormInicioDocuarchiGestion.js`, `js_sesion_gestor.js`. Origen: D-01, RQ-01. Verificación: mapa de botón, endpoint y navegación reales, incluyendo el control oculto.
- [ ] 1.2 [S] Convertir la reproducción del botón visible en una prueba que falle antes de corregir. Área/archivos: `tests/session-continuity-browser.test.cjs` o fixture equivalente existente. Origen: D-08, RQ-08. Verificación: login visible con cero peticiones de cierre y consulta externa todavía activa en el código anterior.
- [ ] 2.1 [M] Conservar auditoría y cierre garantizado en la ruta servidor seleccionada. Área/archivos: `WebServiceInicioGestor.asmx.vb`, evento de página y `SessionContinuityService` sólo si la reutilización lo requiere. Origen: D-02, RQ-02. Verificación: auditoría normal o fallida termina con autenticación/sesión invalidadas y sin doble registro.
- [ ] 2.2 [S] Conectar el botón visible a la respuesta asíncrona confirmada. Área/archivos: `js/inicio/WebFormInicioDocuarchiGestion.js`. Origen: D-01, RQ-01. Verificación: ningún postback competidor ni redirección antes de confirmar cierre.
- [ ] 2.3 [S] Impedir duplicación de cierre por doble clic. Área/archivos: coordinador cliente de cierre existente. Origen: D-04, RQ-04. Verificación: una petición en vuelo y una invalidación para dos clics consecutivos.
- [ ] 2.4 [M] Presentar fallos y acuses inciertos sin simular éxito ni reenviar automáticamente. Área/archivos: helper de cierre y controlador de sesión existentes. Origen: D-05, RQ-05. Verificación: fallo antes del envío conserva la sesión; acuse perdido se resuelve mediante comprobación autorizada, sin segunda mutación automática.
- [ ] 2.5 [S] Confirmar difusión y bloqueo de contenedores externos. Área/archivos: `js/workflow/session-workflow.js` y contenedores incorporados, sin cambios si el contrato actual basta. Origen: D-03, RQ-03. Verificación: ventana principal, consulta independiente y sus iframes muestran estado caducado tras el cierre confirmado.
- [ ] 3.1 [M] Ejecutar pruebas servidor de auditoría e invalidación. Área/archivos: pruebas de comportamiento de sesión y fixture de auditoría existentes. Origen: D-02, RQ-02. Verificación: fallo de auditoría no conserva una sesión activa y no duplica llamadas.
- [ ] 3.2 [M] Ejecutar la matriz Chromium desde el botón real. Área/archivos: pruebas de sesión cliente/navegador. Origen: D-03 a D-08, RQ-03 a RQ-08. Verificación: dos ventanas e iframe; lentitud; doble clic; error de red; acuse perdido; otra aplicación aislada; ausencia de BroadcastChannel; cerrar pestaña sin logout global.
- [ ] 3.3 [M] Verificar el rechazo de operaciones reales posteriores al cierre. Área/archivos: E2E local existente y endpoints de consulta/visor/exportación. Origen: D-06, RQ-06. Verificación: nuevas solicitudes no obtienen datos protegidos; diferenciar respuestas HTTP del código histórico de sesión y contenido ya descargado.
- [ ] 3.4 [S] Validar regresión de renovación, login, segundo factor y contexto SII. Área/archivos: suites de sesión existentes. Origen: D-07/D-08, RQ-07/RQ-08. Verificación: sin temporizadores extra, falso logout, ticket de reparación ni repetición de importaciones.
- [ ] 4.1 [S] Actualizar el flujo técnico y adjuntar evidencia de aceptación. Área/archivos: documentación del nuevo DOC. Origen: D-01 a D-08, RQ-01 a RQ-08. Verificación: recorrido Cliente → ASMX → auditoría/invalidation → respuesta → ventanas con nombres reales, condiciones y salidas observadas; distinguir pruebas controladas, IIS real y aceptación manual.

Este listado es una propuesta de alcance del DOC. Al iniciar OpenSpec, resolver diseño y especificación antes de fijar su `tasks.md`; conservar trazabilidad y tareas completadas, sin editar archivos archivados.

## Criterios de aceptación

- La salida visible cierra realmente la sesión; no basta con que aparezca el login.
- Principal y consulta externa de la misma aplicación dejan de permitir operaciones; el aviso es inmediato cuando el canal incorporado está disponible.
- La auditoría se conserva y su fallo no impide invalidar.
- No hay redirección exitosa ficticia, doble cierre ni reintentos automáticos ante incertidumbre.
- El cierre de una pestaña no invalida las demás; otra aplicación no recibe el aviso.
- El rechazo del servidor se verifica en operaciones nuevas; no se afirma borrar contenido previamente descargado.
- La entrega identifica las pruebas ejecutadas, las pendientes y los límites; no declara E2E real sin haberla realizado.
