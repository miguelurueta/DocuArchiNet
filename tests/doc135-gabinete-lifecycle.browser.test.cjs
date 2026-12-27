'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.DOC135_REPO_ROOT || path.resolve(__dirname, '..');
const { JSDOM } = require(path.join(root, 'tools/opsxj/node_modules/jsdom'));
const acorn = require(path.join(root, 'tools/opsxj/node_modules/acorn'));
const { chromium } = require(path.join(root, 'tools/e2e/node_modules/@playwright/test'));

test('Chromium: resize con dependencia de tabla ausente no muestra una alerta tecnica', async () => {
    const browser = await chromium.launch({ headless: true });
    try {
        const page = await browser.newPage(); const alerts = [];
        page.on('dialog', async dialog => { alerts.push({ resize: /auto_zise_consulta/.test(dialog.message()), table: /bootstrapTable/.test(dialog.message()) }); await dialog.dismiss(); });
        await page.route('**/*', route => route.abort());
        const parsed = new JSDOM(fs.readFileSync(path.join(root, 'Docuarchi/WebFormDaPrincipal.aspx'), 'utf8'));
        await page.setContent(parsed.window.document.getElementById('consulta_gabinete').outerHTML); parsed.window.close();
        await page.addScriptTag({ path: path.join(root, 'js/ui/jquery-3.4.1.min.js') });
        for (const [file, name] of [['js/java_general/BootstrapTable.js', 'table_reize_heigth'], ['js/Docuarchi/WebFormDaPrincipal.js', 'AutoZiseConsultaModal']]) {
            const source = fs.readFileSync(path.join(root, file), 'utf8');
            const declaration = acorn.parse(source, { ecmaVersion: 'latest' }).body.find(node => node.type === 'FunctionDeclaration' ? node.id.name === name : node.type === 'VariableDeclaration' && node.declarations.some(item => item.id.name === name));
            await page.addScriptTag({ content: source.slice(declaration.start, declaration.end) });
        }
        await page.evaluate(() => AutoZiseConsultaModal());
        assert.deepEqual(alerts, [], 'missing table plugin must use the public query error, without a technical resize alert');
    } finally { await browser.close(); }
});

test('Chromium: avanzada recibe foco y lo devuelve a consulta al cerrar repetidamente', async () => {
    const browser = await chromium.launch({ headless: true });
    try {
        const page = await browser.newPage();
        const errors = []; page.on('pageerror', error => errors.push(error.name));
        await page.route('**/*', route => route.abort());
        const parsed = new JSDOM(fs.readFileSync(path.join(root, 'Docuarchi/WebFormDaPrincipal.aspx'), 'utf8'));
        const markup = ['consulta_gabinete', 'modal_option_search_gabinete'].map(id => parsed.window.document.getElementById(id).outerHTML).join('');
        const styles = Array.from(parsed.window.document.querySelectorAll('link[rel="stylesheet"]')).map(node => node.getAttribute('href')).filter(href => href && !/^https?:/.test(href)).map(href => path.resolve(root, 'Docuarchi', href)); parsed.window.close();
        await page.setContent('<div id="parent_workflow">' + markup + '</div>');
        for (const file of styles) await page.addStyleTag({ path: file });
        for (const file of ['js/ui/jquery-3.4.1.min.js', 'bootstrap/js/bootstrap.min.js', 'js/Docuarchi/consulta-gabinete-state.js', 'js/Docuarchi/consulta-gabinete-client.js', 'js/Docuarchi/consulta-gabinete-table.js']) await page.addScriptTag({ path: path.join(root, file) });
        const source = fs.readFileSync(path.join(root, 'js/Docuarchi/WebFormDaPrincipal.js'), 'utf8');
        const names = ['Doc135EnsureApp', 'Doc135CloseRelatedViews', 'Doc135BindModalFocus'];
        const functions = acorn.parse(source, { ecmaVersion: 'latest' }).body.filter(node => node.type === 'FunctionDeclaration' && names.includes(node.id.name));
        await page.addScriptTag({ content: 'const AsmxServicesConfig={Docuarchi:"/asmx/"};\n' + functions.map(node => source.slice(node.start, node.end)).join('\n') });
        await page.evaluate(() => {
            for (let i = 0; i < 10; i++) Doc135EnsureApp();
            // Bootstrap itself supplies modal lifecycle/focus handling; no focus or transport double.
            $('#consulta_gabinete').modal('show');
            document.getElementById('b_opcion_busqueda').onclick = () => $('#modal_option_search_gabinete').modal('show');
        });
        await page.waitForFunction(() => document.getElementById('consulta_gabinete').classList.contains('show'));
        for (let count = 0; count < 3; count++) {
            await page.locator('#b_opcion_busqueda').click();
            await page.waitForTimeout(400);
            assert.equal(await page.evaluate(() => document.getElementById('modal_option_search_gabinete').contains(document.activeElement)), true, 'shown advanced modal owns keyboard focus');
            await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
            await page.waitForTimeout(400);
            assert.equal(await page.evaluate(() => document.getElementById('consulta_gabinete').contains(document.activeElement)), true, 'closing advanced restores focus inside query');
            assert.equal(await page.evaluate(() => document.body.classList.contains('modal-open')), true, 'parent modal keeps scroll protection');
        }
        await page.locator('#b_opcion_busqueda').click(); await page.waitForTimeout(400);
        await page.evaluate(() => $('#consulta_gabinete').modal('hide')); await page.waitForTimeout(400);
        await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click(); await page.waitForTimeout(400);
        assert.equal(await page.evaluate(() => document.getElementById('b_opcion_busqueda') === document.activeElement), false, 'closed parent must not receive a late focus restoration');
        assert.deepEqual(errors, []);
    } finally { await browser.close(); }
});

async function responsiveCabinetFixture(withTable = false, framed = false, touch = false, origin = null) {
    const browser = await chromium.launch({headless:true});
    try {
        const hostPage = await browser.newPage({viewport:{width:1280,height:900},hasTouch:touch}), errors=[];
        let page=hostPage;
        page.on('pageerror',error=>errors.push(error.message));
        await page.route(/^https?:/,route=>origin&&new URL(route.request().url()).origin===new URL(origin).origin?route.continue():route.abort());
        if(origin){await hostPage.route(origin,route=>route.fulfill({contentType:'text/html',body:'<main>Fixture HTTP</main>'}));await hostPage.goto(origin);}
        if(framed){
            await hostPage.setContent('<style>html,body{margin:0;height:100%;overflow:hidden}header{height:106px}iframe{width:100%;height:794px;border:0}</style><header>Contenedor de prueba</header><iframe srcdoc=""></iframe>');
            page=hostPage.frames().find(frame=>frame.parentFrame());
        }
        const parsed=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
        const ids=['consulta_gabinete','modal_option_search_gabinete','doc135_detail','modal_visor_migracion_documento'];
        // Static ASPX modals are siblings of parent_workflow; dynamic Versiones mounts inside it.
        await page.setContent('<div id="parent_workflow"></div>'+ids.map(id=>parsed.window.document.getElementById(id).outerHTML).join(''));
        for(const node of parsed.window.document.querySelectorAll('link[rel="stylesheet"]')) {
            const href=node.getAttribute('href');
            if(href&&!/^https?:/.test(href)){
                const stylesheet=path.resolve(root,'Docuarchi',href);
                if(origin)await page.evaluate(css=>{const style=document.createElement('style');style.textContent=css;document.head.append(style);},fs.readFileSync(stylesheet,'utf8'));
                else await page.addStyleTag({path:stylesheet});
            }
        }
        for(const node of parsed.window.document.querySelectorAll('style'))await page.addStyleTag({content:node.textContent});
        parsed.window.close();
        for(const file of ['js/ui/jquery-3.4.1.min.js','colorlib/vendor/bootstrap/js/popper.min.js','bootstrap/js/bootstrap.min.js'])await page.addScriptTag({path:path.join(root,file)});
        if(withTable){
            const assets=process.env.DOC135_TABLE_ASSET_DIR||path.join(root,'.tmp/doc135-dependencies');
            const dependencies = [['bootstrap-table-1.23.1.min.js','ac7cb86aa1b747cea7a022ef49b26df66e07155b8a373db49a935221fc76d407'],['bootstrap-table-1.23.1.min.css','6c3d1cbffe234edadb2de1f75467c2c4fede200c9a97dd5d45d1c8045bc93aec']];
            for (const [name, expected] of dependencies) {
                const target = path.join(assets,name);
                if (!fs.existsSync(target)) {
                    const extension = name.endsWith('.js') ? 'js' : 'css';
                    const response = await fetch('https://cdn.jsdelivr.net/npm/bootstrap-table@1.23.1/dist/bootstrap-table.min.'+extension,{signal:AbortSignal.timeout(20000)});
                    assert.equal(response.status,200);const bytes=Buffer.from(await response.arrayBuffer());
                    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),expected);
                    fs.mkdirSync(assets,{recursive:true});fs.writeFileSync(target,bytes);
                }
                assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(target)).digest('hex'),expected);
            }
            await page.addStyleTag({path:path.join(assets,'bootstrap-table-1.23.1.min.css')});
            await page.addScriptTag({path:path.join(assets,'bootstrap-table-1.23.1.min.js')});
            assert.equal(await page.evaluate(()=>jQuery.fn.bootstrapTable.Constructor.VERSION),'1.23.1');
        }
        for(const file of ['js/Docuarchi/consulta-gabinete-state.js','js/Docuarchi/consulta-gabinete-client.js','js/Docuarchi/consulta-gabinete-table.js','js/Docuarchi/consulta-gabinete-detail.js'])await page.addScriptTag({path:path.join(root,file)});
        await page.addScriptTag({content:'const AsmxServicesConfig={Docuarchi:"/fixture/"};'});
        await page.addScriptTag({path:path.join(root,'js/Docuarchi/WebFormDaPrincipal.js')});
        await page.evaluate(async withTable=>{
            // Only query transport is controlled; DOM, state, table and modal plugins are real.
            const app=Doc135EnsureApp();app.state.open({id:37,name:'MERCANTIL'});
            window.__fixtureCalls=[];
            app.client.query=async request=>{window.__fixtureCalls.push(request);return {Estado:'Ready',Filas:[{ID:101,MATRICULA:'00051001',RAZONSOCIAL:'EMPRESA DE EJEMPLO',CERO:0,FALSO:false,NULO:null,INTERNO:'NO_VISIBLE',DBT:0,ESTADO_FIRMA_DIGITAL:1},{ID:102,MATRICULA:'00051002',RAZONSOCIAL:'OTRA EMPRESA',DBT:1}],Columnas:[{field:'selected',checkbox:true,visible:true},{field:'MATRICULA',title:'Matrícula',visible:true,viisble_sql:1,visible_like_sql:1,sortable:true},{field:'RAZONSOCIAL',title:'Razón social',visible:true,viisble_sql:1,visible_like_sql:1,sortable:true},{field:'CERO',title:'Cero',visible:true,viisble_sql:1},{field:'FALSO',title:'Falso',visible:true,viisble_sql:1},{field:'NULO',title:'Ausente',visible:true,viisble_sql:1},{field:'INTERNO',visible:false,viisble_sql:0},{field:'operate',title:'Acciones',visible:true,viisble_sql:0}],TieneMas:false};};
            document.getElementById('gabinet_title').textContent='MERCANTIL';
            window.table_boot_return_objet_jonson=row=>row;
            window.TableAgregaIconoAwesonGabinete=()=> 'fa-file';
            if(withTable)await app.table.run({TipoConsulta:'General',Termino:'0005',ModoTexto:'Contiene',Filtros:[],TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}});
            else await app.state.query(app.client,{TipoConsulta:'General',Termino:'0005',TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}});
            document.getElementById('doc135_search_mode').value='Contiene'; // This fixture exercises its explicit preloaded contains criterion.
            window.__fixtureDetail=document.createElement('button');__fixtureDetail.type='button';__fixtureDetail.id='fixture-responsive-detail';__fixtureDetail.textContent='Detalle';
            if (!withTable) document.getElementById('doc135_pager').append(__fixtureDetail);
            __fixtureDetail.onclick=event=>DocuArchiGabinete.showDetail(app.state,app.state.rows[0],event.currentTarget);
            $('#consulta_gabinete').modal('show');
        },withTable);
        await page.waitForTimeout(400);
        return {browser,page,errors,hostPage};
    }catch(error){await browser.close();throw error;}
}

