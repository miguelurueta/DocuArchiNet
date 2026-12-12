'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),{isDeepStrictEqual:equal,promisify}=require('node:util');
const tty=require('./support/interactive-e2e-console.cjs'),{ROOT,TARGET}=require('./inspect-doc133-final-case.cjs'),{sources}=require('./run-doc133-text-matrix.cjs'),protocol=require('../tests/support/doc133-restoration-fixture-inspection.cjs'),{queryRows}=require('./support/doc32-e2e-odbc.cjs');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8')),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),check=(value,code)=>{if(!value)throw Error('DOC133_FIXTURE_READ_'+code);};
const SCOPE=Object.freeze({parentWindowId:'4f9b6c59891e4ef08c17605a5dc6c6e9',fixtureRunId:'bb31c0d08cc640459c4a7d32116db425',planId:'142',loteId:'82',raizId:'105',archivoId:'14965',hermanoId:'14966',intentoId:'27361',actorRef:'141',ambitoRef:'2',nivelRef:'7'});
const QUERY_PREFIX='DOC133_E2E';
function queryEnvironment(values){return{...Object.fromEntries(Object.entries(process.env).filter(([key])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT','PSModulePath'].includes(key))),DOC133_E2E_ODBC_DSN:'MembershipUsers',DOC133_E2E_MYSQL_USER:values.user,DOC133_E2E_MYSQL_PASSWORD:values.password,DOC133_E2E_EXPECTED_TARGET_HASH:TARGET};}
function authorize(m,a,hash){check(m.kind==='SQL_READ_ONLY_RESTORATION_FIXTURE'&&equal(m.scope,SCOPE)&&equal(m.maximum,protocol.MAXIMUM)&&a?.version===1&&a.authorized===true&&a.windowId===m.windowId&&a.environment==='LOCAL'&&a.kind===m.kind&&/^[a-f0-9]{64}$/.test(hash)&&a.manifestSha256===hash&&equal(a.scope,SCOPE)&&equal(a.maximum,protocol.MAXIMUM),'AUTHORIZATION_REQUIRED');}
function load(file){
 file=path.resolve(file);const m=read(file),directory=path.join(ROOT,'.tmp','doc133-fixture-read-'+m.windowId);
 check(m.version===1&&m.issueKey==='DOC-133'&&m.kind==='SQL_READ_ONLY_RESTORATION_FIXTURE'&&m.environment==='LOCAL'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&equal(m.scope,SCOPE)&&equal(m.maximum,protocol.MAXIMUM)&&m.targetSha256===TARGET&&file===path.join(directory,'proposal.json'),'MANIFEST_INVALID');
 check(equal(Object.keys(m.parent).sort(),['laboratory.json','e2e-result.json','verification.json','references.ndjson','site/App_Data/DOC133RestorationFixture/fault.claim.json'].sort()),'PARENT_INVALID');
 for(let cursor=directory;cursor!==ROOT;cursor=path.dirname(cursor))check(!fs.lstatSync(cursor).isSymbolicLink(),'REPARSE_PATH');check(!fs.lstatSync(file).isSymbolicLink(),'REPARSE_PATH');
 check(!fs.existsSync(path.join(directory,'claim.json'))&&!fs.existsSync(path.join(directory,'result.json')),'WINDOW_CONSUMED');
 const manifestSha256=sha(file),baseline=()=>{check(sha(file)===manifestSha256&&equal(Object.keys(m.sources).sort(),sources())&&Object.entries(m.sources).every(([name,hash])=>sha(path.join(ROOT,name))===hash)&&Object.entries(m.parent).every(([name,hash])=>sha(path.join(ROOT,'.tmp','doc133-lab-'+SCOPE.parentWindowId,name))===hash),'INPUT_CHANGED');};baseline();return{m,directory,file,baseline,manifestSha256};
}
function prepare(){
 const parent=path.join(ROOT,'.tmp','doc133-lab-'+SCOPE.parentWindowId),result=read(path.join(parent,'e2e-result.json')),verification=read(path.join(parent,'verification.json')),references=fs.readFileSync(path.join(parent,'references.ndjson'),'utf8').trim().split(/\r?\n/).map(JSON.parse),marker=read(path.join(parent,'site/App_Data/DOC133RestorationFixture/fault.claim.json'));
 check(result.status==='STOPPED'&&result.code==='DOC133_FIXTURE_STORAGE_OUTCOME_UNEXPECTED'&&verification.status==='PASS_PRESERVED_STOPPED_RESTORATION_EVIDENCE'&&verification.resultSha256===sha(path.join(parent,'e2e-result.json'))&&result.runtimeRestored===true&&marker.loteId===SCOPE.loteId&&marker.archivoId===SCOPE.archivoId&&marker.intentoId===SCOPE.intentoId&&references.some(row=>row.kind==='plan'&&row.id===SCOPE.planId)&&references.some(row=>row.kind==='raiz'&&row.id===SCOPE.raizId),'PARENT_INVALID');
 const windowId=crypto.randomBytes(16).toString('hex'),directory=path.join(ROOT,'.tmp','doc133-fixture-read-'+windowId);fs.mkdirSync(directory);
 const m={version:1,issueKey:'DOC-133',kind:'SQL_READ_ONLY_RESTORATION_FIXTURE',environment:'LOCAL',windowId,scope:SCOPE,maximum:protocol.MAXIMUM,targetSha256:TARGET,sources:Object.fromEntries(sources().map(name=>[name,sha(path.join(ROOT,name))])),parent:Object.fromEntries(['laboratory.json','e2e-result.json','verification.json','references.ndjson','site/App_Data/DOC133RestorationFixture/fault.claim.json'].map(name=>[name,sha(path.join(parent,name))]))};
 const file=path.join(directory,'proposal.json');fs.writeFileSync(file,JSON.stringify(m,null,2),{flag:'wx'});load(file);return{status:'PREPARED_NOT_AUTHORIZED',windowId,file,manifestSha256:sha(file),scope:SCOPE,maximum:protocol.MAXIMUM};
}
async function main(args){
 if(args.length===1&&args[0]==='--prepare')return prepare();const[mode,file]=args;check(args.length===2&&['--check','--execute'].includes(mode),'ARGUMENT_INVALID');const x=load(file),{m,directory,baseline}=x;
 if(mode==='--check')return{status:'CHECK_PASS_NO_CONNECTION',windowId:m.windowId};authorize(m,read(path.join(directory,'authorization.json')),x.manifestSha256);tty.requireInteractiveConsole();fs.writeFileSync(path.join(directory,'claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const values={},state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT',select:0},save=()=>fs.writeFileSync(path.join(directory,'state.json'),JSON.stringify(state));let environment,result={status:'STOPPED',windowId:m.windowId};save();
 try{
  for(const[key,label]of [['user','Cuenta SQL LOCAL de sólo lectura'],['password','Contraseña SQL de sólo lectura']]){state.waitingFor=key;save();await tty.collectValue(values,key,label,{secret:true});}
  delete state.waitingFor;baseline();state.status='READING';save();const deadline=Date.now()+600000;
  environment=queryEnvironment(values);
  const query=async(sql,params)=>{baseline();check(state.select<12&&Date.now()<deadline&&/^SELECT /.test(sql)&&!/;|\b(?:UPDATE|INSERT|DELETE|INTO|SLEEP|BENCHMARK|FOR UPDATE)\b/i.test(sql),'BUDGET_OR_QUERY_INVALID');state.select++;save();return queryRows(sql,params,environment,QUERY_PREFIX,{execute:(exe,args,options)=>promisify(cp.execFile)(exe,args,{...options,timeout:Math.max(1,Math.min(30000,deadline-Date.now()))})});};
  result={windowId:m.windowId,...await protocol.inspect({scope:m.scope,query})};baseline();
 }catch(error){result={status:'STOPPED',windowId:m.windowId,code:/^(?:DOC133|DOC111|DOC115)_[A-Z0-9_]+$/.test(error.message)?error.message:'DOC133_FIXTURE_READ_STOPPED'};}
 finally{for(const key of Object.keys(values))delete values[key];if(environment)for(const key of Object.keys(environment))if(/^DOC133_/.test(key))delete environment[key];result.select=state.select;result.http=0;result.applicationSessions=0;result.mutations=0;result.credentialsCleared=true;result.finishedUtc=new Date().toISOString();fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify(result,null,2));delete state.waitingFor;state.status=result.status;state.credentialsCleared=true;save();}
 return{windowId:m.windowId,status:result.status,select:state.select,credentialsCleared:true};
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{console.log(JSON.stringify(result));if(!['PREPARED_NOT_AUTHORIZED','CHECK_PASS_NO_CONNECTION','READ_COMPLETE_RESTORATION_FIXTURE'].includes(result.status))process.exitCode=2;}).catch(()=>{console.error('DOC133_FIXTURE_READ_PREFLIGHT_STOPPED');process.exitCode=2;});
module.exports={SCOPE,QUERY_PREFIX,queryEnvironment,prepare,load,authorize,main};
