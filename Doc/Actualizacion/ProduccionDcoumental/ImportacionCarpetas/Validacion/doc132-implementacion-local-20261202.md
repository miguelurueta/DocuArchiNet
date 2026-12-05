# DOC-132 — Implementación y evidencia local

Estado histórico del corte local: desarrollo y verificación local. La entrega posterior completó45/45 tareas; [verificación final, evidencia real y límites](doc132-verificacion-final-20261202.md).

Continuación posterior autorizada: IIS actualizado; almacenamiento/reconciliación confirmados y PASS final de lectura/reapertura sobre lote67/archivo4133, documento19274/inventario27314. [Acta final y ventanas históricas](doc132-ventana-autorizada-20261202.md#resultado-final-revisado-pass-de-lectura-y-reapertura). Los apartados siguientes conservan el corte local anterior al despliegue.

## Entrada a desarrollo

Base: `9757ed0734605845ab060a109d17af9a8ee313f1`, antes de cambios de producto. Evidencias de ejecución excluidas de Git en `.tmp/doc132-implementacion-20261202/` y `.tmp/doc132-baseline-client-20261202/`.

- `baseline-native.log`: harness .NET existente, 2/2 PASS.
- `baseline-client.log`: 115/116 PASS; DOC120-FOCAL01 tardó 14.866 ms frente a límite de 10.000 ms mientras corría el harness nativo. Fallo conservado.
- `baseline-client-serial.log`: misma selección, ejecutada en serie tras terminar .NET, 116/116 PASS; FOCAL01 6.394 ms. No se cambió el límite. La contención es una inferencia, no una prueba de causa.
- `pre-product-provenance.json`: captura de hashes de 314 archivos de producto en la base.
- `characterization-before-product.log`: JSON y huellas históricos conservados. El harness previo incluye las caracterizaciones DOC128/DOC130.
- `contract-before-product-red.log`: contrato nuevo falla por ausencia de `ConfiguracionNombreListadoDocumental`. `pre-product-tests.json` distingue caracterización aprobada de casos nuevos aún no ejecutables.

La entrada a desarrollo se apoyó en esos resultados y en la captura de producto previa; esta acta se redacta durante la implementación, sin atribuirle fecha anterior.

## Fronteras implementadas y pruebas focales

Se amplió el harness DOC110 existente. `run-native.cjs` es auxiliar local; las pruebas y su registro en el runner permanente están en `tests/`. Los modos focales son `--doc132-contract-only`, `--doc132-profile-only`, `--doc132-plan-only`, `--doc132-target-only`, `--doc132-capacity-only`, `--doc132-assignment-only`, `--doc132-interruptions-only`, `--doc132-journal-only` y `--doc132-pipeline-only`.

Todos pasaron individualmente antes de esta acta: 25 casos del resolvedor; configuración opcional y ensayo; plan clásico/segmentado y manipulación; prueba sellada y copias; capacidad física; asignación exacta de una columna; cortes de acuse; diario durable; V1 con cortes y V2 con staging real y dobles de SQL/escritor. No son pruebas contra MySQL/IIS. Los registros focales recientes se conservan con fecha única en `native-runs.ndjson`; algunas primeras ejecuciones focales usaron nombres sobrescribibles y no se presentan como evidencia histórica independiente.

Editor: `editor-before-red.log` registra controles ausentes; `editor-after.log` registra 32/32 PASS. Revisión del plan: `plan-view-after-panel.log`, 1/1 PASS. Los primeros fallos de revisión incluían un panel de detalles cerrado en el fixture: no acreditan por sí solos ausencia funcional del producto.

Primera regresión .NET durante implementación: `regression-native-first-units.log`, 2/2 PASS.

## Verificación integrada

| Selección local | Resultado | Registro excluido de Git |
| --- | --- | --- |
| Harness .NET completo, incluidas todas las fronteras DOC132 y regresión existente | 2/2 PASS; suites internas ejecutadas por el runner permanente | `regression-native-v1-durable.log`; verificación de entrega en `regression-native-delivery.log` |
| Misma selección cliente/Chromium que la base, con tres casos DOC132 adicionales, en serie | 119/119 PASS | `regression-client-final.log` |
| Streaming existente y consumidores DOC132 | 3/3 PASS | `consumers-final.log` |
| Controles E2E DOC111/DOC117/DOC130 y separación del título, con transportes/SELECT sintéticos | 108/108 PASS | `e2e-controls-local.log` |
| MSBuild completo net461, salida aislada | PASS, advertencias existentes conservadas | `build-full.log`, `build-final.log`; verificación de entrega en `build-delivery.log` |

La prueba de consumidores compila directamente el método actual `Lista_documentos_relacionados_expediente_producion` en un envoltorio con conexión y utilidades visuales sustituidas. Ejecuta su consulta/enlace/selección real, conserva los IDs, el formato y el escape del título. También compila la página `WebFormDaDescarga.aspx.vb` completa con su diseñador sustituido: un HttpWorkerRequest local captura el nombre de descarga técnico y los bytes originales. No valida autorización, configuración ni rutas de una instancia IIS real. Los fallos iniciales de este fixture (imports del proyecto y contexto Page/Response incompleto) se conservaron en `consumers-*.log`; no eran regresiones del producto.

Se amplió la recuperación V2 con el coordinador real y guardia de staging, incluyendo permiso revocado. Se comprobaron cortes de acuse en retorno/intención/DA/resultado, objetivo satisfecho y conflicto ajeno, con un solo escritor. La combinación DOC130/V2 conserva el objetivo derivado del original, el técnico corregido, índices y bytes; no exige un campo NOMBRE del gabinete.

### Corrección de la ventana V1

Se detectó que guardar únicamente un evento de retorno podía dejar EN_CURSO sin IDs visibles si el proceso moría antes del checkpoint convencional. Se bloqueó temporalmente la capacidad mientras se corregía; ese bloqueo no es el estado final. Ahora retorno y transición convencional a INCIERTO se confirman en la misma transacción RA. El cierre normal reconoce ese checkpoint mediante CAS; la operación pública ReconciliarRecurso puede recuperar el mismo intento. La prueba interrumpe el hilo inmediatamente después del commit, verifica que no se alcanzó el checkpoint final y reconcilia sin segundo escritor ni migración a V2. La composición V1 sin esos puertos sigue rechazándose antes del escritor. V1 sin configuración conserva la ruta histórica.

La intención y el resultado propios se exigen también al cargar la consolidación de archivos completos. Sus consultas son focales; no se interpreta un título coincidente como evidencia suficiente de almacenamiento.

## Invariantes y límites

El nombre compuesto se destina exclusivamente a `registro_producion_documental.SEGUNDO_NOMBRE_DOCUMENTO`. Los nombres técnicos, los índices del gabinete, la incorporación al expediente, los bytes y el escritor compartido conservan su contrato. SHA256 de `workflow/ClassAlmacenamiento.vb` antes del producto: `77d96def65f27c95817524dc2be25e2a0bcaf3e3a3035ff0be3828e818347a8c`.

Configuración ausente omite propiedades y conserva la ruta histórica. La configuración queda sellada en el plan; desactivarla en un perfil no cambia planes ya confirmados. Intención RA, asignación DA y resultado RA tienen commits separados; no se afirma transacción distribuida. Una interrupción conserva incertidumbre y requiere recuperación explícita del mismo intento; no autoriza otro almacenamiento.

Pendiente de aceptación: integración real en ventana DOC132 nueva, comprobación de correspondencia física RA/DA y QA de la interfaz instalada. Ninguna ventana anterior sirve de autorización. No se ejecutó E2E autenticada, DDL, despliegue ni consulta a base real.

Rollback de configuración: desactivar la opción afecta publicaciones/planes nuevos. No reescribir snapshots ni eliminar intenciones de planes ya confirmados. Una unidad con efecto parcial conserva su intento y se recupera explícitamente antes de retirar una versión; deshabilitar el perfil no resuelve ni autoriza repetir ese efecto. El candidato se construye en `.tmp/` sin reemplazar la DLL de IIS.

## Registro y estado del flujo

Implementación y pruebas registradas en `658b9f54` en la carpeta principal, rama `feature/DOC-132`. Un commit documental posterior registra este cierre local. OpenSpec estricto y auditoría OPSXJ de refinamiento PASS. El informe excluido `delivery-audit.json` verifica 77 rutas, vínculos, contratos documentales, logs, escritor idéntico y contexto Jira preservado; su registro posterior incluye el HEAD de entrega. La rama se sincroniza para conservar la entrega sin integrarla a main. No se archiva ni se cierra Jira: tarea 7.6 pendiente, 44/45 completadas localmente.

Candidato DLL SHA256 `8f38b4e39da21651121f6fe49ddf06f92c6d97d8c5f9a41d1cabee3136cbf59a`; DLL instalada sigue `e25fd3afe1f42d961b758ab5ea3545f08fbb97d2ef04c4d8936257a20e72af8b`. El candidato se compiló con el último código verificado, sin activación en IIS.
