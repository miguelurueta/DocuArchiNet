'use strict';
const path = require('node:path');

function isSuggestionRequest(request, serviceRoot) {
    if (request.method !== 'POST') return false;
    const target = new URL(request.url), root = new URL(serviceRoot);
    const legacy = target.origin === root.origin && target.pathname.toLowerCase() === (root.pathname + 'WebServiceDocuarchi.asmx/ServiceAutoCompleteGabinetePaginado').toLowerCase() && !target.search;
    const modern = require('../../scripts/run-doc135-consulta-gabinete.cjs').cabinetReadAllowed(request, serviceRoot) && target.searchParams.get('operation') === 'suggestions';
    return legacy || modern;
}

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
    // The fixed sample is a matricula; Exacto requires an explicit field.
    if (!await frame.locator('#doc135_search_field').inputValue()) await frame.locator('#doc135_search_field').selectOption('MATRICULA');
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
    if (process.env.DOC135_E2E_CORRECTIONS === '1') {
        if (process.env.DOC135_E2E_READ_ACTIONS !== '1') throw Object.assign(new Error('DOC135_CORRECTIONS_SCOPE_REQUIRED'),{code:'DOC135_CORRECTIONS_SCOPE_REQUIRED'});
        return require('./doc135-cabinet-corrections.cjs').run(options);
    }
    if (process.env.DOC135_E2E_RESPONSIVE_ACCEPTANCE === '1') {
        if (process.env.DOC135_E2E_READ_ACTIONS !== '1') throw Object.assign(new Error('DOC135_RESPONSIVE_SCOPE_REQUIRED'),{code:'DOC135_RESPONSIVE_SCOPE_REQUIRED'});
        return runViewportAcceptance(options);
    }
    if (process.env.DOC135_E2E_ADVANCED_ACCEPTANCE === '1') {
        if (process.env.DOC135_E2E_READ_ACTIONS !== '1') throw Object.assign(new Error('DOC135_ADVANCED_SCOPE_REQUIRED'),{code:'DOC135_ADVANCED_SCOPE_REQUIRED'});
        return runAdvancedAcceptance(options);
    }
    if (process.env.DOC135_E2E_READ_ACTIONS === '1') {
        await runReadActions(options);
        if (process.env.DOC135_E2E_CHILD_VIEWS === '1') {
            try { await runChildViewAcceptance(options); }
            catch (error) {
                options.result.childViewFailure = { kind: /TypeError|ReferenceError|SyntaxError|TimeoutError/.exec(error.message || '')?.[0] || error.name, callsite: /doc135-cabinet-readonly\.cjs:(\d+):(\d+)/.exec(error.stack || '')?.slice(1).map(Number) || [] };
                options.persist(); throw error;
            }
        }
        return;
    }
    if (process.env.DOC135_E2E_RESPONSIVE_ONLY === '1') return runResponsive(options);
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
async function assertVersionReadState(frame, check) {
    await frame.waitForFunction(() => ['ready','empty','error'].includes(document.getElementById('modal_version_document')?.dataset.doc135VersionPhase), null, { timeout: 35000 });
    const presentation = await frame.evaluate(() => {
        const modal = document.getElementById('modal_version_document'), status = document.getElementById('doc135_versions_status');
        return {phase:modal.dataset.doc135VersionPhase,busy:modal.getAttribute('aria-busy'),message:status.textContent,role:status.getAttribute('role'),count:jQuery('#tabl_lista_version_documento').bootstrapTable('getData').length};
    });
    check(['ready','empty'].includes(presentation.phase), 'DOC135_VERSIONS_READ_COMPLETED_WITHOUT_ERROR');
    check(presentation.busy === 'false' && presentation.role === 'status' && !!presentation.message, 'DOC135_VERSIONS_READ_STATUS_ACCESSIBLE');
    check(presentation.phase === (presentation.count ? 'ready' : 'empty'), 'DOC135_VERSIONS_PHASE_MATCHES_REAL_ROWS');
    if (presentation.phase === 'empty') check(!await frame.locator('#content_view_version_documento').isVisible(), 'DOC135_VERSIONS_EMPTY_HIDES_BLANK_VIEWER');
    return {phase:presentation.phase,count:presentation.count};
}

async function assertDatePresentation(frame, check) {
    const sample = await frame.evaluate(() => {
        const state = DocuArchiGabineteApp.state, row = state.rows[0];
        if (!row) return {count:0};
        const values = state.dates?.[String(row.ID)] || {};
        const entries = state.columns.filter(c => c.visible && c.viisble_sql === 1 && values[c.field]).map(c => {
            const date = values[c.field], text = date.Valor == null ? 'Sin dato' : date.Valor === '' ? 'Fecha no válida' : date.Valor.slice(0,10).split('-').reverse().join('/') + (date.Tipo === 'date' ? '' : ' ' + date.Valor.slice(11));
            return {title:c.title || c.field,text};
        });
        return {count:entries.length,entries,raw:JSON.stringify(state.rows),listMatches:entries.every(d => document.getElementById('table_consulta_gabinete').textContent.includes(d.text))};
    });
    if (!sample.count) return {state:'NOT_APPLICABLE',fields:0};
    check(sample.listMatches, 'DOC135_DATES_LIST_MATCHES_TYPED_CALENDAR');
    await frame.locator('#table_consulta_gabinete .active_view_detail_row').first().click();
    await frame.locator('#doc135_detail').waitFor({state:'visible'});await frame.waitForTimeout(350);
    check(await frame.evaluate(entries => entries.every(d => Array.from(document.querySelectorAll('#doc135_detail tbody tr')).some(tr => tr.querySelector('th').textContent === d.title && tr.querySelector('td').textContent === d.text)), sample.entries), 'DOC135_DATES_DETAIL_MATCHES_TYPED_CALENDAR');
    await frame.locator('#doc135_detail [data-dismiss]').first().click();await frame.locator('#doc135_detail').waitFor({state:'hidden'});
    check(await frame.evaluate(raw => JSON.stringify(DocuArchiGabineteApp.state.rows) === raw, sample.raw), 'DOC135_DATES_RAW_ROWS_PRESERVED');
    return {state:'PASS',fields:sample.count};
}

