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

B-01 está resuelto por procedencia documentada, sin modificar ClassAlmacenamiento. Se publicó en GestorIA con autorización explícita y verificación de cinco archivos; detalle en05. El smoke real autenticado ya pasó en ambos casos: tres sellos y ausencia de resultados con aviso comprensible. B-02 permanece para instalar/ejecutar el laboratorio controlado y autorizar un recurso ENLASE válido; las diez E2E completas siguen pendientes.

Producto instalado:f71b164a5bad0427be72ba1e8fedfd288ab3184d. Evidencia de fuente/binario y límites en05-PruebasEvidencia.md; consultas reales en07-SmokeRealYLaboratorio.md. Estado:29/34 tareas; integración controlada y aceptación final pendientes.

Publicación local autorizada: DLL y cuatro scripts aplicados en GestorIA,18/18 controles sin cambios y contrato ASMX HTTP real correcto. Casos locales220607/220610 consultados con SII real,18/18 controles iguales por consulta y seis intentos de telemetría comprobados. La navegación para retomar/cerrar tareas tiene efectos propios, separados del intervalo de consulta y documentados en07. El laboratorio está preparado y compilado; no instalado ni ejecutado.
