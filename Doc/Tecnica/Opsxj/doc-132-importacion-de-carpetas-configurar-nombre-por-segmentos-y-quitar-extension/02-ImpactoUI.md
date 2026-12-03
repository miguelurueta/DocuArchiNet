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

La interfaz usa sus componentes existentes: causas de catálogo cerrado, puntos de fase y etiquetas de campo/archivo autorizadas, tanto en aviso inmediato como en historia. Chromium comprueba causa específica y campo visibles sobre el pie con1021 archivos, foco y cero comandos al consultar. No se añaden botones, pantallas ni acciones de recuperación inferidas del diagnóstico.

Detalle y límites: `Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc132-diagnosticos-implementacion-20261203.md`. Evidencia local excluida en `.tmp/doc132-diagnostico-20261203/`. DOC-132 no está listo para cierre mientras sus dependencias sigan pendientes.
