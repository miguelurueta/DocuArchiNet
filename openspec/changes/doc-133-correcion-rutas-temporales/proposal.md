## Why

La copia de trabajo documental crece con contexto, lote, archivo, GUID y nombre. En el caso histórico LOCAL 76/10213 llegó a 260 caracteres; la reproducción .NET Framework 4.6.1 rechazó esa longitud. La excepción se convirtió en incertidumbre genérica y dejó el intento 20163 en PREPARADO. Acortar la ruta previene nuevos fallos, pero no recupera ese intento: las guardas actuales rechazan pausa, expediente poblado y época distinta, y la raíz puede conservar una incertidumbre anterior.

## What Changes

- Introducir una copia V2 privada y corta, preflight de ruta antes de reservar y error público específico.
- Agregar un cierre PREPARADO acreditado por diario, identidad física y exclusión, sin invocar el escritor y manteniendo la detención.
- Revalidar entre reinicios únicamente cuando la evidencia NTFS original resulte suficiente.
- Registrar el cierre de forma transaccional e idempotente y recalcular causas vigentes de incertidumbre.
- Ofrecer consulta focal de elegibilidad y separar en UI recuperar, reanudar sin coordinación automática y guardar un archivo.
- Extender la infraestructura E2E existente para recursos conservados, con laboratorio previo, integración real autorizada y retorno compatible.

## Capabilities

### New Capabilities

- `correcion-rutas-temporales`: RQ-01–RQ-12, copias V2, cierre PREPARADO, diagnóstico y pruebas. El nombre conserva el slug generado por Jira.

### Modified Capabilities

No se cambia el contrato del escritor, los snapshots históricos ni la recuperación positiva V2. La especialización nueva es aditiva y se distingue mediante puerto interno y evento versionado propios. Las especificaciones vigentes de almacenamiento, diagnóstico, seguimiento y nombres continúan aplicando fuera de esa especialización.

## Impact

VB.NET/.NET Framework 4.6.1, ASMX, JavaScript, staging y repositorio MySQL 5.1; sin tablas nuevas ni SQL operativo manual. Los componentes y tareas se inventarían en design.md y tasks.md. Todo archivo nuevo de implementación deberá registrarse en el vbproj.

## Scope and authorization

La continuación posterior al refinamiento inició código y verificación local. Esta entrega no despliega, reinicia IIS, ejecuta E2E autenticado ni recupera el lote; esas operaciones mantienen sus ventanas propias. La captura Jira original se conserva en specs/correcion-rutas-temporales/jira-context.md y la fuente normativa es el prompt 16 revisado, enlazado desde refinement.md. Los IDs 76/99/10213/20163 son antecedentes a revalidar, nunca condiciones del producto ni recursos descartables.

## Non-goals

No renombrar el archivo para evitar el límite; no mover originales .bin; no relajar AUTORIZADO sin retorno, ni inferir ausencia por nombre/conteo. No eliminar historia, limpiar flags mediante SQL, repetir automáticamente operaciones o declarar sano el lote por cerrar un solo intento.

## Propuesta de ampliación pendiente — recuperación operativa

El usuario pidió analizar y plantear una solución desde la interfaz para reparar metadatos del documento existente y continuar archivos independientes con incidencias conservadas. La revisión encuentra una incompatibilidad entre reanudación global y procesamiento independiente, un editor que no admite documentos creados ni el cierre PREPARADO nuevo, y ausencia de reparación controlada por campo. Se documenta una ampliación candidata en [propuesta-recuperacion-operativa.md](propuesta-recuperacion-operativa.md), con18 tareas y13 escenarios en el corte30. No modifica las reglas aprobadas, no cierra8.6 y no acredita implementación o efectos.
