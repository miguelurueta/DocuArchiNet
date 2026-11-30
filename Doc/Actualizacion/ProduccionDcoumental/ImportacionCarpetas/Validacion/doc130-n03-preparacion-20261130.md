# DOC130: carrera y acuse perdido preparados

Estado: soporte conectado al ejecutor existente y verificado localmente; ejecución real pendiente. OpenSpec sigue en 31/33. Este avance no convierte la E2E detenida del lote63 en PASS ni permite reutilizar su ventana consumida. [Resultado real conservado](doc130-resultado-real-lote63-20261130.md).

## Recorrido y presupuesto concreto

El mismo `run-doc111-importacion-carpetas.cjs --name-profile` admite el manifiesto cerrado versión2. Conserva versión1 con una corrección. Versión2 añade `raceNames` (dos nombres) y `lostAckName`; todos son distintos del original y de la corrección N02.

Ambiente propuesto: IIS local `https://localhost/GestionDocumental-Docuarchi.net/`, cuenta141, empresa2, nivel7, publicación47 y gabinete10. No necesita una segunda cuenta: abre dos sesiones independientes de la misma cuenta mediante `openSession` existente.

1. Crear un plan/lote/raíz/PDF nuevos; recibir, crear el expediente y materializar valores con DOC111/114.
2. Ejecutar N02 existente: una corrección y consulta de su clave tras reabrir.
3. Despachar dos correcciones desde las dos sesiones sobre las mismas revisiones. Exigir exactamente un ganador y un `409 CONFLICTO_REVISION`, una sola versión/auditoría adicional y consulta de ambas claves; la perdedora no tiene resultado persistido.
4. Corregir una vez más, suprimir la entrega del cuerpo al driver solo después de comprobar su persistencia mediante SELECT y resolver con `ConsultarCorreccionNombre` y la misma clave. No reenviar la corrección. Es una falla de entrega al cliente; no demuestra corte de red ni pérdida del acuse del escritor servidor.
5. Almacenar una sola vez el mismo archivo con el último nombre. Comprobar documento/inventario/incorporación por IDs usando DOC117 y conservar original, bytes, hash y detención.

Máximos de la ventana: un plan, lote, expediente, PDF y documento nuevos; cuatro POST de corrección, tres versiones confirmadas y un conflicto previsto. Cero DDL, despliegues y retries automáticos. Controles SQL exclusivamente SELECT. Se conserva el lote63/archivo4129/documento19271.

La carrera espera el cierre de ambas solicitudes ya despachadas antes de evaluar el resultado. Un error inesperado impide continuar con acuse perdido o almacenamiento; los SELECT finales conservan el primer fallo. No se afirma solapamiento de transacciones MySQL solo por la concurrencia de solicitudes del cliente.

## Comprobación local

148/148 pruebas PASS: suites DOC130 runner/reutilización/carrera, driver DOC111, comprobación física DOC117, puente ODBC SELECT y leases existentes. Incluyen ambos posibles ganadores, fallo distinto del conflicto previsto, cero/dos ganadores, original/intentos/detención alterados, clave perdedora atribuida incorrectamente, acuse perdido, red/HTTP/SELECT fallidos, interceptor consumido, integración del recorrido completo y conservación del límite de un almacenamiento.

`--check` sobre el perfil local preparado: `DOC111_CHECK=PASS; REAL_EXECUTION=false`. Sintaxis del spec Playwright y validación estricta OpenSpec PASS. Log local excluido: `.tmp/doc130-implementacion/n03-local-148.log`. Ninguna conexión real de aplicación/BD, credencial, DDL, despliegue o nueva importación durante esta preparación. El producto VB/JS y la DLL activa no cambiaron.

Preparación excluida de Git: `.tmp/doc130-implementacion/n03-pendiente-2eabdd063248/`; manifiesto, perfil, alcance `PENDING_AUTHORIZATION` y consola que rechaza ejecutar mientras el alcance no esté autorizado. Ventana propuesta `2eabdd063248451ca21660408bed3c27`. El lease se consume antes del primer SELECT al ejecutar, incluso si falla. La autorización anterior se consumió con el lote63 y tenía un presupuesto menor; esta preparación no la amplía.

## Funciones y consumidores

| Función | Ruta y línea | Entrada / salida |
|---|---|---|
| `validateWindow` | `tools/e2e/tests/support/doc130-correccion-nombre.cjs:11` | Manifiesto y perfil; valida versiones1/2 cerradas y nombres distintos. |
| `runSingleFileWindow` | Mismo archivo, línea24 | Sesiones, perfil, PDF, manifiesto, autorización y controles; compone N02/N03/almacenamiento, exige ventana ampliada y devuelve cobertura parcial explícita. |
| `runNameCorrectionRace` | `tools/e2e/tests/support/doc130-name-race.cjs:15` | Dos drivers, dos comandos, controles y autorización; comprueba ganador/conflicto/historial/consultas y devuelve versión, sin escritor. Consumida por el recorrido anterior. |
| `suppressCorrectionResponse` | Mismo archivo, línea38 | Sesión, perfil, comando exacto y checkpoint; devuelve sesión delegada e indicador de supresión consumible. Consumida por el recorrido anterior. |
| `runNameCorrectionLostAck` | Mismo archivo, línea55 | Driver, fábrica del interceptor, controles, comando y autorización; una corrección, prueba de persistencia y consulta por clave, sin retry. Consumida por el recorrido anterior. |

El spec anterior abre/cierra ambas sesiones; incorpora el nuevo soporte a su huella de código. El CLI muestra el presupuesto ampliado antes de recoger secretos y solo acepta tres correcciones/carrera/acuse perdido para versión2. Otra cuenta y recuperación permanecen `false` en ambos formatos del resultado.

## Lo que sigue pendiente

Ejecutar esta nueva ventana después de autorizar su presupuesto. Además: N01 con otro propietario de la misma empresa2, N04 con reserva probada sin inicio y recuperación real, y N05 sobre lote histórico sin correcciones con filtros. La nueva ventana no cubre esos tres casos ni justifica cerrar 5.6/5.10.

Remoto consultado durante la preparación: `main=b456fa3465a1264482a251676f5943c69cf30b17`; `feature/DOC-130` aún no publicada.
