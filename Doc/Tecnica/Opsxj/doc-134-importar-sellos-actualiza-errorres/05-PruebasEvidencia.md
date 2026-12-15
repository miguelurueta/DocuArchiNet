# Evidencia local DOC-134 y límites de aceptación

Ticket:DOC-134. Cambio:doc-134-importar-sellos-actualiza-errorres. Clasificación:cross_cutting.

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
| Integración ASMX autenticada, diez E2E completas y smoke SII real | BLOQUEADO/B-02 | No hay alcance de ambiente/cuentas/recursos; no ejecutados |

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
