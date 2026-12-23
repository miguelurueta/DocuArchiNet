'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const shared=require('../tests/support/doc111-importacion-carpetas.cjs');
const adapter=require('../tests/support/doc136-paused-lot.cjs');
const tty=require('./support/interactive-e2e-console.cjs');
const {createBudget}=require('../tests/support/doc131-egresos.cjs');
const {queryRows}=require('./support/doc32-e2e-odbc.cjs');
const base=path.resolve('C:/Users/maum_/source/repos/.tmp');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const check=(ok,code)=>{if(!ok)throw Error('DOC136_PAUSE_'+code);};
function parentProof(){
 const folder=path.join(base,'doc136-lot87-cbb3a2f74f54cec6f868478f4d4a134c');
 const files=['scope.json','claim.json','result.json','progress.ndjson','audit-diagnostic.json'];
 const result=JSON.parse(fs.readFileSync(path.join(folder,'result.json'),'utf8'));
 const audit=JSON.parse(fs.readFileSync(path.join(folder,'audit-diagnostic.json'),'utf8'));
 const progress=fs.readFileSync(path.join(folder,'progress.ndjson'),'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x));
 check(result.status==='STOPPED'&&result.code==='DOC136_PAUSE_CONTROL_AUDIT_INVALID'&&result.credentialsCleared===true&&audit.actorMatches===true&&audit.companyMatches===true&&audit.levelRef==='223'&&audit.state==='DETENIDO'&&audit.revision===492&&audit.pauseRequested===true&&progress.length===2&&progress[0].saved===54&&progress[1].operation==='SolicitarDetencion','PARENT_EVIDENCE_INVALID');
 return crypto.createHash('sha256').update(JSON.stringify(files.map(file=>[file,sha(path.join(folder,file))]))).digest('hex');
}
function load(file){
 const resolved=path.resolve(file),folder=path.dirname(resolved);
 check(path.dirname(folder)===base&&/^doc136-lot87-[a-f0-9]{32}$/.test(path.basename(folder))&&path.basename(resolved)==='scope.json'&&fs.realpathSync(folder)===folder,'SCOPE_PATH_INVALID');
 const scope=adapter.validateScope(JSON.parse(fs.readFileSync(resolved,'utf8')));
 if(scope.version===2)check(parentProof()===scope.continuation.evidenceSha256,'PARENT_EVIDENCE_CHANGED');
 check(path.basename(folder)==='doc136-lot87-'+scope.windowId,'SCOPE_PATH_INVALID');
 check(sha(path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'))===scope.dllSha256&&!fs.existsSync(path.join(root,'app_offline.htm')),'RUNTIME_CHANGED');
 const profile=shared.validateProfile(JSON.parse(fs.readFileSync(path.join(root,'tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json'),'utf8').replace(/^\uFEFF/,'')));
 check(profile.baseUrl===scope.baseUrl&&profile.module==='GESTOR','PROFILE_CHANGED');
 profile.nivelRef=scope.levelRef;
 profile.ignoreHttpsErrors=false;
 return{scope,profile,folder};
}
function prepare(resumeOnly=false){
 const windowId=crypto.randomBytes(16).toString('hex'),folder=path.join(base,'doc136-lot87-'+windowId);
 fs.mkdirSync(folder);
 const scope={version:1,ticket:'DOC-136',windowId,baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',actorRef:'141',companyRef:'2',levelRef:'223',lotId:'87',totalFiles:1047,dllSha256:sha(path.join(root,'bin/GestionDocumental-Docuarchi.net.dll')),authorization:'USER_PAUSED_LOT87_FOR_QUERY_AND_RESUME_TEST',expiresUtc:new Date(Date.now()+3600000).toISOString()};
 if(resumeOnly){scope.version=2;scope.continuation={windowId:'cbb3a2f74f54cec6f868478f4d4a134c',evidenceSha256:parentProof()};}
 const file=path.join(folder,'scope.json');fs.writeFileSync(file,JSON.stringify(scope,null,2),{flag:'wx'});load(file);
 return{status:'PREPARED_NO_CONNECTION',scopeFile:file,lotId:'87',maxResume:1,maxPause:resumeOnly?0:1,uploads:0,storageRequests:0};
}
async function execute(file){
 const {scope,profile,folder}=load(file);tty.requireInteractiveConsole();
 check(!fs.existsSync(path.join(folder,'claim.json')),'WINDOW_ALREADY_CONSUMED');
 const values={},environment={},authorization={environment:true,account:true,effects:true,discardable:true,select:true};
 let browser,budget,auth,result,stage='CREDENTIALS';
 try{
  console.log(scope.version===2?'DOC-136: continuar lote87/nivel223, una reanudación pendiente. Cero pausas, subidas o guardados nuevos.':'DOC-136: sitio local, LUZ.AGUILERA, empresa2/nivel223, lote87. Una reanudación y una pausa; conserva la señal inicial del servidor. Sin subir ni guardar PDF.');
  await tty.collectValue(values,'password','Contraseña de LUZ.AGUILERA (oculta)',{secret:true});
  await tty.collectValue(values,'dbUser','Cuenta MySQL de solo lectura para el DSN RA (oculta)',{secret:true});
  await tty.collectValue(values,'dbPassword','Contraseña MySQL de solo lectura (oculta)',{secret:true});
  Object.assign(environment,Object.fromEntries(Object.entries(process.env).filter(([k])=>['SystemRoot','WINDIR','TEMP','TMP','PATH','Path','ComSpec','PATHEXT'].includes(k))),{DOC111_E2E_USER:'LUZ.AGUILERA',DOC111_E2E_PASSWORD:values.password,DOC111_E2E_MODULE:'GESTOR',DOC136_E2E_ODBC_DSN:profile.odbcDsn,DOC136_E2E_MYSQL_USER:values.dbUser,DOC136_E2E_MYSQL_PASSWORD:values.dbPassword});
  load(file);fs.writeFileSync(path.join(folder,'claim.json'),JSON.stringify({windowId:scope.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
  stage='READONLY_PREFLIGHT';
  const rawQuery=(origin,sql,args)=>{check(origin==='RA'&&args.length===1&&String(args[0])==='87'&&(sql.match(/\?/g)||[]).length===1,'SQL_OUTSIDE_SCOPE');return queryRows(sql,args,environment,'DOC136_E2E');};
  // Fail before login or mutation if the independent read control is unavailable.
  await rawQuery('RA','SELECT lote_id FROM ra_integracion_lote WHERE lote_id=?',['87']);
  stage='LOGIN';
  browser=await require('../node_modules/playwright').chromium.launch({headless:false});
  budget=createBudget(browser,rawQuery,{maximumSessions:1,maximumSelect:40,maximumHttp:900});
  auth=await shared.openSession(budget.browser,profile,environment,authorization);
  const driver=shared.createDriver(auth,profile,authorization);
  const controls=shared.createSelectControls(budget.query);
  stage='PAUSED_LOT_CONTROL';
  result=await adapter.run({scope,driver,controls,onProgress:p=>{fs.appendFileSync(path.join(folder,'progress.ndjson'),JSON.stringify({...p,utc:new Date().toISOString()})+'\n');console.log('DOC136_PROGRESS='+JSON.stringify(p));}});
  budget.assertActive();load(file);
  result={...result,stage,counts:budget.snapshot(),authenticated:true,finishedUtc:new Date().toISOString(),credentialsCleared:true};
 }catch(error){
  result={status:'STOPPED',stage,lotId:'87',windowId:scope.windowId,code:/^(?:DOC136_PAUSE_|DOC111_)[A-Z0-9_]+$/.test(error?.message)?error.message:'DOC136_PAUSE_UNEXPECTED_FAILURE',counts:budget?.snapshot()||null,finishedUtc:new Date().toISOString(),credentialsCleared:true,noAutomaticRetry:true};
  if(error?.operation&&/^[A-Za-z]+$/.test(error.operation))result.operation=error.operation;
  if(error?.serverCode&&/^[A-Z_]+$/.test(error.serverCode))result.serverCode=error.serverCode;
  if(Number.isInteger(error?.httpStatus))result.httpStatus=error.httpStatus;
 }finally{
  budget?.dispose();if(auth)await auth.context.close().catch(()=>{});if(browser)await browser.close().catch(()=>{});
  for(const key of Object.keys(values))delete values[key];for(const key of Object.keys(environment))delete environment[key];
 }
 fs.writeFileSync(path.join(folder,'result.json'),JSON.stringify(result,null,2),{flag:'wx'});
 console.log('DOC136_RESULT='+JSON.stringify(result));return result;
}
async function main(args){
 if(args.length===1&&args[0]==='--prepare')return prepare();
 if(args.length===1&&args[0]==='--prepare-resume')return prepare(true);
 check(args.length===2&&['--check','--execute'].includes(args[0]),'ARGUMENT_INVALID');
 if(args[0]==='--check'){const x=load(args[1]);check(!fs.existsSync(path.join(x.folder,'claim.json')),'WINDOW_ALREADY_CONSUMED');return{status:'CHECK_PASS_NO_CONNECTION',lotId:'87',windowId:x.scope.windowId};}
 return execute(args[1]);
}
if(require.main===module)main(process.argv.slice(2)).then(r=>{console.log(JSON.stringify(r));if(r.status==='STOPPED')process.exitCode=2;}).catch(e=>{console.error(/^DOC136_PAUSE_[A-Z0-9_]+$/.test(e.message)?e.message:'DOC136_PAUSE_PREFLIGHT_STOPPED');process.exitCode=2;});
module.exports={prepare,load,execute,main};
