'use strict';

// Opt-in LOCAL read acceptance. Transports and backend remain real; never persist rows or terms.
function observeReads(page, serviceRoot) {
    const root = new URL(serviceRoot), events = [], pending = new Set();
    const listener = response => {
        const request = response.request(), url = new URL(response.url());
        if (!require('../../scripts/run-doc135-consulta-gabinete.cjs').cabinetReadAllowed({method:request.method(),url:request.url()}, root.href)) return;
        const task = (async () => {
            try {
                const raw = await response.json(), d = typeof raw.d === 'string' ? JSON.parse(raw.d) : raw.d;
                events.push({operation:url.searchParams.get('operation'),http:response.status(),state:d?.Estado,error:d?.Error,reference:d?.Correlacion});
            } catch { events.push({operation:url.searchParams.get('operation'),http:response.status(),unreadable:true}); }
        })();
        pending.add(task); task.finally(() => pending.delete(task));
    };
    page.on('response', listener);
    return {events, async flush(){await Promise.all([...pending]);}, dispose(){page.off('response',listener);}};
}

async function run(options) {
    const {frame,result,check,persist,cabinet} = options;
    const cases = require('./doc135-cabinet-readonly.cjs');
    const page = frame.page(), originalSize = page.viewportSize();
    const observation = observeReads(page,new URL('../webservice/',frame.url()).href);
    const proof = result.corrections = {version:1,operators:[],literals:[],versions:[],errors:[],dates:null,nativeZoom:'NOT_EXECUTED',privateDiagnostic:'NOT_CHECKED_IN_THIS_RUN',readOnly:true};
    const stage = name => {result.stage='corrections-'+name;persist();};
    const labels = async () => {
        check(await frame.evaluate(() => document.characterSet.toUpperCase()==='UTF-8' && document.getElementById('b_opcion_busqueda').textContent.includes('Búsqueda avanzada') && document.getElementById('doc135_export_page').textContent.trim()==='Página actual' && document.querySelector('#modal_option_search_gabinete .modal-header [data-dismiss]').textContent.trim()==='×'), 'DOC135_CORRECTIONS_STATIC_LABELS_UTF8');
    };
    const settled = () => frame.waitForFunction(() => ['ready','empty','error'].includes(DocuArchiGabineteApp.state.phase));
    const success = async () => {await settled();check(await frame.evaluate(() => ['ready','empty'].includes(DocuArchiGabineteApp.state.phase)),'DOC135_CORRECTIONS_REAL_QUERY_ACCEPTED');};
    const primary = name => frame.locator('#modal_option_search_gabinete input[atrib_campo_n="'+name+'"]:not([atrib_campo_beetwen])');
    const operator = async (input,value) => frame.locator('[id="'+await input.getAttribute('id')+'_operator"]').selectOption(value);
    const open = async () => {await frame.locator('#b_opcion_busqueda').click();await frame.waitForFunction(() => {const modal=jQuery('#modal_option_search_gabinete').data('bs.modal');return modal?._isShown&&!modal._isTransitioning;});};
    const close = async () => {await frame.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();await frame.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});};
    try {
        stage('startup'); await page.setViewportSize({width:1280,height:900});
        await cases.openQuery(frame,cabinet,check);await cases.query(frame,result,check);await labels();
        check(await frame.evaluate(() => DocuArchiGabineteApp.state.rows.length>0),'DOC135_CORRECTIONS_EXISTING_SAMPLE_REQUIRED');
        const sample = await frame.evaluate(() => {const row=DocuArchiGabineteApp.state.rows[0];return {name:String(row.RAZONSOCIAL||'').trim(),number:String(row.MATRICULA||'')};});
        check(!!sample.name&&/^\d{4,}$/.test(sample.number),'DOC135_CORRECTIONS_SAMPLE_HAS_NAME_AND_NUMBER');
        const general=frame.locator('#textBox_buequeda_general_gabinete');
        await frame.locator('#doc135_search_field').selectOption('RAZONSOCIAL');await frame.locator('#doc135_search_mode').selectOption('Prefijo');await general.fill('BORRADOR GENERAL');
        const submit = async expected => {
            const before=result.http.queries;
            await frame.locator('#Button_search_gabinete').click();await success();
            check(result.http.queries===before+1,'DOC135_CORRECTIONS_ONE_EXPLICIT_QUERY');
            check(await frame.evaluate(expected => {const c=DocuArchiGabineteApp.state.criteria;return c.TipoConsulta==='Avanzada'&&c.Filtros.length===1&&c.Filtros[0].Operador===expected;},expected),'DOC135_CORRECTIONS_APPLIED_OPERATOR_'+expected);
            check((await frame.locator('#doc135_criteria_value').textContent()).startsWith('Búsqueda avanzada')&&(await frame.locator('#doc135_query_hint').textContent()).includes('no se han aplicado'),'DOC135_CORRECTIONS_APPLIED_CONTEXT_VISIBLE');
            check(await general.inputValue()==='BORRADOR GENERAL'&&await frame.locator('#doc135_search_mode').inputValue()==='Prefijo'&&await frame.locator('#doc135_search_field').inputValue()==='RAZONSOCIAL','DOC135_CORRECTIONS_GENERAL_DRAFT_RETAINED');
            await frame.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});proof.operators.push(expected);persist();
        };
        stage('applied-context');await open();await frame.locator('#Button_restore_gabinete').click();
        const name=primary('RAZONSOCIAL');await operator(name,'Igual');await name.fill(sample.name);await submit('Igual');
        const beforeCancel=result.http.queries;await open();await operator(name,'Contiene');
        check(await frame.locator('#doc135_criteria').getAttribute('hidden')!==null,'DOC135_CORRECTIONS_EDIT_INVALIDATES_OLD_SUMMARY');
        await close();check(result.http.queries===beforeCancel,'DOC135_CORRECTIONS_CANCEL_DOES_NOT_QUERY');
        await open();check(await name.inputValue()===sample.name,'DOC135_CORRECTIONS_REOPEN_RETAINS_DRAFT');await submit('Contiene');
        await open();await name.fill('');const number=primary('MATRICULA');await operator(number,'Rango');await number.fill(sample.number);await frame.locator('[id="'+await number.getAttribute('id')+'_par"]').fill(sample.number);await submit('Rango');
        const beforePage=result.http.queries;await frame.locator('#doc135_page_size').selectOption('100');await success();
        check(result.http.queries===beforePage+1&&await frame.evaluate(() => DocuArchiGabineteApp.state.criteria.Filtros[0].Operador==='Rango'),'DOC135_CORRECTIONS_PAGE_SIZE_PRESERVES_RANGE');
        const snapshot=await frame.evaluate(() => JSON.stringify({generation:DocuArchiGabineteApp.state.generation,criteria:DocuArchiGabineteApp.state.criteria,ids:DocuArchiGabineteApp.state.rows.map(r=>r.ID)})),beforeCollapse=result.http.queries;
        await frame.locator('#doc135_toggle_search').click();check(await frame.locator('#doc135_criteria').isVisible(),'DOC135_CORRECTIONS_COLLAPSED_SUMMARY_VISIBLE');await frame.locator('#doc135_toggle_search').click();
        check(result.http.queries===beforeCollapse&&await frame.evaluate(s => JSON.stringify({generation:DocuArchiGabineteApp.state.generation,criteria:DocuArchiGabineteApp.state.criteria,ids:DocuArchiGabineteApp.state.rows.map(r=>r.ID)})===s,snapshot),'DOC135_CORRECTIONS_COLLAPSE_PRESERVES_CONTEXT');
        stage('literals');await frame.locator('#doc135_search_mode').selectOption('Contiene');
        for (const [kind,term] of [['accent','ÁRBOL'],['enye','NIÑO'],['apostrophe',"O'BRIEN"],['percent','100%'],['underscore','DOC_135']]) {
            const before=result.http.queries;await general.fill(term);await general.press('Enter');await success();
            check(result.http.queries===before+1&&await frame.evaluate(term => DocuArchiGabineteApp.state.criteria.Termino===term,term),'DOC135_CORRECTIONS_LITERAL_'+kind);proof.literals.push(kind);persist();
        }
        await frame.locator('#doc135_search_field').selectOption('MATRICULA');await frame.locator('#doc135_page_size').selectOption('50');await cases.query(frame,result,check);
        check(!(await frame.locator('#doc135_query_hint').textContent()).includes('no se han aplicado'),'DOC135_CORRECTIONS_GENERAL_RESTORES_HINT');
        stage('public-errors');const beforeError=observation.events.length;
        // A deliberately invalid field exercises the actual validator, never a synthetic server reply.
        await frame.evaluate(async () => {const app=DocuArchiGabineteApp;await app.table.run({...app.state.criteria,CampoTexto:'DOC135_UNAUTHORIZED_FIELD'});});
        await settled();await observation.flush();
        const error=observation.events.slice(beforeError).find(e=>e.operation==='query'&&e.state==='Error');
        check(error?.http===200&&error.error?.Codigo==='GAB_QUERY_INVALID'&&/^[a-zA-Z0-9_-]{1,100}$/.test(error.reference||''),'DOC135_CORRECTIONS_REAL_PUBLIC_ERROR');
        check(await frame.locator('#doc135_status').textContent()===error.error.Codigo+': '+error.error.MensajeVisible+' Referencia: '+error.reference,'DOC135_CORRECTIONS_FULL_ERROR_MESSAGE_AND_REFERENCE');
        check(await frame.locator('#table_consulta_gabinete').getAttribute('aria-busy')==='false'&&await frame.locator('#Button_activa_elimina_registro_documento').isDisabled(),'DOC135_CORRECTIONS_ERROR_RELEASES_BUSY_AND_ACTIONS');
        proof.errors.push({operation:'query',http:error.http,code:error.error.Codigo,referenceMatches:true});persist();
        await general.press('Enter');await success();check(await frame.evaluate(() => DocuArchiGabineteApp.state.rows.length>0),'DOC135_CORRECTIONS_RECOVERY_WITHOUT_RELOAD');
        await page.setViewportSize({width:390,height:844});
        await frame.evaluate(() => {const option=document.createElement('option');option.value='DOC135_UNAUTHORIZED_FIELD';option.textContent='Campo de prueba inválido';document.getElementById('doc135_search_field').appendChild(option);});
        try {
            const beforeSuggestion=observation.events.length;
            await frame.locator('#doc135_search_field').selectOption('DOC135_UNAUTHORIZED_FIELD');await general.fill(sample.number);
            await frame.waitForFunction(() => document.getElementById('textBox_buequeda_general_gabinete_doc135_hint')?.textContent.includes('GAB_QUERY_INVALID'));
            await observation.flush();const suggestion=observation.events.slice(beforeSuggestion).find(e=>e.operation==='suggestions'&&e.state==='Error');
            check(suggestion?.http===200&&suggestion.error?.Codigo==='GAB_QUERY_INVALID'&&/^[a-zA-Z0-9_-]{1,100}$/.test(suggestion.reference||''),'DOC135_CORRECTIONS_REAL_SUGGESTION_ERROR');
            const hint=frame.locator('#textBox_buequeda_general_gabinete_doc135_hint');
            check(await hint.textContent()===suggestion.error.Codigo+': '+suggestion.error.MensajeVisible+' Referencia: '+suggestion.reference+' Puedes escribir el valor.','DOC135_CORRECTIONS_FULL_SUGGESTION_ERROR');
            check(await hint.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;})&&await hint.getAttribute('role')==='status','DOC135_CORRECTIONS_MOBILE_ERROR_ACCESSIBLE');
            const count=observation.events.filter(e=>e.operation==='suggestions').length;await frame.waitForTimeout(450);await observation.flush();
            check(observation.events.filter(e=>e.operation==='suggestions').length===count,'DOC135_CORRECTIONS_NO_AUTOMATIC_ERROR_RETRY');
            proof.errors.push({operation:'suggestions',http:suggestion.http,code:suggestion.error.Codigo,referenceMatches:true});persist();
        } finally {await frame.locator('#doc135_search_field').selectOption('MATRICULA');await frame.locator('#doc135_search_field option[value="DOC135_UNAUTHORIZED_FIELD"]').evaluate(el=>el.remove());}
        await general.fill(sample.number+'0');await general.fill(sample.number);
        await frame.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').first().waitFor({state:'attached'});
        check(!(await frame.locator('#textBox_buequeda_general_gabinete_doc135_hint').textContent()).includes('GAB_QUERY_'),'DOC135_CORRECTIONS_SUGGESTIONS_RECOVER');
        await general.press('Enter');await success();
        stage('dates-and-versions');
        for(const size of [{width:1280,height:900},{width:390,height:844},{width:844,height:390}]) {
            await page.setViewportSize(size);await frame.waitForFunction(mobile=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===mobile,size.width<=680);
            proof.dates=await cases.assertDatePresentation(frame,check);
            const before=result.http.queries,more=frame.locator('#table_consulta_gabinete .doc135-more').first();
            await more.click();await frame.locator('#consulta_gabinete > .doc135-row-menu .active_view_version').click();
            await frame.locator('#modal_version_document').waitFor({state:'visible'});
            const state=await cases.assertVersionReadState(frame,check);proof.versions.push({size,...state});persist();
            await frame.waitForTimeout(350);const exit=frame.locator('#modal_version_document [data-dismiss]').first();
            check(await exit.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return (hit===el||el.contains(hit))&&r.top>=0&&r.bottom<=innerHeight;}),'DOC135_CORRECTIONS_VERSION_CLOSE_RECEIVES_POINTER');
            await exit.click();await frame.locator('#modal_version_document').waitFor({state:'hidden'});
            check(await more.evaluate(el=>el===document.activeElement)&&result.http.queries===before,'DOC135_CORRECTIONS_VERSION_CLOSE_FOCUS_NO_QUERY');
        }
        await page.setViewportSize({width:1280,height:900});
        // Drain the viewport resize before installing the exact postback lifecycle counters.
        await frame.evaluate(() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        stage('postbacks-and-reopen');
        await cases.partialPostbacks(frame,result,check);await labels();
        await frame.locator('#consulta_gabinete [data-dismiss]').first().click();await frame.locator('#consulta_gabinete').waitFor({state:'hidden'});
        await cases.openQuery(frame,cabinet,check);await cases.query(frame,result,check);await labels();
        check(result.http.blocked===0&&result.pageErrors===0&&result.dialogs===0,'DOC135_CORRECTIONS_NO_BLOCKED_POSTS_OR_JS_ERRORS');stage('complete');
    } finally {observation.dispose();if(originalSize&&!page.isClosed())await page.setViewportSize(originalSize);}
}

module.exports={run,observeReads};
