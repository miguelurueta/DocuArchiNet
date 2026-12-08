'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {createRuntimeLease,watchRuntimeLease,sha}=require('./laboratory-runtime-lease.cjs');
const {withCompatibleReturn,supports,PROTOCOLS}=require('../../tests/support/doc133-retorno.cjs');
const ROOT=path.resolve(__dirname,'../../../..');
const assets=Object.freeze(['bin/GestionDocumental-Docuarchi.net.dll','bin/GestionDocumental-Docuarchi.net.pdb','js/gestion/ImportacionCarpetas/ImportacionCarpetas.js','js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js','js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js','Gestion/WebFormProducionDocumental.aspx']);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
function check(v,c){if(!v)throw Error('DOC133_LAB_'+c);}
function manifest(file){
 const m=read(file),dir=path.dirname(path.resolve(file));
 check([1,2].includes(m.version)&&m.issueKey==='DOC-133'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&/^[a-f0-9]{32}$/.test(m.fixtureRunId||''),'SCOPE_INVALID');
 const ownerId=m.version===2?m.runtimeWindowId:m.windowId;
 check(/^[a-f0-9]{32}$/.test(ownerId||'')&&dir===path.join(ROOT,'.tmp','doc133-lab-'+m.windowId)&&m.runtimeRoot===path.join(ROOT,'.tmp','doc133-lab-'+ownerId,'site')&&m.actorRef==='141'&&m.ambitoRef==='2'&&m.preserveResources===true,'SCOPE_INVALID');
 const port=Number(new URL(m.baseUrl).port);
 check(Number.isInteger(port)&&port>=8133&&port<=8199&&m.siteName==='DOC133Lab-'+ownerId&&m.poolName===m.siteName&&m.binding==='127.0.0.1:'+port+':localhost'&&m.baseUrl==='http://localhost:'+port+'/GestionDocumental-Docuarchi.net/','IIS_SCOPE_CHANGED');
 if(m.version===2){
  const ownerDir=path.join(ROOT,'.tmp','doc133-lab-'+ownerId),owner=read(path.join(ownerDir,'laboratory.json'));check(owner.version===1,'OWNER_INVALID');manifest(path.join(ownerDir,'laboratory.json'));
  require('../../tests/support/doc133-laboratory-continuation.cjs').validate(m,owner,read(path.join(ownerDir,'fixture.json')),read(path.join(ownerDir,'e2e-result.json')),read(path.join(ownerDir,'native-prepare-error.json')));
  if(m.integrationProof){const sourceId=m.integrationProof.sourceWindowId;check(/^[a-f0-9]{32}$/.test(sourceId||'')&&sourceId!==m.windowId&&sourceId!==ownerId,'INTEGRATION_SOURCE_INVALID');const sourceDir=path.join(ROOT,'.tmp','doc133-lab-'+sourceId);require('../../tests/support/doc133-laboratory-continuation.cjs').validateIntegration(m,read(path.join(sourceDir,'laboratory.json')),read(path.join(sourceDir,'e2e-result.json')),read(path.join(sourceDir,'native-integrate-result.json')));}
  if(m.preparedProof){const sourceId=m.preparedProof.sourceWindowId;check(m.integrationProof&&/^[a-f0-9]{32}$/.test(sourceId||'')&&sourceId!==m.windowId&&sourceId!==ownerId&&sourceId!==m.integrationProof.sourceWindowId,'PREPARED_SOURCE_INVALID');const sourceDir=path.join(ROOT,'.tmp','doc133-lab-'+sourceId);require('../../tests/support/doc133-laboratory-continuation.cjs').validatePrepared(m,read(path.join(sourceDir,'laboratory.json')),read(path.join(sourceDir,'e2e-result.json')),read(path.join(sourceDir,'native-prepare-result.json')));}
  if(m.selectedStorageProof){const sourceId=m.selectedStorageProof.sourceWindowId;check(m.preparedProof&&/^[a-f0-9]{32}$/.test(sourceId||'')&&![m.windowId,ownerId,m.integrationProof.sourceWindowId,m.preparedProof.sourceWindowId].includes(sourceId),'STORAGE_SOURCE_INVALID');const sourceDir=path.join(ROOT,'.tmp','doc133-lab-'+sourceId);require('../../tests/support/doc133-laboratory-continuation.cjs').validateStorage(m,manifest(path.join(sourceDir,'laboratory.json')),read(path.join(sourceDir,'e2e-result.json')));}
 }else check(m.maximumPlans===1&&m.maximumLots===1&&m.maximumExpedients===1&&m.maximumDocuments===2,'BUDGET_CHANGED');
 check(fs.realpathSync(m.runtimeRoot)===m.runtimeRoot,'REPARSE_RUNTIME');return m;
}
function maintenance(m,r){
 const file=path.join(m.runtimeRoot,'app_offline.htm'),body=Buffer.from('DOC133 laboratory package maintenance '+m.windowId+'\r\n');
 const complete=kind=>r.entries.every((e,i)=>sha(fs.readFileSync(path.join(m.runtimeRoot,assets[i])))===e[kind]);
 return{begin(){if(fs.existsSync(file))check(fs.readFileSync(file).equals(body),'FOREIGN_MAINTENANCE');else fs.writeFileSync(file,body,{flag:'wx'});},end(){if(fs.existsSync(file)){check(fs.readFileSync(file).equals(body),'FOREIGN_MAINTENANCE');fs.unlinkSync(file);}},complete};
}
function load(file){
 const m=manifest(file),dir=path.dirname(file),r=read(path.join(dir,'runtime.json')),proof=read(path.join(dir,'reader-proof.json'));
 check(r.version===1&&r.windowId===m.windowId&&r.entries.length===assets.length,'RUNTIME_INVALID');
 const pause=maintenance(m,r);return{m,dir,r,pause,entries:r.entries.map((e,i)=>{
  const expected={runtimeRoot:m.runtimeRoot,candidatePath:path.join(dir,'candidate',assets[i]),backupPath:path.join(dir,'backup',assets[i]),reserveBackupPath:path.join(dir,'reserve',assets[i]),leaseJournal:path.join(dir,'journal-'+i+'.json')};
  check(Object.entries(expected).every(([k,v])=>e[k]===v)&&e.maximumRuntimeSeconds===900&&[e.originalSha256,e.candidateSha256].every(h=>/^[a-f0-9]{64}$/.test(h)),'LEASE_INVALID');
  let lease=createRuntimeLease(e,{root:m.version===2?path.join(ROOT,'.tmp'):dir,target:path.join(m.runtimeRoot,assets[i]),errorPrefix:'DOC133_LAB_',tag:'doc133-lab-'+i});
  if(i===0)lease=withCompatibleReturn(lease,proof,()=>read(path.join(dir,'protocols-possible.json')));
  const underlying=lease;lease={...underlying,restore(){pause.begin();try{return underlying.restore();}finally{if(pause.complete('originalSha256'))pause.end();}}};
  return{entry:e,lease};
 })};
}
function prepare(file,proofFile){
 const m=manifest(file),dir=path.dirname(file),proof=read(proofFile);check(!fs.existsSync(path.join(dir,'runtime.json')),'RUNTIME_ALREADY_PREPARED');
 check(supports(proof,path.join(m.runtimeRoot,assets[0]))&&supports(proof,path.join(ROOT,'.tmp/doc133-causal-build',assets[0])),'READER_PROOF_CHANGED');
 const entries=assets.map((asset,i)=>{
  const source=i<2?path.join(ROOT,'.tmp/doc133-causal-build',asset):path.join(ROOT,asset),candidatePath=path.join(dir,'candidate',asset);
  fs.mkdirSync(path.dirname(candidatePath),{recursive:true});fs.copyFileSync(source,candidatePath,fs.constants.COPYFILE_EXCL);
  return{runtimeRoot:m.runtimeRoot,candidatePath,backupPath:path.join(dir,'backup',asset),reserveBackupPath:path.join(dir,'reserve',asset),leaseJournal:path.join(dir,'journal-'+i+'.json'),originalSha256:sha(fs.readFileSync(path.join(m.runtimeRoot,asset))),candidateSha256:sha(fs.readFileSync(candidatePath)),maximumRuntimeSeconds:900};
 });
 fs.writeFileSync(path.join(dir,'reader-proof.json'),JSON.stringify(proof),{flag:'wx'});
 // Conservative durable marker, flushed BEFORE any effect. Never infer empty
 // protocols from a missing/ambiguous HTTP acknowledgement.
 const marker=path.join(dir,'protocols-possible.json');fs.writeFileSync(marker,JSON.stringify(PROTOCOLS),{flag:'wx'});const fd=fs.openSync(marker,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 fs.writeFileSync(path.join(dir,'runtime.json'),JSON.stringify({version:1,windowId:m.windowId,entries}),{flag:'wx'});return load(file);
}
async function start(file){
 const x=load(file);x.pause.begin();for(const {lease} of x.entries)lease.backup();
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k)));
 const guard=cp.spawn(process.execPath,[__filename,'--watch',path.resolve(file),String(process.pid)],{env,windowsHide:true,detached:true,stdio:'ignore'});guard.unref();
 for(let i=0;i<150;i++){
  if(x.entries.every(({entry})=>{const j=read(entry.leaseJournal);return j.stage==='GUARD_READY'&&j.ownerPid===process.pid&&j.guardPid===guard.pid;})){
   try{for(const {lease} of x.entries)lease.activate();check(x.pause.complete('candidateSha256'),'INCOMPLETE_PACKAGE');x.pause.end();}catch{restore(file);throw Error('DOC133_LAB_ACTIVATION_FAILED_RESTORED');}
   return{assertReady(){check(x.entries.every(({entry,lease})=>lease.current()===entry.candidateSha256&&!read(entry.leaseJournal).restored),'RUNTIME_CHANGED');},restore(){for(const {lease} of x.entries)lease.restore();check(x.entries.every(({entry,lease})=>lease.current()===entry.originalSha256),'RESTORE_UNCONFIRMED');return true;}};
  }
  await new Promise(r=>setTimeout(r,50));
 }
 throw Error('DOC133_LAB_GUARD_NOT_READY');
}
function restore(file){const x=load(file);let failed=false;for(const {lease} of x.entries){try{lease.restore();}catch{failed=true;}}check(!failed,'RESTORE_UNCONFIRMED');return true;}
if(require.main===module){Promise.resolve().then(async()=>{const [mode,file,owner]=process.argv.slice(2);check(mode==='--watch','ARGUMENT_INVALID');const x=load(file);await Promise.all(x.entries.map(({entry,lease})=>watchRuntimeLease(entry,owner,lease,{errorPrefix:'DOC133_LAB_'})));if(x.pause.complete('originalSha256'))x.pause.end();}).catch(()=>{process.exitCode=2;});}
module.exports={ROOT,assets,manifest,prepare,load,start,restore};
