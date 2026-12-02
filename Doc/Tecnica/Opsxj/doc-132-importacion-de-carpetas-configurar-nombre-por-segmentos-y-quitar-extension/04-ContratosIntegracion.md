# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Contratos e integraciones

No endpoint público nuevo. Propiedades opcionales del perfil/resultado, prueba por IDs y puertos internos tipados para intención/DA/acuse. UPDATE de una columna en destino DA, commits RA y DA separados.

## Persistencia y origen

Reutilizar configuracion_doc, resultado y fragmentos, diario detalle_doc con tipos propios; no DDL previsto. Falta de capacidad física impide escritor; controles de lectura SELECT sin reparación.

Inspección y diseño sobre 58834545, perfil legacy-webforms-vb. [Matriz, fuentes y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-refinamiento-20261202.md). Estado de entrega: refinamiento técnico; implementación y validación de ambiente sin ejecutar.
