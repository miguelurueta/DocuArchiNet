'use strict';
// Copias exclusivamente en .tmp: no activa IIS, no autentica ni crea recursos.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const {ROOT,sha}=require('./support/doc132-reception-candidate.cjs'),{createRuntimeLease,watchRuntimeLease}=require('./support/laboratory-runtime-lease.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC132_RECEPTION_REHEARSAL_'+c);},delay=ms=>new Promise(r=>setTimeout(r,ms)),json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function localLease(m){
 const rel=path.relative(path.join(ROOT,'.tmp'),m.directory);check(rel&&!rel.startsWith('..')&&!path.isAbsolute(rel)&&m.authorization===false&&m.maximumRuntimeSeconds===60,'SCOPE_INVALID');
 check(['target','candidatePath','backupPath','reserveBackupPath','leaseJournal'].every(k=>path.dirname(m[k])===m.directory),'PATH_INVALID');
 return createRuntimeLease(m,{root:ROOT,target:m.target,errorPrefix:'DOC132_RECEPTION_REHEARSAL_',tag:'doc132-rehearsal'});
}
async function owner(file){
 const m=json(file),l=localLease(m);l.backup();const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k)));
 const guard=cp.spawn(process.execPath,[__filename,'--watch',file,String(process.pid)],{detached:true,windowsHide:true,stdio:'ignore',env});guard.unref();let ready=false;
 for(let i=0;i<100;i++){const j=json(m.leaseJournal);if(j.stage==='GUARD_READY'&&j.ownerPid===process.pid&&j.guardPid===guard.pid){ready=true;break;}await delay(50);}check(ready,'GUARD_NOT_READY');l.activate();check(l.current()===m.candidateSha256,'CANDIDATE_NOT_OBSERVED');process.send?.({candidateObserved:true,ownerPid:process.pid,guardPid:guard.pid});process.exit(0);
}
async function rehearse(buildFile){
 const b=json(path.resolve(buildFile));check(b.issueKey==='DOC-132'&&b.scenario==='RECEPTION-INDEPENDENT'&&b.status==='COMPILED_NOT_INSTALLED'&&b.deployed===false&&b.executionAuthorized===false,'BUILD_INVALID');
 const candidate=fs.readFileSync(b.candidatePath),activePath=path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'),original=fs.readFileSync(activePath);check(sha(candidate)===b.candidateSha256&&sha(original)===b.originalSha256,'BINARY_CHANGED');
 const directory=fs.mkdtempSync(path.join(ROOT,'.tmp/doc132-reception-rehearsal-')),m={directory,authorization:false,maximumRuntimeSeconds:60,originalSha256:b.originalSha256,candidateSha256:b.candidateSha256,runtimeRoot:directory,...Object.fromEntries(['target','candidatePath','backupPath','reserveBackupPath','leaseJournal'].map(k=>[k,path.join(directory,k+(k==='leaseJournal'?'.json':'.dll'))]))};
 localLease(m);fs.writeFileSync(m.target,original,{flag:'wx'});fs.writeFileSync(m.candidatePath,candidate,{flag:'wx'});const file=path.join(directory,'manifest.json');fs.writeFileSync(file,JSON.stringify(m));
 let observed;const child=cp.spawn(process.execPath,[__filename,'--owner',file],{windowsHide:true,stdio:['ignore','ignore','ignore','ipc']});
 await new Promise((resolve,reject)=>{child.on('message',v=>{observed=v;});child.once('error',()=>reject(Error('DOC132_RECEPTION_REHEARSAL_OWNER_FAILED')));child.once('exit',code=>code===0?resolve():reject(Error('DOC132_RECEPTION_REHEARSAL_OWNER_FAILED')));});
 check(observed?.candidateObserved&&observed.ownerPid===child.pid&&observed.guardPid!==child.pid,'OWNER_NOT_OBSERVED');let restored=false;
 for(let i=0;i<100;i++){const j=json(m.leaseJournal);if(j.restored===true&&sha(fs.readFileSync(m.target))===m.originalSha256){restored=true;break;}await delay(100);}check(restored,'RESTORE_NOT_OBSERVED');
 check([m.target,m.backupPath,m.reserveBackupPath].every(f=>fs.readFileSync(f).equals(original))&&fs.readFileSync(activePath).equals(original),'ORIGINAL_CHANGED');
 const result={status:'PASS',scenario:'RECEPTION-RUNTIME-REHEARSAL',candidateObserved:true,independentGuard:true,ownerExitRestored:true,backupsVerified:2,activeIisDllUnchanged:true,authorization:false,http:0,select:0,businessEffects:0,originalSha256:m.originalSha256,candidateSha256:m.candidateSha256,directory};fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));return result;
}
if(require.main===module)Promise.resolve().then(()=>{const [mode,file,ownerPid]=process.argv.slice(2);if(mode==='--owner')return owner(file);if(mode==='--watch'){const m=json(file);return watchRuntimeLease(m,ownerPid,localLease(m),{errorPrefix:'DOC132_RECEPTION_REHEARSAL_'});}if(process.argv.length===3)return rehearse(mode);throw Error('DOC132_RECEPTION_REHEARSAL_ARGUMENT_INVALID');}).catch(e=>{console.error(e.message);process.exitCode=2;});
module.exports={rehearse};
