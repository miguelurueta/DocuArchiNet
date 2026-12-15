'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {test,expect,chromium}=require('@playwright/test');
const {execFileSync}=require('node:child_process');
function register(){
 const lab=JSON.parse(fs.readFileSync(process.env.DOC134_CONTROLLED_MANIFEST,'utf8').replace(/^\uFEFF/,''));
 let browser,context,page;
 let currentTask=0,blocked=[];
 const modern='/webservice/WebServiceImportarServicioWebModern.asmx/';
 function state(id,options={}){const current=JSON.parse(fs.readFileSync(lab.stateFile,'utf8'));const next={...current,caseId:id,sequence:['three-seals'],timeoutMs:2000,delayMs:0,statusCode:200,contentType:'application/json',tokenFailureAt:0,throwRecorder:false,useRealProvider:false,...options};const temporary=lab.stateFile+'.next';fs.writeFileSync(temporary,JSON.stringify(next,null,2));fs.renameSync(temporary,lab.stateFile);return next;}
 function counts(id){return JSON.parse(fs.readFileSync(path.join(lab.control,'backend-counts.json'),'utf8')).find(value=>value.caseId===id)||{tokens:0,queries:0,events:[]};}
 function attempts(id){return fs.readFileSync(path.join(lab.control,'observations.jsonl'),'utf8').split(/\r?\n/).map(line=>line.replace(/^\uFEFF/,'')).filter(Boolean).map(line=>JSON.parse(line)).filter(row=>row.caseId===id);}
 function snapshot(){try{return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.resolve(__dirname,'../../scripts/capture-doc134-query-controls.ps1'),'-Manifest',process.env.DOC134_CONTROLLED_MANIFEST],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe']}));}catch{throw new Error('DOC134_READONLY_CONTROLS_FAILED');}}
 function unchanged(id,before){const after=snapshot();fs.writeFileSync(path.join(lab.control,id+'-controls.json'),JSON.stringify({before,after},null,2));expect(before).toHaveLength(9*(lab.controlTaskIds||[lab.tasks.ready,lab.tasks.empty]).length);expect(after).toEqual(before);}
 async function closeModal(){await page.evaluate(()=>{const control=window.ImportarServicioWebUi?.getActiveControl();if(control&&!control.modal.hidden)window.ImportarServicioWebUi.close(control);});}
 async function closeTask(){
  await closeModal();
  const selected=await page.locator('#Hidden_id_tarea_selecionada').inputValue();if(!['220607','220610'].includes(selected))return;
  await page.evaluate(()=>document.querySelector('a[title="Cerrar tarea seleccionada"]').click());
  await expect(page.locator('#Hidden_id_tarea_selecionada')).toHaveValue('0',{timeout:15000});currentTask=0;
 }
 async function selectTask(task){if(currentTask===task)return;await closeTask();await page.evaluate(()=>window.hide_area_workflow_seleccion?.());await page.locator('[tip_event="seleccion_tarea_wf"][idd="'+task+'"]').first().click({force:true});await expect(page.locator('#Hidden_id_tarea_selecionada')).toHaveValue(String(task),{timeout:20000});currentTask=task;}
 async function query(id,options={},task=lab.tasks.ready){
  await selectTask(task);await closeModal();state(id,options);const before=snapshot();
  const pending=page.waitForResponse(response=>response.url().endsWith(modern+'QueryItems')&&response.request().method()==='POST',{timeout:25000});
  await page.evaluate(()=>document.querySelector('#ctw-document-action-service').click());
  const response=await pending;expect(response.status()).toBe(200);
  const envelope=await response.json(),dto=typeof envelope.d==='string'?JSON.parse(envelope.d):envelope.d;
  await expect(page.locator('#importar-servicio-web-modal')).not.toHaveAttribute('data-import-state','consultando');
  unchanged(id,before);
  return dto;
 }
 const status=()=>page.locator('#importar-servicio-web-status');
 const rows=()=>page.locator('#importar-servicio-web-results tbody tr');
 async function noWrites(){expect(blocked).toEqual([]);}
 test.describe('DOC-134 @doc134-controlled',()=>{
  test.describe.configure({mode:'serial'});
  test.beforeAll(async()=>{
   test.setTimeout(360000);
   if(lab.status!=='INSTALLED_CONTROLLED_LAB')throw new Error('DOC134_LAB_NOT_INSTALLED');
   browser=process.env.DOC134_CONTROLLED_OWN_BROWSER==='true'?await chromium.launch({channel:'msedge',headless:false}):await chromium.connectOverCDP(process.env.DOC134_CONTROLLED_BROWSER);
   context=await browser.newContext({ignoreHTTPSErrors:true});page=await context.newPage();
   await page.route('**/WebServiceImportarServicioWebModern.asmx/*',async route=>{const operation=new URL(route.request().url()).pathname.split('/').pop();if(['ResolveCapabilities','QueryItems'].includes(operation))return route.continue();blocked.push(operation);return route.abort();});
   await page.goto(new URL('gestor.aspx',lab.baseUrl).toString(),{waitUntil:'domcontentloaded'});
   if(await page.locator('#ContentPlacenter_TextBoxuser').count())await page.locator('#ContentPlacenter_TextBoxuser').fill(process.env.DOC134_MANUAL_ACCOUNT);
   if(await page.locator('#ContentPlacenter_DropDownListmodulos option[value="WORKFLOW REGISTRO"]').count())await page.locator('#ContentPlacenter_DropDownListmodulos').selectOption('WORKFLOW REGISTRO');
   process.stdout.write('DOC134_LAB_MANUAL_LOGIN_REQUIRED\n');
   await page.waitForURL(url=>!url.pathname.endsWith('/gestor.aspx'),{timeout:240000});
   const identity=await page.evaluate(async base=>{const response=await fetch(base+'webservice/WebServiceInicioGestor.asmx/web_service_loguin_user',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({DName:''})});if(!response.ok)return null;const envelope=await response.json();if(typeof envelope.d!=='string')return null;const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(envelope.d.trim().toLowerCase()));return Array.from(new Uint8Array(hash)).map(value=>value.toString(16).padStart(2,'0')).join('');},lab.baseUrl);
   expect(identity).toBe(lab.accountSha256);
   await page.goto(new URL('workflow/Webworkflow.aspx',lab.baseUrl).toString(),{waitUntil:'domcontentloaded'});
   if(!lab.tasks.enlase)await expect(page.locator('[tip_event="seleccion_tarea_wf"][idd="'+lab.tasks.ready+'"]')).not.toHaveCount(0);
  });
  test.afterAll(async()=>{try{if(page&&!page.isClosed())await closeTask();}finally{try{await context?.close();}finally{await browser?.close();}}});
  test.afterEach(async({},info)=>{if(page&&!page.isClosed()&&!await page.locator('#ContentPlacenter_TextBoxpasw:visible').count()&&await page.locator('#importar-servicio-web-dialog').isVisible())await page.locator('#importar-servicio-web-dialog').screenshot({path:info.outputPath('modal-controlado.png'),timeout:5000});await noWrites();});
  if(lab.tasks.enlase)test('10a ENLASE válido abre cierra y reabre sin contexto anterior',async({},info)=>{
   const {selectWorkflowTask}=require('../../scripts/run-workflow-e2e-platform.cjs');
   await selectWorkflowTask(page,{profile:{taskId:lab.tasks.enlase,baseUrl:lab.baseUrl,budgetMs:30000},scenario:{id:'import-sii-enlase-read',resource:{profileField:'taskId'}}});
   await expect(page.locator('#HiddenIdFlujo')).toHaveValue(new RegExp('^'+lab.tasks.enlase+'\\|.*\\|ENLASE$'));
   let expectedReceipt=null;const observations=[];
   for(const phase of ['first','reopened']){
    await closeModal();state('e2e10-enlase-'+phase,{delayMs:250});const before=snapshot();
    const pending=page.waitForResponse(response=>response.url().endsWith(modern+'QueryItems'),{timeout:20000});
    await page.evaluate(()=>document.querySelector('#a_adj_service_web').click());
    await expect(page.locator('#importar-servicio-web-modal')).toHaveAttribute('data-import-capability','ANEXOS_RADICADO_ENLASE');
    const response=await pending;expect(response.status()).toBe(200);const envelope=await response.json();const dto=typeof envelope.d==='string'?JSON.parse(envelope.d):envelope.d;
    expect(dto.Error).toBeFalsy();expect(dto.ProviderResultCode).toBe('0000');expect(dto.Items).toHaveLength(1);expect(dto.Items[0].ExternalKey).toBe('fixture-annex');expect(dto.Radicado).toMatch(/^S\d+$/);
    if(expectedReceipt===null)expectedReceipt=dto.Radicado;else expect(dto.Radicado).toBe(expectedReceipt);
    await expect(rows()).toHaveCount(1);await expect(page.locator('#importar-servicio-web-title')).toHaveText('Importar anexos desde SII');await expect(page.locator('#importar-servicio-web-context-task')).toHaveText(String(lab.tasks.enlase));await expect(page.locator('#importar-servicio-web-context-record')).toHaveText(expectedReceipt);
    await expect(page.locator('#importar-servicio-web-results caption')).toHaveText('Anexos disponibles desde SII');await expect(page.locator('[data-import-preview="true"]')).toHaveCount(1);await expect(status()).not.toContainText('inscripciones');
    expect(counts('e2e10-enlase-'+phase).tokens).toBe(1);expect(counts('e2e10-enlase-'+phase).queries).toBe(1);
    await page.locator('#importar-servicio-web-dialog').screenshot({path:info.outputPath('enlase-'+phase+'.png')});
    observations.push({phase,taskId:lab.tasks.enlase,receipt:dto.Radicado,code:dto.ProviderResultCode,items:dto.Items.length,correlation:dto.CorrelationId});
    await page.locator('#importar-servicio-web-close').click();await expect(page.locator('#importar-servicio-web-modal')).toBeHidden();await expect(rows()).toHaveCount(0);unchanged('e2e10-enlase-'+phase,before);
   }
   fs.writeFileSync(path.join(lab.control,'enlase-positive-observations.json'),JSON.stringify(observations,null,2));await noWrites();
  });
  test('01 muestra tres sellos505 sin soportes518/519',async()=>{const dto=await query('e2e01-ready');expect(dto.Error).toBeFalsy();expect(dto.ProviderResultCode).toBe('SII_ITEMS_READY');await expect(rows()).toHaveCount(3);expect(counts('e2e01-ready').tokens).toBe(1);expect(counts('e2e01-ready').queries).toBe(1);});
  for(const [id,fixture] of [['02','known-empty'],['03','success-empty']])test(id+' vacío válido es informativo',async()=>{const key='e2e'+id+'-empty';const dto=await query(key,{sequence:[fixture]});expect(dto.Error).toBeFalsy();expect(dto.ProviderResultCode).toBe('SII_INSCRIPTIONS_EMPTY');await expect(rows()).toHaveCount(0);await expect(status()).toContainText('no encontró inscripciones');expect(counts(key).queries).toBe(1);});
  test('04 renueva una vez y recupera el listado',async()=>{const dto=await query('e2e04-renew',{sequence:['expired','three-seals']});expect(dto.Error).toBeFalsy();await expect(rows()).toHaveCount(3);expect(counts('e2e04-renew').tokens).toBe(2);expect(counts('e2e04-renew').queries).toBe(2);const records=attempts('e2e04-renew').filter(value=>value.kind==='attempt');expect(records).toHaveLength(4);expect(new Set(records.map(value=>value.correlation)).size).toBe(1);expect(records.some(value=>value.dependency==='9998'&&!value.success)).toBe(true);});
  for(const [id,options,tokens,queries] of [['repeat',{sequence:['expired']},2,2],['rejected',{sequence:['expired'],tokenFailureAt:2},2,1]])test('05 '+id+' termina sin tercer intento',async()=>{const key='e2e05-'+id;const dto=await query(key,options);expect(dto.Error.Codigo).toBe('SII_TOKEN_RENEWAL_FAILED');await expect(status()).toContainText('renovar');await expect(status()).toContainText(dto.CorrelationId);expect(counts(key).tokens).toBe(tokens);expect(counts(key).queries).toBe(queries);});
  for(const [id,options,code] of [['unknown',{sequence:['unknown-9999']},'SII_QUERY_PROVIDER_ERROR'],['forbidden',{statusCode:403},'EXTERNAL_ACCESS_DENIED'],['server',{statusCode:500},'EXTERNAL_UNAVAILABLE'],['timeout',{timeoutMs:150,delayMs:1000},'EXTERNAL_TIMEOUT'],['json',{sequence:['invalid-json']},'SII_QUERY_INVALID_RESPONSE']])test('06 '+id+' conserva diagnóstico específico',async()=>{const key='e2e06-'+id;const dto=await query(key,options);expect(dto.Error.Codigo).toBe(code);expect(dto.Error.MensajeVisible.length).toBeGreaterThan(20);await expect(status()).toContainText(dto.Error.MensajeVisible);await expect(rows()).toHaveCount(0);expect(counts(key).tokens).toBe(1);});
  for(const [id,fixture,code] of [['missing','missing-seal','SII_INSCRIPTION_SEAL_MISSING'],['ambiguous','ambiguous-seal','SII_INSCRIPTION_SEAL_AMBIGUOUS']])test('07 '+id+' no elige un sello arbitrario',async()=>{const dto=await query('e2e07-'+id,{sequence:[fixture]});expect(dto.Error.Codigo).toBe(code);await expect(rows()).toHaveCount(0);});
  for(const [variant,fixture,code] of [['error','unknown-9999','SII_QUERY_PROVIDER_ERROR'],['empty','known-empty',null]])test('08 A con tres filas → B '+variant+' invalida filas y handlers',async()=>{
   await query('e2e08-a-'+variant);await expect(rows()).toHaveCount(3);
   expect(await page.evaluate(()=>{window.__oldDoc134={preview:document.querySelector('[data-import-preview="true"]'),prepare:document.querySelector('[data-import-prepare="true"]')};return !!window.__oldDoc134.preview&&!!window.__oldDoc134.prepare;})).toBe(true);
   const dto=await query('e2e08-b-'+variant,{sequence:[fixture]},lab.tasks.empty);expect(dto.Error?.Codigo||null).toBe(code);
   await expect(rows()).toHaveCount(0);await expect(page.locator('#importar-servicio-web-context-record')).toHaveText('S002554261');
   expect(await page.evaluate(()=>!!window.__oldDoc134?.preview&&!!window.__oldDoc134?.prepare)).toBe(true);
   await page.evaluate(()=>{const c=window.ImportarServicioWebUi.getActiveControl();window.ImportarServicioWebUi.openPreview(c,window.__oldDoc134.preview);window.ImportarServicioWebUi.openPreparation(c,[window.__oldDoc134.prepare.getAttribute('data-external-key')],window.__oldDoc134.prepare);});
   await expect(page.locator('#importar-servicio-web-preview')).toBeHidden();await expect(page.locator('#importar-servicio-web-preparation')).toBeHidden();await noWrites();
  });
  test('08 reconsulta fallida de la misma tarea borra tres filas',async()=>{await query('e2e08-same-ready');await expect(rows()).toHaveCount(3);const dto=await query('e2e08-same-error',{sequence:['unknown-9999']});expect(dto.Error.Codigo).toBe('SII_QUERY_PROVIDER_ERROR');await expect(rows()).toHaveCount(0);await expect(page.locator('#importar-servicio-web-context-record')).toHaveText('S002470180');});
  test('08 respuesta HTTP tardía tras cerrar/reabrir no repuebla filas',async()=>{
   await selectTask(lab.tasks.ready);await closeModal();const before=snapshot();state('e2e08-late-a',{delayMs:1000});
   const oldResponse=page.waitForResponse(response=>response.url().endsWith(modern+'QueryItems'));
   await page.evaluate(()=>document.querySelector('#ctw-document-action-service').click());
   await expect.poll(()=>counts('e2e08-late-a').queries).toBe(1);
   await closeModal();state('e2e08-late-b',{sequence:['known-empty']});
   await page.evaluate(()=>{const target=document.querySelector('#importar-servicio-web-results');window.__doc134LateRows=[];window.__doc134Observer=new MutationObserver(()=>window.__doc134LateRows.push(target.querySelectorAll('tbody tr').length));window.__doc134Observer.observe(target,{childList:true,subtree:true});document.querySelector('#ctw-document-action-service').click();});
   await oldResponse;await expect(page.locator('#importar-servicio-web-modal')).toHaveAttribute('data-import-state','vacio',{timeout:15000});await expect(rows()).toHaveCount(0);
   expect(await page.evaluate(()=>{window.__doc134Observer.disconnect();return window.__doc134LateRows.every(value=>value===0);})).toBe(true);
   expect(counts('e2e08-late-a').queries).toBe(1);expect(counts('e2e08-late-b').queries).toBe(1);unchanged('e2e08-late',before);
  });
  test('09 recorder fallido conserva el listado y emite fallback',async()=>{const dto=await query('e2e09-recorder',{throwRecorder:true});expect(dto.Error).toBeFalsy();await expect(rows()).toHaveCount(3);expect(counts('e2e09-recorder').tokens).toBe(1);expect(counts('e2e09-recorder').queries).toBe(1);expect(attempts('e2e09-recorder').filter(value=>value.kind==='fallback')).toHaveLength(2);});
  test('10b ENLASE rechaza un contexto de sellos y limpia su lista',async()=>{
   await selectTask(lab.tasks.ready);await closeModal();state('e2e10-enlase-denied');const before=snapshot();
   const capability=await page.evaluate(()=>window.ImportarServicioWebUi.getActiveControl().trigger.getAttribute('data-import-capability'));
   const operations=[];
   const observe=request=>{if(request.url().includes(modern))operations.push(new URL(request.url()).pathname.split('/').pop());};
   page.on('request',observe);
   try{
    const pending=page.waitForResponse(response=>response.url().endsWith(modern+'ResolveCapabilities'),{timeout:15000});
    await page.evaluate(()=>{const c=window.ImportarServicioWebUi.getActiveControl();c.trigger.setAttribute('data-import-capability','ANEXOS_RADICADO_ENLASE');window.ImportarServicioWebUi.open(c);});
    const envelope=await(await pending).json();const dto=typeof envelope.d==='string'?JSON.parse(envelope.d):envelope.d;
    expect(dto.Error.Codigo).toBe('ENLASE_ACTIVITY_REQUIRED');await expect(page.locator('#importar-servicio-web-modal')).toHaveAttribute('data-import-state','error');await expect(rows()).toHaveCount(0);expect(counts('e2e10-enlase-denied').tokens).toBe(0);expect(operations).toEqual(['ResolveCapabilities']);unchanged('e2e10-enlase-denied',before);
    await page.evaluate(value=>{const trigger=window.ImportarServicioWebUi.getActiveControl().trigger;if(value===null)trigger.removeAttribute('data-import-capability');else trigger.setAttribute('data-import-capability',value);},capability);
   }finally{page.off('request',observe);}
  });
 });
}
module.exports={register};