module.exports = { assertDatePresentation, assertVersionReadState, run, openQuery, query, modalFocus, partialPostbacks, isSuggestionRequest };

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

async function runResponsive(options) {
    await runAdvanced(options);
    const {frame,result,check,persist,output}=options;
    result.stage='responsive-list';persist();
    await frame.page().setViewportSize({width:1280,height:900});
    await frame.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
    await frame.locator('#modal_option_search_gabinete.show').waitFor({state:'hidden'});
    const response=await query(frame,result,check);
    check(response.phase==='ready'&&response.rows>0,'DOC135_RESPONSIVE_REAL_ROWS_REQUIRED');
    check(await frame.evaluate(()=>jQuery.fn.bootstrapTable.Constructor.VERSION==='1.23.1'),'DOC135_RESPONSIVE_ACTUAL_TABLE_VERSION');
    result.responsive={browserVersion:frame.page().context().browser().version(),layouts:[],detailCycles:0};persist();
    const before=result.http.queries;
    await frame.locator('#table_consulta_gabinete tbody input[type="checkbox"]').first().check();
    check(await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length===1),'DOC135_RESPONSIVE_REAL_SINGLE_SELECTION');
    for(const viewport of [{width:1280,height:900},{width:1024,height:768},{width:680,height:800},{width:390,height:844},{width:320,height:568}]){
        await frame.page().setViewportSize(viewport);
        await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===(innerWidth<=680));
        const layout=await frame.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,cards:jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView,selected:DocuArchiGabineteApp.table.selectedRows().length}));
        check(layout.scrollWidth<=layout.width+1,'DOC135_RESPONSIVE_NO_HORIZONTAL_PAGE_OVERFLOW');
        check(layout.selected===1&&result.http.queries===before,'DOC135_RESPONSIVE_RESIZE_PRESERVES_SELECTION_WITHOUT_QUERY');
        result.responsive.layouts.push({viewport,...layout});persist();
        await frame.locator('#consulta_gabinete').screenshot({path:path.join(output,'responsive-'+viewport.width+'.png'),mask:[frame.locator('#table_consulta_gabinete tbody'),frame.locator('#textBox_buequeda_general_gabinete')]});
    }
    await frame.page().setViewportSize({width:1280,height:900});
    await frame.waitForFunction(()=>!jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
    await frame.locator('#doc135_clear_selection').click();
    check(await frame.locator('#Button_activa_elimina_registro_documento').isDisabled(),'DOC135_RESPONSIVE_BATCH_DISABLED_WITHOUT_SELECTION');
    await frame.page().setViewportSize({width:390,height:844});
    await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
    await frame.locator('#doc135_select_page').check();
    check(await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length===DocuArchiGabineteApp.state.rows.length),'DOC135_RESPONSIVE_MOBILE_SELECT_PAGE');
    await frame.locator('#doc135_clear_selection').click();
    check(!await frame.locator('#doc135_select_page').isChecked(),'DOC135_RESPONSIVE_MOBILE_CLEAR_SELECTION');
    await frame.page().setViewportSize({width:1280,height:900});
    const clickQueries=result.http.queries,clickPosts=result.http.panelPosts;
    await frame.locator('#BtnsearchgabineteGeneral').click();
    await frame.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready'&&!document.getElementById('BtnsearchgabineteGeneral').disabled);
    check(result.http.queries===clickQueries+1&&result.http.panelPosts===clickPosts,'DOC135_RESPONSIVE_SEARCH_BUTTON_SINGLE_QUERY');
    result.stage='responsive-detail';persist();
    const opener=frame.locator('#table_consulta_gabinete .active_view_detail_row').first();
    for(let cycle=0;cycle<10;cycle++){
        const requests=result.http.queries;
        await opener.click();
        await frame.waitForFunction(()=>document.querySelector('#doc135_detail .modal-header button')===document.activeElement);
        const pointer = async () => frame.locator('#doc135_detail .modal-header button').evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {ok:hit===el||el.contains(hit),box:{x:b.x,y:b.y,width:b.width,height:b.height},viewport:{width:innerWidth,height:innerHeight},hitTag:hit?.tagName,hitModal:hit?.closest('.modal')?.id,hitClass:typeof hit?.className==='string'?hit.className:null,transitioning:jQuery('#doc135_detail').data('bs.modal')?._isTransitioning};});
        const hit = await pointer();
        if (!hit.ok) { result.detailPointerFailure={cycle,immediate:hit}; await frame.page().waitForTimeout(350); result.detailPointerFailure.afterSettle=await pointer(); persist(); }
        check(hit.ok, 'DOC135_RESPONSIVE_DETAIL_CLOSE_RECEIVES_POINTER');
        if(cycle===0)await frame.locator('#doc135_detail').screenshot({path:path.join(output,'detail-desktop.png'),mask:[frame.locator('#doc135_detail tbody'),frame.locator('[data-doc135-detail-title]'),frame.locator('#table_consulta_gabinete tbody'),frame.locator('#doc135_criteria_value'),frame.locator('#textBox_buequeda_general_gabinete')]});
        if(cycle%3===0)await frame.locator('#doc135_detail .modal-header [data-dismiss]').click();else if(cycle%3===1)await frame.locator('#doc135_detail .modal-footer [data-dismiss]').click();else await frame.page().keyboard.press('Escape');
        await frame.locator('#doc135_detail.show').waitFor({state:'hidden'});
        await frame.waitForFunction(()=>document.activeElement?.classList.contains('active_view_detail_row'));
        check(await frame.locator('#consulta_gabinete').isVisible()&&requests===result.http.queries,'DOC135_RESPONSIVE_DETAIL_CLOSE_RESTORES_QUERY_WITHOUT_HTTP');
        result.responsive.detailCycles++;persist();
    }
    await frame.page().setViewportSize({width:390,height:844});
    await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
    await opener.click();await frame.waitForFunction(()=>document.querySelector('#doc135_detail .modal-header button')===document.activeElement);
    await frame.locator('#doc135_detail').screenshot({path:path.join(output,'detail-mobile.png'),mask:[frame.locator('#doc135_detail tbody'),frame.locator('[data-doc135-detail-title]'),frame.locator('#table_consulta_gabinete tbody'),frame.locator('#doc135_criteria_value'),frame.locator('#textBox_buequeda_general_gabinete')]});
    await frame.locator('#doc135_detail .modal-footer [data-dismiss]').click();await frame.locator('#doc135_detail.show').waitFor({state:'hidden'});
    await frame.locator('#table_consulta_gabinete .doc135-more').last().click();
    check(await frame.locator('#consulta_gabinete > .doc135-row-menu .active_view_version').isVisible(),'DOC135_RESPONSIVE_ROW_MENU_ACCESSIBLE');
    await frame.page().keyboard.press('Escape');
    check(await frame.locator('#consulta_gabinete > .doc135-row-menu').count()===0,'DOC135_RESPONSIVE_ROW_MENU_ESCAPE_CLEANUP');
    await frame.locator('#doc135_export_options').click();
    check(await frame.locator('#doc135_export_page').isVisible()&&await frame.locator('#btn_dow_load_gabonete').isVisible(),'DOC135_RESPONSIVE_EXPORT_SCOPES_VISIBLE_NO_DOWNLOAD');
    await frame.page().keyboard.press('Escape');
    await frame.page().setViewportSize({width:1280,height:900});
    check(result.pageErrors===0&&result.dialogs===0&&result.http.blocked===0,'DOC135_RESPONSIVE_NO_JS_DIALOG_OR_BLOCKED_WRITES');
    result.stage='complete';persist();
}

