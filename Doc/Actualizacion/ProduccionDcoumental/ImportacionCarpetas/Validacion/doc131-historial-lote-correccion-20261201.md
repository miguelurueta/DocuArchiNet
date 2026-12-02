# DOC-131 — Corrección del historial observada en grabación, 2026-12-01

[Ajuste posterior del filtro por archivo](doc131-historial-archivo-correccion-20261201.md): la segunda grabación confirmó lote/carpeta y aisló otro defecto en la relación de archivo con lote, corregido mediante raíz. Este documento conserva el primer corte y sus límites.

## Evidencia y causa

Revisión de la grabación local `Grabación 2026-12-01 100740-HISTORIAL-LOTE.mp4`,90.37s. Desde aproximadamente20s el lote64 figura COMPLETADO, documento19272/archivo4130/carpeta87; el panel muestra «No se pudo consultar el diagnóstico. El resultado de la importación se conserva». El mismo aviso aparece al consultar por carpeta, archivo y lote. No representa una página de historial vacía.

Lectura de campos permitidos del log IIS existente, sin autenticar ni repetir peticiones: `ConsultarDiagnosticosImportacion` devolvió HTTP500 en seis entradas15:06:13–15:07:34UTC,282–377ms. Se omitieron usuario, parámetros, cookies y cuerpos. Se confirmó el fallo HTTP de la consulta; no se obtuvo el mensaje SQL interno de esas respuestas.

Se encontraron dos defectos de producto:

1. `VinculosDiagnostico` generaba `SELECT 1 AS autorizado WHERE ...`. La condición sin tabla requiere `FROM DUAL` en MySQL5.1. La sentencia inválida es una causa concreta compatible con el HTTP500 observado; se corrigió sin ampliar autoridad ni cambiar parámetros o comprobaciones de pertenencia. [Sintaxis oficial MySQL5.1](https://docs.oracle.com/cd/E19078-01/mysql/mysql-refman-5.1/sql-syntax.html), [caso oficial de error al eliminar FROM DUAL](https://bugs.mysql.com/bug.php?id=35193).
2. `Captura.Vincular` copiaba usuario/empresa/nivel/sello pero omitía `RutaCanonica`. El autorizador real del repositorio exige esa ruta lógica no vacía; por ello un registro correctamente vinculado en memoria terminaba NO_CONFIRMADO al intentar persistir. Ahora se conserva en el contexto interno y se invalida la captura si cambia; no se incluye en la observación pública ni en el documento INSERT.

## Cambio y verificación

`MySqlImportacionCarpetasRepository.Diagnostico.vb`: se separó `SqlVinculosDiagnostico` para comprobar la sentencia realmente utilizada. Emite `SELECT 1 AS autorizado FROM DUAL WHERE ...`, conserva propietario/empresa/nivel, parámetros y coherencia plan/lote/raíz/archivo/intento. Un recurso sin lote sigue rechazado antes de SQL. Sin cambios en la definición de SQL11, tablas de negocio, predicados del diario o escritores.

`DiagnosticoOperacionImportacion.Persistencia.vb`: copia la ruta lógica necesaria exclusivamente para autoridad interna. El documento público mantiene sus campos y límites previos. No se almacena ruta física ni se rebaja la autorización.

Antes de corregir fallaron dos regresiones añadidas: contrato de sintaxis SQL y finalización mediante `ParametrosDiagnostico` real. La segunda devolvía NO_CONFIRMADO, aunque el doble anterior del repositorio lo aceptaba; esa frontera faltaba en las pruebas previas. Se conservaron ambos logs fallidos.

| Comprobación ejecutada | Resultado |
| --- | --- |
| Casos nativos DOC131 |25/25 PASS; autoridad real del contexto, SQL generado y lote completado sin historial incluidos; sin conexión MySQL |
| Harness nativo existente completo |2/2 PASS, incluye25 casos DOC131 y regresiones anteriores |
| Cliente/Chromium/contratos/E2E simulada |32/32 PASS:6 navegador DOC131,9 contratos DOC131,6 protocolo E2E DOC131 y11 regresiones DOC130 |
| Escenario de la grabación con API controlada |Lote COMPLETADO sin observaciones muestra «No hay un diagnóstico registrado»; no invoca confirmación, guardado, corrección, reanudación o recuperación |
| MSBuild completo net461 |Sin errores; advertencias heredadas conservadas en log; salida aislada |
| OpenSpec y mapa documental |Validación estricta PASS; fuentes regeneradas con el código final |

Logs y fotogramas excluidos en `.tmp/doc131-video-100740/`: `native-before-fix.log`, `contracts-before-fix.log`, `native-directed-final.log`, `native-full.log`, `client-final.log`, `build.log`; no se versionan credenciales, datos de ejecución ni la grabación.

## Activación y límites

DLL/PDB corregidos activados en la misma carpeta de IIS local, con hashes y ACL comprobados, dos respaldos de cada archivo y manifiesto propio. DLL activa `4d89ca8af54f3b02901c70f48325bc30a6a422ef279e94edac1deff5579d9333`; PDB `ab0e3e2ddcd69d65d05cb047e21daa1d2fde477b7996d9a1d1642ac07bcb31bb`. Estado ACTIVE en `.tmp/doc131-video-100740/activation/deployment.json`. El runtime anterior81e83ee6 se conserva en los respaldos. No se volvió a aplicar SQL ni se modificó el lote64.

Una petición GET sin autenticación a la entrada de la aplicación terminó HTTP200 después de activar. No acredita una consulta autenticada del historial ni persistencia real. Se requiere recargar la interfaz y consultar el historial para confirmar su respuesta en la sesión del usuario. No se inició E2E autenticada ni se tomaron credenciales o cookies;5.10/6.3 continúan abiertas,37/39 tareas.

Las observaciones anteriores al despliegue no se reconstruyen. Lote antiguo sin registro debe mostrar historial vacío cuando la capacidad está disponible. La ausencia de esquema mantiene el aviso de indisponibilidad y los fallos de consulta siguen siendo errores visibles; no se ocultan convirtiéndolos en página vacía.