test('Chromium: detalle bajo estilos reales recibe clic por encima del fondo y cierra',async()=>{
    const h=await responsiveCabinetFixture();try{
        await h.page.locator('#fixture-responsive-detail').click();await h.page.waitForTimeout(400);
        const close=h.page.locator('#doc135_detail .modal-header [data-dismiss]').first();
        assert.equal(await close.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}),true,'the actual close button must receive pointer input above its backdrop');
        await close.click();await h.page.locator('#doc135_detail').waitFor({state:'hidden'});
        assert.equal(await h.page.locator('#consulta_gabinete').isVisible(),true);
        assert.deepEqual(h.errors,[]);
    }finally{await h.browser.close();}
});

test('Chromium: Bootstrap Table 1.23.1 cambia a tarjetas sin consulta ni perder seleccion',async()=>{
    const h=await responsiveCabinetFixture(true);try{
        await h.page.evaluate(()=>jQuery('#table_consulta_gabinete').bootstrapTable('check',0));
        assert.equal(await h.page.locator('#doc135_selection_count').textContent(),'1 seleccionado');
        assert.equal(await h.page.locator('#Button_activa_elimina_registro_documento').isDisabled(),false);
        for(const width of [320,360,390,600,680,681,768,800,1024,1280,1440,390,1280]){
            await h.page.setViewportSize({width,height:900});
            await h.page.waitForFunction(mobile=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===mobile,width<=680);
            assert.deepEqual(await h.page.evaluate(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getSelections').map(row=>row.ID)),[101]);
            assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),1,'resize cannot issue a query');
            assert.equal(await h.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'page must fit '+width);
            assert.equal(await h.page.locator('#doc135_selection_count').textContent(),'1 seleccionado');
        }
        await h.page.setViewportSize({width:390,height:844});
        await h.page.locator('#doc135_select_page').check();
        assert.equal(await h.page.locator('#doc135_selection_count').textContent(),'2 seleccionados');
        await h.page.locator('#doc135_clear_selection').click();
        assert.equal(await h.page.locator('#doc135_select_page').isChecked(),false);
        assert.match(await h.page.locator('#doc135_criteria_value').textContent(),/0005/);
        await h.page.locator('#doc135_mobile_sort').selectOption('MATRICULA');
        await h.page.waitForFunction(()=>__fixtureCalls.length===2&&DocuArchiGabineteApp.state.phase==='ready');
        assert.equal(await h.page.locator('#doc135_selection').isVisible(),false);
        assert.deepEqual(await h.page.evaluate(()=>__fixtureCalls[1].Orden),{Campo:'MATRICULA',Direccion:'ASC'});
        assert.equal(await h.page.evaluate(()=>__fixtureCalls[1].Cursor),null);
        assert.equal(await h.page.locator('#table_consulta_gabinete').textContent().then(value=>value.includes('NO_VISIBLE')),false);
        await h.page.locator('#doc135_export_options').click();
        assert.equal(await h.page.locator('#doc135_export_page').isVisible(),true);
        assert.equal(await h.page.locator('#btn_dow_load_gabonete').isVisible(),true);
        assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),2,'opening export options cannot query');
        await h.page.keyboard.press('Escape');
        if(process.env.DOC135_UI_EVIDENCE_DIR){fs.mkdirSync(process.env.DOC135_UI_EVIDENCE_DIR,{recursive:true});await h.page.screenshot({path:path.join(process.env.DOC135_UI_EVIDENCE_DIR,'implementacion-movil.png')});await h.page.setViewportSize({width:1280,height:900});await h.page.waitForFunction(()=>!jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);await h.page.screenshot({path:path.join(process.env.DOC135_UI_EVIDENCE_DIR,'implementacion-escritorio.png')});}
        assert.deepEqual(h.errors,[]);
    }finally{await h.browser.close();}
});

test('Chromium: acciones reales del detalle conservan foco, valores y cierre tras diez aperturas',async()=>{
    const h=await responsiveCabinetFixture(true);try{
        const button=h.page.locator('#table_consulta_gabinete .active_view_detail_row').first();
        for(let count=0;count<10;count++){
            await button.click();
            await h.page.waitForFunction(()=>document.querySelector('#doc135_detail .modal-header button')===document.activeElement);
            assert.equal(await h.page.locator('#doc135_detail tbody tr').count(),5);
            assert.match(await h.page.locator('#doc135_detail').textContent(),/00051001/);
            assert.match(await h.page.locator('#doc135_detail').textContent(),/Sin dato/);
            assert.equal(await h.page.locator('#doc135_detail').textContent().then(value=>value.includes('NO_VISIBLE')),false);
            if(count===0){for(let step=0;step<6;step++)await h.page.keyboard.press('Tab');assert.equal(await h.page.evaluate(()=>document.getElementById('doc135_detail').contains(document.activeElement)),true);}
            if(count%3===0)await h.page.locator('#doc135_detail .modal-header [data-dismiss]').click();else if(count%3===1)await h.page.locator('#doc135_detail .modal-footer [data-dismiss]').click();else await h.page.keyboard.press('Escape');
            await h.page.waitForFunction(()=>!document.getElementById('doc135_detail').classList.contains('show'));
            await h.page.waitForFunction(()=>document.activeElement?.classList.contains('active_view_detail_row'));
            assert.equal(await h.page.locator('#consulta_gabinete').isVisible(),true);
            assert.equal(await h.page.locator('.modal-backdrop').count(),0);
        }
        await h.page.setViewportSize({width:320,height:568});
        await h.page.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
        await h.page.locator('#table_consulta_gabinete .active_view_detail_row').first().click();
        await h.page.waitForFunction(()=>document.getElementById('doc135_detail').contains(document.activeElement));
        assert.equal(await h.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
        if(process.env.DOC135_UI_EVIDENCE_DIR)await h.page.screenshot({path:path.join(process.env.DOC135_UI_EVIDENCE_DIR,'implementacion-detalle-movil.png')});
        await h.page.evaluate(()=>{DocuArchiGabineteApp.state.open({id:38,name:'OTRO'});Doc135CloseRelatedViews();});
        await h.page.waitForFunction(()=>!document.getElementById('doc135_detail').classList.contains('show'));
        assert.equal(await h.page.evaluate(()=>document.activeElement?.classList.contains('active_view_detail_row')),false,'invalidated row cannot regain focus');
        assert.deepEqual(h.errors,[]);
    }finally{await h.browser.close();}
});

test('Chromium: menu de fila queda fuera del scroll de la tabla y desaparece al invalidar',async()=>{
    const h=await responsiveCabinetFixture(true);try{
        const more=h.page.locator('#table_consulta_gabinete .doc135-more').last();await more.click();
        const menu=h.page.locator('#consulta_gabinete > .doc135-row-menu');await menu.waitFor({state:'visible'});
        assert.equal(await menu.locator('.active_view_version').count(),1);
        await menu.locator('.active_view_version').focus();await h.page.keyboard.press('End');
        assert.equal(await menu.locator('.elimina_registro_documento').evaluate(el=>el===document.activeElement),true);
        await h.page.keyboard.press('Escape');assert.equal(await more.evaluate(el=>el===document.activeElement),true);
        await more.click();await menu.waitFor({state:'visible'});
        assert.equal(await menu.locator('.elimina_registro_documento').evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}),true,'last row menu must receive pointer input');
        await h.page.evaluate(()=>{DocuArchiGabineteApp.state.invalidate();DocuArchiGabineteApp.table.clear();DocuArchiGabineteApp.table.updateControls();});
        assert.equal(await h.page.locator('#consulta_gabinete > .doc135-row-menu').count(),0);
        assert.equal(await h.page.locator('#Button_active_update_index_bacth').isDisabled(),true);
        assert.deepEqual(h.errors,[]);
    }finally{await h.browser.close();}
});