async function runReadActions(options) {
    const {frame,result,check,persist,output}=options;
    const masks=()=>['#table_consulta_gabinete tbody','#doc135_criteria_value','#textBox_buequeda_general_gabinete','#doc135_detail tbody','[data-doc135-detail-title]','#Iframe_visor_migracion_documento','#h_title_gabinete_image_migracion','#tabl_lista_version_documento tbody','#Iframe_document_visor_version','#h_title_gabinete_image','#div_actualiza_indice_batch_gabiente_001'].map(selector=>frame.locator(selector));
    result.stage='read-actions-startup';persist();
    await reload(frame);await openQuery(frame,options.cabinet,check);await query(frame,result,check);
    check(await frame.evaluate(()=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.rows.length>0),'DOC135_READ_ACTIONS_REAL_ROWS');
    const sample=await frame.evaluate(()=>{const row=DocuArchiGabineteApp.state.rows[0];return {matricula:String(row.MATRICULA||'')};});
    result.readAcceptance={general:[],viewer:false,versions:false,indexCancel:false,readOnly:true};persist();
    const search=async(field,mode,term)=>{
        const before=result.http.queries,posts=result.http.panelPosts;
        await frame.locator('#doc135_search_field').selectOption(field);
        await frame.locator('#doc135_search_mode').selectOption(mode);
        await frame.locator('#textBox_buequeda_general_gabinete').fill(term);
        await frame.locator('#textBox_buequeda_general_gabinete').press('Enter');
        await frame.waitForFunction(()=>['ready','empty','error'].includes(DocuArchiGabineteApp.state.phase));
        check(result.http.queries===before+1&&result.http.panelPosts===posts,'DOC135_READ_GENERAL_SINGLE_QUERY');
        return frame.evaluate(()=>({phase:DocuArchiGabineteApp.state.phase,rows:DocuArchiGabineteApp.state.rows.length}));
    };
    result.stage='read-general-modes';persist();
    for(const mode of ['Exacto','Prefijo','Contiene']){
        const term=mode==='Prefijo'?sample.matricula.slice(0,4):sample.matricula;
        const state=await search('MATRICULA',mode,term);
        check(state.phase==='ready'&&state.rows>0,'DOC135_READ_GENERAL_MODE_REAL_RESULTS');
        const consistent=await frame.evaluate(({mode,term})=>DocuArchiGabineteApp.state.rows.every(row=>{const value=String(row.MATRICULA);return mode==='Exacto'?value===term:mode==='Prefijo'?value.startsWith(term):value.includes(term);}),{mode,term});
        check(consistent,'DOC135_READ_GENERAL_MODE_MATCHES_DISPLAYED_ROWS');
        result.readAcceptance.general.push({mode,rows:state.rows});persist();
    }
    for(const term of ['A','000','DOES_NOT_EXIST_DOC135_20261217','Z'.repeat(256),"O'BRIEN","ÁRBOL_%"]){
        const state=await search('', 'Contiene',term);
        check(['ready','empty'].includes(state.phase),'DOC135_READ_GENERAL_LITERAL_AND_LENGTH_ACCEPTED');
        result.readAcceptance.general.push({kind:term.length===256?'maximum-length':term.length<4?'short-term':'literal-or-empty',length:term.length,phase:state.phase,rows:state.rows});persist();
    }
    result.stage='read-pagination-selection';persist();
    await search('','Contiene','A');
    const firstIds=await frame.evaluate(()=>DocuArchiGabineteApp.state.rows.map(row=>row.ID));
    check(firstIds.length===50&&!await frame.locator('#doc135_next').isDisabled(),'DOC135_READ_REAL_FIRST_PAGE_50_WITH_NEXT');
    const navigate=async(selector,page)=>{
        const before=result.http.queries;
        await frame.locator(selector).click();
        await frame.waitForFunction(page=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.page===page,page);
        check(result.http.queries===before+1,'DOC135_READ_PAGE_ONE_QUERY');
    };
    await frame.page().setViewportSize({width:390,height:844});
    await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
    await frame.locator('#doc135_select_page').check();
    check(await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length===50),'DOC135_READ_SELECT_ALL_FIRST_PAGE');
    await navigate('#doc135_next',1);
    check(await frame.evaluate(ids=>DocuArchiGabineteApp.state.rows.every(row=>!ids.includes(row.ID)),firstIds),'DOC135_READ_PAGES_DO_NOT_REPEAT_IDS');
    check(await frame.locator('#Button_active_update_index_bacth').isDisabled()&&await frame.locator('#Button_activa_elimina_registro_documento').isDisabled(),'DOC135_READ_PAGE_CHANGE_CLEARS_ACTION_SELECTION');
    await navigate('#doc135_previous',0);
    check(await frame.evaluate(ids=>JSON.stringify(ids)===JSON.stringify(DocuArchiGabineteApp.state.rows.map(row=>row.ID)),firstIds),'DOC135_READ_PREVIOUS_RESTORES_FIRST_PAGE');
    await navigate('#doc135_next',1);await navigate('#doc135_first',0);
    await frame.locator('#doc135_page_size').selectOption('100');
    await frame.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.criteria.TamanoPagina===100);
    check(await frame.evaluate(()=>DocuArchiGabineteApp.state.rows.length===100&&DocuArchiGabineteApp.state.page===0),'DOC135_READ_PAGE_SIZE_100_RESTARTS');
    await frame.locator('#doc135_select_page').check();
    const resizeBefore=result.http.queries;
    for(const width of [320,360,390,600,680,768,800,1024,1280,1440]){
        await frame.page().setViewportSize({width,height:900});
        await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===(innerWidth<=680));
        check(await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length===100&&document.documentElement.scrollWidth<=innerWidth+1),'DOC135_READ_RESIZE_100_ROWS_PRESERVES_SELECTION_AND_FITS');
    }
    check(result.http.queries===resizeBefore,'DOC135_READ_TEN_RESIZES_WITHOUT_QUERY');
    await frame.page().setViewportSize({width:390,height:844});
    await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
    for(const direction of ['DESC','ASC']){
        await frame.locator('#doc135_mobile_direction').selectOption(direction);
        await frame.waitForFunction(direction=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.criteria.Orden.Direccion===direction,direction);
        check(await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length===0&&DocuArchiGabineteApp.state.page===0),'DOC135_READ_MOBILE_SORT_CLEARS_SELECTION_AND_CURSOR');
    }
    await frame.page().setViewportSize({width:1280,height:900});
    await frame.locator('#doc135_page_size').selectOption('50');
    await frame.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.criteria.TamanoPagina===50);
    result.readAcceptance.pagination={firstPage:50,secondPage:true,pageSize100:true,resizeCount:10,mobileSort:true};persist();

    const empty=await search('','Contiene','');
    check(empty.phase==='error'&&empty.rows===0,'DOC135_READ_EMPTY_TERM_REJECTED_WITHOUT_STALE_ROWS');
    await search('MATRICULA','Contiene',sample.matricula);
    result.stage='read-detail-sanitized';persist();
    await frame.locator('#table_consulta_gabinete .active_view_detail_row').first().click();
    await frame.locator('#doc135_detail.show').waitFor({state:'visible'});
    await frame.locator('#doc135_detail').screenshot({path:path.join(output,'detail-desktop-masked.png'),mask:masks()});
    await frame.locator('#doc135_detail .modal-footer [data-dismiss]').click();
    await frame.locator('#doc135_detail.show').waitFor({state:'hidden'});
    result.stage='read-viewer';persist();
    const retained=await frame.evaluate(()=>DocuArchiGabineteApp.state.rows[0].ID);
    await frame.locator('#table_consulta_gabinete .active_view_document').first().click();
    await frame.locator('#modal_visor_migracion_documento.show').waitFor({state:'visible'});
    const viewer=await frame.evaluate(id=>({current:DocuArchiGabineteApp.state.rows[0].ID===id,source:document.getElementById('Iframe_visor_migracion_documento').getAttribute('src')||''}),retained);
    check(viewer.current&&viewer.source.length>0&&viewer.source!=='about:blank','DOC135_READ_VIEWER_CURRENT_ROW_AND_REAL_URL');
    await frame.locator('#modal_visor_migracion_documento').screenshot({path:path.join(output,'viewer-masked.png'),mask:masks()});
    await frame.locator('#modal_visor_migracion_documento [data-dismiss]').first().click();
    await frame.locator('#modal_visor_migracion_documento.show').waitFor({state:'hidden'});
    check(await frame.locator('#consulta_gabinete').isVisible(),'DOC135_READ_VIEWER_CLOSE_RETURNS_TO_LIST');
    result.readAcceptance.viewer=true;persist();
    result.readAcceptance.dates=await assertDatePresentation(frame,check);persist();
    result.stage='read-versions';persist();
    await frame.locator('#table_consulta_gabinete .doc135-more').first().click();
    await frame.locator('#consulta_gabinete > .doc135-row-menu .active_view_version').click();
    await frame.locator('#modal_version_document.show').waitFor({state:'visible'});
    result.readAcceptance.versionState=await assertVersionReadState(frame,check);
    check(await frame.evaluate(id=>Number(_JSVesrionDocumento.settings.IdImagen)===Number(id),retained),'DOC135_READ_VERSIONS_CURRENT_DOCUMENT');
    await frame.locator('#modal_version_document').screenshot({path:path.join(output,'versions-masked.png'),mask:masks()});
    await frame.locator('#modal_version_document [data-dismiss]').first().click();
    await frame.locator('#modal_version_document.show').waitFor({state:'hidden'});
    check(await frame.locator('#consulta_gabinete').isVisible(),'DOC135_READ_VERSIONS_CLOSE_RETURNS_TO_LIST');
    result.readAcceptance.versions=true;persist();
    result.stage='read-index-cancel';persist();
    await frame.locator('#table_consulta_gabinete .doc135-more').first().click();
    await frame.locator('#consulta_gabinete > .doc135-row-menu .active_indice_documento').click();
    await frame.locator('#modal_actualiza_indice_batch_gabinete_001.show').waitFor({state:'visible'});
    check(await frame.locator('#div_actualiza_indice_batch_gabiente_001 input,#div_actualiza_indice_batch_gabiente_001 select,#div_actualiza_indice_batch_gabiente_001 textarea').count()>0,'DOC135_READ_INDEX_FORM_REAL_FIELDS');
    await frame.locator('#modal_actualiza_indice_batch_gabinete_001').screenshot({path:path.join(output,'index-cancel-masked.png'),mask:masks()});
    await frame.locator('#modal_actualiza_indice_batch_gabinete_001 [data-dismiss]').first().click();
    await frame.locator('#modal_actualiza_indice_batch_gabinete_001.show').waitFor({state:'hidden'});
    check(await frame.locator('#consulta_gabinete').isVisible(),'DOC135_READ_INDEX_CANCEL_RETURNS_TO_LIST');
    result.readAcceptance.indexCancel=true;persist();
    await frame.page().setViewportSize({width:390,height:844});
    await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
    await frame.locator('#table_consulta_gabinete .active_view_document').first().click();
    await frame.locator('#modal_visor_migracion_documento.show').waitFor({state:'visible'});
    await frame.locator('#modal_visor_migracion_documento [data-dismiss]').first().click();
    await frame.locator('#modal_visor_migracion_documento.show').waitFor({state:'hidden'});
    check(await frame.locator('#consulta_gabinete').isVisible(),'DOC135_READ_MOBILE_VIEWER_REOPEN');
    await frame.locator('#table_consulta_gabinete .active_view_detail_row').first().click();
    await frame.locator('#doc135_detail.show').waitFor({state:'visible'});
    await frame.locator('#doc135_detail').screenshot({path:path.join(output,'detail-mobile-masked.png'),mask:masks()});
    await frame.locator('#doc135_detail .modal-footer [data-dismiss]').click();
    await frame.locator('#doc135_detail.show').waitFor({state:'hidden'});
    check(result.http.blocked===0&&result.pageErrors===0&&result.dialogs===0,'DOC135_READ_ACTIONS_NO_WRITE_OR_JS_ERROR');
    result.stage='complete';persist();
}

