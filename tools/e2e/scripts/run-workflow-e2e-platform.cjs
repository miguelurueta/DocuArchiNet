'use strict';

const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium, request } = require('playwright');
const {
  collectConfirmation,
  collectValue,
  promptWithTimeout,
  requireInteractiveConsole
} = require('./support/interactive-e2e-console.cjs');
const { queryFingerprint } = require('./support/doc32-e2e-odbc.cjs');
const { createAuthenticatedWorkflowSession } = require('../tests/support/authenticated-workflow-session.cjs');
const {
  executePlatformRun,
  assertPlatformIntegrity,
  captureLegacyIntegrityBaseline,
  normalizeDocumentUrl,
  preflightPlatform,
  requiredAuthorizationsFor
} = require('./support/workflow-e2e-platform.cjs');
const { loadProfile } = require('./support/workflow-e2e-platform-profile.cjs');
const { resolveScenario } = require('./support/workflow-e2e-platform-registry.cjs');
const { uploadOutcome } = require('./support/doc117-alm03-failure-evidence.cjs');

const e2eRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(e2eRoot, '..', '..');
const SAFE_IDENTIFIER = /^[a-z][a-z0-9-]{1,79}$/;
const AUTHORIZATION_LABELS = Object.freeze({
  environment: '¿Autoriza este ambiente de pruebas?',
  account: '¿Confirma que la cuenta indicada está autorizada para esta prueba?',
  'discardable-file': '¿Confirma que el archivo de prueba es descartable?',
  'local-tls': '¿Autoriza temporalmente el certificado local autofirmado?',
  execution: '¿Autoriza la ejecución sobre un recurso descartable?',
  concurrency: '¿Autoriza la concurrencia sobre un recurso descartable?',
  'ui-lock': '¿Autoriza el bloqueo UI sobre un recurso descartable?',
  'discardable-resource': '¿Confirma que el recurso es descartable?'
  ,gate: '¿Autoriza activar temporalmente el gate moderno y restaurarlo al finalizar?'
});
const SECRET_LABELS = Object.freeze({
  'workflow-account': Object.freeze({ label: 'Cuenta Workflow autorizada', secret: false }),
  'workflow-password': Object.freeze({ label: 'Contraseña Workflow', secret: true }),
  'readonly-db-user': Object.freeze({ label: 'Usuario MySQL de solo lectura', secret: false }),
  'readonly-db-password': Object.freeze({ label: 'Contraseña MySQL de solo lectura', secret: true })
});

function fail(code) {
  const error = new Error(`La plataforma E2E no inició la corrida (${code}).`);
  error.code = code;
  throw error;
}

