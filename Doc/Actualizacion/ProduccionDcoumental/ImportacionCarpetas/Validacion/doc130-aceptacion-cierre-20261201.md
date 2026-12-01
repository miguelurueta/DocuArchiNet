# DOC130: aceptación acumulada y cierre local — 2026-12-01

Estado documental vigente: **archivado en OpenSpec**, con la especificación principal sincronizada. El resto del acta conserva la aceptación y las verificaciones del cierre local; el apartado final registra el archivo posterior.

El usuario respondió **«aceptado»** a la propuesta explícita de cerrar la comprobación pendiente con evidencia acumulada, sin repetir el recorrido real de recuperación → corrección → guardado en IIS. Se completa 5.6 con ese alcance revisado. Se conservan las restricciones y resultados originales; la aceptación no constituye una nueva E2E aprobada ni autorización de nuevas operaciones.

## Evidencia aceptada

| Criterio | Evidencia y límite |
|---|---|
| N01, aislamiento | QA real DOC120, tres métodos comunes idénticos por hash y prueba nativa DOC130 de otro propietario en la misma empresa. No se inventa la empresa de la segunda cuenta histórica. |
| N02, corrección durable | Lotes63/64 corregidos y almacenados; controles físicos independientes por IDs y originales conservados. |
| N03, concurrencia/acuse | QA real DOC120, respuestas IIS200/409 y un ganador persistido DOC130, CAS nativo actual y consulta de clave antes del almacenamiento. Los timeouts del guion permanecen STOPPED. |
| N04, recuperar y continuar | Cierre real anterior DOC111, corrección/guardado reales DOC130 y encadenamiento actual nativo con staging real, persistencia y escritor dobles. Los métodos de recuperación cambiaron: no se afirma equivalencia completa. El lector MySQL de historial actual y los tres pasos juntos en IIS no se ejecutaron; el usuario acepta expresamente ese límite. |
| N05, históricos | Repetición E2E real excluida por decisión anterior del usuario, sin PASS. Compatibilidad y regresión locales conservadas. |
| QA visual | Revisión local de Codex de capturas1280×1000/390×844 y ocho casos Chromium con API sintética; sin firma humana ni nueva autenticación. |

Referencias: [matriz y procedencia](doc130-reutilizacion-evidencia-20261201.md), [recuperación y diferencias revisadas](doc130-recuperacion-encadenamiento-local-20261201.md), [resultado físico lote64](doc130-resultado-real-lote64-20261130.md), [implementación, build y QA](doc130-implementacion-local-20261130.md).

## Verificación de la entrega

Se conservan los resultados ejecutados:15 casos DOC130 y harness Framework2/2 PASS;202/202 del soporte JS; MSBuild net461 sin errores y con advertencias heredadas. Se comprobaron47 huellas de fuentes y la DLL aislada para trasladar la evidencia al cierre documental, sin repetir pruebas cuyo código no cambió. Los fixtures nativos ampliados están cubiertos por el harness posterior; las diferencias del SQL manual y del soporte E2E se distinguen de las fuentes compiladas de producto, que permanecen idénticas.

OpenSpec estricto, refinement, gobierno local y `git diff --check`: **PASS**. OpenSpec apply informa `all_done`,33 completas y0 pendientes. Las evidencias de gobierno se registran en las categorías existentes con referencias que indican su procedencia y alcance: `e2e` representa **aceptación acumulada expresa**, no PASS de una nueva corrida. Logs, comprobación de huellas y registro de gobierno permanecen excluidos de Git en `.tmp/doc130-implementacion/` y `.opsxj/`.

5.10 comprende el registro de la entrega en la carpeta principal y la comunicación del estado remoto. Rama `feature/DOC-130`; remoto comprobado: la rama no está publicada y `main` continúa en `b456fa3465a1264482a251676f5943c69cf30b17`. El cierre local no significa publicación, merge, archivo OpenSpec ni transición Jira.

Estado final del alcance aceptado: **33/33 tareas completas**. Se conserva el cambio activo listo para archivo; las acciones remotas se comunican aparte. Cero importaciones, consultas SQL, escrituras de negocio, despliegues o cambios de producto durante este cierre. Los lotes63/64 completados y las ventanas consumidas permanecen protegidos.

## Archivo OpenSpec posterior

Tras la instrucción «continua», se archivaron los siete archivos del cambio en [2026-12-01-doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote](../../../../../openspec/changes/archive/2026-12-01-doc-130-importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/tasks.md). La [especificación principal](../../../../../openspec/specs/importacion-de-carpetas-corregir-el-nombre-de-un-pdf-recibido-en-el-mismo-lote/spec.md) contiene los mismos12 requisitos y32 escenarios normativos, sin cabeceras de operaciones delta. Se añadió el propósito descriptivo de la capacidad; no cambió el comportamiento aceptado.

Se ajustaron16 enlaces relativos internos y las referencias externas de dos documentos;18 enlaces documentales del archivo comprobados. `jira-context.md` conserva íntegra la fuente y sus referencias originales, incluso los enlaces relativos del texto citado que no son rutas del cambio. La especificación principal pasa validación estricta; el control local confirma igualdad exacta del cuerpo normativo con el delta y33/33 tareas. OPSXJ reconoce el estado `ARCHIVED`; se verifica también el gobierno sobre la ruta archivada.

El archivo es documental y no ejecuta pruebas reales, SQL, despliegues ni escrituras de negocio. Conserva la aceptación acumulada limitada de N04, la exclusión N05 y los resultados STOPPED originales. Rama local todavía sin publicar ni mergear; Jira no se modifica. Evidencia auxiliar excluida: `.tmp/doc130-implementacion/archive-doc130.json`.
