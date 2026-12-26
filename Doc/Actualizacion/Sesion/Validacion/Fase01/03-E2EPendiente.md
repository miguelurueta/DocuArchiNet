# DOC-137 — alcance E2E autorizado y pendientes

El usuario autorizó el laboratorio IIS local con YADIRA.DUQUE-ABO para lectura y logout. La ejecución del 2026-12-25 finalizó; [acta real](06-E2EIISLocal.md). Sitio/pool propios detenidos y runtime principal conservado. Base real: http://localhost:8140/GestionDocumental-Docuarchi.net/.

| Escenario | Evidencia actual | Criterio restante |
|---|---|---|
| E01 | Sesión real 10 min 10 s y 23 renovaciones; UI correcta en confirmación breve | Lectura visual prolongada completa de documentos no acreditada por la corrida con CDN bloqueados |
| E02 | Cero interacción de negocio durante el intervalo y sesión vigente | Varias horas de trabajo en el portal SII externo no ejecutadas |
| E03 | Logout real, eliminación de ticket y rechazo 401 con significado/referencia antes del siguiente heartbeat | Recorrido completo del importador ante pérdida de respuesta no ejecutado |
| E04 | PASS en contexto IIS autenticado: 403/503 inyectados en navegador y Chromium offline, recuperación real sin logout falso | No simula caída real de IIS/ACL del servidor; [alcance y resultados](11-PDFYTransporte-20261226.md) |
| E05 | Cerrar principal conserva consulta independiente y su propio ciclo | No acredita recarga sin opener ni todas las ventanas hijas de negocio |
| E06 | Referencia mínima y cero Execute automático probados en cliente | Fixture mutable e importación incierta real fuera de esta autorización de lectura |
| E07 | 12/12 autenticados PASS: consultas, selección, detalle, TIF y PDF reales, ambas exportaciones, móvil/sesión | Sólo enlace público aplicable y aceptación manual; [PDF confirmado y diagnóstico corregido](11-PDFYTransporte-20261226.md) |
| E08 | Cuatro guardas controladas PASS y evidencia previa de consulta independiente | Completar ciclo de contenedores e iframes de Workflow/consulta/SII. Se retira la exigencia añadida de abrir una respuesta con tarea real; no intervienen sus tablas |
| E09 | 2 responsables, sin heartbeat de iframe; 23 muestras IIS y tiempos medidos | Espera bajo importación larga no se infiere de medición en reposo |

Reutilizados LOGIN_SELECTORS del helper authenticated-workflow-session.cjs y los contratos/guardas del runner DOC-135. La confirmación final abrió el contenedor por su ruta nativa y el campo de opción ya existente; no acredita clic completo del menú que tuvo timeout. No se usaron ventanas/fixtures mutables consumidas de DOC-133/135/136 ni contraseñas/cookies persistidas. Hubo reintentos del arnés y se conservan sus contadores y fallos separados.

La autorización de lectura no habilita provisión, importación, reparación o reejecución mutable de E06. Antes de esa prueba hace falta concretar sus datos/efectos y su autorización. No marcar manual_qa, archivar o cerrar Jira por la confirmación breve.

Actualización 2026-12-26: las dos corridas adicionales cerraron sesión correctamente; no amplían el alcance mutable de E06. [Resultados visibles y limitaciones](09-E2EVisual-20261226.md).

Actualización de auditoría: 5.1 completada con fallo de conversión previo a SQL, Finally real de logout en IIS, Clear/Abandon y 401 posterior. [Evidencia y límites](13-LogoutAuditoriaYRespuesta-20261226.md). Estado actual: 30/34 tareas verificadas; manual_qa pendiente.

Corrección de alcance solicitada por el usuario: la prueba 7.4 es de ciclo de ventanas, no de negocio de respuesta de radicación. Se retiró la solicitud de tarea y de autorización sobre ra_respuesta_radicado. No se ejecutó esa apertura ni se cambió la tabla. [Plan corregido](15-EjecucionPendiente-35mYRespuesta.md). El avance permanece 30/34.
