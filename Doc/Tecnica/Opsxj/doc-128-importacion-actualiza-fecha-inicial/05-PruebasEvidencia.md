# DOC-128 — Pruebas y evidencia de fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación local verificada; aceptación autenticada de DOC-128 no ejecutada.

## Evidencia requerida

Se exige unit, manual_qa, build, e2e y documentation. Estado35/36 tareas; 7.7 sigue abierta. EJECUTADO_OK: arnés .NET existente2/2 y regresión JS/cliente/navegador/soporte164/164, sintaxis18 archivos y build real net461 con cero errores y308 advertencias del proyecto. La ampliación final del mismo caso de navegador también pasó y no se cuenta otra vez. D-RI-07 confirma10 archivos/24 funciones intactos.

La [evidencia por FI-01–FI-14](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md) detalla comandos, alcance y límites. Las expectativas sintéticas de13 documentos/huellas se capturaron antes de ampliar modelos y se conservaron. Se prueban comportamiento y round-trip de código de producción, sin acreditar persistencia por presencia de cadenas.

Build MSBuild del proyecto real Debug/AnyCPU net461 con salidas/intermedios en .tmp/doc128-build, sin sustituir DLL activas; el arnés aislado no lo reemplaza. Logs y datos de ejecución permanecen excluidos de Git. No quedan fallos locales abiertos.

## QA/E2E WebForms

QA local de DOM y Chromium con transporte sintético: calendario vacío/requerido, fecha visible/revisada/recuperada, nuevo ticket/clave al cambiar, partes anteriores intactas, descarte de respuestas tardías, ancho móvil y ausencia de fecha en localStorage. No es una declaración humana ni aceptación contra IIS/MySQL.

Suites reales existentes preparadas: DOC110 añade FI-03 únicamente si el fixture explícito usa IMPORTACION y ejemplo tipado. DOC111 acepta fechaInicialImportacion opcional en su perfil autorizado y comprueba ValoresPlan, fecha física y replay. DOC114 conserva la propiedad en su comparación del manifiesto. Se reutilizan autenticación, configuración, validadores, SELECT y reporteros actuales, sin runner/Playwright/.env paralelo.

NO_EJECUTADO: aceptación autenticada y regresión documental real FI-01–FI-14. Falta autorización explícita de ambiente, cuentas, datos y efectos conforme a AGENTS.md y al runbook vigente. Las ventanas de otros tickets no se heredan; no se activaron gates. Mantener7.7 abierta y bloquear archivo/declaración operativa hasta contar con esa evidencia.

No se ejecutaron SQL real, cargas, cambios de permisos o despliegue. Los resultados locales complementan la integración requerida y no la sustituyen. D-11/RQ-11 conservan esa obligación.
