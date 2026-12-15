# Evidencia local DOC-134 y límites de aceptación

Ticket:DOC-134. Cambio:doc-134-importar-sellos-actualiza-errorres. Clasificación:cross_cutting.

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting

## Evidencia requerida

Unit:554/554 y101 aserciones .NET; build:MSBuild/paquete e integridad; documentation:01..09 y trazabilidad; e2e:matriz01..10 completa; manual_qa:revisión técnica de capturas IIS por Codex, sin atribuir firma del usuario. El registro OPSXJ local liga estas cinco categorías al SHA de entrega. Los cortes históricos siguientes se conservan; resultado final en09-AceptacionENLASEYCierre.md.

## QA/E2E WebForms

Veinte variantes únicas aprobadas en tres corridas:18PASS/1FAIL inicial,1PASS del rechazo corregido y1PASS ENLASE positivo. El último utilizó220609/villavicencio, reciboS002470260, apertura/cierre/reapertura y18 controles iguales. Los dos casos SII reales pasaron. Evidencias, capturas, conteos y el fallo inicial quedan excluidos de Git; los laboratorios fueron retirados. B-01/B-02 resueltos.

## Corrida de implementación

La instrucción «continua» habilitó implementación y pruebas locales. No habilitó un ambiente ni cuentas concretas para E2E autenticadas. Producto verificado en commit f71b164a5bad0427be72ba1e8fedfd288ab3184d; base26872d69. Las modificaciones posteriores de documentación no cambian esas fuentes. Evidencia detallada local excluida en.tmp/doc134-refinement; capturas Chromium sintéticas en tools/e2e/artifacts/test-results.

| Nivel/comando | Resultado | Límite |
| --- | --- | --- |
| tools/validation/Verify-ImportarServicioWebModern.ps1 |545PASS/0FAIL/0skip;128 archivos | Incluye las suites nuevas y regresión; no son545 E2E |
| tools/validation/Verify-ImportarServicioWebFrontend.ps1 |28PASS/0FAIL/0skip | Subconjunto superpuesto con la anterior |
| npm.cmd --prefix tools/e2e run test:doc83:regression |191PASS/0FAIL/0skip | Contratos/políticas y flujos vecinos; también se superpone |
| Harness .NET compilado por query-diagnostics.behavior.test.cjs |101 aserciones PASS; DOC134_LOOPBACK_PASS | Clasificador/mapper/cliente/transporte/telemetría; ASMX real compilado: contrato de fallo y entrada inválida |
| npm.cmd --prefix tools/e2e run test:doc134:browser -- --reporter=list |18PASS/0FAIL/0skip | Nivel B, markup y scripts productivos; fetch ASMX simulado |
| MSBuild Debug/Release y FileSystem aislado | PASS; inventario y hashes en verificación local | Sin despliegue IIS; excluir Web.config/transforms, tools,tests,Doc,staging |
| openspec.cmd validate doc-134-importar-sellos-actualiza-errorres --strict | PASS al consolidar evidencia | Validación de artefactos, no aceptación funcional |
| Integración ASMX→stub y E2E01..09 | PASS | Laboratorio autorizado y ejecutado;18variantes PASS;08 |
| E2E ENLASE rechazo / contexto válido | PASS ambos | Rechazo1PASS tras corregir test; positivo1PASS con220609/villavicencio;08/09 |
| Smoke autenticado SII real | PASS posterior a publicación | Ambos casos y controles completos en07-SmokeRealYLaboratorio.md |

La matriz06 conserva los diez recorridos obligatorios. No se suman las suites superpuestas ni se presenta el mocking del ASMX como renovación backend E2E. El cliente compilado sí recorrió HTTP real loopback contra el stub sintético y el servidor contó exactamente TOKEN0000,QUERY9998,TOKEN0000,QUERY0000.

## Resolución trazada de B-01

Baseline sobre928e794c:534 pruebas,530PASS/4FAIL/0skip. Los cuatro archivos de invariancia comparaban ClassAlmacenamiento con blob78e9fcd8bdd2325043a5b024db7eef49277fb76f (DOC-81); actualc1cbbd757afc5a0d67cc22f24022aa4e13cf0510 ya era idéntico a origin/main antes de DOC-134. Revisión de todo el diff:137 inserciones/19 eliminaciones, en radicación clásica/PreAlmacenaDocumentosRadicacion, carga de producción y diagnóstico del escritor; no en AlmacenaDocumentoTareaWorkflow.

