'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const shared=require('../tests/support/doc111-importacion-carpetas.cjs');
const adapter=require('../tests/support/doc136-seven-phases.cjs');
const tty=require('./support/interactive-e2e-console.cjs');
const {createBudget}=require('../tests/support/doc131-egresos.cjs');
const {queryRows}=require('./support/doc32-e2e-odbc.cjs');
const base='C:/Users/maum_/source/repos/.tmp';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const check=(x,c)=>{if(!x)throw Error('DOC136_SEVEN_'+c);};
function profile(){return shared.validateProfile(JSON.parse(fs.readFileSync(path.join(root,'tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json'),'utf8').replace(/^\uFEFF/,'')));}
function prepare(){
 const p=profile(),bytes=shared.readFixture(p),windowId=crypto.randomBytes(16).toString('hex');
 const scope={version:1,ticket:'DOC-136',windowId,baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',actorRef:'141',companyRef:'2',levelRef:'223',versionId:'54',importDate:'2026-12-23',rootName:'DOC136_'+windowId.slice(0,12),fileName:'225-ORDENES DE REPARACION-7004128695-FORTUNER SR 2.8.pdf',fixtureBytes:bytes.length,fixtureSha256:sha(bytes),dllSha256:sha(fs.readFileSync(path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'))),authorization:'USER_AUTHORIZED_MINIMAL_AUXILIARY_SEVEN_PHASES_VISIBLE_CHROMIUM',expiresUtc:new Date(Date.now()+7200000).toISOString()};
 scope.preparationKey=crypto.randomBytes(16).toString('hex');adapter.validateScope(scope);const folder=path.join(base,'doc136-seven-'+windowId);fs.mkdirSync(folder);fs.mkdirSync(path.join(folder,scope.rootName));fs.writeFileSync(path.join(folder,scope.rootName,scope.fileName),bytes,{flag:'wx'});fs.writeFileSync(path.join(folder,'scope.json'),JSON.stringify(scope,null,2),{flag:'wx'});
 return{status:'PREPARED_NO_CONNECTION',scopeFile:path.join(folder,'scope.json'),auxiliaryRoots:1,auxiliaryFiles:1,maximumWriterCalls:1};
}
function parentProof(){
 const folder=path.join(base,'doc136-seven-041f1a1a92a634fa66a00d06864abf1d');const r=JSON.parse(fs.readFileSync(path.join(folder,'result.json'),'utf8'));
 check(r.status==='STOPPED'&&r.code==='DOC136_SEVEN_SERVER_REJECTION'&&r.operation==='RegistrarPartePreparacion'&&r.serverCode==='SOLICITUD_INVALIDA'&&r.httpStatus===400&&r.credentialsCleared===true&&r.references?.preparacionId==='43'&&Object.keys(r.references).length===1&&r.completedPhases.length===0&&r.commandCounts.IniciarPreparacionPlan===1&&r.commandCounts.RegistrarPartePreparacion===1,'PARENT_EVIDENCE_CHANGED');
 return sha(JSON.stringify(['scope.json','claim.json','result.json','source-hashes.json'].map(f=>[f,sha(fs.readFileSync(path.join(folder,f)))])));
}
function prepareExisting(){
 const oldFolder=path.join(base,'doc136-seven-041f1a1a92a634fa66a00d06864abf1d'),old=JSON.parse(fs.readFileSync(path.join(oldFolder,'scope.json'),'utf8'));
 const checkpoint=JSON.parse(fs.readFileSync(path.join(base,'doc136-preparation43-reference.json'),'utf8'));
 check(Number.isFinite(Date.parse(checkpoint.expiresUtc))&&Date.parse(checkpoint.expiresUtc+'Z')>Date.now(),'EXISTING_PREPARATION_EXPIRED');
 check(checkpoint.preparationId==='43'&&checkpoint.revision===5&&checkpoint.state==='BORRADOR'&&checkpoint.parts.length===2&&checkpoint.parts.every(p=>p.estado==='VALIDADA'),'CHECKPOINT_CHANGED');
 const scope={...old,version:2,windowId:crypto.randomBytes(16).toString('hex'),importDate:'2026-12-23',preparationKey:checkpoint.preparationKey,expiresUtc:new Date(Date.now()+7200000).toISOString(),continuation:{windowId:'041f1a1a92a634fa66a00d06864abf1d',preparationId:'43',evidenceSha256:parentProof()}};
 adapter.validateScope(scope);const folder=path.join(base,'doc136-seven-'+scope.windowId);fs.mkdirSync(folder);fs.mkdirSync(path.join(folder,scope.rootName));fs.copyFileSync(path.join(oldFolder,scope.rootName,scope.fileName),path.join(folder,scope.rootName,scope.fileName));const scopeFile=path.join(folder,'scope.json');fs.writeFileSync(scopeFile,JSON.stringify(scope,null,2),{flag:'wx'});load(scopeFile);return{status:'PREPARED_EXISTING_NO_CONNECTION',scopeFile,preparationId:'43',newPreparations:0,newRoots:1,newDocuments:1};
}
function load(file){
 const folder=path.dirname(path.resolve(file));check(path.resolve(base)===path.dirname(folder)&&/^doc136-seven-[a-f0-9]{32}$/.test(path.basename(folder))&&path.basename(file)==='scope.json','SCOPE_PATH_INVALID');
 const scope=adapter.validateScope(JSON.parse(fs.readFileSync(file,'utf8'))),p=profile();check(path.basename(folder)==='doc136-seven-'+scope.windowId,'SCOPE_PATH_INVALID');
 if(scope.version===2)check(parentProof()===scope.continuation.evidenceSha256,'PARENT_EVIDENCE_CHANGED');
 const bytes=fs.readFileSync(path.join(folder,scope.rootName,scope.fileName));check(bytes.length===scope.fixtureBytes&&sha(bytes)===scope.fixtureSha256&&bytes.subarray(0,5).toString()==='%PDF-','FIXTURE_CHANGED');
 check(sha(fs.readFileSync(path.join(root,'bin/GestionDocumental-Docuarchi.net.dll')))===scope.dllSha256&&!fs.existsSync(path.join(root,'app_offline.htm')),'RUNTIME_CHANGED');
 p.nivelRef=scope.levelRef;p.versionId=scope.versionId;p.mode='EXPEDIENTE';p.ignoreHttpsErrors=false;p.docuarchiOdbcDsn=p.odbcDsn;p.fechaInicialImportacion=scope.importDate;return{scope,p,bytes,folder};
}
function report(scope,rows,status){
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return '<!doctype html><html lang="es"><meta charset="utf-8"><title>DOC-136 · Resultados reales E2E</title><style>body{font:17px system-ui;background:#f4f6fa;color:#14263e;margin:32px}main{max-width:1100px;margin:auto;background:white;padding:28px;border-radius:14px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:14px;border-bottom:1px solid #dce3ed}strong{color:#067442}code{font-size:14px}a{color:#174ea6}</style><main><h1>DOC-136 · Prueba local en Chromium</h1><p>Informe del arnés E2E. La aplicación original está en la otra pestaña.</p><p>LUZ.AGUILERA · nivel 223 · '+esc(scope.rootName)+'</p><p>Estado: <strong>'+esc(status)+'</strong></p><table><thead><tr><th>Fase</th><th>Resultado real</th><th>Comprobación</th></tr></thead><tbody>'+Array.from({length:7},(_,i)=>{const r=rows.find(x=>x.phase===i+1);return '<tr><td>'+(i+1)+'</td><td>'+(r?esc(r.name)+' · <strong>'+esc(r.status)+'</strong>':'Pendiente')+'</td><td><code>'+(r?esc(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!['phase','name','status','utc'].includes(k))))):'Sin ejecutar')+'</code></td></tr>';}).join('')+'</tbody></table><p>Los cortes simulan pérdida del acuse después del procesamiento del servidor. No simulan una caída interna del servidor.</p></main></html>';
}
async function execute(file){
 const {scope:s,p,bytes,folder}=load(file);tty.requireInteractiveConsole();check(!fs.existsSync(path.join(folder,'claim.json')),'WINDOW_CONSUMED');
 const values={},environment={},authorization={environment:true,account:true,effects:true,discardable:true,select:true};
 let browser,budget,auth,driver,armed=null,stage='CREDENTIALS',result;const rows=[],references={},commandCounts={};
 const progress=x=>{fs.appendFileSync(path.join(folder,'progress.ndjson'),JSON.stringify(x)+'\n');console.log('DOC136_REAL='+JSON.stringify(x));};
 try{
  console.log('DOC-136 LOCAL · LUZ.AGUILERA · nivel223 · un lote auxiliar / un PDF / un guardado. Chromium visible; siete cortes reales de respuesta. Lote87 solo lectura.');
  await tty.collectValue(values,'password','Contraseña LUZ.AGUILERA (oculta)',{secret:true});
  await tty.collectValue(values,'dbUser','Cuenta MySQL de lectura para los controles RA/DA (oculta)',{secret:true});
  await tty.collectValue(values,'dbPassword','Contraseña MySQL de lectura (oculta)',{secret:true});
  Object.assign(environment,Object.fromEntries(Object.entries(process.env).filter(([k])=>['SystemRoot','WINDIR','TEMP','TMP','PATH','Path','ComSpec','PATHEXT'].includes(k))),{DOC111_E2E_USER:'LUZ.AGUILERA',DOC111_E2E_PASSWORD:values.password,DOC111_E2E_MODULE:'GESTOR',DOC136_E2E_ODBC_DSN:p.odbcDsn,DOC136_E2E_MYSQL_USER:values.dbUser,DOC136_E2E_MYSQL_PASSWORD:values.dbPassword,DOC136_DA_E2E_ODBC_DSN:p.docuarchiOdbcDsn,DOC136_DA_E2E_MYSQL_USER:values.dbUser,DOC136_DA_E2E_MYSQL_PASSWORD:values.dbPassword});
  load(file);fs.writeFileSync(path.join(folder,'claim.json'),JSON.stringify({windowId:s.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
  const rawQuery=(origin,sql,args)=>{check(['RA','DA'].includes(origin)&&/^SELECT\b/.test(sql)&&!/[;]|\b(?:FOR UPDATE|INTO|SLEEP|BENCHMARK)\b/i.test(sql)&&args.length>0&&args.length<=4,'SQL_OUTSIDE_SCOPE');return queryRows(sql,args,environment,origin==='DA'?'DOC136_DA_E2E':'DOC136_E2E');};
  stage='READONLY_PREFLIGHT';check((await rawQuery('RA','SELECT lote_id FROM ra_integracion_lote WHERE lote_id=?',['87'])).length===1,'BASELINE_MISSING');
  check((await rawQuery('DA','SELECT NOMBRE FROM system1 WHERE id_gabinete=?',['43'])).length===1,'DA_CABINET_MISSING');
  browser=await require('../node_modules/playwright').chromium.launch({headless:false,slowMo:80,args:['--start-maximized']});
  const matches=request=>{
   if(!armed||request.method()!=='POST')return false;const u=new URL(request.url());
   if(u.origin!==new URL(s.baseUrl).origin||!u.pathname.toLowerCase().startsWith(new URL(s.baseUrl).pathname.toLowerCase()))return false;
   if(armed.operation==='UPLOAD'){
    if(!/\/ImportacionCarpetasUpload\.ashx$/i.test(u.pathname))return false;
    const body=request.postDataBuffer()?.toString('latin1')||'';
    return ['loteId','archivoId','claveIntento'].every(k=>body.includes('name="'+k+'"\r\n\r\n'+armed.payload[k]+'\r\n'))&&body.includes('filename="'+s.fileName+'"')&&request.postDataBuffer().includes(bytes);
   }
   try{return u.pathname.endsWith('/WebServiceImportacionCarpetas.asmx/'+armed.operation)&&JSON.stringify(request.postDataJSON()?.solicitud)===JSON.stringify(armed.payload);}catch{return false;}
  };
  budget=createBudget(browser,rawQuery,{maximumSessions:1,maximumHttp:1800,maximumSelect:180,allowBrowserMutation:matches,handleBrowserMutation:async(route,request)=>{
   check(matches(request),'UNEXPECTED_MUTATION');const operation=armed;armed=null;operation.sent=true;
   if(!operation.drop){await route.continue();return;}
   const response=await route.fetch({maxRedirects:0,timeout:390000});let body;try{const raw=await response.json();body=raw?.d??raw;if(typeof body==='string')body=JSON.parse(body);}catch{body=null;}
   operation.httpStatus=response.status();operation.serverOk=body?.ok===true;operation.serverCode=typeof body?.codigo==='string'?body.codigo:null;
   if(operation.serverOk)await route.abort('connectionreset');else await route.fulfill({response});
  }});
  stage='LOGIN';auth=await shared.openSession(budget.browser,p,environment,authorization);driver=shared.createDriver(auth,p,authorization);
  const controls=shared.createSelectControls(adapter.paginateReferenceAudit(budget.query));
  const bindApi=()=>auth.page.evaluate(()=>{const host=document.querySelector('#doc111-importacion');if(!host||!window.ImportacionCarpetasApi)throw Error('API_UNAVAILABLE');window.__doc136TestApi=window.ImportacionCarpetasApi.crear({url:host.getAttribute('data-api'),uploadUrl:host.getAttribute('data-upload'),token:host.getAttribute('data-token')});});
  const openPreparationNative=async(expectSealed)=>{
   const preparationId=references.preparacionId||s.continuation?.preparationId;
   check(typeof preparationId==='string'&&/^[1-9][0-9]*$/.test(preparationId),'PREPARATION_ID_REQUIRED');
   await auth.page.evaluate(preparationId=>{const host=document.querySelector('#doc111-importacion');if(!window.PreparacionSegmentadaImportacion.referencias(window.sessionStorage,host.getAttribute('data-recuperacion')).guardar(preparationId))throw Error('REFERENCE_UNAVAILABLE');},preparationId);
   await auth.page.reload({waitUntil:'domcontentloaded',timeout:60000});await driver.refreshToken();
   const access=auth.page.locator('[data-doc111-query-open]');
   if(!await access.isVisible()&&await auth.page.locator('#doc110-navigation-toggle').count())await auth.page.locator('#doc110-navigation-toggle').click();
   await access.click();await auth.page.locator('[data-doc111-action="consultar-preparacion"]').filter({visible:true}).first().click();
   if(expectSealed)await auth.page.locator('.doc136-confirmacion').filter({visible:true}).first().waitFor({state:'visible',timeout:30000});
   else await auth.page.locator('.doc111-notice').filter({hasText:'Revisión consultada:'}).waitFor({state:'visible',timeout:30000});
   await bindApi();await auth.page.bringToFront();
  };
  await bindApi();
  if(s.version===2){await openPreparationNative(false);await auth.page.screenshot({path:path.join(folder,'inicio-preparacion-43-interfaz.png'),fullPage:false});progress({stage:'NATIVE_INITIAL_PREPARATION_VISIBLE',preparationId:'43',screenshot:'inicio-preparacion-43-interfaz.png'});}
  const invoke=async(operation,payload,drop=false,upload=false)=>{
   check(!armed,'CONCURRENT_COMMAND');const mutation=upload||!/^(Consultar|Abrir|Listar)/.test(operation);
   const cut={operation:upload?'UPLOAD':operation,payload,drop,sent:false};if(mutation){check(!(s.version===2&&['IniciarPreparacionPlan','RegistrarPartePreparacion','ValidarPartePreparacion'].includes(operation)),'PREPARATION_ALREADY_CREATED');adapter.guardCommand(cut.operation,payload,commandCounts);armed=cut;}
   const observed=await auth.page.evaluate(async({operation,payload,upload,name,b64})=>{
    try{let value;if(upload){const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));value=await window.__doc136TestApi.recibir(payload,new File([bytes],name,{type:'application/pdf'}));}else value=await window.__doc136TestApi.invocar(operation,payload);return{ok:true,value};}
    catch(e){return{ok:false,code:e.codigo||'UNKNOWN',uncertain:e.resultadoIncierto===true,httpStatus:e.httpStatus||null};}
   },{operation,payload,upload,name:s.fileName,b64:upload?bytes.toString('base64'):null});
   armed=null;
   if(drop){
    progress({stage:'ACK_CUT_OBSERVATION',operation:cut.operation,phase:payload.fase||null,httpStatus:cut.httpStatus||null,serverOk:cut.serverOk===true,serverCode:cut.serverCode,clientCode:observed.code||null,clientUncertain:observed.uncertain===true});
    if(!(cut.sent&&cut.serverOk&&cut.httpStatus===200&&!observed.ok&&observed.uncertain)){const e=Error('DOC136_SEVEN_CUT_NOT_CONFIRMED');e.operation=operation;e.serverCode=cut.serverCode;e.httpStatus=cut.httpStatus;throw e;}
    return null;
   }
   if(!observed.ok){const e=Error('DOC136_SEVEN_SERVER_REJECTION');e.operation=operation;e.serverCode=observed.code;e.httpStatus=observed.httpStatus;throw e;}return observed.value;
  };
  stage='SEVEN_PHASES';
  result=await adapter.run({scope:s,controls,call:invoke,upload:(request,drop)=>invoke('UPLOAD',request,drop,true),pages:(lot,type)=>driver.pages(lot,type),reference:refs=>{Object.assign(references,refs);fs.writeFileSync(path.join(folder,'references.json'),JSON.stringify(references,null,2));},onProgress:progress,
   verify:async(lot,expected)=>controls.verify(lot,{...p,expectations:[expected]},{singleRoot:true,fileNames:[s.fileName]}),
   show:async row=>{
    if(references.loteId){await driver.reopen(references.loteId);}
    else{
     // Restore only the public checkpoint through the production reference helper.
     // The native view retrieves its content from IIS; no synthetic model is rendered.
     await openPreparationNative(true);
    }
    await bindApi();await auth.page.bringToFront();
    const modal=auth.page.locator('.doc111-dialog:visible').first();
    check(await modal.count()===1,'NATIVE_INTERFACE_NOT_VISIBLE');
    const screenshot='fase-'+row.phase+'-interfaz.png';await auth.page.screenshot({path:path.join(folder,screenshot),fullPage:false});
    progress({stage:'NATIVE_INTERFACE_STOP',phase:row.phase,lotId:references.loteId||null,preparationId:references.preparacionId,screenshot,pauseSeconds:15});
    await new Promise(resolve=>setTimeout(resolve,15000));
    rows.push(row);fs.writeFileSync(path.join(folder,'resultados.html'),report(s,rows,'EN CURSO'));
    return{native:true,screenshot,pauseSeconds:15};
   }});
  budget.assertActive();load(file);result={...result,counts:budget.snapshot(),commandCounts,preflightSelect:2,references,authenticated:true,finishedUtc:new Date().toISOString(),credentialsCleared:true};
 }catch(error){result={status:'STOPPED',stage,windowId:s.windowId,references,commandCounts,completedPhases:rows.map(x=>x.phase),code:/^(DOC136_SEVEN_|DOC111_|DOC119_)[A-Z0-9_]+$/.test(error?.message)?error.message:'DOC136_SEVEN_UNEXPECTED_FAILURE',counts:budget?.snapshot()||null,noAutomaticRetry:true,credentialsCleared:true,finishedUtc:new Date().toISOString()};if(/^[A-Za-z]+$/.test(error?.operation||''))result.operation=error.operation;if(/^[A-Z0-9_]{1,100}$/.test(error?.serverCode||''))result.serverCode=error.serverCode;if(Number.isInteger(error?.httpStatus))result.httpStatus=error.httpStatus;
 }finally{
  progress({stage:'RUN_OUTCOME_BEFORE_RELEASE',status:result?.status||'STOPPED',code:result?.code||null,references});
  fs.writeFileSync(path.join(folder,'resultados.html'),report(s,rows,result?.status||'STOPPED'));
  if(auth&&!auth.page.isClosed()){await auth.page.bringToFront().catch(()=>{});console.log('Interfaz real visible 45 segundos; referencias conservadas.');await new Promise(resolve=>setTimeout(resolve,45000));}
  budget?.dispose();if(auth)await auth.context.close().catch(()=>{});if(browser)await browser.close().catch(()=>{});for(const k of Object.keys(values))delete values[k];for(const k of Object.keys(environment))delete environment[k];
 }
 fs.writeFileSync(path.join(folder,'result.json'),JSON.stringify(result,null,2),{flag:'wx'});console.log('DOC136_RESULT='+JSON.stringify(result));return result;
}
async function main(args){if(args.length===1&&args[0]==='--prepare')return prepare();if(args.length===1&&args[0]==='--prepare-existing')return prepareExisting();check(args.length===2&&['--check','--execute'].includes(args[0]),'ARGUMENT_INVALID');if(args[0]==='--check'){const x=load(args[1]);check(!fs.existsSync(path.join(x.folder,'claim.json')),'WINDOW_CONSUMED');return{status:'CHECK_PASS_NO_CONNECTION',windowId:x.scope.windowId};}return execute(args[1]);}
if(require.main===module)main(process.argv.slice(2)).then(r=>{console.log(JSON.stringify(r));if(r.status==='STOPPED')process.exitCode=2;}).catch(e=>{console.error(/^DOC136_SEVEN_[A-Z0-9_]+$/.test(e.message)?e.message:'DOC136_SEVEN_PREFLIGHT_FAILED');process.exitCode=2;});
module.exports={prepare,load,execute,report,main};
