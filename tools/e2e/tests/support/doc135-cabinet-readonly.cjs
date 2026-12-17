'use strict';
const path = require('node:path');

async function reload(frame) {
    // A same-URL goto can be a fragment navigation; require a new server document.
    const [response] = await Promise.all([
        frame.waitForNavigation({ waitUntil: 'load' }),
        frame.evaluate(() => location.reload())
    ]);
    if (!response || response.status() !== 200) throw Object.assign(new Error('DOC135_RELOAD_NOT_HTTP'), { code: 'DOC135_RELOAD_NOT_HTTP' });
}

async function openQuery(frame, cabinet, check) {
    await frame.waitForFunction(name => Array.from(document.querySelectorAll('#DropDownList_gabinetes option')).some(option => option.textContent.trim().toUpperCase() === name.toUpperCase()), cabinet);
    const options = await frame.locator('#DropDownList_gabinetes option').evaluateAll((nodes, name) => nodes.filter(node => node.textContent.trim().toUpperCase() === name.toUpperCase()).map(node => node.value), cabinet);
    check(options.length === 1 && Number(options[0]) > 0, 'DOC135_ALLOWED_CABINET');
    await frame.locator('#DropDownList_gabinetes').selectOption(options[0]);
    await frame.locator('#btnSearhGabinete').click();
    await frame.locator('#consulta_gabinete.show').waitFor({ state: 'visible' });
    check((await frame.locator('#gabinet_title').textContent()).trim().toUpperCase() === cabinet.toUpperCase(), 'DOC135_EXPECTED_CABINET_OPEN');
}

async function query(frame, result, check, expected = 'ready') {
    const before = result.http.queries, posts = result.http.panelPosts;
    await frame.locator('#textBox_buequeda_general_gabinete').fill('510323');
    await frame.locator('#textBox_buequeda_general_gabinete').press('Enter');
    await frame.waitForFunction(() => {
        const state = window.DocuArchiGabineteApp.state;
        return state.criteria?.Termino === '510323' && ['ready', 'empty', 'error'].includes(state.phase);
    });
    const state = await frame.evaluate(() => ({ phase: DocuArchiGabineteApp.state.phase, rows: DocuArchiGabineteApp.state.rows.length, busy: document.getElementById('table_consulta_gabinete').getAttribute('aria-busy') }));
    check(expected === 'ready' ? ['ready', 'empty'].includes(state.phase) : state.phase === expected, 'DOC135_QUERY_' + expected.toUpperCase());
    check(result.http.queries - before === 1 && result.http.panelPosts === posts, 'DOC135_ENTER_SINGLE_QUERY_NO_POSTBACK');
    check(state.busy === 'false', 'DOC135_QUERY_RELEASED_BUSY');
    return state;
}

async function modalFocus(frame, check) {
    await frame.locator('#b_opcion_busqueda').click();
    await frame.locator('#modal_option_search_gabinete.show').waitFor({ state: 'visible' });
    await frame.waitForFunction(() => document.getElementById('modal_option_search_gabinete').contains(document.activeElement));
    check(true, 'DOC135_ADVANCED_FOCUS_INSIDE');
    await frame.locator('#Button_restore_gabinete').click();
    await frame.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
    await frame.locator('#modal_option_search_gabinete.show').waitFor({ state: 'hidden' });
    await frame.waitForFunction(() => document.getElementById('consulta_gabinete').contains(document.activeElement));
    check(await frame.locator('#consulta_gabinete').isVisible(), 'DOC135_CLOSE_ADVANCED_RETURNS_FOCUS');
}

