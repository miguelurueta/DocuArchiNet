# DOC-128 — Pruebas y evidencia de fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación local y ventana inicial verificadas; PLAN-FI-NEG fallido por HTTP500 en object-date; aceptación integral pendiente.

## Evidencia requerida

Se exige unit, manual_qa, build, e2e y documentation. Estado35/36 tareas; 7.7 sigue abierta. EJECUTADO_OK: arnés .NET existente2/2 y regresión JS/cliente/navegador/soporte164/164, sintaxis18 archivos y build real net461 con cero errores y308 advertencias del proyecto. La ampliación final del mismo caso de navegador también pasó y no se cuenta otra vez. D-RI-07 confirma10 archivos/24 funciones intactos.

La [evidencia por FI-01–FI-14](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md) detalla comandos, alcance y límites. Las expectativas sintéticas de13 documentos/huellas se capturaron antes de ampliar modelos y se conservaron. Se prueban comportamiento y round-trip de código de producción, sin acreditar persistencia por presencia de cadenas.

Build MSBuild del proyecto real Debug/AnyCPU net461 con salidas/intermedios en .tmp/doc128-build, sin sustituir DLL activas; el arnés aislado no lo reemplaza. Logs y datos de ejecución permanecen excluidos de Git. No quedan fallos locales abiertos.

## QA/E2E WebForms

QA local de DOM y Chromium con transporte sintético: calendario vacío/requerido, fecha visible/revisada/recuperada, nuevo ticket/clave al cambiar, partes anteriores intactas, descarte de respuestas tardías, ancho móvil y ausencia de fecha en localStorage. No es una declaración humana ni aceptación contra IIS/MySQL.

Ampliación posterior a9f0c80e4:179/179 pruebas locales PASS (incluye los dos ensayos nativos), nuevo build real net461 con cero errores/308 advertencias y descubrimiento de16 tests en las cuatro suites reales. [Detalle de integración y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#reutilizacion-e2e).

Suites existentes conectadas: DOC110 --import-date selecciona FI-03 con consola/DSN SELECT compartidos; DOC111 conserva y exige importDateVerified, además de comprobar ValoresPlan, fecha física y replay; DOC114 PLAN-FI selecciona las parejas clásica/segmentada, dos fechas y negativos con fragmentos persistidos verificados; DOC113 UI-FECHA comprueba calendario, foco, móvil y dos revisiones. Todos sin retries. El antiguo --confirm de DOC113 se bloquea antes del login porque el botón moderno inicia efectos documentales completos. Se reutilizan autenticación, configuración, validadores, SELECT y reporteros actuales, sin runner/Playwright/.env paralelo. La revisión local detectó y corrigió el foco del calendario; recurso cliente versionado a doc128-fecha-inicial-20261127-2.

La ventana real autorizada terminó en IIS local HTTPS/GESTOR, cuenta141/empresa2/nivel7/gabinete10: perfil30/version47. FI-03, preparación clásica/segmentada y calendario tienen resultados reales. Dos lotes58/59 y cuatro expedientes/documentos: fechas físicas2024-02-29 y2025-04-01 correctas; publicación24/38 conservada. El primer REC falló después de sus escrituras/replay al reabrir el lote58; su continuación --verify-lot pasó solo por lectura. El segundo REC pasó con replay/reapertura. Se conservan los fallos originales de selección/tiempo/navegación y la procedencia de las continuaciones. [Resultado y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#resultado-e2e-autorizada). Credenciales liberadas, consola cerrada y autorización consumida. Regresión final181/181 PASS. Las ventanas de otros tickets no se heredan. La cobertura integral FI-01–FI-14 sigue pendiente: mantener7.7 abierta y bloquear archivo/declaración operativa integral.

La ventana conserva SQL exclusivamente SELECT y efectos de negocio por los endpoints existentes. Cero cambios de permisos, borrados o despliegues. Los resultados locales complementan la integración real y no la sustituyen. D-11/RQ-11 conservan esa obligación.

Continuación de7.7 preparada: PLAN-FI-NEG en DOC114 existente,17 rechazos de contrato/parcial/histórico y preflight SELECT de origen/política. Cuatro ensayos locales nuevos; regresión final185/185 PASS. El --list real separa exactamente un test por selector PLAN-FI/PLAN-FI-NEG. No hubo nueva integración real en esta preparación. [Auditoría de reutilización, casos y ventana propuesta](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#preparacion-restante-77): manifiesto PREPARED_NOT_AUTHORIZED, máximo1 publicación parcial nueva,17 intentos y cero efectos documentales. Este bloque no cubre por sí solo los demás pendientes de7.7.

Resultado posterior autorizado PLAN-FI-NEG: FALLIDO en el caso13 object-date por HTTP500 sin envoltura de dominio; doce rechazos anteriores PASS con controles SELECT. Se conserva la copia parcial31/48. Array y tres casos posteriores, además del postflight final, no se ejecutaron tras la parada. Reproducción local con DTO de la DLL activa: objeto/array fallan en JavaScriptSerializer antes del método y su guard cerrado. [Detalle y límites](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#resultado-plan-fi-neg). Credenciales liberadas, sin retry ni despliegue. Soporte84/84 tras corregir el supuesto histórico LOTE; ese PASS local no sustituye el fallo real del dispatcher.7.7 sigue abierta.
