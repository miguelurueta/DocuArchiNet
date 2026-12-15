# Diagnóstico y contexto de consultas SII — DOC-134

- Ticket: DOC-134
- Cambio OpenSpec: doc-134-importar-sellos-actualiza-errorres
- Clasificacion: cross_cutting (Transversal)

## Objetivo

Implementar localmente una corrección que distinga consulta vacía, rechazo y token vencido, conserve mensajes/referencia y elimine resultados pertenecientes a otra tarea. El alcance y pruebas proceden del ticket y del prompt 14; la versión local está implementada y verificada en los niveles indicados en05/06.

## Alcance y compatibilidad

D-01 a D-09 / RQ-01 a RQ-09 delimitan clasificador, cliente SII, DTO/ASMX, adaptadores JS/core/modal y telemetría. No se modifican almacenamiento, duplicados, endpoints legacy ni datos de negocio. Se conserva la experiencia moderna oficial, .NET Framework4.6.1, ExternalKey opaco y referencias autoritativas del servidor. Inventario en design.md; pruebas y bloqueos en 06-MatrizValidacion.md. El refinamiento aprobado no equivale a corrección desplegada o aceptación demostrada.

## Evidencia local de implementación

Regresión oficial:545/545,0FAIL/0skip; frontend28/28; vecinos DOC-83:191/191. Chromium local:18 recorridos PASS. Harness .NET compilado:101 aserciones y secuencia HTTP loopback PASS. Las suites se superponen; sus conteos no se suman. Build Debug/Release y publicación aislada verificados.

B-01 está resuelto por procedencia documentada, sin modificar ClassAlmacenamiento. B-02 sigue pendiente de ambiente/cuentas/recursos; no se acredita ASMX autenticado, diez E2E completas ni smoke SII real. Posteriormente se publicó en GestorIA con autorización explícita y verificación de cinco archivos; detalle en05. La aceptación E2E permanece pendiente.

Producto verificado:f71b164a5bad0427be72ba1e8fedfd288ab3184d. Evidencia de fuente/binario y límites en05-PruebasEvidencia.md. Estado:28/34 tareas; integración autenticada y aceptación final pendientes.

Publicación local autorizada: DLL y cuatro scripts aplicados en GestorIA,18/18 controles sin cambios y contrato ASMX HTTP real correcto. Casos locales identificados:220607/220610. Pendiente ingreso manual posterior a la recarga para consultas SII reales;28/34 tareas.