test('Chromium: general admite uno a tres caracteres sin solicitar autocomplete',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{
   const app=DocuArchiGabineteApp;window.__shortSuggestions=0;
   app.client.suggestions=async()=>{window.__shortSuggestions++;return {Estado:'Ready',Sugerencias:[]};};
   app.suggestionCleanups.push(DocuArchiGabinete.bindAutocomplete(document.getElementById('textBox_buequeda_general_gabinete'),app.client,app.state));
  });
  for(const term of ['A','00','000']){
   await h.page.locator('#textBox_buequeda_general_gabinete').fill(term);
   await h.page.waitForTimeout(340);
   await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');
   await h.page.waitForFunction(value=>DocuArchiGabineteApp.state.criteria?.Termino===value&&DocuArchiGabineteApp.state.phase==='ready',term);
   assert.equal(await h.page.evaluate(()=>__shortSuggestions),0);
  }
  assert.deepEqual(await h.page.evaluate(()=>__fixtureCalls.slice(1).map(request=>request.Termino)),['A','00','000']);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: tabla real pagina conjuntos 0/1/50/51 y limpia seleccion al navegar',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{
   const app=DocuArchiGabineteApp,columns=app.state.columns;
   app.client.query=async request=>{
    __fixtureCalls.push(request);
    const count=Number(request.Termino),offset=Number(request.Cursor||0);
    let rows=Array.from({length:count},(_,index)=>({ID:index+1,MATRICULA:String(index+1).padStart(8,'0'),RAZONSOCIAL:'DATO SINTETICO '+(index+1),DBT:0}));
    if(request.Orden.Direccion==='DESC')rows.reverse();
    const page=rows.slice(offset,offset+request.TamanoPagina),more=offset+page.length<count;
    return {Estado:page.length?'Ready':'Empty',Filas:page,Columnas:columns,TieneMas:more,CursorSiguiente:more?String(offset+page.length):null};
   };
  });
  for(const count of [0,1,50,51]){
   await h.page.locator('#textBox_buequeda_general_gabinete').fill(String(count));
   await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');
   await h.page.waitForFunction(n=>DocuArchiGabineteApp.state.criteria.Termino===String(n)&&DocuArchiGabineteApp.state.phase!=='loading',count);
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.length),Math.min(count,50));
   assert.equal(await h.page.locator('#doc135_next').isDisabled(),count<=50);
  }
  await h.page.setViewportSize({width:390,height:844});
  await h.page.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
  await h.page.locator('#doc135_select_page').check();
  assert.equal(await h.page.locator('#doc135_selection_count').textContent(),'50 seleccionados');
  await h.page.locator('#doc135_next').click();
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.page===1&&DocuArchiGabineteApp.state.phase==='ready');
  assert.deepEqual(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.map(row=>row.ID)),[51]);
  assert.equal(await h.page.locator('#doc135_next').isDisabled(),true);
  assert.equal(await h.page.locator('#Button_active_update_index_bacth').isDisabled(),true);
  assert.equal(await h.page.locator('#doc135_selection').isVisible(),false);
  await h.page.locator('#doc135_previous').click();
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.page===0&&DocuArchiGabineteApp.state.rows.length===50);
  await h.page.locator('#doc135_page_size').selectOption('100');
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.rows.length===51);
  assert.equal(await h.page.locator('#doc135_next').isDisabled(),true);
  await h.page.setViewportSize({width:390,height:844});
  await h.page.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView);
  await h.page.locator('#doc135_mobile_sort').selectOption('MATRICULA');
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.criteria.Orden.Campo==='MATRICULA'&&DocuArchiGabineteApp.state.phase==='ready');
  await h.page.locator('#doc135_mobile_direction').selectOption('DESC');
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.rows[0]?.ID===51);
  assert.deepEqual(await h.page.evaluate(()=>__fixtureCalls.at(-1).Orden),{Campo:'MATRICULA',Direccion:'DESC'});
  await h.page.locator('#doc135_first').click();
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).Cursor),null);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: errores de transporte controlados limpian filas y permiten consultar de nuevo',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  for(const scenario of [{code:'GAB_QUERY_NETWORK',message:'No fue posible conectar.'},{code:'GAB_QUERY_TIMEOUT',message:'La consulta excedió el tiempo.'},{code:'GAB_QUERY_SESSION_EXPIRED',message:'La sesión expiró.'},{code:'GAB_QUERY_FORBIDDEN',message:'No tiene permiso para consultar.'}]){
   await h.page.evaluate(scenario=>{
    const app=DocuArchiGabineteApp;window.__recoveryQuery=app.client.query;
    app.client.query=()=>new Promise((resolve,reject)=>{window.__rejectQuery=()=>reject(Object.assign(new Error(scenario.message),{code:scenario.code,correlation:'fixture-ref'}));});
    jQuery('#table_consulta_gabinete').bootstrapTable('check',0);
   },scenario);
   await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');
   await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='loading');
   assert.equal(await h.page.locator('#Button_active_update_index_bacth').isDisabled(),true);
   assert.equal(await h.page.locator('#Button_activa_elimina_registro_documento').isDisabled(),true);
   assert.equal(await h.page.locator('#table_consulta_gabinete .active_view_document').count(),0);
   await h.page.evaluate(()=>__rejectQuery());
   await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='error');
   assert.match(await h.page.locator('#doc135_status').textContent(),new RegExp(scenario.message.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
   assert.match(await h.page.locator('#doc135_status').textContent(),/fixture-ref/);
   assert.equal(await h.page.locator('#table_consulta_gabinete').getAttribute('aria-busy'),'false');
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.length),0);
   await h.page.evaluate(()=>{DocuArchiGabineteApp.client.query=__recoveryQuery;});
   await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');
   await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
   assert.equal(await h.page.locator('#Button_activa_elimina_registro_documento').isDisabled(),true);
   assert.equal(await h.page.locator('#table_consulta_gabinete .active_view_document').count(),2);
  }
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: cerrar el visor de la fila conserva scroll y foco de la consulta',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{asmxClient={use:()=>({call:async()=>({message:'YES',data:[{url_iframe:'about:blank#synthetic-viewer'}]})})};});
  const opener=h.page.locator('#table_consulta_gabinete .active_view_document').first();
  await opener.click();await h.page.locator('#modal_visor_migracion_documento.show').waitFor();
  await h.page.waitForTimeout(350);
  await h.page.locator('#modal_visor_migracion_documento [data-dismiss]').first().click();
  await h.page.locator('#modal_visor_migracion_documento').waitFor({state:'hidden'});
  assert.equal(await h.page.evaluate(()=>document.body.classList.contains('modal-open')),true,'closing the child cannot unlock scroll behind the parent query');
  assert.equal(await h.page.evaluate(()=>document.getElementById('consulta_gabinete').contains(document.activeElement)),true,'focus returns to the query');
  assert.equal(await opener.evaluate(el=>document.activeElement===el),true,'the originating viewer button regains focus');
  await h.page.keyboard.press('Tab');
  assert.equal(await h.page.evaluate(()=>document.getElementById('consulta_gabinete').contains(document.activeElement)),true);
  assert.equal(await h.page.locator('#consulta_gabinete').isVisible(),true);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: Versiones real abre por teclado y raton y vuelve a la fila vigente',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.addScriptTag({path:path.join(root,'js/java_general/BootstrapTable.js')});
  await h.page.addScriptTag({path:path.join(root,'js/versiondocumento/gestion_version_documento.js')});
  await h.page.evaluate(()=>{
   window.__versionReads=[];window.__versionAlert=false;window.__versionPending=[];window.__versionDefer=false;
   window.alert_bot=()=>{window.__versionAlert=true;};
   // Only the ASMX response boundary is controlled; version component/helpers/table are real.
   $.ajax=(url,options)=>{
    __versionReads.push({url,data:options.data});
    const answer=()=>options.success({d:[url.endsWith('/Service_solicita_estructura_configuracion_gabinete')?{Error_result:'YES',id_gabinete:37}:{Error_result:'YES',ILIST_lista_detalle_version_document:[],Gabinete:'MERCANTIL'}]});
    if(__versionDefer)__versionPending.push(answer);else queueMicrotask(answer);
   };
  });
  for(const [index,width] of [1280,390,1280].entries()){
   await h.page.setViewportSize({width,height:900});
   await h.page.waitForFunction(mobile=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===mobile,width<=680);
   const more=h.page.locator('#table_consulta_gabinete .doc135-more').first();await more.click();
   const link=h.page.locator('#consulta_gabinete > .doc135-row-menu .active_view_version');
   if(index===0){await link.focus();await h.page.keyboard.press('Enter');}else await link.click();
   await h.page.locator('#modal_version_document').waitFor({state:'visible'});await h.page.waitForTimeout(350);
   assert.equal(await h.page.evaluate(()=>_JSVesrionDocumento.settings.IdImagen),101);
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length),0);
   assert.equal(await h.page.evaluate(()=>__versionReads.length),(index+1)*2);
   await h.page.locator('#modal_version_document [data-dismiss]').first().click();
   await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
   assert.equal(await more.evaluate(el=>document.activeElement===el),true,'focus returns to the visible More button, not its hidden menu item');
   assert.equal(await h.page.evaluate(()=>document.body.classList.contains('modal-open')),true);
  }
  await h.page.evaluate(()=>window.__versionDefer=true);
  await h.page.locator('#table_consulta_gabinete .doc135-more').first().click();
  await h.page.locator('#consulta_gabinete > .doc135-row-menu .active_view_version').click();
  await h.page.waitForFunction(()=>__versionPending.length===1);
  await h.page.evaluate(()=>{DocuArchiGabineteApp.state.open({id:38,name:'OTRO'});Doc135CloseRelatedViews();__versionPending.shift()();});
  await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
  assert.equal(await h.page.locator('#modal_version_document').isVisible(),false);
  assert.equal(await h.page.evaluate(()=>__versionReads.length),7,'stale metadata cannot request or render a version list');
  assert.equal(await h.page.evaluate(()=>__versionAlert),false);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: un cierre tardio del visor no devuelve foco a una fila o padre invalidado',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{asmxClient={use:()=>({call:async()=>({message:'YES',data:[{url_iframe:'about:blank#synthetic-viewer'}]})})};});
  await h.page.locator('#table_consulta_gabinete .active_view_document').first().click();
  await h.page.locator('#modal_visor_migracion_documento').waitFor({state:'visible'});await h.page.waitForTimeout(350);
  await h.page.locator('#modal_visor_migracion_documento [data-dismiss]').first().focus();
  assert.equal(await h.page.evaluate(()=>document.getElementById('modal_visor_migracion_documento').contains(document.activeElement)),true);
  await h.page.evaluate(()=>{DocuArchiGabineteApp.state.open({id:38,name:'OTRO'});Doc135CloseRelatedViews();});
  await h.page.locator('#modal_visor_migracion_documento').waitFor({state:'hidden'});
  assert.equal(await h.page.evaluate(()=>document.activeElement?.classList.contains('active_view_document')),false);
  await h.page.evaluate(()=>jQuery('#consulta_gabinete').modal('hide'));
  await h.page.locator('#consulta_gabinete').waitFor({state:'hidden'});
  assert.equal(await h.page.evaluate(()=>document.body.classList.contains('modal-open')),false);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: controles generales conservan modo, campo y literales con Enter y Buscar',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{
   // Progress and alert painting are boundaries; production click/Enter handlers and query table run unchanged.
   spinner={mostrarProgresBar(){},showOnButton(){},hideOnButton(){},ocultarProgresBar(){}};
   window.delete_alert_boot=()=>{};window.__generalWarnings=[];window.alert_bot=message=>__generalWarnings.push(message);
   InitEventPage();
  });
  let previous=await h.page.evaluate(()=>__fixtureCalls.length);
  for(const [index,term] of ['A','000','0005','Z'.repeat(256),"ÁRBOL O'BRIEN%_"].entries()){
   const mode=['Contiene','Exacto','Prefijo'][index%3];
   await h.page.locator('#doc135_search_field').selectOption('MATRICULA');
   await h.page.locator('#doc135_search_mode').selectOption(mode);
   await h.page.locator('#textBox_buequeda_general_gabinete').fill(term);
   if(index%2===0)await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');else await h.page.locator('#BtnsearchgabineteGeneral').click();
   await h.page.waitForFunction(count=>__fixtureCalls.length===count&&DocuArchiGabineteApp.state.phase==='ready',++previous);
   const request=await h.page.evaluate(()=>__fixtureCalls.at(-1));
   assert.equal(request.Termino,term);assert.equal(request.ModoTexto,mode);assert.equal(request.CampoTexto,'MATRICULA');
   assert.equal(request.TipoConsulta,'General');assert.equal(request.IdGabinete,37);assert.equal(request.TamanoPagina,50);assert.equal(request.Cursor,null);
   assert.deepEqual(request.Filtros,[]);assert.deepEqual(request.Orden,{Campo:'ID',Direccion:'ASC'});
   assert.equal(await h.page.locator('#doc135_criteria_value').textContent().then(value=>value.includes(term)),true);
  }
  const value=h.page.locator('#textBox_buequeda_general_gabinete');
  await value.fill('Z'.repeat(256));await value.press('End');await value.press('Z');
  assert.equal((await value.inputValue()).length,256,'native maximum prevents a 257th typed character');
  await h.page.locator('#doc135_search_field').selectOption('');
  await h.page.locator('#doc135_search_mode').selectOption('Exacto');await value.fill('0005');await value.press('Enter');
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),previous,'exact mode without a field is rejected before transport');
  assert.match(await h.page.locator('#doc135_status').textContent(),/Seleccione un campo/);
  assert.deepEqual(await h.page.evaluate(()=>__generalWarnings),[]);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: orientacion horizontal dentro de iframe conserva paginador y cierres alcanzables',async()=>{
 const h=await responsiveCabinetFixture(true,true);try{
  for(const viewport of [{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:600,height:800},{width:680,height:800},{width:768,height:800},{width:800,height:800},{width:1024,height:768},{width:1280,height:900},{width:1440,height:900},{width:844,height:390},{width:568,height:320}]){
  await h.hostPage.setViewportSize(viewport);
  await h.page.waitForTimeout(80);
  for(const selector of ['#BtnsearchgabineteGeneral','#doc135_page_size','.doc135-close-query']){
   const control=h.page.locator(selector);await control.scrollIntoViewIfNeeded();const box=await control.boundingBox();
   const layout=await h.page.evaluate(()=>{const rect=id=>{const el=document.querySelector(id),style=getComputedStyle(el);return {height:el.clientHeight,display:style.display,overflow:style.overflow,heightStyle:style.height};};return {visible:document.getElementById('consulta_gabinete').style.getPropertyValue('--doc135-visible-height'),dialog:rect('#consulta_gabinete .modal-dialog'),content:rect('#consulta_gabinete .modal-content-fullscreen'),body:rect('#consulta_gabinete .doc135-consulta-body')};});
   assert.ok(box&&box.y>=0&&box.y+box.height<=viewport.height+1,'control must fit the visible parent viewport: '+selector+' '+JSON.stringify({box,layout}));
  }
  assert.equal(await h.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.map(row=>row.ID)),[101,102]);
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),1);
  for(const [toggle,items] of [['#table_consulta_gabinete .doc135-more','#consulta_gabinete > .doc135-row-menu .dropdown-item'],['#doc135_export_options','#doc135_export_page,#btn_dow_load_gabonete']]){
   await h.page.locator(toggle).first().click();
   for(const item of await h.page.locator(items).all()){const rect=await item.boundingBox();assert.ok(rect&&rect.y>=0&&rect.y+rect.height<=viewport.height+1,'menu item must fit parent: '+JSON.stringify({viewport,rect}));assert.equal(await item.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}),true,'menu item receives pointer');}
   await h.hostPage.keyboard.press('Escape');
   assert.equal(await h.page.locator('#consulta_gabinete').evaluate(el=>el.classList.contains('show')),true,'Escape closes the dropdown before the query');
  }
  }
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: avanzada sugerencias y detalle son alcanzables con tactil e iframe bajo',async()=>{
 const h=await responsiveCabinetFixture(true,true,true);try{
  await h.page.addScriptTag({path:path.join(root,'js/java_general/general_control_java.js')});
  await h.page.addScriptTag({content:'class SpinnerManager {}\nclass ASMXClient {}'});
  await h.page.addScriptTag({path:path.join(root,'js/Docuarchi/JSOptionConsultaGabinete.js')});
  await h.page.evaluate(async()=>{
   window.__layoutCriteria=JSON.parse(JSON.stringify(DocuArchiGabineteApp.state.criteria));
   DocuArchiGabineteApp.client.suggestions=async()=>({Estado:'Ready',Sugerencias:['00051001','00051002']});
   _JSPopupBusquedaGabinete=new JSPopupBusquedaGabinete({NameControlPadre:'div_consulta_gabinetes_migracion',NameClassControlGroup:'responsive'});
   _JSPopupBusquedaGabinete.ArregloEstructuraControles=[{name_campo:'MATRICULA',tipo_campo:'INT',aleas_campo:'MATRICULA',campo_tip:'1',disable_campo:1,Tom_alow:null,obligatorio_campo:0,alow_null:1,max_leng_campo:100,control_tip_correo:0,name_campo_id:'MATRICULA'}];
   await _JSPopupBusquedaGabinete._AddCotntrolSearch();
  });
  const reachable=async(selector,height)=>{
   const element=h.page.locator(selector);await element.scrollIntoViewIfNeeded();const box=await element.boundingBox();
   assert.ok(box&&box.y>=0&&box.y+box.height<=height+1,'control outside visible parent: '+selector+' '+JSON.stringify(box));
   assert.equal(await element.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}),true,'control receives pointer: '+selector);
  };
  for(const viewport of [{width:844,height:390},{width:568,height:320},{width:320,height:568},{width:390,height:844}]){
   await h.hostPage.setViewportSize(viewport);await h.page.waitForTimeout(80);
   await h.page.evaluate(()=>jQuery('#modal_option_search_gabinete').modal('show'));await h.page.waitForTimeout(350);
   for(const selector of ['#modal_option_search_gabinete .modal-header [data-dismiss]','#MATRICULA_responsive','#Button_search_gabinete','#modal_option_search_gabinete .modal-footer input[value="Cerrar"]'])await reachable(selector,viewport.height);
   await h.page.locator('#MATRICULA_responsive').fill('0005');
   await h.page.locator('#MATRICULA_responsive_doc135_suggestions [role=option]').last().waitFor({state:'visible'});
   await reachable('#MATRICULA_responsive_doc135_suggestions [role=option]:last-child',viewport.height);
   await h.page.locator('#MATRICULA_responsive_doc135_suggestions [role=option]').last().tap();
   assert.equal(await h.page.locator('#MATRICULA_responsive').inputValue(),'00051002');
   await h.page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').tap();
   await h.page.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
   await h.page.evaluate(async()=>{await DocuArchiGabineteApp.table.run(__layoutCriteria);DocuArchiGabineteApp.state.rows[0].RAZONSOCIAL='TEXTO LARGO '.repeat(150);});
   await h.page.locator('#table_consulta_gabinete .active_view_detail_row').first().tap();await h.page.waitForTimeout(350);
   await reachable('#doc135_detail .modal-header [data-dismiss]',viewport.height);
   await reachable('#doc135_detail .modal-footer [data-dismiss]',viewport.height);
   assert.equal(await h.page.locator('#doc135_detail').evaluate(el=>el.scrollWidth<=innerWidth+1),true);
   await h.page.locator('#doc135_detail .modal-footer [data-dismiss]').tap();await h.page.locator('#doc135_detail').waitFor({state:'hidden'});
  }
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

