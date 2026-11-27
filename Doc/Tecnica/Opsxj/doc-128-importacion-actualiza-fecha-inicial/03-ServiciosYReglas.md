# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: implementación y ventanas reales acotadas verificadas; corrección ASMX publicada, aceptación integral restante pendiente.

## Servicios y reglas

ResolvedorReglasPerfilImportacion admite IMPORTACION solo para CAMPO_EXPEDIENTE:FECHA_INICIAL con FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10. Publicación valida estructura, ensayo exige ejemplo tipado; ServicioPerfilImportacion debe conservar la fecha al copiarlo.

CalcularPlan/CalcularRaicesSegmentadas/ResolverRaiz conservan fecha por raíz y Resultado.Elementos RAIZ. Comprobación global rechaza falta, invalidez o discrepancia aun en modo parcial; fuera del modo rechaza dato no nulo. Validar segmentado comprueba todas las partes antes del subconjunto o retorno idempotente y Sellar revalida con revisión/bloqueo existentes.

ComandoCreacionExpedienteImportacion continúa leyendo campos("FECHA_INICIAL").Valor de ValoresPlan. No recalcular desde reloj/proveedor; mantener herencia de índices y fecha inicial <= final. El inventario único distingue archivos a modificar de consumidores solo a verificar. D-02–D-07/RQ-02–RQ-07 están implementados y verificados localmente con VB de producción y puertos sintéticos. La ventana autorizada también verificó planes persistidos clásicos/segmentados, rechazo de una tercera parte discordante y fecha física del lote58 mediante SELECT. La herencia física del índice y la contención concurrente MySQL siguen pendientes; consultar la evidencia vigente para el resto del recorrido documental.

## Verificación local de la entrega

Build real net461 correcto,185 pruebas locales aprobadas y D-RI-07 intacto. La corrección ASMX se publicó con autorización en IIS local y su continuación pasó7/7 con SELECT final sin nuevos efectos documentales. Se conservan los fallos originales y la procedencia de cada tramo. La tabla de funciones y el inventario únicos están en el diseño vigente.7.7 continúa abierta por el resto de la aceptación integral. Ver [evidencia vigente](../../../Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Validacion/doc128-implementacion-local-20261127.md#publicacion-binding-validada).