Procedencia por ruta desde DOC-81:57d43b4f controles compartidos/radicación;f7171925 DOC-85;822f373d DOC-88;9ccf6fc7 DOC-90;d6fe8b46 DOC-132. Se revisaron los hunks completos, sin atribuir el diff agregado a un único ticket. La función AlmacenaDocumentoTareaWorkflow es idéntica entre ambos blobs; SHA256 73b5378a81227299a247e44506a8886e5a6ed194ab2a705a2d8dd84a66d36b0f. git diff de ClassAlmacenamiento está vacío. La corrección de las cuatro expectativas conserva el hash estricto del archivo completo, sin omitir casos ni modificar el escritor. Sus14 casos pasan. Esta es una actualización trazada de una expectativa histórica, no una eliminación de la protección.

La suite vecina reveló además una expectativa de DOC-83 anterior a la condición scanner-link-overlay-ui ya presente en HEAD del runner (historial10a90155); se ajustó la comprobación exacta a las tres condiciones existentes. El runner no se cambió. Las comprobaciones DOC-82 siguen las versiones de los tres assets UI actualizados por este ticket. Ninguna rama de autorización o escritura se relajó.

## Publicación, seguridad y rollback

MSBuild del proyecto .NET Framework4.6.1 incluye exactamente las tres nuevas fuentes Compile. Versiones de los cuatro scripts modificados:20261215-doc134query1. Perfil FileSystem local excluido configura ExcludeFromPackageFiles para Web.config/Web.Debug.config/Web.Release.config y ExcludeFromPackageFolders para herramientas/pruebas/documentación/staging; TransformWebConfigEnabled y AutoParameterizationWebConfigConnectionStrings deshabilitados. Se validan todos los scripts registrados contra el paquete por SHA256 y el binario publicado contra el Release. Nunca se imprime configuración ni valores de conexiones. Los warnings heredados de la solución permanecen; cero errores de compilación.

Rollback: restaurar juntos binarios y assets de la versión previa. No requiere cambios de datos ni activación legacy. Revertir reintroduce mensajes genéricos y riesgo de resultados de contexto anterior. El paquete es una verificación local, no un despliegue autorizado ni un paquete con configuración de ambiente.

## Sellado de la verificación local

UTC:2026-12-15T13:11:43.010Z. Fuentes del manifiesto local comparadas contra el contenido Git del commit de producto; coincidencia SHA256. Fixtures:28 casos. Scripts registrados/publicados:22, comparación byte a byte por SHA256. DLL Release/publicada SHA256:b5648efc4aaf79449aee0ae255f7ebb546155a89f4c644fa52e1932bc5befeb1.

El perfil de publicación aislado añade el ensamblado compilado desde la salida temporal como FilesForPackagingFromProject con DestinationRelativePath=bin\$(TargetFileName), después de PipelineCollectFilesPhase. Esto evita excluir la DLL al filtrar staging.tmp. La primera comprobación detectó esa exclusión; se corrigió el perfil local y la comprobación final pasó. No se modificó el perfil compartido ni se desplegó IIS.

Inventario completo ligado al commit: 14 archivos de producto/proyecto cambiados desde26872d69, además de las suites de prueba versionadas. Fuentes locales iguales a sus objetos Git; hashes individuales en el manifiesto local excluido.

## Publicación local autorizada y verificada

El usuario autorizó la actualización preparada de cinco archivos en C:\inetpub\GestorIA: DLL principal y core/UI/mapper/adapter SII. Producto f71b164a5bad0427be72ba1e8fedfd288ab3184d; fechaUTC 2026-12-15T13:55:40.5952934Z. Se verificaron respaldos antes de copiar y hashes después; el marcador temporal app_offline.htm fue retirado. La DLL instalada coincide con SHA256 b5648efc4aaf79449aee0ae255f7ebb546155a89f4c644fa52e1932bc5befeb1; ReflectionOnly confirma SiiQueryResultClassifier, ImportQueryPresentationCatalog y QueryItemsResponseDto.MensajeVisible. No se modificaron configuración ni datos por SQL; no se reinició el pool compartido. La aplicación se recargó y su sesión requiere un nuevo ingreso manual.