async function runChildViewAcceptance(options) {
    const {frame,result,check,persist}=options;
    if (result.childViewFailure) { result.previousChildViewFailure = result.childViewFailure; delete result.childViewFailure; }
    result.childViews={viewerCycles:0,versionCycles:0,indexCancelCycles:0,readOnly:true};
    const closed=async(id,opener)=>{
        await frame.waitForFunction(id=>{const modal=jQuery('#'+id).data('bs.modal');return modal?._isShown&&!modal._isTransitioning;},id);
        await frame.locator('#'+id+' [data-dismiss]').first().click();
        await frame.locator('#'+id).waitFor({state:'hidden'});
        check(await frame.evaluate(()=>document.body.classList.contains('modal-open')),'DOC135_CHILD_CLOSE_PRESERVES_PARENT_SCROLL');
        check(await opener.evaluate(el=>el===document.activeElement),'DOC135_CHILD_CLOSE_RETURNS_TO_VISIBLE_ROW_CONTROL');
        check(await frame.locator('#consulta_gabinete').isVisible(),'DOC135_CHILD_QUERY_REMAINS_OPERABLE');
    };
    for(const [index,width] of [1280,390,1280].entries()){
        await frame.page().setViewportSize({width,height:900});
        await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===(innerWidth<=680));
        result.stage='child-viewer-'+index;persist();
        const retained=await frame.evaluate(()=>DocuArchiGabineteApp.state.rows[0].ID);
        const view=frame.locator('#table_consulta_gabinete .active_view_document').first();
        check(await view.evaluate(el=>{
            const row=DocuArchiGabineteApp.state.rows[0];
            const resolved=parseInt(row.ESTADO_FIRMA_DIGITAL)===1?'fa-file-certificate':TableAgregaIconoAwesonGabinete(row.DBT);
            const icon=typeof resolved==='string'&&/^[a-zA-Z0-9_ -]+$/.test(resolved)?resolved:'fa-file';
            const rendered=el.querySelector('i,svg');
            return !!rendered&&icon.split(/\s+/).filter(Boolean).every(token=>rendered.classList.contains(token));
        }),'DOC135_CHILD_VIEWER_ICON_MATCHES_CURRENT_TYPE_AND_SIGNATURE');
        const before=result.http.readActions;
        await view.click();await frame.locator('#modal_visor_migracion_documento').waitFor({state:'visible'});
        check(await frame.evaluate(id=>{
            const source=document.getElementById('Iframe_visor_migracion_documento').getAttribute('src');
            return DocuArchiGabineteApp.state.rows[0].ID===id&&source&&source!=='about:blank';
        },retained),'DOC135_CHILD_VIEWER_OPENS_CURRENT_DOCUMENT');
        await closed('modal_visor_migracion_documento',view);
        check(result.http.readActions===before+1,'DOC135_CHILD_VIEWER_ONE_SERVICE_CALL');
        result.childViews.viewerCycles++;persist();
        result.stage='child-versions-'+index;persist();
        const more=frame.locator('#table_consulta_gabinete .doc135-more').first();await more.click();
        const version=frame.locator('#consulta_gabinete > .doc135-row-menu .active_view_version');
        if(index===1){await version.focus();await frame.page().keyboard.press('Home');await frame.page().keyboard.press('Enter');}else await version.click();
        await frame.locator('#modal_version_document').waitFor({state:'visible'});
        await assertVersionReadState(frame,check);
        check(await frame.evaluate(id=>Number(_JSVesrionDocumento.settings.IdImagen)===Number(id),retained),'DOC135_CHILD_VERSIONS_CURRENT_DOCUMENT');
        check(await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length===0),'DOC135_CHILD_VERSIONS_NO_ACCIDENTAL_SELECTION');
        await closed('modal_version_document',more);
        result.childViews.versionCycles++;persist();
        if(index===1){
            result.stage='child-index-mobile-cancel';persist();
            await more.click();await frame.locator('#consulta_gabinete > .doc135-row-menu .active_indice_documento').click();
            await frame.locator('#modal_actualiza_indice_batch_gabinete_001').waitFor({state:'visible'});
            await closed('modal_actualiza_indice_batch_gabinete_001',more);
            result.childViews.indexCancelCycles++;persist();
        }
    }
    check(result.http.blocked===0&&result.pageErrors===0&&result.dialogs===0,'DOC135_CHILD_VIEWS_NO_WRITES_OR_JS_ERRORS');
    result.stage='complete';persist();
}

