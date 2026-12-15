'use strict';

const { NOTES_READ_E2E_ADAPTER } = require('../adapters/notes-read-e2e-adapter.cjs');
const { NOTES_WRITE_E2E_ADAPTER } = require('../adapters/notes-write-e2e-adapter.cjs');
const { IMPORTAR_SERVICIO_WEB_E2E_ADAPTER } = require('../adapters/importar-servicio-web-e2e-adapter.cjs');
const { REGISTRO_TAREA_RUTA_SII_E2E_ADAPTER } = require('../adapters/registro-tarea-ruta-sii-e2e-adapter.cjs');
const { PRODUCTION_DOCUMENT_UPLOAD_E2E_ADAPTER } = require('../adapters/production-document-upload-e2e-adapter.cjs');
const { SCANNER_LINK_OVERLAY_E2E_ADAPTER } = require('../adapters/scanner-link-overlay-e2e-adapter.cjs');

const SAFE_ID = /^[a-z][a-z0-9-]{1,79}$/;
const STAGES = Object.freeze(['anonymous', 'read', 'preview', 'execution', 'assignment', 'concurrency', 'ui-lock']);
const STAGE_HANDLER = Object.freeze({
  anonymous: 'executeAnonymous',
  read: 'executeRead',
  preview: 'executePreview',
  execution: 'executeExecution',
  assignment: 'executeAssignment',
  concurrency: 'executeConcurrency',
  'ui-lock': 'executeUiLock'
});
const SENSITIVE_KEY = /(passw(?:ord)?|pwd|cookie|token|secret|credential|credencial|connection|conexion|sql|query|command|comando|script|url.*(?:mysql|database)|database.*url)/i;
const READ_ONLY_SQL = /;|\b(?:INSERT|UPDATE|DELETE|CALL|EXEC|DROP|ALTER|CREATE|REPLACE|TRUNCATE|GRANT|REVOKE|SET|USE|LOAD|OUTFILE|INTO)\b/i;

function fail(code) {
  const error = new Error(`El registro de plataforma E2E rechazó la configuración (${code}).`);
  error.code = code;
  throw error;
}

function assertId(value, code) {
  if (typeof value !== 'string' || !SAFE_ID.test(value)) fail(code);
}

function assertStringList(value, code) {
  if (!Array.isArray(value) || value.length > 20 || new Set(value).size !== value.length) fail(code);
  for (const item of value) assertId(item, code);
}

function assertReadOnlySql(sql, code) {
  if (typeof sql !== 'string' || !/^\s*SELECT\b/i.test(sql) || READ_ONLY_SQL.test(sql) || (sql.match(/\?/g) || []).length !== 1) {
    fail(code);
  }
}