Controles antes/después de publicación:18 SELECT en cada snapshot,9 controles por cada una de dos tareas;18/18 huellas y conteos iguales en estado de tarea, intenciones, elementos, transiciones, expedientes, relaciones, caché, índices y auditoría de las tareas. Los archivos de ejecución y respaldos quedan excluidos en.tmp/doc134-refinement. La consulta adicional de preparación confirmó ambas tareas en el DSN; no se imprimieron credenciales ni conexiones.

La ventana elegida inicialmente estaba en https://localhost/GestorIA/gestor.aspx y no exponía automatización. Se abrió una ventana Edge controlada con contexto no persistente e ingreso manual. Antes de publicar, dos consultas de identidad/contexto respondieron HTTP200/200 y confirmaron la cuenta indicada por el usuario; no se leyeron contraseñas ni se exportaron cookies. En su bandeja se ubicaron los casos reales siguientes; el perfil histórico de220585 no se usó para reemplazarlos.

| Caso localizado | Tarea local | Recibo | Código de barras | Estado de consulta SII tras publicación |
| --- | --- | --- | --- | --- |
| Con sellos |220607|S002470180|18333884|PASS:3filas, recibo correcto|
| Sin resultados |220610|S002554261|18357362|PASS:0filas, aviso informativo específico|

El ASMX publicado se comprobó por HTTP real con request:null: HTTP200, Error.Codigo=INVALID_REQUEST, Items=[], campo aditivo MensajeVisible y mensaje de catálogo presentes. No llamó SII ni ejecutó importaciones. Es evidencia de publicación/contrato, no del listado autenticado ni de los diez recorridos completos.

El corte de publicación inicialmente dejó la ventana en el formulario de acceso. Tras el ingreso manual se completaron las consultas reales descritas en07. Las E2E completas con negativos controlados siguen pendientes. La autorización de esta publicación no concede inyectar fallos al proveedor real o modificar configuración/datos de negocio.

## Verificación posterior al smoke y preparación del laboratorio

Regresión actual:549/549,129 archivos,0FAIL/0skip; incluye cuatro pruebas HTTP nuevas del stub. Frontend28/28 y DOC-83:191/191,0FAIL/0skip. El harness productivo mantiene101 aserciones y DOC134_LOOPBACK_PASS. C# del host compila contra el ensamblado productivo. En el corte inicial Check dio Installed=False; la autorización posterior permitió ejecutar la cadena autenticada y retirar el host, detalle08.

La primera regresión de esta preparación dio544PASS/1FAIL: una expectativa textual buscaba ResolveProvider dentro de QueryItems, que ahora llama ResolveQueryProvider. La corrección exige el resolver exacto según método, el orden posterior a TryBuildImportContext y referencias confiables, y delegación directa del método protegido al resolver original. Se conservó el fallo inicial en regression-lab-prepared.log; la repetición pasó545/545 antes de agregar las cuatro pruebas del stub. No se relajó la validación de permisos ni se omitió la prueba.

Chromium local mantiene18/18 PASS. La primera invocación de este corte imprimió18passed pero PowerShell terminó1 por una advertencia de Node al heredar NO_COLOR y FORCE_COLOR simultáneamente; no fue un fallo de aserción. Se conservó browser-lab-final.log. La repetición con entorno de color coherente y código del proceso hijo comprobado dio exitCode=0,18passed, sin cambiar ni reintentar casos fallidos del runner. Evidencia: browser-lab-clean.log.

El único ajuste posterior de producto es el punto de composición protegido del ASMX para pruebas, cuya implementación por defecto conserva el resolver original. GestorIA continúa con la DLL publicada f71; la compilación del laboratorio contiene este ajuste. Ese binario no reemplazó el principal. Inventario/operación en07 y ejecución real en08. Estado30/34 tareas, sin cierre ni merge mientras falte ENLASE positivo.

Laboratorio autorizado: primera corrida18PASS/1FAIL/0skip, repetición exclusiva del test corregido10b1PASS/0FAIL/0skip.396 comparaciones de control iguales,25tokens/24consultas sintéticas,49intentos y2fallbacks. Aplicación/pool propios retirados y cinco hashes principales intactos. No se repitieron suites ya aprobadas: las modificaciones posteriores afectan solo lanzamiento y comprobación negativa del arnés, verificadas mediante esa E2E dirigida, comprobaciones de sintaxis y validación OpenSpec/OPSXJ. No son cambios adicionales al producto que aprobó549regresiones.
