'use strict';
const fs=require('node:fs');
const {sha}=require('../../scripts/support/laboratory-runtime-lease.cjs');
const PROTOCOLS=Object.freeze(['RECUPERAR_PREPARADO_V1','CONSOLIDAR_CAUSAS_V1']);
const check=(v,c)=>{if(!v)throw Error('DOC133_RETURN_'+c);};
function supports(proof,dll){
 check(proof&&Object.keys(proof).length===4&&['version','issueKey','kind','packages'].every(k=>Object.hasOwn(proof,k))&&proof.version===1&&proof.issueKey==='DOC-133'&&proof.kind==='READERS_VERIFIED','PROOF_INVALID');
 check(Array.isArray(proof.packages)&&proof.packages.length>=1&&proof.packages.length<=2,'PROOF_INVALID');
 for(const p of proof.packages)check(p&&Object.keys(p).length===3&&/^[a-f0-9]{64}$/.test(p.dllSha256||'')&&p.preparedReader===true&&p.causalReader===true,'PROOF_INVALID');
 return proof.packages.some(p=>p.dllSha256===sha(fs.readFileSync(dll)));
}
// El llamador declara protocolos observados O posibles antes de enviar un efecto.
// Ante lectura desconocida, jamás autoriza restaurar un lector anterior.
function restoreCompatible(lease,proof,protocols){
 check(Array.isArray(protocols)&&protocols.every(p=>PROTOCOLS.includes(p)),'DURABLE_STATE_UNKNOWN');
 if(protocols.length){
  check(typeof lease?.restorationInfo==='function','UNBOUND_LEASE');const info=lease.restorationInfo();
  const valid=[info.backupPath,info.reserveBackupPath].filter(file=>fs.existsSync(file)&&sha(fs.readFileSync(file))===info.originalSha256);
  check(valid.length>0&&valid.every(file=>supports(proof,file)),'INCOMPATIBLE_READER');
 }
 return lease.restore();
}
function withCompatibleReturn(lease,proof,readProtocols){
 check(typeof readProtocols==='function','DURABLE_STATE_UNKNOWN');
 return Object.freeze({...lease,restore:()=>restoreCompatible(lease,proof,readProtocols())});
}
module.exports={PROTOCOLS,supports,restoreCompatible,withCompatibleReturn};
