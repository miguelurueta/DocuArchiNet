## Why

Al reabrir una importación, el usuario puede ver el estado de un archivo bloqueado sin recuperar el detalle que produjo el fallo. La referencia y la traza actuales no ofrecen un historial persistente consultable desde la ventana.

## What Changes

- Captura segura y persistente de observaciones de operaciones autorizadas, incluidas excepciones absorbidas y resultados inciertos.
- Consulta paginada por propietario/empresa/destino y recurso, después de recargar o abrir otra sesión autorizada.
- Historial y estado vigente presentados por separado; el diagnóstico no recupera, corrige ni repite efectos.
- Una tabla independiente y SQL manual MySQL5.1; reutilización de servicios, catálogo, vista y suites/E2E existentes.

## Capabilities

### New Capabilities

- `importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos`: conservar y consultar diagnóstico seguro de operaciones de importación sin alterar su certeza ni control documental.

### Modified Capabilities

Se amplían consumidores de consulta y presentación manteniendo los contratos de control, plan, recepción y evidencia. No se cambian especificaciones archivadas durante el refinamiento.

## Impact

WebForms/VB.NET4.6.1, ASMX y handler de recepción, coordinadores/adaptadores, repositorio RA, DTOs y JavaScript existentes. Inventario exacto en design.md. DOC130 permanece independiente y cerrado.

## Fuente y límites

[Contexto Jira íntegro](specs/importacion-de-carpetas-diagnostico-persistente-de-errores-y-resultados-inciertos/jira-context.md). No se implementa reparación por SQL, otro ejecutor/login, reintento automático, eliminación/reemplazo, captura universal ni worker desatendido. Esta etapa refina documentos; no ejecuta DDL, despliegue o E2E real.