async function runAdvancedAcceptance(options) {
    const {frame,result,check,persist}=options;
    await reload(frame);await runAdvanced(options);
    await frame.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
    await frame.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
    await frame.page().setViewportSize({width:1280,height:900});
    await query(frame,result,check);
    const sample=await frame.evaluate(()=>String(DocuArchiGabineteApp.state.rows[0]?.MATRICULA||''));
    check(sample.length>=4,'DOC135_ADV_ACCEPTANCE_EXISTING_SAMPLE');
    const open=async()=>{
        await frame.locator('#b_opcion_busqueda').click();
        await frame.waitForFunction(()=>{const modal=jQuery('#modal_option_search_gabinete').data('bs.modal');return modal?._isShown&&!modal._isTransitioning;});
    };
    const primary=field=>frame.locator('[id="'+field.id+'"]');
    const operator=field=>frame.locator('[id="'+field.id+'_operator"]');
    let advancedSuggestions=0;
    const listener=request=>{
        if(!isSuggestionRequest({method:request.method(),url:request.url()},new URL('../webservice/',frame.url()).href))return;
        try {const body=JSON.parse(request.postData()||'{}');if(body.request?.CampoTexto==='MATRICULA')advancedSuggestions++;}catch{}
    };
    frame.page().on('request',listener);
    try {
        await open();
        const fields=await frame.evaluate(()=>_JSPopupBusquedaGabinete.ArregloEstructuraControles.map(field=>({name:field.name_campo,type:String(field.tipo_campo||'').toUpperCase(),kind:String(field.campo_tip),id:field.name_campo+'_'+_JSPopupBusquedaGabinete.settings.NameClassControlGroup,disabled:Number(field.disable_campo)===0})));
        result.advancedAcceptance={configuredFields:fields.length,checkedFields:0,queriedFields:0,selectorFields:0,disabledFields:0,reopenCycles:0,suggestions:0,readOnly:true};persist();
        check(fields.length>0&&await frame.locator('.doc135-filter-card').count()===fields.length,'DOC135_ADV_ALL_CONFIGURED_FIELDS_HAVE_CARDS');
        for(const field of fields){
            const control=primary(field);
            check(await control.count()===1,'DOC135_ADV_CONFIGURED_CONTROL_UNIQUE');
            check(await control.isDisabled()===field.disabled,'DOC135_ADV_CONFIGURED_DISABLED_STATE');
            check(await control.evaluate(el=>Array.from(document.querySelectorAll('label')).some(label=>label.htmlFor===el.id&&label.textContent.trim().length>0)),'DOC135_ADV_CONFIGURED_LABEL_ASSOCIATED');
            const options=await operator(field).locator('option').evaluateAll(nodes=>nodes.map(node=>node.value));
            const range=['INT','INTEGER','BIGINT','MEDIUMINT','SMALLINT','TINYINT','DECIMAL','NUMERIC','FLOAT','DOUBLE','REAL','DATE','DATETIME','TIMESTAMP'].includes(field.type)&&field.kind!=='0';
            const textual=['CHAR','VARCHAR','TINYTEXT','TEXT','MEDIUMTEXT','LONGTEXT','ENUM','SET'].includes(field.type)&&field.kind!=='0';
            check(JSON.stringify(options)===JSON.stringify(range?['Igual','Rango']:textual?['Igual','Contiene']:['Igual']),'DOC135_ADV_CONFIGURED_OPERATORS_MATCH_TYPE');
            result.advancedAcceptance.checkedFields++;if(field.disabled)result.advancedAcceptance.disabledFields++;if(field.kind==='0')result.advancedAcceptance.selectorFields++;persist();
        }
        result.stage='advanced-acceptance-reopen';persist();
        const number=fields.find(field=>field.name==='MATRICULA'&&!field.disabled);
        check(!!number,'DOC135_ADV_CONFIGURED_MATRICULA_AVAILABLE');
        for(let cycle=1;cycle<=10;cycle++){
            if(cycle>1)await open();
            await frame.locator('#Button_restore_gabinete').click();
            const before=advancedSuggestions,queries=result.http.queries,posts=result.http.panelPosts;
            await primary(number).fill(sample.slice(0,3));await frame.page().waitForTimeout(340);
            check(advancedSuggestions===before,'DOC135_ADV_REAL_THREE_CHARACTERS_NO_SUGGESTIONS');
            await primary(number).fill(sample.slice(0,4));
            const suggestions=frame.locator('[id="'+number.id+'_doc135_suggestions"] [role=option]');
            await suggestions.first().waitFor({state:'visible'});
            const values=await suggestions.allTextContents();
            check(advancedSuggestions===before+1&&values.length>0&&values.length<=15&&new Set(values).size===values.length,'DOC135_ADV_REAL_ONE_REQUEST_AND_UNIQUE_BOUNDED_OPTIONS');
            if(cycle===3)await suggestions.first().click();else{await primary(number).press('ArrowUp');await primary(number).press('Enter');}
            check(values.includes(await primary(number).inputValue())&&result.http.queries===queries&&result.http.panelPosts===posts,'DOC135_ADV_REAL_SELECT_WITHOUT_QUERY_OR_POSTBACK');
            check(await primary(number).getAttribute('aria-expanded')==='false','DOC135_ADV_REAL_SELECTION_CLOSES_SUGGESTIONS');
            await frame.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
            await frame.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
            result.advancedAcceptance.reopenCycles++;persist();
            if(cycle===3)await frame.page().setViewportSize({width:390,height:844});
            if(cycle===9)await frame.page().setViewportSize({width:1280,height:900});
        }
        result.stage='advanced-acceptance-fields';persist();
        for(const field of fields){
            // Cascading selectors can have other read endpoints; inventory them without broadening this runner.
            if(field.disabled||field.kind==='0')continue;
            await open();await frame.locator('#Button_restore_gabinete').click();
            const date=['DATE','DATETIME','TIMESTAMP'].includes(field.type),numeric=['INT','INTEGER','BIGINT','MEDIUMINT','SMALLINT','TINYINT','BIT','DECIMAL','NUMERIC','FLOAT','DOUBLE','REAL'].includes(field.type);
            const term=date?(field.type==='DATE'?'2026-07-23':'2026-07-23T12:30:45'):numeric?'0':"O'BRIEN_%";
            await operator(field).selectOption('Igual');await primary(field).fill(term);
            const before=result.http.queries;
            await frame.locator('#Button_search_gabinete').click();
            await frame.waitForFunction(()=>['ready','empty','error'].includes(DocuArchiGabineteApp.state.phase));
            check(result.http.queries===before+1,'DOC135_ADV_CONFIGURED_FIELD_ONE_QUERY');
            check(await frame.evaluate(({name,term})=>{
                const state=DocuArchiGabineteApp.state;
                return ['ready','empty'].includes(state.phase)&&state.criteria.Filtros.length===1&&state.criteria.Filtros[0].Campo===name&&state.criteria.Filtros[0].Desde===term&&state.criteria.Filtros[0].Operador==='Igual'&&state.criteria.Filtros[0].Hasta==='';
            },{name:field.name,term}),'DOC135_ADV_CONFIGURED_FIELD_LITERAL_FILTER_ACCEPTED');
            await frame.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
            result.advancedAcceptance.queriedFields++;persist();
        }
        result.advancedAcceptance.suggestions=advancedSuggestions;
        check(result.http.blocked===0&&result.pageErrors===0&&result.dialogs===0,'DOC135_ADV_ACCEPTANCE_NO_WRITES_OR_JS_ERRORS');
        result.stage='complete';persist();
    } finally {frame.page().off('request',listener);}
}

