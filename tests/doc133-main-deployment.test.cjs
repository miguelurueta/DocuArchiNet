'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const {ASSETS,createSession,watch}=require('../tools/e2e/scripts/support/doc133-main-deployment.cjs'),{sha}=require('../tools/e2e/scripts/support/laboratory-runtime-lease.cjs');
const root=path.resolve(__dirname,'..');
function fixture(){
 const dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-deployment-test-')),runtimeRoot=path.join(dir,'site'),directory=path.join(dir,'window'),entries=[];fs.mkdirSync(directory);
 for(const [i,asset]of ASSETS.entries()){
  const original=Buffer.from('old-'+i),candidate=Buffer.from('candidate-'+i),compatible=Buffer.from('compatible-reader-'+i),e={asset,originalSha256:sha(original),candidateSha256:sha(candidate),compatibleSha256:sha(compatible)};
  for(const [key,kind]of [['candidatePath','candidate'],['compatiblePath','compatible'],['fallbackPath','fallback'],['reserveFallbackPath','fallback-reserve'],['backupPath','backup'],['reserveBackupPath','backup-reserve']])e[key]=path.join(directory,kind,asset);
  for(const [file,bytes]of [[path.join(runtimeRoot,asset),original],[e.candidatePath,candidate],[e.compatiblePath,compatible]]){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);}entries.push(e);
 }
 const proof={version:4,issueKey:'DOC-133',kind:'READERS_VERIFIED',packages:[entries[0].candidateSha256,entries[0].compatibleSha256].map(dllSha256=>({dllSha256,preparedReader:true,causalReader:true,continuityReader:true,restorationReader:true,closureReader:true}))};
 const manifest={windowId:'a'.repeat(32),runtimeRoot,directory,maximumSeconds:900,application:'Default Web Site/GestionDocumental-Docuarchi.net',entries,readerProof:proof};
 const options={allowedRoot:dir,acl:()=>{},alive:()=>true},owner=createSession(manifest,{...options,pid:101}),guard=createSession(manifest,{...options,pid:102});
 const ready=()=>{owner.stage();guard.arm(101);owner.begin();owner.quiescent({application:manifest.application,observations:[0,0,0]});};return{dir,manifest,options,owner,guard,ready};
}
async function child(){const file=process.argv[3],data=JSON.parse(fs.readFileSync(file,'utf8'));
 if(process.argv[2]==='--guardian'){await watch(createSession(data.manifest,{allowedRoot:data.allowedRoot,acl:()=>{}}),process.argv[4]);return;}
 const session=createSession(data.manifest,{allowedRoot:data.allowedRoot,acl:()=>{},afterReplace:i=>{if(i===2)process.exit(0);}});session.stage();
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k)));
 const guard=require('node:child_process').fork(__filename,['--guardian',file,String(process.pid)],{env,windowsHide:true,detached:true,stdio:'ignore'});guard.unref();
 for(let i=0;i<200;i++){if(session.read().stage==='GUARD_READY'&&!fs.existsSync(path.join(data.manifest.directory,'package.lock')))break;await new Promise(r=>setTimeout(r,25));}
 session.begin();session.quiescent({application:data.manifest.application,observations:[0,0,0]});session.apply();throw Error('Expected abrupt owner exit');
}
if(['--owner','--guardian'].includes(process.argv[2]))child().catch(e=>{fs.writeFileSync(path.join(path.dirname(process.argv[3]),'rehearsal-error-'+process.argv[2]+'.json'),JSON.stringify({code:e.message}));process.exitCode=2;});else{
test('DOC133 staging rejects an older proof without the fifth reader before backup or maintenance',()=>{
 const f=fixture();f.manifest.readerProof={...f.manifest.readerProof,version:3,packages:f.manifest.readerProof.packages.map(({closureReader,...proof})=>proof)};
 assert.throws(()=>f.owner.stage(),/READER_NOT_CERTIFIED/);assert.equal(f.owner.complete('originalSha256'),true);
 assert.equal(fs.existsSync(path.join(f.manifest.directory,'deployment-journal.json')),false);assert.equal(f.owner.ownMaintenance(),false);
 for(const e of f.manifest.entries)assert.equal(fs.existsSync(e.backupPath),false);
});
test('DOC133 permanent package requires quiescence, commits all six files and retains both original backups',()=>{
 const f=fixture();f.owner.stage();f.guard.arm(101);f.owner.begin();assert.throws(()=>f.owner.apply(),/APPLY_NOT_READY/);assert.throws(()=>f.owner.quiescent({application:f.manifest.application,observations:[0,1,0]}),/QUIESCENCE_NOT_PROVEN/);
 f.owner.quiescent({application:f.manifest.application,observations:[0,0,0]});f.owner.apply();f.owner.commit();assert.equal(f.owner.read().stage,'COMMITTED');assert.equal(f.guard.recover(),'COMMITTED');assert.equal(f.owner.complete('candidateSha256'),true);assert.equal(f.owner.ownMaintenance(),false);
 for(const e of f.manifest.entries)for(const file of [e.backupPath,e.reserveBackupPath])assert.equal(sha(fs.readFileSync(file)),e.originalSha256);
});
test('DOC133 an interrupted partial package recovers to all six certified compatible files, never to the old DLL',()=>{
 const f=fixture();f.ready();const failed=createSession(f.manifest,{...f.options,pid:101,afterReplace:i=>{if(i===2)throw Error('injected crash');}});assert.throws(()=>failed.apply(),/injected crash/);assert.equal(f.guard.recover(),'RECOVERED_COMPATIBLE');assert.equal(f.guard.complete('compatibleSha256'),true);assert.equal(f.guard.complete('originalSha256'),false);assert.equal(f.guard.ownMaintenance(),false);
});
test('DOC133 guardian recovers after owner dies with a stale package lock and keeps committed installations',async()=>{
 const f=fixture();f.ready();const failed=createSession(f.manifest,{...f.options,pid:101,afterReplace:()=>{throw Error('interrupted');}});assert.throws(()=>failed.apply());
 fs.writeFileSync(path.join(f.manifest.directory,'package.lock'),JSON.stringify({windowId:f.manifest.windowId,pid:101}));
 const guard=createSession(f.manifest,{...f.options,pid:102,alive:pid=>pid!==101});assert.equal(guard.recover(),'RECOVERED_COMPATIBLE');
 const committed=fixture();committed.ready();committed.owner.apply();committed.owner.commit();assert.equal(await watch(committed.guard,101,{alive:()=>false,delay:async()=>{}}).catch(e=>e.message),'DOC133_DEPLOY_OWNER_INVALID');assert.equal(committed.owner.complete('candidateSha256'),true);
});
test('DOC133 refuses foreign maintenance, external edits, corrupted return and reuse',()=>{
 const foreign=fixture();foreign.owner.stage();foreign.guard.arm(101);fs.writeFileSync(path.join(foreign.manifest.runtimeRoot,'app_offline.htm'),'someone else');assert.throws(()=>foreign.owner.begin(),/FOREIGN_MAINTENANCE/);assert.equal(fs.readFileSync(path.join(foreign.manifest.runtimeRoot,'app_offline.htm'),'utf8'),'someone else');
 const changed=fixture();changed.ready();fs.writeFileSync(path.join(changed.manifest.runtimeRoot,ASSETS[0]),'external');assert.throws(()=>changed.guard.recover(),/EXTERNAL_CHANGE/);assert.equal(fs.readFileSync(path.join(changed.manifest.runtimeRoot,ASSETS[0]),'utf8'),'external');
 const corrupt=fixture();corrupt.ready();for(const f of [corrupt.manifest.entries[0].fallbackPath,corrupt.manifest.entries[0].reserveFallbackPath])fs.writeFileSync(f,'corrupt');assert.throws(()=>corrupt.owner.apply(),/FALLBACK_CHANGED/);assert.throws(()=>corrupt.owner.stage(),/WINDOW_ALREADY_USED/);
});
test('DOC133 deadline expiry blocks commit and recovery never races a live owner lock',()=>{
 const f=fixture();f.ready();f.owner.apply();const late=createSession(f.manifest,{...f.options,pid:101,now:()=>f.owner.read().startedMs+900001});assert.throws(()=>late.commit(),/TIME_LIMIT/);assert.equal(f.guard.recover(),'RECOVERED_COMPATIBLE');
 const busy=fixture();busy.ready();fs.writeFileSync(path.join(busy.manifest.directory,'package.lock'),JSON.stringify({windowId:busy.manifest.windowId,pid:101}));assert.throws(()=>busy.guard.recover(),/PACKAGE_BUSY/);assert.equal(busy.owner.complete('originalSha256'),true);
});
test('DOC133 a guardian or another process cannot act as deployment owner or commit after its guardian is lost',()=>{
 const f=fixture();f.owner.stage();assert.throws(()=>f.guard.arm(999),/OWNER_INVALID/);f.guard.arm(101);f.owner.begin();assert.throws(()=>f.guard.quiescent({application:f.manifest.application,observations:[0,0,0]}),/QUIESCENCE_NOT_PROVEN/);f.owner.quiescent({application:f.manifest.application,observations:[0,0,0]});assert.throws(()=>f.guard.apply(),/APPLY_NOT_READY/);f.owner.apply();const noGuard=createSession(f.manifest,{...f.options,pid:101,alive:pid=>pid!==102});assert.throws(()=>noGuard.commit(),/COMMIT_NOT_READY/);assert.equal(f.guard.recover(),'RECOVERED_COMPATIBLE');
});
test('DOC133 compatible recovery uses its actual certified backup even if staged source files are later corrupted',()=>{
 const f=fixture();f.ready();const owner=createSession(f.manifest,{...f.options,pid:101,afterReplace:i=>{if(i===0){fs.writeFileSync(f.manifest.entries[1].candidatePath,'corrupt');fs.writeFileSync(f.manifest.entries[0].compatiblePath,'corrupt');fs.writeFileSync(f.manifest.entries[0].fallbackPath,'corrupt');}}});
 assert.throws(()=>owner.apply(),/STAGING_CHANGED/);assert.equal(f.guard.recover(),'RECOVERED_COMPATIBLE');assert.equal(f.guard.complete('compatibleSha256'),true);
});
test('DOC133 an independent guardian completes compatible recovery after abrupt process death midway through the six-file copy',async()=>{
 const f=fixture(),file=path.join(f.dir,'rehearsal.json');fs.writeFileSync(file,JSON.stringify({allowedRoot:f.dir,manifest:f.manifest}));
 const owner=require('node:child_process').fork(__filename,['--owner',file],{windowsHide:true,stdio:'ignore'});
 await new Promise((resolve,reject)=>{owner.once('error',reject);owner.once('exit',code=>code===0?resolve():reject(Error('REHEARSAL_OWNER_FAILED')));});
 let recovered=false;for(let i=0;i<200;i++){if(f.owner.read().stage==='RECOVERED_COMPATIBLE'){recovered=true;break;}await new Promise(r=>setTimeout(r,25));}
 assert.equal(recovered,true);assert.equal(f.owner.complete('compatibleSha256'),true);assert.equal(f.owner.ownMaintenance(),false);assert.equal(fs.existsSync(path.join(f.manifest.directory,'package.lock')),false);
});
}
