# DOC-133 — Servicios y reglas

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: ruta, guardas, cierre y consulta implementados; consolidación causal pendiente.

## Servicios y reglas

D-01/D-02 agregan un puerto de trabajo opcional propio de V2, preflight de longitud/contención y lease hasta terminar la invocación. La llamada original CrearCopiaTrabajo mantiene compatibilidad V1. La raíz nueva sólo aloja copias; no se mueve staging recibido. Límites legacy: archivo menor de 260 y directorio menor de 248, además de restricciones existentes. RUTA_TRABAJO_NO_ADMITIDA se comunica sin revelar la ruta física.

D-03/D-04 especializan PREPARADO: contexto/creación/recepción/claim acreditados, diario completo sin gate/retorno/resultado, original y raíz NTFS idénticos bajo handles exclusivos. Recalcular la raíz con la época histórica acredita el ProveedorRef original; comparar la identidad de volumen/objeto/creación evita aceptar un reemplazo con bytes iguales. La época actual se registra por separado, sin cambiar el checkpoint.

La retención viva excluye recuperación. El ejecutor sin retención debe fallar en AutorizarInvocacion después de un cierre CAS; la prueba interproceso es obligatoria. El puerto V2 general sigue exigiendo la misma época y su criterio conservador de ausencia. AUTORIZADO sin retorno no se cierra por conteos vacíos. La especialización nueva no usa el escritor.

D-05 cierra por transacción con guarda hasta commit: intento RECHAZADO y fin; archivo NO_INICIADO sin resultado/claim activo; pausa conservada; evento RECUPERAR_PREPARADO_V1 y consolidación. Fallos revierten íntegramente. Replay autorizado devuelve historia sin tocar un intento posterior. La auditoría v1 vincula prueba histórica/actual, inicio, actor, revisiones y resultado existente; no requiere DDL.

D-06 requiere eliminar autorreferencias sólo cuando la causa anterior está identificada y resuelta. El evaluador común y la lectura causal aún no están implementados. Actualmente se conserva el marcador histórico; un cierre puede dejar el lote pendiente de verificación. Los eventos CONSOLIDAR_ESTADO existentes describen el estado calculado sin una atribución completa del origen, por lo que no autorizan reconstruir causas por cercanía temporal. No se promete que el cierre de 10213 libere raíz 99.

```mermaid
flowchart LR
  A[PREPARADO] --> B{Diario, identidad y exclusión}
  B -->|Prueba suficiente| C[Cierre transaccional sin escritor]
  B -->|Prueba insuficiente| D[Conservar bloqueo]
  E[AUTORIZADO sin retorno] --> D
  C --> F[Archivo NO_INICIADO; pausa conservada]
  F --> G[Consultar y decidir continuidad]
```

Los nuevos contratos, funciones, archivos y consumidores se enumeran en design.md; tareas y pruebas llevan Origen D/RQ. La creación se verifica mediante su intento confirmado tanto en lotes focales como históricos, no por expedienteId no nulo. La limpieza de copias comunica fallos sólo al canal técnico para conservar un resultado confirmado. El retiro de huérfanos exige GUID explícito, antigüedad mínima de 24 horas, exclusión, identidad y contenido concordantes; no existe un barrido automático.
