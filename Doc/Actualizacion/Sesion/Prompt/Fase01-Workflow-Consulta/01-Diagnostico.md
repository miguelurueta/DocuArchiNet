# Diagnóstico — fase 1: Workflow y consulta documental

Fecha: 2026-12-23. Línea base de exploración: árbol de `origin/main` en `7d233b316afc1721801d43da76683ae8121c8d63`. Revalidar el código antes de implementar.

## Problema y prioridad

El usuario estudia documentos y trabaja en SII durante períodos largos. Al regresar a importar un sello puede encontrarse con sesión o contexto incompleto y un mensaje genérico. La prioridad es sostener el trabajo normal de Workflow y consulta documental y explicar inmediatamente cualquier pérdida real de sesión, sin repetir importaciones.

Se acordó priorizar estos recorridos por disponer de un par de días. El plazo no acredita que una ampliación global pueda implantarse o probarse en ese tiempo.

## Evidencia comprobada

| Hallazgo | Código real / evidencia | Consecuencia |
|---|---|---|
| Dos comprobaciones distintas | `js/inicio/WebFormInicioDocuarchiGestion.js:136` y `js/workflow/WebFormContenedorPageWF.js:18`: 6030 ms; `js/workflow/session-workflow.js:9`: 60000 ms. | No agregar otro temporizador; coordinar y sustituir únicamente consumidores migrados. |
| Sesión local de diez minutos | `Web.config`: `sessionState InProc timeout=10`. Forms Authentication tiene vigencia separada no explícita en ese archivo. | Diez minutos son tolerancia entre solicitudes. No demuestran cierre tras diez minutos de lectura ni el valor efectivo de producción. |
| El control general no comprueba el contexto completo | `workflow/refresh_session.ashx.vb`, `ProcessRequest`, exige autenticación e ID Gestión/Docuarchi. `TryBuildImportContext` exige además contexto Workflow y tarea. | Un `active=true` no autoriza importar ni prueba que el contexto Workflow esté listo. |
| Compatibilidad pendiente de módulos | El handler reconoce `GA_IDUSUARIOGESTION` / `ID_USUARIO_DOCUARCHI`, no directamente `Id_Usuario_Workflow` / `RA_ID_USUARIO`. | No exigir relaciones opcionales con Gestión para sostener una sesión directa de Workflow. |
| El importador pierde el error | `importar-servicio-web-api.js:60`, `sii/importar-servicio-web-sii-adapter.js:18`, `importar-servicio-web-ui.js:327`. | 401/403 se convierten en transporte genérico; capacidades rechazadas se sustituyen por `SII_CONTEXT_NOT_ALLOWED`. |
| El aviso global sí existe | Video local: aproximadamente 00:10 error de consulta; 00:16 aviso de sesión; 00:26 login. | Reutilizar el aviso existente al fallar el importador, sin esperar al sondeo posterior. El video no muestra Network para atribuir el instante a una solicitud específica. |
| Mensaje de conexión fijo | `workflow/Webworkflow.aspx:4615` contiene `SII conectado`. | La etiqueta no prueba conectividad ni sesión; no debe contradecir el error. |
| Red confundida con reinicio | `session-workflow.js`, `respuestaEsIndisponibilidad` y `sondearRecuperacionServidor`. Status 0 seguido de éxito activa aviso de reinicio/cierre. | Una pérdida de red no demuestra pérdida de InProc. Revalidar antes de cerrar la sesión. |
| Sin reanudación explícita del cliente | El script limpia timers en `pagehide`, sin `pageshow`, `visibilitychange` ni `online`. | Cubrir regreso del navegador y bfcache sin duplicar sondeos. |
| Cierre de sesión incompleto en caminos revisados | Botones de Gestión/Workflow registran cierre y abandonan Session; no se encontró una llamada activa a `FormsAuthentication.SignOut` allí. | El nuevo control debe respetar cierre explícito y no reconstruir una sesión desde una cookie antigua. Revisar los llamadores antes de tocar código compartido. |

## Reproducciones y límites

