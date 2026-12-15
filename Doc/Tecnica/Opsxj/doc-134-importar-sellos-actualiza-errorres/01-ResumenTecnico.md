# Diagnóstico y contexto de consultas SII — DOC-134

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Implementar localmente una corrección que distinga consulta vacía, rechazo y token vencido, conserve mensajes/referencia y elimine resultados pertenecientes a otra tarea. El alcance y pruebas proceden del ticket y del prompt 14; la versión local está implementada y verificada en los niveles indicados en05/06.

## Alcance y compatibilidad

D-01 a D-09 / RQ-01 a RQ-09 delimitan clasificador, cliente SII, DTO/ASMX, adaptadores JS/core/modal y telemetría. No se modifican almacenamiento, duplicados, endpoints legacy ni datos de negocio. Se conserva la experiencia moderna oficial, .NET Framework4.6.1, ExternalKey opaco y referencias autoritativas del servidor. Inventario en design.md; pruebas y bloqueos en 06-MatrizValidacion.md. El refinamiento aprobado no equivale a corrección desplegada o aceptación demostrada.

## Evidencia local de implementación

Regresión oficial final:554/554,0FAIL/0skip; frontend28/28; vecinos DOC-83:191/191. Chromium local:18 recorridos PASS. Harness .NET:101 aserciones y HTTP loopback PASS. E2E completa:20 variantes aprobadas de los IDs01..10, con las corridas y el fallo inicial conservados en08/09. Las suites se superponen; sus conteos no se suman. Build/publicación e integridad verificados; ambos laboratorios retirados.

B-01 y B-02 resueltos. Se publicó en GestorIA con autorización y verificación de cinco archivos; detalle05. El smoke SII real pasó en ambos casos. E2E01..09 y rechazo ENLASE están en08; tarea220609/villavicencio completó ENLASE positivo en09. Ninguna prueba importó documentos ni modificó ClassAlmacenamiento.

Producto instalado:f71b164a5bad0427be72ba1e8fedfd288ab3184d. Las fuentes posteriores de producto incluyen solo el método protegido de composición de consulta, probado en IIS. Evidencia final09-AceptacionENLASEYCierre.md; gobierno ligado al SHA de entrega. Matriz01..10 completa; sin bloqueos de aceptación pendientes.

Casos220607/220610 consultados con SII real;18/18 controles iguales por consulta. Laboratorios:18PASS/1FAIL inicial,1PASS dirigido del rechazo corregido y1PASS ENLASE positivo.414 comparaciones de control iguales en los intervalos medidos; cero importaciones. La navegación tiene efectos propios separados de las consultas. Aplicaciones/pools temporales retirados y cinco archivos principales íntegros.
