'use strict';
// Offline file rehearsal only. Never installs into IIS or opens SQL/HTTP.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..'),pack=require('./package-doc136-recuperacion.cjs');
const {createRuntimeLease,watchRuntimeLease,sha}=require('./support/laboratory-runtime-lease.cjs');
const assets=['bin/GestionDocumental-Docuarchi.net.dll',...pack.assets];
const protectedFiles=['workflow/ClassAlmacenamiento.vb','Web.config','js/java_general/BootstrapTable.js','menu_scoope/assets/js/scoop.min.js','menu_scoope/assets/css/scoop-vertical.css'];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const git=args=>cp.execFileSync('git',['-c','safe.directory='+root.replace(/\\/g,'/'),...args],{cwd:root,windowsHide:true});
const cleanEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([k])=>['SystemRoot','WINDIR','TEMP','TMP','PATH','Path','ComSpec','PATHEXT'].includes(k)));
function load(file){
 const folder=path.dirname(path.resolve(file)),real=fs.realpathSync(folder),parent=path.join(root,'.tmp');
 if(path.dirname(folder)!==parent||real!==folder||!/^doc136-rollback-[A-Za-z0-9]+$/.test(path.basename(folder)))throw Error('DOC136_REHEARSAL_PATH_INVALID');
 const m=JSON.parse(fs.readFileSync(file,'utf8'));
 if(m.ticket!=='DOC-136'||m.kind!=='OFFLINE_PACKAGE_REHEARSAL'||m.effectsAuthorized!==false||m.entries.length!==assets.length||m.readerProof.status!=='PASS'||m.readerProof.assemblies!==2)throw Error('DOC136_REHEARSAL_SCOPE_INVALID');
 if(m.readerProof.candidateSha256!==m.entries[0].candidateSha256||m.readerProof.returnSha256!==m.entries[0].originalSha256)throw Error('DOC136_REHEARSAL_READER_BINDING_INVALID');
 return m.entries.map((entry,i)=>{
  const expected={runtimeRoot:path.join(folder,'site'),candidatePath:path.join(folder,'candidate',assets[i]),backupPath:path.join(folder,'backup',assets[i]),reserveBackupPath:path.join(folder,'reserve',assets[i]),leaseJournal:path.join(folder,'journal-'+i+'.json')};
  for(const [k,v] of Object.entries(expected))if(entry[k]!==v)throw Error('DOC136_REHEARSAL_PATH_INVALID');
  if(entry.maximumRuntimeSeconds!==60||!/^[a-f0-9]{64}$/.test(entry.originalSha256)||!/^[a-f0-9]{64}$/.test(entry.candidateSha256))throw Error('DOC136_REHEARSAL_HASH_INVALID');
  for(const f of [entry.candidatePath,path.join(entry.runtimeRoot,assets[i])])if(fs.lstatSync(f).isSymbolicLink())throw Error('DOC136_REHEARSAL_LINK_INVALID');
  return {entry,lease:createRuntimeLease(entry,{root:folder,target:path.join(entry.runtimeRoot,assets[i]),errorPrefix:'DOC136_REHEARSAL_',tag:'doc136-'+i})};
 });
}
async function child(mode,file,owner){
 const entries=load(file);
 if(mode==='--guard'){await Promise.all(entries.map(({entry,lease})=>watchRuntimeLease(entry,owner,lease,{errorPrefix:'DOC136_REHEARSAL_'})));return;}
 if(mode!=='--owner')throw Error('DOC136_REHEARSAL_MODE_INVALID');
 for(const x of entries)x.lease.backup();
 const guard=cp.spawn(process.execPath,[__filename,'--guard',file,String(process.pid)],{windowsHide:true,detached:true,stdio:'ignore',env:cleanEnv()});guard.unref();
 let ready=false;for(let i=0;i<200;i++){if(entries.every(x=>{const j=JSON.parse(fs.readFileSync(x.entry.leaseJournal,'utf8'));return j.stage==='GUARD_READY'&&j.ownerPid===process.pid&&j.guardPid===guard.pid;})){ready=true;break;}await wait(50);}
 if(!ready)throw Error('DOC136_REHEARSAL_GUARD_NOT_READY');
 for(const x of entries)x.lease.activate();
 process.send?.({allCandidatesObserved:entries.every(x=>x.lease.current()===x.entry.candidateSha256),guardPid:guard.pid});
 process.exit(0); // Deliberate owner exit; independent guard performs rollback.
}
async function run(options){
 if(!options.candidate||!options.returnAssembly||!/^[a-f0-9]{8,40}$/.test(options.returnCommit||''))throw Error('DOC136_REHEARSAL_INPUT_REQUIRED');
 pack.verify(path.resolve(options.candidate));
 const folder=fs.mkdtempSync(path.join(root,'.tmp/doc136-rollback-'));
 const candidate=path.join(path.resolve(options.candidate),'payload'),original=path.resolve(options.returnAssembly);
 const before=Object.fromEntries([...assets,...protectedFiles].map(f=>[f,sha(fs.readFileSync(path.join(root,f)))]));
 const native=path.join(folder,'native');fs.mkdirSync(native);
 const {exe}=require(path.join(root,'tests/doc110-perfil-importacion-behavior.test.cjs')).compileBehaviorHarness(native);
 const read=cp.spawnSync(exe,['--doc136-rollback-readers',path.join(candidate,assets[0]),original],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000});
 fs.writeFileSync(path.join(folder,'readers.log'),(read.stdout||'')+(read.stderr||''));
 if(read.status!==0||!(read.stdout||'').includes('DOC136_RETURN_READERS_CASES=2'))throw Error('DOC136_RETURN_READERS_NOT_QUALIFIED');
 const readerProof={status:'PASS',assemblies:2,candidateSha256:sha(fs.readFileSync(path.join(candidate,assets[0]))),returnSha256:sha(fs.readFileSync(original))};
 const entries=[];
 for(const [i,asset] of assets.entries()){
  const baseline=i===0?fs.readFileSync(original):git(['show',options.returnCommit+':'+asset]);
  const entry={runtimeRoot:path.join(folder,'site'),candidatePath:path.join(folder,'candidate',asset),backupPath:path.join(folder,'backup',asset),reserveBackupPath:path.join(folder,'reserve',asset),leaseJournal:path.join(folder,'journal-'+i+'.json'),originalSha256:sha(baseline),candidateSha256:sha(fs.readFileSync(path.join(candidate,asset))),maximumRuntimeSeconds:60};
  const target=path.join(entry.runtimeRoot,asset);fs.mkdirSync(path.dirname(target),{recursive:true});fs.mkdirSync(path.dirname(entry.candidatePath),{recursive:true});fs.writeFileSync(target,baseline,{flag:'wx'});fs.copyFileSync(path.join(candidate,asset),entry.candidatePath,fs.constants.COPYFILE_EXCL);entries.push(entry);
 }
 const evidence=path.join(folder,'retained-evidence.json');fs.writeFileSync(evidence,JSON.stringify({kind:'SYNTHETIC_SENTINEL',state:'INCIERTO',intent:'test-only',noBusinessData:true}),{flag:'wx'});const evidenceHash=sha(fs.readFileSync(evidence));
 const manifest=path.join(folder,'rehearsal.json');fs.writeFileSync(manifest,JSON.stringify({ticket:'DOC-136',kind:'OFFLINE_PACKAGE_REHEARSAL',effectsAuthorized:false,readerProof,entries},null,2),{flag:'wx'});
 let observed;const owner=cp.fork(__filename,['--owner',manifest],{windowsHide:true,stdio:['ignore','ignore','ignore','ipc'],env:cleanEnv()});
 await new Promise((resolve,reject)=>{owner.on('message',m=>observed=m);owner.once('error',reject);owner.once('exit',code=>code===0?resolve():reject(Error('DOC136_REHEARSAL_OWNER_FAILED')));});
 if(!observed?.allCandidatesObserved||observed.guardPid===owner.pid)throw Error('DOC136_REHEARSAL_NOT_ACTIVATED');
 let restored=false;for(let i=0;i<240;i++){if(entries.every(e=>JSON.parse(fs.readFileSync(e.leaseJournal,'utf8')).restored)){restored=true;break;}await wait(100);}
 if(!restored)throw Error('DOC136_REHEARSAL_NOT_RESTORED');
 for(const [i,e] of entries.entries())for(const f of [path.join(e.runtimeRoot,assets[i]),e.backupPath,e.reserveBackupPath])if(sha(fs.readFileSync(f))!==e.originalSha256)throw Error('DOC136_REHEARSAL_BYTES_CHANGED');
 if(sha(fs.readFileSync(evidence))!==evidenceHash)throw Error('DOC136_REHEARSAL_EVIDENCE_CHANGED');
 for(const [f,hash] of Object.entries(before))if(sha(fs.readFileSync(path.join(root,f)))!==hash)throw Error('DOC136_REHEARSAL_LIVE_FILE_CHANGED');
 const result={ticket:'DOC-136',status:'PASS_OFFLINE_PACKAGE_REHEARSAL',assets:entries.length,independentGuardian:true,ownerExitedWithoutRestore:true,allBackupsVerified:true,evidenceRetained:true,liveFilesUnchanged:true,readerProof,returnAssetCommit:options.returnCommit,iis:false,http:false,sql:false,production:false,folder};
 fs.writeFileSync(path.join(folder,'result.json'),JSON.stringify(result,null,2));return result;
}
if(require.main===module){
 const args=process.argv.slice(2),get=n=>args.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3);
 (args[0]?.startsWith('--guard')||args[0]==='--owner'?child(args[0],args[1],args[2]):run({candidate:get('candidate'),returnAssembly:get('return-assembly'),returnCommit:get('return-commit')})).then(r=>{if(r)console.log(JSON.stringify(r));}).catch(e=>{console.error(e.message);process.exitCode=1;});
}
module.exports={run,load,assets};
