'use strict';
// Ensayo de bytes en .tmp. No carga DLL, IIS, HTTP ni conexiones.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const {createRuntimeLease,watchRuntimeLease}=require('../tools/e2e/scripts/support/laboratory-runtime-lease.cjs');
const root=path.resolve(__dirname,'..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const assets=['bin/GestionDocumental-Docuarchi.net.dll','bin/GestionDocumental-Docuarchi.net.pdb','js/gestion/ImportacionCarpetas/ImportacionCarpetas.js','js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js','js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js','Gestion/WebFormProducionDocumental.aspx'];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function load(file){
 const m=JSON.parse(fs.readFileSync(file,'utf8')),dir=path.dirname(path.resolve(file));
 if(path.dirname(dir)!==path.join(root,'.tmp')||!/^doc133-runtime-[A-Za-z0-9]+$/.test(path.basename(dir))||m.issueKey!=='DOC-133'||m.mode!=='REHEARSAL'||m.effectsAuthorized!==false||m.entries.length!==assets.length)throw Error('DOC133_REHEARSAL_SCOPE_INVALID');
 return m.entries.map((entry,i)=>{
  const expected={runtimeRoot:path.join(dir,'site'),candidatePath:path.join(dir,'candidate',assets[i]),backupPath:path.join(dir,'backup',assets[i]),reserveBackupPath:path.join(dir,'reserve',assets[i]),leaseJournal:path.join(dir,'journal-'+i+'.json')};
  if(Object.entries(expected).some(([k,v])=>entry[k]!==v)||entry.maximumRuntimeSeconds!==60||![entry.originalSha256,entry.candidateSha256].every(h=>/^[a-f0-9]{64}$/.test(h)))throw Error('DOC133_REHEARSAL_PATH_INVALID');
  return {entry,lease:createRuntimeLease(entry,{root:dir,target:path.join(entry.runtimeRoot,assets[i]),errorPrefix:'DOC133_REHEARSAL_',tag:'doc133-'+i})};
 });
}
const minimalEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k)));
async function child(mode,file,owner){
 const entries=load(file);
 if(mode==='--doc133-guard'){await Promise.all(entries.map(({entry,lease})=>watchRuntimeLease(entry,owner,lease,{errorPrefix:'DOC133_REHEARSAL_'})));return;}
 if(mode!=='--doc133-owner')throw Error('DOC133_REHEARSAL_MODE_INVALID');
 for(const x of entries)x.lease.backup();
 const guard=cp.spawn(process.execPath,[__filename,'--doc133-guard',file,String(process.pid)],{windowsHide:true,detached:true,stdio:'ignore',env:minimalEnv()});guard.unref();
 let ready=false;for(let i=0;i<120;i++){if(entries.every(x=>{const j=JSON.parse(fs.readFileSync(x.entry.leaseJournal,'utf8'));return j.stage==='GUARD_READY'&&j.guardPid===guard.pid&&j.ownerPid===process.pid;})){ready=true;break;}await delay(50);}
 if(!ready)throw Error('DOC133_REHEARSAL_GUARD_NOT_READY');
 for(const x of entries)x.lease.activate();
 process.send?.({allCandidatesObserved:entries.every(x=>x.lease.current()===x.entry.candidateSha256),guardPid:guard.pid});
 process.exit(0); // Sin finally: el guardián independiente debe restaurar todo.
}
if(process.argv[2]?.startsWith('--doc133-'))child(...process.argv.slice(2)).catch(()=>{process.exitCode=2;});
else {
 const test=require('node:test'),assert=require('node:assert/strict');
 test('DOC133 full backend/client package restores exact bytes after owner exits, using shared runtime leases',async()=>{
  const dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-runtime-')),live=Object.fromEntries(assets.map(f=>[f,sha(fs.readFileSync(path.join(root,f)))])),entries=[];
  const buildRoot=path.resolve(root,process.env.DOC133_REHEARSAL_BUILD||'.tmp/doc133-build'),relative=path.relative(path.join(root,'.tmp'),fs.realpathSync(buildRoot));
  assert.ok(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative),'Rehearsal build must stay in .tmp');
  for(const [i,asset] of assets.entries()){
   const original=i<2?fs.readFileSync(path.join(root,asset)):cp.execFileSync('git',['show','HEAD:'+asset],{cwd:root,windowsHide:true});
   const candidate=fs.readFileSync(i<2?path.join(buildRoot,asset):path.join(root,asset));
   const entry={runtimeRoot:path.join(dir,'site'),candidatePath:path.join(dir,'candidate',asset),backupPath:path.join(dir,'backup',asset),reserveBackupPath:path.join(dir,'reserve',asset),leaseJournal:path.join(dir,'journal-'+i+'.json'),originalSha256:sha(original),candidateSha256:sha(candidate),maximumRuntimeSeconds:60};
   const target=path.join(entry.runtimeRoot,asset);fs.mkdirSync(path.dirname(target),{recursive:true});fs.mkdirSync(path.dirname(entry.candidatePath),{recursive:true});fs.writeFileSync(target,original,{flag:'wx'});fs.writeFileSync(entry.candidatePath,candidate,{flag:'wx'});entries.push(entry);
  }
  const manifest=path.join(dir,'rehearsal.json');fs.writeFileSync(manifest,JSON.stringify({issueKey:'DOC-133',mode:'REHEARSAL',effectsAuthorized:false,entries}));
  let observed;const owner=cp.fork(__filename,['--doc133-owner',manifest],{windowsHide:true,stdio:['ignore','ignore','ignore','ipc'],env:minimalEnv()});
  await new Promise((resolve,reject)=>{owner.on('message',m=>{observed=m;});owner.once('error',reject);owner.once('exit',code=>code===0?resolve():reject(Error('DOC133_REHEARSAL_OWNER_FAILED')));});
  assert.equal(observed?.allCandidatesObserved,true);assert.notEqual(observed.guardPid,owner.pid);
  let restored=false;for(let i=0;i<240;i++){if(entries.every(e=>JSON.parse(fs.readFileSync(e.leaseJournal,'utf8')).restored)){restored=true;break;}await delay(100);}
  assert.equal(restored,true,'Independent guardian did not restore the complete package');
  for(const [i,e] of entries.entries())for(const file of [path.join(e.runtimeRoot,assets[i]),e.backupPath,e.reserveBackupPath])assert.equal(sha(fs.readFileSync(file)),e.originalSha256);
  for(const asset of assets)assert.equal(sha(fs.readFileSync(path.join(root,asset))),live[asset]);
  fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify({issueKey:'DOC-133',status:'PASS',assets:assets.length,independentGuardian:true,ownerExitedWithoutRestore:true,allBackupsVerified:true,liveFilesUnchanged:true,iis:false,http:false,sql:false,effects:false},null,2));
 });
}
