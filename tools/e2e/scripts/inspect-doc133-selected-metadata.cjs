'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{isDeepStrictEqual:equal,promisify}=require('node:util');
const execute=promisify(require('node:child_process').execFile),tty=require('./support/interactive-e2e-console.cjs'),{queryRows}=require('./support/doc32-e2e-odbc.cjs'),{inspect}=require('../tests/support/doc133-selected-metadata-inspection.cjs');
const ROOT=path.resolve(__dirname,'../../..'),MAXIMUM=Object.freeze({select:128,http:0,applicationSessions:0,mutations:0,seconds:600});
const SCHEMA_MAXIMUM=Object.freeze({...MAXIMUM,select:64});
const {inspect:inspectSchema}=require('../tests/support/doc133-recovery-schema-inspection.cjs');
const SOURCE_FILES=Object.freeze(['tools/e2e/scripts/inspect-doc133-selected-metadata.cjs','tools/e2e/tests/support/doc133-selected-metadata-inspection.cjs','tools/e2e/tests/support/doc133-known-effect-inspection.cjs','tools/e2e/tests/support/doc111-importacion-carpetas.cjs','tools/e2e/tests/support/doc110-safe-request.cjs','tools/e2e/tests/support/authenticated-workflow-session.cjs','tools/e2e/scripts/support/interactive-e2e-console.cjs','tools/e2e/scripts/support/doc32-e2e-odbc.cjs','tools/e2e/scripts/query-doc32-odbc-fingerprint.ps1','tools/e2e/tests/support/doc133-recovery-schema-inspection.cjs']);
const check=(v,c)=>{if(!v)throw Error('DOC133_SELECTED_WINDOW_'+c);},read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const COMPARISON_FIELDS=Object.freeze(['expedition','indexedExpedition','documentActor','inventoryActor','company','typology','documentClass','cabinetFormat','cabinetName','listingName','indexName','inventoryFormat','indexFormat']);
function safeComparison(value){check(value&&Object.keys(value).length===COMPARISON_FIELDS.length&&COMPARISON_FIELDS.every(k=>typeof value[k]==='boolean'),'COMPARISON_INVALID');return{checks:Object.fromEntries(COMPARISON_FIELDS.map(k=>[k,value[k]])),failedChecks:COMPARISON_FIELDS.filter(k=>!value[k])};}
function validate(m){
 const keys=['version','issueKey','kind','windowId','status','environment','scope','maximum','dllSha256','profileSha256','sourceFiles'];
 check(m&&Object.keys(m).length===keys.length&&keys.every(k=>Object.hasOwn(m,k))&&m.version===1&&m.issueKey==='DOC-133'&&['SQL_READ_ONLY_SELECTED_METADATA','SQL_READ_ONLY_RECOVERY_SCHEMA'].includes(m.kind)&&m.status==='PREPARED_NOT_AUTHORIZED'&&m.environment==='LOCAL'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&/^[a-f0-9]{64}$/.test(m.dllSha256||'')&&equal(m.maximum,m.kind==='SQL_READ_ONLY_RECOVERY_SCHEMA'?SCHEMA_MAXIMUM:MAXIMUM),'MANIFEST_INVALID');
 const refs=['loteId','raizId','archivoId','intentoId','actorRef','ambitoRef','nivelRef','documentoId','inventarioId','expedienteId','relacionId'];
 check(/^[a-f0-9]{64}$/.test(m.profileSha256||''),'PROFILE_INVALID');
 check(m.scope&&Object.keys(m.scope).length===13&&refs.every(k=>id(m.scope[k]))&&['revisionLote','revisionArchivo'].every(k=>Number.isSafeInteger(m.scope[k])&&m.scope[k]>0&&m.scope[k]<=4294967295),'SCOPE_INVALID');
 check(Array.isArray(m.sourceFiles)&&m.sourceFiles.length===SOURCE_FILES.length&&m.sourceFiles.every((v,i)=>v.file===SOURCE_FILES[i]&&/^[a-f0-9]{64}$/.test(v.sha256||'')),'SOURCES_INVALID');return m;
}
function load(file,{root=ROOT}={}){
 check(path.isAbsolute(root)&&path.resolve(root)===root,'ROOT_INVALID');
 file=path.resolve(file);const m=validate(read(file)),directory=path.join(root,'.tmp','doc133-selected-metadata-'+m.windowId);
 check(file===path.join(directory,'proposal.json'),'PATH_INVALID');
 for(const target of [directory,path.join(directory,'profile.json'),file])check(!fs.lstatSync(target).isSymbolicLink(),'REPARSE_PATH');
 check(!fs.existsSync(path.join(directory,'claim.json'))&&!fs.existsSync(path.join(directory,'result.json')),'WINDOW_CONSUMED');
 check(m.sourceFiles.every(v=>sha(path.join(root,v.file))===v.sha256),'SOURCES_CHANGED');check(sha(path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'))===m.dllSha256&&!fs.existsSync(path.join(root,'app_offline.htm')),'RUNTIME_CHANGED');
 check(sha(path.join(directory,'profile.json'))===m.profileSha256,'PROFILE_CHANGED');const profile=read(path.join(directory,'profile.json'));check(Object.keys(profile).length===2&&['odbcDsn','docuarchiOdbcDsn'].every(k=>typeof profile[k]==='string'&&/^[A-Za-z0-9 _.-]{1,128}$/.test(profile[k])),'PROFILE_INVALID');return{m,directory,profile,file,root};
}
function assertAuthorization(m,a,manifestSha256){check(a?.version===1&&a.authorized===true&&a.windowId===m.windowId&&a.kind===m.kind&&a.environment==='LOCAL'&&a.manifestSha256===manifestSha256&&equal(a.scope,m.scope)&&equal(a.maximum,m.maximum),'AUTHORIZATION_REQUIRED');}
async function main(args,options){
 const[mode,file]=args;check(args.length===2&&['--check','--execute'].includes(mode),'ARGUMENT_INVALID');const{m,directory,profile,root}=load(file,options);
 if(mode==='--check')return{windowId:m.windowId,status:'CHECK_PASS',maximum:m.maximum,realExecution:false};
 assertAuthorization(m,read(path.join(directory,'authorization.json')),sha(path.resolve(file)));tty.requireInteractiveConsole();
 const save=(name,value)=>fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2));fs.writeFileSync(path.join(directory,'claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const values={},state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT',select:0,http:0,applicationSessions:0,mutations:0};let environment,deadline,comparison=null;
 let report={windowId:m.windowId,status:'STOPPED',selectedPhysicalMetadataVerified:false,fullCatalogVerification:false,pdfBytesVerified:false,causalAttributionVerified:false,reconciliationAuthorized:false,http:0,applicationSessions:0,mutations:0};save('state.json',state);
 try{
  for(const[key,label]of [['user','Cuenta SQL de sólo lectura RA/DA'],['password','Contraseña SQL de sólo lectura']]){state.waitingFor=key;save('state.json',state);await tty.collectValue(values,key,label,{secret:true});check(typeof values[key]==='string'&&values[key].length>0,'PRIVATE_INPUT_REQUIRED');}
  delete state.waitingFor;state.status='RUNNING';deadline=Date.now()+600000;save('state.json',state);
  environment={...process.env,DOC111_E2E_MYSQL_USER:values.user,DOC111_E2E_MYSQL_PASSWORD:values.password,DOC111_E2E_ODBC_DSN:profile.odbcDsn,DOC111_DA_E2E_MYSQL_USER:values.user,DOC111_DA_E2E_MYSQL_PASSWORD:values.password,DOC111_DA_E2E_ODBC_DSN:profile.docuarchiOdbcDsn};
  const query=async(origin,sql,params)=>{
   check(state.select<m.maximum.select&&Date.now()<deadline&&['RA','DA'].includes(origin),'BUDGET_EXHAUSTED');
   check(m.sourceFiles.every(v=>sha(path.join(root,v.file))===v.sha256)&&sha(path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'))===m.dllSha256&&sha(path.join(directory,'profile.json'))===m.profileSha256&&!fs.existsSync(path.join(root,'app_offline.htm')),'RUNTIME_OR_SOURCE_CHANGED');
   state.select++;save('state.json',state);return queryRows(sql,params,environment,origin==='RA'?'DOC111_E2E':'DOC111_DA_E2E',{execute:(exe,childArgs,options)=>execute(exe,childArgs,{...options,timeout:Math.max(1,Math.min(30000,deadline-Date.now()))})});
  };
  const reader=m.kind==='SQL_READ_ONLY_RECOVERY_SCHEMA'?inspectSchema:inspect;
  const result=await reader({query,scope:m.scope,onDocumentComparison:value=>{comparison=safeComparison(value);}});check(Date.now()<deadline,'BUDGET_EXHAUSTED');report={windowId:m.windowId,...result};
 }catch(error){report.code=/^(?:DOC111|DOC133)_[A-Z0-9_]{1,100}$/.test(error.message)?error.message:'DOC133_SELECTED_WINDOW_READ_FAILED';}
 finally{
  for(const key of Object.keys(values))delete values[key];if(environment)for(const key of Object.keys(environment))if(key.startsWith('DOC111_'))delete environment[key];
  report.metadataComparison=comparison;report.select=state.select;report.finishedUtc=new Date().toISOString();save('result.json',report);delete state.waitingFor;state.status=report.status;state.credentialsCleared=true;state.finishedUtc=report.finishedUtc;save('state.json',state);
 }
 return{windowId:m.windowId,status:report.status,select:state.select,http:0,mutations:0,credentialsCleared:true};
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{process.stdout.write(JSON.stringify(result)+'\n');if(!['CHECK_PASS','READ_COMPLETE_SELECTED_METADATA_MATCH','READ_COMPLETE_RECOVERY_SCHEMA'].includes(result.status))process.exitCode=2;}).catch(error=>{process.stderr.write(JSON.stringify({status:'STOPPED',code:/^DOC133_[A-Z0-9_]+$/.test(error.message)?error.message:'DOC133_SELECTED_WINDOW_PREFLIGHT_STOPPED'})+'\n');process.exitCode=2;});
module.exports={validate,load,assertAuthorization,main,safeComparison,COMPARISON_FIELDS,MAXIMUM,SCHEMA_MAXIMUM,SOURCE_FILES};