async function partialPostbacks(frame, result, check) {
    await frame.evaluate(() => {
        window.__doc135Lifecycle = { initialize: 0, begin: 0, end: 0, load: 0, resize: 0, shown: 0, hidden: 0, errors: 0 };
        const record = window.__doc135Lifecycle;
        for (const [name, key] of [['auto_zise_docuarchi', 'resize'], ['posicion_update_pogres', 'shown'], ['progres_hiden', 'hidden']]) {
            const original = window[name];
            window[name] = function (...args) { record[key]++; return original.apply(this, args); };
        }
        const manager = Sys.WebForms.PageRequestManager.getInstance();
        manager.add_initializeRequest(() => record.initialize++);
        manager.add_beginRequest(() => record.begin++);
        manager.add_endRequest((sender, args) => { record.end++; if (args.get_error()) record.errors++; });
        Sys.Application.add_load(() => record.load++);
    });
    result.postbacks = [];
    for (let count = 1; count <= 10; count++) {
        await frame.locator('#textBox_buequeda_general_gabinete').focus();
        const transport = frame.page().waitForResponse(response => response.request().method() === 'POST' && response.url().split('?')[0] === frame.url().split('?')[0]);
        const shown = await frame.evaluate(() => {
            const manager = Sys.WebForms.PageRequestManager.getInstance();
            manager.beginAsyncPostBack(['UpdatePaneliframe_consulta_documento'], '', '', false);
            return getComputedStyle(document.getElementById('progres_bar')).display !== 'none';
        });
        check(shown, 'DOC135_PROGRESS_VISIBLE_DURING_REAL_POSTBACK');
        const response = await transport;
        const delta = await response.text();
        check(response.status() === 200 && /\|updatePanel\|UpdatePaneliframe_consulta_documento\|/.test(delta), 'DOC135_IIS_RETURNS_REAL_PANEL_DELTA');
        await frame.waitForFunction(number => window.__doc135Lifecycle.end === number && !Sys.WebForms.PageRequestManager.getInstance().get_isInAsyncPostBack(), count);
        const state = await frame.evaluate(() => ({ ...window.__doc135Lifecycle, progressHidden: getComputedStyle(document.getElementById('progres_bar')).display === 'none', retainedElement: elment_postbak === null, focus: document.activeElement?.id, phase: DocuArchiGabineteApp.state.phase }));
        check(state.initialize === count && state.begin === count && state.end === count && state.load === count && state.resize === count && state.shown === count && state.hidden === count && state.errors === 0, 'DOC135_ONE_LIFECYCLE_PER_REAL_POSTBACK');
        check(state.progressHidden && state.retainedElement && state.focus === 'textBox_buequeda_general_gabinete', 'DOC135_POSTBACK_RELEASES_PROGRESS_AND_PRESERVES_FOCUS');
        if ([1, 3, 10].includes(count)) result.postbacks.push({ count, ...state });
    }
    check(result.http.panelPosts === 10, 'DOC135_TEN_REAL_PANEL_POSTS');
    await query(frame, result, check);
}

