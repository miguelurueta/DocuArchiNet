# DOC-137: implementación y resultados locales

Ticket: DOC-137. Cambio: doc-137-fase-1-continuidad-de-sesion-en-workflow-y-consulta-documental. Clasificación: cross_cutting.

Implementación autorizada expresamente por el usuario el 2026-12-24. DOC-138 no se implementa. Fuente principal: rama feature/DOC-137; candidato compilado en salida aislada. No hay instalación final del candidato ni despliegue de producción. La regresión detectó y corrigió un efecto lateral de dos runners existentes sobre el runtime local, detallado abajo.

## Política efectiva local

Lectura de IIS mediante appcmd y Microsoft.Web.Administration, aplicación Default Web Site/GestionDocumental-Docuarchi.net. Session: InProc, timeout 10 minutos, cookieless UseDeviceProfile. Forms Authentication: timeout efectivo 30 minutos, slidingExpiration true, loginUrl gestor.aspx. El timeout de Forms y el de Session son independientes. Los 10/30 minutos corresponden a LOCAL; no se ha leído la configuración efectiva de producción.

El cliente renueva a los 60000 ms desde la respuesta anterior, sin exigir teclado/ratón. Una petición pendiente se comparte y no se apilan renovaciones locales. Timeout de transporte 15000 ms y reintento de indisponibilidad a los 15000 ms. No hay elección de líder, lease ni testigo entre pestañas. Los navegadores pueden suspender temporizadores; la reanudación comprueba la sesión que todavía exista, sin reconstruir estado InProc ni repetir negocio.

## Cobertura real

| Página | Responsabilidad implementada | Límite |
|---|---|---|
| Defaul/WebFormInicioDocuarchiGestion.aspx | Responsable cuando es superior; conserva control al cambiar menú | Mantiene contadores y auditoría independientes |
| workflow/WebFormContenedorPageWF.aspx | Responsable independiente al abrirse con window.open | Su iframe delega; las acciones legacy que usan opener siguen dependiendo del origen |
| workflow/Webworkflow.aspx | Delega en principal; responsable si se abre directamente como superior | No habilita una tarea ni permisos por heartbeat |
| Docuarchi/WebFormDaPrincipal.aspx | Delega en contenedor; responsable si es superior | Conserva handlers ReadOnly, criterios y exportación |
| Visores PDF/TIF y modales alojados | La sesión se sostiene desde su contenedor | No se les agregó un sondeo propio |
| radicador/WebFormContendorPage.aspx | Ventana de respuesta dependiente, sin cambio | Conserva guarda/cierre legacy del origen/tarea |
| workflow/WebPrincipal.aspx, RUES, restantes módulos/masters | No incorporados por este cambio | DOC-138; no asumir cobertura de las 141 páginas |

Se sustituyen sólo los sondeos legacy de 6030 ms de los dos contenedores incorporados. El puente legacy delega si encuentra DocuarchiSession; conserva fallback para consumidores no migrados. Se versionaron los assets modificados en sus registros ASPX/VB.

## Implementación del servidor

SessionContinuityService.IsActive(HttpContextBase) requiere autenticación Forms ya existente, Session disponible, ausencia de LOGIN_SECOND_FACTOR_PENDING_V1 y al menos una identidad positiva: GA_IDUSUARIOGESTION, ID_USUARIO_DOCUARCHI, Id_Usuario_Workflow o RA_ID_USUARIO. No consulta SQL, SII ni permisos. No crea tickets.

refresh_session.ProcessRequest conserva active JSON: 200/true si válida, 401/false si perdida, 503/false en fallo interno. Su IRequiresSessionState existente no se cambia. 401 suprime la conversión de Forms a HTML. Un ASMX largo puede mantener el bloqueo de Session y retrasar el heartbeat; el cliente trata esa espera como indisponibilidad, sin expulsar ni reenviar operaciones.

Webworkflow.Page_Load sale por gestor.aspx con CompleteRequest cuando falta sesión/contexto de entrada, sin RedirectFromLoginPage. WebServiceImportarServicioWebModern.TryBuildImportContext rechaza sesión general perdida antes del gate, proveedor o Compose. Se conserva la validación inicial de solicitudes y todos los permisos, contexto/tarea y consultas de negocio existentes. Una identidad válida con grupo/ruta/contexto insuficiente conserva SESSION_WORKFLOW_* y no provoca logout global.

Los ocho métodos SII propagan SESSION_AUTHENTICATION_REQUIRED con mensaje/significado y referencias disponibles: ResolveCapabilities, QueryItems, GetPreview, PreflightImport, CreateImportIntent, ExecuteImportIntent, GetImportIntent y ReconcileImportIntent. Execute/Get/Reconcile conservan IntentId en el rechazo. Fetch y el adaptador conservan el error; 403, 503 y errores de token SII no se convierten en caducidad general.

Los caminos de logout incorporados llaman SessionContinuityService.SignOut: FormsAuthentication.SignOut y finalmente Session.Clear/Abandon, incluso si falla la auditoría previa. El logout ASMX exitoso del principal anuncia cierre mediante BroadcastChannel limitado a origen/ruta de aplicación. Los demás participantes reciben el aviso; si no hay BroadcastChannel, el siguiente control detecta la pérdida. Cerrar una pestaña no invoca logout. La invalidación real del ticket y el logout con auditoría fallida aún requieren prueba hospedada; no se acredita con la simulación de navegador.