const CONTROL_REGISTRY = Object.freeze({
  'notes-task-state': Object.freeze({
    id: 'notes-task-state',
    query: 'SELECT ID_ANOTACION, INICIO_TAREAS_WORKFLOW_ID_TAREA, ID_ACTIVIDAD, ID_USUARIO, FECHA_ANOTACION, ESTADO_TAREA FROM ANOTACION_TAREA WHERE INICIO_TAREAS_WORKFLOW_ID_TAREA = ? ORDER BY ID_ANOTACION'
  }),
  'workflow-assignment-state': Object.freeze({
    id: 'workflow-assignment-state',
    query: 'SELECT ID_ESTADO, INICIO_TAREAS_WORKFLOW_ID_TAREA, ID_ACTIVIDAD, FECHA_INICIO, FECHA_SELECCION, FECHA_FIN, ESTADO_TAREA, ID_USUARIO, ID_FLUJO_TRABAJO, ID_ACTIVIDAD_FLUJO_TRABAJO FROM estados_tarea_workflow WHERE INICIO_TAREAS_WORKFLOW_ID_TAREA = ? ORDER BY ID_ESTADO'
  }),
  'notes-audit': Object.freeze({
    id: 'notes-audit',
    query: "SELECT usuario_workflow_idU_suario, fecha_hora, operacion, ID_TAREA_WORKFLOW, opcion, descripcion_opcion, ip_transacion, id_operacion FROM wf_log_workflow WHERE ID_TAREA_WORKFLOW = ? AND descripcion_opcion = 'NOTA WORKFLOW' ORDER BY fecha_hora, id_operacion"
  }),
  'import-intent-state': Object.freeze({
    id: 'import-intent-state',
    query: 'SELECT intent_id, idempotency_key, status, version_token FROM workflow_import_intent WHERE task_id = ? ORDER BY created_utc, intent_id'
  }),
  'import-item-state': Object.freeze({
    id: 'import-item-state',
    query: 'SELECT item.intent_id, item.client_item_id, item.external_key, item.status, item.document_id, item.expedient_id, item.storage_status, item.relation_status, item.index_status, item.cache_status FROM workflow_import_intent_item item INNER JOIN workflow_import_intent intent ON intent.intent_id = item.intent_id WHERE intent.task_id = ? ORDER BY item.intent_id, item.client_item_id'
  }),
  'import-transition-audit': Object.freeze({
    id: 'import-transition-audit',
    query: 'SELECT transition.intent_id, transition.client_item_id, transition.previous_status, transition.new_status, transition.occurred_utc FROM workflow_import_intent_transition transition INNER JOIN workflow_import_intent intent ON intent.intent_id = transition.intent_id WHERE intent.task_id = ? ORDER BY transition.occurred_utc, transition.transition_id'
  }),
  'import-expedient-state': Object.freeze({
    id: 'import-expedient-state',
    query: 'SELECT inscription.intent_id, inscription.inscription_key, inscription.expedient_id, inscription.expedient_role, inscription.expedient_status, inscription.cache_status FROM workflow_import_inscription inscription INNER JOIN workflow_import_intent intent ON intent.intent_id = inscription.intent_id WHERE intent.task_id = ? ORDER BY inscription.intent_id, inscription.inscription_ordinal'
  }),
  'import-document-relation-state': Object.freeze({
    id: 'import-document-relation-state',
    query: 'SELECT related.intent_id, related.image_id, related.expected_expedient_id, related.destination_status, related.relation_status, related.reconciliation_status FROM workflow_import_related_document related WHERE related.task_id = ? ORDER BY related.intent_id, related.image_id, related.cabinet_name'
  }),
  'import-document-link-cache-state': Object.freeze({
    id: 'import-document-link-cache-state',
    query: 'SELECT cache.image_id, cache.expected_expedient_id, cache.relation_status, cache.created_utc, cache.verified_utc FROM workflow_import_document_link_cache cache WHERE cache.task_id = ? ORDER BY cache.image_id, cache.cabinet_name'
  }),
  'import-document-index-state': Object.freeze({
    id: 'import-document-index-state',
    query: 'SELECT related.intent_id, related.image_id, related.cabinet_index_status, related.electronic_index_status, related.xml_index_status, related.reconciliation_status FROM workflow_import_related_document related WHERE related.task_id = ? ORDER BY related.intent_id, related.image_id, related.cabinet_name'
  }),
  'registro-ruta-sii-workflow': Object.freeze({
    id: 'registro-ruta-sii-workflow', source: 'workflow',
    query: 'SELECT operation_id, route_id, route_name, task_id, receipt, enrollment, cabinet_name, status, attempts, last_error_code FROM workflow_registro_ruta_sii_outbox WHERE receipt = ? ORDER BY operation_id'
  }),
  'registro-ruta-sii-registro-publico': Object.freeze({
    id: 'registro-ruta-sii-registro-publico', source: 'workflow',
    query: 'SELECT DATOS_RECIBO, CODIGO_BARRAS, RAZON_SOCIAL, MATRICULA, COD_SEDE, ID_GABINETE, NOMBRE_GABINETE, ID_RUTA, FLAG FROM F_W_E_REGISTROPUBLICO WHERE DATOS_RECIBO = ? ORDER BY DATOS_RECIBO'
  }),
  'registro-ruta-sii-relacion': Object.freeze({
    id: 'registro-ruta-sii-relacion', source: 'docuarchi',
    query: 'SELECT expediente_archivo_ID_EXPEDIENTE, RadicadoExterno, FechaRegistro FROM ra_relacion_radicado_externo_expediente WHERE RadicadoExterno = ? ORDER BY expediente_archivo_ID_EXPEDIENTE'
  }),
  'registro-ruta-sii-outbox-unico': Object.freeze({
    id: 'registro-ruta-sii-outbox-unico', source: 'workflow',
    query: "SELECT CASE WHEN COUNT(*) <= 1 THEN 'VALID' ELSE 'INVALID' END AS cardinalidad FROM workflow_registro_ruta_sii_outbox WHERE receipt = ?"
  }),
  'registro-ruta-sii-registro-unico': Object.freeze({
    id: 'registro-ruta-sii-registro-unico', source: 'workflow',
    query: "SELECT CASE WHEN COUNT(*) <= 1 THEN 'VALID' ELSE 'INVALID' END AS cardinalidad FROM F_W_E_REGISTROPUBLICO WHERE DATOS_RECIBO = ?"
  }),
  'registro-ruta-sii-relacion-unica': Object.freeze({
    id: 'registro-ruta-sii-relacion-unica', source: 'docuarchi',
    query: "SELECT CASE WHEN COUNT(*) <= 1 THEN 'VALID' ELSE 'INVALID' END AS cardinalidad FROM ra_relacion_radicado_externo_expediente WHERE RadicadoExterno = ?"
  }),
  'production-document-records': Object.freeze({
    id: 'production-document-records', source: 'docuarchi',
    query: 'SELECT ID_REGISTRO_PRODUCION_DOCUMENTAL, ID_DOCUMENTO_DOCUARCHI_ALMACEN, NOMBRE_GABINETE, DESCRIPCION_TIPO_DOCUMENTO, SEGUNDO_NOMBRE_DOCUMENTO FROM registro_producion_documental WHERE EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE = ? ORDER BY ID_REGISTRO_PRODUCION_DOCUMENTAL'
  })
});

