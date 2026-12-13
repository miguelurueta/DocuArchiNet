'use strict';
// Ventana EXISTING_PREPARED del ejecutor DOC111. No produce lotes ni recepciones.
const crypto=require('node:crypto');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_PREPARED_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const revision=v=>Number.isInteger(v)&&v>0&&v<=4294967295;
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
function validateWindow(m,p){
 const fields=['version','issueKey','kind','windowId','action','actorRef','ambitoRef','nivelRef','loteId','raizId','archivoId','intentoId','revisionLoteEsperada','revisionArchivoEsperada','dllSha256','maximumPages'];
 if(m?.version===2)fields.push('inspectionMode');
 if(m?.version===3)fields.push('historyPageRows');
 check(m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===fields.length&&Object.keys(m).every(k=>fields.includes(k)),'WINDOW_INVALID');
 check([1,2,3].includes(m.version)&&m.issueKey==='DOC-133'&&m.kind==='EXISTING_PREPARED'&&['INSPECT','CLOSE'].includes(m.action)&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&/^[a-f0-9]{64}$/.test(m.dllSha256||''),'WINDOW_INVALID');
 check(m.version!==2||(m.action==='INSPECT'&&m.inspectionMode==='FOCAL'),'WINDOW_INVALID');
 check(m.version!==3||(m.action==='CLOSE'&&m.historyPageRows===500),'WINDOW_INVALID');
 check(['actorRef','ambitoRef','nivelRef','loteId','raizId','archivoId','intentoId'].every(k=>id(m[k]))&&['revisionLoteEsperada','revisionArchivoEsperada'].every(k=>revision(m[k]))&&Number.isInteger(m.maximumPages)&&m.maximumPages>=1&&m.maximumPages<=(m.version===3?80:50),'WINDOW_INVALID');
 check(p&&m.nivelRef===p.nivelRef&&['LOTE','EXPEDIENTE'].includes(p.mode),'DESTINATION_CHANGED');
 return Object.freeze({...m});
}
function assertAuthorization(a,p){
 const m=validateWindow(a?.preparedWindow,p);
 check(['environment','account','select'].every(k=>a[k]===true)&&a.discardable===false&&a.existingPrepared===m.windowId&&a.effects===(m.action==='CLOSE'),'AUTHORIZATION_REQUIRED');
 for(const key of ['diagnosticWindow','nameCorrection','listingWindow','egresosWindow','receptionWindow','indicesCorrection'])check(a[key]===undefined,'AMBIGUOUS_WINDOW');
 return m;
}
function assertScope(a,p,operation,request){
 const m=assertAuthorization(a,p);check(request&&request.loteId===m.loteId,'SCOPE_REQUIRED');
 const allowed=m.version===2?['ConsultarRecuperacionDocumentoV2']:m.version===3?['ConsultarRecuperacionDocumentoV2','RecuperarDocumentoV2']:['ConsultarLote','ConsultarRecursosLote','ConsultarRecuperacionDocumentoV2',...(m.action==='CLOSE'?['RecuperarDocumentoV2']:[])];check(allowed.includes(operation),'SCOPE_REQUIRED');
 if(operation==='ConsultarLote')check(Object.keys(request).length===1,'SCOPE_REQUIRED');
 else if(operation==='ConsultarRecursosLote')check(Object.keys(request).every(k=>['loteId','tipo','pagina','tamanoPagina'].includes(k))&&['RAICES','ARCHIVOS'].includes(request.tipo)&&Number.isInteger(request.pagina)&&request.pagina>=1&&request.pagina<=m.maximumPages&&Number.isInteger(request.tamanoPagina)&&request.tamanoPagina>=1&&request.tamanoPagina<=100,'PAGE_BUDGET');
 else check(Object.keys(request).length===4&&Object.keys(request).every(k=>['loteId','intentoId','revisionLoteEsperada','revisionArchivoEsperada'].includes(k))&&request.intentoId===m.intentoId&&request.revisionLoteEsperada===m.revisionLoteEsperada&&request.revisionArchivoEsperada===m.revisionArchivoEsperada,'SCOPE_REQUIRED');
}
async function consumeWindow(m,p,store=require('../../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore()){
 validateWindow(m,p);const lease=await store.acquire({contractId:'doc133-prepared-window',scope:'local',role:'existing-file',resourceKey:m.windowId,generation:m.windowId});
 await store.consume(lease,m.windowId);
}
// Cursores por PK; presupuesto explícito compartido por todas las tablas.
// Sólo se conservan hashes, nunca filas documentales ni un dump de la historia.
function createControls(query,m,p){
 validateWindow(m,p);if(m.version===2)return require('./doc133-focal-inspection.cjs').createControls(query,m);let used=0;
 const rows=async(origin,sql,args)=>{check(['RA','DA'].includes(origin)&&/^SELECT\b/.test(sql)&&!/;|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE)\b/i.test(sql),'SELECT_REQUIRED');return query(origin,sql,args);};
 async function digest(origin,table,key,where,args){
  check(/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(table)&&/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(key),'PHYSICAL_IDENTIFIER_INVALID');
  const sha=crypto.createHash('sha256'),pageRows=m.version===3?m.historyPageRows:100;let cursor='0',count=0;
  for(;;){check(++used<=m.maximumPages,'HISTORY_BUDGET');const page=await rows(origin,'SELECT * FROM `'+table+'` WHERE '+where+' AND `'+key+'`>? ORDER BY `'+key+'` LIMIT '+(pageRows+1),[...args,cursor]);
   check(Array.isArray(page)&&page.length<=pageRows+1,'PAGE_INVALID');const selected=page.slice(0,pageRows);
   for(const row of selected){const next=String(row[key]);check(id(next)&&BigInt(next)>BigInt(cursor),'CURSOR_INVALID');cursor=next;sha.update(JSON.stringify(row)+'\n');count++;}
   if(page.length<=pageRows)return {count,sha256:sha.digest('hex')};
  }
 }
 async function snapshot(){
  used=0;
  const lot=one(await rows('RA','SELECT lote_id,plan_id,solicitante_ref,ambito_ref,nivel_ref,config_doc,contexto_doc,estado,revision,detencion_solicitada FROM ra_integracion_lote WHERE lote_id=? LIMIT 2',[m.loteId]));
  check(String(lot.solicitante_ref)===m.actorRef&&String(lot.ambito_ref)===m.ambitoRef&&String(lot.nivel_ref)===m.nivelRef,'OWNER_CHANGED');
  const root=one(await rows('RA','SELECT * FROM ra_integracion_raiz WHERE lote_id=? AND raiz_id=? LIMIT 2',[m.loteId,m.raizId]));
  const file=one(await rows('RA','SELECT * FROM ra_integracion_archivo WHERE raiz_id=? AND archivo_id=? LIMIT 2',[m.raizId,m.archivoId]));
  const attempt=one(await rows('RA','SELECT * FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND archivo_id=? AND intento_id=? LIMIT 2',[m.loteId,m.raizId,m.archivoId,m.intentoId]));
  const journal=await rows('RA','SELECT evento_id,accion,codigo,detalle_doc FROM ra_integracion_evento WHERE lote_id=? AND intento_id=? ORDER BY evento_id LIMIT 7',[m.loteId,m.intentoId]);
  check(Array.isArray(journal)&&journal.length<=6,'TARGET_JOURNAL_BUDGET');
  const creation=await rows('RA',"SELECT intento_id,evidencia_doc,fin_utc FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND fase='CREAR_EXPEDIENTE' AND estado='CONFIRMADO' LIMIT 2",[m.loteId,m.raizId]);
  const proof=one(creation);check(proof.fin_utc!=null,'CREATION_NOT_PROVEN');
  const parse=value=>{try{return typeof value==='string'?JSON.parse(value):value;}catch{check(false,'EVIDENCE_INVALID');}};
  const identity=parse(root.identidad_expediente_doc),created=parse(proof.evidencia_doc),config=parse(lot.config_doc)?.Configuracion;
  check(id(identity?.ExpedienteId)&&id(identity?.RelacionNivelId)&&identity.OrigenLogico==='RA'&&identity.NivelRef===m.nivelRef&&created?.Codigo==='EXPEDIENTE_CONFIRMADO'&&hash(created.Expediente)===hash(identity)&&created.Creacion?.IntentoId===String(proof.intento_id)&&config?.OrigenGabinete==='DA','CREATION_NOT_PROVEN');
  const cabinet=one(await rows('DA','SELECT NOMBRE FROM system1 WHERE id_gabinete=? LIMIT 2',[config.GabineteId]));
  const protectedRows={};
  protectedRows.files=await digest('RA','ra_integracion_archivo','archivo_id','raiz_id IN (SELECT raiz_id FROM ra_integracion_raiz WHERE lote_id=?) AND archivo_id<>?',[m.loteId,m.archivoId]);
  protectedRows.attempts=await digest('RA','ra_integracion_intento','intento_id','lote_id=? AND intento_id<>?',[m.loteId,m.intentoId]);
  protectedRows.events=await digest('RA','ra_integracion_evento','evento_id','lote_id=? AND (intento_id IS NOT NULL AND intento_id<>?)',[m.loteId,m.intentoId]);
  protectedRows.documents=await digest('DA',cabinet.NOMBRE,'ID','ID_EXPEDIENTE=?',[identity.ExpedienteId]);
  protectedRows.inventory=await digest('RA','registro_producion_documental','ID_REGISTRO_PRODUCION_DOCUMENTAL','EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=?',[identity.ExpedienteId]);
  // El índice tiene PK propia: leerla del esquema, sin suponer su nombre.
  const pk=one(await rows('RA',"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='ra_cert_indice_expediente' AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX LIMIT 2",[]));
  protectedRows.indices=await digest('RA','ra_cert_indice_expediente',pk.COLUMN_NAME,'expediente_archivo_ID_EXPEDIENTE=?',[identity.ExpedienteId]);
  const counts=one(await rows('RA','SELECT (SELECT COUNT(*) FROM ra_integracion_plan WHERE usuario_ref=? AND ambito_ref=?) AS planes,(SELECT COUNT(*) FROM ra_integracion_lote WHERE solicitante_ref=? AND ambito_ref=?) AS lotes,(SELECT COUNT(*) FROM expediente_archivo WHERE ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?) AS expedientes',[m.actorRef,m.ambitoRef,m.actorRef,m.ambitoRef,m.actorRef,m.ambitoRef]));
  const immutable=(value,mutable)=>Object.fromEntries(Object.entries(value).filter(([k])=>!mutable.includes(k)));
  const invariant=hash({file:immutable(file,['estado_efecto','resultado_doc','intento_activo_id','revision','actualizado_utc']),attempt:immutable(attempt,['estado','evidencia_doc','fin_utc','ultimo_contacto_utc']),root:immutable(root,['estado','revision','actualizado_utc'])});
  return {lot,root,file,attempt,journal,identity,protectedHash:hash({protectedRows,counts,identity,invariant,plan:lot.plan_id,config:lot.config_doc,context:lot.contexto_doc}),pages:used};
 }
 return {snapshot};
}
// Proyección cerrada del DTO de consulta; sólo IDs, revisiones y códigos públicos.
// PREPARADO_CANDIDATO es indicativo: las guardas físicas se adquieren al cerrar.
function eligibility(value,m){
 const fields=['loteId','raizId','archivoId','intentoId','revisionLote','revisionArchivo','faseObservada','creacionConfirmada','cierreDisponible','motivo'];
 const phases=['PREPARADO','AUTORIZADO','RETORNO_OBSERVADO','RESULTADO','DESCONOCIDA'];
 const reasons=['PREPARADO_CANDIDATO','INTENTO_CERRADO','EVIDENCIA_INSUFICIENTE','INVOCACION_AUTORIZADA_SIN_RETORNO','OPERACION_ACTIVA','REVISION_DESACTUALIZADA','CAPACIDAD_NO_DISPONIBLE'];
 check(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&Object.keys(value).every(k=>fields.includes(k)),'QUERY_INVALID');
 check(['loteId','raizId','archivoId','intentoId'].every(k=>value[k]===m[k])&&value.revisionLote===m.revisionLoteEsperada&&value.revisionArchivo===m.revisionArchivoEsperada&&typeof value.creacionConfirmada==='boolean'&&typeof value.cierreDisponible==='boolean'&&phases.includes(value.faseObservada)&&reasons.includes(value.motivo),'QUERY_INVALID');
 check(!value.cierreDisponible||(value.faseObservada==='PREPARADO'&&value.creacionConfirmada&&value.motivo==='PREPARADO_CANDIDATO'),'QUERY_INVALID');
 check((value.cierreDisponible||value.motivo!=='PREPARADO_CANDIDATO')&&(value.motivo!=='INTENTO_CERRADO'||value.faseObservada==='RESULTADO')&&(value.motivo!=='INVOCACION_AUTORIZADA_SIN_RETORNO'||value.faseObservada==='AUTORIZADO'),'QUERY_INVALID');
 return Object.fromEntries(fields.map(k=>[k,value[k]]));
}
function closurePostflight(value,m){
 const fields=['revisionLote','revisionArchivo','estadoLote','estadoRaiz','estadoArchivo','estadoIntento','intentoActivo','pausa'];
 check(value&&typeof value==='object'&&Object.keys(value).length===fields.length&&Object.keys(value).every(k=>fields.includes(k))&&revision(value.revisionLote)&&value.revisionLote>m.revisionLoteEsperada&&revision(value.revisionArchivo)&&value.revisionArchivo===m.revisionArchivoEsperada+1&&['EN_CURSO','PENDIENTE_VERIFICACION','PARCIAL','COMPLETADO'].includes(value.estadoLote)&&['INCIERTO','EXPEDIENTE_CONFIRMADO','PARCIAL','COMPLETADA'].includes(value.estadoRaiz)&&value.estadoArchivo==='NO_INICIADO'&&value.estadoIntento==='RECHAZADO'&&value.intentoActivo===null&&value.pausa===true,'CLOSURE_POSTFLIGHT_FAILED');
 return Object.fromEntries(fields.map(k=>[k,value[k]]));
}
async function runWindow({driver,controls,manifest:m,profile:p,authorization:a}){
 assertAuthorization(a,p);if(m.version===2)return require('./doc133-focal-inspection.cjs').runWindow({driver,controls,manifest:m,validateEligibility:eligibility});const before=await controls.snapshot();
 if(m.version===3)check(String(before.lot.detencion_solicitada)==='1','PAUSE_REQUIRED');
 const active=String(before.file.intento_activo_id)===m.intentoId&&before.file.estado_efecto==='EN_CURSO'&&before.attempt.estado==='EN_CURSO';
 const historical=m.action==='INSPECT'&&before.attempt.estado==='RECHAZADO'&&before.attempt.fin_utc!=null;
 check(Number(before.lot.revision)===m.revisionLoteEsperada&&Number(before.file.revision)===m.revisionArchivoEsperada&&before.file.estado_recepcion==='RECIBIDO'&&(active||historical)&&before.attempt.fase==='ALMACENAR','TARGET_CHANGED');
 const request=Object.fromEntries(['loteId','intentoId','revisionLoteEsperada','revisionArchivoEsperada'].map(k=>[k,m[k]]));
 const candidate=eligibility(await driver.request('ConsultarRecuperacionDocumentoV2',request),m);
 if(m.action==='CLOSE'){
  check(candidate.cierreDisponible===true&&candidate.creacionConfirmada===true&&candidate.faseObservada==='PREPARADO'&&candidate.motivo==='PREPARADO_CANDIDATO','NOT_ELIGIBLE');
  const result=await driver.request('RecuperarDocumentoV2',request);
  check(result?.cierreSinInvocacion===true&&result.documentoConfirmado===false&&result.documentoId===null&&result.inventarioId===null&&result.estado==='RECHAZADO'&&result.codigo==='EJECUCION_CERRADA_SIN_INVOCACION','CLOSURE_NOT_CONFIRMED');
 }
 const after=await controls.snapshot();check(before.protectedHash===after.protectedHash,'SIBLING_OR_BUSINESS_CHANGED');
 if(m.action==='INSPECT')check(hash(before)===hash(after),'READ_CHANGED_STATE');
 else {
  check(after.lot.detencion_solicitada===before.lot.detencion_solicitada&&after.file.estado_efecto==='NO_INICIADO'&&after.file.intento_activo_id==null&&after.file.resultado_doc==null&&after.attempt.estado==='RECHAZADO'&&after.attempt.fin_utc!=null,'CLOSURE_POSTFLIGHT_FAILED');
  check(after.journal.length===before.journal.length+1&&hash(after.journal.slice(0,-1))===hash(before.journal)&&after.journal.at(-1).accion==='RECUPERAR_PREPARADO_V1'&&after.journal.at(-1).codigo==='EJECUCION_CERRADA_SIN_INVOCACION','CLOSURE_JOURNAL_INVALID');
 }
 const result={status:'PASS',windowId:m.windowId,action:m.action,loteId:m.loteId,archivoId:m.archivoId,intentoId:m.intentoId,closures:m.action==='CLOSE'?1:0,newDocuments:0,newReceipts:0,siblingsUnchanged:true,pausePreserved:true,eligibility:candidate};
 if(m.version===3)result.postflight=closurePostflight({revisionLote:Number(after.lot.revision),revisionArchivo:Number(after.file.revision),estadoLote:after.lot.estado,estadoRaiz:after.root.estado,estadoArchivo:after.file.estado_efecto,estadoIntento:after.attempt.estado,intentoActivo:after.file.intento_activo_id,pausa:String(after.lot.detencion_solicitada)==='1'},m);
 return result;
}
function safeResult(line,m){
 line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();
 if(!m||!line.startsWith('DOC111_PREPARED_RESULT='))return null;
 let r;try{r=JSON.parse(line.slice('DOC111_PREPARED_RESULT='.length));}catch{return null;}
 const expected={status:'PASS',windowId:m.windowId,action:m.action,loteId:m.loteId,archivoId:m.archivoId,intentoId:m.intentoId,closures:m.action==='CLOSE'?1:0,newDocuments:0,newReceipts:0,siblingsUnchanged:true,pausePreserved:true};
 if(m.version===2){delete expected.siblingsUnchanged;Object.assign(expected,{verificationScope:'FOCAL_STATE_AND_CAUSES',focalStateUnchanged:true,protectedHistoryVerified:false,siblingsVerified:false});}
 if(!Object.keys(expected).every(k=>r?.[k]===expected[k]))return null;
 try{return {...expected,...(m.version===2?{evidence:require('./doc133-focal-inspection.cjs').safeEvidence(r.evidence,m)}:{}),...(m.version===3?{postflight:closurePostflight(r.postflight,m)}:{}),eligibility:eligibility(r.eligibility,m)};}catch{return null;}
}
function safeControl(line,m){
 line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!m||!line.startsWith('DOC111_PREPARED_CONTROL='))return null;
 let r;try{r=JSON.parse(line.slice('DOC111_PREPARED_CONTROL='.length));}catch{return null;}
 if(r?.windowId!==m.windowId||!['PASS','STOPPED'].includes(r.status)||!['http','select','sessions'].every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=(k==='http'?600:k==='sessions'?1:m.version===2?23:180))||!(r.status==='PASS'?r.code===null:/^(?:DOC111|DOC133)_[A-Z0-9_]{3,80}$/.test(r.code||'')))return null;
 return Object.fromEntries(['windowId','status','code','http','select','sessions'].map(k=>[k,r[k]]));
}
module.exports={validateWindow,assertAuthorization,assertScope,consumeWindow,createControls,runWindow,safeResult,safeControl,eligibility};
