'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),{isDeepStrictEqual}=require('node:util');
const {ASSETS,createSession,watch}=require('./support/doc133-main-deployment.cjs'),{sha,isAlive}=require('./support/laboratory-runtime-lease.cjs'),{verify}=require('../../diagnostico/verify-doc133-storage-provenance.cjs');
const ROOT=path.resolve(__dirname,'../../..'),read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),check=(v,c)=>{if(!v)throw Error('DOC133_DEPLOY_'+c);},digest=file=>sha(fs.readFileSync(file));
const {sourceFiles}=require('./support/doc133-source-inputs.cjs');
const EXECUTION_FILES=Object.freeze(['tools/e2e/scripts/run-doc133-main-deployment.cjs','tools/e2e/scripts/support/doc133-source-inputs.cjs','tools/e2e/scripts/support/doc133-main-deployment.cjs','tools/e2e/scripts/support/doc133-main-iis.ps1','tools/e2e/scripts/support/doc133-main-request-control.ps1','tools/e2e/scripts/support/doc133-main-icwork.ps1','tools/e2e/scripts/support/laboratory-runtime-lease.cjs','tools/e2e/scripts/run-doc133-laboratory.cjs','tools/e2e/tests/support/doc133-retorno.cjs','tools/diagnostico/verify-doc133-storage-provenance.cjs','Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/16-ExcepcionHistoricaAceptada.json']);
function assertStrictProof(m,proof){
 check(m.variant==='STRICT_A'&&proof.status==='STRICT_A_BINARIES_VERIFIED_NOT_DEPLOYED'&&proof.strictCandidateVerified===true&&proof.strictReturnVerified===true&&proof.bothReadersVerified===true&&proof.candidateSha256===m.entries[0].candidateSha256&&proof.compatibleReturnSha256===m.entries[0].compatibleSha256,'STRICT_A_NOT_CERTIFIED');
 check(m.icWorkPolicy?.mode==='PRESERVE_EXISTING'&&m.icWorkPolicy.snapshot?.status==='EXISTING_VERIFIED'&&m.icWorkPolicy.snapshot.modifyRule===true&&m.icWorkPolicy.snapshot.noDenyRules===true,'ICWORK_POLICY_INVALID');
}
function sourceInputs(m){
 const file=m.version===2?path.join(m.directory,'source-inputs.json'):path.join(ROOT,'.tmp/doc133-compatible-return-final/source-inputs.json');
 if(m.version===2)check(digest(file)===m.sourceInputsSha256,'SOURCE_PROOF_CHANGED');
 const inputs=read(file);check(inputs&&typeof inputs==='object'&&!Array.isArray(inputs)&&isDeepStrictEqual(Object.keys(inputs).sort(),sourceFiles(ROOT))&&Object.entries(inputs).every(([name,hash])=>/^[a-f0-9]{64}$/.test(hash)&&digest(path.join(ROOT,name))===hash),'PRODUCT_INPUT_CHANGED');return inputs;
}
function assertExecution(m){check(Array.isArray(m.executionFiles)&&m.executionFiles.length===EXECUTION_FILES.length&&m.executionFiles.every((f,i)=>f.file===EXECUTION_FILES[i]&&digest(path.join(ROOT,f.file))===f.sha256),'EXECUTION_CODE_CHANGED');}
function load(file){
 file=path.resolve(file);const m=read(file),directory=path.join(ROOT,'.tmp','doc133-main-deploy-'+m.windowId);
 check([1,2].includes(m.version)&&m.issueKey==='DOC-133'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&file===path.join(directory,'deployment.json')&&m.directory===directory&&m.runtimeRoot===ROOT&&m.application==='Default Web Site/GestionDocumental-Docuarchi.net'&&m.poolName==='DefaultAppPool'&&m.maximumSeconds===900,'MANIFEST_INVALID');
 check(/^[a-f0-9]{32}$/.test(m.packageId||''),'PACKAGE_INVALID');const packet=path.join(ROOT,'.tmp','doc133-main-package-'+m.packageId,'package.json');check(digest(packet)===m.packageManifestSha256,'PACKAGE_MANIFEST_CHANGED');const source=read(packet);
 check(source.runtimeRoot===ROOT&&source.iisApplication===m.application&&source.poolName===m.poolName&&source.files.length===6&&isDeepStrictEqual(source.readerProof,m.readerProof),'PACKAGE_CHANGED');
 if(m.version===2){check(source.version===2&&source.variant===m.variant&&source.sourceInputsSha256===m.sourceInputsSha256&&source.strictProofSha256===m.strictProofSha256&&isDeepStrictEqual(source.icWorkPolicy,m.icWorkPolicy),'PACKAGE_PROOF_CHANGED');const proofFile=path.join(directory,'strict-proof.json');check(digest(proofFile)===m.strictProofSha256,'STRICT_PROOF_CHANGED');assertStrictProof(m,read(proofFile));}
 for(const [i,e]of m.entries.entries()){const f=source.files[i];check(e.asset===ASSETS[i]&&e.originalSha256===f.original&&e.candidateSha256===f.candidate&&e.compatibleSha256===f.compatibleReturn,'ASSET_CHANGED');}
 assertExecution(m);createSession(m,{allowedRoot:ROOT});return m;
}
function assertAuthorization(m,a){check(a.version===1&&a.windowId===m.windowId&&a.authorized===true&&a.environment==='LOCAL'&&a.application===m.application&&a.packageId===m.packageId&&a.scope==='DEPLOY_ONLY'&&a.allowICWorkPreparation===true&&a.allowOwnedMaintenance===true&&a.allowPermanentCommit===true&&a.allowPoolRestart===false&&a.allowSql===false&&a.allowAuthenticatedSessions===false&&a.maximumHttp===3&&a.maximumSeconds===900,'AUTHORIZATION_REQUIRED');if(m.version===2)check(a.variant==='STRICT_A'&&a.icWorkMode==='PRESERVE_EXISTING'&&a.allowICWorkAclChange===false&&a.preserveObservedBaseline===true&&a.observedBaselineOriginUnconfirmedAccepted===true,'STRICT_A_AUTHORIZATION_REQUIRED');return a;}
function authorization(m){return assertAuthorization(m,read(path.join(m.directory,'authorization.json')));}
function preflight(m){
 check(!fs.existsSync(path.join(m.directory,'window.claim.json'))&&!fs.existsSync(path.join(m.directory,'deployment-journal.json')),'WINDOW_ALREADY_USED');
 const {supports}=require('../tests/support/doc133-retorno.cjs');check(supports(m.readerProof,m.entries[0].candidatePath)&&supports(m.readerProof,m.entries[0].compatiblePath),'READER_NOT_CERTIFIED');
 const disposition=verify(ROOT);check(disposition.exceptionAccepted&&disposition.dispositionAccepted,'STORAGE_DISPOSITION_CHANGED');
 const inputs=sourceInputs(m);
 check(!fs.existsSync(path.join(ROOT,'app_offline.htm')),'MAINTENANCE_CHANGED');
 let icWork=null;if(m.version===2){const proofFile=path.join(m.directory,'strict-proof.json');check(digest(proofFile)===m.strictProofSha256,'STRICT_PROOF_CHANGED');assertStrictProof(m,read(proofFile));icWork=helper(m,'Inspect').icWork;}else check(!fs.existsSync(path.join(ROOT,'App_Data/ICWork')),'ICWORK_OR_MAINTENANCE_CHANGED');
 for(const e of m.entries)check(digest(path.join(ROOT,e.asset))===e.originalSha256&&digest(e.candidatePath)===e.candidateSha256&&digest(e.compatiblePath)===e.compatibleSha256,'PACKAGE_BYTES_CHANGED');
 return{status:'PASS',files:6,sourceInputs:Object.keys(inputs).length,storageDisposition:disposition.status,icWork,realExecution:false};
}
function helper(m,operation){
 assertExecution(m);
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'support/doc133-main-iis.ps1'),'-Operation',operation,'-Manifest',path.join(m.directory,'deployment.json')];
 try{return JSON.parse(cp.execFileSync('powershell.exe',args,{windowsHide:true,encoding:'utf8',timeout:45000,maxBuffer:1048576}).trim().replace(/^\uFEFF/,''));}catch{throw Error('DOC133_DEPLOY_IIS_'+operation.toUpperCase()+'_NOT_CONFIRMED');}
}
const minimalEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k)));
async function activate(m,file){
 authorization(m);preflight(m);const result={windowId:m.windowId,status:'STOPPED',committed:false,sql:0,authenticatedSessions:0,poolRestarted:false};
 fs.writeFileSync(path.join(m.directory,'window.claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const session=createSession(m,{allowedRoot:ROOT});let staged=false;
 try{
  result.iisMapping=helper(m,'Inspect');session.stage();staged=true;
  const guard=cp.spawn(process.execPath,[__filename,'--watch',file,String(process.pid)],{windowsHide:true,detached:true,stdio:'ignore',env:minimalEnv()});guard.unref();result.guardPid=guard.pid;
  let ready=false;for(let i=0;i<200;i++){const j=session.read();if(j.stage==='GUARD_READY'&&j.guardPid===guard.pid&&j.ownerPid===process.pid&&isAlive(guard.pid)&&!fs.existsSync(path.join(m.directory,'package.lock'))){ready=true;break;}if(!isAlive(guard.pid))break;await new Promise(r=>setTimeout(r,50));}check(ready,'GUARD_NOT_READY');
  session.begin();const quiet=helper(m,'Quiescence');session.quiescent(quiet);result.quiescence=quiet;
  result.icWork=helper(m,'PrepareICWork');check(result.icWork.modifyRule&&result.icWork.noDenyRules,'ICWORK_NOT_CONFIRMED');
  session.apply();session.commit();result.committed=true;result.packageHashesVerified=session.complete('candidateSha256');result.ownMaintenancePresent=session.ownMaintenance();
  assertExecution(m);result.publicCheck=await require('./run-doc133-laboratory.cjs').publicPreflight({baseUrl:'http://localhost/GestionDocumental-Docuarchi.net/'});
  check(result.packageHashesVerified&&!result.ownMaintenancePresent,'FINAL_PACKAGE_NOT_CONFIRMED');result.status='PASS';
 }catch(e){result.code=/^DOC133_[A-Z0-9_]+$/.test(e.message)?e.message:'DOC133_DEPLOY_STOPPED_REVIEW_REQUIRED';
  if(staged&&!result.committed){try{result.recovery=session.recover();}catch{result.recovery='PENDING_GUARD_OR_OPERATOR_REVIEW';}}
  else if(result.committed)result.status='COMMITTED_PUBLIC_CHECK_FAILED';
 }finally{result.finishedUtc=new Date().toISOString();fs.writeFileSync(path.join(m.directory,'result.json'),JSON.stringify(result,null,2));}
 return result;
}
async function main(args){const [mode,file,owner]=args;check(['--check','--activate','--watch'].includes(mode)&&file,'ARGUMENT_INVALID');const m=load(file);
 if(mode==='--check')return preflight(m);
 if(mode==='--watch'){authorization(m);return watch(createSession(m,{allowedRoot:ROOT}),owner);}
 return activate(m,path.resolve(file));
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{if(result)process.stdout.write(JSON.stringify(result)+'\n');if(result?.status&&!['PASS'].includes(result.status))process.exitCode=2;}).catch(()=>{process.stderr.write('DOC133_DEPLOY_PRECHECK_STOPPED\n');process.exitCode=2;});
module.exports={load,preflight,main,assertAuthorization,assertStrictProof,sourceInputs,EXECUTION_FILES};