const IMPORT_CONTROLS = Object.freeze([
  'import-intent-state', 'import-item-state', 'import-transition-audit', 'import-expedient-state',
  'import-document-relation-state', 'import-document-link-cache-state', 'import-document-index-state'
]);
const IMPORT_CONTROLS_UNCHANGED = Object.freeze(Object.fromEntries(IMPORT_CONTROLS.map((id) => [id, 'unchanged'])));
const IMPORT_CONTROLS_CHANGED = Object.freeze(Object.fromEntries(IMPORT_CONTROLS.map((id) => [id, 'changed'])));
const IMPORT_EXECUTION_CONTROLS = Object.freeze({
  ...IMPORT_CONTROLS_CHANGED,
  'import-document-link-cache-state': 'expedient-mode'
});
const IMPORT_RETRY_CONTROLS = Object.freeze({
  ...IMPORT_CONTROLS_CHANGED,
  'import-expedient-state': 'unchanged'
});
const IMPORT_ENLASE_EXECUTION_CONTROLS = Object.freeze({
  'import-intent-state': 'changed',
  'import-item-state': 'changed',
  'import-transition-audit': 'changed',
  'import-expedient-state': 'unchanged',
  'import-document-relation-state': 'unchanged',
  'import-document-link-cache-state': 'unchanged',
  'import-document-index-state': 'unchanged'
});

const ADAPTER_REGISTRY = Object.freeze({
  [NOTES_READ_E2E_ADAPTER.id]: NOTES_READ_E2E_ADAPTER,
  [NOTES_WRITE_E2E_ADAPTER.id]: NOTES_WRITE_E2E_ADAPTER,
  [IMPORTAR_SERVICIO_WEB_E2E_ADAPTER.id]: IMPORTAR_SERVICIO_WEB_E2E_ADAPTER,
  [REGISTRO_TAREA_RUTA_SII_E2E_ADAPTER.id]: REGISTRO_TAREA_RUTA_SII_E2E_ADAPTER,
  [PRODUCTION_DOCUMENT_UPLOAD_E2E_ADAPTER.id]: PRODUCTION_DOCUMENT_UPLOAD_E2E_ADAPTER,
  [SCANNER_LINK_OVERLAY_E2E_ADAPTER.id]: SCANNER_LINK_OVERLAY_E2E_ADAPTER
});

