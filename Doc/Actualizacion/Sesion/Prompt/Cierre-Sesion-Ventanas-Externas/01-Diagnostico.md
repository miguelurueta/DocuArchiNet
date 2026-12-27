# Diagnóstico — Cierre explícito de sesión y ventanas externas

Fecha: 2026-12-27. Estado: diagnóstico reproducido; corrección de producto pendiente. Incidencia independiente de DOC-137; no reabrir ni modificar sus artefactos archivados.

## Comportamiento observado

Al pulsar Cerrar sesión en la ventana principal, se muestra el login mientras las ventanas externas incorporadas, como Consulta de documentos, pueden continuar con sesión activa. Navegar al login no acredita el cierre del servidor.

## Recorrido real

1. `Defaul/WebFormInicioDocuarchiGestion.aspx`: el control visible de salida ejecuta `sesion_cli()`.
2. `js/inicio/WebFormInicioDocuarchiGestion.js`: `sesion_cli()` pulsa `ImageButtonSesion` y llama inmediatamente a `window.location.assign("../gestor.aspx")`.
3. La navegación puede impedir el envío del postback; esa ruta tampoco ejecuta `DocuarchiSession.announceLogout()`.
4. El evento servidor `WebFormInicioDocuarchiGestion.ImageButtonSesion_Click` contiene auditoría y, en `Finally`, `SessionContinuityService.SignOut`. Si la petición no llega, ese cierre no ocurre.
5. La consulta externa mantiene su ciclo normal. `workflow/refresh_session.ashx.vb` devuelve activo porque el servidor conserva la sesión; el temporizador no puede interpretar una navegación de otra ventana como cierre.

## Capacidad existente que se debe reutilizar

- `hide_modal_sesion_end()` ya espera a `Service_REST_sesion_end_gestor_async()` antes de redirigir.
- `js/sesion/js_sesion_gestor.js`: el helper asíncrono llama a `WebServiceInicioGestor.asmx/web_service_sesion_end`; con `YES` confirma el aviso mediante `DocuarchiSession.announceLogout()`.
- `webservice/WebServiceInicioGestor.asmx.vb`: `web_service_sesion_end` invoca `SessionContinuityService.SignOut`.
- `Services/Seguridad/Sesion/SessionContinuityService.vb`: invalida Forms Authentication, limpia Session y la abandona.
- `js/workflow/session-workflow.js`: difunde cierre explícito por aplicación y muestra el aviso de sesión caducada; los iframes delegan en su contenedor.

El endpoint asíncrono actual no reproduce la llamada de auditoría que tiene el evento de página. No sustituir el recorrido perdiendo ese registro: conservar la auditoría y garantizar la invalidación incluso si aquélla falla. No duplicar invalidaciones ni llamadas de auditoría.

## Reproducción controlada

Chromium real con servidor HTTP de prueba y funciones reales extraídas del repositorio. Sin IIS autenticado, credenciales, SII, base de datos ni escrituras documentales.

| Recorrido | Intentos | Cierres enviados | Login visible | Sesión del servidor de prueba | Ventana externa |
|---|---:|---:|---|---|---|
| Botón con `sesion_cli()` actual | 3 | 0 | Sí | Activa | Activa, sin aviso |
| Simulación que reutiliza el flujo asíncrono existente | 3 | 1 por intento | Sí | Cerrada | Caducada, con aviso |

La simulación acredita la corrección del orden cliente y la difusión; no acredita por sí sola auditoría, rechazo IIS real, descargas ni recuperación ante pérdida del acuse. La evidencia saneada se conserva junto a este diagnóstico.

## Brecha de cobertura

`tests/session-continuity-client.test.cjs` y `tests/session-continuity-browser.test.cjs` prueban el controlador y la difusión mediante llamadas directas. Eso no equivale a recorrer el botón visible, su control WebForms y la navegación. `tests/session-continuity-logout-audit.iis.test.cjs` y `tests/SessionContinuityLogoutAuditBehaviorTests.cs` sirven como referencia para invalidación pese a fallo de auditoría; verificar su alcance antes de reutilizarlos.

## Autorización de consulta y límites

- `GabineteQueryAuthorizationAdapter.ReadIdentity` exige identidad Docuarchi en Session antes de resolver permisos de consulta.
- `GabineteExportService` exige identidad de sesión al preparar y descargar exportaciones.
- El refresco rechaza la sesión inválida con HTTP 401. La consulta también tiene el código histórico `GAB_QUERY_SESSION_EXPIRED`; conservar su significado y la comprobación general existente.
- Esta exploración está basada en fuentes y transporte controlado; el rechazo de endpoints reales tras cerrar sesión queda como prueba de integración pendiente.
- Diferenciar contenido ya descargado de nuevas operaciones exitosas. No prometer borrar del navegador los bytes que ya recibió; la interfaz incorporada debe quedar bloqueada al confirmar el cierre.

## Restricciones

No modificar `workflow/ClassAlmacenamiento.vb`, persistencia SII, reglas de gabinete, tablas, IIS, Web.config, duración de sesión ni emisión de tickets. No ampliar a los módulos pendientes de DOC-138. No convertir el cierre de una pestaña en logout global. No guardar secretos ni incluirlos en evidencias.
