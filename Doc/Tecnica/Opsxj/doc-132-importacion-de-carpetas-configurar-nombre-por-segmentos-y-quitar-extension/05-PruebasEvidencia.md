# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Evidencia requerida

Base nativa 2/2, cliente serial 116/116 y caracterización histórica anteriores al producto. Durante implementación: regresión nativa 2/2, cliente 119/119, consumidores/streaming 3/3 y controles E2E sin red 108/108. Se conserva el fallo inicial de tiempo concurrente y los errores de configuración de los fixtures. Los resultados .NET incluyen dobles transaccionales/SQL/escritor y staging real, sin base de datos.

## QA/E2E WebForms

Runner DOC111 y controles DOC117 reutilizados; verifyKnownDocument admite un título explícito separado del técnico y verifica también la lectura RA por IDs. El modo anterior conserva sus expectativas. No se ejecutó E2E autenticada ni se reutilizaron ventanas, cuentas o lotes anteriores. La preparación y ejecución de una ventana DOC132 nueva siguen pendientes de autorización de ambiente/recursos.

[Acta y límites de implementación](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-implementacion-local-20261202.md). Sin despliegue ni aceptación E2E real.