const SCENARIO_REGISTRY = Object.freeze({
  'scanner-link-overlay-execution': Object.freeze({
    id: 'scanner-link-overlay-execution', doc: 'doc89', stage: 'execution', adapterId: 'scanner-link-overlay',
    requiredAuthorizations: Object.freeze(['environment', 'account']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'scanner-link', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: Object.freeze(['workflow-assignment-state']),
    controlExpectations: Object.freeze({ 'workflow-assignment-state': 'unchanged' }),
    transport: Object.freeze({ session: 'workflow', service: 'scanner-link-overlay' }),
    expectations: Object.freeze(['scanner-link-overlay-ui', 'single-storage', 'single-projection', 'no-navigation', 'sanitized-evidence'])
  }),
  'production-document-upload-execution': Object.freeze({
    id: 'production-document-upload-execution', doc: 'doc88', stage: 'execution', adapterId: 'production-document-upload',
    requiredAuthorizations: Object.freeze(['environment', 'account', 'discardable-file']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'production-document-expedient', role: 'execution', profileField: 'expedientId', mutating: true, contractId: 'production-document-expedient-controls' }),
    controlProfileField: 'expedientId',
    controls: Object.freeze(['production-document-records']),
    controlExpectations: Object.freeze({ 'production-document-records': 'changed' }),
    transport: Object.freeze({ session: 'workflow', service: 'production-document-upload' }),
    expectations: Object.freeze(['production-document-upload-execution-ui', 'single-upload-request', 'visual-projection', 'no-navigation', 'sanitized-evidence'])
  }),
  'production-document-upload-preview': Object.freeze({
    id: 'production-document-upload-preview', doc: 'doc88', stage: 'preview', adapterId: 'production-document-upload',
    requiredAuthorizations: Object.freeze(['environment', 'account', 'discardable-file']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: null,
    controlProfileField: 'expedientId',
    controls: Object.freeze(['production-document-records']),
    controlExpectations: Object.freeze({ 'production-document-records': 'unchanged' }),
    transport: Object.freeze({ session: 'workflow', service: 'production-document-upload' }),
    expectations: Object.freeze(['production-document-upload-preview-ui', 'no-upload-request', 'no-navigation', 'sanitized-evidence'])
  }),
  'registro-ruta-sii-execution': Object.freeze({
    id: 'registro-ruta-sii-execution', doc: 'doc87', stage: 'execution', adapterId: 'registro-tarea-ruta-sii',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-route-receipt', role: 'execution', profileField: 'receipt', mutating: true, contractId: 'workflow-route-receipt-controls' }),
    controls: Object.freeze([
      'registro-ruta-sii-workflow', 'registro-ruta-sii-registro-publico', 'registro-ruta-sii-relacion',
      'registro-ruta-sii-outbox-unico', 'registro-ruta-sii-registro-unico', 'registro-ruta-sii-relacion-unica'
    ]),
    controlExpectations: Object.freeze({
      'registro-ruta-sii-workflow': 'changed',
      'registro-ruta-sii-registro-publico': 'changed',
      'registro-ruta-sii-relacion': 'relation-mode',
      'registro-ruta-sii-outbox-unico': 'unchanged',
      'registro-ruta-sii-registro-unico': 'unchanged',
      'registro-ruta-sii-relacion-unica': 'unchanged'
    }),
    transport: Object.freeze({ session: 'workflow', service: 'workflow-registro-ruta-sii' }),
    expectations: Object.freeze(['registro-ruta-sii-ui', 'single-task', 'idempotent-retry', 'no-navigation', 'sanitized-evidence'])
  }),
  'import-sii-enlase-anonymous': Object.freeze({
    id: 'import-sii-enlase-anonymous', doc: 'doc83', stage: 'anonymous', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze([]),
    resource: null,
    controls: Object.freeze([]),
    controlExpectations: Object.freeze({}),
    transport: Object.freeze({ session: 'none', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['blocked-without-session', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'notes-anonymous': Object.freeze({
    id: 'notes-anonymous',
    doc: 'doc41',
    stage: 'anonymous',
    adapterId: 'notes-read',
    requiredAuthorizations: Object.freeze([]),
    requiredSecrets: Object.freeze([]),
    resource: null,
    controls: Object.freeze([]),
    controlExpectations: Object.freeze({}),
    transport: Object.freeze({ session: 'none', service: 'notes-modern' }),
    expectations: Object.freeze(['blocked-without-session', 'sanitized-evidence'])
  }),
  'notes-read': Object.freeze({
    id: 'notes-read',
    doc: 'doc41',
    stage: 'read',
    adapterId: 'notes-read',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: Object.freeze(['notes-task-state', 'notes-audit']),
    controlExpectations: Object.freeze({ 'notes-task-state': 'unchanged', 'notes-audit': 'unchanged' }),
    transport: Object.freeze({ session: 'workflow', service: 'notes-modern' }),
    expectations: Object.freeze(['no-state-change', 'no-audit-change', 'sanitized-evidence'])
  }),
  'notes-write': Object.freeze({
    id: 'notes-write',
    doc: 'doc42',
    stage: 'execution',
    adapterId: 'notes-write',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'execution', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: Object.freeze(['notes-task-state', 'notes-audit']),
    transport: Object.freeze({ session: 'workflow', service: 'notes-modern' }),
    controlExpectations: Object.freeze({ 'notes-task-state': 'unchanged', 'notes-audit': 'changed' }),
    expectations: Object.freeze(['no-state-change', 'audit-change', 'idempotent-create', 'version-conflict', 'sanitized-evidence'])
  }),
  'notes-concurrency': Object.freeze({
    id: 'notes-concurrency',
    doc: 'doc42',
    stage: 'concurrency',
    adapterId: 'notes-write',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'concurrency', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: Object.freeze(['notes-task-state', 'notes-audit']),
    controlExpectations: Object.freeze({ 'notes-task-state': 'changed', 'notes-audit': 'changed' }),
    transport: Object.freeze({ session: 'workflow', service: 'notes-modern' }),
    expectations: Object.freeze(['state-change', 'audit-change', 'single-success', 'version-conflict', 'sanitized-evidence'])
  }),
  'import-sii-enlase-read': Object.freeze({
    id: 'import-sii-enlase-read', doc: 'doc80', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_CONTROLS_UNCHANGED,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'enlase-context', 'no-state-change', 'secure-preview', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-enlase-ui': Object.freeze({
    id: 'import-sii-enlase-ui', doc: 'doc82', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_CONTROLS_UNCHANGED,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'enlase-context', 'enlase-ui', 'no-state-change', 'secure-preview-ui', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-enlase-layout-review': Object.freeze({
    id: 'import-sii-enlase-layout-review', doc: 'doc83', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_CONTROLS_UNCHANGED,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'enlase-context', 'manual-layout-review', 'no-state-change', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-enlase-execution': Object.freeze({
    id: 'import-sii-enlase-execution', doc: 'doc81', stage: 'execution', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'execution', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_ENLASE_EXECUTION_CONTROLS,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'enlase-context', 'single-intent', 'physical-evidence', 'no-expedient-effects', 'no-task-transition', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-enlase-manual-visual': Object.freeze({
    id: 'import-sii-enlase-manual-visual', doc: 'doc83', stage: 'execution', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'manual-visual', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_ENLASE_EXECUTION_CONTROLS,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'enlase-context', 'manual-visual-execution', 'secure-preview-ui', 'temporary-feature-gate', 'sanitized-evidence'])
  }),  'import-sii-enlase-assignment': Object.freeze({
    id: 'import-sii-enlase-assignment', doc: 'doc83', stage: 'assignment', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'assignment', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: Object.freeze(['workflow-assignment-state']),
    controlExpectations: Object.freeze({ 'workflow-assignment-state': 'assignment-mode' }),
    transport: Object.freeze({ session: 'workflow', service: 'workflow-enlase-assignment' }),
    expectations: Object.freeze(['enlase-context', 'explicit-assignment-ui', 'authoritative-document-validation', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-diagnostics-ready': Object.freeze({
    id: 'import-sii-diagnostics-ready', doc: 'doc134', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: Object.freeze([...IMPORT_CONTROLS, 'workflow-assignment-state']),
    controlExpectations: Object.freeze({ ...IMPORT_CONTROLS_UNCHANGED, 'workflow-assignment-state': 'unchanged' }),
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['no-state-change', 'query-diagnostics', 'sanitized-evidence'])
  }),
  'import-sii-diagnostics-empty': Object.freeze({
    id: 'import-sii-diagnostics-empty', doc: 'doc134', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: Object.freeze([...IMPORT_CONTROLS, 'workflow-assignment-state']),
    controlExpectations: Object.freeze({ ...IMPORT_CONTROLS_UNCHANGED, 'workflow-assignment-state': 'unchanged' }),
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['no-state-change', 'query-diagnostics', 'sanitized-evidence'])
  }),
  'import-sii-diagnostics-error': Object.freeze({
    id: 'import-sii-diagnostics-error', doc: 'doc134', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: Object.freeze([...IMPORT_CONTROLS, 'workflow-assignment-state']),
    controlExpectations: Object.freeze({ ...IMPORT_CONTROLS_UNCHANGED, 'workflow-assignment-state': 'unchanged' }),
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['no-state-change', 'query-diagnostics', 'sanitized-evidence'])
  }),
  'import-sii-read': Object.freeze({
    id: 'import-sii-read', doc: 'doc56', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'read', profileField: 'taskId', mutating: false }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_CONTROLS_UNCHANGED,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'no-state-change', 'secure-preview-ui', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-recovery': Object.freeze({
    id: 'import-sii-recovery', doc: 'doc56', stage: 'read', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'recovery', profileField: 'taskId', mutating: false }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_CONTROLS_UNCHANGED,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['existing-intent', 'no-state-change', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-retry': Object.freeze({
    id: 'import-sii-retry', doc: 'doc56', stage: 'execution', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-import-retry', role: 'retry', profileField: 'taskId', mutating: true, contractId: 'workflow-import-retry-controls' }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_RETRY_CONTROLS,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['existing-retryable-intent', 'single-document', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-execution': Object.freeze({
    id: 'import-sii-execution', doc: 'doc56', stage: 'execution', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'execution', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_EXECUTION_CONTROLS,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'state-change', 'selected-documents', 'temporary-feature-gate', 'sanitized-evidence'])
  }),
  'import-sii-concurrency': Object.freeze({
    id: 'import-sii-concurrency', doc: 'doc56', stage: 'concurrency', adapterId: 'importar-servicio-web',
    requiredAuthorizations: Object.freeze(['environment', 'gate']),
    requiredSecrets: Object.freeze(['workflow-account', 'workflow-password', 'readonly-db-user', 'readonly-db-password']),
    resource: Object.freeze({ kind: 'workflow-task', role: 'concurrency', profileField: 'taskId', mutating: true, contractId: 'workflow-task-controls' }),
    controls: IMPORT_CONTROLS,
    controlExpectations: IMPORT_CONTROLS_CHANGED,
    transport: Object.freeze({ session: 'workflow', service: 'importar-servicio-web-modern' }),
    expectations: Object.freeze(['real-sii', 'single-intent', 'selected-documents', 'version-conflict', 'temporary-feature-gate', 'sanitized-evidence'])
  })
});

function validateAdapter(adapter) {
  if (!adapter || typeof adapter !== 'object') fail('E2E_PLATFORM_ADAPTER_INVALID');
  assertId(adapter.id, 'E2E_PLATFORM_ADAPTER_INVALID');
  if (typeof adapter.servicePath !== 'string' || !/^[A-Za-z0-9_./-]+\.asmx$/i.test(adapter.servicePath) || adapter.servicePath.includes('..')) {
    fail('E2E_PLATFORM_ADAPTER_INVALID');
  }
  if (!adapter.operations || typeof adapter.operations !== 'object' || Object.keys(adapter.operations).length === 0) fail('E2E_PLATFORM_ADAPTER_INVALID');
  for (const operation of Object.values(adapter.operations)) {
    if (!operation || typeof operation !== 'object' || typeof operation.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{2,80}$/.test(operation.id) || !Array.isArray(operation.payload)) {
      fail('E2E_PLATFORM_ADAPTER_INVALID');
    }
  }
}

function validateScenario(scenario) {
  if (!scenario || typeof scenario !== 'object') fail('E2E_PLATFORM_SCENARIO_INVALID');
  assertId(scenario.id, 'E2E_PLATFORM_SCENARIO_INVALID');
  assertId(scenario.doc, 'E2E_PLATFORM_SCENARIO_INVALID');
  if (!STAGES.includes(scenario.stage)) fail('E2E_PLATFORM_SCENARIO_INVALID');
  assertId(scenario.adapterId, 'E2E_PLATFORM_SCENARIO_INVALID');
  assertStringList(scenario.requiredAuthorizations, 'E2E_PLATFORM_SCENARIO_INVALID');
  assertStringList(scenario.requiredSecrets, 'E2E_PLATFORM_SCENARIO_INVALID');
  assertStringList(scenario.controls, 'E2E_PLATFORM_SCENARIO_INVALID');
  assertStringList(scenario.expectations, 'E2E_PLATFORM_SCENARIO_INVALID');
  if (!scenario.controlExpectations || typeof scenario.controlExpectations !== 'object' || Array.isArray(scenario.controlExpectations)) {
    fail('E2E_PLATFORM_SCENARIO_INVALID');
  }
  const expectationControls = Object.keys(scenario.controlExpectations).sort();
  if (expectationControls.length !== scenario.controls.length || expectationControls.some((id, index) => id !== [...scenario.controls].sort()[index])) {
    fail('E2E_PLATFORM_SCENARIO_INVALID');
  }
  for (const expectation of Object.values(scenario.controlExpectations)) {
    if (!['changed', 'unchanged', 'expedient-mode', 'assignment-mode', 'relation-mode'].includes(expectation)) fail('E2E_PLATFORM_SCENARIO_INVALID');
  }
  if (!scenario.transport || typeof scenario.transport !== 'object' || !['none', 'workflow'].includes(scenario.transport.session) || typeof scenario.transport.service !== 'string') {
    fail('E2E_PLATFORM_SCENARIO_INVALID');
  }
  if (scenario.resource !== null) {
    if (!scenario.resource || typeof scenario.resource !== 'object' || typeof scenario.resource.mutating !== 'boolean') fail('E2E_PLATFORM_SCENARIO_INVALID');
    assertId(scenario.resource.kind, 'E2E_PLATFORM_SCENARIO_INVALID');
    assertId(scenario.resource.role, 'E2E_PLATFORM_SCENARIO_INVALID');
    if (typeof scenario.resource.profileField !== 'string' || !/^[a-z][A-Za-z0-9]{1,79}$/.test(scenario.resource.profileField)) fail('E2E_PLATFORM_SCENARIO_INVALID');
    if (scenario.resource.mutating && (typeof scenario.resource.contractId !== 'string' || !SAFE_ID.test(scenario.resource.contractId))) {
      fail('E2E_PLATFORM_SCENARIO_INVALID');
    }
  }
  if (scenario.controlProfileField !== undefined &&
      (typeof scenario.controlProfileField !== 'string' || !/^[a-z][A-Za-z0-9]{1,79}$/.test(scenario.controlProfileField))) {
    fail('E2E_PLATFORM_SCENARIO_INVALID');
  }
}

function validateRegistry() {
  for (const [id, control] of Object.entries(CONTROL_REGISTRY)) {
    assertId(id, 'E2E_PLATFORM_CONTROL_INVALID');
    if (!control || control.id !== id || SENSITIVE_KEY.test(id)) fail('E2E_PLATFORM_CONTROL_INVALID');
    assertReadOnlySql(control.query, 'E2E_PLATFORM_CONTROL_INVALID');
  }
  for (const [id, adapter] of Object.entries(ADAPTER_REGISTRY)) {
    assertId(id, 'E2E_PLATFORM_ADAPTER_INVALID');
    validateAdapter(adapter);
    if (adapter.id !== id) fail('E2E_PLATFORM_ADAPTER_INVALID');
  }
  for (const [id, scenario] of Object.entries(SCENARIO_REGISTRY)) {
    assertId(id, 'E2E_PLATFORM_SCENARIO_INVALID');
    validateScenario(scenario);
    if (scenario.id !== id || !ADAPTER_REGISTRY[scenario.adapterId]) fail('E2E_PLATFORM_SCENARIO_INVALID');
    if (typeof ADAPTER_REGISTRY[scenario.adapterId][STAGE_HANDLER[scenario.stage]] !== 'function') fail('E2E_PLATFORM_SCENARIO_INVALID');
    for (const control of scenario.controls) if (!CONTROL_REGISTRY[control]) fail('E2E_PLATFORM_SCENARIO_INVALID');
  }
}

function resolveScenario(id) {
  if (typeof id !== 'string' || !SCENARIO_REGISTRY[id]) fail('E2E_PLATFORM_SCENARIO_UNREGISTERED');
  return SCENARIO_REGISTRY[id];
}

function resolveAdapter(id) {
  if (typeof id !== 'string' || !ADAPTER_REGISTRY[id]) fail('E2E_PLATFORM_ADAPTER_UNREGISTERED');
  return ADAPTER_REGISTRY[id];
}

function resolveControls(ids) {
  if (!Array.isArray(ids)) fail('E2E_PLATFORM_CONTROL_UNREGISTERED');
  return Object.freeze(ids.map((id) => {
    if (typeof id !== 'string' || !CONTROL_REGISTRY[id]) fail('E2E_PLATFORM_CONTROL_UNREGISTERED');
    return CONTROL_REGISTRY[id];
  }));
}

validateRegistry();

module.exports = {
  ADAPTER_REGISTRY,
  CONTROL_REGISTRY,
  SCENARIO_REGISTRY,
  STAGE_HANDLER,
  STAGES,
  resolveAdapter,
  resolveControls,
  resolveScenario,
  validateRegistry
};
