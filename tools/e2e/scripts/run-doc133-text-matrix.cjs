'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),{promisify,isDeepStrictEqual:equal}=require('node:util');
const tty=require('./support/interactive-e2e-console.cjs'),{ROOT,TARGET}=require('./inspect-doc133-final-case.cjs');
const MAXIMUM=Object.freeze({temporaryTables:3,commands:1024,transactions:128,seconds:600,businessTableWrites:0,http:0,applicationSessions:0});
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const check=(ok,code)=>{if(!ok)throw Error('DOC133_TEXT_'+code);};
function sources(){return [...new Set(cp.execFileSync('rg',['--files','tests','tools/e2e','Modelo','Services','Infrastructure','DTOs','webservice','workflow/ClassAlmacenamiento.vb','-g','*.vb','-g','*.cs','-g','*.cjs','-g','*.ps1'],{cwd:ROOT,encoding:'utf8'}).trim().split(/\r?\n/).map(file=>file.replaceAll('\\','/')).concat(['bin/GestionDocumental-Docuarchi.net.dll']))].sort();}
function authorize(m,a,manifestSha256){check(a?.version===1&&a.authorized===true&&a.windowId===m.windowId&&a.kind===m.kind&&a.environment==='LOCAL'&&/^[a-f0-9]{64}$/.test(manifestSha256)&&a.manifestSha256===manifestSha256&&equal(m.maximum,MAXIMUM)&&equal(a.maximum,MAXIMUM)&&a.targetSha256===TARGET,'AUTHORIZATION_REQUIRED');}
function validate(m){
 check(m?.version===1&&m.issueKey==='DOC-133'&&m.kind==='MYSQL_TEMPORARY_TEXT_MATRIX'&&m.environment==='LOCAL'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&m.targetSha256===TARGET&&m.port===3306&&m.dsn==='MembershipUsers'&&equal(m.maximum,MAXIMUM)&&m.sources&&typeof m.sources==='object'&&m.native&&typeof m.native==='object','MANIFEST_INVALID');
}
function failureDetails(failure){
 const safe={};
 for(const [key,allowed]of Object.entries({phase:['CONNECT','SESSION','SCHEMA','ROUNDTRIP','STALE_CAS','PREFLIGHT','ROLLBACK'],charset:['NONE','ascii','latin1','utf8'],field:['NONE','nombre_indice','segundo_nombre','nombre']})){
  if(Object.hasOwn(failure,key)){check(allowed.includes(failure[key]),'FAILURE_DETAILS_INVALID');safe[key]=failure[key];}
 }
 for(const [key,maximum]of Object.entries({commands:1024,transactions:128,registeredTemporaryTables:3,roundTrips:27,staleCasRejected:36,rollbackPoints:9,preflightRejectedWithoutUpdate:12,businessTableWrites:0,http:0,applicationSessions:0,writerCalls:0})){
  if(Object.hasOwn(failure,key)){check(Number.isInteger(failure[key])&&failure[key]>=0&&failure[key]<=maximum,'FAILURE_DETAILS_INVALID');safe[key]=failure[key];}
 }
 return safe;
}
function load(file,{native=false}={}){
 file=path.resolve(file);const m=read(file),directory=path.join(ROOT,'.tmp','doc133-text-matrix-'+m.windowId);
 validate(m);check(file===path.join(directory,'proposal.json'),'MANIFEST_INVALID');
 const claim=path.join(directory,'claim.json');
 check(!fs.existsSync(path.join(directory,'native.claim'))&&!fs.existsSync(path.join(directory,'result.json'))&&(native?fs.existsSync(claim):!fs.existsSync(claim)),'WINDOW_CONSUMED');
 const baseline=()=>{
  const checked=new Set();
  const plain=p=>{p=path.resolve(p);check(p===ROOT||p.startsWith(ROOT+path.sep),'PATH_OR_RUNTIME_CHANGED');while(p!==ROOT&&!checked.has(p)){check(!fs.lstatSync(p).isSymbolicLink(),'PATH_OR_RUNTIME_CHANGED');checked.add(p);p=path.dirname(p);}};
  [directory,file,path.join(directory,'native'),...Object.keys(m.sources).map(p=>path.join(ROOT,p)),...Object.keys(m.native).map(p=>path.join(directory,'native',p))].forEach(plain);
  check(sha(file)===manifestHash&&!fs.existsSync(path.join(ROOT,'app_offline.htm')),'PATH_OR_RUNTIME_CHANGED');
  check(equal(Object.keys(m.sources).sort(),sources())&&Object.entries(m.sources).every(([file,hash])=>sha(path.join(ROOT,file))===hash),'SOURCE_CHANGED');
  const native=path.join(directory,'native');check(['PerfilImportacionTests.exe','PerfilImportacion.dll','MySql.Data.dll','Newtonsoft.Json.dll','itextsharp.dll','guards.log'].every(file=>Object.hasOwn(m.native,file))&&equal(Object.keys(m.native).sort(),fs.readdirSync(native).sort())&&Object.entries(m.native).every(([file,hash])=>!fs.lstatSync(path.join(native,file)).isSymbolicLink()&&sha(path.join(native,file))===hash),'NATIVE_CHANGED');
 };const manifestHash=sha(file);baseline();
 if(native){check(!fs.lstatSync(claim).isSymbolicLink()&&read(claim).windowId===m.windowId,'CLAIM_INVALID');authorize(m,read(path.join(directory,'authorization.json')),manifestHash);}
 return{m,directory,file,baseline,manifestHash};
}
function prepare(){
 const windowId=crypto.randomBytes(16).toString('hex'),directory=path.join(ROOT,'.tmp','doc133-text-matrix-'+windowId),native=path.join(directory,'native');fs.mkdirSync(native,{recursive:true});
 const activeDll=sha(path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'));
 const {exe}=require('../../../tests/doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(native);
 const guards=cp.execFileSync(exe,['--doc133-text-matrix-guards'],{windowsHide:true,encoding:'utf8'});check(/PASS; connections=0/.test(guards),'GUARDS_FAILED');fs.writeFileSync(path.join(native,'guards.log'),guards,{flag:'wx'});
 const m={version:1,issueKey:'DOC-133',kind:'MYSQL_TEMPORARY_TEXT_MATRIX',environment:'LOCAL',windowId,targetSha256:TARGET,port:3306,dsn:'MembershipUsers',maximum:MAXIMUM,sources:Object.fromEntries(sources().map(file=>[file,sha(path.join(ROOT,file))])),native:Object.fromEntries(fs.readdirSync(native).map(file=>[file,sha(path.join(native,file))]))};
 check(m.sources['bin/GestionDocumental-Docuarchi.net.dll']===activeDll,'ACTIVE_DLL_CHANGED');
 const file=path.join(directory,'proposal.json');fs.writeFileSync(file,JSON.stringify(m,null,2),{flag:'wx'});load(file);return{status:'PREPARED_NOT_AUTHORIZED',windowId,file,maximum:MAXIMUM};
}
async function main(args){
 if(args.length===1&&args[0]==='--prepare')return prepare();
 const [mode,file]=args;check(args.length===2&&['--check','--check-native','--execute'].includes(mode),'ARGUMENT_INVALID');const x=load(file,{native:mode==='--check-native'}),{m,directory,baseline}=x;
 if(mode==='--check')return{status:'CHECK_PASS_NO_CONNECTION',windowId:m.windowId,maximum:m.maximum};
 if(mode==='--check-native')return{status:'NATIVE_CHECK_PASS_NO_CONNECTION',windowId:m.windowId};
 authorize(m,read(path.join(directory,'authorization.json')),sha(x.file));tty.requireInteractiveConsole();fs.writeFileSync(path.join(directory,'claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const values={},state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT'},save=()=>fs.writeFileSync(path.join(directory,'state.json'),JSON.stringify(state,null,2));let environment,result={windowId:m.windowId,status:'STOPPED'};save();
 try{
  for(const[key,label]of [['user','Cuenta SQL LOCAL con permiso CREATE TEMPORARY TABLES'],['password','Contraseña SQL']]){state.waitingFor=key;save();await tty.collectValue(values,key,label,{secret:true});check(typeof values[key]==='string'&&values[key].length>0,'PRIVATE_INPUT_REQUIRED');}
  delete state.waitingFor;baseline();state.status='RUNNING_TEMPORARY_TEXT_MATRIX';save();
  environment=Object.fromEntries(Object.entries(process.env).filter(([key])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT','PSModulePath'].includes(key)));Object.assign(environment,{DOC133_TEXT_SQL_USER:values.user,DOC133_TEXT_SQL_PASSWORD:values.password});
  const output=await promisify(cp.execFile)('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(ROOT,'tools/e2e/scripts/invoke-doc133-text-matrix.ps1'),'-WindowId',m.windowId],{env:environment,windowsHide:true,timeout:620000,maxBuffer:32768});
  const report=JSON.parse(output.stdout.replace(/^\uFEFF/,''));check(report.status==='PASS_REAL_MYSQL_TEXT_MATRIX'&&report.windowId===m.windowId&&report.temporaryTables===3&&report.roundTrips===27&&report.staleCasRejected===36&&report.rollbackPoints===9&&report.preflightRejectedWithoutUpdate===12&&report.commands<=1024&&report.transactions<=128&&report.businessTableWrites===0&&report.writerCalls===0&&report.http===0&&report.fullRestorationFixtureVerified===false&&report.concurrentRepairVerified===false&&report.controlAuditRollbackVerified===false,'RESULT_INVALID');baseline();result=report;
 }catch(error){result.code=/^DOC133_TEXT_[A-Z0-9_]{1,100}$/.test(error.message)?error.message:'DOC133_TEXT_MATRIX_STOPPED';const childError=path.join(directory,'native-error.json');if(fs.existsSync(childError)){const failure=read(childError);if(/^DOC133_TEXT_[A-Z0-9_]{1,100}$/.test(failure.code||''))result.code=failure.code;if(Number.isInteger(failure.sqlErrorNumber))result.sqlErrorNumber=failure.sqlErrorNumber;try{Object.assign(result,failureDetails(failure));}catch{result.diagnosticCode='DOC133_TEXT_FAILURE_DETAILS_INVALID';}}}
 finally{for(const key of Object.keys(values))delete values[key];if(environment){delete environment.DOC133_TEXT_SQL_USER;delete environment.DOC133_TEXT_SQL_PASSWORD;}result.finishedUtc=new Date().toISOString();result.credentialsCleared=true;fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify(result,null,2));delete state.waitingFor;state.status=result.status;state.credentialsCleared=true;save();}
 return{windowId:m.windowId,status:result.status,credentialsCleared:true};
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{console.log(JSON.stringify(result));if(!['PREPARED_NOT_AUTHORIZED','CHECK_PASS_NO_CONNECTION','NATIVE_CHECK_PASS_NO_CONNECTION','PASS_REAL_MYSQL_TEXT_MATRIX'].includes(result.status))process.exitCode=2;}).catch(error=>{console.error(/^DOC133_TEXT_[A-Z0-9_]+$/.test(error.message)?error.message:'DOC133_TEXT_PREFLIGHT_STOPPED');process.exitCode=2;});
module.exports={main,load,prepare,authorize,validate,failureDetails,MAXIMUM,sources};
