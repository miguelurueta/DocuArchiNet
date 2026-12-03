# DOC-132 — Nombre del listado documental

- Ticket: DOC-132
- Cambio OpenSpec: doc-132-importacion-de-carpetas-configurar-nombre-por-segmentos-y-quitar-extension
- Clasificacion: cross_cutting (Transversal)

## Superficies UI

Editor con modo completo, segmento único o varios, separador literal, posiciones visibles desde 1 y Quitar extensión. Ensayo usa resultado del servidor; la revisión muestra el título por archivo como texto escapado antes de confirmar.

## Validacion visual

Suites locales del editor y revisión segmentada ampliadas; selección cliente/Chromium119/119 PASS frente a116 de base. Se conservaron las pruebas DOC130/DOC131. Navegador real en IIS comprobó consulta/reapertura del lote67 sin modificar su checkpoint; lectura RA/DA verificó79-CLIENTE. El editor se validó en Chromium controlado; no se atribuye al usuario aceptación visual manual.

[Verificación final y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-verificacion-final-20261202.md).45/45 tareas; pruebas finales sobre los mismos IDs, sin repetir almacenamiento ni corrección.

## Ampliación de diagnóstico — 2026-12-03

Reapertura posterior por grabación120018:95/96 tareas,17.4 pendiente. La reserva de recepción independiente no admitía el estado PENDIENTE_VERIFICACION que sí ofrecía el cliente. Corrección73edcedd activa en IIS, motivos concretos y referencias API/Vista actualizadas para evitar caché antigua.51 grupos/2nativas/72cliente y5browser adicionales PASS. El4134 conserva una incertidumbre histórica sin causa acreditada. Ver doc132-video120018-recepcion-independiente-20261203.md; el estado92/92 siguiente corresponde al checkpoint anterior.

Estado final:92/92 tareas. Candidato activo en IIS local; E2E real eff0fea4776a PASS sobre lote69/archivo5155, un documento, causa/historia/cursor y recuperación del mismo intento verificados.564HTTP/109SELECT/una sesión, exit0 y secretos liberados. Detalle en doc132-diagnosticos-e2e-20261203.md. Los párrafos siguientes conservan la preparación y sus límites históricos.

La interfaz usa sus componentes existentes: causas de catálogo cerrado, puntos de fase y etiquetas de campo/archivo autorizadas, tanto en aviso inmediato como en historia. Chromium comprueba causa específica y campo visibles sobre el pie con1021 archivos, foco y cero comandos al consultar. No se añaden botones, pantallas ni acciones de recuperación inferidas del diagnóstico.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. Las dependencias15.3/16.7 están resueltas; la aceptación real y sus límites constan en doc132-diagnosticos-e2e-20261203.md.

## Continuación local de índices — 2026-12-03

Editor separado Corregir índices, anterior/propuesto, nombre opcional, motivo y confirmación. Mantiene filtros/foco; acuse incierto conserva solicitud/clave y exige consulta. API/Vista/controlador usan doc132-indices-20261203-1. La capacidad depende del backend nuevo, aún no activo.