async function nativeRecoveryFixture() {
 const http=require('node:http');let template;
 const transport={mode:'success',held:[],posts:0,heldReady:null};
 const queryPath='/doc135-recovery/GabineteQueryRead.ashx?operation=query';
 const server=http.createServer((request,response)=>{
  request.resume();
  if(request.method==='GET'){
   response.writeHead(request.url==='/expired-login'?200:404,{'Content-Type':'text/html'});response.end('<p>Fixture de acceso terminado</p>');return;
  }
  if(request.method!=='POST'||request.url!==queryPath){response.writeHead(404);response.end();return;}
  transport.posts++;
  const send=({status=200,headers={},json,body=''})=>{
   if(response.destroyed)return;
   response.writeHead(status,{'Content-Type':json?'application/json':'text/plain',...headers});response.end(json?JSON.stringify(json):body);
  };
  if(transport.mode==='held'||transport.mode==='old'){
   transport.held.push({abort:async()=>response.destroy(),fulfill:async value=>send(value)});transport.heldReady?.();return;
  }
  if(transport.mode==='redirect'){send({status:302,headers:{location:'/expired-login'}});return;}
  if(/^http\d+$/.test(transport.mode)){send({status:Number(transport.mode.slice(4)),body:'INTERNAL_FIXTURE_MUST_NOT_REACH_UI'});return;}
  if(transport.mode==='json'){send({body:'<html>INTERNAL_FIXTURE_MUST_NOT_REACH_UI</html>'});return;}
  if(transport.mode==='envelope'){send({json:{d:{Estado:'Error',Error:{Codigo:'GAB_QUERY_UNAVAILABLE',MensajeVisible:'La consulta no esta disponible.'},Correlacion:'fixture-ref-native'}}});return;}
  const data=transport.mode==='empty'?{...template,Estado:'Empty',Filas:[]}:transport.mode==='new'?{...template,Filas:[{...template.Filas[0],ID:202}]}:template;
  send({json:{d:data}});
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const origin='http://127.0.0.1:'+server.address().port;
 const closeServer=async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));};
 let h;
 try{
  h=await responsiveCabinetFixture(true,false,false,origin+'/doc135-recovery-host');
  template=await h.page.evaluate(()=>({Estado:'Ready',Filas:DocuArchiGabineteApp.state.rows,Columnas:DocuArchiGabineteApp.state.columns,TieneMas:false}));
  await h.page.route(url=>url.href===origin+queryPath,route=>transport.mode==='network'?route.abort('failed'):route.continue());
  await h.page.evaluate(base=>{const client=DocuArchiGabineteApp.client,nativeFetch=client.fetch;window.__recoveryDispatches=0;client.fetch=(...args)=>{window.__recoveryDispatches++;return nativeFetch(...args);};client.baseUrl=base;client.readBaseUrl=base+'GabineteQueryRead.ashx';client.query=DocuArchiGabinete.QueryClient.prototype.query;},origin+'/doc135-recovery/');
  const submit=async term=>{await h.page.locator('#textBox_buequeda_general_gabinete').fill(term);await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');};
  const settled=()=>h.page.waitForFunction(()=>['ready','empty','error'].includes(DocuArchiGabineteApp.state.phase));
  const close=async()=>{await h.browser.close();await closeServer();};
  return {...h,transport,template,submit,settled,close};
 }catch(error){await h?.browser.close();await closeServer();throw error;}
}

test('Chromium HTTP: errores y vacio atraviesan cliente/estado/tabla reales y permiten recuperar',async()=>{
 const h=await nativeRecoveryFixture();try{
  for(const scenario of [
   {mode:'empty',phase:'empty',message:/No se encontraron/},
   {mode:'network',phase:'error',message:/No fue posible conectar/},
   {mode:'http401',phase:'error',message:/sesión ha terminado/},
   {mode:'redirect',phase:'error',message:/sesión ha terminado/},
   {mode:'http403',phase:'error',message:/No tiene permiso/},
   {mode:'http503',phase:'error',message:/No fue posible completar/},
   {mode:'json',phase:'error',message:/No fue posible interpretar/},
   {mode:'envelope',phase:'error',message:/fixture-ref-native/}
  ]){
   h.transport.mode='success';await h.submit('RECUPERADA');await h.settled();
   await h.page.locator('#table_consulta_gabinete tbody input[name="btSelectItem"]').first().check();
   assert.equal(await h.page.locator('#Button_active_update_index_bacth').isDisabled(),false);
   const before=h.transport.posts,dispatches=await h.page.evaluate(()=>__recoveryDispatches);h.transport.mode=scenario.mode;await h.submit('FALLO_CONTROLADO');await h.settled();
   assert.equal(h.transport.posts,before+(scenario.mode==='network'?0:1),scenario.mode);
   assert.equal(await h.page.evaluate(()=>__recoveryDispatches),dispatches+1,'one native fetch dispatch for '+scenario.mode);
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),scenario.phase);
   assert.match(await h.page.locator('#doc135_status').textContent(),scenario.message,scenario.mode);
   assert.equal(await h.page.locator('#doc135_status').textContent().then(text=>text.includes('INTERNAL_FIXTURE')),false);
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.length),0);
   assert.equal(await h.page.locator('#table_consulta_gabinete .active_view_document').count(),0);
   assert.equal(await h.page.locator('#Button_active_update_index_bacth').isDisabled(),true);
   assert.equal(await h.page.locator('#Button_activa_elimina_registro_documento').isDisabled(),true);
   assert.equal(await h.page.locator('#doc135_export_options').isDisabled(),true);
   assert.equal(await h.page.locator('#table_consulta_gabinete').getAttribute('aria-busy'),'false');
   h.transport.mode='success';await h.page.locator('#doc135_first').click();await h.settled();
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'ready');
   assert.equal(await h.page.locator('#table_consulta_gabinete .active_view_document').count(),2);
   assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.table.selectedRows().length),0);
  }
  assert.deepEqual(h.errors,[]);
 }finally{await h.close();}
});

test('Chromium HTTP: limite de 15 segundos cancela el fetch real y libera acciones sin filas antiguas',async()=>{
 const h=await nativeRecoveryFixture();try{
  await h.page.clock.install({time:new Date('2026-12-17T12:00:00Z')});await h.page.clock.pauseAt(new Date('2026-12-17T12:00:01Z'));
  h.transport.mode='held';const held=new Promise(resolve=>h.transport.heldReady=resolve);
  await h.submit('DEADLINE');await held;
  await h.page.clock.fastForward(14999);
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'loading');
  assert.equal(await h.page.locator('#doc135_export_options').isDisabled(),true);
  await h.page.clock.fastForward(1);
  for(let i=0;i<80;i++){if(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase==='error'))break;await new Promise(resolve=>setTimeout(resolve,20));}
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'error');
  assert.match(await h.page.locator('#doc135_status').textContent(),/superó el tiempo permitido/);
  assert.equal(await h.page.locator('#table_consulta_gabinete').getAttribute('aria-busy'),'false');
  assert.equal(await h.page.locator('#table_consulta_gabinete .active_view_document').count(),0);
  await Promise.all(h.transport.held.splice(0).map(route=>route.abort().catch(()=>{})));
  await h.page.clock.resume();h.transport.mode='success';await h.submit('RECUPERADA');await h.settled();
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'ready');assert.deepEqual(h.errors,[]);
 }finally{await h.close();}
});

test('Chromium HTTP: cancelar una lectura antigua no reemplaza el exito de la siguiente',async()=>{
 const h=await nativeRecoveryFixture();try{
  h.transport.mode='old';const held=new Promise(resolve=>h.transport.heldReady=resolve);
  await h.submit('ANTIGUA');await held;
  h.transport.mode='new';await h.submit('NUEVA');await h.settled();
  assert.deepEqual(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.map(row=>row.ID)),[202]);
  await Promise.all(h.transport.held.splice(0).map(route=>route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'},body:'OLD_FAILURE_FIXTURE'}).catch(()=>{})));
  await h.page.waitForTimeout(50);
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'ready');
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.criteria.Termino),'NUEVA');
  assert.deepEqual(await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows.map(row=>row.ID)),[202]);
  assert.equal(await h.page.locator('#doc135_status').textContent().then(text=>text.includes('OLD_FAILURE')),false);
  assert.deepEqual(h.errors,[]);
 }finally{await h.close();}
});