async function run(options) {
    if (process.env.DOC135_E2E_ADVANCED_ONLY === '1') return runAdvanced(options);
    const { context, result, output, cabinet, check, persist } = options;
    let frame = options.frame;
    if (frame.isDetached() || frame.page().isClosed()) {
        frame = context.pages().flatMap(page => page.frames()).find(item => /\/Docuarchi\/WebFormDaPrincipal\.aspx$/i.test(new URL(item.url() || 'about:blank').pathname));
        if (!frame) frame = await require('../../scripts/run-doc135-consulta-gabinete.cjs').openCabinetFromMenu(context);
    }
    result.stage = 'startup'; persist();
    await frame.page().setViewportSize({ width: 1280, height: 900 });
    // A resumed attempt starts from real IIS again, avoiding stale observations or wrappers.
    if (result.attempts.length > 1) await reload(frame);
    await frame.waitForLoadState('load');
    const startup = await frame.evaluate(() => ({ ui: window.jQuery?.ui?.version, plugin: typeof window.jQuery?.fn?.bootstrapTable, ajax: !!window.Sys?.WebForms?.PageRequestManager?.getInstance(), general: Array.from(document.scripts).filter(script => /\/general_code_java\.js(?:\?|$)/.test(script.src)).length, legacy: Array.from(document.scripts).some(script => /jquery-ui-1\.8|jquery\.ui\.core\.js/.test(script.src)) }));
    result.startup = startup; persist();
    check(startup.ui === '1.12.1' && startup.plugin === 'function' && startup.ajax && startup.general === 1 && !startup.legacy, 'DOC135_REAL_STARTUP_NO_DUPLICATES');
    await openQuery(frame, cabinet, check);
    result.query = await query(frame, result, check);
    result.stage = 'focus'; persist();
    await modalFocus(frame, check);
    await query(frame, result, check);
    result.stage = 'real-postbacks'; persist();
    await partialPostbacks(frame, result, check);
    result.stage = 'visual-layout'; result.layouts = []; persist();
    for (const size of [{ width: 1280, height: 900 }, { width: 1024, height: 768 }, { width: 800, height: 600 }]) {
        await frame.page().setViewportSize(size);
        await frame.page().waitForTimeout(300);
        const layout = await frame.evaluate(() => {
            const modal = document.querySelector('#consulta_gabinete .modal-dialog').getBoundingClientRect();
            const content = document.getElementById('contenido_table_boot_migracion').getBoundingClientRect();
            return { width: Math.round(modal.width), height: Math.round(modal.height), contentWidth: Math.round(content.width), contentHeight: Math.round(content.height), innerWidth, innerHeight, focusVisible: !!document.activeElement?.getClientRects().length };
        });
        check(layout.width > 0 && layout.width <= layout.innerWidth + 2 && layout.contentHeight > 0 && layout.contentHeight <= layout.innerHeight, 'DOC135_RESPONSIVE_LAYOUT');
        result.layouts.push({ size, ...layout });
        await frame.locator('#consulta_gabinete').screenshot({ path: path.join(output, `layout-${size.width}.png`), mask: [frame.locator('#table_consulta_gabinete tbody'), frame.locator('datalist')] });
    }
    result.stage = 'missing-table-dependency'; persist();
    let aborted = 0;
    const network = await context.newCDPSession(frame.page());
    const tableRequests = new Set();
    network.on('Network.requestWillBeSent', event => { if (event.request.url.toLowerCase().includes('bootstrap-table')) tableRequests.add(event.requestId); });
    network.on('Network.loadingFailed', event => { if (tableRequests.has(event.requestId)) aborted++; });
    await network.send('Network.enable');
    await network.send('Network.setCacheDisabled', { cacheDisabled: true });
    await network.send('Network.setBlockedURLs', { urls: ['*bootstrap-table*'] });
    try {
        await reload(frame);
        result.dependencyFailure = { blockedScripts: aborted, pluginAbsent: await frame.evaluate(() => typeof jQuery.fn.bootstrapTable === 'undefined') }; persist();
        await openQuery(frame, cabinet, check);
        const failure = await query(frame, result, check, 'error');
        const state = await frame.evaluate(() => ({ pluginAbsent: typeof jQuery.fn.bootstrapTable === 'undefined', rows: DocuArchiGabineteApp.state.rows.length, message: document.getElementById('doc135_status').textContent, controlsDisabled: ['doc135_export_page', 'btn_dow_load_gabonete', 'Button_activa_elimina_registro_documento', 'Button_active_update_index_bacth'].every(id => document.getElementById(id).disabled) }));
        check(aborted >= 1 && state.pluginAbsent && failure.rows === 0 && state.rows === 0 && state.controlsDisabled, 'DOC135_MISSING_DEPENDENCY_LEAVES_NO_OPERABLE_ROWS');
        check(state.message === 'No fue posible cargar la tabla de resultados. Recargue la página.', 'DOC135_MISSING_DEPENDENCY_PUBLIC_MESSAGE');
        result.dependencyFailure = { blockedScripts: aborted, rows: state.rows, controlsDisabled: state.controlsDisabled };
        await frame.locator('#consulta_gabinete').screenshot({ path: path.join(output, 'dependencia-ausente.png'), mask: [frame.locator('#table_consulta_gabinete tbody'), frame.locator('datalist')] });
    } finally { await network.send('Network.setBlockedURLs', { urls: [] }); await network.detach(); }
    result.stage = 'dependency-recovery'; persist();
    await reload(frame);
    await openQuery(frame, cabinet, check); await query(frame, result, check);
    check(await frame.evaluate(() => typeof jQuery.fn.bootstrapTable === 'function'), 'DOC135_RELOAD_RESTORES_DEPENDENCY');
    result.stage = 'repeat-normal-menu'; persist();
    const home = context.pages().find(page => /\/Defaul\/WebFormInicioDocuarchiGestion\.aspx$/i.test(new URL(page.url()).pathname));
    check(!!home, 'DOC135_HOME_SESSION_RETAINED');
    for (const page of context.pages()) if (page !== home && page.frames().some(item => /\/Docuarchi\/WebFormDaPrincipal\.aspx$/i.test(new URL(item.url() || 'about:blank').pathname))) await page.close();
    const child = home.locator('[id="WF-CD-05"] > a');
    if (await child.isVisible()) { await home.locator('[id="WF-WF-01"] > a').click(); await child.waitFor({ state: 'hidden' }); }
    const reopened = await require('../../scripts/run-doc135-consulta-gabinete.cjs').openCabinetFromMenu(context, 45000);
    await reopened.waitForLoadState('load');
    await openQuery(reopened, cabinet, check); await query(reopened, result, check);
    check(true, 'DOC135_COLLAPSED_MENU_REOPENED_AUTOMATICALLY');
    result.stage = 'complete'; persist();
}
module.exports = { run, openQuery, query, modalFocus, partialPostbacks };

