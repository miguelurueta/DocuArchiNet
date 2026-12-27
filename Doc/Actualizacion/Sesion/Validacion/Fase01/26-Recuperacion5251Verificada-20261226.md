# DOC-137 — Recuperación verificada del documento 5251

**PASS: 26/26 comprobaciones en IIS local y Chromium visible.** El usuario agregó el sello 5251 de la tarea 220615. El lector encontró la intención real **183748373e4349fab65b6a377da49e66**, distinta de la referencia de 5250 eliminado. Se recuperó el documento **5251 Disponible** sin importar otra vez. El login y la navegación fueron automáticos tras suministrar la credencial una vez de forma segura, sólo en memoria.

## Correcciones implementadas

- La reapertura entrega el DTO de GetImportIntent a **control.progressAdapter.adapt(response)**, el formato que espera progressView. Se muestran estado, resumen y mensaje sin undefined.
- El adaptador conserva el estado visible **Recuperable** cuando el documento no está disponible; no lo presenta como una importación confirmada.
- **readPending** elimina la referencia local con las dos respuestas terminales conocidas, **Completado** y **Completada**. Antes sólo aceptaba Completada; la respuesta real de GetImportIntent es Completado y dejaba bloqueada la referencia. Los resultados recuperables/inciertos conservan su referencia.
- Se actualizan las versiones de carga de los tres scripts. No se cambia SQL, la función de almacenamiento ni el comportamiento de ejecutar importaciones.

Las pruebas nuevas reprodujeron primero el fallo visual (dos casos fallidos) y después la referencia terminal sin limpiar (Completado fallaba, los otros dos casos pasaban). Tras las correcciones: **26/26 regresiones dirigidas aprobadas**, incluyendo tres recorridos de DOM con scripts productivos y respuestas controladas: Completada, Completado y Recuperable. Estas pruebas de navegador controlado se distinguen de la E2E autenticada siguiente.

## Flujo efectivo de recuperación

```text
Cliente: modal de intención anterior
  -> intentClient.readPending(contexto)
  -> ImportarServicioWebApi.getImportIntent(request)
  -> WebServiceImportarServicioWebModern.GetImportIntent
     -> validación de sesión/contexto existente
     -> ServicioReconciliacionImportacion.GetImportIntent
        -> MySqlImportReconciliationRepository.Obtener
        <- proyección autoritativa de documento y efectos
  <- HTTP 200 / Completado / documento 5251 Disponible
  -> retirar referencia local confirmada
  -> progressAdapter.adapt(response)
  -> progressView.renderResult(snapshot completo)
  -> mostrar estado consultado, resumen y documento disponible
```

## Resultado real

| Comprobación | Resultado |
|---|---|
| Tarea / intención / documento | 220615 / 183748373e4349fab65b6a377da49e66 / 5251 |
| Primer GetImportIntent | HTTP 200 real, respuesta descartada deliberadamente antes de llegar al cliente |
| Referencia tras perder esa respuesta | Conservada; reabrir no dispara Execute |
| Segundo GetImportIntent | HTTP 200, Completado, ítem Disponible con ID 5251 |
| Referencia al finalizar lectura confirmada | Eliminada |
| Presentación | Etapa Resultado, Guardadas 1, documento disponible; sin undefined |
| Intención e ítems persistidos | Snapshot inicial/final idénticos |
| CreateImportIntent / ExecuteImportIntent | 0 / 0 |
| Consultas de importación | Dos GetImportIntent |
| Lector temporal | Retirado; comprobación HTTP 404 |
| Logout y control final | YES y HTTP 401 / active:false |

La referencia inicial del navegador es controlada y apunta a una intención existente creada por el usuario. Se prueba pérdida de una respuesta real de **GetImportIntent** y su reconsulta; no se presentó ni se perdió una nueva ejecución de importación. La disponibilidad indicada es la de la API de reconciliación; esta corrida no abrió los bytes del sello en el visor. Los seis SELECT de control no incluyen todas las consultas internas del producto.

La primera corrida con 5251 se conserva como STOPPED. Había recuperado el documento y eliminado undefined, pero aún conservaba la referencia ante Completado y falló la verificación HTTP del lector retirado (respondió 200). Se corrigió la condición terminal del cliente y se añadió al lector desechable un guard de existencia del propio archivo; se mantuvo la exigencia HTTP 404. El producto no recibe ese endpoint de prueba.

## Compilación, integridad y seguimiento

Compilación aislada aprobada. La candidata del laboratorio es **c52b413e477c02776cb04255b53515f9e1cd05b4d48d026fc1c535ac9d3937e3**. La DLL principal se mantuvo en **a11c01aa2a6d3642d21e2fb40a851b643f5513a54bc675a21780057c60bbbaec**; no se instaló allí esta compilación. ClassAlmacenamiento.vb, Web.config y los handlers de consulta protegidos conservaron sus hashes. Las respuestas de los tres scripts servidos coinciden por SHA256 y versión con los archivos corregidos. El sitio/pool del laboratorio se detuvo al terminar; el principal siguió activo.

Se completa **7.6** en el alcance de recuperación de referencia existente con transporte controlado y backend real. DOC-137: **33/34**. Sólo resta 7.7 en su parte de acceso público aplicable, más aceptación manual. No se cierra Jira ni se publica/despliega producción.

[Resumen de aserciones, snapshots y hashes](27-Recuperacion5251Resumen.json). Captura real privada: C:/Users/maum_/source/repos/.tmp/doc137-recovery5251-r2-1798337452705/03-authoritative-recovery-visible.png. Originales de ambas corridas conservados. No se guardó la contraseña ni valores de cookies.
