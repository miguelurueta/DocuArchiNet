'use strict';
// Consulta autenticada sin recorrer el historial cerrado ni certificar hermanos físicos.
const crypto=require('node:crypto'),inventory=require('./doc133-existing-inspection.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_PREPARED_'+code);};
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const optionalId=v=>v===null||id(v),revision=v=>Number.isInteger(v)&&v>0&&v<=4294967295;
const boolean=v=>typeof v==='boolean',oneOf=(...values)=>v=>values.includes(v);
const effect=oneOf('NO_INICIADO','RESERVADO','EN_CURSO','INCIERTO','CONFIRMADO','RECHAZADO','COMPLETADO','PARCIAL','OMITIDO');
const reception=oneOf('NO_INICIADO','PENDIENTE','RECIBIENDO','RECIBIDO','INCIERTO','RECHAZADO');
const schema={
 lot:{id,estado:oneOf('EN_CURSO','PENDIENTE_VERIFICACION','COMPLETADO','PARCIAL','RECHAZADO','CANCELADO'),revision,pausa:boolean},
 root:{id,estado:oneOf('NO_INICIADO','PENDIENTE','RESERVADO','EN_CURSO','INCIERTO','EXPEDIENTE_CONFIRMADO','COMPLETADA','PARCIAL','RECHAZADA'),revision,expedienteId:optionalId,relacionId:optionalId},
 file:{id,recepcion:reception,estado:effect,revision,activeAttempt:optionalId,documentoId:optionalId,inventarioId:optionalId},
 attempt:{id,estado:effect,finished:boolean,observedPhase:oneOf('PREPARADO','AUTORIZADO','RETORNO_OBSERVADO','UNKNOWN')},
 creation:{confirmed:boolean},
 rootCause:{status:oneOf('NOT_CURRENTLY_UNCERTAIN','UNKNOWN_LEGACY_OR_MISSING','STRUCTURE_READ_NOT_REVALIDATED'),latestEvent:optionalId,latestAction:oneOf(null,'CONSOLIDAR_ESTADO','CONSOLIDAR_CAUSAS_V1'),firstUncertaintyEvent:optionalId,predatesCurrentJournal:boolean,referencedAttemptIds:[id,128]},
 unresolvedAttempts:[{id,archivoId:optionalId,fase:oneOf('CREAR_EXPEDIENTE','ALMACENAR','MATERIALIZAR_VALORES'),estado:oneOf('RESERVADO','EN_CURSO','INCIERTO')},128],
 blockedFiles:[{id,recepcion:reception,estado:effect,activeAttempt:optionalId},128],
 uncertainRootIds:[id,128],targetJournalSha256:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),controlSha256:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
};
function closed(value,shape){
 if(typeof shape==='function'){check(shape(value),'FOCAL_REPORT_INVALID');return value;}
 if(Array.isArray(shape)){check(Array.isArray(value)&&value.length<=shape[1],'FOCAL_REPORT_INVALID');return value.map(v=>closed(v,shape[0]));}
 const keys=Object.keys(shape);check(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&Object.keys(value).every(k=>keys.includes(k)),'FOCAL_REPORT_INVALID');
 return Object.fromEntries(keys.map(k=>[k,closed(value[k],shape[k])]));
}
function safeEvidence(value,m){
 const e=closed(value,schema);
 check(e.lot.id===m.loteId&&e.root.id===m.raizId&&e.file.id===m.archivoId&&e.attempt.id===m.intentoId&&e.lot.revision===m.revisionLoteEsperada&&e.file.revision===m.revisionArchivoEsperada,'TARGET_CHANGED');
 return e;
}
function createControls(query,m){
 check(m.version===2&&m.action==='INSPECT'&&m.inspectionMode==='FOCAL','FOCAL_SCOPE_REQUIRED');
 return{snapshot:async()=>{
  const scope=Object.fromEntries(['loteId','raizId','archivoId','actorRef','ambitoRef','nivelRef'].map(k=>[k,m[k]]));
  const sha=crypto.createHash('sha256');
  const r=await inventory.inspect({query:async(origin,sql,args)=>{check(origin==='RA'&&/^SELECT\b/.test(sql)&&!/;|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE)\b/i.test(sql),'SELECT_REQUIRED');const rows=await query(origin,sql,args);sha.update(JSON.stringify(rows)+'\n');return rows;},scope});
  check(r.status==='READ_COMPLETE_ELIGIBILITY_PENDING'&&r.boundedInventoryComplete===true,'FOCAL_READ_LIMIT');
  check(r.attempt?.id===m.intentoId&&r.file.activeAttempt===m.intentoId&&r.file.recepcion==='RECIBIDO'&&r.file.estado==='EN_CURSO'&&r.attempt.estado==='EN_CURSO'&&!r.attempt.finished&&r.creation.confirmed===true,'TARGET_CHANGED');
  return safeEvidence({...Object.fromEntries(Object.keys(schema).filter(k=>!['targetJournalSha256','controlSha256'].includes(k)).map(k=>[k,r[k]])),targetJournalSha256:hash(r.journal),controlSha256:sha.digest('hex')},m);
 }};
}
async function runWindow({driver,controls,manifest:m,validateEligibility}){
 check(m.version===2&&m.action==='INSPECT'&&m.inspectionMode==='FOCAL','FOCAL_SCOPE_REQUIRED');
 const before=await controls.snapshot();
 const request=Object.fromEntries(['loteId','intentoId','revisionLoteEsperada','revisionArchivoEsperada'].map(k=>[k,m[k]]));
 const eligibility=validateEligibility(await driver.request('ConsultarRecuperacionDocumentoV2',request),m);
 const after=await controls.snapshot();check(hash(before)===hash(after),'READ_CHANGED_STATE');
 return{status:'PASS',windowId:m.windowId,action:'INSPECT',loteId:m.loteId,archivoId:m.archivoId,intentoId:m.intentoId,closures:0,newDocuments:0,newReceipts:0,pausePreserved:true,verificationScope:'FOCAL_STATE_AND_CAUSES',focalStateUnchanged:true,protectedHistoryVerified:false,siblingsVerified:false,evidence:after,eligibility};
}
module.exports={createControls,runWindow,safeEvidence};
