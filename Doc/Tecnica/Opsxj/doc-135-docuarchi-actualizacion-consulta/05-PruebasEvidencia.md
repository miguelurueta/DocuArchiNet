# DOC-135 — Pruebas y evidencia

- Ticket: DOC-135
- Cambio OpenSpec: doc-135-docuarchi-actualizacion-consulta
- Clasificacion: cross_cutting (Transversal)
- Base inspeccionada: 91b6523f9922b2d1394f13f1c96e1d896fbd19b1

## Evidencia requerida

| Tipo | Evidencia exigida al candidato | Estado de este refinamiento |
| --- | --- | --- |
| unit | Componentes productivos compilados y estado JavaScript con casos negativos | NO EJECUTADO: suites DOC-135 aun sin implementar |
| build | MSBuild y publicacion aislada, fuentes/assets y hash candidato | NO EJECUTADO: no hay cambios de producto |
| integration | ASMX y MySQL compatible reales, parametros, permisos, cursores y contrato legado | BLOQUEADO: B-01 para ambiente/fixtures autorizados |
| regression | Baseline, suites del recorrido y consumidores compartidos | BASELINE PARCIAL: 4/4 contratos globales; resto NO EJECUTADO |
| e2e | E01..E16 desde controles del navegador con capturas y datos | BLOQUEADO: B-01 |
| manual_qa | Revisar UI/archivo/permiso/acciones y consola/red del candidato | BLOQUEADO: B-01 |
| performance | 4,5 millones de filas, carga graduada y presupuestos previos | BLOQUEADO: B-02 |
| documentation | Refinamiento, rutas, decisiones y matriz trazables | PASS DEL PLAN: 15 comprobaciones de refinement, OpenSpec estricto y revision tecnica del prompt; no acredita documentacion final de producto |

## QA/E2E WebForms

E2E significa navegar por la aplicacion real, autenticarse con cuentas autorizadas, pulsar controles y comprobar UI, red y efectos. Usar Playwright y HTML/JS/backend del candidato; llamadas directas ASMX, DOM sintetico y stubs complementan, pero no sustituyen E01..E16. Cuentas y ambiente son especificos de DOC-135; no reutilizar autorizaciones DOC-134.

## Comandos ejecutados durante refinamiento

- node --test tests/bootstrap-table-global-contract.test.cjs: 4 PASS, 0 FAIL, 0 skip.
- node .tmp/da-principal-diagnostico/reproduce-autocomplete.cjs: tres inicializaciones→tres input/tres change→tres solicitudes simuladas para una entrada; actualNetwork=false.
- node .tmp/da-principal-diagnostico/reproduce-page-context.cjs: requested=1/active=2 y oldRowsApplied=true; nueva 202 seguida de vieja 201 y olderResponseWins=true; detalle ReferenceError por dependencia ausente; actualNetwork=false.
- git diff 117d55e3..base inspeccionada sobre el recorrido: sin diferencias de producto; la exploracion sigue vigente en esos archivos.
- npm.cmd --prefix tools/opsxj run opsxj:refine -- DOC-135 --sync: PASS, 15 comprobaciones de aprobacion/trazabilidad/perfil, sin cambiar tareas de producto.
- openspec.cmd validate doc-135-docuarchi-actualizacion-consulta --strict: PASS.
- node tools/opsxj/scripts/opsxj.js opsxj:technical-review Doc/Diagnostico/DocuArchi/Prompt/prompt-implementacion.md --tech-profile legacy-webforms-vb --no-fix: PASS, 0 bloqueantes, 0 mayores y una recomendacion informativa de revision manual. El primer resultado tenia instrucciones incompletas; se conservara su historia local y se precisaron las reglas, sin debilitar el revisor.
- Control local validateLegacyGovernance del plan: 91 comprobaciones PASS y siete bloqueos esperados (tareas abiertas, revision final del candidato y cinco tipos de evidencia sin registrar). El cierre permanece FAIL deliberadamente; este resultado no contradice el PASS del refinamiento ni autoriza completar tareas de producto.

Son resultados de caracterizacion, no un PASS de la correccion. No se ejecutaron consultas de negocio, acciones autenticadas ni carga real en esta etapa. Artefactos de ejecucion locales en .tmp/doc135-refinement/ y .tmp/da-principal-diagnostico/, fuera de Git.

## Mapeo al gobierno existente

Los tipos que acepta OPSXJ son unit/build/e2e/manual_qa/documentation. El manifiesto exige esos cinco tipos, sin inventar categorias que el comando no puede registrar. La evidencia unit debe enlazar tambien integracion y regresion; e2e acredita E01..E16; manual_qa enlaza QA y rendimiento/carga con presupuesto aprobado. Los ocho niveles de la tabla siguen siendo obligatorios y verificables; aprobar un tipo no permite omitir sus niveles vinculados.

## Reproducibilidad

Cada corrida registra commit y hashes del paquete desplegado, ambiente por alias, fecha, perfil, volumen/distribucion, casos, esperado/obtenido y conteos sin secretos. Comparar SELECT antes/despues por intervalo y separar preparacion/navegacion de los efectos del caso. Si un caso falla o falta infraestructura, conservar FAIL/BLOQUEADO, sin skip para aparentar exito. Matriz detallada en 06-MatrizValidacion.md.
