# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Evidencia requerida

Base nativa 2/2, cliente serial 116/116 y caracterización histórica anteriores al producto. Durante implementación: regresión nativa 2/2, cliente 119/119, consumidores/streaming 3/3 y controles E2E sin red 108/108. Se conserva el fallo inicial de tiempo concurrente y los errores de configuración de los fixtures. Los resultados .NET incluyen dobles transaccionales/SQL/escritor y staging real, sin base de datos.

## QA/E2E WebForms

Runner DOC111 y controles DOC117 reutilizados; verifyKnownDocument distingue título y nombre técnico. La ventana autorizada876a7cd8127c terminó STOPPED sobre06b88e86:253HTTP/20SELECT/una sesión, perfil33/publicación53/plan118; cero ConfirmarPlan y AvanzarLote en el registro IIS del intervalo. Secretos liberados, sin retry. Comparador null/omisión corregido con reproducción previa fallida y136/136 protocolos locales PASS; el subcódigo real original se perdió y no se atribuye retrospectivamente una causa única. Almacenamiento y recuperación reales aún no acreditados;7.6 abierta.

[Acta local](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-implementacion-local-20261202.md) y [resultado real detenido](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-ventana-autorizada-20261202.md#resultado-real-stopped-sin-retry). IIS actualizado; sin aceptación E2E integral.
