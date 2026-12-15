# Diagnóstico y contexto de consultas SII — DOC-134

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Implementar localmente una corrección que distinga consulta vacía, rechazo y token vencido, conserve mensajes/referencia y elimine resultados pertenecientes a otra tarea. El alcance y pruebas proceden del ticket y del prompt 14; la versión local está implementada y verificada en los niveles indicados en05/06.

## Alcance y compatibilidad

D-01 a D-09 / RQ-01 a RQ-09 delimitan clasificador, cliente SII, DTO/ASMX, adaptadores JS/core/modal y telemetría. No se modifican almacenamiento, duplicados, endpoints legacy ni datos de negocio. Se conserva la experiencia moderna oficial, .NET Framework4.6.1, ExternalKey opaco y referencias autoritativas del servidor. Inventario en design.md; pruebas y bloqueos en 06-MatrizValidacion.md. El refinamiento aprobado no equivale a corrección desplegada o aceptación demostrada.

## Evidencia local de implementación

Regresión oficial actual:549/549,0FAIL/0skip; frontend28/28; vecinos DOC-83:191/191. Chromium local:18 recorridos PASS. Harness .NET compilado:101 aserciones y secuencia HTTP loopback PASS. Las suites se superponen; sus conteos no se suman. Build Debug/Release y publicación aislada verificados; preparación del host controlado compilada, sin instalar.

B-01 está resuelto por procedencia documentada, sin modificar ClassAlmacenamiento. Se publicó en GestorIA con autorización explícita y verificación de cinco archivos; detalle en05. El smoke real autenticado pasó en ambos casos. El laboratorio autorizado acreditó E2E01..09 y rechazo ENLASE; fue retirado conservando evidencia. B-02 permanece únicamente por un recurso ENLASE válido para el recorrido10 positivo y el cierre integral; detalle08.

Producto instalado:f71b164a5bad0427be72ba1e8fedfd288ab3184d. Fuentes del laboratorio7787ef65, con ajustes del arnés documentados en08. Evidencia en05/07/08. Estado:30/34 tareas; falta el recorrido ENLASE positivo para aceptación final.

Publicación local autorizada: DLL y cuatro scripts aplicados en GestorIA. Casos220607/220610 consultados con SII real;18/18 controles iguales por consulta. Laboratorio: primera corrida18PASS/1FAIL y corrección del test negativo ENLASE1PASS, sin repetir los casos aprobados.396 comparaciones de controles iguales; cero importaciones. La navegación tiene efectos propios separados de las consultas. Laboratorio/pool retirados; cinco archivos principales íntegros. No se declara completa la matriz01..10 mientras falte el ENLASE válido.
