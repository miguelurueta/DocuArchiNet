'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {ROOT,sha,validateScope}=require('./doc132-reception-candidate.cjs');
const {createRuntimeLease,watchRuntimeLease}=require('./laboratory-runtime-lease.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC132_RECEPTION_RUNTIME_'+c);},json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
function load(file){
 const m=json(file);validateScope(m.scope);
 check(m.issueKey==='DOC-132'&&m.authorization===true&&m.runtimeActivationAuthorized===true&&m.effectsAuthorized===true&&m.maximumRuntimeSeconds===600&&m.runtimeRoot===ROOT,'AUTHORIZATION_REQUIRED');
 check(m.originalSha256===(m.scope.continuation?'9c265b51a2dc2b5dd9d1ec929904b147eafffe07c59932568f434fddcb872bb9':'1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969')&&/^[a-f0-9]{64}$/.test(m.candidateSha256)&&m.originalSha256!==m.candidateSha256,'BINARY_SCOPE_CHANGED');
 for(const field of ['candidatePath','backupPath','reserveBackupPath','leaseJournal','buildResult','profilePath']){check(typeof m[field]==='string'&&path.isAbsolute(m[field]),'PATH_INVALID');const rel=path.relative(path.join(ROOT,'.tmp'),m[field]);check(rel&&!rel.startsWith('..')&&!path.isAbsolute(rel),'PATH_INVALID');}
 check(/^[a-f0-9]{40}$/.test(m.head||''),'SOURCE_CHANGED');
 check(new Set([m.candidatePath,m.backupPath,m.reserveBackupPath,m.leaseJournal]).size===4&&m.markerDirectory===path.join(ROOT,'App_Data','DOC132-RECEPTION-'+m.scope.windowId),'PATH_INVALID');
 return m;
}
function lease(m){return createRuntimeLease(m,{root:ROOT,target:path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'),errorPrefix:'DOC132_RECEPTION_RUNTIME_',tag:'doc132-reception'});}
async function start(file){
 const m=load(file),l=lease(m);check(!fs.existsSync(m.markerDirectory),'PREVIOUS_WINDOW');
 const remaining=Date.parse(m.scope.expiresUtc)-Date.now();check(remaining>900000&&remaining<=14400000,'EXPIRED_OR_SHORT_WINDOW');
 check(cp.execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim()===m.head&&!cp.execFileSync('git',['status','--porcelain'],{cwd:ROOT,encoding:'utf8'}).trim(),'SOURCE_CHANGED');
 check(sha(fs.readFileSync(path.join(ROOT,'workflow/ClassAlmacenamiento.vb')))==='54cc447b573eb37f3d99e156cbc72208097da29d65a927d296222a966649dcbb','WRITER_CHANGED');
 const proof=json(m.buildResult);check(proof.status==='COMPILED_NOT_INSTALLED'&&proof.candidateSha256===m.candidateSha256&&proof.scopeSha256===sha(JSON.stringify(m.scope)),'BUILD_CHANGED');
 const inputs=json(path.join(path.dirname(m.buildResult),'source-inputs.json'));for(const [f,h]of Object.entries(inputs))check(sha(fs.readFileSync(path.join(ROOT,f)))===h,'INPUT_CHANGED');
 const mapping=cp.execFileSync('C:\\Windows\\System32\\inetsrv\\appcmd.exe',['list','vdir','Default Web Site/GestionDocumental-Docuarchi.net/','/text:physicalPath'],{encoding:'utf8',windowsHide:true}).trim();check(path.resolve(mapping).toLowerCase()===ROOT.toLowerCase(),'IIS_MAPPING_CHANGED');
 const pool=cp.execFileSync('C:\\Windows\\System32\\inetsrv\\appcmd.exe',['list','app','Default Web Site/GestionDocumental-Docuarchi.net','/text:applicationPool'],{encoding:'utf8',windowsHide:true}).trim();check(pool==='DefaultAppPool','IIS_POOL_CHANGED');
 const requests=cp.spawnSync('C:\\Windows\\System32\\inetsrv\\appcmd.exe',['list','requests','/apppool.name:DefaultAppPool','/xml'],{encoding:'utf8',windowsHide:true});check(!requests.error&&[0,1].includes(requests.status)&&/^(?:<\?xml[^?]*\?>)?\s*<appcmd>\s*<\/appcmd>\s*$/.test(requests.stdout.trim()),'ACTIVE_REQUESTS_OR_UNREADABLE');
 check(fs.realpathSync(path.join(ROOT,'App_Data')).toLowerCase()===path.join(ROOT,'App_Data').toLowerCase(),'MARKER_PARENT_CHANGED');
 fs.mkdirSync(m.markerDirectory);l.backup();
 try{
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(k))),guard=cp.spawn(process.execPath,[__filename,'--watch',path.resolve(file),String(process.pid)],{detached:true,windowsHide:true,stdio:'ignore',env});guard.unref();
  let ready=false;for(let i=0;i<100;i++){const j=json(m.leaseJournal);if(j.stage==='GUARD_READY'&&j.ownerPid===process.pid&&j.guardPid===guard.pid){ready=true;break;}await new Promise(r=>setTimeout(r,50));}check(ready,'GUARD_NOT_READY');l.activate();
 }catch(e){try{l.restore();}catch{throw Error('DOC132_RECEPTION_RUNTIME_RESTORATION_UNCONFIRMED');}throw e;}
 return{assertReady:async scope=>check(scope.windowId===m.scope.windowId&&l.current()===m.candidateSha256&&!json(m.leaseJournal).restored,'NOT_ACTIVE'),readProof:async()=>json(path.join(m.markerDirectory,'fault-result.json')),restore:()=>{l.restore();check(l.current()===m.originalSha256,'RESTORE_UNCONFIRMED');return true;}};
}
if(require.main===module)Promise.resolve().then(()=>{const [mode,file,owner]=process.argv.slice(2);check(mode==='--watch','ARGUMENT_INVALID');const m=load(file);return watchRuntimeLease(m,owner,lease(m),{errorPrefix:'DOC132_RECEPTION_RUNTIME_'});}).catch(()=>{process.stderr.write('DOC132_RECEPTION_RUNTIME_REQUIRES_REVIEW\n');process.exitCode=2;});
module.exports={load,start,restore:file=>lease(load(file)).restore()};