async function runAdvanced(options) {
    const { frame, result, output, cabinet, check, persist } = options;
    result.stage = 'advanced-startup'; persist(); if (result.attempts.length > 1) await reload(frame); await frame.waitForLoadState('load');
    await openQuery(frame, cabinet, check); await query(frame, result, check);
    const sample = await frame.evaluate(() => {
        const rows = DocuArchiGabineteApp.state.rows;
        const read = (row, name) => String(Object.entries(row).find(([key]) => key.toUpperCase() === name)?.[1] || '');
        return { matricula: rows.map(row => read(row, 'MATRICULA')).find(value => value.length >= 4), razon: rows.map(row => read(row, 'RAZONSOCIAL')).find(value => value.length >= 4) };
    });
    check(!!sample.matricula && !!sample.razon, 'DOC135_ADVANCED_EXISTING_READONLY_SAMPLE');
    const open = async () => {
        await frame.evaluate(() => { window.__doc135AdvancedShown = false; $('#modal_option_search_gabinete').one('shown.bs.modal.doc135E2E', () => { window.__doc135AdvancedShown = true; }); });
        await frame.locator('#b_opcion_busqueda').click(); await frame.waitForFunction(() => window.__doc135AdvancedShown === true);
    };
    const primary = name => frame.locator('#modal_option_search_gabinete input[atrib_campo_n="' + name + '"]:not([atrib_campo_beetwen])');
    const operator = async (input, value) => { const id = await input.getAttribute('id'); await frame.locator('[id="' + id + '_operator"]').selectOption(value); };
    const suggestions = async input => {
        const id = await input.getAttribute('id');
        await frame.waitForFunction(name => { const field = document.getElementById(name); const hint = document.getElementById(name + '_doc135_hint'); return field.getAttribute('aria-expanded') === 'true' || hint?.textContent.includes('Sin coincidencias') || hint?.textContent.includes('No fue posible'); }, id);
        return frame.locator('[id="' + id + '_doc135_suggestions"] [role=option]');
    };
    result.stage = 'advanced-autocomplete'; persist(); await open();
    const number = primary('MATRICULA'); check(await number.getAttribute('type') === 'text', 'DOC135_ADVANCED_IDENTIFIER_WITHOUT_NUMBER_SPINNER');
    const before = result.http.queries; await number.fill(sample.matricula.slice(0, 4));
    const numericOptions = await suggestions(number), numericCount = await numericOptions.count();
    check(numericCount > 0 && numericCount <= 15, 'DOC135_ADVANCED_REAL_MATRICULA_SUGGESTIONS');
    await number.press('ArrowDown'); await number.press('Enter');
    check((await number.inputValue()).length >= 4 && result.http.queries === before, 'DOC135_ADVANCED_ENTER_SELECTS_WITHOUT_QUERY_OR_POSTBACK');
    const nit = primary('NITCEDULA'); await nit.fill('9004');
    const nitOptions = await suggestions(nit), nitCount = await nitOptions.count();
    if (nitCount) {
        await nitOptions.first().click(); check((await nit.inputValue()).includes('9004'), 'DOC135_ADVANCED_REAL_NIT_MOUSE_SELECTION');
    } else {
        const id = await nit.getAttribute('id'); check((await frame.locator('[id="' + id + '_doc135_hint"]').textContent()).includes('Sin coincidencias'), 'DOC135_ADVANCED_NIT_EMPTY_VISIBLE_WITHOUT_INVENTING_DATA');
    }
    result.advanced = { numericSuggestions: numericCount, nitSuggestions: nitCount, nitOutcome: nitCount ? 'selected' : 'empty-existing-prefix', fieldCount: await frame.locator('.doc135-filter-card').count() }; persist();
    await frame.locator('#Button_restore_gabinete').click();
    check(await number.inputValue() === '' && await nit.inputValue() === '', 'DOC135_ADVANCED_REAL_CLEAR_FILTERS');
    result.stage = 'advanced-contains'; persist();
    const name = primary('RAZONSOCIAL'); await operator(name, 'Contiene'); await name.fill(sample.razon.split(/\s+/)[0]);
    await frame.locator('#Button_search_gabinete').click();
    await frame.waitForFunction(() => DocuArchiGabineteApp.state.criteria?.TipoConsulta === 'Avanzada' && ['ready', 'empty', 'error'].includes(DocuArchiGabineteApp.state.phase));
    check(await frame.evaluate(() => DocuArchiGabineteApp.state.phase === 'ready' && DocuArchiGabineteApp.state.rows.length > 0 && DocuArchiGabineteApp.state.criteria.Filtros.some(field => field.Operador === 'Contiene')), 'DOC135_ADVANCED_CONTAINS_REAL_IIS_SQL');
    result.advanced.containsRows = await frame.evaluate(() => DocuArchiGabineteApp.state.rows.length);
    await open(); await frame.locator('#Button_restore_gabinete').click(); await operator(number, 'Rango');
    const numberId = await number.getAttribute('id'); const upper = frame.locator('[id="' + numberId + '_par"]');
    check(await upper.isVisible(), 'DOC135_ADVANCED_RANGE_SHOWN_ONLY_ON_DEMAND');
    await number.fill(sample.matricula); await upper.fill(sample.matricula); await frame.locator('#Button_search_gabinete').click();
    await frame.waitForFunction(() => DocuArchiGabineteApp.state.criteria?.Filtros.some(field => field.Operador === 'Rango') && ['ready', 'empty', 'error'].includes(DocuArchiGabineteApp.state.phase));
    check(await frame.evaluate(() => DocuArchiGabineteApp.state.phase === 'ready' && DocuArchiGabineteApp.state.rows.length > 0), 'DOC135_ADVANCED_RANGE_REAL_IIS_SQL');
    result.advanced.rangeRows = await frame.evaluate(() => DocuArchiGabineteApp.state.rows.length);
    await open(); await frame.locator('#Button_restore_gabinete').click();
    check(!await upper.isVisible(), 'DOC135_ADVANCED_CLEAR_REMOVES_UPPER_BOUND');
    result.advanced.layouts = [];
    for (const viewport of [{ width: 1280, height: 900 }, { width: 600, height: 800 }]) {
        await frame.page().setViewportSize(viewport); await frame.page().waitForTimeout(250);
        const layout = await frame.locator('.doc135-advanced-grid').evaluate(element => ({ columns: getComputedStyle(element).gridTemplateColumns.split(' ').length, width: Math.round(element.getBoundingClientRect().width) }));
        check(layout.columns === (viewport.width < 768 ? 1 : 2) && layout.width > 0, 'DOC135_ADVANCED_REAL_RESPONSIVE_GRID'); result.advanced.layouts.push({ viewport, ...layout });
    }
    result.stage = 'complete'; persist();
}