async function runViewportAcceptance(options) {
    const fs=require('node:fs'),{frame,result,check,persist,output}=options;
    await reload(frame);await openQuery(frame,options.cabinet,check);await query(frame,result,check);
    check(await frame.evaluate(()=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.rows.length>0),'DOC135_VIEWPORT_EXISTING_ROWS');
    const retained=await frame.evaluate(()=>DocuArchiGabineteApp.state.rows.map(row=>row.ID));
    await frame.locator('#table_consulta_gabinete tbody input[name="btSelectItem"]').first().check();
    const selected=await frame.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().map(row=>row.ID));
    const masks=()=>['#table_consulta_gabinete tbody','#doc135_criteria_value','#textBox_buequeda_general_gabinete','#doc135_detail tbody','[data-doc135-detail-title]'].map(selector=>frame.locator(selector));
    const reachable=async(selector)=>{
        const control=frame.locator(selector).first();await control.scrollIntoViewIfNeeded();const box=await control.boundingBox(),size=await frame.page().evaluate(()=>({width:innerWidth,height:innerHeight}));
        check(!!box&&box.x>=0&&box.y>=0&&box.x+box.width<=size.width+1&&box.y+box.height<=size.height+1,'DOC135_VIEWPORT_CONTROL_WITHIN_PARENT');
        check(await control.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}), 'DOC135_VIEWPORT_CONTROL_RECEIVES_POINTER');
    };
    const modalReady=async id=>frame.waitForFunction(id=>{const modal=jQuery('#'+id).data('bs.modal');return modal?._isShown&&!modal._isTransitioning;},id);
    const exercise=async(capture)=>{
        const before=result.http.queries;
        await frame.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===(innerWidth<=680));
        check(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'DOC135_VIEWPORT_NO_HORIZONTAL_OVERFLOW');
        for(const control of ['#BtnsearchgabineteGeneral','#doc135_page_size','.doc135-close-query'])await reachable(control);
        for(const [toggle,items] of [['#table_consulta_gabinete .doc135-more','#consulta_gabinete > .doc135-row-menu .dropdown-item'],['#doc135_export_options','#doc135_export_page,#btn_dow_load_gabonete']]){
            await frame.locator(toggle).first().click();for(const item of await frame.locator(items).all()){
                const box=await item.boundingBox(),size=await frame.page().evaluate(()=>({width:innerWidth,height:innerHeight}));check(!!box&&box.y>=0&&box.y+box.height<=size.height+1,'DOC135_VIEWPORT_MENU_WITHIN_PARENT');
                check(await item.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}), 'DOC135_VIEWPORT_MENU_RECEIVES_POINTER');
            }
            await frame.page().keyboard.press('Escape');check(await frame.locator('#consulta_gabinete').evaluate(el=>el.classList.contains('show')),'DOC135_VIEWPORT_ESCAPE_PRESERVES_QUERY');
        }
        await frame.locator('#b_opcion_busqueda').click();await modalReady('modal_option_search_gabinete');
        for(const control of ['#modal_option_search_gabinete .modal-header [data-dismiss]','#div_consulta_gabinetes_migracion input[atrib_campo_n]:not([atrib_campo_beetwen])','#Button_search_gabinete','#modal_option_search_gabinete .modal-footer input[value="Cerrar"]'])await reachable(control);
        const last=frame.locator('#div_consulta_gabinetes_migracion input[atrib_campo_n]:not([atrib_campo_beetwen])').last();await last.scrollIntoViewIfNeeded();const lastBox=await last.boundingBox();
        check(!!lastBox&&lastBox.y>=0&&lastBox.y+lastBox.height<=(await frame.page().evaluate(()=>innerHeight))+1,'DOC135_VIEWPORT_LAST_ADVANCED_FIELD_REACHABLE');
        await frame.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();await frame.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
        await frame.locator('#table_consulta_gabinete .active_view_detail_row').first().click();await modalReady('doc135_detail');
        await reachable('#doc135_detail .modal-header [data-dismiss]');await reachable('#doc135_detail .modal-footer [data-dismiss]');
        if(capture)await frame.locator('#doc135_detail .modal-dialog').screenshot({path:path.join(output,capture+'-detail.png'),mask:masks()});
        await frame.locator('#doc135_detail .modal-footer [data-dismiss]').click();await frame.locator('#doc135_detail').waitFor({state:'hidden'});
        check(await frame.evaluate(({retained,selected})=>JSON.stringify(DocuArchiGabineteApp.state.rows.map(row=>row.ID))===JSON.stringify(retained)&&JSON.stringify(DocuArchiGabineteApp.table.selectedRows().map(row=>row.ID))===JSON.stringify(selected),{retained,selected}),'DOC135_VIEWPORT_ROWS_AND_SELECTION_UNCHANGED');
        check(result.http.queries===before,'DOC135_VIEWPORT_RESIZE_AND_OPEN_WITHOUT_QUERY');
        if(capture)await frame.locator('#consulta_gabinete .modal-dialog').screenshot({path:path.join(output,capture+'-query.png'),mask:masks()});
    };
    result.viewportAcceptance={layouts:[],nativeZoom200:'NOT_EXECUTED',readOnly:true};persist();
    const sizes=[{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:600,height:800},{width:680,height:800},{width:768,height:800},{width:800,height:800},{width:1024,height:768},{width:1280,height:900},{width:1440,height:900},{width:844,height:390},{width:568,height:320}];
    for(const size of sizes){
        result.stage='viewport-'+size.width+'-'+size.height;persist();await frame.page().setViewportSize(size);await exercise(size.width===320||size.height===390?'viewport-'+size.width+'-'+size.height:null);
        result.viewportAcceptance.layouts.push({requested:size,actual:await frame.evaluate(()=>({width:innerWidth,height:innerHeight,visibleHeight:parseFloat(document.getElementById('consulta_gabinete').style.getPropertyValue('--doc135-visible-height')),cards:jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView}))});persist();
    }
    if(process.env.DOC135_E2E_MANUAL_ZOOM==='1'){
        await frame.page().setViewportSize({width:1280,height:900});
        const session=await frame.page().context().newCDPSession(frame.page());
        const readZoom=async()=>{const metrics=await session.send('Page.getLayoutMetrics');return metrics.cssVisualViewport.zoom;};
        result.status='WAITING_MANUAL_ZOOM';result.stage='viewport-native-zoom-200';persist();
        const controlFile=path.join(output,'zoom-control.json');
        for(;;){
            if(frame.page().isClosed())throw Object.assign(new Error('DOC135_BROWSER_CLOSED'),{code:'DOC135_BROWSER_CLOSED'});
            const zoom=await readZoom();
            if(typeof zoom==='number'&&Math.abs(zoom-2)<0.02){
                result.status='RUNNING';result.viewportAcceptance.nativeZoom200=zoom;persist();await exercise('native-zoom-200');break;
            }
            if(fs.existsSync(controlFile)){const action=JSON.parse(fs.readFileSync(controlFile,'utf8')).action;fs.unlinkSync(controlFile);if(action==='skip'){result.viewportAcceptance.nativeZoom200='NOT_EXECUTED';break;}}
            await new Promise(resolve=>setTimeout(resolve,500));
        }
        await session.detach();
    }
    check(result.http.blocked===0&&result.pageErrors===0&&result.dialogs===0,'DOC135_VIEWPORT_NO_WRITES_OR_JS_ERRORS');
    result.status='RUNNING';result.stage='complete';persist();
}
