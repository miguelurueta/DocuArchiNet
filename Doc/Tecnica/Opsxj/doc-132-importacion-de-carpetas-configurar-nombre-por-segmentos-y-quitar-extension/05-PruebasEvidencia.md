# DOC-132 — Importación: nombre documental, diagnóstico y corrección de índices

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Evidencia requerida

126/126 tareas,11 requisitos y66 escenarios revisados. Se conservan base/caracterización/fallos esperados y las ejecuciones históricas en sus commits, sin convertir STOPPED en PASS. Producto final de7eb41ae1; commits posteriores de activación/aceptación son documentales. No se relanzan suites ni pruebas reales por actualizar esta documentación.

| Frontera | Evidencia vigente y alcance |
| --- | --- |
| .NET completo |2/2 PASS en native-full.log de grabación140117; código VB real, catálogo/persistencia/escritor dobles y staging real |
| Corrección de índices |19 contratos PASS, incluido catálogo con causa NOMBRE/comilla/pipe y cero escritor; reproducción fallida anterior conservada |
| Editor |20/20 Chromium PASS: escritorio/ancho reducido, nombre pendiente, confirmación conjunta, nombre inválido sin incidencias, copia explícita y caché, además de15 históricos |
| Regresión cliente |55/55 DOC120/130/131 PASS en client-final.log; sin login/SQL real |
| Recepción/guardas |94 pruebas locales PASS antes de17.4 y ensayo de restauración con guardián; no equivalen a E2E autenticada |
| Consumidores históricos |3/3 streaming/listado y pruebas de nombre documentadas en la verificación20261202; cubiertas también por el harness completo según su selector |
| Build final |.NET4.6.1 aislado, cero errores y308 advertencias con mismos códigos/conteos; hashes DLL97671274/PDB4df79cf9 |
| Aceptación del usuario |«aprobado el funcionamiento», registro2026-12-04T23:39:09Z sobre la interacción de nombre/índices; no acredita por sí solo todo el lote68 |

Logs privados excluidos: .tmp/doc132-video-20261204-140117/, .tmp/doc132-null-indices-20261204/ y las ventanas indicadas por las actas. No incluyen credenciales persistidas. Las referencias OPSXJ se vinculan al SHA documental actual después de comprobar que las fuentes funcionales no cambiaron desde las pruebas.

## QA/E2E WebForms

| Aceptación real | Resultado y límites |
| --- | --- |
| Nombre documental67/4133 |Un almacenamiento/reconciliación confirmados y PASS de lectura/reapertura4bb3556724ae; título79-CLIENTE/documento19274/inventario27314, sin segundo escritor. Los STOPPED de la cadena se conservan |
| Diagnóstico69/5155 |eff0fea4776a PASS:564HTTP/109SELECT/una sesión, rechazo previsto, causa/historia/cursor, corrección, un documento y recuperación del mismo intento |
| Índices70/5156 |Corrección conjunta confirmada, intento8017/documento5920/inventario27323 único. Control a091b5452646 PASS41SELECT/0HTTP/0efectos, valores/vínculos/historia SQL/original verificados. El productor conservó su STOPPED tras perder el acuse |
| Lectura optimizada |ac2a7447f9ee PASS: una consulta de índices680,1664ms,244HTTP/13SELECT/una sesión, cero efectos; no es benchmark de todo ALMACENAR |
| Recepción independiente71 |4241d47b9bb5 PASS:252HTTP/119SELECT/una sesión, un almacenamiento de A5157/intento8020/documento5921/inventario27324 y recepción B5158. A quedó INCIERTO por confirmación retenida, con retorno físico/durable e invariantes conservados; B sin escritor |
| Activación final |Pausa autorizada sólo de la aplicación, cuatro respaldos/ACL y símbolos en disco,503 propio durante592ms/mantenimiento retirado/sitio200. Dos GET sin autenticación, cero consultas de control/comandos de importación; no una nueva E2E de68/4141 |

No se provocó una caída física real ni se volvió a almacenar70/5156 o71/5157. Los cortes internos y carreras sin nueva autorización se acreditan localmente. La latencia histórica331,6s sigue sin caracterización global; la mejora medida es del catálogo. No se certifica despliegue remoto ni finalización total de68. [Matriz completa y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-aceptacion-final-20261204.md), [interacción final/activación/aprobación](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-grabacion140117-correccion-conjunta-20261204.md), [verificación original](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md).
