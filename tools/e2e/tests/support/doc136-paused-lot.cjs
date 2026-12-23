'use strict';
// Adapter for the paused manual lot. Session, HTTP and SQL belong to shared tools.
const crypto=require('node:crypto');
const check=(ok,code)=>{if(!ok)throw Error('DOC136_PAUSE_'+code);};
const json=value=>typeof value==='string'?JSON.parse(value):value;
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function validateScope(s){
 const keys=['version','ticket','windowId','baseUrl','actorRef','companyRef','levelRef','lotId','totalFiles','dllSha256','authorization','expiresUtc'];
 if(s?.version===2)keys.push('continuation');
 check(s&&Object.keys(s).length===keys.length&&Object.keys(s).every(k=>keys.includes(k)),'SCOPE_INVALID');
 check([1,2].includes(s.version)&&s.ticket==='DOC-136'&&/^[a-f0-9]{32}$/.test(s.windowId),'SCOPE_INVALID');
 if(s.version===2)check(s.continuation&&Object.keys(s.continuation).sort().join(',')==='evidenceSha256,windowId'&&s.continuation.windowId==='cbb3a2f74f54cec6f868478f4d4a134c'&&/^[a-f0-9]{64}$/.test(s.continuation.evidenceSha256),'CONTINUATION_INVALID');
 check(s.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&s.actorRef==='141'&&s.companyRef==='2'&&s.levelRef==='223'&&s.lotId==='87'&&s.totalFiles===1047,'SCOPE_CHANGED');
 check(/^[a-f0-9]{64}$/.test(s.dllSha256||''),'DLL_CHANGED');
 check(s.authorization==='USER_PAUSED_LOT87_FOR_QUERY_AND_RESUME_TEST'&&Number.isFinite(Date.parse(s.expiresUtc))&&Date.parse(s.expiresUtc)>Date.now(),'AUTHORIZATION_REQUIRED');
 return s;
}
function assertSnapshot(s,state,shot,paused){
 const c=json(shot.lot.contexto_doc);
 check(String(shot.lot.lote_id)===s.lotId&&c.UsuarioRef===s.actorRef&&c.AmbitoRef===s.companyRef&&c.NivelRef===s.levelRef,'LOT_OWNER_CHANGED');
 check(state.loteId===s.lotId&&state.nivelRef===s.levelRef&&Number(state.totalArchivos)===s.totalFiles&&String(state.revision)===String(shot.lot.revision)&&state.estado===shot.lot.estado,'LOT_CHANGED');
 check(shot.roots.length===1&&shot.files.length===s.totalFiles&&Number(shot.lot.total_archivos)===s.totalFiles,'RESOURCE_COUNT_CHANGED');
 check(shot.roots.every(r=>!r.intento_activo_id)&&shot.files.every(f=>!f.intento_activo_id&&!['EN_CURSO','INCIERTO'].includes(f.estado_efecto)),'RESOURCE_NOT_SETTLED');
 check(shot.attempts.every(a=>!['RESERVADO','EN_CURSO','INCIERTO'].includes(a.estado)),'ATTEMPT_NOT_SETTLED');
 if(paused)check(state.estado==='DETENIDO'&&String(shot.lot.detencion_solicitada)==='1'&&state.detencionSolicitada===true,'PAUSE_NOT_CONFIRMED');
 else check(!['DETENIDO','COMPLETADO','FALLIDO','PENDIENTE_VERIFICACION'].includes(state.estado)&&String(shot.lot.detencion_solicitada)==='0'&&state.detencionSolicitada===false,'RESUME_NOT_CONFIRMED');
 const saved=shot.files.filter(f=>f.estado_efecto==='COMPLETADO');
 check(saved.length>=6,'MANUAL_PROGRESS_NOT_FOUND');
 const ids=saved.map(f=>{const p=json(f.resultado_doc);check(p?.Estado==='CONFIRMADO'&&/^[1-9][0-9]*$/.test(p.DocumentoId),'DOCUMENT_PROOF_INVALID');return p.DocumentoId;});
 check(new Set(ids).size===ids.length,'DUPLICATE_DOCUMENT_PROOF');
 const roots=shot.roots.map(({estado,revision,...identity})=>identity);
 return{saved:saved.length,documentIdsSha256:digest(ids),resourcesSha256:digest({roots,files:shot.files,attempts:shot.attempts})};
}
function guardRequest(s,operation,payload,counters){
 check(['ConsultarLote','ConsultarRecursosLote','ReanudarLote','SolicitarDetencion'].includes(operation)&&payload?.loteId===s.lotId,'OPERATION_OUTSIDE_SCOPE');
 if(operation==='ConsultarRecursosLote')check(['RAICES','ARCHIVOS'].includes(payload.tipo),'RESOURCE_TYPE_INVALID');
 if(['ReanudarLote','SolicitarDetencion'].includes(operation)){
  check(s.version!==2||operation==='ReanudarLote','PAUSE_ALREADY_CONSUMED');
  check(Object.keys(payload).sort().join(',')==='loteId,revisionEsperada'&&Number.isInteger(payload.revisionEsperada)&&payload.revisionEsperada>0,'COMMAND_INVALID');
  check((counters[operation]||0)===0,'COMMAND_REPLAY_FORBIDDEN');counters[operation]=1;
 }
}
async function run({scope,driver,controls,onProgress=()=>{}}){
 const s=validateScope(scope),calls={},request=async(op,payload)=>{guardRequest(s,op,payload,calls);return driver.request(op,payload);};
 await driver.refreshToken();
 const first=await request('ConsultarLote',{loteId:s.lotId}),before=await controls.snapshot(s.lotId);
 const initialPause=first.estado==='DETENIDO'&&first.detencionSolicitada===true;
 if(s.version===2)check(initialPause&&Number(first.revision)===492,'CONTINUATION_STATE_CHANGED');
 const baseline=assertSnapshot(s,first,before,initialPause);
 onProgress({stage:'INITIAL_STATE_CONFIRMED',serverState:first.estado,serverPaused:initialPause,saved:baseline.saved,total:s.totalFiles});
 await driver.reopen(s.lotId);
 const reopened=await request('ConsultarLote',{loteId:s.lotId}),readAgain=await controls.snapshot(s.lotId);
 assertSnapshot(s,reopened,readAgain,initialPause);check(digest(readAgain)===digest(before),'READ_OR_REOPEN_MUTATED_LOT');
 // The successful response is deliberately withheld from the assertion path.
 // A subsequent durable read, rather than replay, establishes the outcome.
 const order=s.version===2?['ReanudarLote']:initialPause?['ReanudarLote','SolicitarDetencion']:['SolicitarDetencion','ReanudarLote'];
 const audit={ReanudarLote:['REANUDAR_LOTE','DETENCION_LEVANTADA'],SolicitarDetencion:['SOLICITAR_DETENCION','DETENCION_SOLICITADA']};
 let previous=reopened,previousShot=readAgain;
 for(const operation of order){
  await request(operation,{loteId:s.lotId,revisionEsperada:Number(previous.revision)});
  onProgress({stage:'CONTROL_SENT_RESPONSE_DISCARDED',operation});
  const observed=await request('ConsultarLote',{loteId:s.lotId}),shot=await controls.snapshot(s.lotId),proof=assertSnapshot(s,observed,shot,operation==='SolicitarDetencion');
  check(Number(observed.revision)>Number(previous.revision)&&(operation!=='ReanudarLote'||Number(observed.revision)===Number(previous.revision)+1)&&proof.resourcesSha256===baseline.resourcesSha256,'RESUME_RESOURCES_CHANGED');
  const added=shot.events.slice(previousShot.events.length),command=added.filter(e=>e.accion===audit[operation][0]&&e.codigo===audit[operation][1]);
  check(digest(shot.events.slice(0,previousShot.events.length))===digest(previousShot.events)&&command.length===1&&added.length>=1&&added.length<=(operation==='SolicitarDetencion'?2:1)&&added.every(e=>e===command[0]||operation==='SolicitarDetencion'&&e.accion==='CONSOLIDAR_ESTADO'&&e.codigo==='LOTE_DETENIDO'&&e.recurso_tipo==='LOTE'&&String(e.recurso_id)===s.lotId),'CONTROL_AUDIT_INVALID');
  previous=observed;previousShot=shot;
 }
 const after=previousShot;
 await driver.reopen(s.lotId);
 const finalState=await request('ConsultarLote',{loteId:s.lotId}),finalShot=await controls.snapshot(s.lotId);
 const finalPause=s.version===2?false:initialPause;
 assertSnapshot(s,finalState,finalShot,finalPause);check(digest(finalShot)===digest(after),'FINAL_REOPEN_MUTATED_LOT');
 return{status:'PASS_PAUSED_LOT_CONTROL',windowId:s.windowId,lotId:s.lotId,levelRef:s.levelRef,totalFiles:s.totalFiles,savedDocuments:baseline.saved,initialServerPaused:initialPause,finalServerPaused:finalPause,finalState:finalState.estado,operationOrder:order,resumeRequests:1,pauseRequests:s.version===2?0:1,continuationOf:s.version===2?s.continuation.windowId:null,newStorageRequests:0,newUploads:0,documentIdsUnchanged:true,resourcesUnchanged:true,readAndReopenUnchanged:true,discardedResponseResolvedByRead:true,newAuditEvents:after.events.length-before.events.length,documentIdsSha256:baseline.documentIdsSha256,limitations:['NO_DOCUMENT_WRITER_EXECUTED','ACK_DISCARDED_BY_ADAPTER_NOT_NETWORK_FAILURE','SEVEN_PHASE_RECOVERY_E2E_NOT_COMPLETED']};
}
module.exports={validateScope,assertSnapshot,guardRequest,run};
