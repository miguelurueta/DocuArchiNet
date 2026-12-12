'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),{promisify,isDeepStrictEqual:equal}=require('node:util');
const tty=require('./support/interactive-e2e-console.cjs'),{queryRows}=require('./support/doc32-e2e-odbc.cjs'),shared=require('../tests/support/doc111-importacion-carpetas.cjs'),{createBudget}=require('../tests/support/doc131-egresos.cjs');
const {ROOT,TARGET}=require('./inspect-doc133-final-case.cjs'),{SCOPE}=require('../tests/support/doc133-final-case-inspection.cjs'),r=require('../tests/support/doc133-closure-result-read.cjs');
const PRIOR='.tmp/doc133-final-case-432a828ff57bb0d8a4390c6a5b08407a/result.json';
const SOURCES=['tools/e2e/scripts/read-doc133-closure-result.cjs','tools/e2e/tests/support/doc133-closure-result-read.cjs','tools/e2e/tests/support/doc133-final-case-inspection.cjs','tools/e2e/scripts/inspect-doc133-final-case.cjs','tools/e2e/tests/support/doc111-importacion-carpetas.cjs','tools/e2e/tests/support/authenticated-workflow-session.cjs','tools/e2e/tests/support/doc131-egresos.cjs','tools/e2e/tests/support/doc110-safe-request.cjs','tools/e2e/scripts/support/interactive-e2e-console.cjs','tools/e2e/scripts/support/doc32-e2e-odbc.cjs','tools/e2e/scripts/query-doc32-odbc-fingerprint.ps1','tools/e2e/scripts/support/doc115-readonly-failure.ps1','js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js','js/login/segundo-factor.js','gestor.aspx','Site1.Master','webservice/WebServiceLoginSegundoFactor.asmx.vb','Gestion/WebFormProducionDocumental.aspx','Web.config','bin/GestionDocumental-Docuarchi.net.dll',PRIOR];
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),execute=promisify(cp.execFile);
function prepare(){
 r.priorVerified(read(path.join(ROOT,PRIOR)));const windowId=crypto.randomBytes(16).toString('hex'),directory=path.join(ROOT,'.tmp','doc133-result-read-'+windowId);fs.mkdirSync(directory);
 const dsn=read(path.join(ROOT,'.tmp/doc133-final-case-432a828ff57bb0d8a4390c6a5b08407a/profile.json'));
 const profile={...dsn,baseUrl:r.BASE,nivelRef:'223',ignoreHttpsErrors:true,timeoutMilliseconds:60000};fs.writeFileSync(path.join(directory,'profile.json'),JSON.stringify(profile,null,2),{flag:'wx'});
 const m={version:1,issueKey:'DOC-133',kind:'AUTHENTICATED_EXISTING_CLOSURE_READ',environment:'LOCAL',windowId,scope:SCOPE,maximum:r.MAXIMUM,targetSha256:TARGET,profileSha256:sha(path.join(directory,'profile.json')),sources:Object.fromEntries(SOURCES.map(file=>[file,sha(path.join(ROOT,file))]))};
 const file=path.join(directory,'proposal.json');fs.writeFileSync(file,JSON.stringify(m,null,2),{flag:'wx'});load(file);return{status:'PREPARED_NOT_AUTHORIZED',windowId,file,maximum:m.maximum};
}
function load(file){
 file=path.resolve(file);const m=read(file),directory=path.join(ROOT,'.tmp','doc133-result-read-'+m.windowId);
 r.check(equal(Object.keys(m).sort(),['version','issueKey','kind','environment','windowId','scope','maximum','targetSha256','profileSha256','sources'].sort())&&m.version===1&&m.issueKey==='DOC-133'&&m.kind==='AUTHENTICATED_EXISTING_CLOSURE_READ'&&m.environment==='LOCAL'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&equal(m.scope,SCOPE)&&equal(m.maximum,r.MAXIMUM)&&m.targetSha256===TARGET&&file===path.join(directory,'proposal.json'),'MANIFEST_INVALID');
 r.check(!fs.existsSync(path.join(directory,'claim.json'))&&!fs.existsSync(path.join(directory,'result.json')),'WINDOW_CONSUMED');
 const baseline=()=>{
  r.check([directory,file,path.join(directory,'profile.json')].every(p=>!fs.lstatSync(p).isSymbolicLink())&&!fs.existsSync(path.join(ROOT,'app_offline.htm')),'PATH_OR_MAINTENANCE_CHANGED');
  r.check(Object.keys(m.sources).length===SOURCES.length&&SOURCES.every(source=>sha(path.join(ROOT,source))===m.sources[source])&&sha(path.join(directory,'profile.json'))===m.profileSha256,'SOURCE_OR_RUNTIME_CHANGED');
 };
 baseline();const profile=read(path.join(directory,'profile.json'));r.check(profile.baseUrl===r.BASE&&profile.nivelRef==='223'&&profile.ignoreHttpsErrors===true&&profile.timeoutMilliseconds===60000&&['odbcDsn','docuarchiOdbcDsn'].every(k=>/^[A-Za-z0-9 _.-]{1,128}$/.test(profile[k]||'')),'PROFILE_INVALID');r.priorVerified(read(path.join(ROOT,PRIOR)));return{m,directory,file,profile,baseline};
}
function authorize(x,a){r.check(a?.version===1&&a.authorized===true&&a.windowId===x.m.windowId&&a.environment==='LOCAL'&&a.kind===x.m.kind&&a.manifestSha256===sha(x.file)&&equal(a.scope,x.m.scope)&&equal(a.maximum,x.m.maximum),'AUTHORIZATION_REQUIRED');}
async function main(args){
 if(args.length===1&&args[0]==='--prepare')return prepare();
 const [mode,file]=args;r.check(args.length===2&&['--check','--execute'].includes(mode),'ARGUMENT_INVALID');const x=load(file),{m,directory,profile,baseline}=x;
 if(mode==='--check')return{status:'CHECK_PASS_NO_CONNECTION',windowId:m.windowId,maximum:m.maximum};
 authorize(x,read(path.join(directory,'authorization.json')));tty.requireInteractiveConsole();fs.writeFileSync(path.join(directory,'claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const values={},state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT',http:0,select:0,sessions:0,resultQueries:0,mutations:0},save=()=>fs.writeFileSync(path.join(directory,'state.json'),JSON.stringify(state,null,2));let browser,budget,environment,auth,before,gate;
 let report={windowId:m.windowId,status:'STOPPED',mutations:0};save();
 try{
  for(const[key,label]of [['appUser','Cuenta de aplicación LOCAL correspondiente al usuario 141'],['appPassword','Contraseña de aplicación'],['sqlUser','Cuenta SQL de sólo lectura LOCAL'],['sqlPassword','Contraseña SQL de sólo lectura']]){state.waitingFor=key;save();await tty.collectValue(values,key,label,{secret:true});}
  delete state.waitingFor;baseline();const started=Date.now();
  environment={...process.env,DOC111_E2E_MODULE:'GESTOR',DOC111_E2E_USER:values.appUser,DOC111_E2E_PASSWORD:values.appPassword,DOC133_RA_E2E_ODBC_DSN:profile.odbcDsn,DOC133_DA_E2E_ODBC_DSN:profile.docuarchiOdbcDsn,DOC133_RA_E2E_MYSQL_USER:values.sqlUser,DOC133_RA_E2E_MYSQL_PASSWORD:values.sqlPassword,DOC133_DA_E2E_MYSQL_USER:values.sqlUser,DOC133_DA_E2E_MYSQL_PASSWORD:values.sqlPassword,DOC133_RA_E2E_EXPECTED_TARGET_HASH:TARGET,DOC133_DA_E2E_EXPECTED_TARGET_HASH:TARGET};
  browser=await require('../node_modules/@playwright/test').chromium.launch({headless:true});
  const scopedBrowser=r.withoutLandingPage(browser,()=>{state.skippedLandingNavigations=(state.skippedLandingNavigations||0)+1;r.check(state.skippedLandingNavigations<=2,'LANDING_BUDGET');save();});
  budget=createBudget(scopedBrowser,async(origin,sql,params)=>{baseline();return queryRows(sql,params,environment,origin==='RA'?'DOC133_RA_E2E':'DOC133_DA_E2E',{execute:(exe,argv,opts)=>execute(exe,argv,{...opts,timeout:Math.max(1,Math.min(30000,started+900000-Date.now()))})});},{started,maximumSessions:1,maximumSelect:8,onChange:s=>{Object.assign(state,s);save();},assertBrowserRequest:request=>{baseline();const allowed=gate?.allow(request)===true;if(!allowed){const u=new URL(request.url());state.blockedRequest={method:['GET','POST'].includes(request.method())?request.method():'OTHER',sameOrigin:u.origin===new URL(r.BASE).origin,pathSha256:crypto.createHash('sha256').update(u.pathname).digest('hex'),loginStatus:u.pathname.endsWith('/WebServiceLoginSegundoFactor.asmx/ObtenerEstado'),rootFavicon:u.pathname==='/favicon.ico'};save();}return allowed;}});
  state.status='QUALIFYING_ACCOUNT';save();await r.qualify(budget.query,values.appUser);state.status='READING_BEFORE';save();before=await r.snapshot(budget.query);
  gate=r.createGate({key:before.key,onResult:count=>{state.resultQueries=count;save();}});
  state.status='AUTHENTICATING';save();auth=await shared.openSession(budget.browser,profile,environment,{environment:true,account:true,select:true,effects:false,discardable:false},{beforeDiagnosticPost:op=>{r.check(op==='AbrirImportacion','DIAGNOSTIC_OPERATION');}});
  await auth.page.waitForFunction(()=>typeof window.ImportacionCarpetasApi?.crear==='function',null,{timeout:30000});
  const httpStatuses=[];auth.page.on('response',response=>{if(response.url().split('?')[0]===new URL('webservice/WebServiceImportacionCarpetas.asmx/ConsultarResultadoCierreLote',r.BASE).href)httpStatuses.push(response.status());});
  state.status='READING_AUTHENTICATED_RESULT';save();const responses=[];
  for(let i=0;i<2;i++){baseline();budget.assertActive();const result=await auth.page.evaluate(r.readFromPage,{key:before.key,revision:before.revision});r.check(result.ok===true,result.code||'READ_NOT_CONFIRMED');responses.push(result);}
  r.check(equal(responses[0],responses[1])&&equal(httpStatuses,[200,200])&&gate.snapshot().resultQueries===2,'RESULTS_NOT_STABLE');
  await auth.context.close();auth=null;state.status='READING_AFTER';save();const after=await r.snapshot(budget.query);baseline();budget.assertActive();r.check(equal(before,after),'BUSINESS_STATE_CHANGED');
  report={windowId:m.windowId,status:'PASS_AUTHENTICATED_EXISTING_CLOSURE_READ',scope:SCOPE,closureEventId:'134960',rootMarkerId:'123447',result:responses[0],httpStatuses,businessStateUnchanged:true,businessEvidenceSha256:before.digest,closureSha256:before.closureSha256,priorFinalEvidenceSha256:sha(path.join(ROOT,PRIOR)),authenticatedE2eVerified:true,resultQueries:2,loginStatusReads:gate.snapshot().loginStatusReads,skippedLandingNavigations:state.skippedLandingNavigations||0,mutations:0};
 }catch(error){report.code=/^(?:DOC111|DOC133)_[A-Z0-9_]{1,100}$/.test(error.message)?error.message:'DOC133_RESULT_READ_STOPPED';const observation=shared.loginObservation?.(error.loginObservation);if(observation)report.loginObservation=observation;}
 finally{
  await auth?.context.close().catch(()=>{});budget?.dispose();await browser?.close().catch(()=>{});
  if(before)before.key=null;for(const k of Object.keys(values))delete values[k];if(environment)for(const k of Object.keys(environment))if(/^DOC(?:111|133)_/.test(k))delete environment[k];
  const counts=budget?.snapshot()||state;Object.assign(report,{select:counts.select,http:counts.http,applicationSessions:counts.sessions,finishedUtc:new Date().toISOString(),credentialsCleared:true});fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify(report,null,2));delete state.waitingFor;state.status=report.status;state.credentialsCleared=true;save();
 }
 return{windowId:m.windowId,status:report.status,select:report.select,http:report.http,applicationSessions:report.applicationSessions,mutations:0,credentialsCleared:true};
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{console.log(JSON.stringify(result));if(!['PREPARED_NOT_AUTHORIZED','CHECK_PASS_NO_CONNECTION','PASS_AUTHENTICATED_EXISTING_CLOSURE_READ'].includes(result.status))process.exitCode=2;}).catch(error=>{console.error(/^DOC133_[A-Z0-9_]+$/.test(error.message)?error.message:'DOC133_RESULT_PREFLIGHT_STOPPED');process.exitCode=2;});
module.exports={main,prepare,load,authorize,SOURCES,PRIOR};