1. Ocho métodos ASMX reales del ensamblado local se invocaron con HttpContext y Session sintéticos vacíos. Rechazaron la operación, pero devolvieron mensajes genéricos/códigos `SESSION_WORKFLOW_USER_UNAVAILABLE`, `PREVIEW_FORBIDDEN` o `FORBIDDEN`. StatusCode permaneció 200 en la invocación directa; no fue una solicitud HTTP a IIS.
2. Seis casos del cliente, incluyendo modal con HTML/scripts actuales en JSDOM, reprodujeron pérdida del código de sesión y ausencia de aviso específico. Ver [caracterización SII](../Evidencia/caracterizacion-cliente-sii-20261223.json).
3. Contextos sintéticos autenticados con ID sólo de Gestión/Docuarchi dieron 200 en el heartbeat; con ID sólo de Workflow/Radicación dieron 401. Ver [módulos](../Evidencia/caracterizacion-modulos-20261223.json). No se prueba con ello todo un login real por módulo.
4. Cliente común real con callbacks sintéticos: status 0 y después `active=true` produjo aviso forzado de reinicio/cierre. Ver [red](../Evidencia/caracterizacion-red-20261223.json).
5. Otra caracterización compilada confirmó `active=true` para sesión general autenticada con GA_IDUSUARIOGESTION y, simultáneamente, `SESSION_WORKFLOW_USER_UNAVAILABLE` al consultar capacidades SII sin contexto Workflow. No se debe convertir este caso en logout global.
6. En la exploración previa pasaron 25 pruebas existentes de API/registro, diagnósticos UI, autorización, intención y preview. No cubren la solución global, lectura de horas ni E2E autenticada de este cambio.

El cliente SII solicita token para consultar y contempla una renovación ante `SII_TOKEN_INVALID`. Su token y la sesión de Docuarchi son mecanismos distintos. No atribuir automáticamente el incidente a SII, IIS, timeout, red o permisos sin respuesta y contexto observados.

## Superficies prioritarias a confirmar

- Anfitrión Gestión: `Defaul/WebFormInicioDocuarchiGestion.aspx` y `js/inicio/WebFormInicioDocuarchiGestion.js` cuando alojan los recorridos priorizados.
- Workflow: `workflow/Webworkflow.aspx`, `.aspx.vb`, `workflow/WebPrincipal.aspx`, `workflow/WebFormContenedorPageWF.aspx` y scripts asociados.
- Consulta/visor autenticados: `Docuarchi/WebFormDaPrincipal.aspx`, `Docuarchi/WebFormDaVisorDocuarchi.aspx`, `Docuarchi/WebFormDaVisorExterno.aspx`, `Docuarchi/WebFormDaVisorVersion.aspx`, `pdfjs/web/WebForm_Viwer_Pdf.aspx` y sus hosts reales. Confirmar qué usos se abren por enlace público antes de incorporar un control.
- Servicios de consulta: `webservice/WebServiceDocuarchi.asmx.vb`, `webservice/GabineteQueryRead.ashx.vb`, `webservice/GabineteQueryExport.ashx.vb` y `js/Docuarchi/consulta-gabinete-client.js`; conservar contratos y la lectura ReadOnly de DOC-135.
- SII: `webservice/WebServiceImportarServicioWebModern.asmx.vb`, sus catálogos de mensajes y `js/workflow/importar-servicio-web/`.

Las rutas son inventario de inspección, no una orden de modificar todos esos archivos. Si un nombre ya no existe, localizar su responsable actual y documentar la equivalencia.

## Alcance y condiciones de la entrega prioritaria

Reutilizar infraestructura de sesión y autenticación, agregar el núcleo mínimo que falte e integrar sólo los recorridos priorizados. Mantener contexto autoritativo y permisos de cada acción. Renovar sesiones todavía vigentes; reautenticar y consultar resultados cuando ya no lo estén. No reconstruir silenciosamente todo Session, almacenar credenciales o repetir operaciones documentales.

No cambiar tiempos globales, proveedor InProc, configuración IIS/Web.config o esquema. Una ventana de ocho horas no está aprobada. La renovación normal permite lectura prolongada mientras las solicitudes continúen; suspensión/red prolongada/reinicio puede requerir autenticación y recuperación explícita. No prometer continuidad absoluta frente a esos eventos.

El cambio afecta anfitriones compartidos: comprobar como mínimo que no rompe módulos aún no migrados y conservar sus contratos. La cobertura completa restante corresponde a fase 2.