test('Chromium HTTP: biblioteca ausente comunica el fallo y recargarla permite pintar la siguiente consulta',async()=>{
 const h=await nativeRecoveryFixture();try{
  await h.page.evaluate(()=>{DocuArchiGabineteApp.table.clear();window.__originalTablePlugin=jQuery.fn.bootstrapTable;delete jQuery.fn.bootstrapTable;});
  await h.submit('SIN_BIBLIOTECA');await h.settled();
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'error');
  assert.match(await h.page.locator('#doc135_status').textContent(),/No fue posible cargar la tabla/);
  assert.equal(await h.page.locator('#table_consulta_gabinete').getAttribute('aria-busy'),'false');
  assert.equal(await h.page.locator('#table_consulta_gabinete .active_view_document').count(),0);
  await h.page.evaluate(()=>{jQuery.fn.bootstrapTable=__originalTablePlugin;});await h.submit('RECUPERADA');await h.settled();
  assert.equal(await h.page.evaluate(()=>DocuArchiGabineteApp.state.phase),'ready');assert.deepEqual(h.errors,[]);
 }finally{await h.close();}
});


test('Chromium: autocomplete nativo aplicado no repite consulta al salir del campo y permite abrir detalle',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{
   const app=DocuArchiGabineteApp;
   app.client.suggestions=async()=>({Estado:'Ready',Sugerencias:['00051001','00051002']});
   const input=document.getElementById('textBox_buequeda_general_gabinete');
   app.suggestionCleanups.push(DocuArchiGabinete.bindAutocomplete(input,app.client,app.state,value=>EventSolicitaConsultaGeneralGabinete(value,2),{getField:()=>document.getElementById('doc135_search_field').value||null}));
  });
  await h.page.locator('#doc135_search_field').selectOption('MATRICULA');
  const input=h.page.locator('#textBox_buequeda_general_gabinete');
  const before=await h.page.evaluate(()=>__fixtureCalls.length);
  await input.fill('00051001');await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').first().waitFor({state:'attached'});await input.press('Enter');
  await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.criteria.Termino==='00051001');
  assert.equal(await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').count(),0,'starting the document query cancels suggestions');
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);
  await input.press('Tab');
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1,'blur of an already applied suggestion cannot dispatch another query');
  await h.page.locator('#table_consulta_gabinete .active_view_detail_row').first().click();
  await h.page.locator('#doc135_detail.show').waitFor({state:'visible'});
  await h.page.waitForFunction(()=>{const modal=jQuery('#doc135_detail').data('bs.modal');return modal?._isShown&&!modal._isTransitioning;});
  await h.page.locator('#doc135_detail .modal-footer [data-dismiss]').click();await h.page.locator('#doc135_detail').waitFor({state:'hidden'});
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);
  // A different selection and an explicit refresh still perform their queries.
  await input.fill('00051002');
  await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').first().waitFor({state:'attached'});
  await input.press('Tab');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready'&&DocuArchiGabineteApp.state.criteria.Termino==='00051002');
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+2);
  await input.focus();await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+3);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


test('Chromium: detalle largo en iframe mantiene el cierre visible despues de cerrar por el pie y reabrir',async()=>{
 const h=await responsiveCabinetFixture(true,true);try{
  // Reproduce the legacy fade transform observed in the IIS page cascade.
  await h.page.addStyleTag({content:'.modal.fade .modal-dialog { transform:translate(0,-25%); }'});
  await h.page.evaluate(()=>{
   const state=DocuArchiGabineteApp.state;
   for(let index=0;index<36;index++){const field='CAMPO_FIXTURE_'+index;state.columns.push({field,title:'Campo '+index,visible:true,viisble_sql:1});state.rows[0][field]='Texto de prueba '.repeat(15);}
  });
  const opener=h.page.locator('#table_consulta_gabinete .active_view_detail_row').first();
  for(let cycle=0;cycle<4;cycle++){
   await opener.click();await h.page.waitForFunction(()=>document.querySelector('#doc135_detail .modal-header button')===document.activeElement);
   const geometry=await h.page.locator('#doc135_detail .modal-header button').evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {visible:b.top>=0&&b.bottom<=innerHeight,hit:hit===el||el.contains(hit)};});
   assert.deepEqual(geometry,{visible:true,hit:true});
   await h.page.locator('#doc135_detail .modal-footer [data-dismiss]').click();await h.page.locator('#doc135_detail.show').waitFor({state:'hidden'});
   await h.page.waitForFunction(()=>document.activeElement?.classList.contains('active_view_detail_row'));
   assert.equal(await h.page.locator('#consulta_gabinete').isVisible(),true);
  }
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


for(const viewport of [{width:1280,height:900},{width:390,height:844},{width:844,height:390}])test('Chromium: panel de busqueda colapsable conserva datos y espacio '+viewport.width+'x'+viewport.height,async()=>{
 const h=await responsiveCabinetFixture(true,true);try{
  await h.hostPage.setViewportSize(viewport);
  const input=h.page.locator('#textBox_buequeda_general_gabinete'),toggle=h.page.locator('#doc135_toggle_search');
  await input.fill('0005');await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
  await h.page.locator('#table_consulta_gabinete tbody input[name="btSelectItem"]').first().check();
  const snapshot=()=>h.page.evaluate(()=>{const s=DocuArchiGabineteApp.state;return {generation:s.generation,criteria:s.criteria,ids:s.rows.map(r=>r.ID),selected:DocuArchiGabineteApp.table.selectedRows().map(r=>r.ID),value:document.getElementById('textBox_buequeda_general_gabinete').value,field:document.getElementById('doc135_search_field').value,mode:document.getElementById('doc135_search_mode').value,calls:__fixtureCalls.length};});
  const before=await snapshot(),caption=await h.page.locator('#doc135_criteria_value').textContent();
  const measure=()=>h.page.evaluate(()=>({panel:document.getElementById('tool_bar_version_document').getBoundingClientRect().height,results:document.getElementById('Contenedorderecho').getBoundingClientRect().height}));
  const expanded=await measure();await toggle.click();await h.page.waitForFunction(()=>document.getElementById('doc135_search_controls').hidden);
  await h.page.waitForFunction(()=>document.getElementById('doc135_toggle_search').getAttribute('aria-expanded')==='false');
  const collapsed=await measure();assert.ok(collapsed.panel<expanded.panel-40,'collapse must release vertical space');
  if(viewport.width===1280)assert.ok(collapsed.results>expanded.results+40,'desktop results must grow');
  assert.deepEqual(await snapshot(),before);assert.equal(await h.page.locator('#doc135_criteria').isVisible(),true);assert.equal(await h.page.locator('#doc135_criteria_value').textContent(),caption);
  assert.equal(await toggle.getAttribute('aria-label'),'Mostrar búsqueda');assert.equal(await toggle.evaluate(el=>el===document.activeElement),true);
  await toggle.press('Enter');await h.page.waitForFunction(()=>!document.getElementById('doc135_search_controls').hidden);assert.deepEqual(await snapshot(),before);
  await toggle.press('Space');await h.page.waitForFunction(()=>document.getElementById('doc135_search_controls').hidden);assert.deepEqual(await snapshot(),before);
  await toggle.press('Enter');await h.page.waitForFunction(()=>!document.getElementById('doc135_search_controls').hidden);
  await input.focus();await h.page.evaluate(()=>DocuArchiGabineteApp.setSearchCollapsed(true));assert.equal(await toggle.evaluate(el=>el===document.activeElement),true);assert.deepEqual(await snapshot(),before);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: contraer un borrador con sugerencias no lo consulta y reabrir mantiene un solo autocomplete',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{
   const app=DocuArchiGabineteApp,input=document.getElementById('textBox_buequeda_general_gabinete');window.__collapseSuggestions=0;
   app.client.suggestions=async()=>{__collapseSuggestions++;return {Estado:'Ready',Sugerencias:['00051001','00051002']};};
   app.bindGeneralSuggestions=()=>{app.disposeGeneralSuggestions();app.generalSuggestionCleanup=DocuArchiGabinete.bindAutocomplete(input,app.client,app.state,value=>EventSolicitaConsultaGeneralGabinete(value,2));};app.bindGeneralSuggestions();
  });
  const input=h.page.locator('#textBox_buequeda_general_gabinete'),toggle=h.page.locator('#doc135_toggle_search');
  await input.fill('00051001');await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').first().waitFor({state:'attached'});
  const before=await h.page.evaluate(()=>__fixtureCalls.length);await toggle.click();
  assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before);assert.equal(await input.inputValue(),'00051001');assert.equal(await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions').count(),0);
  for(let cycle=0;cycle<4;cycle++){await toggle.click();await toggle.click();}
  await toggle.click();const suggestions=await h.page.evaluate(()=>__collapseSuggestions);await input.fill('00051002');
  await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').first().waitFor({state:'attached'});
  assert.equal(await h.page.evaluate(()=>__collapseSuggestions),suggestions+1,'one request after repeated expand/collapse');
  await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


test('Chromium: errores catalogados muestran codigo mensaje y referencia sin HTML y permiten corregir',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  const codes=['INVALID','FORBIDDEN','SESSION_EXPIRED','CURSOR_EXPIRED','TIMEOUT','UNAVAILABLE','INVALID_RESPONSE'];
  for(const suffix of codes){
   const code='GAB_QUERY_'+suffix;
   await h.page.evaluate(code=>{const app=DocuArchiGabineteApp;app.client.query=async()=>({Estado:'Error',Correlacion:'diag-16.11',Error:{Codigo:code,MensajeVisible:'Mensaje completo de prueba: revise el criterio <img src=x onerror=bad()>.',EsReintentable:false}});},code);
   await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');
   await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='error');
   const status=h.page.locator('#doc135_status');
   assert.equal(await status.textContent(),code+': Mensaje completo de prueba: revise el criterio <img src=x onerror=bad()>. Referencia: diag-16.11');
   assert.equal(await status.locator('img').count(),0);assert.equal(await h.page.locator('#table_consulta_gabinete').getAttribute('aria-busy'),'false');
   assert.equal(await h.page.locator('#Button_activa_elimina_registro_documento').isDisabled(),true);
   await h.page.evaluate(()=>{DocuArchiGabineteApp.client.query=async()=>({Estado:'Empty',Filas:[],Columnas:[],TieneMas:false});});
   await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='empty');
   assert.match(await status.textContent(),/No se encontraron registros/);assert.doesNotMatch(await status.textContent(),/diag-16.11|GAB_QUERY_/);
  }
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

for(const presentation of ['native','listbox'])test('Chromium: diagnostico completo de sugerencias '+presentation+' no bloquea escritura ni revive errores antiguos',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(presentation=>{
   const app=DocuArchiGabineteApp,input=document.getElementById('textBox_buequeda_general_gabinete');
   app.disposeSuggestions();input.setAttribute('aria-describedby','doc135_query_hint');window.__errorSuggestionCalls=0;window.__errorMode='public';window.__errorPending=[];
   app.client.suggestions=async()=>{__errorSuggestionCalls++;if(__errorMode==='deferred')return new Promise((resolve,reject)=>__errorPending.push({resolve,reject}));if(__errorMode==='invalid')return {Estado:'Unknown',Sugerencias:[],Correlacion:'diag-invalid'};if(__errorMode==='private')throw new Error('SECRET_SQL connection=password');if(__errorMode==='abort')throw Object.assign(new Error('SECRET_ABORT'),{name:'AbortError'});if(__errorMode==='public')return {Estado:'Error',Correlacion:'diag-suggest',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'Sugerencias demoradas. Use un valor mas preciso <b>literal</b>.'}};return {Estado:'Empty',Sugerencias:[]};};
   window.__disposeErrorSuggestions=DocuArchiGabinete.bindAutocomplete(input,app.client,app.state,null,{presentation:presentation==='native'?undefined:'listbox',getField:()=>null});
  },presentation);
  const input=h.page.locator('#textBox_buequeda_general_gabinete'),hint=h.page.locator('#textBox_buequeda_general_gabinete_doc135_hint');
  await input.fill('ERROR');await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint')?.textContent.includes('GAB_QUERY_TIMEOUT'));
  assert.equal(await hint.textContent(),'GAB_QUERY_TIMEOUT: Sugerencias demoradas. Use un valor mas preciso <b>literal</b>. Referencia: diag-suggest Puedes escribir el valor.');
  assert.equal(await hint.locator('b').count(),0);assert.equal(await hint.getAttribute('role'),'status');assert.match(await input.getAttribute('aria-describedby'),/doc135_query_hint/);
  await h.page.evaluate(()=>__errorMode='empty');await input.fill('VACIO');await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('Sin coincidencias'));
  await h.page.evaluate(()=>__errorMode='invalid');await input.fill('INVALIDO');await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('GAB_QUERY_INVALID_RESPONSE'));
  assert.match(await hint.textContent(),/diag-invalid/);
  await h.page.evaluate(()=>__errorMode='private');await input.fill('PRIVADO');await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('GAB_QUERY_UNAVAILABLE'));
  assert.doesNotMatch(await hint.textContent(),/SECRET|password|connection/);
  await h.page.evaluate(()=>__errorMode='abort');await input.fill('CANCELADO');await h.page.waitForFunction(()=>__errorSuggestionCalls===5);await h.page.waitForTimeout(40);assert.equal(await hint.textContent(),'');
  await h.page.evaluate(()=>__errorMode='deferred');await input.fill('ANTERIOR');await h.page.waitForFunction(()=>__errorPending.length===1);
  await h.page.evaluate(()=>__errorMode='public');await input.fill('ACTUAL');await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('diag-suggest'));
  const current=await hint.textContent();await h.page.evaluate(()=>__errorPending[0].reject(Object.assign(new Error('Viejo'),{code:'GAB_QUERY_FORBIDDEN'})));await h.page.waitForTimeout(60);assert.equal(await hint.textContent(),current);
  await h.page.evaluate(()=>__disposeErrorSuggestions());assert.equal(await input.getAttribute('aria-describedby'),'doc135_query_hint');assert.equal(await hint.count(),0);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