## Referencia de importación

El cliente conserva en sessionStorage sólo IntentId, TaskId, ProviderId y Capability, bajo clave de aplicación/página/tarea. No guarda credenciales, VersionToken ni documentos. Al reabrir con referencia pendiente ofrece Consultar estado de la importación anterior y usa GetImportIntent con el contexto actual. Cero Execute automáticos. La consulta mantiene las autorizaciones del servidor. Una respuesta Completada elimina la referencia; un rechazo o estado no confirmado la conserva.

Esta consulta no incorpora una máquina nueva de reintentos ni recuperación histórica: una intención no completada conserva el resultado para diagnóstico y las reglas existentes. Si no llegó a conocerse IntentId, no se inventa ni se busca una intención por inferencia. SessionStorage puede no estar disponible o perderse al cerrar la pestaña. La recuperación con reautenticación real y una intención descartable permanece pendiente de autorización E2E propia.

## Evidencia ejecutada — corte inicial

| Capa | Resultado observado | Alcance |
|---|---|---|
| Regresión Node | 657 pruebas, 657 PASS, 0 FAIL | SII existente, 2FA existente, consulta UI y pruebas nuevas de sesión |
| Fixture .NET compilada | DOC137_SESSION_BEHAVIOR_PASS, 100 aserciones | Identidades de 4 módulos, anonimato/2FA, handler, 8 métodos sin sesión y con contexto parcial; sin SQL |
| Chromium con servidor controlado | 2 pruebas PASS, incluidas en las 657 | Ciclo nominal con reloj virtual, iframe delegado, cierre de principal/consulta independiente, 503/recuperación/401 inmediato y logout por BroadcastChannel |
| Integración DOM del modal | PASS, incluida en las 657 | Markup real del modal SII, reapertura, error completo y consulta sin ejecución |
| Build MSBuild | Exit 0 | DLL y dependencias en salida C: aislada; no instalación |
| Superficies protegidas | SHA256 coincidente con línea base | Writer, Web.config, DLL activa, handlers de consulta/exportación |

Comandos reproducibles de pruebas nuevas: node --test tests/session-continuity-client.test.cjs tests/session-continuity-import.test.cjs tests/session-continuity-hosts.test.cjs tests/session-continuity-browser.test.cjs. La regresión de 657 agrega los importar-servicio-web-*.test.cjs salvo .behavior., los login-second-factor-*.test.cjs y doc135-consulta-gabinete-ui.test.cjs. SessionContinuityBehaviorTests.cs se compila contra el candidato y se ejecuta en su carpeta. Build usa OutputPath e IntermediateOutputPath en C: privado; no bin activo.

Los logs completos y artefactos de ejecución permanecen en C:/Users/maum_/source/repos/.tmp/doc137-*. La medición virtual no acredita 10 minutos reales, horas en SII, suspensiones reales, E2E autenticada, aceptación manual ni desempeño de producción. No se hicieron nuevas consultas SQL, llamadas SII reales, importaciones o cambios de configuración.

## Efecto lateral detectado y corregido

Los runners existentes login-second-factor-foundation.test.cjs y login-second-factor-persistence.test.cjs ejecutaban MSBuild sobre bin. Al incluirlos en la primera regresión completa, recompilaron DLL/PDB/XML locales. Se identificó el cambio por el guard de hashes; no se ocultó ni se actualizó la línea base para aceptarlo. Se restauraron los tres archivos desde obj/Debug/Package/PackageTmp/bin, cuya DLL coincidía exactamente con el SHA256 original d2d7367dda3d87616ddcb22c97b6fc4647c430149fb96d00d7abca2fed1518e0; además había copias idénticas en el shadow-copy de ASP.NET. PROTECTED_PASS 5 tras restaurar. La modificación pudo reciclar el dominio local; no se ejecutó login ni negocio como parte de esa regresión. Producción no se intervino.

Ambos runners ahora aceptan DOCUARCHI_TEST_ASSEMBLY_DIR y, si no se proporciona, compilan en un directorio temporal propio con OutputPath/IntermediateOutputPath aislados. Las aserciones originales se conservan; sólo cambia el destino del build. La repetición final usa el candidato explícito y comprueba hashes antes y después. Se conserva la copia recompilada incidental en almacenamiento privado para trazabilidad.

Comprobación adicional de aislamiento: los dos runners de 2FA, sin DOCUARCHI_TEST_ASSEMBLY_DIR, ejecutaron sus seis pruebas en salidas temporales propias: 6/6 PASS y PROTECTED_PASS 5 antes/después. La repetición final de 657 pruebas con el candidato explícito terminó 657/657 PASS y PROTECTED_PASS 5. Refinamiento aprobado: 15 controles PASS; OpenSpec estricto válido.

## Corte autenticado del 2026-12-25

La evidencia actual está en [06-E2EIISLocal.md](06-E2EIISLocal.md): 659 pruebas locales, 100 y 177 aserciones compiladas; sesión real 610008 ms/23 renovaciones; confirmación visual 5 filas PASS. El código legacy GAB_QUERY_SESSION_EXPIRED en HTTP 200 verifica primero sesión general con check(true); no expulsa por falta de contexto Docuarchi. El laboratorio propio fue detenido; producción no se desplegó. Las limitaciones y los cuatro accesos se registran por separado.
