# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Configurar nombre completo o segmentos y Quitar extensión únicamente para SEGUNDO_NOMBRE_DOCUMENTO del listado. Implementación y validación real completadas en feature/DOC-132;45/45 tareas.

## Alcance y compatibilidad

Configuración opcional; nombre original define el título, DOC130 define el técnico. Se conserva el escritor compartido por hash, los índices, formato, bytes y JSON históricos sin configuración. No hay DDL nuevo. V1 publica retorno y estado recuperable atómicamente; V2 reutiliza su retorno durable.

[Verificación final y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md). IIS actualizado; lote67/archivo4133, documento19274/inventario27314. Validación por cadena de ventanas: almacenamiento/reconciliación confirmados y PASS posterior de lectura/reapertura, sin segundo escritor.

## Ampliación de diagnóstico — 2026-12-03

Ampliación D-09/RQ-09 solicitada después de la entrega original: DIAG-IC01–25 implementan diagnóstico por etapa/campo conservando estados, códigos y efectos. DIAG-IC26 traduce nueve códigos legacy y, tras la aprobación acotada del2026-12-03, observa el Catch compartido con captura activa y protección ante fallo del diagnóstico.15.3 queda validada localmente;16.7 sigue pendiente. La aceptación histórica45/45 no acredita esta ampliación. El candidato nuevo no está activo en IIS.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. DOC-132 no está listo para cierre mientras sus dependencias sigan pendientes.
