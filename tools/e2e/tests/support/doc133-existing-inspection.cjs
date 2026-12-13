'use strict';
// SQL-only inventory. It never grants closure eligibility or clears a cause.
const check=(v,c)=>{if(!v)throw Error('DOC133_INSPECT_'+c);};
const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&BigInt(x)<=4294967295n;
const parse=x=>{try{return typeof x==='string'?JSON.parse(x):x;}catch{return null;}};
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
async function identifyContext({query,loteId}){
 check(id(loteId),'SCOPE_INVALID');const lot=one(await query('RA','SELECT lote_id,solicitante_ref,ambito_ref,nivel_ref,contexto_doc FROM ra_integracion_lote WHERE lote_id=? LIMIT 2',[loteId])),context=parse(lot.contexto_doc);
 check(String(lot.lote_id)===loteId,'LOT_CHANGED');
 const reference=value=>value!=null&&id(String(value))?String(value):null;
 const columns={actorRef:reference(lot.solicitante_ref),ambitoRef:reference(lot.ambito_ref),nivelRef:reference(lot.nivel_ref)},document={actorRef:reference(context?.UsuarioRef),ambitoRef:reference(context?.AmbitoRef),nivelRef:reference(context?.NivelRef)};
 const mismatches=Object.keys(columns).filter(key=>!columns[key]||!document[key]||columns[key]!==document[key]);
 return{status:mismatches.length?'CONTEXT_INCONSISTENT':'CONTEXT_IDENTIFIED',loteId,columnReferences:columns,documentReferences:document,mismatches,scopeAuthorized:false,closureAuthorized:false,select:1,http:0,applicationSessions:0,mutations:0};
}
async function inspect({query,scope:s}){
 check(['loteId','raizId','archivoId','actorRef','ambitoRef','nivelRef'].every(k=>id(s[k])),'SCOPE_INVALID');
 const lot=one(await query('RA','SELECT lote_id,plan_id,solicitante_ref,ambito_ref,nivel_ref,contexto_doc,estado,revision,detencion_solicitada FROM ra_integracion_lote WHERE lote_id=? LIMIT 2',[s.loteId])),context=parse(lot.contexto_doc);
 check(String(lot.solicitante_ref)===s.actorRef&&String(lot.ambito_ref)===s.ambitoRef&&String(lot.nivel_ref)===s.nivelRef&&context?.UsuarioRef===s.actorRef&&context?.AmbitoRef===s.ambitoRef&&context?.NivelRef===s.nivelRef,'OWNER_CHANGED');
 const root=one(await query('RA','SELECT raiz_id,lote_id,estado,revision,identidad_expediente_doc,intento_activo_id FROM ra_integracion_raiz WHERE lote_id=? AND raiz_id=? LIMIT 2',[s.loteId,s.raizId]));
 const file=one(await query('RA','SELECT archivo_id,raiz_id,estado_recepcion,estado_efecto,revision,intento_activo_id,resultado_doc FROM ra_integracion_archivo WHERE raiz_id=? AND archivo_id=? LIMIT 2',[s.raizId,s.archivoId]));
 const attemptRows=await query('RA',"SELECT intento_id,raiz_id,archivo_id,fase,estado,evidencia_doc,fin_utc FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND archivo_id=? AND fase='ALMACENAR' ORDER BY intento_id DESC LIMIT 2",[s.loteId,s.raizId,s.archivoId]);
 const current=file.intento_activo_id==null?null:attemptRows.find(a=>String(a.intento_id)===String(file.intento_activo_id));check(file.intento_activo_id==null||current,'ACTIVE_ATTEMPT_NOT_LOADED');
 const attempt=current||attemptRows[0],evidence=attempt&&parse(attempt.evidencia_doc),identity=parse(root.identidad_expediente_doc),result=parse(file.resultado_doc);
 const journal=attempt?await query('RA','SELECT evento_id,intento_id,accion,codigo,detalle_doc FROM ra_integracion_evento WHERE lote_id=? AND intento_id=? ORDER BY evento_id LIMIT 17',[s.loteId,String(attempt.intento_id)]):[];
 const markers=await query('RA',"SELECT evento_id,intento_id,accion,codigo,actor_ref,detalle_doc FROM ra_integracion_evento WHERE lote_id=? AND recurso_tipo='RAIZ' AND recurso_id=? AND accion IN ('CONSOLIDAR_ESTADO','CONSOLIDAR_CAUSAS_V1') ORDER BY evento_id DESC LIMIT 1",[s.loteId,s.raizId]);
 const firstUnknown=await query('RA',"SELECT evento_id,intento_id,accion,codigo FROM ra_integracion_evento WHERE lote_id=? AND recurso_tipo='RAIZ' AND recurso_id=? AND codigo='RAIZ_INCIERTO' ORDER BY evento_id LIMIT 1",[s.loteId,s.raizId]);
 const unresolved=await query('RA',"SELECT intento_id,raiz_id,archivo_id,fase,estado FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND estado IN ('RESERVADO','EN_CURSO','INCIERTO') ORDER BY intento_id LIMIT 129",[s.loteId,s.raizId]);
 const blockedFiles=await query('RA',"SELECT archivo_id,estado_recepcion,estado_efecto,intento_activo_id FROM ra_integracion_archivo WHERE raiz_id=? AND (intento_activo_id IS NOT NULL OR estado_efecto IN ('EN_CURSO','INCIERTO') OR estado_recepcion IN ('RECIBIENDO','INCIERTO')) ORDER BY archivo_id LIMIT 129",[s.raizId]);
 const uncertainRoots=await query('RA',"SELECT raiz_id,estado,intento_activo_id FROM ra_integracion_raiz WHERE lote_id=? AND estado='INCIERTO' ORDER BY raiz_id LIMIT 129",[s.loteId]);
 const creation=await query('RA',"SELECT intento_id,evidencia_doc,fin_utc FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND fase='CREAR_EXPEDIENTE' AND estado='CONFIRMADO' ORDER BY intento_id LIMIT 2",[s.loteId,s.raizId]);
 const created=creation.length===1&&parse(creation[0].evidencia_doc),marker=markers[0],causal=marker?.accion==='CONSOLIDAR_CAUSAS_V1'&&parse(marker.detalle_doc),causes=causal&&Array.isArray(causal.Causas)?causal.Causas:[];
 const complete=journal.length<=16&&unresolved.length<=128&&blockedFiles.length<=128&&uncertainRoots.length<=128&&causes.length<=128;
 const protocol=evidence?.Fase&&['PREPARADO','AUTORIZADO','RETORNO_OBSERVADO'].includes(evidence.Fase)?evidence.Fase:'UNKNOWN';
 return{status:complete?'READ_COMPLETE_ELIGIBILITY_PENDING':'READ_LIMIT_REACHED',scope:s,lot:{id:s.loteId,estado:lot.estado,revision:Number(lot.revision),pausa:String(lot.detencion_solicitada)==='1'},root:{id:s.raizId,estado:root.estado,revision:Number(root.revision),expedienteId:identity?.ExpedienteId||null,relacionId:identity?.RelacionNivelId||null},file:{id:s.archivoId,recepcion:file.estado_recepcion,estado:file.estado_efecto,revision:Number(file.revision),activeAttempt:file.intento_activo_id==null?null:String(file.intento_activo_id),documentoId:result?.DocumentoId||null,inventarioId:result?.InventarioId||null},attempt:attempt?{id:String(attempt.intento_id),estado:attempt.estado,finished:attempt.fin_utc!=null,observedPhase:protocol}:null,
  journal:journal.slice(0,16).map(e=>({id:String(e.evento_id),accion:e.accion,codigo:e.codigo})),creation:{confirmed:!!(created&&creation[0].fin_utc&&created.Codigo==='EXPEDIENTE_CONFIRMADO'&&created.Expediente?.ExpedienteId===identity?.ExpedienteId&&created.Expediente?.RelacionNivelId===identity?.RelacionNivelId)},
  rootCause:{status:root.estado!=='INCIERTO'?'NOT_CURRENTLY_UNCERTAIN':!causal?'UNKNOWN_LEGACY_OR_MISSING':'STRUCTURE_READ_NOT_REVALIDATED',latestEvent:marker?String(marker.evento_id):null,latestAction:marker?.accion||null,firstUncertaintyEvent:firstUnknown[0]?String(firstUnknown[0].evento_id):null,predatesCurrentJournal:!!(firstUnknown[0]&&journal[0]&&BigInt(firstUnknown[0].evento_id)<BigInt(journal[0].evento_id)),referencedAttemptIds:causes.slice(0,128).map(c=>c.IntentoId).filter(id)},
  unresolvedAttempts:unresolved.slice(0,128).map(a=>({id:String(a.intento_id),archivoId:a.archivo_id==null?null:String(a.archivo_id),fase:a.fase,estado:a.estado})),blockedFiles:blockedFiles.slice(0,128).map(f=>({id:String(f.archivo_id),recepcion:f.estado_recepcion,estado:f.estado_efecto,activeAttempt:f.intento_activo_id==null?null:String(f.intento_activo_id)})),uncertainRootIds:uncertainRoots.slice(0,128).map(r=>String(r.raiz_id)),boundedInventoryComplete:complete,closureAuthorized:false,closureEligibility:'UNPROVEN_RUNTIME_GUARDS_REQUIRED',mutations:0,http:0,applicationSessions:0};
}
module.exports={inspect,identifyContext};
