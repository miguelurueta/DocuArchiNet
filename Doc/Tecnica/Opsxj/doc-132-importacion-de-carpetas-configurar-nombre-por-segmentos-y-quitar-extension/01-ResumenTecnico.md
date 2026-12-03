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

Reapertura posterior por grabación120018:95/96 tareas,17.4 pendiente. La reserva de recepción independiente no admitía el estado PENDIENTE_VERIFICACION que sí ofrecía el cliente. Corrección73edcedd activa en IIS, motivos concretos y referencias API/Vista actualizadas para evitar caché antigua.51 grupos/2nativas/72cliente y5browser adicionales PASS. El4134 conserva una incertidumbre histórica sin causa acreditada. Ver doc132-video120018-recepcion-independiente-20261203.md; el estado92/92 siguiente corresponde al checkpoint anterior.

Estado final:92/92 tareas. Candidato activo en IIS local; E2E real eff0fea4776a PASS sobre lote69/archivo5155, un documento, causa/historia/cursor y recuperación del mismo intento verificados.564HTTP/109SELECT/una sesión, exit0 y secretos liberados. Detalle en doc132-diagnosticos-e2e-20261203.md. Los párrafos siguientes conservan la preparación y sus límites históricos.

Ampliación D-09/RQ-09 solicitada después de la entrega original: DIAG-IC01–25 implementan diagnóstico por etapa/campo conservando estados, códigos y efectos. DIAG-IC26 traduce nueve códigos legacy y, tras la aprobación acotada del2026-12-03, observa el Catch compartido con captura activa y protección ante fallo del diagnóstico.15.3 queda validada localmente;16.7 sigue pendiente. La aceptación histórica45/45 no acredita esta ampliación. El candidato nuevo no está activo en IIS.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. Las dependencias15.3/16.7 están resueltas; la aceptación real y sus límites constan en doc132-diagnosticos-e2e-20261203.md.

## Continuación local de índices — 2026-12-03

Implementación local D-11: corregir índices ARCHIVO/TEXTO elegibles antes del primer guardado, con nombre opcional conjunto y valores históricos intactos. No está activada ni aceptada en ambiente real; tareas17.4/18.18/18.19/18.20 pendientes.