async function versionPanelFixture(framed=false){
 const h=await responsiveCabinetFixture(true,framed);
 await h.page.addScriptTag({path:path.join(root,'js/java_general/BootstrapTable.js')});
 await h.page.addScriptTag({path:path.join(root,'js/versiondocumento/gestion_version_documento.js')});
 await h.page.evaluate(()=>{
  window.__versionTest={mode:'empty',calls:[],pending:[],alerts:[]};window.alert_bot=message=>__versionTest.alerts.push(message);
  $.ajax=(url,options)=>{
   const record={url,options};__versionTest.calls.push(record);
   const answer=()=>{
    if(__versionTest.mode==='timeout')return options.error({status:0},'timeout');
    if(__versionTest.mode==='network')return options.error({status:500,responseText:'SECRET_BACKEND'},'error');
    const metadata=url.endsWith('/Service_solicita_estructura_configuracion_gabinete');
    if(url.endsWith('/Service_solicita_documentos_version'))return options.success({d:[{Error_result:'YES',url_iframe:'about:blank#version-'+JSON.parse(options.data).id_registro_version}]});
    const rows=__versionTest.mode==='rows'?[{id_registro_version:5,id_version_doc:1,fecha_registro_version:'2026-12-18',ESTADO_ACTIVO_GABINETE:1,IconoAsome:'fa-file-pdf'}]:[];
    options.success({d:[__versionTest.mode==='error'?{Error_result:'SECRET_BACKEND'}:metadata?{Error_result:'YES',id_gabinete:37}:{Error_result:'YES',ILIST_lista_detalle_version_document:rows,Gabinete:'MERCANTIL'}]});
   };
   if(__versionTest.mode==='deferred'||(__versionTest.mode==='previewDeferred'&&url.endsWith('/Service_solicita_documentos_version'))) __versionTest.pending.push(answer);else queueMicrotask(answer);
   return {abort(){record.aborted=true;options.error({status:0},'abort');}};
  };
 });
 h.openVersions=async()=>{await h.page.locator('#table_consulta_gabinete .doc135-more').first().click();await h.page.locator('#consulta_gabinete > .doc135-row-menu .active_view_version').click();};
 return h;
}

