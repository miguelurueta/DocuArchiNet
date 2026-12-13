# DOC-133: verificación visible y listado ya coincidente

Fecha: 2026-12-10. Estado: **LOCAL_VISIBLE_VERIFICATION_INSTALLED_VERIFIED**. Instalación finalizada16:47:56UTC y comprobación independiente16:48:26UTC. Continúan66/71 y cinco tareas de aceptación real pendientes.

## Evidencia y alcance

`Grabación 2026-12-10 113121-nada-que-sirve.mp4`,66,97s, muestra lote76/archivo9678/documento11455. Revisar documento responde Los metadatos comparados coinciden. El panel sólo ofrece Cerrar revisión; el usuario vuelve a consultar/actualizar y el recurso permanece INCIERTO. No aparece una ejecución confirmada de Verificar intento. Esta grabación acredita el defecto de presentación, no un nuevo rechazo del backend ni la resolución del caso.

La revisión local detectó además un caso independiente: sin intención de listado, Completar exigía que el listado todavía tuviera el nombre original. Si el texto ya coincidía con el objetivo sellado, rechazaba antes de registrar su comprobación. Se reprodujo con retorno durable en fixtures nativas antes de modificar el código. No se atribuye esa causa a una nueva solicitud real de esta grabación ni se ejecutaron SELECT adicionales sobre el caso operativo.

## Implementación

| Función/archivo | Comportamiento efectivo | Garantías |
|---|---|---|
| Render de revisión, ImportacionCarpetasVista.js | Muestra Verificar intento dentro del panel coincidente. Exige mismo lote/raíz/archivo/intento, revisión de lote/archivo y acción RECONCILIAR vigente. | Delega al handler existente con tipo ARCHIVOS, ID del recurso y fase RECONCILIAR. Revisión sola no muta. Doble clic y permiso revocado conservan sus guardas. |
| AsignacionNombreListadoImportacion.Completar | Después de leer y acreditar retorno/objetivo, admite el valor final completo en una verificación aunque falte intención previa. | Sigue registrando intención y resultado actuales; no evita ExigirResultadoNombreListado ni crea evidencia de una escritura histórica. El camino de almacenamiento nuevo conserva su requisito original. |
| PerfilImportacionCatalogAdapter.AplicarNombreListado | Lee el nombre con CONVERT(... USING utf8). Si coincide exactamente con el objetivo, devuelve False antes del UPDATE. | Conserva filtros, locks, cardinalidad, CAS y comparación ordinal. Nombre distinto/identidad ajena rechazan. |
| WebFormProducionDocumental.aspx | Versión de Vista doc133-verificacion-visible-20261210-1. | Fuerza la carga del cliente que contiene el botón; API y handler mantienen sus contratos. |

La aceptación del texto final no depende de su nombre aislado. LeerIntencionNombreListado valida el mismo intento/contexto/objetivo y el retorno V1 o diario V2 antes de conceder el caso. La comparación final verifica también identidades, listado, índices y formato con el comparador nativo completo. Se conserva sello de capacidad, intención, aplicación idempotente, verificación final, resultado durable y posterior reconciliación con CAS. No se modifica el retorno anterior ni se afirma que el nuevo evento sea una asignación histórica. El dato ya correcto no se reescribe.

El despliegue no ejecuta esa operación. Un clic posterior del usuario puede registrar intención/resultado y confirmar el control del intento existente si todas las guardas actuales pasan; no vuelve a almacenar ni reanuda el lote automáticamente. Los marcadores de otras incertidumbres siguen bajo consolidación A.

## Pruebas

Antes: regresión nativa falla con public reconciliation did not resolve target; browser falla porque el botón no existe dentro del panel. Después: ambas aprobadas.

46 pruebas aprobadas, cero fallos/omisiones: harness completo .NET, revisión, restauración, API/browser, flujo final y alcance del despliegue. Incluyen V1 sin intención y listado ya correcto, resultado durable validado antes de persistir reconciliación, cero UPDATE documental, cero almacenamiento adicional; V2 con listado original/final y autorización revocada; texto correcto sin retorno durable rechazado. Se conservan los cortes de acuse/pérdida de respuesta del pipeline anterior. La prueba de asignación incluye em dash y tildes con puerto SQL que reproduce latin1/cp1252, sin conexión real.

Cinco casos browser de revisión: escape/consulta sin efectos, verificación visible con lista994 y viewport1108×844, confirmación, incertidumbre y permiso denegado. La nueva acción emite exactamente una solicitud ReconciliarRecurso con lote76/intento19093/revisión10 en el fixture; no llama AvanzarLote, RestaurarMetadatosDocumento o ReanudarLote. Una respuesta incierta no se presenta como éxito.

Build completo aislado:0 errores/309 advertencias. Candidato `9e5814a4a1ef8f92f3063669a0325c63601d3eecdcf93c710b7c6189b04cbb65`; retorno compatible `40eff13a612fea929b93d71db728fa96a7e9ef0efcb727d8b16b56da98c9fec8`. Lectores de cuatro protocolos en ambos binarios y60 vectores de dirección nativa aprobados. Los ensayos usan NTFS real y dobles SQL; no acreditan integración mutable MySQL o E2E autenticada.

La baseline observada al compilar era `1d2fc6698d512289fe298d4e2ddc3544a7d25f40122d16c5c8b39c9c1b068a70`, diferente del candidato histórico22f9ec68 del corte39. Se conserva sin atribuir su compilación ni certificarla como retorno. El build aislado no cambió DLL/PDB/config activos. Los cambios de JS/ASPX pertenecen a la carpeta fuente que IIS comparte; el paquete los inventaría junto con los binarios.

## Instalación y prueba manual

Ventana propia8891509f46dc97788354d7c0f15fc2e8 y paquete e3a8f16dbe3dceef18d9a19392c6ef41 autorizados/consumidos: PASS/committed. Se verificaron seis assets instalados,1015 inputs compilados,12 respaldos originales y12 copias compatibles. Tres observaciones AppDomain cero bajo mantenimiento propio antes de instalar, mantenimiento retirado y tres GET públicos HTTP200 con controles de acceso. Se conservan identidad y ACL de ICWork. Cero SQL/login/operaciones documentales y sin reiniciar pool. Se preservó la baseline observada1d2fc669...; retorno compatible calificado40eff13a.... No se reutilizó204b ni otra ventana histórica.

Tras instalar: Ctrl+F5, consultar lote76, revisar archivo9678 y pulsar Verificar intento en el mismo panel. El éxito debe reflejar el cierre del recurso y conservar documento11455, inventario32858, PDF, originales y los demás archivos. Coincidencia de revisión, pruebas locales y disponibilidad de IIS no sustituyen ese resultado real. Continúan pendientes8.6,14.3,14.4,15.3 y15.4; no se archivó el cambio ni se declaró resuelto9678.
