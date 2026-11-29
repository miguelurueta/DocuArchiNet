# DOC-128 — Fecha inicial por importación

- Ticket: DOC-128
- Clasificacion: cross_cutting
- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación y aceptación E2E aplicable completadas,36/36 tareas; QA manual visual local de Codex registrada PASS, gobierno local PASS y cambio archivado con especificación principal sincronizada.

## Servicios y reglas

ResolvedorReglasPerfilImportacion admite IMPORTACION solo para CAMPO_EXPEDIENTE:FECHA_INICIAL con FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10. Publicación valida estructura, ensayo exige ejemplo tipado; ServicioPerfilImportacion debe conservar la fecha al copiarlo.

CalcularPlan/CalcularRaicesSegmentadas/ResolverRaiz conservan fecha por raíz y Resultado.Elementos RAIZ. Comprobación global rechaza falta, invalidez o discrepancia aun en modo parcial; fuera del modo rechaza dato no nulo. Validar segmentado comprueba todas las partes antes del subconjunto o retorno idempotente y Sellar revalida con revisión/bloqueo existentes.

ComandoCreacionExpedienteImportacion continúa leyendo campos("FECHA_INICIAL").Valor de ValoresPlan. No recalcular desde reloj/proveedor; mantener herencia de índices y fecha inicial <= final. El inventario único distingue archivos a modificar de consumidores solo a verificar. D-02–D-07/RQ-02–RQ-07 están implementados y verificados localmente con VB de producción y puertos sintéticos. La ventana autorizada también verificó planes persistidos clásicos/segmentados, rechazo de una tercera parte discordante y fecha física del lote58 mediante SELECT. La carrera real cea886ff acreditó una aceptación/un409 y rechazo de fecha opuesta con revisión vigente; no acredita una traza interna del bloqueo MySQL. El lote61 acreditó después el índice23 heredado físicamente=2024-02-29 y rango inválido bloqueado en106. La ventana fe2ea769 volvió a verificar ambos físicos60/61 y publicaciones45/49 intactos.

## Verificación local de la entrega

Build real net461 correcto,185 pruebas locales aprobadas y D-RI-07 intacto. La corrección ASMX se publicó con autorización en IIS local y su continuación pasó7/7 con SELECT final sin nuevos efectos documentales. Se conservan los fallos originales y la procedencia de cada tramo. La tabla de funciones y el inventario únicos están en el diseño vigente.7.7 se completó posteriormente con las ventanas autorizadas y el último PASS fe2ea769 de respuesta tardía. Ver [evidencia vigente](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#verificacion-final-doc128).
