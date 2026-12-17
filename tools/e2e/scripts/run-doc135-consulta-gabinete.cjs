'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.env.DOC135_REPO_ROOT || path.resolve(__dirname, '../../..');
const readMethods = new Set(['ServiceSolicitaListaGabinetesPermitidos', 'ServiceSolicitaPermisosSessionGabinete', 'ServiceListaInterfaceBusquedaGabinete', 'ServiceConsultaGabinetePaginada', 'ServiceAutoCompleteGabinetePaginado', 'ServiceSolicitaAutoCompleteCampoGabinete']);

function panelRefresh(request, formPath) {
    if (request.method !== 'POST' || request.pathname.toLowerCase() !== formPath.toLowerCase()) return false;
    const data = new URLSearchParams(request.body || '');
    return data.get('__ASYNCPOST') === 'true' && data.get('__EVENTTARGET') === '' &&
        (data.get('__EVENTARGUMENT') || '') === '' && data.get('ScriptManager1') === 'UpdatePaneliframe_consulta_documento';
}

async function openCabinetFromMenu(context, timeout = 360000) {
    const end = Date.now() + timeout;
    let clicked = false;
    while (Date.now() < end) {
        for (const page of context.pages()) {
            for (const frame of page.frames()) {
              try {
                const pathname = new URL(frame.url() || 'about:blank').pathname;
                if (/\/Docuarchi\/WebFormDaPrincipal\.aspx$/i.test(pathname)) return frame;
                if (clicked || !/\/Defaul\/WebFormInicioDocuarchiGestion\.aspx$/i.test(pathname)) continue;
                await frame.waitForLoadState('load');
                for (const [group, item] of [['WF-WF-01', 'WF-CD-05'], [null, 'DA-CLI-01']]) {
                    const link = frame.locator(`[id="${item}"] > a`).first();
                    if (group && await frame.locator(`[id="${group}"] > a`).isVisible() && !await link.isVisible()) {
                        const parentLink = frame.locator(`[id="${group}"] > a`);
                        await parentLink.hover();
                        try { await link.waitFor({ state: 'visible', timeout: 1500 }); }
                        catch { await parentLink.click(); await link.waitFor({ state: 'visible', timeout: 10000 }); }
                    }
                    if (await link.isVisible()) { await link.click(); clicked = true; break; }
                }
              } catch (error) {
                // The login redirect and menu popup can replace a frame between locator calls.
                if (!/Execution context was destroyed|Frame was detached|Target page.*closed/i.test(error.message || '')) throw error;
              }
            }
        }
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw Object.assign(new Error('DOC135_MENU_TIMEOUT'), { code: 'DOC135_MENU_TIMEOUT' });
}

async function main() {
    const { chromium } = require(path.join(root, 'tools/e2e/node_modules/@playwright/test'));
    const { LOGIN_SELECTORS, createWorkflowLoginPageSession } = require(path.join(root, 'tools/e2e/tests/support/authenticated-workflow-session.cjs'));
    const base = new URL(process.env.DOC135_E2E_BASE_URL || 'https://localhost/GestionDocumental-Docuarchi.net/');
    const user = process.env.DOC135_E2E_USER || 'yadira.duque-abo';
    const cabinet = process.env.DOC135_E2E_CABINET || 'MERCANTIL';
    const moduleName = process.env.DOC135_E2E_MODULE || 'WORKFLOW REGISTRO';
    const manual = process.argv.includes('--manual-login');
    const output = path.resolve(process.env.DOC135_E2E_OUTPUT || path.join(root, '.tmp/doc135-iis-' + Date.now()));
    fs.mkdirSync(output, { recursive: true });
    const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const protectedFiles = ['workflow/ClassAlmacenamiento.vb', 'bin/GestionDocumental-Docuarchi.net.dll', 'Web.config'];
    const protectedBefore = protectedFiles.map(file => hash(path.join(root, file)));
    const result = { version: 1, status: 'PREPARING', startedUtc: new Date().toISOString(), cabinet, checks: [], http: { queries: 0, panelPosts: 0, blocked: 0 }, pageErrors: 0, dialogs: 0, attempts: [] };
    const persist = () => fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
    const check = (value, code) => { if (!value) throw Object.assign(new Error(code), { code }); result.checks.push(code); persist(); };
    const browser = await chromium.launch({ channel: 'chrome', headless: !manual });
    let context, phase = 'login', fatal = null;
    const attach = async value => {
        context = value;
        context.on('page', page => {
            page.on('pageerror', () => { result.pageErrors++; persist(); });
            page.on('dialog', async dialog => { result.dialogs++; persist(); if (phase !== 'login') await dialog.dismiss(); });
        });
        await context.route('**/*', async route => {
            const request = route.request(), url = new URL(request.url());
            if (request.method() !== 'POST') return route.continue();
            let allowed = false;
            if (url.origin === base.origin) {
                const method = url.pathname.split('/').pop();
                const home = /\/Defaul\/WebFormInicioDocuarchiGestion\.aspx$/i.test(url.pathname);
                const login = /\/gestor\.aspx$/i.test(url.pathname);
                if (phase === 'login' && (home || login)) {
                    const data = new URLSearchParams(request.postData() || '');
                    const postedUser = data.get('ctl00$ContentPlacenter$TextBoxuser');
                    allowed = !postedUser || postedUser.toLowerCase() === user.toLowerCase();
                } else if (/\/WebServiceLoginSegundoFactor\.asmx\/(ObtenerEstado|Verificar|Reenviar|Cancelar)$/i.test(url.pathname)) allowed = phase === 'login';
                else if (/\/WebServiceInicioGestor\.asmx\/(web_service_inicializa_menu_principal|web_service_lista_item_menu|web_service_sesion_user|web_service_loguin_user|web_service_validate_sesion_active)$/i.test(url.pathname)) allowed = true;
                else if (/\/WebServiceGestorDocumental\.asmx\/Service_actualiza_log_sesion_usuario_gestion_documental$/i.test(url.pathname)) allowed = true;
                else if (/\/radicador\/Handler_(?:lista_tareas_asignadas_workflow(?:_db)?|lista_numero_solicitudes(?:_dbase)?|lista_tramites_wf_asignados(?:_db)?|Lista_compartidos_para_otros_usuarios(?:_db)?|Lista_compartidos_por_revision(?:_db)?)\.ashx$/i.test(url.pathname)) allowed = true;
                else if (/\/WebServiceDocuarchi\.asmx\/[^/]+$/i.test(url.pathname)) { allowed = readMethods.has(method); if (allowed && method === 'ServiceConsultaGabinetePaginada') result.http.queries++; }
                else if (phase === 'cabinet' && panelRefresh({ method: request.method(), pathname: url.pathname, body: request.postData() }, new URL('Docuarchi/WebFormDaPrincipal.aspx', base).pathname)) { allowed = true; result.http.panelPosts++; }
            }
            if (!allowed) { result.http.blocked++; fatal = 'DOC135_UNEXPECTED_POST'; result.blockedEndpoint = { origin: url.origin, path: url.pathname }; persist(); return route.abort(); }
            return route.continue();
        });
    };
    try {
        persist();
        if (manual) {
            await attach(await browser.newContext({ ignoreHTTPSErrors: base.hostname === 'localhost', viewport: { width: 1280, height: 900 } }));
            const login = await context.newPage();
            await login.goto(new URL('gestor.aspx', base).href, { waitUntil: 'load' });
            await login.locator(LOGIN_SELECTORS.module).selectOption(moduleName);
            await login.locator(LOGIN_SELECTORS.user).fill(user);
            await login.locator(LOGIN_SELECTORS.password).focus();
            result.status = 'WAITING_MANUAL_LOGIN'; persist();
        } else {
            // The shared helper owns credential handling; passwords never enter evidence.
            const session = await createWorkflowLoginPageSession(browser, { baseUrl: base.href, environment: { ...process.env, DOC135_E2E_MODULE: moduleName }, moduleEnvironmentVariable: 'DOC135_E2E_MODULE', userEnvironmentVariable: 'DOC135_E2E_USER', passwordEnvironmentVariable: 'DOC135_E2E_PASSWORD', ignoreHTTPSErrors: base.hostname === 'localhost', waitForLoginReady: true });
            await attach(session.context);
        }
        result.stage = 'normal-menu'; persist();
        let frame;
        while (!frame) {
            try { frame = await openCabinetFromMenu(context); }
            catch (error) {
                result.status = 'PAUSED_BROWSER_OPEN'; result.errorType = error.name; result.stage = 'normal-menu';
                result.code = /^DOC135_[A-Z0-9_]+$/.test(error.code || '') ? error.code : 'DOC135_MENU_NAVIGATION_FAILED';
                result.locations = context.pages().map(page => new URL(page.url() || 'about:blank').pathname); persist();
                if (!manual || !browser.isConnected() || !context.pages().length) throw error;
                const control = path.join(output, 'control.json');
                for (;;) {
                    if (fs.existsSync(control)) { const action = JSON.parse(fs.readFileSync(control, 'utf8')).action; fs.unlinkSync(control); if (action === 'resume') break; if (action === 'close') throw error; }
                    if (!browser.isConnected() || !context.pages().length) throw error;
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }
        }
        phase = 'cabinet';
        const caseFile = path.resolve(__dirname, '../tests/support/doc135-cabinet-readonly.cjs');
        const run = async () => {
            result.status = 'RUNNING'; result.checks = []; delete result.code;
            result.pageErrors = 0; result.dialogs = 0; result.http.queries = 0; result.http.panelPosts = 0;
            result.attempts.push({ startedUtc: new Date().toISOString(), caseHash: hash(caseFile) }); persist();
            delete require.cache[require.resolve(caseFile)];
            await require(caseFile).run({ frame, context, result, output, cabinet, check, persist });
            check(!fatal && result.http.blocked === 0, 'DOC135_ONLY_ALLOWED_POSTS');
            check(result.pageErrors === 0 && result.dialogs === 0, 'DOC135_NO_PAGE_ERRORS_OR_DIALOGS');
            check(protectedFiles.every((file, i) => hash(path.join(root, file)) === protectedBefore[i]), 'DOC135_PROTECTED_FILES_UNCHANGED');
            result.status = 'PASS'; result.finishedUtc = new Date().toISOString(); persist();
        };
        for (;;) {
            try { await run(); break; }
            catch (error) {
                result.status = 'PAUSED_BROWSER_OPEN'; result.code = /^DOC135_[A-Z0-9_]+$/.test(error.code || '') ? error.code : 'DOC135_UI_STEP_FAILED'; persist();
                Object.assign(result.attempts.at(-1), { status: 'FAILED', code: result.code, stage: result.stage, pageErrors: result.pageErrors, dialogs: result.dialogs }); persist();
                if (!manual) throw error;
                // Resume only reloads this fixed test module, never arbitrary commands or app/session data.
                const control = path.join(output, 'control.json'); let resume = false;
                while (browser.isConnected() && context.pages().length) {
                    if (fs.existsSync(control)) {
                        let action; try { action = JSON.parse(fs.readFileSync(control, 'utf8')).action; } catch {}
                        fs.unlinkSync(control);
                        if (action === 'close') throw Object.assign(new Error('DOC135_OPERATOR_STOP'), { code: 'DOC135_OPERATOR_STOP' });
                        if (action === 'resume') { resume = true; break; }
                    }
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
                if (!resume) throw Object.assign(new Error('DOC135_BROWSER_CLOSED'), { code: 'DOC135_BROWSER_CLOSED' });
            }
        }
    } catch (error) {
        result.status = 'FAILED'; result.errorType = error.name; result.code = /^DOC135_[A-Z0-9_]+$/.test(error.code || '') ? error.code : 'DOC135_UI_STEP_FAILED'; result.finishedUtc = new Date().toISOString(); persist(); process.exitCode = 1;
    } finally { await context?.close().catch(() => {}); await browser.close().catch(() => {}); }
    console.log(JSON.stringify({ status: result.status, code: result.code, checks: result.checks.length, evidence: path.join(output, 'result.json') }));
}
module.exports = { panelRefresh, openCabinetFromMenu };
if (require.main === module) main().catch(() => { console.error('DOC135_RUNNER_FAILED'); process.exitCode = 1; });
