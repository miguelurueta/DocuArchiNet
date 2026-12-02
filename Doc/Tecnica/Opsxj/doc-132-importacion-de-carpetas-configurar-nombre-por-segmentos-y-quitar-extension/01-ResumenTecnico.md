# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Configurar nombre completo o segmentos y Quitar extensión únicamente para SEGUNDO_NOMBRE_DOCUMENTO del listado. Implementación local en feature/DOC-132, pendiente de aceptación real.

## Alcance y compatibilidad

Configuración opcional; nombre original define el título, DOC130 define el técnico. Se conserva el escritor compartido por hash, los índices, formato, bytes y JSON históricos sin configuración. No hay DDL nuevo. V1 publica retorno y estado recuperable atómicamente; V2 reutiliza su retorno durable.

[Acta y límites de implementación](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-implementacion-local-20261202.md). IIS actualizado con autorización; ventana real detenida. Ver [resultado y recursos conservados](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-ventana-autorizada-20261202.md#resultado-real-stopped-sin-retry). Sin aceptación E2E integral.