test('Chromium: Versiones muestra carga inmediata y cerrar invalida la lectura pendiente',async()=>{
 const h=await versionPanelFixture();try{
  await h.page.evaluate(()=>__versionTest.mode='deferred');await h.openVersions();await h.page.waitForFunction(()=>__versionTest.pending.length===1);
  assert.equal(await h.page.locator('#doc135_versions_status').count(),1,'loading must exist before metadata completes');
  assert.match(await h.page.locator('#doc135_versions_status').textContent(),/Consultando versiones/);
  await h.page.waitForTimeout(350);assert.equal(await h.page.locator('#modal_version_document').getAttribute('aria-busy'),'true');
  await h.page.locator('#modal_version_document [data-dismiss]').first().click();await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
  assert.equal(await h.page.evaluate(()=>__versionTest.calls[0].aborted),true);
  await h.page.evaluate(()=>{__versionTest.mode='rows';__versionTest.pending.shift()();});await h.page.waitForTimeout(50);
  assert.equal(await h.page.evaluate(()=>__versionTest.calls.length),1,'closed metadata cannot start another read');assert.equal(await h.page.locator('#modal_version_document').isVisible(),false);
  assert.equal(await h.page.locator('#table_consulta_gabinete .doc135-more').first().evaluate(e=>document.activeElement===e),true);
  assert.deepEqual(await h.page.evaluate(()=>__versionTest.alerts),[]);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: Versiones distingue vacio error timeout y recuperacion en escritorio y movil',async()=>{
 const h=await versionPanelFixture(true);try{
  for(const size of [{width:1280,height:900},{width:390,height:844},{width:844,height:390}]){
   await h.hostPage.setViewportSize(size);await h.page.waitForFunction(mobile=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===mobile,size.width<=680);
   for(const mode of ['empty','error','network','timeout','rows']){
    await h.page.evaluate(mode=>__versionTest.mode=mode,mode);await h.openVersions();
    await h.page.waitForFunction(()=>['empty','error','ready'].includes(document.getElementById('modal_version_document')?.dataset.doc135VersionPhase));
    const phase=mode==='rows'?'ready':mode==='empty'?'empty':'error';assert.equal(await h.page.locator('#modal_version_document').getAttribute('data-doc135-version-phase'),phase);
    const text=await h.page.locator('#doc135_versions_status').textContent();assert.doesNotMatch(text,/SECRET|responseText/);
    assert.match(text,phase==='empty'?/no tiene versiones/:phase==='ready'?/Seleccione una/:/No fue posible consultar/);
    assert.equal(await h.page.locator('#modal_version_document').getAttribute('aria-busy'),'false');
    if(phase==='ready'){
     assert.equal(await h.page.evaluate(()=>jQuery('#tabl_lista_version_documento').bootstrapTable('getData').length),1);
     assert.equal(await h.page.evaluate(()=>_JSVesrionDocumento.settings.IdImagen),101);
     const payload=await h.page.evaluate(()=>JSON.parse(__versionTest.calls.at(-1).options.data));assert.deepEqual(payload,{id_imagen:101,id_gabinete:37});
     await h.page.waitForTimeout(50);
     const height=await h.page.locator('#content_tabl_lista_version_documento').evaluate(e=>e.clientHeight);assert.ok(height>=120,'version list stays scrollable in short iframe');
     assert.ok(await h.page.locator('#content_view_version_documento').evaluate(e=>e.clientHeight)>=120,'preview keeps usable height');
     const artifacts=process.env.DOC135_VERSION_ARTIFACT_DIR;if(artifacts){fs.mkdirSync(artifacts,{recursive:true});await h.page.locator('#modal_verson_dcoument_full_screen').screenshot({path:path.join(artifacts,'ready-'+size.width+'.png')});}
    }else assert.equal(await h.page.locator('#content_view_version_documento').isVisible(),false);
    await h.page.waitForTimeout(350);
    const close=h.page.locator('#modal_version_document [data-dismiss]').first();const bounds=await close.boundingBox();assert.ok(bounds&&bounds.y>=0&&bounds.y+bounds.height<=size.height);
    await close.focus();await close.press('Escape');await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
    assert.equal(await h.page.evaluate(()=>document.body.classList.contains('modal-open')),true);assert.equal(await h.page.locator('#table_consulta_gabinete .doc135-more').first().evaluate(e=>document.activeElement===e),true);
   }
  }
  assert.deepEqual(await h.page.evaluate(()=>__versionTest.alerts),[]);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


test('Chromium: visor de Versiones usa su callback y descarta una respuesta tras cerrar y reabrir',async()=>{
 const h=await versionPanelFixture();try{
  await h.page.evaluate(()=>__versionTest.mode='rows');await h.openVersions();await h.page.waitForFunction(()=>document.getElementById('modal_version_document').dataset.doc135VersionPhase==='ready');await h.page.waitForTimeout(350);
  await h.page.locator('#tabl_lista_version_documento .active_version_document_view_document').first().click();
  await h.page.waitForFunction(()=>document.getElementById('Iframe_document_visor_version').getAttribute('src')==='about:blank#version-5');
  const calls=await h.page.evaluate(()=>__versionTest.calls.length);assert.equal(calls,3);
  await h.page.evaluate(()=>__versionTest.mode='previewDeferred');await h.page.locator('#tabl_lista_version_documento .active_version_document_view_document').first().click();await h.page.waitForFunction(()=>__versionTest.pending.length===1);
  await h.page.locator('#modal_version_document [data-dismiss]').first().click();await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
  await h.page.evaluate(()=>__versionTest.mode='empty');await h.openVersions();await h.page.waitForFunction(()=>document.getElementById('modal_version_document').dataset.doc135VersionPhase==='empty');
  await h.page.evaluate(()=>__versionTest.pending.shift()());await h.page.waitForTimeout(80);
  assert.equal(await h.page.locator('#Iframe_document_visor_version').getAttribute('src'),'about:blank');assert.match(await h.page.locator('#doc135_versions_status').textContent(),/no tiene versiones/);
  // Table events from the existing callbacks update the presentation without a server mutation.
  await h.page.evaluate(()=>jQuery('#tabl_lista_version_documento').bootstrapTable('insertRow',{index:0,row:{id_registro_version:6,id_version_doc:2,fecha_registro_version:'2026-12-18',ESTADO_ACTIVO_GABINETE:1,IconoAsome:'fa-file'}}));
  await h.page.waitForFunction(()=>document.getElementById('modal_version_document').dataset.doc135VersionPhase==='ready');
  await h.page.evaluate(()=>jQuery('#tabl_lista_version_documento').bootstrapTable('remove',{field:'id_registro_version',values:[6]}));await h.page.waitForFunction(()=>document.getElementById('modal_version_document').dataset.doc135VersionPhase==='empty');
  assert.deepEqual(await h.page.evaluate(()=>__versionTest.alerts),[]);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


test('Chromium: lista y detalle presentan fechas tipadas sin mover dias ni cambiar edicion o XLSX',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  const session=await h.page.context().newCDPSession(h.page);
  for(const zone of ['America/Bogota','UTC','Pacific/Kiritimati']){
   await session.send('Emulation.setTimezoneOverride',{timezoneId:zone});
   for(const width of [1280,390]){
    await h.page.setViewportSize({width,height:900});
    await h.page.evaluate(async()=>{
     const columns=[['DIA','Día'],['ACTUALIZADO','Actualizado'],['EVENTO','Evento'],['SIN_FECHA','Sin fecha'],['FECHA_INVALIDA','Inválida'],['PARECE_FECHA','Texto'],['CERO','Cero'],['FALSO','Falso']].map(([field,title])=>({field,title,visible:true,viisble_sql:1}));columns.push({field:'operate',title:'Acciones',visible:true,viisble_sql:0});
     const raw={ID:101,DIA:'/Date(1797560400000-0500)/',ACTUALIZADO:'/Date(1797561301123)/',EVENTO:'/Date(1797560399000+1400)/',SIN_FECHA:null,FECHA_INVALIDA:'0000-00-00',PARECE_FECHA:'2026-12-18',CERO:0,FALSO:false,DBT:0};
     window.__dateOriginal=JSON.stringify(raw);
     const Fechas={'101':{DIA:{Tipo:'date',Valor:'2026-12-18'},ACTUALIZADO:{Tipo:'datetime',Valor:'2026-12-18T00:15:01.123456'},EVENTO:{Tipo:'timestamp',Valor:'2026-12-17T23:59:59'},SIN_FECHA:{Tipo:'date',Valor:null},FECHA_INVALIDA:{Tipo:'date',Valor:''}}};
     const app=DocuArchiGabineteApp;app.client.query=async()=>({Estado:'Ready',Filas:[raw],Columnas:columns,TieneMas:false,Fechas});await app.table.run({TipoConsulta:'General',Termino:'fixture',ModoTexto:'Contiene',TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}});
    });
    const text=await h.page.locator('#table_consulta_gabinete').textContent();for(const expected of ['18/12/2026','18/12/2026 00:15:01.123456','17/12/2026 23:59:59','Sin dato','Fecha no válida','2026-12-18'])assert.ok(text.includes(expected),zone+'/'+width+' '+expected);
    assert.doesNotMatch(text,/Date\(/);
    await h.page.locator('#table_consulta_gabinete .active_view_detail_row').first().click();await h.page.locator('#doc135_detail').waitFor({state:'visible'});await h.page.waitForTimeout(350);
    const detail=await h.page.locator('#doc135_detail tbody').textContent();for(const expected of ['18/12/2026 00:15:01.123456','17/12/2026 23:59:59','2026-12-18','false'])assert.ok(detail.includes(expected),expected);
    await h.page.locator('#doc135_detail [data-dismiss]').first().click();await h.page.locator('#doc135_detail').waitFor({state:'hidden'});
    assert.equal(await h.page.evaluate(()=>{const row={...DocuArchiGabineteApp.state.rows[0]};delete row.__gabineteId;delete row.__gabineteGeneration;return JSON.stringify(row)===__dateOriginal;}),true,'edit values remain raw');
    await h.page.evaluate(()=>{window.XLSX={utils:{book_new:()=>({}),aoa_to_sheet:values=>{window.__dateXlsx=values;return {};},book_append_sheet(){}},writeFile(){}};DocuArchiGabineteApp.table.exportPage();});
    assert.equal(await h.page.evaluate(()=>__dateXlsx[1][0]),'/Date(1797560400000-0500)/');assert.equal(await h.page.evaluate(()=>__dateXlsx[1][6]),0);assert.equal(await h.page.evaluate(()=>__dateXlsx[1][7]),false);
   }
  }
  await session.detach();assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


for(const width of [1280,390])test('Chromium: contexto aplicado persiste al paginar y colapsar '+width,async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.setViewportSize({width,height:900});await h.page.locator('#doc135_search_field').selectOption('MATRICULA');await h.page.locator('#doc135_search_mode').selectOption('Prefijo');
  await h.page.evaluate(async()=>{await DocuArchiGabineteApp.table.run({TipoConsulta:'Avanzada',Termino:'',ModoTexto:'Contiene',Filtros:[{Campo:'MATRICULA',Operador:'Rango',Desde:'00051000',Hasta:'00052000'}],TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}});});
  const caption=h.page.locator('#doc135_criteria_value'),hint=h.page.locator('#doc135_query_hint');assert.match(await caption.textContent(),/^Búsqueda avanzada/);assert.match(await hint.textContent(),/no se han aplicado/);
  const before=await h.page.evaluate(()=>__fixtureCalls.length);await h.page.locator('#doc135_page_size').selectOption('100');await h.page.waitForFunction(n=>__fixtureCalls.length===n+1,before);
  assert.deepEqual(await h.page.evaluate(()=>__fixtureCalls.at(-1).Filtros),[{Campo:'MATRICULA',Operador:'Rango',Desde:'00051000',Hasta:'00052000'}]);assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).TipoConsulta),'Avanzada');
  await h.page.evaluate(()=>jQuery('#table_consulta_gabinete').bootstrapTable('check',0));
  const snapshot=()=>h.page.evaluate(()=>JSON.stringify({generation:DocuArchiGabineteApp.state.generation,ids:DocuArchiGabineteApp.state.rows.map(r=>r.ID),selected:DocuArchiGabineteApp.table.selectedRows().map(r=>r.ID),calls:__fixtureCalls.length}));
  const applied=await snapshot();await h.page.locator('#doc135_toggle_search').click();assert.equal(await h.page.locator('#doc135_criteria').isVisible(),true);assert.match(await caption.textContent(),/Entre · 00051000 — 00052000/);
  await h.page.locator('#doc135_toggle_search').click();assert.equal(await snapshot(),applied);assert.equal(await h.page.locator('#doc135_search_mode').inputValue(),'Prefijo');
  await h.page.locator('#textBox_buequeda_general_gabinete').press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.criteria?.TipoConsulta==='General'&&DocuArchiGabineteApp.state.phase==='ready');
  assert.match(await caption.textContent(),/Empieza por/);assert.doesNotMatch(await caption.textContent(),/Búsqueda avanzada/);assert.match(await hint.textContent(),/Para acotar/);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: Buscar limpia error timer y respuesta tardia del autocomplete sin ocultar error documental',async()=>{
 const h=await responsiveCabinetFixture(true);try{
  await h.page.evaluate(()=>{
   spinner={mostrarProgresBar(){},showOnButton(){},hideOnButton(){},ocultarProgresBar(){}};window.delete_alert_boot=()=>{};window.alert_bot=()=>{};InitEventPage();
   window.__prefixPending=[];const a=DocuArchiGabineteApp;a.client.suggestions=(request,signal)=>new Promise(resolve=>__prefixPending.push({request,signal,resolve}));
   a.suggestionCleanups.push(DocuArchiGabinete.bindAutocomplete(document.getElementById('textBox_buequeda_general_gabinete'),a.client,a.state,null,{mode:'Prefijo',requireField:true,getField:()=>document.getElementById('doc135_search_field').value||null}));
  });
  await h.page.locator('#doc135_search_field').selectOption('RAZONSOCIAL');await h.page.locator('#doc135_search_mode').selectOption('Contiene');const input=h.page.locator('#textBox_buequeda_general_gabinete'),hint=h.page.locator('#textBox_buequeda_general_gabinete_doc135_hint');
  await input.fill('FALLO');await h.page.waitForFunction(()=>__prefixPending.length===1);
  assert.equal(await h.page.evaluate(()=>__prefixPending[0].request.ModoTexto),'Prefijo');
  await h.page.evaluate(()=>__prefixPending[0].resolve({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'Sugerencias lentas'},Correlacion:'suggest-only'}));await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('suggest-only'));
  await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await hint.textContent(),'');assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).ModoTexto),'Contiene');
  await input.fill('TARDIA');await h.page.waitForFunction(()=>__prefixPending.length===2);await h.page.locator('#BtnsearchgabineteGeneral').click();await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
  assert.equal(await h.page.evaluate(()=>__prefixPending[1].signal.aborted),true);await h.page.evaluate(()=>__prefixPending[1].resolve({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'Ignorada'},Correlacion:'late'}));await h.page.waitForTimeout(20);assert.equal(await hint.textContent(),'');
  await input.fill('TIMER');await input.press('Enter');await h.page.waitForTimeout(350);assert.equal(await h.page.evaluate(()=>__prefixPending.length),2);
  await h.page.evaluate(()=>{DocuArchiGabineteApp.client.query=async()=>({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'Consulta documental lenta'},Correlacion:'document-only'});});
  await input.fill('DOCUMENTO');await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='error');assert.equal(await hint.textContent(),'');assert.match(await h.page.locator('#doc135_status').textContent(),/Consulta documental lenta.*document-only/);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


async function controlledGeneralFixture() {
 const h=await responsiveCabinetFixture(true);
 try{
  // Open through the production entry point; only permission/schema and data transports are fixtures.
  const opened=await h.page.evaluate(async()=>{
   const select=document.createElement('select');select.id='DropDownList_gabinetes';select.innerHTML='<option value="37">MERCANTIL</option>';document.body.append(select);
   asmxClient={use(){return this;},async call(){return {error:false};}};
   window.JSPopupBusquedaGabinete=class{constructor(){this.ArregloEstructuraControles=[{name_campo:'MATRICULA',aleas_campo:'Matrícula'},{name_campo:'RAZONSOCIAL',aleas_campo:'Razón social'}];}async LoadJSPopupBusquedaGabinete(){return 'YES';}};
   spinner={mostrarProgresBar(){},showOnButton(){},hideOnButton(){},ocultarProgresBar(){}};window.delete_alert_boot=()=>{};window.alert_bot=()=>{};InitEventPage();
   window.__controlledSuggestions=[];
   DocuArchiGabineteApp.client.suggestions=(request,signal)=>new Promise(resolve=>__controlledSuggestions.push({request,signal,resolve}));
   return EventSolicitiaFormularioConsulta();
  });
  assert.equal(opened,'YES');await h.page.locator('#doc135_search_field').selectOption('MATRICULA');return h;
 }catch(error){await h.browser.close();throw error;}
}

test('Chromium: general controlado respeta campo minimo debounce seleccion y una sola consulta',async()=>{
 const h=await controlledGeneralFixture();try{
  const input=h.page.locator('#textBox_buequeda_general_gabinete'),panel=h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions'),hint=h.page.locator('#textBox_buequeda_general_gabinete_doc135_hint');
  assert.equal(await input.getAttribute('autocomplete'),'off');assert.equal(await input.getAttribute('role'),'combobox');assert.equal(await input.getAttribute('list'),null);assert.equal(await h.page.locator('datalist').count(),0);
  await input.fill('501');await h.page.waitForTimeout(330);assert.equal(await h.page.evaluate(()=>__controlledSuggestions.length),0);assert.equal(await panel.isVisible(),false);assert.match(await hint.textContent(),/4 caracteres/);
  await input.fill('1254');assert.equal(await hint.textContent(),'Preparando sugerencias…');await h.page.waitForFunction(()=>__controlledSuggestions.length===1);
  assert.deepEqual(await h.page.evaluate(()=>[__controlledSuggestions[0].request.CampoTexto,__controlledSuggestions[0].request.ModoTexto]),['MATRICULA','Prefijo']);
  await h.page.locator('#doc135_search_field').selectOption('RAZONSOCIAL');assert.equal(await h.page.evaluate(()=>__controlledSuggestions[0].signal.aborted),true);await input.fill('CONTA');await h.page.waitForFunction(()=>__controlledSuggestions.length===2);
  await h.page.evaluate(()=>{__controlledSuggestions[1].resolve({Estado:'Ready',Sugerencias:['CONTA UNO','CONTA DOS']});__controlledSuggestions[0].resolve({Estado:'Ready',Sugerencias:['125400']});});
  await panel.locator('[role=option]').first().waitFor({state:'visible'});assert.deepEqual(await panel.locator('[role=option]').allTextContents(),['CONTA UNO','CONTA DOS']);
  await input.focus();await input.press('ArrowDown');await input.press('ArrowDown');const before=await h.page.evaluate(()=>__fixtureCalls.length);await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
  assert.equal(await input.inputValue(),'CONTA DOS');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).CampoTexto),'RAZONSOCIAL');assert.equal(await panel.isVisible(),false);
  await input.press('Tab');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);
  await input.fill('501');await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).Termino),'501');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+2);
  await input.fill('1254');await h.page.waitForFunction(()=>__controlledSuggestions.length===3);await h.page.evaluate(()=>__controlledSuggestions[2].resolve({Estado:'Ready',Sugerencias:['125400']}));await panel.locator('[role=option]').first().waitFor({state:'visible'});
  await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).Termino),'1254');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+3);
  await input.fill('SINRESULTADO');await h.page.waitForFunction(()=>__controlledSuggestions.length===4);await h.page.evaluate(()=>__controlledSuggestions[3].resolve({Estado:'Empty',Sugerencias:[]}));await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('Sin coincidencias'));assert.equal(await panel.isVisible(),false);await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).Termino),'SINRESULTADO');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+4);
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