function classifyProductionStorageRejection(value) {
  const message = String(value || '').normalize('NFKC').toLocaleUpperCase('es-CO');
  if (message === 'DOC117_ALM03_DIAGNOSTIC_WRITER_BLOCKED') return 'PRODUCCION_DOCUMENTAL_E2E_DIAGNOSTIC_WRITER_BLOCKED';
  if (message === 'DOC117_ALM03_DIAGNOSTIC_CONTEXT_REJECTED') return 'PRODUCCION_DOCUMENTAL_E2E_DIAGNOSTIC_CONTEXT_REJECTED';
  if (message === 'DOC117_ALM03_DIAGNOSTIC_EVIDENCE_FAILED') return 'PRODUCCION_DOCUMENTAL_E2E_DIAGNOSTIC_EVIDENCE_FAILED';
  if (message.includes('INCONSISTENCIA GENERAL FUNCION UPLOAD_SAVE_FILE_GESTION_RESPUESTA')) return 'PRODUCCION_DOCUMENTAL_E2E_UPLOAD_SAVE_EXCEPTION';
  if (/REFERENCIA A OBJETO|OBJECT REFERENCE|NULLREFERENCE/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_NULL_REFERENCE';
  if (message.includes('PRODUCCION_CARGA_ARCHIVO_NO_DISPONIBLE')) return 'PRODUCCION_DOCUMENTAL_E2E_FILE_UNAVAILABLE';
  if (message.includes('PRODUCCION_CARGA_CONTEXTO_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_CONTEXT_REJECTED';
  if (message.includes('PRODUCCION_CARGA_CONFIGURACION_INCOMPLETA')) return 'PRODUCCION_DOCUMENTAL_E2E_CONFIGURATION_REJECTED';
  if (message.includes('PRODUCCION_CARGA_ALMACENAMIENTO_RECHAZADO')) return 'PRODUCCION_DOCUMENTAL_E2E_STORAGE_EXCEPTION';
  if (message.includes('PRODUCCION_CARGA_GABINETE_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_CABINET_REJECTED';
  if (message.includes('PRODUCCION_CARGA_RELACION_INDICE_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_INDEX_RELATION_REJECTED';
  if (message.includes('PRODUCCION_CARGA_CAMPOS_FECHA_INVALIDOS')) return 'PRODUCCION_DOCUMENTAL_E2E_DATE_FIELDS_REJECTED';
  if (message.includes('PRODUCCION_CARGA_EXPEDIENTE_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_EXPEDIENT_REJECTED';
  if (message.includes('PRODUCCION_CARGA_CLASE_DOCUMENTAL_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_CLASS_REJECTED';
  if (message.includes('PRODUCCION_CARGA_FECHA_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_DATE_REJECTED';
  if (message.includes('PRODUCCION_CARGA_INDICE_GABINETE_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_CABINET_INDEX_REJECTED';
  if (message.includes('PRODUCCION_CARGA_EXTENSION_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_EXTENSION_REJECTED';
  if (message.includes('PRODUCCION_CARGA_PERSISTENCIA_RECHAZADA')) return 'PRODUCCION_DOCUMENTAL_E2E_PERSISTENCE_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_SOLICITUD_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_REQUEST_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_CONTEXTO_TEMPORAL_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_TEMP_CONTEXT_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_SESION_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_SESSION_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_RUTA_TEMPORAL_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_TEMP_PATH_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_ARCHIVO_TEMPORAL_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_TEMP_FILE_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_ALMACENAMIENTO_INVALIDO')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_STORAGE_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_RESPUESTA_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_OUTPUT_REJECTED';
  if (message.includes('PRODUCCION_CARGA_HANDLER_SERIALIZACION_INVALIDA')) return 'PRODUCCION_DOCUMENTAL_E2E_HANDLER_SERIALIZATION_REJECTED';
  if (/CAMPO.*OBLIGATOR|MATR[IÍ].*CAMPO|GABINETE/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_CABINET_CONFIGURATION_REJECTED';
  if (/CLASE.*DOCUMENTO|TIPO.*DOCUMENTO|FORMATO/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_CLASS_REJECTED';
  if (/EXTENSI[ÓO]N|DA_EXTENSION/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_EXTENSION_REJECTED';
  if (/EXPEDIENTE/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_EXPEDIENT_REJECTED';
  if (/RUTA.*ALMACEN|DISCO|CARPETA/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_STORAGE_CONFIGURATION_REJECTED';
  if (/P[AÁ]GINA|PDF|ITEXT/.test(message)) return 'PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_ANALYSIS_REJECTED';
  return 'PRODUCCION_DOCUMENTAL_E2E_STORAGE_REJECTED';
}

function parseArguments(argv) {
  const result = { scenarioId: null, profilePath: null, requestedAuthorizations: new Set() };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (!['--scenario', '--profile', '--authorize'].includes(argument)) fail('E2E_PLATFORM_ARGUMENT_INVALID');
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) fail('E2E_PLATFORM_ARGUMENT_VALUE_REQUIRED');
    index += 1;
    if (argument === '--scenario') {
      if (!SAFE_IDENTIFIER.test(value) || result.scenarioId) fail('E2E_PLATFORM_ARGUMENT_INVALID');
      result.scenarioId = value;
    } else if (argument === '--profile') {
      if (result.profilePath) fail('E2E_PLATFORM_ARGUMENT_INVALID');
      result.profilePath = value;
    } else {
      for (const authorization of value.split(',')) {
        if (!SAFE_IDENTIFIER.test(authorization)) fail('E2E_PLATFORM_ARGUMENT_INVALID');
        result.requestedAuthorizations.add(authorization);
      }
    }
  }
  if (!result.scenarioId || !result.profilePath) fail('E2E_PLATFORM_ARGUMENT_REQUIRED');
  return result;
}

async function collectAuthorizations(required, requested) {
  if (requested.size !== required.length || required.some((authorization) => !requested.has(authorization))) {
    fail('E2E_PLATFORM_AUTHORIZATION_ARGUMENT_REQUIRED');
  }
  if (required.length === 0) return new Set();
  requireInteractiveConsole();
  const confirmations = {};
  for (const authorization of required) {
    const label = AUTHORIZATION_LABELS[authorization];
    if (!label) fail('E2E_PLATFORM_AUTHORIZATION_INVALID');
    await collectConfirmation(confirmations, authorization, label);
  }
  return new Set(required);
}

async function collectSecrets(plan) {
  if (plan.scenario.requiredSecrets.length === 0) return {};
  requireInteractiveConsole();
  const values = {};
  for (const secretName of plan.scenario.requiredSecrets) {
    const instruction = SECRET_LABELS[secretName];
    if (!instruction) fail('E2E_PLATFORM_SECRET_REGISTRY_INVALID');
    await collectValue(values, secretName, instruction.label, { secret: instruction.secret });
  }
  return values;
}

function endpoint(baseUrl, servicePath, operation) {
  return new URL(`${servicePath}/${operation}`, baseUrl).toString();
}

function assertPublicResponse(dto) {
  const serialized = JSON.stringify(dto);
  if (/System\.(?:Exception|Data)|(?:SELECT|INSERT|UPDATE|DELETE)\s/i.test(serialized)) fail('E2E_PLATFORM_RESPONSE_REJECTED');
}

async function createClient({ context, plan }) {
  if (context && !plan.profile.ignoreHttpsErrors) return { request: context.request, dispose: async () => {} };
  const options = context ? { storageState: await context.storageState() } : {};
  if (plan.profile.ignoreHttpsErrors) options.ignoreHTTPSErrors = true;
  const api = await request.newContext(options);
  return { request: api, dispose: () => api.dispose() };
}

async function invokeNotes({ client, servicePath, operation, payload, plan }) {
  const started = performance.now();
  const response = await client.request.post(endpoint(plan.profile.baseUrl, servicePath, operation), {
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    data: payload,
    timeout: Math.min(plan.profile.budgetMs, 60000)
  });
  const elapsedMs = Math.round(performance.now() - started);
  if (!response.ok()) fail('E2E_PLATFORM_HTTP_FAILED');
  const envelope = await response.json();
  if (!envelope || typeof envelope.d !== 'object' || envelope.d === null) fail('E2E_PLATFORM_RESPONSE_INVALID');
  assertPublicResponse(envelope.d);
  return { dto: envelope.d, elapsedMs };
}

async function consumeImportPreview({ client, plan, descriptorId, method }) {
  if (typeof descriptorId !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(descriptorId)) fail('IMPORT_E2E_PREVIEW_DESCRIPTOR_INVALID');
  if (!['GET', 'HEAD'].includes(method)) fail('IMPORT_E2E_PREVIEW_METHOD_INVALID');
  const started = performance.now();
  const url = new URL('workflow/ImportarServicioWebPreview.ashx', plan.profile.baseUrl);
  url.searchParams.set('d', descriptorId);
  const response = await client.request.fetch(url.toString(), { method, timeout: Math.min(plan.profile.budgetMs, 60000) });
  const headers = response.headers();
  const body = method === 'GET' && response.status() === 200 ? await response.body() : Buffer.alloc(0);
  return Object.freeze({
    status: response.status(), elapsedMs: Math.round(performance.now() - started),
    contentType: headers['content-type'] || '', contentLength: Number(headers['content-length'] || 0),
    contentDisposition: headers['content-disposition'] || '', cacheControl: headers['cache-control'] || '',
    noSniff: headers['x-content-type-options'] || '', frameOptions: headers['x-frame-options'] || '',
    bodyLength: body.length
  });
}

async function writeEvidence(evidence) {
  const destination = path.join(e2eRoot, 'artifacts', `workflow-e2e-platform-${evidence.scenario}.json`);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
}

async function selectWorkflowTask(page, plan) {
    const taskId = plan.profile[plan.scenario.resource.profileField];
    if (!Number.isSafeInteger(taskId) || taskId <= 0) fail('E2E_PLATFORM_TASK_CONTEXT_INVALID');
    await page.goto(new URL('workflow/Webworkflow.aspx', plan.profile.baseUrl).toString(), {
      waitUntil: 'domcontentloaded',
      timeout: Math.min(plan.profile.budgetMs, 60000)
    });
    const expectedTaskId = String(taskId);
    if (['import-sii-enlase-read', 'import-sii-enlase-ui', 'import-sii-enlase-layout-review', 'import-sii-enlase-execution', 'import-sii-enlase-manual-visual'].includes(plan.scenario.id) ||
        plan.scenario.id === 'import-sii-enlase-assignment') {
      const enlaceSelection = page.locator('#HiddenIdFlujo');
      await enlaceSelection.waitFor({ state: 'attached', timeout: Math.min(plan.profile.budgetMs, 60000) });
      const isExpectedEnlase = (value) => {
        const parts = String(value || '').split('|');
        return parts.length >= 4 && parts[0] === expectedTaskId && parts[3].toUpperCase() === 'ENLASE';
      };
      if (!isExpectedEnlase(await enlaceSelection.inputValue())) {
        const selectionTimeout = Math.min(plan.profile.budgetMs, 60000);
        await page.evaluate(() => {
          if (typeof window.hide_area_workflow_seleccion === 'function') window.hide_area_workflow_seleccion();
        });
        const selectCommand = page.locator(`[tip_event="seleccion_tarea_wf"][idd="${taskId}"]`).first();
        if (!await selectCommand.count()) {
          const taskSearch = page.locator('#auto_complex:visible');
          await taskSearch.waitFor({ state: 'visible', timeout: selectionTimeout });
          await taskSearch.fill(expectedTaskId);
          await page.locator('button[title="consultar lista"]:visible').click();
        }
        await Promise.race([
          selectCommand.waitFor({ state: 'attached', timeout: selectionTimeout }),
          page.waitForFunction(
            (expected) => {
              const parts = String(document.querySelector('#HiddenIdFlujo')?.value || '').split('|');
              return parts.length >= 4 && parts[0] === expected && parts[3].toUpperCase() === 'ENLASE';
            },
            expectedTaskId,
            { timeout: selectionTimeout }
          )
        ]).catch(() => fail('E2E_PLATFORM_ENLASE_TASK_NOT_LISTED'));
        if (isExpectedEnlase(await enlaceSelection.inputValue())) return;
        await page.evaluate((expected) => {
          const candidate = document.querySelector(`[tip_event="seleccion_tarea_wf"][idd="${expected}"]`);
          const stagedTask = document.querySelector('#Hidden_id_tarea_sel');
          const officialSelector = document.querySelector('#ButtonSeleccionGrupo');
          if (!candidate || !stagedTask || !officialSelector) throw new Error('E2E_PLATFORM_TASK_SELECTION_CONTROLS_UNAVAILABLE');
          stagedTask.value = expected;
          officialSelector.click();
        }, expectedTaskId).catch(() => fail('E2E_PLATFORM_TASK_SELECTION_CONTROLS_UNAVAILABLE'));
        await page.waitForFunction(
          (expected) => {
            const parts = String(document.querySelector('#HiddenIdFlujo')?.value || '').split('|');
            return parts.length >= 4 && parts[0] === expected && parts[3].toUpperCase() === 'ENLASE';
          },
          expectedTaskId,
          { timeout: selectionTimeout }
        ).catch(() => fail('E2E_PLATFORM_ENLASE_CONTEXT_REJECTED'));
      }
      if (!isExpectedEnlase(await enlaceSelection.inputValue())) fail('E2E_PLATFORM_ENLASE_CONTEXT_UNAVAILABLE');
      return;
    }
    const selectedTask = page.locator('#Hidden_id_tarea_selecionada');
    await selectedTask.waitFor({ state: 'attached', timeout: Math.min(plan.profile.budgetMs, 60000) });
    if (await selectedTask.inputValue() !== expectedTaskId) {
      await page.evaluate(() => {
        if (typeof window.hide_area_workflow_seleccion === 'function') window.hide_area_workflow_seleccion();
      });
      const selectCommand = page.locator(`[tip_event="seleccion_tarea_wf"][idd="${taskId}"]:visible`).first();
      if (!await selectCommand.count()) {
        const taskSearch = page.locator('#auto_complex:visible');
        await taskSearch.waitFor({ state: 'visible', timeout: Math.min(plan.profile.budgetMs, 30000) });
        await taskSearch.fill(expectedTaskId);
        await page.locator('button[title="consultar lista"]:visible').click();
      }
      await selectCommand.waitFor({ state: 'visible', timeout: Math.min(plan.profile.budgetMs, 30000) });
      await page.evaluate((expected) => {
        const candidate = document.querySelector(`[tip_event="seleccion_tarea_wf"][idd="${expected}"]`);
        const stagedTask = document.querySelector('#Hidden_id_tarea_sel');
        const officialSelector = document.querySelector('#ButtonSeleccionGrupo');
        if (!candidate || !stagedTask || !officialSelector) throw new Error('E2E_PLATFORM_TASK_SELECTION_CONTROLS_UNAVAILABLE');
        stagedTask.value = expected;
        officialSelector.click();
      }, expectedTaskId).catch(() => fail('E2E_PLATFORM_TASK_SELECTION_CONTROLS_UNAVAILABLE'));
      await page.waitForFunction(
        ([selector, expected]) => document.querySelector(selector)?.value === expected,
        ['#Hidden_id_tarea_selecionada', expectedTaskId],
        { timeout: Math.min(plan.profile.budgetMs, 30000) }
      ).catch(() => fail('E2E_PLATFORM_TASK_SELECTION_REJECTED'));
      if (await selectedTask.inputValue() !== expectedTaskId) {
        fail('E2E_PLATFORM_TASK_SELECTION_REJECTED');
      }
    }
    if (await selectedTask.inputValue() !== expectedTaskId) fail('E2E_PLATFORM_TASK_CONTEXT_UNAVAILABLE');
}

async function selectScannerLinkTask(page, plan) {
  const taskId = plan.profile[plan.scenario.resource.profileField];
  if (!Number.isSafeInteger(taskId) || taskId <= 0) fail('E2E_PLATFORM_TASK_CONTEXT_INVALID');
  const expectedTaskId = String(taskId);
  await page.goto(new URL('workflow/Webworkflow.aspx', plan.profile.baseUrl).toString(), {
    waitUntil: 'domcontentloaded',
    timeout: Math.min(plan.profile.budgetMs, 60000)
  });
  const selectedTask = page.locator('#Hidden_id_tarea_selecionada');
  await selectedTask.waitFor({ state: 'attached', timeout: Math.min(plan.profile.budgetMs, 60000) });
  const hasExpectedContext = async () => page.evaluate((expected) => {
    if (document.querySelector('#Hidden_id_tarea_selecionada')?.value === expected) return true;
    const enlace = String(document.querySelector('#HiddenIdFlujo')?.value || '').split('|');
    return enlace.length >= 4 && enlace[0] === expected && enlace[3].toUpperCase() === 'ENLASE';
  }, expectedTaskId);
  if (await hasExpectedContext()) return;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    console.log(`DOC89_TASK_SELECTION_READY. Seleccione en el navegador la tarea descartable autorizada y no cambie de tarea durante la corrida. Intento ${attempt}/3.`);
    const confirmation = await promptWithTimeout('Cuando la tarea autorizada esté abierta, escriba SI', Math.min(plan.profile.budgetMs, 600000));
    if (confirmation === null) fail('SCANNER_LINK_E2E_TASK_SELECTION_TIMEOUT');
    if (String(confirmation).trim().toUpperCase() !== 'SI') fail('SCANNER_LINK_E2E_TASK_SELECTION_REJECTED');
    const selected = await page.waitForFunction(
      (expected) => {
        if (document.querySelector('#Hidden_id_tarea_selecionada')?.value === expected) return true;
        const enlace = String(document.querySelector('#HiddenIdFlujo')?.value || '').split('|');
        return enlace.length >= 4 && enlace[0] === expected && enlace[3].toUpperCase() === 'ENLASE';
      },
      expectedTaskId,
      { timeout: Math.min(plan.profile.budgetMs, 30000) }
    ).then(() => true).catch(() => false);
    if (selected) return;
    console.log('DOC89_TASK_SELECTION_RETRY. El contexto aún no coincide; seleccione nuevamente la tarea autorizada antes de confirmar.');
  }
  fail('SCANNER_LINK_E2E_TASK_CONTEXT_REJECTED');
}

async function initializeWorkflowContext(context, plan) {
  if (plan.scenario.resource?.profileField !== 'taskId') return context;
  if (plan.scenario.expectations.includes('scanner-link-overlay-ui')) return context;
  const page = await context.newPage();
  try {
    await selectWorkflowTask(page, plan);
  } finally {
    await page.close();
  }
  return context;
}

async function inspectEnlaseAssignmentUi({ context, plan }) {
  const page = await context.newPage();
  let dialogObserved = false;
  const onDialog = async (dialog) => {
    dialogObserved = true;
    await dialog.dismiss().catch(() => {});
  };
  page.on('dialog', onDialog);
  try {
    await selectWorkflowTask(page, plan);
    const timeout = Math.min(plan.profile.budgetMs, 60000);
    const panel = page.locator('#Panel_admon_documentos');
    const action = page.locator('#enlase-assign-action:visible');
    const officialButton = page.locator('#Buttonaceptar');
    await panel.waitFor({ state: 'visible', timeout });
    await action.waitFor({ state: 'visible', timeout });
    if (await action.getAttribute('data-import-context-action') !== 'true' ||
        await officialButton.getAttribute('data-import-context-action') !== 'true') {
      fail('IMPORT_E2E_ENLASE_ASSIGNMENT_ACTION_INVALID');
    }
    const postback = page.waitForResponse((response) =>
      response.request().method() === 'POST' && /\/workflow\/Webworkflow\.aspx(?:\?|$)/i.test(response.url()),
    { timeout });
    await action.click();
    const response = await postback.catch(() => fail('IMPORT_E2E_ENLASE_ASSIGNMENT_POSTBACK_UNAVAILABLE'));
    if (!response.ok()) fail('IMPORT_E2E_ENLASE_ASSIGNMENT_POSTBACK_FAILED');
    await page.waitForFunction(() => {
      const button = document.querySelector('#Buttonaceptar');
      return button && button.disabled === false && !/espere/i.test(String(button.value || ''));
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_ENLASE_ASSIGNMENT_RESULT_UNAVAILABLE'));
    await page.waitForTimeout(250);
    const panelVisible = await panel.isVisible();
    const assignmentResult = panelVisible ? 'BLOCKED' : 'ASSIGNED';
    if (assignmentResult === 'BLOCKED' && !dialogObserved) {
      fail('IMPORT_E2E_ENLASE_ASSIGNMENT_BLOCK_REASON_UNAVAILABLE');
    }
    return Object.freeze({
      codes: Object.freeze({ assignmentResult, authoritativeValidation: 'CONFIRMED' }),
      count: 1,
      latenciesMs: Object.freeze([])
    });
  } finally {
    page.off('dialog', onDialog);
    await page.close();
  }
}

async function confirmManualVisual(label, deadline) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) fail('IMPORT_E2E_MANUAL_VISUAL_TIMEOUT');
  const confirmation = await promptWithTimeout(`${label} (escriba SI)`, remaining);
  if (confirmation === null) fail('IMPORT_E2E_MANUAL_VISUAL_TIMEOUT');
  if (String(confirmation).toUpperCase() !== 'SI') fail('IMPORT_E2E_MANUAL_VISUAL_REJECTED');
}

function validateManualVisualRows(rows, taskId, projectionCount) {
  const added = (Array.isArray(rows) ? rows : []).filter((row) => row && String(row.id || '').trim());
  if (!Number.isInteger(projectionCount) || projectionCount < 1) fail('IMPORT_E2E_MANUAL_VISUAL_PROJECTION_NOT_OBSERVED');
  if (added.length === 0) fail('IMPORT_E2E_MANUAL_VISUAL_ROW_UNAVAILABLE');
  for (const row of added) {
    const id = String(row.id || '').trim();
    const parts = String(row.contract || '').split('|').map((part) => part.trim());
    if (!/^\d+$/.test(id) || Number(id) <= 0 || parts.length < 8 || parts.slice(0, 8).some((part) => !part) ||
        parts[1] !== id || Number(parts[5]) !== Number(taskId) || !/^-?\d+$/.test(parts[6])) {
      fail('IMPORT_E2E_MANUAL_VISUAL_ROW_CONTRACT_INVALID');
    }
  }
  return added.length;
}

async function inspectEnlaseManualVisual({ context, plan }) {
  requireInteractiveConsole();
  const page = await context.newPage();
  const deadline = Date.now() + Math.min(plan.profile.budgetMs, 600000);
  const marker = `doc83-${Date.now()}`;
  let dialogObserved = false;
  const onDialog = async (dialog) => {
    dialogObserved = true;
    await dialog.dismiss().catch(() => {});
  };
  page.on('dialog', onDialog);
  try {
    await selectWorkflowTask(page, plan);
    await page.bringToFront();
    const timeout = Math.min(plan.profile.budgetMs, 60000);
    await page.waitForFunction(() => {
      const manager = window.Sys && window.Sys.WebForms && window.Sys.WebForms.PageRequestManager
        ? window.Sys.WebForms.PageRequestManager.getInstance() : null;
      return !manager || !manager.get_isInAsyncPostBack();
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_MANUAL_VISUAL_UI_NOT_STABLE'));
    const trigger = page.locator('#a_adj_service_web');
    await trigger.waitFor({ state: 'visible', timeout });
    await page.waitForFunction(() => {
      const candidate = document.getElementById('a_adj_service_web');
      return candidate && candidate.getAttribute('data-import-modern-active') === 'true' &&
        candidate.getAttribute('data-import-modern-bound') === 'true';
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_MANUAL_VISUAL_BOOTSTRAP_INACTIVE'));
    await trigger.click();
    const modal = page.locator('#importar-servicio-web-modal');
    await modal.waitFor({ state: 'visible', timeout });
    await page.locator('#importar-servicio-web-modal[data-import-state=resultados]').waitFor({ state: 'visible', timeout })
      .catch(() => fail('IMPORT_E2E_MANUAL_VISUAL_ITEMS_UNAVAILABLE'));
    const importActions = page.locator('[data-import-prepare=true]:visible:not([disabled])');
    const importActionCount = await importActions.count();
    if (importActionCount < 1) fail('IMPORT_E2E_MANUAL_VISUAL_ITEMS_UNAVAILABLE');
    const rows = page.locator('#GridView_list_documento_relacion tr[id_rad]');
    const baseline = await page.evaluate((value) => {
      const resolveGrid = () => document.getElementById('GridView_list_documento_relacion');
      const grid = resolveGrid();
      const originalInsert = window.insert_row_documento_relacionado;
      if (!grid) return { ready: false, code: 'GRID_UNAVAILABLE', initialRowCount: 0 };
      if (typeof originalInsert !== 'function') return { ready: false, code: 'INSERTER_UNAVAILABLE', initialRowCount: 0 };
      const initialRows = Array.prototype.slice.call(grid.querySelectorAll('tr[id_rad]'));
      window.__doc83ManualVisualMarker = value;
      window.__doc83ManualVisualProjectionCount = 0;
      window.__doc83ManualVisualProjectionRows = [];
      window.__doc83ManualVisualPostbackCount = 0;
      window.__doc83ManualVisualPostbackKinds = [];
      const manager = window.Sys && window.Sys.WebForms && window.Sys.WebForms.PageRequestManager
        ? window.Sys.WebForms.PageRequestManager.getInstance() : null;
      if (manager) manager.add_beginRequest(function (sender, args) {
        const element = args && typeof args.get_postBackElement === 'function' ? args.get_postBackElement() : null;
        const id = String(element && element.id || '');
        let kind = 'UNKNOWN';
        if (id === 'Button_actualiza_trevie_seleccion') kind = 'DOCUMENT_REFRESH';
        else if (/selecion_treview_documento|visualiza_documento|visor/i.test(id)) kind = 'DOCUMENT_INTERACTION';
        else if (id) kind = 'OTHER_CONTROL';
        window.__doc83ManualVisualPostbackCount += 1;
        window.__doc83ManualVisualPostbackKinds.push(kind);
      });
      window.insert_row_documento_relacionado = function () {
        const currentGrid = resolveGrid();
        const beforeIds = currentGrid ? Array.prototype.map.call(currentGrid.querySelectorAll('tr[id_rad]'), function (row) {
          return String(row.getAttribute('id_rad') || '').trim();
        }) : [];
        const destination = String(arguments[1] || '');
        const result = originalInsert.apply(this, arguments);
        const liveGrid = resolveGrid();
        const addedRows = liveGrid ? Array.prototype.filter.call(liveGrid.querySelectorAll('tr[id_rad]'), function (row) {
          return beforeIds.indexOf(String(row.getAttribute('id_rad') || '').trim()) < 0;
        }) : [];
        if (destination === 'rad' && addedRows.length) {
          window.__doc83ManualVisualProjectionCount += addedRows.length;
          addedRows.forEach(function (row) {
            window.__doc83ManualVisualProjectionRows.push({
              id: String(row.getAttribute('id_rad') || '').trim(),
              contract: String(row.getAttribute('idd_rad') || '').trim()
            });
          });
        }
        return result;
      };
      return { ready: true, code: 'READY', initialRowCount: initialRows.length };
    }, marker);
    if (!baseline.ready) fail(`IMPORT_E2E_MANUAL_VISUAL_${baseline.code}`);
    console.log(`DOC83_MANUAL_VISUAL_READY initialRows=${baseline.initialRowCount}; siiActions=${importActionCount}. La lista SII está cargada. Use Importar/Reimportar y NO recargue; confirme únicamente cuando aparezca una fila nueva.`);
    await confirmManualVisual('¿Confirma que la fila apareció inmediatamente sin recargar?', deadline);
    if (page.isClosed()) fail('IMPORT_E2E_MANUAL_VISUAL_BROWSER_CLOSED');
    const markerPreserved = await page.evaluate((value) => window.__doc83ManualVisualMarker === value, marker).catch(() => false);
    if (!markerPreserved) fail('IMPORT_E2E_MANUAL_VISUAL_RELOAD_DETECTED');
    const modalVisible = await modal.isVisible().catch(() => true);
    if (modalVisible) fail('IMPORT_E2E_MANUAL_VISUAL_RESULT_NOT_CLOSED');
    const observed = await page.evaluate(() => ({
      projectionCount: Number(window.__doc83ManualVisualProjectionCount) || 0,
      postbackCount: Number(window.__doc83ManualVisualPostbackCount) || 0,
      postbackKinds: Array.isArray(window.__doc83ManualVisualPostbackKinds) ? window.__doc83ManualVisualPostbackKinds.slice(0, 5) : [],
      rows: Array.isArray(window.__doc83ManualVisualProjectionRows) ? window.__doc83ManualVisualProjectionRows.slice(0) : []
    }));
    const addedCount = validateManualVisualRows(observed.rows, plan.profile.taskId, observed.projectionCount);
    if (observed.postbackCount > 0) {
      console.log(`DOC83_MANUAL_VISUAL_POSTBACK_DIAGNOSTIC count=${observed.postbackCount}; kinds=${observed.postbackKinds.join(',') || 'UNKNOWN'}; projectionCount=${observed.projectionCount}; addedRows=${observed.rows.length}`);
      fail('IMPORT_E2E_MANUAL_VISUAL_POSTBACK_OBSERVED');
    }
    if (dialogObserved) fail('IMPORT_E2E_MANUAL_VISUAL_DIALOG_OBSERVED');
    dialogObserved = false;
    console.log('DOC83_MANUAL_VISUAL_ROW_CONFIRMED. Abra una vez el documento recién agregado y verifique que no aparezca un error.');
    await confirmManualVisual('¿Confirma que el documento abrió sin error?', deadline);
    if (page.isClosed()) fail('IMPORT_E2E_MANUAL_VISUAL_BROWSER_CLOSED');
    if (dialogObserved) fail('IMPORT_E2E_MANUAL_VISUAL_INTERACTION_FAILED');
    return Object.freeze({
      codes: Object.freeze({ manualVisual: 'CONFIRMED', gridProjection: 'CONFIRMED', rowInteraction: 'CONFIRMED' }),
      count: addedCount,
      latenciesMs: Object.freeze([])
    });
  } finally {
    page.off('dialog', onDialog);
    await page.close().catch(() => {});
  }
}
async function inspectEnlaseLayoutReview({ context, plan }) {
  requireInteractiveConsole();
  const page = await context.newPage();
  const deadline = Date.now() + Math.min(plan.profile.budgetMs, 600000);
  let mutationRequests = 0;
  const onRequest = (request) => {
    if (/WebServiceImportarServicioWebModern\.asmx\/(?:CreateImportIntent|ExecuteImportIntent)(?:\?|$)/i.test(request.url())) mutationRequests += 1;
  };
  page.on('request', onRequest);
  try {
    await page.setViewportSize({ width: 1100, height: 800 });
    await selectWorkflowTask(page, plan);
    await page.bringToFront();
    const timeout = Math.min(plan.profile.budgetMs, 60000);
    await page.waitForFunction(() => {
      const manager = window.Sys && window.Sys.WebForms && window.Sys.WebForms.PageRequestManager
        ? window.Sys.WebForms.PageRequestManager.getInstance() : null;
      return !manager || !manager.get_isInAsyncPostBack();
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_LAYOUT_REVIEW_UI_NOT_STABLE'));
    const trigger = page.locator('#a_adj_service_web');
    await trigger.waitFor({ state: 'visible', timeout });
    await page.waitForFunction(() => {
      const candidate = document.getElementById('a_adj_service_web');
      return candidate && candidate.getAttribute('data-import-modern-active') === 'true' &&
        candidate.getAttribute('data-import-modern-bound') === 'true';
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_LAYOUT_REVIEW_BOOTSTRAP_INACTIVE'));
    await trigger.click();
    const modal = page.locator('#importar-servicio-web-modal');
    await modal.waitFor({ state: 'visible', timeout });
    await page.locator('#importar-servicio-web-modal[data-import-state=resultados]').waitFor({ state: 'visible', timeout })
      .catch(() => fail('IMPORT_E2E_LAYOUT_REVIEW_ITEMS_UNAVAILABLE'));
    const tableScroll = page.locator('.importar-servicio-web-sii__table-scroll');
    await tableScroll.waitFor({ state: 'visible', timeout });
    const layout = await tableScroll.evaluate((element) => {
      const dataCells = Array.from(element.querySelectorAll('td.importar-servicio-web-sii__data-cell'));
      const actionCells = Array.from(element.querySelectorAll('td.importar-servicio-web-sii__actions-cell'));
      const rows = Array.from(element.querySelectorAll('tbody tr'));
      const scrollStyle = getComputedStyle(element);
      const invalidDataCells = dataCells.filter((cell) => {
        const style = getComputedStyle(cell);
        const rect = cell.getBoundingClientRect();
        const tableRect = element.querySelector('table')?.getBoundingClientRect();
        return style.overflowX !== 'hidden' || style.textOverflow !== 'ellipsis' ||
          rect.width <= 0 || !tableRect || rect.left < tableRect.left - 1 || rect.right > tableRect.right + 1;
      }).length;
      const invalidActionCells = actionCells.filter((cell) => {
        const style = getComputedStyle(cell);
        return style.position !== 'sticky' || /rgba?\(0,\s*0,\s*0,\s*0\)|transparent/i.test(style.backgroundColor);
      }).length;
      return {
        rows: rows.length,
        dataCells: dataCells.length,
        truncatedCells: dataCells.filter((cell) => cell.scrollWidth > cell.clientWidth + 1).length,
        invalidDataCells,
        invalidActionCells,
        overflowX: scrollStyle.overflowX,
        overflowY: scrollStyle.overflowY,
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth
      };
    });
    if (layout.rows < 1 || layout.dataCells < 1) fail('IMPORT_E2E_LAYOUT_REVIEW_ITEMS_UNAVAILABLE');
    if (layout.invalidDataCells !== 0 || layout.invalidActionCells !== 0 ||
        layout.overflowX !== 'auto' || layout.overflowY !== 'auto' || layout.clientWidth <= 0 || layout.scrollWidth < layout.clientWidth) {
      fail('IMPORT_E2E_LAYOUT_REVIEW_CONTAINMENT_INVALID');
    }
    if (mutationRequests !== 0) fail('IMPORT_E2E_LAYOUT_REVIEW_MUTATION_OBSERVED');
    console.log(`DOC83_LAYOUT_REVIEW_READY rows=${layout.rows}; dataCells=${layout.dataCells}; truncatedCells=${layout.truncatedCells}. Revise que los textos no se superpongan, que Acciones permanezca legible y que el desplazamiento ocurra dentro de la tabla.`);
    await confirmManualVisual('¿Confirma que no hay textos superpuestos y que el scroll permanece dentro de la tabla?', deadline);
    if (page.isClosed()) fail('IMPORT_E2E_LAYOUT_REVIEW_BROWSER_CLOSED');
    if (mutationRequests !== 0) fail('IMPORT_E2E_LAYOUT_REVIEW_MUTATION_OBSERVED');

    const selectAll = page.locator('[data-import-select-all="true"]');
    const selectableCount = await page.locator('[data-import-select="true"]:visible:not([disabled])').count();
    if (selectableCount < 2 || !await selectAll.isVisible()) fail('IMPORT_E2E_LAYOUT_REVIEW_MULTIPLE_ITEMS_UNAVAILABLE');
    await selectAll.check();
    await page.locator('[data-import-prepare-selected="true"]:visible:not([disabled])').click();
    const preparation = page.locator('#importar-servicio-web-preparation');
    await preparation.waitFor({ state: 'visible', timeout });
    await page.waitForFunction(() => {
      const confirm = document.getElementById('importar-servicio-web-preparation-confirm');
      return confirm && confirm.disabled === false;
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_LAYOUT_REVIEW_PREPARATION_UNAVAILABLE'));
    const preparationLayout = await preparation.evaluate((panel) => {
      const items = panel.querySelector('#importar-servicio-web-preparation-items');
      const actions = panel.querySelector('.importar-servicio-web__preparation-actions');
      const confirm = panel.querySelector('#importar-servicio-web-preparation-confirm');
      const cancel = panel.querySelector('#importar-servicio-web-preparation-cancel');
      if (!items || !actions || !confirm || !cancel) return { valid: false, itemCount: 0 };
      const panelRect = panel.getBoundingClientRect();
      const actionsRect = actions.getBoundingClientRect();
      const itemsStyle = getComputedStyle(items);
      return {
        valid: actionsRect.top >= panelRect.top - 1 && actionsRect.bottom <= panelRect.bottom + 1 &&
          actionsRect.bottom <= window.innerHeight + 1 && confirm.offsetParent !== null && cancel.offsetParent !== null &&
          itemsStyle.overflowY === 'auto',
        itemCount: items.children.length
      };
    });
    if (!preparationLayout.valid || preparationLayout.itemCount < 2) fail('IMPORT_E2E_LAYOUT_REVIEW_PREPARATION_ACTIONS_INVALID');
    console.log(`DOC83_PREPARATION_REVIEW_READY items=${preparationLayout.itemCount}. Revise que Cancelar y Crear intención permanezcan visibles mientras desplaza únicamente la lista de documentos.`);
    await confirmManualVisual('¿Confirma que los botones de preparación permanecen visibles y que no aparece el bloque Plan previsto?', deadline);
    await page.locator('#importar-servicio-web-preparation-cancel').click();
    await preparation.waitFor({ state: 'hidden', timeout });

    const previewButton = page.locator('[data-import-preview="true"]:visible').first();
    await previewButton.click();
    const preview = page.locator('#importar-servicio-web-preview');
    await page.locator('#importar-servicio-web-preview[data-preview-state="disponible"], #importar-servicio-web-preview[data-preview-state="formato-no-visualizable"]').waitFor({ state: 'visible', timeout })
      .catch(() => fail('IMPORT_E2E_LAYOUT_REVIEW_PREVIEW_UNAVAILABLE'));
    const previewLayout = await preview.evaluate((panel) => {
      const back = panel.querySelector('#importar-servicio-web-preview-back');
      const frame = panel.querySelector('#importar-servicio-web-preview-frame');
      const list = document.getElementById('importar-servicio-web-list');
      const style = getComputedStyle(panel);
      const panelRect = panel.getBoundingClientRect();
      const frameRect = frame && !frame.hidden ? frame.getBoundingClientRect() : null;
      return {
        valid: !!back && back.offsetParent !== null && !!list && list.hidden === true &&
          style.display === 'flex' && style.flexDirection === 'column' && panelRect.bottom <= window.innerHeight + 1 &&
          (!frameRect || (frameRect.top >= panelRect.top - 1 && frameRect.bottom <= panelRect.bottom + 1)),
        frameVisible: !!frameRect
      };
    });
    if (!previewLayout.valid) fail('IMPORT_E2E_LAYOUT_REVIEW_PREVIEW_ALIGNMENT_INVALID');
    console.log(`DOC83_PREVIEW_REVIEW_READY frameVisible=${previewLayout.frameVisible ? 'SI' : 'NO'}. Revise que Volver a documentos esté visible y que el visor quede alineado verticalmente.`);
    await confirmManualVisual('¿Confirma que puede volver a documentos y que el preview no presenta desajuste vertical?', deadline);
    if (await preview.isVisible()) {
      await page.locator('#importar-servicio-web-preview-back:visible').click();
      await preview.waitFor({ state: 'hidden', timeout });
    }
    if (!await page.locator('#importar-servicio-web-list').isVisible()) fail('IMPORT_E2E_LAYOUT_REVIEW_LIST_NOT_RESTORED');
    await page.locator('#importar-servicio-web-close').click();
    await modal.waitFor({ state: 'hidden', timeout }).catch(() => fail('IMPORT_E2E_LAYOUT_REVIEW_CLOSE_INVALID'));
    return Object.freeze({
      codes: Object.freeze({ layoutReview: 'CONFIRMED', cellContainment: 'CONFIRMED', internalScroll: 'CONFIRMED', preparationActions: 'CONFIRMED', previewNavigation: 'CONFIRMED', mutations: 'NOT_OBSERVED' }),
      count: layout.rows,
      latenciesMs: Object.freeze([])
    });
  } finally {
    page.off('request', onRequest);
    await page.close().catch(() => {});
  }
}

async function inspectWorkflowSession(options) {
  if (options.plan.scenario.expectations.includes('scanner-link-overlay-ui')) {
    return inspectScannerLinkOverlayUi(options);
  }
  if (options.plan.scenario.expectations.includes('production-document-upload-preview-ui') ||
      options.plan.scenario.expectations.includes('production-document-upload-execution-ui')) {
    return inspectProductionDocumentUploadPreviewUi(options);
  }
  if (options.plan.scenario.expectations.includes('registro-ruta-sii-ui')) {
    return inspectRegistroRutaSiiUi(options);
  }
  if (options.plan.scenario.expectations.includes('manual-layout-review')) {
    return inspectEnlaseLayoutReview(options);
  }
  if (options.plan.scenario.expectations.includes('manual-visual-execution')) {
    return inspectEnlaseManualVisual(options);
  }
  if (options.plan.scenario.expectations.includes('explicit-assignment-ui')) {
    return inspectEnlaseAssignmentUi(options);
  }
  return inspectImportPreviewUi(options);
}

async function inspectScannerLinkOverlayUi({ context, plan }) {
  const timeout = Math.min(plan.profile.budgetMs, 600000);
  const deadline = Date.now() + timeout;
  await context.addInitScript(() => {
    window.__doc89FrameState = { guardarClicks: 0 };
    document.addEventListener('click', (event) => {
      if (event.target && event.target.id === 'Button_guardar_popup') {
        window.__doc89FrameState.guardarClicks += 1;
      }
    }, true);
  });

  const page = await context.newPage();
  let navigationCount = 0;
  let postbackCount = 0;
  const workflowPattern = /\/workflow\/Webworkflow\.aspx(?:\?|$)/i;
  const onNavigation = (frame) => {
    if (frame === page.mainFrame()) navigationCount += 1;
  };
  const onRequest = (request) => {
    if (request.method() === 'POST' && workflowPattern.test(request.url()) &&
        /ButtonAlmacenar/i.test(String(request.postData() || ''))) {
      postbackCount += 1;
    }
  };
  page.on('framenavigated', onNavigation);
  page.on('request', onRequest);

  try {
    await selectScannerLinkTask(page, plan);
    navigationCount = 0;
    const before = await page.evaluate(() => ({
      rows: document.querySelectorAll('#GridView_list_documento_relacion tr[id_rad], #GridView_list_documento_relacion_wf tr[id_wf]').length,
      task: `${document.querySelector('#Hidden_id_tarea_selecionada')?.value || ''}::${document.querySelector('#HiddenIdFlujo')?.value || ''}`,
      selection: ['#hidden_selecion_documento_treview', '#hiden_seleccion_documento_id', '#hiden_seleccion_documento_id_wf']
        .map((selector) => document.querySelector(selector)?.value || '').join('::'),
      viewer: (() => {
        const area = document.querySelector('#Area_Visor');
        const raw = document.querySelector('#IframeVisor_')?.getAttribute('src') || '';
        return {
          visible: !!area && getComputedStyle(area).display !== 'none',
          src: raw ? new URL(raw, document.baseURI).href : ''
        };
      })()
    }));

    await page.evaluate(() => {
      const state = window.__doc89OverlayState = {
        initializeCount: 0,
        endCount: 0,
        buttonClicks: 0,
        samples: [],
        endHidden: false,
        endOverlay: false
      };
      const button = document.querySelector('#ButtonAlmacenar');
      button?.addEventListener('click', () => { state.buttonClicks += 1; }, true);
      const manager = window.Sys?.WebForms?.PageRequestManager?.getInstance();
      if (!manager) throw new Error('SCANNER_LINK_E2E_REQUEST_MANAGER_UNAVAILABLE');
      manager.add_initializeRequest((_sender, args) => {
        if (args.get_postBackElement()?.id !== 'ButtonAlmacenar') return;
        state.initializeCount += 1;
        window.requestAnimationFrame(() => {
          const progress = document.querySelector('#progres_bar');
          if (!progress) return;
          const rectangle = progress.getBoundingClientRect();
          state.samples.push({
            visible: getComputedStyle(progress).display !== 'none',
            overlay: progress.classList.contains('overlay_'),
            width: Math.round(rectangle.width),
            height: Math.round(rectangle.height),
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight
          });
        });
      });
      manager.add_endRequest(() => {
        if (!window.elment_postbak || window.elment_postbak.id !== 'ButtonAlmacenar') return;
        state.endCount += 1;
        window.setTimeout(() => {
          const progress = document.querySelector('#progres_bar');
          state.endHidden = !!progress && getComputedStyle(progress).display === 'none';
          state.endOverlay = !!progress && progress.classList.contains('overlay_');
        }, 0);
      });
    }).catch(() => fail('SCANNER_LINK_E2E_INSTRUMENTATION_FAILED'));

    console.log('DOC89_SCANNER_READY. En el navegador: abra Enlace de documentos, entre a digitalización, prepare un documento descartable, seleccione la tipología y haga doble clic una sola vez sobre Aceptar. Después de aceptar, no seleccione el nodo nuevo ni cambie el visor antes de escribir SI. No recargue ni cambie de tarea.');
    const confirmation = await promptWithTimeout('Cuando el nuevo nodo sea visible y el progreso haya terminado, escriba SI', Math.max(1, deadline - Date.now()));
    if (confirmation === null) fail('SCANNER_LINK_E2E_MANUAL_TIMEOUT');
    if (String(confirmation).trim().toUpperCase() !== 'SI') fail('SCANNER_LINK_E2E_MANUAL_REJECTED');

    await page.waitForFunction(() => window.__doc89OverlayState?.endCount === 1 && window.__doc89OverlayState?.endHidden === true,
      null, { timeout: Math.max(1, deadline - Date.now()) })
      .catch(() => fail('SCANNER_LINK_E2E_POSTBACK_INCOMPLETE'));
    const after = await page.evaluate(() => ({
      rows: document.querySelectorAll('#GridView_list_documento_relacion tr[id_rad], #GridView_list_documento_relacion_wf tr[id_wf]').length,
      task: `${document.querySelector('#Hidden_id_tarea_selecionada')?.value || ''}::${document.querySelector('#HiddenIdFlujo')?.value || ''}`,
      selection: ['#hidden_selecion_documento_treview', '#hiden_seleccion_documento_id', '#hiden_seleccion_documento_id_wf']
        .map((selector) => document.querySelector(selector)?.value || '').join('::'),
      viewer: (() => {
        const area = document.querySelector('#Area_Visor');
        const raw = document.querySelector('#IframeVisor_')?.getAttribute('src') || '';
        return {
          visible: !!area && getComputedStyle(area).display !== 'none',
          src: raw ? new URL(raw, document.baseURI).href : ''
        };
      })(),
      state: window.__doc89OverlayState
    }));
    const scannerFrameElement = await page.locator('#IframeDitaliza_').elementHandle().catch(() => null);
    const scannerFrame = scannerFrameElement ? await scannerFrameElement.contentFrame().catch(() => null) : null;
    const scannerState = scannerFrame
      ? await scannerFrame.evaluate(() => ({
          guardarClicks: window.__doc89FrameState?.guardarClicks || 0,
          bufferCount: Number((window.DWObject || window.Dynamsoft?.DWT?.GetWebTwain?.('dwtcontrolContainer'))?.HowManyImagesInBuffer || 0),
          pagerCount: Number((String(document.querySelector('#Paginador')?.textContent || '').match(/(?:de|of)\s+(\d+)/i) || [])[1] || 0)
        })).catch(() => null)
      : null;
    const sample = after.state?.samples?.[0];
    if (!sample || sample.visible !== true || sample.overlay !== false || sample.width > 360 || sample.height > 180 ||
        sample.width * sample.height >= sample.viewportWidth * sample.viewportHeight * 0.25) {
      fail('SCANNER_LINK_E2E_PROGRESS_NOT_COMPACT');
    }
    if (after.state.initializeCount !== 1 || after.state.endCount !== 1 || after.state.buttonClicks !== 1 || postbackCount !== 1) {
      fail('SCANNER_LINK_E2E_MULTIPLE_STORAGE_ATTEMPTS');
    }
    if (after.state.endHidden !== true || after.state.endOverlay !== false) fail('SCANNER_LINK_E2E_PROGRESS_RESIDUAL');
    if (after.rows !== before.rows + 1) fail('SCANNER_LINK_E2E_PROJECTION_COUNT_INVALID');
    if (navigationCount !== 0) fail('SCANNER_LINK_E2E_NAVIGATION_OBSERVED');
    if (after.task !== before.task) fail('SCANNER_LINK_E2E_TASK_NOT_PRESERVED');
    if (after.selection !== before.selection) fail('SCANNER_LINK_E2E_SELECTION_NOT_PRESERVED');
    if (after.viewer.visible !== before.viewer.visible) fail('SCANNER_LINK_E2E_VIEWER_VISIBILITY_NOT_PRESERVED');
    if (before.viewer.visible && after.viewer.src !== before.viewer.src) fail('SCANNER_LINK_E2E_VIEWER_NOT_PRESERVED');
    if (!scannerState) fail('SCANNER_LINK_E2E_SCANNER_FRAME_UNAVAILABLE');
    if (scannerState.guardarClicks < 1) fail('SCANNER_LINK_E2E_ACCEPT_NOT_OBSERVED');
    if (scannerState.bufferCount < 1 && scannerState.pagerCount < 1) fail('SCANNER_LINK_E2E_SCANNER_BUFFER_NOT_PRESERVED');

    return Object.freeze({
      codes: Object.freeze({
        asyncPostback: 'CONFIRMED', progress: 'COMPACT', overlay: 'NOT_OBSERVED',
        storage: 'SINGLE_EFFECTIVE', projection: 'SINGLE_NODE', context: 'PRESERVED', scannerBuffer: 'PRESERVED'
      }),
      count: 1,
      latenciesMs: Object.freeze([])
    });
  } finally {
    page.off('framenavigated', onNavigation);
    page.off('request', onRequest);
    await page.close().catch(() => {});
  }
}

async function inspectProductionDocumentUploadPreviewUi({ context, plan, beforeStorage, onStored, onStorageOutcome, requiredDiagnosticScopeSha256, requiredDocumentTypeName, requiredRuntimeScopeSha256 }) {
  const page = await context.newPage();
  const executesStorage = plan.scenario.expectations.includes('production-document-upload-execution-ui');
  const timeout = Math.min(plan.profile.budgetMs, 60000);
  const uploadPattern = /generic_control\/fileuploadhandler_\.ashx(?:\?|$)/i;
  const pagePattern = /\/Gestion\/WebFormProducionDocumental\.aspx(?:\?|$)/i;
  const productionPageUrl = new URL('Gestion/WebFormProducionDocumental.aspx', plan.profile.baseUrl).toString();
  const preparationServiceUrl = new URL('webservice/WebServiceProducion.asmx/ServiceSolicitaCargarDocumentoExpediente', plan.profile.baseUrl).toString();
  const fixtureRoot = path.resolve(e2eRoot, 'fixtures');
  const fixturePath = path.resolve(fixtureRoot, plan.profile.fixturePath);
  if (path.dirname(fixturePath) !== fixtureRoot || path.extname(fixturePath).toLowerCase() !== '.pdf') {
    fail('PRODUCCION_DOCUMENTAL_E2E_FIXTURE_INVALID');
  }
  try {
    await fs.access(fixturePath);
  } catch {
    fail('PRODUCCION_DOCUMENTAL_E2E_FIXTURE_UNAVAILABLE');
  }

  let uploadRequests = 0;
  let observedUploadRequests = 0;
  let navigationCount = 0;
  let documentUrl = null;
  const diagnostic = { phase: 'PREPARATION', saveRequested: false, httpStatus: null,
    serverResult: 'NOT_OBSERVED', identitiesObserved: false, projectionVerified: false };
  let outcomePublished = false;
  const publishOutcome = async (error, failed = false) => {
    if (!executesStorage || !onStorageOutcome || outcomePublished) return;
    outcomePublished = true;
    await onStorageOutcome(uploadOutcome({ ...diagnostic, uploadRequestsObserved: observedUploadRequests }, error, failed));
  };
  const onNavigation = (frame) => {
    if (frame !== page.mainFrame() || documentUrl === null) return;
    if (normalizeDocumentUrl(frame.url()) !== documentUrl) navigationCount += 1;
  };
  const onRequest = (request) => {
    if (request.method() === 'POST' && uploadPattern.test(request.url())) observedUploadRequests += 1;
  };
  page.on('framenavigated', onNavigation);
  page.on('request', onRequest);

  const requestPreparation = async () => {
    const response = await context.request.post(preparationServiceUrl, {
      data: JSON.stringify({ parameter: '0' }),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      timeout
    }).catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_PREPARATION_TRANSPORT_FAILED'));
    if (!response.ok()) fail('PRODUCCION_DOCUMENTAL_E2E_PREPARATION_TRANSPORT_FAILED');
    const payload = await response.json()
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_PREPARATION_RESPONSE_INVALID'));
    const prepared = payload?.d?.[0] || null;
    if (prepared?.AppError === 'YES' && requiredRuntimeScopeSha256 !== undefined) {
      const headers = typeof response.headers === 'function' ? response.headers() : {};
      if (!/^[a-f0-9]{64}$/.test(requiredRuntimeScopeSha256) || headers['x-doc117-alm03c-scope'] !== requiredRuntimeScopeSha256) fail('PRODUCCION_DOCUMENTAL_E2E_DIAGNOSTIC_RUNTIME_UNVERIFIED');
    }
    if (prepared?.AppError === 'YES' && requiredDiagnosticScopeSha256 !== undefined) {
      const headers = typeof response.headers === 'function' ? response.headers() : {};
      if (!/^[a-f0-9]{64}$/.test(requiredDiagnosticScopeSha256) || headers['x-doc117-guard-diag'] !== requiredDiagnosticScopeSha256) {
        fail('PRODUCCION_DOCUMENTAL_E2E_DIAGNOSTIC_RUNTIME_UNVERIFIED');
      }
    }
    return prepared;
  };

  try {
    await page.goto(productionPageUrl, {
      waitUntil: 'domcontentloaded', timeout
    });
    documentUrl = normalizeDocumentUrl(page.url());
    navigationCount = 0;

    const hasLevelNode = await page.evaluate(() => Array.isArray(window.ITEMS_DATOS) && window.ITEMS_DATOS.some((item) => {
      const element = document.getElementById(item.id);
      const tagform = String(element?.title || '').split('\\')[0];
      return element && tagform !== '' && !tagform.includes('|');
    }));
    if (hasLevelNode) {
      const invalidSelectionPostback = page.waitForResponse((response) =>
        response.request().method() === 'POST' && pagePattern.test(response.url()), { timeout });
      const invalidSelectionPrepared = await page.evaluate(() => {
        const candidate = window.ITEMS_DATOS.find((item) => {
          const element = document.getElementById(item.id);
          const tagform = String(element?.title || '').split('\\')[0];
          return element && tagform !== '' && !tagform.includes('|');
        });
        if (!candidate || typeof window.OnSearchClick !== 'function') return false;
        window.OnSearchClick(candidate.id, 'TreeViewArchivo');
        return true;
      });
      if (!invalidSelectionPrepared) fail('PRODUCCION_DOCUMENTAL_E2E_LEVEL_SELECTION_FAILED');
      const invalidPostback = await invalidSelectionPostback
        .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_LEVEL_POSTBACK_UNAVAILABLE'));
      if (!invalidPostback.ok()) fail('PRODUCCION_DOCUMENTAL_E2E_LEVEL_POSTBACK_FAILED');
      const invalidPreparation = await requestPreparation();
      const invalidResult = invalidPreparation?.AppError;
      const invalidResultText = typeof invalidResult === 'string' ? invalidResult.trim() : '';
      const blockedInvalidSelection = invalidResultText !== '' && invalidResultText !== 'YES' &&
        !/(?:referencia a objeto|object reference|nullreference|\bexception\b|stack trace|inconsistencia general)/i.test(invalidResultText);
      if (!blockedInvalidSelection) fail('PRODUCCION_DOCUMENTAL_E2E_INVALID_SELECTION_RESPONSE_UNSAFE');
      if (observedUploadRequests !== 0) fail('PRODUCCION_DOCUMENTAL_E2E_INVALID_SELECTION_REQUESTED_UPLOAD');
      await page.goto(productionPageUrl, { waitUntil: 'domcontentloaded', timeout })
        .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_LEVEL_RECOVERY_FAILED'));
    }

    await page.waitForFunction((expedientId) => Array.isArray(window.ITEMS_DATOS) && window.ITEMS_DATOS.some((item) => {
      const element = document.getElementById(item.id);
      const tagform = String(element?.title || '').split('\\')[0];
      const parts = tagform.split('|');
      return element && parts.length >= 3 && Number(parts[2]) === expedientId;
    }), plan.profile.expedientId, { timeout }).catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_EXPEDIENT_NOT_LISTED'));

    const selectionPostback = page.waitForResponse((response) =>
      response.request().method() === 'POST' && pagePattern.test(response.url()), { timeout });
    const selected = await page.evaluate((expedientId) => {
      const matches = window.ITEMS_DATOS.filter((item) => {
        const element = document.getElementById(item.id);
        const tagform = String(element?.title || '').split('\\')[0];
        const parts = tagform.split('|');
        return element && parts.length >= 3 && Number(parts[2]) === expedientId;
      });
      if (matches.length !== 1 || typeof window.OnSearchClick !== 'function') return false;
      window.OnSearchClick(matches[0].id, 'TreeViewArchivo');
      return true;
    }, plan.profile.expedientId);
    if (!selected) fail('PRODUCCION_DOCUMENTAL_E2E_EXPEDIENT_AMBIGUOUS');
    const postback = await selectionPostback.catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_SELECTION_POSTBACK_UNAVAILABLE'));
    if (!postback.ok()) fail('PRODUCCION_DOCUMENTAL_E2E_SELECTION_POSTBACK_FAILED');
    await page.goto(productionPageUrl, { waitUntil: 'domcontentloaded', timeout })
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_SELECTION_RECOVERY_FAILED'));
    documentUrl = normalizeDocumentUrl(page.url());
    navigationCount = 0;
    await page.waitForFunction(() => typeof ActivaCargaArchivos === 'function', null, { timeout })
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_UPLOAD_FUNCTION_UNAVAILABLE'));

    const prepared = await requestPreparation();
    if (!prepared || prepared.AppError !== 'YES' ||
        Number(prepared.CDexpedienteSeleccionado?.[0]?.IdExpediente) !== plan.profile.expedientId) {
      fail('PRODUCCION_DOCUMENTAL_E2E_CONTEXT_MISMATCH');
    }

    const uploadActivation = page.locator('#a_load_file:visible, #ma_load_file:visible');
    if (await uploadActivation.count() !== 1) fail('PRODUCCION_DOCUMENTAL_E2E_UPLOAD_ACTIVATION_AMBIGUOUS');
    await uploadActivation.click()
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_UPLOAD_ACTIVATION_FAILED'));
    const modal = page.locator('#modal_adjunta_documeto_load_documento_006');
    await modal.waitFor({ state: 'visible', timeout }).catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_UPLOAD_UNAVAILABLE'));
    if (!executesStorage) {
      await page.route(uploadPattern, async (route) => {
        uploadRequests += 1;
        await route.abort();
      }).catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_UPLOAD_INTERCEPTION_FAILED'));
    }
    await page.locator('#file_element_adjunta_documeto_load_documento_006').setInputFiles(fixturePath)
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_FILE_SELECTION_FAILED'));
    const pendingRow = page.locator('#table_file_element_adjunta_documeto_load_documento_006 tr[NameFile]');
    await pendingRow.waitFor({ state: 'visible', timeout })
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_FILE_PREPARATION_FAILED'));
    if (await pendingRow.count() !== 1) fail('PRODUCCION_DOCUMENTAL_E2E_FILE_PREPARATION_FAILED');
    const typology = pendingRow.locator('select[id^="element_input_"]');
    if (await typology.count() !== 1) fail('PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_TYPE_UNAVAILABLE');
    await typology.selectOption({ value: String(plan.profile.documentTypeId) })
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_TYPE_INVALID'));
    const selectedTypologyName = await typology.locator('option:checked').textContent()
      .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_TYPE_READ_FAILED'));
    const normalizeTypologyName = (value) => String(value || '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleUpperCase('es-CO');
    if (requiredDocumentTypeName !== undefined && (typeof requiredDocumentTypeName !== 'string' || requiredDocumentTypeName.length===0 || selectedTypologyName!==requiredDocumentTypeName)) {
      fail('PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_TYPE_MISMATCH');
    }
    if (normalizeTypologyName(selectedTypologyName) !== normalizeTypologyName(plan.profile.documentTypeName)) {
      fail('PRODUCCION_DOCUMENTAL_E2E_DOCUMENT_TYPE_MISMATCH');
    }
    const save = pendingRow.locator('a[title="Guardar archivo"]');
    if (await save.count() !== 1) fail('PRODUCCION_DOCUMENTAL_E2E_SAVE_UNAVAILABLE');
    if (executesStorage) {
      const existingRows = await page.locator('#data_grid tr[id]').evaluateAll((rows) => rows.map((row) => row.id));
      // Optional caller coordination happens before dispatch, outside the writer.
      diagnostic.phase = 'DISPATCH_GUARD';
      if (beforeStorage) await beforeStorage();
      const uploadResponsePromise = page.waitForResponse((response) =>
        response.request().method() === 'POST' && uploadPattern.test(response.url()), { timeout })
        .then((response) => response, () => null);
      diagnostic.phase = 'SAVE';
      diagnostic.saveRequested = true;
      await save.click().catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_SAVE_FAILED'));
      diagnostic.phase = 'RESPONSE';
      const uploadResponse = await uploadResponsePromise;
      if (!uploadResponse) fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_RESPONSE_UNAVAILABLE');
      const httpStatus = typeof uploadResponse.status === 'function' ? uploadResponse.status() : null;
      diagnostic.httpStatus = Number.isInteger(httpStatus) && httpStatus >= 100 && httpStatus <= 599 ? httpStatus : null;
      if (!uploadResponse.ok()) fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_HTTP_FAILED');
      diagnostic.phase = 'ENVELOPE';
      const uploadEnvelope = await uploadResponse.json()
        .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_RESPONSE_INVALID'));
      const stored = Array.isArray(uploadEnvelope) && uploadEnvelope.length === 1 ? uploadEnvelope[0] : null;
      if (!stored) fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_ENVELOPE_INVALID');
      diagnostic.phase = 'SERVER_RESULT';
      diagnostic.serverResult = stored.error_sistema === 'YES' ? 'ACCEPTED' : 'REJECTED';
      if (stored.error_sistema !== 'YES') fail(classifyProductionStorageRejection(stored.error_sistema));
      diagnostic.phase = 'IDENTITIES';
      const numericReference = (value) => ['string', 'number'].includes(typeof value) &&
        /^[1-9][0-9]{0,9}$/.test(String(value)) && Number(value) <= 4294967295;
      if (!numericReference(stored.id_registro)) fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_RECORD_ID_INVALID');
      if (!numericReference(stored.id_image)) fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_IMAGE_ID_INVALID');
      if (typeof stored.nombre_archivo !== 'string' || stored.nombre_archivo.trim() === '') {
        fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_FILE_NAME_INVALID');
      }
      // Preserve numeric identities even if the subsequent UI projection fails.
      diagnostic.identitiesObserved = true;
      if (onStored) await onStored(Object.freeze({
        documentoId: String(stored.id_image), inventarioId: String(stored.id_registro),
        expedienteId: String(plan.profile.expedientId)
      }));
      diagnostic.phase = 'PROJECTION';
      await page.waitForFunction(({ rowId, previousRows }) => {
        const row = document.querySelector(`#data_grid tr[id="${CSS.escape(String(rowId))}"]`);
        return Boolean(row) && !previousRows.includes(String(rowId));
      }, { rowId: stored.id_registro, previousRows: existingRows }, { timeout })
        .catch(() => fail('PRODUCCION_DOCUMENTAL_E2E_PROJECTION_FAILED'));
      diagnostic.projectionVerified = true;
      await page.waitForTimeout(250);
      if (observedUploadRequests !== 1) fail('PRODUCCION_DOCUMENTAL_E2E_UPLOAD_COUNT_INVALID');
      if (navigationCount !== 0) fail('PRODUCCION_DOCUMENTAL_E2E_UI_CONTRACT_INVALID');
      diagnostic.phase = 'COMPLETED';
      await publishOutcome();
      return Object.freeze({
        codes: Object.freeze({
          invalidSelection: 'BLOCKED', preparation: 'CONFIRMED', documentType: 'CONFIRMED',
          storage: 'CONFIRMED', projection: 'CONFIRMED', navigation: 'NOT_OBSERVED'
        }),
        count: 1,
        latenciesMs: Object.freeze([])
      });
    }
    await page.waitForTimeout(250);
    if (uploadRequests !== 0 || observedUploadRequests !== 0) fail('PRODUCCION_DOCUMENTAL_E2E_STORAGE_REQUESTED');
    if (navigationCount !== 0) fail('PRODUCCION_DOCUMENTAL_E2E_UI_CONTRACT_INVALID');

    return Object.freeze({
      codes: Object.freeze({
        invalidSelection: 'BLOCKED', preparation: 'CONFIRMED', documentType: 'CONFIRMED',
        storage: 'NOT_INVOKED', navigation: 'NOT_OBSERVED'
      }),
      count: 1,
      latenciesMs: Object.freeze([])
    });
  } catch (error) {
    // Evidence failures must not replace the original closed UI failure.
    await publishOutcome(error, true).catch(() => {});
    throw error;
  } finally {
    await page.unroute(uploadPattern).catch(() => {});
    page.off('framenavigated', onNavigation);
    page.off('request', onRequest);
    await page.close().catch(() => {});
  }
}

async function inspectRegistroRutaSiiUi({ context, plan }) {
  const page = await context.newPage();
  const timeout = Math.min(plan.profile.budgetMs, 60000);
  const mutationPattern = /WebServiceWorkflow\.asmx\/Service_registro_tarea_ruta_sii(?:\?|$)/i;
  let mutationRequests = 0;
  let navigationCount = 0;
  let documentUrl = null;
  const onRequest = (request) => { if (request.method() === 'POST' && mutationPattern.test(request.url())) mutationRequests += 1; };
  const onNavigation = (frame) => {
    if (frame !== page.mainFrame() || documentUrl === null) return;
    if (normalizeDocumentUrl(frame.url()) !== documentUrl) navigationCount += 1;
  };
  page.on('request', onRequest);
  page.on('framenavigated', onNavigation);
  try {
    await page.goto(new URL('workflow/WebFormGestionFlujoTrabajoCamaras.aspx', plan.profile.baseUrl).toString(), { waitUntil: 'domcontentloaded', timeout });
    documentUrl = normalizeDocumentUrl(page.url());
    navigationCount = 0;
    const receipt = plan.profile.receipt;
    const prefix = page.locator('#DropDownList_ante_pone_rut');
    const number = page.locator('#TextBox_recibo_caja_rut');
    const query = page.locator('#Button_consultar_recibo_sii_rut');
    const register = page.locator('#Button_registro_actividad_ruta');
    const barcode = page.locator('#TextBox_codigo_barras_ruta');
    const procedure = page.locator('#DropDownList_tramites_rut');
    const activity = page.locator('#DropDownList_actividades_ruta');
    const routeTab = page.locator('#util_sii_registro_tarea_ruta a');
    const routePanel = page.locator('#registro_ruta');

    const routePermission = await page.evaluate(async () => {
      try {
        const response = await fetch('../webservice/WebServiceWorkflow.asmx/Service_Solicita_permisos_usuario_workflow_intgracion_sii', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({ parameter: 0 })
        });
        if (!response.ok) return 'HTTP_FAILURE';
        const envelope = await response.json();
        const row = envelope && Array.isArray(envelope.d) ? envelope.d[0] : null;
        if (!row) return 'MALFORMED';
        if (row.Error_gestion !== 'YES') {
          const error = String(row.Error_gestion || '');
          if (/usuario sin permisos/i.test(error)) return 'NO_PERMISSION_ROW';
          if (/error funcion|inconsistencia|inonistencia/i.test(error)) return 'QUERY_FAILURE';
          return 'SERVICE_REJECTED';
        }
        if (!row.permisos_int_sii) return 'MALFORMED';
        return Number(row.permisos_int_sii.util_sii_registro_tarea_ruta) === 1 ? 'AUTHORIZED' : 'FORBIDDEN';
      } catch (_) {
        return 'MALFORMED';
      }
    });
    if (['FORBIDDEN', 'NO_PERMISSION_ROW'].includes(routePermission)) fail('REGISTRO_RUTA_SII_E2E_ACCOUNT_FORBIDDEN');
    if (routePermission === 'QUERY_FAILURE') fail('REGISTRO_RUTA_SII_E2E_PERMISSION_QUERY_FAILED');
    if (routePermission === 'SERVICE_REJECTED') fail('REGISTRO_RUTA_SII_E2E_PERMISSION_REJECTED');
    if (routePermission === 'HTTP_FAILURE') fail('REGISTRO_RUTA_SII_E2E_PERMISSION_HTTP_FAILED');
    if (routePermission !== 'AUTHORIZED') fail('REGISTRO_RUTA_SII_E2E_PERMISSION_UNAVAILABLE');

    await routeTab.waitFor({ state: 'visible', timeout })
      .catch(() => fail('REGISTRO_RUTA_SII_E2E_ROUTE_TAB_UNAVAILABLE'));
    await routeTab.click();
    await routePanel.waitFor({ state: 'visible', timeout })
      .catch(() => fail('REGISTRO_RUTA_SII_E2E_ROUTE_PANEL_UNAVAILABLE'));

    const consult = async () => {
      await prefix.selectOption({ label: receipt[0] });
      await number.fill(receipt.slice(1));
      await query.click();
      await page.waitForFunction(() => {
        const barcodeValue = document.querySelector('#TextBox_codigo_barras_ruta')?.value || '';
        const procedureValue = Number(document.querySelector('#DropDownList_tramites_rut')?.value || 0);
        return barcodeValue.trim().length > 0 && procedureValue > 0;
      }, null, { timeout }).catch(() => fail('REGISTRO_RUTA_SII_E2E_QUERY_CONTEXT_UNAVAILABLE'));
    };

    await consult();
    const changedDigit = receipt.endsWith('9') ? '8' : '9';
    await number.fill(receipt.slice(1, -1) + changedDigit);
    await register.click();
    await page.waitForTimeout(200);
    if (mutationRequests !== 0) fail('REGISTRO_RUTA_SII_E2E_STALE_CONTEXT_MUTATED');

    await consult();
    const zeroOption = activity.locator('option[value="0"]');
    if (await zeroOption.count() !== 1) fail('REGISTRO_RUTA_SII_E2E_EMPTY_ACTIVITY_UNAVAILABLE');
    await activity.selectOption('0');
    await register.click();
    await page.waitForTimeout(200);
    if (mutationRequests !== 0) fail('REGISTRO_RUTA_SII_E2E_EMPTY_ACTIVITY_MUTATED');

    await activity.selectOption(String(plan.profile.activityId));
    const procedureId = await procedure.inputValue();
    if (!/^\d+$/.test(procedureId) || Number(procedureId) <= 0) fail('REGISTRO_RUTA_SII_E2E_PROCEDURE_INVALID');
    const responsePromise = page.waitForResponse((response) => mutationPattern.test(response.url()), { timeout });
    await register.click();
    const response = await responsePromise.catch(() => fail('REGISTRO_RUTA_SII_E2E_RESPONSE_UNAVAILABLE'));
    if (!response.ok()) fail('REGISTRO_RUTA_SII_E2E_RESPONSE_FAILED');
    const envelope = await response.json().catch(() => fail('REGISTRO_RUTA_SII_E2E_RESPONSE_INVALID'));
    const resultCode = envelope?.d?.[0]?.error_result;
    if (!['YES', 'REGISTERED_RELATION_PENDING'].includes(resultCode)) fail('REGISTRO_RUTA_SII_E2E_REGISTRATION_REJECTED');
    await page.locator('#error_div_registro_ruta').waitFor({ state: 'visible', timeout }).catch(() => fail('REGISTRO_RUTA_SII_E2E_CONFIRMATION_UNAVAILABLE'));
    const confirmation = String(await page.locator('#error_div_registro_ruta').textContent() || '');
    if (!/registrad/i.test(confirmation)) fail('REGISTRO_RUTA_SII_E2E_CONFIRMATION_INVALID');
    if (navigationCount !== 0 || mutationRequests !== 1) fail('REGISTRO_RUTA_SII_E2E_UI_CONTRACT_INVALID');

    const retry = await page.evaluate(async ({ recibo, idActividad, idTramite }) => {
      const response = await fetch('../webservice/WebServiceWorkflow.asmx/Service_registro_tarea_ruta_sii', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ parameter: { recibo, id_tramite: Number(idTramite), id_actividad: Number(idActividad) } })
      });
      return response.json();
    }, { recibo: receipt, idActividad: plan.profile.activityId, idTramite: procedureId });
    if (!['ALREADY_REGISTERED', 'ALREADY_REGISTERED_RELATION_PENDING'].includes(retry?.d?.[0]?.error_result) || mutationRequests !== 2) {
      fail('REGISTRO_RUTA_SII_E2E_RETRY_INVALID');
    }
    return Object.freeze({
      codes: Object.freeze({
        staleContext: 'BLOCKED', emptyActivity: 'BLOCKED', registration: resultCode,
        retry: retry.d[0].error_result, relationMode: retry.d[0].error_result === 'YES' ? 'confirmed' : 'pending', navigation: 'NOT_OBSERVED'
      }),
      count: 1,
      latenciesMs: Object.freeze([])
    });
  } finally {
    page.off('request', onRequest);
    page.off('framenavigated', onNavigation);
    await page.close().catch(() => {});
  }
}

async function inspectImportPreviewUi({ context, plan }) {
  const page = await context.newPage();
  const isEnlaseUi = plan.scenario.expectations.includes('enlase-ui');
  let previewRequests = 0;
  let preflightRequests = 0;
  let mutationRequests = 0;
  let queryRequestsObserved = 0;
  let queryBarcodeSupplied = false;
  let queryContextMismatch = false;
  const queryRoute = /\/webservice\/WebServiceImportarServicioWebModern\.asmx\/QueryItems(?:\?|$)/i;
  const onRequest = (request) => {
    if (/WebServiceImportarServicioWebModern\.asmx\/GetPreview(?:\?|$)/i.test(request.url())) previewRequests += 1;
    if (/WebServiceImportarServicioWebModern\.asmx\/PreflightImport(?:\?|$)/i.test(request.url())) preflightRequests += 1;
    if (/WebServiceImportarServicioWebModern\.asmx\/(?:CreateImportIntent|ExecuteImportIntent)(?:\?|$)/i.test(request.url())) mutationRequests += 1;
  };
  page.on('request', onRequest);
  try {
    await selectWorkflowTask(page, plan);
    const timeout = Math.min(plan.profile.budgetMs, 60000);
    await page.route(queryRoute, async (route) => {
      let payload;
      try { payload = route.request().postDataJSON(); } catch { payload = null; }
      if (!payload?.request || typeof payload.request !== 'object' || Array.isArray(payload.request)) {
        await route.abort('blockedbyclient');
        return;
      }
      queryRequestsObserved += 1;
      if (payload.request.CodigoBarras) {
        queryBarcodeSupplied = true;
        if (String(payload.request.CodigoBarras) !== plan.profile.codigoBarras) queryContextMismatch = true;
      }
      await route.continue();
    });
    const trigger = page.locator(isEnlaseUi ? '#a_adj_service_web' : '#ctw-document-action-service');
    const triggerToggle = page.locator('.ctw-document-more-toggle:visible').first();
    if (await trigger.count() !== 1) fail('IMPORT_E2E_ENLASE_UI_TRIGGER_UNAVAILABLE');
    if (await trigger.getAttribute('data-import-modern-active') !== 'true') fail('IMPORT_E2E_ENLASE_UI_BOOTSTRAP_INACTIVE');
    if (await trigger.getAttribute('data-import-modern-bound') !== 'true') fail('IMPORT_E2E_ENLASE_UI_BINDING_UNAVAILABLE');
    if (isEnlaseUi) {
      if ((await trigger.getAttribute('data-import-capability') || '').toUpperCase() !== 'ANEXOS_RADICADO_ENLASE') {
        fail('IMPORT_E2E_ENLASE_UI_CAPABILITY_INVALID');
      }
    } else {
      await triggerToggle.click();
    }
    await trigger.waitFor({ state: 'visible', timeout });
    await trigger.click();
    const modal = page.locator('#importar-servicio-web-modal');
    await modal.waitFor({ state: 'visible', timeout });
    try {
      await page.waitForFunction(() => {
        const state = document.querySelector('#importar-servicio-web-modal')?.getAttribute('data-import-state');
        return ['resultados', 'vacio', 'error'].includes(state);
      }, null, { timeout });
    } catch {
      fail('IMPORT_E2E_PREVIEW_UI_RESULTS_UNAVAILABLE');
    }
    if (queryRequestsObserved > 1 || queryBarcodeSupplied || queryContextMismatch) {
      fail('IMPORT_E2E_PREVIEW_UI_QUERY_CONTEXT_INVALID');
    }
    if (await modal.getAttribute('data-import-state') !== 'resultados') {
      const publicCode = await page.locator('#importar-servicio-web-status').textContent()
        .then((value) => String(value || '').match(/\b[A-Z][A-Z0-9_]{2,50}\b/)?.[0] || 'RESULTS_EMPTY');
      fail(`IMPORT_E2E_PREVIEW_UI_${publicCode}`);
    }
    await page.setViewportSize({ width: 760, height: 900 });
    const tableScroll = page.locator('.importar-servicio-web-sii__table-scroll');
    await tableScroll.waitFor({ state: 'visible', timeout });
    const responsive = await tableScroll.evaluate((element) => {
      const region = element.getBoundingClientRect();
      const dialog = element.closest('[role="dialog"]')?.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        role: element.getAttribute('role'), tabIndex: element.tabIndex,
        overflowX: style.overflowX, overflowY: style.overflowY,
        insideDialog: Boolean(dialog) && region.left >= dialog.left - 1 && region.right <= dialog.right + 1,
        insideViewport: region.left >= -1 && region.right <= window.innerWidth + 1 && region.bottom <= window.innerHeight + 1
      };
    });
    if (responsive.role !== 'region' || responsive.tabIndex !== 0 || responsive.overflowX !== 'auto' ||
        responsive.overflowY !== 'auto' || !responsive.insideDialog || !responsive.insideViewport) {
      fail('IMPORT_E2E_PREPARATION_UI_RESPONSIVE_INVALID');
    }

    const preparationRows = page.locator('[data-import-prepare="true"]:visible');
    const importablePreparationRows = page.locator('[data-import-prepare="true"]:visible:not([disabled])');
    if (await preparationRows.count() === 0) fail('IMPORT_E2E_PREPARATION_UI_ACTIONS_UNAVAILABLE');
    if (await importablePreparationRows.count() === 0) fail('IMPORT_E2E_PREPARATION_UI_NO_IMPORTABLE_ITEMS');
    const prepareButton = importablePreparationRows.first();
    await prepareButton.click();
    const preparation = page.locator('#importar-servicio-web-preparation');
    if (!await preparation.isVisible()) {
      const preparationStatus = await page.locator('#importar-servicio-web-status').textContent()
        .then((value) => String(value || '').trim());
      if (preparationStatus === 'No hay catálogo autorizado para preparar la importación.') {
        fail('IMPORT_E2E_PREPARATION_UI_CATALOG_UNAVAILABLE');
      }
      fail('IMPORT_E2E_PREPARATION_UI_PANEL_UNAVAILABLE');
    }
    await preparation.waitFor({ state: 'visible', timeout });
    const preparationTitle = page.locator('#importar-servicio-web-preparation-title');
    if (await preparationTitle.evaluate((element) => document.activeElement === element) !== true) {
      fail('IMPORT_E2E_PREPARATION_UI_FOCUS_INVALID');
    }
    const preparationConfirm = page.locator('#importar-servicio-web-preparation-confirm');
    const documentTypeOptional = await page.locator('.importar-servicio-web__document-type-optional').count() > 0;
    const documentType = page.locator('[data-import-document-type]').first();
    if (!documentTypeOptional) {
      const options = await documentType.locator('option').count();
      if (options < 2) fail('IMPORT_E2E_PREPARATION_UI_CATALOG_UNAVAILABLE');
      if (Number(await documentType.inputValue()) !== Number(plan.profile.documentTypeId)) fail('IMPORT_E2E_PREPARATION_UI_DEFAULT_TYPE_INVALID');
    } else if (await page.locator('[data-import-document-type]').count() !== 0) {
      fail('IMPORT_E2E_PREPARATION_UI_OPTIONAL_TYPE_INVALID');
    }
    await preparationConfirm.waitFor({ state: 'visible', timeout });
    await page.waitForFunction(() => {
      const confirm = document.querySelector('#importar-servicio-web-preparation-confirm');
      return confirm && confirm.disabled === false;
    }, null, { timeout }).catch(() => fail('IMPORT_E2E_PREPARATION_UI_PLAN_UNAVAILABLE'));
    if (preflightRequests !== 1 || mutationRequests !== 0) fail('IMPORT_E2E_PREPARATION_UI_REQUESTS_INVALID');
    await page.locator('#importar-servicio-web-preparation-cancel').click();
    if (await preparation.isVisible() || await prepareButton.evaluate((element) => document.activeElement === element) !== true) {
      fail('IMPORT_E2E_PREPARATION_UI_CONTEXT_NOT_RESTORED');
    }

    let multiplePreparation = 'INSUFFICIENT_ITEMS';
    const selectable = page.locator('[data-import-select="true"]:visible:not([disabled])');
    const selectableCount = await selectable.count();
    if (plan.profile.sampleSize >= 2 && selectableCount < 2) fail('IMPORT_E2E_PREPARATION_UI_MULTIPLE_ITEMS_UNAVAILABLE');
    if (selectableCount >= 2) {
      await selectable.nth(0).check();
      const selectAll = page.locator('[data-import-select-all="true"]');
      if (await selectAll.isChecked() || await selectAll.evaluate((element) => element.indeterminate) !== true) fail('IMPORT_E2E_PREPARATION_UI_SELECT_ALL_PARTIAL_INVALID');
      await selectAll.check();
      if (await selectable.evaluateAll((elements) => elements.some((element) => !element.checked))) fail('IMPORT_E2E_PREPARATION_UI_SELECT_ALL_INVALID');
      await selectAll.uncheck();
      if (await selectable.evaluateAll((elements) => elements.some((element) => element.checked))) fail('IMPORT_E2E_PREPARATION_UI_DESELECT_ALL_INVALID');
      await selectAll.check();
      const prepareSelected = page.locator('[data-import-prepare-selected="true"]:visible:not([disabled])');
      await prepareSelected.click();
      await preparation.waitFor({ state: 'visible', timeout });
      const multipleDocumentTypes = page.locator('[data-import-document-type]');
      if ((!documentTypeOptional && await multipleDocumentTypes.count() !== selectableCount) ||
          (documentTypeOptional && await multipleDocumentTypes.count() !== 0)) fail('IMPORT_E2E_PREPARATION_UI_MULTIPLE_INVALID');
      if (!documentTypeOptional && await multipleDocumentTypes.evaluateAll((elements, expected) => elements.some((element) => Number(element.value) !== Number(expected)), plan.profile.documentTypeId)) fail('IMPORT_E2E_PREPARATION_UI_MULTIPLE_DEFAULT_TYPE_INVALID');
      await page.waitForFunction(() => {
        const confirm = document.querySelector('#importar-servicio-web-preparation-confirm');
        return confirm && confirm.disabled === false;
      }, null, { timeout }).catch(() => fail('IMPORT_E2E_PREPARATION_UI_MULTIPLE_PLAN_UNAVAILABLE'));
      if (preflightRequests !== 2 || mutationRequests !== 0) fail('IMPORT_E2E_PREPARATION_UI_MULTIPLE_REQUESTS_INVALID');
      await page.locator('#importar-servicio-web-preparation-cancel').click();
      if (await prepareSelected.evaluate((element) => document.activeElement === element) !== true) {
        fail('IMPORT_E2E_PREPARATION_UI_MULTIPLE_CONTEXT_NOT_RESTORED');
      }
      multiplePreparation = 'CONFIRMED';
    }
    const previewButton = page.locator('[data-import-preview="true"]:visible').first();
    await previewButton.waitFor({ state: 'visible', timeout });
    await previewButton.click();
    const panel = page.locator('#importar-servicio-web-preview');
    await page.locator('#importar-servicio-web-preview[data-preview-state="disponible"], #importar-servicio-web-preview[data-preview-state="formato-no-visualizable"]').waitFor({ state: 'visible', timeout });
    if (previewRequests !== 1) fail('IMPORT_E2E_PREVIEW_UI_REQUEST_COUNT_INVALID');
    if (await page.locator('#importar-servicio-web-preview-title').evaluate((element) => document.activeElement === element) !== true) {
      fail('IMPORT_E2E_PREVIEW_UI_FOCUS_INVALID');
    }
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.waitForTimeout(100);
    if (previewRequests !== 1) fail('IMPORT_E2E_PREVIEW_UI_DUPLICATE_REQUEST');
    await page.locator('#importar-servicio-web-preview-back').click();
    if (await previewButton.evaluate((element) => document.activeElement === element) !== true || await panel.isVisible()) {
      fail('IMPORT_E2E_PREVIEW_UI_CONTEXT_NOT_RESTORED');
    }
    await page.locator('#importar-servicio-web-close').click();
    const focusRestored = await page.evaluate((enlase) => {
      const active = document.activeElement;
      return active?.id === (enlase ? 'a_adj_service_web' : 'ctw-document-action-service') ||
        (!enlase && active?.classList.contains('ctw-document-more-toggle'));
    }, isEnlaseUi);
    if (!focusRestored || await modal.isVisible()) {
      fail('IMPORT_E2E_PREVIEW_UI_CLOSE_INVALID');
    }
    if (mutationRequests !== 0) fail('IMPORT_E2E_PREPARATION_UI_MUTATION_OBSERVED');
    return Object.freeze({
      codes: Object.freeze({ uiPreview: 'CONFIRMED', uiFocus: 'CONFIRMED', uiSingleFetch: 'CONFIRMED',
        uiResponsiveTable: 'CONFIRMED', uiIndividualPreparation: 'CONFIRMED', uiMultiplePreparation: multiplePreparation,
        uiPreparationMutation: 'NOT_OBSERVED' }),
      count: 1,
      latenciesMs: Object.freeze([])
    });
  } finally {
    await page.unroute(queryRoute).catch(() => {});
    page.off('request', onRequest);
    await page.close();
  }
}

async function readWorkflowControl({ control, taskId, environment }) {
  try {
    const prefix = control.id.startsWith('production-document-')
      ? 'DOC88_E2E'
      : control.source === 'docuarchi' ? 'DOC87_DA_E2E' : (control.id.startsWith('registro-ruta-sii-') ? 'DOC87_E2E' : 'NOTES_E2E');
    return await queryFingerprint(control.query, taskId, environment, prefix);
  } catch (error) {
    const message = String(error?.message || '');
    if (/tabla requerida/i.test(message)) fail('E2E_PLATFORM_CONTROL_TABLE_UNAVAILABLE');
    if (/columna no disponible/i.test(message)) fail('E2E_PLATFORM_CONTROL_COLUMN_UNAVAILABLE');
    if (/no admite la forma/i.test(message)) fail('E2E_PLATFORM_CONTROL_QUERY_UNSUPPORTED');
    if (/abrir el control ODBC/i.test(message)) fail('E2E_PLATFORM_CONTROL_OPEN_FAILED');
    fail('E2E_PLATFORM_CONTROL_FAILED');
  }
}

async function configureTemporaryScenario(plan) {
  if (!plan.scenario.expectations.includes('temporary-feature-gate')) return async () => {};
  const webConfigPath = path.join(repositoryRoot, 'Web.config');
  const original = await fs.readFile(webConfigPath, 'utf8');
  if (/WorkflowCentroTrabajoModernActive|WorkflowCentroTrabajoModernUsers|WorkflowCentroTrabajoModernGroups/i.test(original)) {
    fail('E2E_PLATFORM_GATE_INTEGRITY_FAILED');
  }
  let configured = original;
  if (plan.scenario.expectations.includes('secure-preview-ui')) {
    if (!/<add key="ImportarServicioWebProviderId" value="(?:|INTEGRACIONSII)"\s*\/>/i.test(original)) {
      fail('E2E_PLATFORM_PROVIDER_INTEGRITY_FAILED');
    }
    configured = configured.replace(/(<add key="ImportarServicioWebProviderId" value=")("\s*\/>)/i, '$1INTEGRACIONSII$2');
  }
  if (plan.profile.previewExpiryMinutes === 1) {
    configured = configured.replace(/(<add key="ImportarServicioWebPreviewTtlMinutes" value=")\d+("\s*\/>)/i,
      (_match, prefix, suffix) => `${prefix}1${suffix}`);
  }
  if (plan.scenario.expectations.includes('secure-preview-ui') &&
      !/<add key="ImportarServicioWebProviderId" value="INTEGRACIONSII"\s*\/>/i.test(configured)) {
    fail('E2E_PLATFORM_PROVIDER_ENABLE_FAILED');
  }
  if (configured !== original) await fs.writeFile(webConfigPath, configured, 'utf8');
  let restored = false;
  return async () => {
    if (restored) return;
    await fs.writeFile(webConfigPath, original, 'utf8');
    restored = true;
  };
}

async function waitForApplicationReload(plan) {
  const api = await request.newContext({ ignoreHTTPSErrors: plan.profile.ignoreHttpsErrors === true });
  try {
    const login = new URL('gestor.aspx', plan.profile.baseUrl).toString();
    let consecutiveSuccesses = 0;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        const response = await api.get(login, { timeout: Math.min(plan.profile.budgetMs, 5000) });
        consecutiveSuccesses = response.ok() ? consecutiveSuccesses + 1 : 0;
        if (consecutiveSuccesses >= 2) return;
      } catch {
        consecutiveSuccesses = 0;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    fail('E2E_PLATFORM_RELOAD_STABILIZATION_FAILED');
  } finally {
    await api.dispose();
  }
}

async function main() {
  const parsedArguments = parseArguments(process.argv.slice(2));
  const profile = await loadProfile(parsedArguments.profilePath);
  if (profile.scenarioId !== parsedArguments.scenarioId) fail('E2E_PLATFORM_SCENARIO_PROFILE_MISMATCH');
  const scenario = resolveScenario(profile.scenarioId);
  const required = requiredAuthorizationsFor(scenario, profile);
  const authorizations = await collectAuthorizations(required, parsedArguments.requestedAuthorizations);
  const plan = preflightPlatform({ profile, authorizations });
  const legacyBaseline = await captureLegacyIntegrityBaseline({ root: repositoryRoot });
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'workflow-e2e-platform-'));
  const secrets = plan.scenario.requiredSecrets.length > 0 ? await collectSecrets(plan) : {};
  let restoreConfiguration = async () => {};
  try {
    restoreConfiguration = await configureTemporaryScenario(plan);
    await waitForApplicationReload(plan);
    const outcome = await executePlatformRun({
    profile,
    authorizations,
    temporaryDirectory,
    collectSecrets: async () => secrets,
    createBrowser: async (selectedProfile) => chromium.launch({ ...(selectedProfile.browser || {}), headless: !plan.scenario.expectations.some((expectation) => ['manual-visual-execution', 'manual-layout-review', 'scanner-link-overlay-ui'].includes(expectation)) }),
    createSession: async ({ browser, plan: currentPlan, environment }) => {
      const context = await createAuthenticatedWorkflowSession(browser, {
        baseUrl: currentPlan.profile.baseUrl,
        environment,
        moduleEnvironmentVariable: 'WORKFLOW_E2E_PLATFORM_MODULE',
        userEnvironmentVariable: 'WORKFLOW_E2E_PLATFORM_AUTHORIZED_USER',
        passwordEnvironmentVariable: 'WORKFLOW_E2E_PLATFORM_AUTHORIZED_PASSWORD',
        ignoreHTTPSErrors: currentPlan.profile.ignoreHttpsErrors
      });
      return initializeWorkflowContext(context, currentPlan);
    },
    createClient,
    invoke: (requestOptions) => invokeNotes({ ...requestOptions, plan }),
    consumePreview: consumeImportPreview,
    inspectSession: inspectWorkflowSession,
    readControl: readWorkflowControl,
      writeEvidence,
      assertIntegrity: async (options) => {
        await restoreConfiguration();
        await assertPlatformIntegrity({ ...options, legacyBaseline });
      }
    });
    console.log(`La plataforma E2E terminó correctamente (${plan.scenario.id}); controles=${outcome.controls.checked}; sinCambios=${outcome.controls.unchanged === true ? 'SI' : 'NO'}. Evidencia saneada disponible.`);
  } finally {
    await restoreConfiguration();
  }
}

if (require.main === module) main().catch((error) => {
  const code = /^[A-Z0-9_]{3,120}$/.test(error?.code || '') ? error.code : 'E2E_PLATFORM_RUNNER_FAILED';
  console.error(`La plataforma E2E se detuvo de forma segura (${code}). No se mostraron valores sensibles.`);
  if (typeof error?.diagnostic === 'string' && error.diagnostic) console.error(`LEGACY_FUNCTION_RESPONSE: ${error.diagnostic}`);
  process.exitCode = 2;
});

module.exports = {
  selectWorkflowTask,
  collectAuthorizations,
  inspectEnlaseAssignmentUi,
  inspectImportPreviewUi,
  inspectProductionDocumentUploadPreviewUi,
  inspectWorkflowSession,
  parseArguments
};
