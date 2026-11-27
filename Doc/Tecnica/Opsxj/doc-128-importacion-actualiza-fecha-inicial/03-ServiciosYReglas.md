# DOC-128 — Fecha inicial por importación

- Cambio OpenSpec: doc-128-importacion-actualiza-fecha-inicial.
- Impacto: cross_cutting. Perfil: legacy-webforms-vb.
- Estado: refinamiento técnico; implementación de producto no ejecutada.

## Servicios y reglas

ResolvedorReglasPerfilImportacion admite IMPORTACION solo para CAMPO_EXPEDIENTE:FECHA_INICIAL con FECHA/PREFLIGHT/COMPLETO/yyyy-MM-dd/10. Publicación valida estructura, ensayo exige ejemplo tipado; ServicioPerfilImportacion debe conservar la fecha al copiarlo.

CalcularPlan/CalcularRaicesSegmentadas/ResolverRaiz conservan fecha por raíz y Resultado.Elementos RAIZ. Comprobación global rechaza falta, invalidez o discrepancia aun en modo parcial; fuera del modo rechaza dato no nulo. Validar segmentado comprueba todas las partes antes del subconjunto o retorno idempotente y Sellar revalida con revisión/bloqueo existentes.

ComandoCreacionExpedienteImportacion continúa leyendo campos("FECHA_INICIAL").Valor de ValoresPlan. No recalcular desde reloj/proveedor; mantener herencia de índices y fecha inicial <= final. El inventario único distingue archivos a modificar de consumidores solo a verificar. D-02–D-07/RQ-02–RQ-07 son diseño por implementar, no prueba ejecutada.
