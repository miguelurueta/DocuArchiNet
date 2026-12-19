'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=process.env.DOC135_REPO_ROOT||path.resolve(__dirname,'../../..');
const origin='http://127.0.0.1:33136/doc135-native-fixture';
function nativeMetrics(before,after){
 const numbers=[before?.cssVisualViewport?.zoom,after?.cssVisualViewport?.zoom,after?.cssVisualViewport?.scale,before?.cssLayoutViewport?.clientWidth,after?.cssLayoutViewport?.clientWidth];
 if(!numbers.every(n=>Number.isFinite(n)&&n>0)||Math.abs(numbers[0]-1)>0.01||Math.abs(numbers[1]-2)>0.01||Math.abs(numbers[2]-1)>0.01||numbers[4]>=numbers[3])throw Object.assign(Error('DOC135_NATIVE_ZOOM_NOT_VERIFIED'),{code:'DOC135_NATIVE_ZOOM_NOT_VERIFIED'});
 return {before:{zoom:before.cssVisualViewport.zoom,scale:before.cssVisualViewport.scale,width:before.cssLayoutViewport.clientWidth},after:{zoom:after.cssVisualViewport.zoom,scale:after.cssVisualViewport.scale,width:after.cssLayoutViewport.clientWidth}};
}
function declarations(source,names,acorn){
 const functions=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(n=>n.type==='FunctionDeclaration'&&names.includes(n.id.name));
 if(functions.length!==names.length||new Set(functions.map(n=>n.id.name)).size!==names.length)throw Error('DOC135_FIXTURE_DECLARATIONS_CHANGED');
 return functions.map(n=>source.slice(n.start,n.end)).join('\n');
}
async function run(output){
 if(process.platform!=='win32')throw Object.assign(Error('DOC135_NATIVE_WINDOWS_REQUIRED'),{code:'DOC135_NATIVE_WINDOWS_REQUIRED'});
 const {chromium}=require(path.join(root,'tools/e2e/node_modules/@playwright/test')),{JSDOM}=require(path.join(root,'tools/opsxj/node_modules/jsdom')),acorn=require(path.join(root,'tools/opsxj/node_modules/acorn'));
 fs.mkdirSync(output,{recursive:true});const result={version:1,status:'RUNNING',level:'chrome_component_native_zoom',checks:[],zoom:[],versions:[],fixtures:'existing component fixtures; controlled query/ajax boundaries, no IIS or login',pageErrors:[],sources:{}};
 const save=()=>fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(result,null,2)),check=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});result.checks.push(code);save();};
 const files=['tests/doc135-gabinete-lifecycle.browser.test.cjs','tests/doc135-advanced-search.browser.test.cjs','Docuarchi/WebFormDaPrincipal.aspx','js/Docuarchi/WebFormDaPrincipal.js','js/Docuarchi/consulta-gabinete-client.js','js/Docuarchi/consulta-gabinete-state.js','js/Docuarchi/consulta-gabinete-table.js','js/Docuarchi/consulta-gabinete-detail.js','js/Docuarchi/JSOptionConsultaGabinete.js','js/versiondocumento/gestion_version_documento.js','js/java_general/BootstrapTable.js','Web.config','workflow/ClassAlmacenamiento.vb'];
 const parsed=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
 for(const node of parsed.window.document.querySelectorAll('link[rel="stylesheet"]')){const href=node.getAttribute('href');if(href&&!/^https?:/.test(href)){const relative=path.relative(root,path.resolve(root,'Docuarchi',href));if(relative.startsWith('..')||path.isAbsolute(relative))throw Error('DOC135_NATIVE_STYLE_SCOPE');if(!files.includes(relative))files.push(relative);}}parsed.window.close();
 const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');for(const file of files)result.sources[file]=digest(file);save();
 result.harness={runnerSha256:crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),keyboardSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'support/doc135-native-zoom.ps1'))).digest('hex')};save();
 const browsers=new Set();
 const launcher={launch:async()=>{const b=await chromium.launch({channel:'chrome',headless:false});browsers.add(b);result.browserVersion=b.version();const newPage=b.newPage.bind(b);b.newPage=async options=>{const p=await newPage(options);if(result.stage==='advanced')return p;await p.route(origin,route=>route.fulfill({contentType:'text/html',body:'<main>Native zoom fixture</main>'}));await p.goto(origin);return p;};return b;}};
 const scope={root,fs,path,JSDOM,acorn,chromium:launcher,assert,process,require,fetch,AbortSignal,Buffer,URL,TextDecoder,setTimeout,clearTimeout};vm.createContext(scope);
 vm.runInContext(declarations(fs.readFileSync(path.join(root,files[0]),'utf8'),['responsiveCabinetFixture','versionPanelFixture'],acorn)+'\n'+declarations(fs.readFileSync(path.join(root,files[1]),'utf8'),['fixture','modern'],acorn),scope);
 const original=scope.responsiveCabinetFixture;scope.responsiveCabinetFixture=(table,framed,touch,url)=>original(table,framed,touch,url||origin);
 async function zoom(h){
  const page=h.hostPage||h.page,title='DOC135-NATIVE-'+crypto.randomBytes(16).toString('hex');await page.evaluate(title=>document.title=title,title);await page.bringToFront();
  const bs=await h.browser.newBrowserCDPSession(),pid=(await bs.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type==='browser')?.id;check(Number.isSafeInteger(pid)&&pid>0,'DOC135_NATIVE_OWNED_BROWSER_PID');await bs.detach();
  const session=await page.context().newCDPSession(page),before=await session.send('Page.getLayoutMetrics');
  const applied=JSON.parse(cp.execFileSync('powershell.exe',['-NoProfile','-File',path.join(__dirname,'support/doc135-native-zoom.ps1'),'-BrowserPid',String(pid),'-Title',title,'-Action','double'],{encoding:'utf8',windowsHide:true,timeout:10000}));
  check(applied.windowScoped&&applied.action==='double','DOC135_NATIVE_KEYS_SCOPED_TO_FIXTURE');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const after=await session.send('Page.getLayoutMetrics');result.zoom.push(nativeMetrics(before,after));save();await session.detach();
 }
 async function reachable(h,selector){
  const item=h.page.locator(selector).first();await item.scrollIntoViewIfNeeded();const box=await item.boundingBox(),size=await (h.hostPage||h.page).evaluate(()=>({width:innerWidth,height:innerHeight}));
  check(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=size.width+1&&box.y+box.height<=size.height+1,'DOC135_NATIVE_CONTROL_WITHIN_PARENT');
  check(await item.evaluate(e=>{const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===e||e.contains(hit);}), 'DOC135_NATIVE_CONTROL_RECEIVES_POINTER');
 }
 try {
  result.stage='advanced';save();const a=await scope.fixture();
  try{
   await a.page.locator('#doc135_search_mode').selectOption('Prefijo');await a.page.locator('#textBox_buequeda_general_gabinete').fill('BORRADOR GENERAL');await scope.modern(a.page);await zoom(a);
   await reachable(a,'#MATRICULA_advanced');await a.page.locator('#MATRICULA_advanced').fill('1254');await a.page.locator('#MATRICULA_advanced_doc135_suggestions [role=option]').first().waitFor({state:'visible'});
   await a.page.locator('#MATRICULA_advanced').press('ArrowDown');await a.page.locator('#MATRICULA_advanced').press('Enter');check(await a.page.locator('#MATRICULA_advanced').inputValue()==='125454','DOC135_NATIVE_ADVANCED_SUGGESTION_KEYBOARD');
   await a.page.locator('#NITCEDULA_advanced').fill('9004');await a.page.locator('#NITCEDULA_advanced_doc135_suggestions [role=option]').first().click();check(await a.page.locator('#NITCEDULA_advanced').inputValue()==='900499171','DOC135_NATIVE_ADVANCED_SUGGESTION_POINTER');
   check(await a.page.evaluate(()=>__queries.length)===0,'DOC135_NATIVE_SUGGESTIONS_NOT_QUERIES');
   await a.page.locator('#Button_restore_gabinete').click();await a.page.locator('#MATRICULA_advanced_operator').selectOption('Rango');await a.page.locator('#MATRICULA_advanced').fill('10');await a.page.locator('#MATRICULA_advanced_par').fill('20');await a.page.locator('#FECHA_advanced').fill('2026-12-18');
   await reachable(a,'#Button_search_gabinete');await a.page.locator('#Button_search_gabinete').click();await a.page.waitForFunction(()=>__queries.length===1);
   check(await a.page.evaluate(()=>__queries[0].Filtros.some(f=>f.Campo==='MATRICULA'&&f.Operador==='Rango'&&f.Desde==='10'&&f.Hasta==='20')&&__queries[0].Filtros.some(f=>f.Campo==='FECHA'&&f.Desde==='2026-12-18')),'DOC135_NATIVE_RANGE_DATE_PAYLOAD');
   await reachable(a,'#modal_option_search_gabinete .modal-footer input[value="Cerrar"]');await a.page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();await a.page.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
   check((await a.page.locator('#doc135_criteria_value').textContent()).startsWith('Búsqueda avanzada')&&(await a.page.locator('#doc135_query_hint').textContent()).includes('no se han aplicado'),'DOC135_NATIVE_APPLIED_NOT_DRAFT');
   check(await a.page.locator('#doc135_search_mode').inputValue()==='Prefijo'&&await a.page.locator('#textBox_buequeda_general_gabinete').inputValue()==='BORRADOR GENERAL','DOC135_NATIVE_GENERAL_DRAFT_RETAINED');
   await a.page.evaluate(()=>jQuery('#modal_option_search_gabinete').modal('show'));await a.page.locator('#modal_option_search_gabinete').waitFor({state:'visible'});await reachable(a,'#modal_option_search_gabinete .modal-header [data-dismiss]');await a.page.locator('#modal_option_search_gabinete .modal-header [data-dismiss]').click();await a.page.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
   check(await a.page.evaluate(()=>__queries.length)===1,'DOC135_NATIVE_REOPEN_NO_QUERY');check(a.errors.length===0,'DOC135_NATIVE_ADVANCED_NO_JS_ERRORS');
  }finally{await a.browser.close();browsers.delete(a.browser);}
  result.stage='versions-dates-general';save();const h=await scope.versionPanelFixture(true);
  try{
   await zoom(h);
   await h.page.evaluate(()=>{const a=DocuArchiGabineteApp;window.__nativeSuggestions=[];a.client.suggestions=r=>new Promise(resolve=>__nativeSuggestions.push({request:r,resolve}));a.suggestionCleanups.push(DocuArchiGabinete.bindAutocomplete(document.getElementById('textBox_buequeda_general_gabinete'),a.client,a.state,null,{getField:()=>document.getElementById('doc135_search_field').value||null}));});
   await h.page.locator('#doc135_search_field').selectOption('MATRICULA');await h.page.locator('#textBox_buequeda_general_gabinete').fill('5103');await h.page.waitForFunction(()=>__nativeSuggestions.length===1);
   await h.page.locator('#doc135_search_field').selectOption('RAZONSOCIAL');await h.page.locator('#textBox_buequeda_general_gabinete').fill('CELESTE');await h.page.waitForFunction(()=>__nativeSuggestions.length===2);
   await h.page.evaluate(()=>__nativeSuggestions[0].resolve({Estado:'Ready',Sugerencias:['STALE_SENTINEL']}));await h.page.waitForTimeout(50);check(await h.page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').count()===0,'DOC135_NATIVE_OLD_FIELD_DISCARDED');
   await h.page.evaluate(()=>__nativeSuggestions[1].resolve({Estado:'Ready',Sugerencias:['ACTUAL']}));await h.page.waitForFunction(()=>document.querySelector('#textBox_buequeda_general_gabinete_doc135_suggestions option')?.value==='ACTUAL');check(true,'DOC135_NATIVE_CURRENT_FIELD_ACCEPTED');
   await h.hostPage.setViewportSize({width:780,height:840});
   await h.page.evaluate(()=>{DocuArchiGabineteApp.client.suggestions=async()=>({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'La consulta superó el tiempo permitido. Use un criterio más preciso.'},Correlacion:'diag-native-suggest'});});
   await h.page.locator('#textBox_buequeda_general_gabinete').fill('NUEVO');await h.page.waitForFunction(()=>document.getElementById('textBox_buequeda_general_gabinete_doc135_hint').textContent.includes('diag-native-suggest'));
   check(await h.page.locator('#textBox_buequeda_general_gabinete_doc135_hint').textContent()==='GAB_QUERY_TIMEOUT: La consulta superó el tiempo permitido. Use un criterio más preciso. Referencia: diag-native-suggest Puedes escribir el valor.','DOC135_NATIVE_SUGGESTION_FULL_ERROR');
   check(await h.page.locator('#textBox_buequeda_general_gabinete_doc135_hint').evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth+1;}),'DOC135_NATIVE_ERROR_FITS_MOBILE');
   await h.page.evaluate(async()=>{const a=DocuArchiGabineteApp,original=a.client.query;a.client.query=async()=>({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'La consulta superó el tiempo permitido. Use un criterio más preciso.'},Correlacion:'diag-native-query'});await a.table.run({TipoConsulta:'General',Termino:'FIXTURE',TamanoPagina:50});a.client.query=original;});
   check(await h.page.locator('#doc135_status').textContent()==='GAB_QUERY_TIMEOUT: La consulta superó el tiempo permitido. Use un criterio más preciso. Referencia: diag-native-query','DOC135_NATIVE_QUERY_FULL_ERROR');
   check(await h.page.locator('#table_consulta_gabinete').getAttribute('aria-busy')==='false'&&await h.page.locator('#Button_activa_elimina_registro_documento').isDisabled(),'DOC135_NATIVE_ERROR_RELEASES_ACTIONS');
   await h.page.evaluate(async()=>{const a=DocuArchiGabineteApp;const original=a.client.query;a.client.query=async r=>{const response=await original(r);response.Columnas.push({field:'FECHA',title:'Fecha',visible:true,viisble_sql:1});response.Filas[0].FECHA='/Date(1797552901250)/';response.Filas[1].FECHA=null;response.Fechas={'101':{FECHA:{Tipo:'datetime',Valor:'2026-12-18T00:15:01.25'}},'102':{FECHA:{Tipo:'datetime',Valor:null}}};return response;};await a.table.run({TipoConsulta:'General',Termino:'0005',ModoTexto:'Contiene',Filtros:[],TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}});});
   const raw=await h.page.evaluate(()=>DocuArchiGabineteApp.state.rows[0].FECHA);check((await h.page.locator('#table_consulta_gabinete').textContent()).includes('18/12/2026 00:15:01.25'),'DOC135_NATIVE_TYPED_DATE_IN_LIST');check((await h.page.locator('#table_consulta_gabinete').textContent()).includes('Sin dato'),'DOC135_NATIVE_MISSING_DATE_DISTINGUISHED');
   await h.page.locator('#doc135_toggle_search').click();
   const queryCount=await h.page.evaluate(()=>__fixtureCalls.length);
   for(const size of [{width:1280,height:900},{width:780,height:840},{width:1688,height:780}]){
    await h.hostPage.setViewportSize(size);await h.page.waitForFunction(()=>jQuery('#table_consulta_gabinete').bootstrapTable('getOptions').cardView===(innerWidth<=680));await h.page.waitForTimeout(80);
    const protocol=await h.hostPage.context().newCDPSession(h.hostPage),metrics=await protocol.send('Page.getLayoutMetrics');await protocol.detach();check(Math.abs(metrics.cssVisualViewport.zoom-2)<0.01&&Math.abs(metrics.cssVisualViewport.scale-1)<0.01,'DOC135_NATIVE_ZOOM_RETAINED_AFTER_RESIZE');
    const actual=await h.hostPage.evaluate(()=>({width:innerWidth,height:innerHeight}));check(await h.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'DOC135_NATIVE_NO_HORIZONTAL_OVERFLOW');
    await h.page.locator('#table_consulta_gabinete .active_view_detail_row').first().click();await h.page.locator('#doc135_detail').waitFor({state:'visible'});check((await h.page.locator('#doc135_detail').textContent()).includes('18/12/2026 00:15:01.25'),'DOC135_NATIVE_TYPED_DATE_IN_DETAIL');await h.page.waitForTimeout(350);await reachable(h,'#doc135_detail .modal-header [data-dismiss]');await h.page.locator('#doc135_detail .modal-header [data-dismiss]').click();await h.page.locator('#doc135_detail').waitFor({state:'hidden'});
    for(const mode of ['deferred','empty','error','timeout','rows']){
     await h.page.evaluate(mode=>__versionTest.mode=mode,mode);await h.openVersions();await h.page.locator('#modal_version_document').waitFor({state:'visible'});
     if(mode==='deferred'){
      check(await h.page.locator('#modal_version_document').getAttribute('aria-busy')==='true','DOC135_NATIVE_VERSION_LOADING');await h.page.waitForFunction(()=>__versionTest.pending.length>0);
     }else{
      const phase=mode==='rows'?'ready':mode==='empty'?'empty':'error';await h.page.waitForFunction(phase=>document.getElementById('modal_version_document').dataset.doc135VersionPhase===phase,phase);check(!(await h.page.locator('#doc135_versions_status').textContent()).includes('SECRET_BACKEND'),'DOC135_NATIVE_VERSION_ERROR_REDACTED');
      if(mode==='rows'){await h.page.locator('#tabl_lista_version_documento .active_version_document_view_document').first().click();await h.page.waitForFunction(()=>document.getElementById('Iframe_document_visor_version').getAttribute('src')==='about:blank#version-5');check(true,'DOC135_NATIVE_VERSION_PREVIEW');}
     }
     await h.page.waitForTimeout(350);await reachable(h,'#modal_version_document [data-dismiss]');await h.page.locator('#modal_version_document [data-dismiss]').first().click();await h.page.locator('#modal_version_document').waitFor({state:'hidden'});
     if(mode==='deferred'){await h.page.evaluate(()=>{__versionTest.pending.shift()();});await h.page.waitForTimeout(30);check(await h.page.locator('#modal_version_document').isHidden(),'DOC135_NATIVE_LATE_VERSION_NOT_REOPENED');}
     check(await h.page.locator('#table_consulta_gabinete .doc135-more').first().evaluate(e=>e===document.activeElement),'DOC135_NATIVE_VERSION_FOCUS_RETURNED');result.versions.push({viewport:size,actual,nativeZoom:metrics.cssVisualViewport.zoom,mode});save();
    }
    check(await h.page.evaluate(raw=>DocuArchiGabineteApp.state.rows[0].FECHA===raw,raw),'DOC135_NATIVE_RAW_DATE_UNCHANGED');check(await h.page.evaluate(()=>__fixtureCalls.length)===queryCount,'DOC135_NATIVE_RESIZE_AND_VERSIONS_WITHOUT_REQUERY');
   }
   check(h.errors.length===0&&await h.page.evaluate(()=>__versionTest.alerts.length)===0,'DOC135_NATIVE_NO_JS_ERRORS_OR_ALERTS');
   await h.hostPage.screenshot({path:path.join(output,'synthetic-native-zoom.png')});
  }finally{await h.browser.close();browsers.delete(h.browser);}
  check(files.every(file=>digest(file)===result.sources[file]),'DOC135_NATIVE_SOURCES_UNCHANGED');result.status='PASS';result.finishedUtc=new Date().toISOString();save();fs.writeFileSync(path.join(root,'.tmp/doc135-native-latest.json'),JSON.stringify({status:result.status,evidence:path.join(output,'result.json'),checks:result.checks.length,harness:result.harness},null,2));console.log(JSON.stringify({status:result.status,checks:result.checks.length,versionCases:result.versions.length,zooms:result.zoom.length,output}));return result;
 }catch(e){result.status='FAIL';result.code=e.code||'DOC135_NATIVE_REGRESSION_FAILED';result.errorType=e.name;result.callsite=/run-doc135-native-regressions\.cjs:(\d+)/.exec(e.stack||'')?.[1];result.fixtureFailure=String(e.message).slice(0,400);save();throw e;}finally{for(const browser of browsers)await browser.close().catch(()=>{});}
}
module.exports={nativeMetrics,declarations,run};
if(require.main===module)run(path.join(root,'.tmp','doc135-native-'+Date.now())).catch(e=>{console.error(e.code||'DOC135_NATIVE_REGRESSION_FAILED');process.exitCode=1;});
