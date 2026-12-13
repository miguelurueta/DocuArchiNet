'use strict';
// Package-wide permanent deployment. Original bytes are forensic backups;
// an interrupted package mutation recovers only to the certified compatible set.
const fs=require('node:fs'),path=require('node:path');
const {sha,isAlive,copyWindowsAcl}=require('./laboratory-runtime-lease.cjs');
const {supports}=require('../../tests/support/doc133-retorno.cjs');
const ASSETS=Object.freeze(['bin/GestionDocumental-Docuarchi.net.dll','bin/GestionDocumental-Docuarchi.net.pdb','js/gestion/ImportacionCarpetas/ImportacionCarpetas.js','js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js','js/gestion/ImportacionCarpetas/ImportacionCarpetasVista.js','Gestion/WebFormProducionDocumental.aspx']);
const check=(v,c)=>{if(!v)throw Error('DOC133_DEPLOY_'+c);};
function createSession(m,{allowedRoot,acl=copyWindowsAcl,alive=isAlive,pid=process.pid,afterReplace=()=>{},now=Date.now}={}){
 const absolute=p=>path.resolve(p),inside=p=>p===allowedRoot||p.startsWith(allowedRoot+path.sep);
 check(allowedRoot===absolute(allowedRoot)&&m.runtimeRoot===absolute(m.runtimeRoot)&&m.directory===absolute(m.directory)&&inside(m.runtimeRoot)&&inside(m.directory)&&m.directory!==m.runtimeRoot&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&m.maximumSeconds===900&&m.entries.length===ASSETS.length,'SCOPE_INVALID');
 const journal=path.join(m.directory,'deployment-journal.json'),offline=path.join(m.runtimeRoot,'app_offline.htm'),body=Buffer.from('DOC133 main deployment '+m.windowId+'\r\n');
 const noLinks=file=>{check(inside(file),'PATH_INVALID');let p=file;for(;;){if(fs.existsSync(p))check(!fs.lstatSync(p).isSymbolicLink(),'REPARSE_PATH');if(p===allowedRoot)break;p=path.dirname(p);check(inside(p),'PATH_INVALID');}};
 noLinks(m.runtimeRoot);noLinks(m.directory);
 const digest=file=>sha(fs.readFileSync(file)),flush=file=>{const fd=fs.openSync(file,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}};
 for(const [i,e]of m.entries.entries()){
  check(e.asset===ASSETS[i]&&['originalSha256','candidateSha256','compatibleSha256'].every(k=>/^[a-f0-9]{64}$/.test(e[k])),'ASSET_INVALID');
  for(const [key,kind]of [['candidatePath','candidate'],['compatiblePath','compatible'],['fallbackPath','fallback'],['reserveFallbackPath','fallback-reserve'],['backupPath','backup'],['reserveBackupPath','backup-reserve']]){check(e[key]===path.join(m.directory,kind,e.asset),'ASSET_PATH_INVALID');noLinks(e[key]);}noLinks(path.join(m.runtimeRoot,e.asset));
 }
 const read=()=>{const j=JSON.parse(fs.readFileSync(journal,'utf8'));check(j.windowId===m.windowId,'JOURNAL_SCOPE_CHANGED');return j;};
 const lock=path.join(m.directory,'package.lock');
 const exclusive=fn=>{noLinks(lock);if(fs.existsSync(lock)){const previous=JSON.parse(fs.readFileSync(lock,'utf8'));check(previous.windowId===m.windowId&&Number.isSafeInteger(previous.pid),'LOCK_INVALID');check(!alive(previous.pid),'PACKAGE_BUSY');fs.unlinkSync(lock);}const fd=fs.openSync(lock,'wx');try{fs.writeFileSync(fd,JSON.stringify({windowId:m.windowId,pid}));fs.fsyncSync(fd);return fn();}finally{fs.closeSync(fd);const held=JSON.parse(fs.readFileSync(lock,'utf8'));check(held.windowId===m.windowId&&held.pid===pid,'LOCK_LOST');fs.unlinkSync(lock);}};
 const withinTime=()=>check(Number.isSafeInteger(read().startedMs)&&now()-read().startedMs<m.maximumSeconds*1000,'TIME_LIMIT');
 const save=(stage,extra={})=>{noLinks(journal);const old=fs.existsSync(journal)?read():{},data={...old,windowId:m.windowId,stage,updatedUtc:new Date().toISOString(),...extra},temp=journal+'.'+pid+'.tmp';check(!fs.existsSync(temp),'JOURNAL_TEMP_EXISTS');fs.writeFileSync(temp,JSON.stringify(data,null,2),{flag:'wx'});flush(temp);fs.renameSync(temp,journal);return data;};
 const complete=kind=>m.entries.every(e=>digest(path.join(m.runtimeRoot,e.asset))===e[kind]);
 const ownMaintenance=()=>{noLinks(offline);return fs.existsSync(offline)&&fs.readFileSync(offline).equals(body);};
 const beginMaintenance=()=>{noLinks(offline);if(fs.existsSync(offline))check(ownMaintenance(),'FOREIGN_MAINTENANCE');else{fs.writeFileSync(offline,body,{flag:'wx'});flush(offline);}};
 const endMaintenance=()=>{if(fs.existsSync(offline)){check(ownMaintenance(),'FOREIGN_MAINTENANCE');fs.unlinkSync(offline);}};
 const certified=()=>check(supports(m.readerProof,m.entries[0].candidatePath)&&supports(m.readerProof,m.entries[0].compatiblePath),'READER_NOT_CERTIFIED');
 const copyFresh=(source,target,expected)=>{noLinks(source);noLinks(target);check(!fs.existsSync(target)&&digest(source)===expected,'STAGING_CHANGED');fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);flush(target);check(digest(target)===expected,'STAGING_CHANGED');};
 const verifyFallbacks=()=>{const copies=m.entries.map(e=>{const valid=[e.fallbackPath,e.reserveFallbackPath].filter(f=>{noLinks(f);return fs.existsSync(f)&&digest(f)===e.compatibleSha256;});check(valid.length,'FALLBACK_CHANGED');return valid[0];});check(supports(m.readerProof,copies[0]),'FALLBACK_READER_NOT_CERTIFIED');return copies;};
 const replace=(e,source,expected)=>{
  const target=path.join(m.runtimeRoot,e.asset);noLinks(target);check([e.originalSha256,e.candidateSha256,e.compatibleSha256].includes(digest(target)),'EXTERNAL_CHANGE');check(ownMaintenance(),'MAINTENANCE_REQUIRED');
  const temp=path.join(path.dirname(target),'.doc133-'+m.windowId+'-'+pid+'.tmp');noLinks(temp);copyFresh(source,temp,expected);acl(target,temp);fs.renameSync(temp,target);check(digest(target)===expected,'REPLACE_UNCONFIRMED');
 };
 function stage(){
  check(!fs.existsSync(journal),'WINDOW_ALREADY_USED');certified();check(complete('originalSha256')&&!fs.existsSync(offline),'ORIGINAL_OR_MAINTENANCE_CHANGED');
  for(const e of m.entries){const target=path.join(m.runtimeRoot,e.asset);copyFresh(target,e.backupPath,e.originalSha256);copyFresh(target,e.reserveBackupPath,e.originalSha256);acl(target,e.backupPath);acl(target,e.reserveBackupPath);copyFresh(e.compatiblePath,e.fallbackPath,e.compatibleSha256);copyFresh(e.compatiblePath,e.reserveFallbackPath,e.compatibleSha256);check(digest(e.candidatePath)===e.candidateSha256,'CANDIDATE_CHANGED');}
  verifyFallbacks();return save('STAGED',{ownerPid:pid,maximumSeconds:m.maximumSeconds,startedMs:now()});
 }
 function arm(owner){const j=read();check(j.stage==='STAGED'&&j.ownerPid===Number(owner)&&Number.isSafeInteger(Number(owner))&&Number(owner)>0&&Number(owner)!==pid&&alive(Number(owner)),'OWNER_INVALID');verifyFallbacks();return save('GUARD_READY',{ownerPid:Number(owner),guardPid:pid});}
 function begin(){withinTime();const j=read();check(j.stage==='GUARD_READY'&&j.ownerPid===pid&&j.guardPid!==pid&&alive(j.guardPid),'GUARD_NOT_READY');check(complete('originalSha256'),'ORIGINAL_CHANGED');beginMaintenance();return save('MAINTENANCE');}
 function quiescent(proof){const j=read();check(j.ownerPid===pid&&j.stage==='MAINTENANCE'&&ownMaintenance()&&proof?.observations?.length===3&&proof.observations.every(x=>x===0)&&proof.application===m.application,'QUIESCENCE_NOT_PROVEN');return save('QUIESCENT',{quiescence:proof});}
 function apply(){withinTime();const j=read();check(j.ownerPid===pid&&j.guardPid!==pid&&j.stage==='QUIESCENT'&&ownMaintenance()&&alive(j.guardPid)&&complete('originalSha256'),'APPLY_NOT_READY');verifyFallbacks();save('COPYING');for(const [i,e]of m.entries.entries()){withinTime();check(alive(j.guardPid),'GUARD_LOST');replace(e,e.candidatePath,e.candidateSha256);afterReplace(i);}check(complete('candidateSha256'),'PACKAGE_INCOMPLETE');return save('COPIED');}
 function commit(){withinTime();const current=read();check(current.ownerPid===pid&&current.guardPid!==pid&&alive(current.guardPid)&&current.stage==='COPIED'&&ownMaintenance()&&complete('candidateSha256'),'COMMIT_NOT_READY');verifyFallbacks();const j=save('COMMITTED');endMaintenance();return j;}
 function recover(){
  const j=read();if(j.stage==='COMMITTED'){check(complete('candidateSha256'),'COMMITTED_PACKAGE_CHANGED');endMaintenance();return'COMMITTED';}
  if(j.stage==='RECOVERED_COMPATIBLE'){check(complete('compatibleSha256'),'RECOVERY_CHANGED');endMaintenance();return'RECOVERED_COMPATIBLE';}
  if(complete('originalSha256')&&!['COPYING','COPIED'].includes(j.stage)){endMaintenance();save('ABORTED_UNCHANGED');return'ABORTED_UNCHANGED';}
  for(const e of m.entries){noLinks(path.join(m.runtimeRoot,e.asset));check([e.originalSha256,e.candidateSha256,e.compatibleSha256].includes(digest(path.join(m.runtimeRoot,e.asset))),'EXTERNAL_CHANGE');}
  const copies=verifyFallbacks();beginMaintenance();save('RECOVERING_COMPATIBLE');for(const [i,e]of m.entries.entries())replace(e,copies[i],e.compatibleSha256);check(complete('compatibleSha256'),'RECOVERY_INCOMPLETE');save('RECOVERED_COMPATIBLE');endMaintenance();return'RECOVERED_COMPATIBLE';
 }
 return{stage:()=>exclusive(stage),arm:owner=>exclusive(()=>arm(owner)),begin:()=>exclusive(begin),quiescent:proof=>exclusive(()=>quiescent(proof)),apply:()=>exclusive(apply),commit:()=>exclusive(commit),recover:()=>exclusive(recover),read,complete,ownMaintenance};
}
async function watch(session,owner,{alive=isAlive,now=Date.now,delay=ms=>new Promise(r=>setTimeout(r,ms)),maximumSeconds=900}={}){
 session.arm(owner);for(;;){const j=session.read();if(['COMMITTED','RECOVERED_COMPATIBLE','ABORTED_UNCHANGED'].includes(j.stage)||!alive(Number(owner))||now()-j.startedMs>=maximumSeconds*1000){try{return session.recover();}catch(e){if(e.message!=='DOC133_DEPLOY_PACKAGE_BUSY')throw e;}}await delay(500);}
}
module.exports={ASSETS,createSession,watch};
