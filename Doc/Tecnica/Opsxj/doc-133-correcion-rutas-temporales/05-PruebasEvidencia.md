# DOC-133 — Pruebas y evidencia

- Ticket: DOC-133.
- Cambio OpenSpec: doc-133-correcion-rutas-temporales.
- Clasificación: cross_cutting (Transversal).
- Estado: planificación de pruebas, sin aceptación de implementación.

## Evidencia requerida

El [spec](../../../../openspec/changes/doc-133-correcion-rutas-temporales/specs/correcion-rutas-temporales/spec.md) contiene 12 requisitos y 50 escenarios; el [plan](../../../../openspec/changes/doc-133-correcion-rutas-temporales/tasks.md) tiene 47 tareas (5 S, 42 M). Cada tarea identifica área, complejidad, D/RQ y verificación. La validación del refinamiento y de OpenSpec es evidencia de documentos, no de código ejecutado.

La [evidencia de refinamiento](06-RefinamientoEvidencia.json) conserva los controles del auditor, cobertura de decisiones/requisitos/tareas y huellas SHA256 de artefactos con normalización UTF-8/LF. No contiene secretos ni resultados operativos del lote.

El manifiesto de gobierno exige unit, manual_qa, e2e, build y documentation. La integración MySQL real debe quedar identificada dentro de la evidencia QA de laboratorio; no existe un tipo integration independiente en el registrador actual. Ninguna de esas evidencias de implementación se registra como ejecutada durante este refinamiento.

| Nivel | Base reutilizada | Resultado exigido después de implementar |
|---|---|---|
| Nativo .NET | StagingV2, PersistenciaV2, RecuperacionV2 y arnés existente | Ruta 259/260, raíz larga, lease, identidad/época, procesos independientes, gate y pausa. |
| Transacción con dobles | RecuperacionV2BehaviorTests y casos nuevos | Rollback por escritura/consolidación, CAS, permisos y replay sin nueva reclamación alterada. |
| MySQL de laboratorio | Patrón RepositoryIntegration/SegmentedRepositoryIntegration | Atomicidad real de recuperación, carreras de cierre/autorizar y preservación de originales/índices. |
| Chromium simulado | DOC120 y diagnóstico DOC131 | Cancelación, doble clic, acuse perdido/ajeno, fase correcta y decisiones separadas por archivo. |
| E2E IIS | Selector/driver DOC111 y soporte DOC133 | Consulta, cierre elegible, reinicio y continuidad seleccionada con efectos autorizados y contados. |
| Retorno | Leases/respaldos DOC117 | Restauración completa antes de evento y rechazo de downgrade incompatible después de evento. |
| Regresión/build | DOC118/120/131/132, MSBuild, verificador de escritor | Q2 bloqueado, Q3/nombres/snapshots/V1 conservados y aplicación compilada sin cambiar escritor. |

Antecedentes, no aceptación DOC133: en la revisión del prompt pasaron 118 pruebas locales de transporte/protocolo/browser simulado/lease y 2 entradas del arnés .NET sin IIS ni base operativa. Las pruebas específicas de código DOC133, integración real, build de sus cambios y despliegue no se han ejecutado porque no existe implementación en este refinamiento.

## QA/E2E WebForms

La E2E forma parte del mismo cambio futuro. Reutilizar exclusivamente tools/e2e, openSession, transporte, CSRF, validadores, reporteros y utilidades; no crear login, arnés o configuración paralelos. Modo de recursos existentes con concesión propia, no discardable=true.

Antes de autenticar leer AGENTS.md y tools/e2e/AGENT-RUNBOOK.md y obtener autorización explícita de ambiente, cuenta y datos/efectos. Las ventanas consumidas DOC118/131/132 no se relanzan. Secretos sólo efímeros; no imprimir/persistir credenciales, cookies, tokens o conexiones; controles de verificación sólo SELECT y evidencia saneada.

Para 76/10213, revalidar pertenencia, revisiones, intento y todas las causas de incertidumbre. Un cierre autoriza como máximo una solicitud y cero documentos/recepciones/planes nuevos; la eventual reanudación/almacenamiento requiere otra decisión y presupuesto. Ante resultado ambiguo detener, conservar referencias y consultar. No acortar nombres ni fabricar fallos en ese original.

Clasificar cada resultado como EJECUTADO_OK, FALLIDO o NO_EJECUTADO con motivo y SHA/candidato/comando. Sin ambiente o autorización la integración sigue NO_EJECUTADO; una simulación no permite cerrar la aceptación real. En esta etapa sólo se validan artefactos de planificación.