for(const viewport of [{width:1280,height:900},{width:390,height:844}])test('Chromium: general controlado permite puntero Escape Buscar y colapso '+viewport.width,async()=>{
 const h=await controlledGeneralFixture();try{
  await h.page.setViewportSize(viewport);
  const input=h.page.locator('#textBox_buequeda_general_gabinete'),panel=h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions'),toggle=h.page.locator('#doc135_toggle_search');
  const suggest=async()=>{await input.fill('1254');await h.page.waitForFunction(()=>__controlledSuggestions.at(-1)&&!__controlledSuggestions.at(-1).done);await h.page.evaluate(()=>{const p=__controlledSuggestions.at(-1);p.done=true;p.resolve({Estado:'Ready',Sugerencias:['125400','125401']});});await panel.locator('[role=option]').first().waitFor({state:'visible'});};
  const before=await h.page.evaluate(()=>__fixtureCalls.length);await suggest();
  assert.equal(await panel.evaluate(el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.height>30;}),true);
  await panel.locator('[role=option]').last().click();await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);assert.equal(await input.inputValue(),'125401');
  await suggest();await input.press('Escape');assert.equal(await panel.isVisible(),false);assert.equal(await h.page.locator('#consulta_gabinete').isVisible(),true);assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+1);
  await h.page.locator('#BtnsearchgabineteGeneral').click();await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+2);assert.equal(await h.page.evaluate(()=>__fixtureCalls.at(-1).Termino),'1254');
  await suggest();await toggle.click();assert.equal(await panel.count(),0);assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+2);
  for(let i=0;i<3;i++){await toggle.click();await toggle.click();}await toggle.click();
  await input.fill('501');await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');assert.equal(await h.page.evaluate(()=>__fixtureCalls.length),before+3);assert.equal(await input.getAttribute('autocomplete'),'off');assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});


for(const width of [1900,1280,390])test('Chromium: buscador alineado conserva avisos completos sin mover Buscar al perder foco '+width,async()=>{
 const h=await controlledGeneralFixture();try{
  await h.page.setViewportSize({width,height:900});
  const input=h.page.locator('#textBox_buequeda_general_gabinete'),hint=h.page.locator('#textBox_buequeda_general_gabinete_doc135_hint');
  const aligned=async()=>{
   const boxes=await h.page.evaluate(()=>['doc135_search_field','doc135_search_mode','textBox_buequeda_general_gabinete','BtnsearchgabineteGeneral'].map(id=>{const b=document.getElementById(id).getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height};}));
   assert.ok(Math.abs(boxes[0].top-boxes[1].top)<=1,'field and mode align');
   if(width>1000){assert.ok(Math.abs(boxes[0].top-boxes[2].top)<=1,'search input aligns with selectors');assert.ok(Math.abs(boxes[2].top-boxes[3].top)<=1,'Buscar aligns with input');}
   else assert.ok(boxes[3].top>=boxes[2].bottom,'responsive Buscar remains on its own row');
  };
  await aligned();await input.fill('501');await aligned();assert.match(await hint.textContent(),/4 caracteres/);
  await input.fill('1254');await aligned();assert.equal(await hint.textContent(),'Preparando sugerencias…');await h.page.waitForFunction(()=>__controlledSuggestions.length===1);await aligned();
  await h.page.evaluate(()=>__controlledSuggestions[0].resolve({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'Mensaje completo de sugerencias para verificar ajuste de linea y conservar todo el significado. '.repeat(4)},Correlacion:'layout-public-reference'}));
  await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('layout-public-reference'));await aligned();
  const before=await h.page.locator('#BtnsearchgabineteGeneral').boundingBox();await h.page.locator('#BtnsearchgabineteGeneral').focus();const after=await h.page.locator('#BtnsearchgabineteGeneral').boundingBox();assert.ok(Math.abs(before.y-after.y)<=1,'blur must not move Buscar while the pointer is approaching');
  assert.match(await hint.textContent(),/layout-public-reference/);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

for(const viewport of [{width:1900,height:892,framed:false},{width:1280,height:900,framed:true},{width:390,height:844,framed:true}])test('Chromium: seis filas anchas conservan ultima fila y scroll dentro del paginador '+viewport.width,async()=>{
 const h=await responsiveCabinetFixture(true,viewport.framed);try{
  await h.hostPage.setViewportSize({width:viewport.width,height:viewport.height});
  await h.page.evaluate(()=>{
   const a=DocuArchiGabineteApp;window.__layoutResizes=0;const resize=a.table.resize.bind(a.table);a.table.resize=(...args)=>{__layoutResizes++;return resize(...args);};
   a.client.query=async request=>{__fixtureCalls.push(request);return {Estado:'Ready',Filas:Array.from({length:6},(_,i)=>Object.fromEntries([['ID',i+1],['DBT',0],...Array.from({length:26},(_,j)=>['COL'+j,'EMPRESA DE EJEMPLO TEXTO LARGO '+i])])),Columnas:[{field:'selected',checkbox:true,visible:true},...Array.from({length:26},(_,j)=>({field:'COL'+j,title:'CAMPO'+j,visible:true,viisble_sql:1,visible_like_sql:1}))],TieneMas:false};};
  });
  const input=h.page.locator('#textBox_buequeda_general_gabinete');await input.fill('EJEMPLO');await input.press('Enter');await h.page.waitForFunction(()=>DocuArchiGabineteApp.state.phase==='ready');
  const fits=async()=>{
   await h.page.waitForTimeout(100);
   const m=await h.page.evaluate(()=>{
    const host=document.getElementById('contenido_table_boot_migracion'),body=document.querySelector('#consulta_gabinete .fixed-table-body'),pager=document.getElementById('doc135_pager');body.scrollTop=body.scrollHeight;body.scrollLeft=body.scrollWidth;
    const last=body.querySelector('tbody tr:last-child'),box=el=>{const b=el.getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height};};
    return {rows:DocuArchiGabineteApp.state.rows.length,rendered:body.querySelectorAll('tbody tr[data-index]').length,host:box(host),body:box(body),last:box(last),pager:box(pager),end:body.scrollTop+body.clientHeight>=body.scrollHeight-1};
   });
   assert.equal(m.rows,6);assert.equal(m.rendered,6);assert.equal(m.end,true);assert.ok(m.body.bottom<=m.host.bottom+1,'table scroll area must fit its actual host: '+JSON.stringify(m));assert.ok(m.body.bottom<=m.pager.top+1,'scrollbar cannot sit behind pagination');assert.ok(m.last.bottom<=m.host.bottom+1,'last row remains reachable at the scroll limit');
  };
  await fits();
  await h.page.evaluate(()=>DocuArchiGabineteApp.table.$table.bootstrapTable('check',0));await fits();
  const snapshot=()=>h.page.evaluate(()=>({ids:DocuArchiGabineteApp.state.rows.map(r=>r.ID),generation:DocuArchiGabineteApp.state.generation,criteria:DocuArchiGabineteApp.state.criteria,selected:DocuArchiGabineteApp.table.selectedRows().map(r=>r.ID),calls:__fixtureCalls.length}));const before=await snapshot();
  await h.page.evaluate(()=>DocuArchiGabineteApp.table.message('Mensaje de resultado largo para verificar redistribucion del alto disponible. '.repeat(12)));await fits();assert.deepEqual(await snapshot(),before);
  const status=h.page.locator('#doc135_status');assert.equal(await status.textContent(),'Mensaje de resultado largo para verificar redistribucion del alto disponible. '.repeat(12));assert.equal(await status.getAttribute('tabindex'),'0');
  if(await status.evaluate(el=>el.scrollHeight>el.clientHeight)){await status.focus();await status.press('End');await h.page.waitForFunction(()=>{const s=document.getElementById('doc135_status');return s.scrollTop+s.clientHeight>=s.scrollHeight-1;});}
  await h.page.evaluate(()=>DocuArchiGabineteApp.table.message('Resultado disponible.'));await fits();
  const toggle=h.page.locator('#doc135_toggle_search');for(let i=0;i<2;i++){await toggle.click();await fits();assert.deepEqual(await snapshot(),before);await toggle.click();await fits();assert.deepEqual(await snapshot(),before);}
  await h.page.waitForTimeout(100);const settled=await h.page.evaluate(()=>__layoutResizes);await h.page.waitForTimeout(200);assert.equal(await h.page.evaluate(()=>__layoutResizes),settled,'resize must settle instead of looping on every animation frame');
  await h.page.evaluate(()=>DocuArchiGabineteApp.table.dispose());const disposed=await h.page.evaluate(()=>__layoutResizes);await h.page.evaluate(()=>{document.getElementById('doc135_status').textContent='Otra altura '.repeat(40);});await h.page.waitForTimeout(100);assert.equal(await h.page.evaluate(()=>__layoutResizes),disposed,'disposing disconnects the size observer');assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

for (const framed of [false, true]) {
 test(`Chromium: Versiones ocupa todo el alto disponible en cada estado (${framed ? 'iframe' : 'pagina'})`, async () => {
  const h = await versionPanelFixture(framed);
  try {
   for (const size of [{width:1280,height:900},{width:390,height:844},{width:844,height:390}]) {
    await h.hostPage.setViewportSize(size);
    await h.page.waitForFunction(mobile => jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView === mobile, size.width <= 680);
    for (const mode of ['deferred','empty','error','rows']) {
     await h.page.evaluate(mode => __versionTest.mode = mode, mode);
     await h.openVersions();
     const phase = mode === 'deferred' ? 'loading' : mode === 'rows' ? 'ready' : mode;
     await h.page.waitForFunction(phase => document.getElementById('modal_version_document')?.dataset.doc135VersionPhase === phase, phase);
     await h.page.waitForTimeout(350); // Finaliza la transicion real de Bootstrap.
     const layout = await h.page.evaluate(() => {
      const modal = document.getElementById('modal_version_document');
      const bounds = selector => {const r=modal.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height};};
      return {available:parseFloat(modal.style.getPropertyValue('--doc135-visible-height')) || innerHeight,dialog:bounds('.modal-dialog'),content:bounds('#modal_verson_dcoument_full_screen'),footer:bounds('#footer_modal_version_document'),close:bounds('[data-dismiss]')};
     });
     const context = JSON.stringify({framed,size,phase,layout});
     assert.ok(Math.abs(layout.content.height-layout.available) <= 2, 'El contenido ocupa el alto disponible: '+context);
     assert.ok(Math.abs(layout.dialog.height-layout.available) <= 2, 'El dialogo conserva el alto en todos los estados: '+context);
     assert.ok(Math.abs(layout.content.top) <= 1 && layout.content.bottom <= layout.available+1, 'El popup queda dentro del area visible: '+context);
     assert.ok(layout.close.top >= 0 && layout.close.bottom <= layout.available, 'Cerrar permanece accesible: '+context);
     assert.ok(layout.footer.bottom <= layout.available+1, 'El pie permanece visible: '+context);
     const artifacts = process.env.DOC135_VERSION_HEIGHT_ARTIFACT_DIR;
     if (artifacts && framed && size.width !== 844) {
      fs.mkdirSync(artifacts,{recursive:true});
      await h.page.locator('#modal_verson_dcoument_full_screen').screenshot({path:path.join(artifacts,phase+'-'+size.width+'.png')});
     }
     await h.page.locator('#modal_version_document [data-dismiss]').first().click();
     await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
     assert.equal(await h.page.evaluate(() => document.body.classList.contains('modal-open')), true);
    }
   }
   assert.deepEqual(h.errors,[]);
  } finally { await h.browser.close(); }
 });
}
