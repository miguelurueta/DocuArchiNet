'use strict';
// Runs inside the existing DOC111 spec/login/transport/SELECT platform.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),{promisify}=require('node:util');
const execute=promisify(cp.execFile),shared=require('./doc111-importacion-carpetas.cjs'),prepared=require('./doc133-preparado.cjs'),runtime=require('../../scripts/support/doc133-laboratory-runtime.cjs');
const {createBudget}=require('./doc131-egresos.cjs'),{queryRows}=require('../../scripts/support/doc32-e2e-odbc.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC133_LAB_'+c);},read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
async function createInitializedDriver(auth,profile,grant){const driver=shared.createDriver(auth,profile,grant);await driver.refreshToken();return driver;}
function scopeFor(m,fixture){return{Version:m.version,WindowId:m.windowId,...(m.version===2?{RuntimeWindowId:m.runtimeWindowId}:{}),FixtureRunId:m.fixtureRunId,EnvironmentHash:null,RuntimeRoot:m.runtimeRoot,LoteId:fixture.lotId,RaizId:fixture.rootId,ArchivoId:fixture.files[0],IntentoId:null,RevisionLote:0,RevisionArchivo:0,Discardable:true,PreserveResources:true};}
function recoveryWindow(m,s){return{version:1,issueKey:'DOC-133',kind:'EXISTING_PREPARED',windowId:m.windowId,action:'CLOSE',actorRef:'141',ambitoRef:'2',nivelRef:'7',loteId:s.LoteId,raizId:s.RaizId,archivoId:s.ArchivoId,intentoId:s.IntentoId,revisionLoteEsperada:s.RevisionLote,revisionArchivoEsperada:s.RevisionArchivo,dllSha256:sha(fs.readFileSync(path.join(m.runtimeRoot,runtime.assets[0]))),maximumPages:10};}
async function prepareAfterVerifiedIntegration({m,fixture,view,driver,nativeStep,saveScope,progress}){
 const file=view.files.find(f=>String(f.archivo_id)===fixture.files[0]),reference=m.integrationProof;
 const request={loteId:fixture.lotId,intentoId:reference.intentoId,revisionLoteEsperada:Number(view.lot.revision),revisionArchivoEsperada:Number(file.revision)};
 progress('VERIFY_EXISTING_CLOSURE');const closed=await driver.request('ConsultarRecuperacionDocumentoV2',request);
 check(closed.loteId===fixture.lotId&&closed.raizId===fixture.rootId&&closed.archivoId===fixture.files[0]&&closed.intentoId===reference.intentoId&&closed.faseObservada==='RESULTADO'&&closed.motivo==='INTENTO_CERRADO'&&closed.creacionConfirmada===true&&closed.cierreDisponible===false,'EXISTING_CLOSURE_NOT_VERIFIED');
 progress('RESUME_FOR_HTTP_PREPARATION');await driver.request('ReanudarLote',{loteId:fixture.lotId,revisionEsperada:Number(view.lot.revision)});
 saveScope(scopeFor(m,fixture));progress('PREPARING_HTTP_CLOSURE');const prepared=await nativeStep('PREPARE');check(prepared.status==='PREPARED_PAUSED','PREPARE_NOT_CONFIRMED');return prepared.scope;
}
function createUiGate(m,getTarget,onOperation){let armed;
 return{arm(action){check(!armed,'UI_PREVIOUS_ACTION_PENDING');armed=action;},pending:()=>!!armed,allow(request){
  const t=getTarget(),u=new URL(request.url());let p;try{p=request.postDataJSON()?.solicitud;}catch{return false;}
  if(!armed||u.origin!==new URL(m.baseUrl).origin||request.method()!=='POST'||!u.pathname.startsWith(new URL(m.baseUrl).pathname+'webservice/WebServiceImportacionCarpetas.asmx/'))return false;
  const op=u.pathname.split('/').pop();if(op!==armed.operation||!p||p.loteId!==t.LoteId)return false;
  if(m.selectedStorageProof&&op!=='AvanzarLote')return false;
  const keys=Object.keys(p).sort().join(',');
  if(op==='RecuperarDocumentoV2'&&(keys!=='intentoId,loteId,revisionArchivoEsperada,revisionLoteEsperada'||p.intentoId!==t.IntentoId||p.revisionLoteEsperada!==t.RevisionLote||p.revisionArchivoEsperada!==t.RevisionArchivo))return false;
  if(op==='ReanudarLote'&&(keys!=='loteId,revisionEsperada'||!Number.isInteger(p.revisionEsperada)||p.revisionEsperada!==armed.revision))return false;
  if(op==='AvanzarLote'&&(keys!=='claveOperacion,fase,loteId,recursoId,revisionEsperada'||p.fase!=='ALMACENAR'||p.recursoId!==t.ArchivoId||p.revisionEsperada!==armed.revision||typeof p.claveOperacion!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(p.claveOperacion)))return false;
  armed=null;onOperation(op);return true;
 }};
}
async function native(m,step){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k)));
 try{const r=await execute('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(runtime.ROOT,'tools/e2e/scripts/invoke-doc133-laboratory-native.ps1'),'-WindowId',m.windowId,'-Step',step],{cwd:runtime.ROOT,env,windowsHide:true,timeout:m.purpose==='RESTORATION_EXISTING_FIXTURE'&&step==='RESTORE'?900000:120000,maxBuffer:65536});return JSON.parse(r.stdout.trim());}catch{throw Error('DOC133_LAB_NATIVE_'+step+'_STOPPED');}
}
async function locateUiControl(page,action,target,phase=null){
 await page.waitForFunction(({action,target,phase})=>Array.from(document.querySelectorAll('[data-doc111-action="'+action+'"]')).some(b=>b.doc111Value?.id===target&&(!phase||b.doc111Value.fase===phase)&&!b.disabled&&b.getClientRects().length>0&&getComputedStyle(b).visibility!=='hidden'),{action,target,phase},{timeout:30000});
 const buttons=page.locator('[data-doc111-action="'+action+'"]').filter({visible:true}),index=await buttons.evaluateAll((bs,{target,phase})=>bs.findIndex(b=>b.doc111Value?.id===target&&(!phase||b.doc111Value.fase===phase)&&!b.disabled),{target,phase});check(index>=0,'UI_TARGET_MISSING');
 return buttons.nth(index);
}
function assertSelectedPending(rows,target){
 const chosen=rows.find(x=>x.recursoId===target.ArchivoId);
 check(chosen&&chosen.raizId===target.RaizId&&chosen.estado==='NO_INICIADO'&&chosen.tieneIntentoActivo===false&&chosen.intentoActivoId==null&&chosen.documentoId==null,'RESUME_SELECTED_STATE_NOT_PENDING');return chosen;
}
function assertStoredTransition(before,after,target){
 const equal=require('node:util').isDeepStrictEqual;
 check(before.attempts.every(a=>after.attempts.some(b=>String(b.intento_id)===String(a.intento_id)&&equal(a,b)))&&before.events.every(a=>after.events.some(b=>String(b.evento_id)===String(a.evento_id)&&equal(a,b))),'STORAGE_CHANGED_HISTORY');
 check(before.files.filter(f=>String(f.archivo_id)!==target.ArchivoId).every(a=>after.files.some(b=>String(b.archivo_id)===String(a.archivo_id)&&equal(a,b))),'STORAGE_CHANGED_SIBLING');
 const added=after.attempts.filter(a=>!before.attempts.some(b=>String(b.intento_id)===String(a.intento_id)));
 check(added.length===1&&String(added[0].archivo_id)===target.ArchivoId&&added[0].fase==='ALMACENAR'&&added[0].estado==='CONFIRMADO'&&added[0].fin_utc!=null,'STORAGE_ATTEMPT_NOT_UNIQUE');return String(added[0].intento_id);
}
async function uiAction(page,action,target,{operation,accept=true,phase=null}={}){
 const button=await locateUiControl(page,action,target,phase);
 let confirmed=false;const needsConfirm=['cerrar-preparado','reanudar-seleccion','guardar-seleccion'].includes(action);
 if(needsConfirm)page.once('dialog',async d=>{confirmed=d.type()==='confirm';if(confirmed&&accept)await d.accept();else await d.dismiss();});
 const response=operation?page.waitForResponse(r=>r.url().endsWith('/'+operation)&&r.request().method()==='POST',{timeout:180000}).then(value=>({ok:true,value}),()=>({ok:false})):null;
 try{await button.click({timeout:15000});}catch{throw Error('DOC133_LAB_UI_TARGET_NOT_ACTIONABLE');}
 if(needsConfirm)check(confirmed,'UI_CONFIRMATION_MISSING');
 if(!response)return;
 const observed=await response;check(observed.ok,'UI_RESPONSE_NOT_OBSERVED');const r=observed.value;let body;try{body=await r.json();}catch{throw Error('DOC133_LAB_UI_RESPONSE_INVALID');}body=body.d??body;
 check(r.status()===200&&body.ok===true,'UI_OPERATION_NOT_CONFIRMED');return body.datos;
}
async function runConfigured({browser,environment=process.env}){
 const file=path.resolve(environment.DOC133_LAB_MANIFEST||''),m=runtime.manifest(file),dir=path.dirname(file);
 check(!m.purpose||m.purpose==='PREPARED_RECOVERY','SCENARIO_NOT_SUPPORTED');
 const profile=shared.validateProfile(read(path.join(dir,'profile.json')));
 check(environment.DOC133_LAB_AUTHORIZED===m.windowId&&environment.DOC111_E2E_SCENARIO==='EXPEDIENTE'&&profile.baseUrl===m.baseUrl&&profile.nivelRef==='7'&&profile.versionId==='38','AUTHORIZATION_REQUIRED');
 const grant=Object.fromEntries(['environment','account','select','effects','discardable'].map(k=>[k,environment['DOC111_AUTH_'+k.toUpperCase()]==='true']));shared.assertAuthorizations(grant);
 check(['USER','PASSWORD','MYSQL_USER','MYSQL_PASSWORD'].every(k=>environment['DOC111_E2E_'+k]),'PRIVATE_INPUT_REQUIRED');
 const appcmd=path.join(process.env.windir||'C:\\Windows','system32/inetsrv/appcmd.exe');
 try{
  const mapping=(await execute(appcmd,['list','vdir',m.siteName+'/GestionDocumental-Docuarchi.net/','/text:physicalPath'],{windowsHide:true})).stdout.trim();
  const pool=(await execute(appcmd,['list','app',m.siteName+'/GestionDocumental-Docuarchi.net','/text:applicationPool'],{windowsHide:true})).stdout.trim();
  const binding=(await execute(appcmd,['list','site',m.siteName,'/text:bindings'],{windowsHide:true})).stdout.trim();
  const expected=['http/'+m.binding,'http/[::1]:'+new URL(m.baseUrl).port+':localhost'].sort();
  check(path.resolve(mapping)===m.runtimeRoot&&pool===m.poolName&&binding.split(',').map(x=>x.trim()).sort().join(',')===expected.join(','),'IIS_MAPPING_CHANGED');
 }catch{throw Error('DOC133_LAB_IIS_MAPPING_CHANGED');}
 const store=require('../../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore();const lease=await store.acquire({contractId:'doc133-laboratory-window',scope:'local',role:'two-files',resourceKey:m.windowId,generation:m.windowId});await store.consume(lease,m.windowId);
 fs.writeFileSync(path.join(dir,'window.claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 let target,active,auth,stage='PRECHECK',result={status:'STOPPED',windowId:m.windowId},failure;const operations=[],started=Date.now();
 const ui=createUiGate(m,()=>target,op=>operations.push(op));
 const budget=createBudget(browser,(origin,sql,args)=>queryRows(sql,args,environment,origin==='RA'?'DOC111_E2E':'DOC111_DA_E2E'),{maximumSessions:m.preparedProof?1:2,maximumSelect:180,assertBrowserRequest:r=>{const u=new URL(r.url());return u.origin===new URL(m.baseUrl).origin?u.pathname.startsWith(new URL(m.baseUrl).pathname):!['localhost','127.0.0.1','docuarchi.local'].includes(u.hostname)&&r.method()==='GET';},allowBrowserMutation:r=>{budget.assertActive();active.assertReady();return ui.allow(r);}});
 const progress=s=>{stage=s;fs.writeFileSync(path.join(dir,'progress.json'),JSON.stringify({stage,windowId:m.windowId,updatedUtc:new Date().toISOString(),budget:budget.snapshot()}));console.log('DOC133_LAB_PROGRESS='+s);};
 const admit=()=>{budget.assertActive();active.assertReady();};
 let controlResumeCount=0;
 const makeDriver=async()=>{const base=await createInitializedDriver(auth,profile,grant);return Object.fromEntries(Object.entries(base).map(([k,fn])=>[k,async(...args)=>{admit();
  if(m.version===2){
   const c=m.continuation;check(k!=='receive','CONTINUATION_RECEIPT_FORBIDDEN');
   if(k==='request'){check(['ConsultarLote','ConsultarRecursosLote','ConsultarRecuperacionDocumentoV2','ReanudarLote'].includes(args[0])&&args[1]?.loteId===c.lotId,'CONTINUATION_OPERATION_FORBIDDEN');if(args[0]==='ReanudarLote'){check(!m.preparedProof&&controlResumeCount++===0,'CONTINUATION_RESUME_BUDGET');}}
   if(k==='pages'||k==='reopen')check(args[0]===c.lotId,'CONTINUATION_LOT_CHANGED');
  }
  return fn(...args);} ]));};
 let httpPreparationCount=0;
 const nativeStep=async step=>{admit();check(!m.preparedProof,'PREPARATION_REPLAY_FORBIDDEN');if(m.integrationProof)check(step==='PREPARE'&&httpPreparationCount++===0,'INTEGRATION_REPLAY_FORBIDDEN');check(Date.now()-started<780000,'NATIVE_TIME_RESERVE_REQUIRED');const r=await native(m,step);admit();return r;};
 try{
  const owners=await budget.query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',['141',environment.DOC111_E2E_USER]);
  check(owners.length===1&&String(owners[0].actor)==='141'&&String(owners[0].company)==='2'&&String(owners[0].active)==='1'&&String(owners[0].allowed)==='1','ACCOUNT_CHANGED');
  const controls=shared.createSelectControls(budget.query);let fixture;
  if(m.version===2){progress('READ_EXISTING_FIXTURE');const view=await controls.snapshot(m.continuation.lotId);fixture=require('./doc133-laboratory-continuation.cjs').assertView(m,view);}
  else{const roots=await budget.query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',['DOC120-'+m.fixtureRunId+'-RES','141','2']);check(roots.length===1&&String(roots[0].total)==='0','FIXTURE_ALREADY_PRESENT');}
  progress('ACTIVATING_LAB_PACKAGE');active=await runtime.start(file);
  progress('LOGIN');auth=await shared.openSession(budget.browser,profile,environment,grant);auth.page.removeAllListeners('dialog');
  let driver=await makeDriver();const references=[];
  if(m.version!==2){progress('PROVISIONING');fixture=await shared.prepareFileReservationFixture(driver,profile,shared.readFixture(profile),m.fixtureRunId,(kind,id)=>{references.push({kind,id});fs.appendFileSync(path.join(dir,'references.ndjson'),JSON.stringify({kind,id})+'\n');},async id=>{
   const p=await budget.query('RA','SELECT usuario_ref,ambito_ref,nivel_ref,version_id,estado FROM ra_integracion_plan WHERE plan_id=? LIMIT 2',[id]);check(p.length===1&&String(p[0].usuario_ref)==='141'&&String(p[0].ambito_ref)==='2'&&String(p[0].nivel_ref)==='7'&&String(p[0].version_id)==='38'&&p[0].estado==='REVISABLE','PLAN_CHANGED');
  });fixture.rootId=references.find(x=>x.kind==='raiz').id;}
  fs.writeFileSync(path.join(dir,'fixture.json'),JSON.stringify(fixture));
  grant.doc133Laboratory={issueKey:'DOC-133',windowId:m.windowId,loteId:fixture.lotId,archivoIds:fixture.files};
  let rows;
  if(m.version!==2){progress('STORING_SIBLING');rows=await driver.pages(fixture.lotId,'ARCHIVOS');let sibling=rows.find(x=>x.recursoId===fixture.files[1]);
  const stored=await driver.request('AvanzarLote',{loteId:fixture.lotId,recursoId:sibling.recursoId,fase:'ALMACENAR',revisionEsperada:sibling.revision,claveOperacion:crypto.randomBytes(16).toString('hex')});check(stored.estado==='CONFIRMADO','SIBLING_STORAGE_UNCONFIRMED');}
  const expected={...profile.expectations[0],nombre:'DOC120-'+m.fixtureRunId+'-RES',codigo:'DOC120-'+m.fixtureRunId+'-RES'};
  let view=await controls.snapshot(fixture.lotId),siblingFile=view.files.find(x=>String(x.archivo_id)===fixture.files[1]),siblingResult=JSON.parse(siblingFile.resultado_doc);
  const siblingProof=await controls.verifySelectedDocument(view,fixture.rootId,siblingResult,expected,'DOC111 Ordenes 0008.pdf');
  const saveScope=s=>fs.writeFileSync(path.join(dir,'native-scope.json'),JSON.stringify(s));
  let protectedControls,before;
  if(m.integrationProof){
   const proof=read(path.join(runtime.ROOT,'.tmp','doc133-lab-'+m.integrationProof.sourceWindowId,'native-integrate-result.json'));result.integration=proof;result.integrationSourceWindowId=m.integrationProof.sourceWindowId;result.integrationExecutedHere=false;
   if(m.preparedProof){
    target=read(path.join(runtime.ROOT,'.tmp','doc133-lab-'+m.preparedProof.sourceWindowId,'native-prepare-result.json')).scope;
    const selected=view.files.find(f=>String(f.archivo_id)===target.ArchivoId);
    if(m.selectedStorageProof)target={...target,RevisionLote:Number(view.lot.revision),RevisionArchivo:Number(selected.revision)};
    else check(Number(view.lot.revision)===target.RevisionLote&&Number(selected.revision)===target.RevisionArchivo,'PREPARED_REVISIONS_CHANGED');
    progress(m.selectedStorageProof?'VERIFY_EXISTING_HTTP_CLOSURE':'VERIFY_EXISTING_PREPARED');const candidate=await driver.request('ConsultarRecuperacionDocumentoV2',{loteId:target.LoteId,intentoId:target.IntentoId,revisionLoteEsperada:target.RevisionLote,revisionArchivoEsperada:target.RevisionArchivo});check(candidate.loteId===target.LoteId&&candidate.archivoId===target.ArchivoId&&candidate.raizId===target.RaizId&&candidate.intentoId===target.IntentoId&&candidate.creacionConfirmada===true&&(m.selectedStorageProof?candidate.cierreDisponible===false&&candidate.faseObservada==='RESULTADO'&&candidate.motivo==='INTENTO_CERRADO':candidate.cierreDisponible===true&&candidate.faseObservada==='PREPARADO'&&candidate.motivo==='PREPARADO_CANDIDATO'),'EXISTING_PREPARED_NOT_ELIGIBLE');result.preparationExecutedHere=false;result.preparationSourceWindowId=m.preparedProof.sourceWindowId;result.restartSourceWindowId=m.preparedProof.sourceWindowId;
    if(m.selectedStorageProof){result.closureExecutedHere=false;result.closureSourceWindowId=m.selectedStorageProof.sourceWindowId;result.resumeExecutedHere=false;result.resumeSourceWindowId=m.selectedStorageProof.sourceWindowId;}
   }else{target=await prepareAfterVerifiedIntegration({m,fixture,view,driver,nativeStep,saveScope,progress});saveScope(target);}
  }else{
  progress('PREPARING_FIRST_ATTEMPT');saveScope(scopeFor(m,fixture));const first=await nativeStep('PREPARE');check(first.status==='PREPARED_PAUSED','PREPARE_NOT_CONFIRMED');target=first.scope;saveScope(target);
  protectedControls=prepared.createControls(budget.query,recoveryWindow(m,target),profile);before=await protectedControls.snapshot();
  progress('MYSQL_ROLLBACK_AND_CONCURRENCY');const integration=await nativeStep('INTEGRATE');check(integration.status==='PASS','INTEGRATION_FAILED');const after=await protectedControls.snapshot();check(before.protectedHash===after.protectedHash,'INTEGRATION_CHANGED_SIBLING');
  result.integration=integration;
  progress('PREPARING_HTTP_CLOSURE');await driver.request('ReanudarLote',{loteId:fixture.lotId,revisionEsperada:Number(after.lot.revision)});saveScope(scopeFor(m,fixture));const second=await nativeStep('PREPARE2');check(second.status==='PREPARED_PAUSED','PREPARE_NOT_CONFIRMED');target=second.scope;saveScope(target);
  }
  // Close the first session, restart only this own pool, then authenticate again.
  if(!m.preparedProof){await auth.context.close();auth=null;progress('RESTARTING_OWN_LAB_POOL');
  try{await execute(path.join(process.env.windir||'C:\\Windows','system32/inetsrv/appcmd.exe'),['recycle','apppool',m.poolName],{windowsHide:true,timeout:30000});}catch{throw Error('DOC133_LAB_RESTART_UNCONFIRMED');}
  progress('LOGIN_AFTER_RESTART');admit();auth=await shared.openSession(budget.browser,profile,environment,grant);auth.page.removeAllListeners('dialog');driver=await makeDriver();}
  await driver.reopen(fixture.lotId);
  protectedControls=prepared.createControls(budget.query,recoveryWindow(m,target),profile);before=await protectedControls.snapshot();
  if(!m.selectedStorageProof){
  progress('UI_QUALIFICATION');const candidate=await uiAction(auth.page,'consultar-cierre-preparado',target.ArchivoId,{operation:'ConsultarRecuperacionDocumentoV2'});check(candidate.cierreDisponible===true&&candidate.creacionConfirmada===true&&candidate.faseObservada==='PREPARADO','NOT_ELIGIBLE_AFTER_RESTART');
  progress('UI_CANCEL');await uiAction(auth.page,'cerrar-preparado',target.ArchivoId,{accept:false});check(operations.length===0,'CANCEL_MUTATED');
  progress('UI_CLOSE');ui.arm({operation:'RecuperarDocumentoV2'});const closed=await uiAction(auth.page,'cerrar-preparado',target.ArchivoId,{operation:'RecuperarDocumentoV2'});check(!ui.pending()&&closed.cierreSinInvocacion===true&&closed.documentoConfirmado===false&&closed.codigo==='EJECUCION_CERRADA_SIN_INVOCACION','HTTP_CLOSURE_UNCONFIRMED');
  const closedView=await protectedControls.snapshot();check(before.protectedHash===closedView.protectedHash&&String(closedView.lot.detencion_solicitada)==='1'&&closedView.file.estado_efecto==='NO_INICIADO','CLOSURE_CHANGED_PROTECTED_DATA');
  progress('UI_RESUME_SELECTED');ui.arm({operation:'ReanudarLote',revision:Number(closedView.lot.revision)});await uiAction(auth.page,'reanudar-seleccion',target.ArchivoId,{operation:'ReanudarLote'});check(operations.join(',')==='RecuperarDocumentoV2,ReanudarLote','RESUME_STARTED_OTHER_EFFECT');
  }
  rows=await driver.pages(fixture.lotId,'ARCHIVOS');const chosen=assertSelectedPending(rows,target),beforeStore=await controls.snapshot(fixture.lotId),originalBefore=await controls.snapshotNombre(fixture.lotId,target.ArchivoId);
  if(m.selectedStorageProof)await uiAction(auth.page,'ver-accion',target.ArchivoId);
  progress('UI_STORE_SELECTED');ui.arm({operation:'AvanzarLote',revision:chosen.revision});const saved=await uiAction(auth.page,m.selectedStorageProof?'fase':'guardar-seleccion',target.ArchivoId,{operation:'AvanzarLote',phase:m.selectedStorageProof?'ALMACENAR':null});check(saved.estado==='CONFIRMADO'&&!ui.pending()&&operations.join(',')===(m.selectedStorageProof?'AvanzarLote':'RecuperarDocumentoV2,ReanudarLote,AvanzarLote'),'SELECTED_STORAGE_UNCONFIRMED');
  progress('POSTFLIGHT');view=await controls.snapshot(fixture.lotId);const finalFile=view.files.find(x=>String(x.archivo_id)===target.ArchivoId),documentResult=JSON.parse(finalFile.resultado_doc);
  for(const [key,value]of Object.entries({loteId:fixture.lotId,archivoId:target.ArchivoId,documentoId:documentResult.DocumentoId,inventarioId:documentResult.InventarioId}))if(typeof value==='string'&&/^[1-9][0-9]{0,9}$/.test(value))result[key]=value;
  result.storageAttemptId=assertStoredTransition(beforeStore,view,target);const originalAfter=await controls.snapshotNombre(fixture.lotId,target.ArchivoId);check(require('node:util').isDeepStrictEqual(originalBefore.original,originalAfter.original)&&require('node:util').isDeepStrictEqual(originalBefore.correcciones,originalAfter.correcciones),'STORAGE_CHANGED_ORIGINAL');
  await controls.verifySelectedDocument(view,fixture.rootId,documentResult,expected,shared.FILE_NAME);
  const siblingAfter=await controls.verifySelectedDocument(view,fixture.rootId,siblingResult,expected,'DOC111 Ordenes 0008.pdf');check(siblingProof.selectedDocumentFingerprint===siblingAfter.selectedDocumentFingerprint,'POSTFLIGHT_CHANGED_SIBLING');check(view.files.every(f=>f.estado_efecto==='COMPLETADO')&&view.lot.estado==='COMPLETADO','POSTFLIGHT_LOT_NOT_COMPLETE');
  budget.assertActive();active.assertReady();result={...result,status:'PASS',loteId:fixture.lotId,archivoId:target.ArchivoId,intentoId:target.IntentoId,expedienteId:fixture.expedientId,documentoId:documentResult.DocumentoId,inventarioId:documentResult.InventarioId,httpClosure:true,restart:true,cancelPreserved:true,selectedResume:true,selectedStorage:true,siblingPreserved:true,resourcesPreserved:true,mainResourcesTouched:false};
 }catch(e){failure=e;budget.stop('UNEXPECTED_FAILURE');result={...result,status:'STOPPED',stage,code:/^(?:DOC133|DOC111|DOC119)_[A-Z0-9_]+$/.test(e.message)?e.message:'DOC133_LAB_FAILED_RESULT_UNCERTAIN',operation:e.operation??null,httpStatus:e.httpStatus??null,serverCode:e.serverCode??null};}
 finally{
  if(auth)await auth.context.close().catch(()=>{});try{if(active)result.runtimeRestored=active.restore();}catch{result.status='STOPPED';result.runtimeRestored=false;result.code='DOC133_LAB_RESTORATION_UNCONFIRMED';}
  budget.dispose();result.budget=budget.snapshot();result.finishedUtc=new Date().toISOString();fs.writeFileSync(path.join(dir,'e2e-result.json'),JSON.stringify(result,null,2));console.log('DOC133_LAB_RESULT='+JSON.stringify(result));
 }
 if(failure||result.status!=='PASS')throw Error(result.code||'DOC133_LAB_STOPPED');return result;
}
module.exports={runConfigured,scopeFor,recoveryWindow,createUiGate,createInitializedDriver,prepareAfterVerifiedIntegration,locateUiControl,assertSelectedPending,assertStoredTransition,native};
