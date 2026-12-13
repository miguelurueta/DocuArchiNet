'use strict';
const check=(v,c)=>{if(!v)throw Error('DOC133_LAB_CONTINUATION_'+c);};
const keys=['planId','lotId','files','expedientId','relationId','rootId'];
const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&BigInt(x)<=4294967295n;
function validateIntegration(m,source,result,proof){
 const reference=m.integrationProof,c=m.continuation;
 check(reference&&Object.keys(reference).length===2&&/^[a-f0-9]{32}$/.test(reference.sourceWindowId||'')&&id(reference.intentoId)&&reference.sourceWindowId!==m.windowId,'INTEGRATION_REFERENCE_INVALID');
 check(source.version===2&&source.windowId===reference.sourceWindowId&&source.runtimeWindowId===m.runtimeWindowId&&keys.every(k=>JSON.stringify(source.continuation[k])===JSON.stringify(c[k])),'INTEGRATION_SOURCE_CHANGED');
 check(['runtimeRoot','fixtureRunId','siteName','poolName','baseUrl','binding','actorRef','ambitoRef'].every(k=>source[k]===m[k]),'INTEGRATION_RUNTIME_CHANGED');
 check(result.status==='STOPPED'&&result.windowId===source.windowId&&result.stage==='PREPARING_HTTP_CLOSURE'&&result.operation==='ReanudarLote'&&result.httpStatus===403&&result.serverCode==='SOLICITUD_NO_VERIFICADA'&&result.runtimeRestored===true,'INTEGRATION_STOP_CHANGED');
 check(require('node:util').isDeepStrictEqual(result.integration,proof)&&proof.status==='PASS'&&proof.windowId===source.windowId&&proof.loteId===c.lotId&&proof.archivoId===c.files[0]&&proof.intentoId===reference.intentoId&&proof.rollbackPoints===5&&proof.concurrentWriteWinners===1&&proof.writerCalls===0&&proof.newDocuments===0&&proof.newReceipts===0&&['pausePreserved','siblingPreserved','originalPreserved','durableHistoryVerified'].every(k=>proof[k]===true),'INTEGRATION_NOT_VERIFIED');
 return proof;
}
function validatePrepared(m,source,result,prepared){
 const reference=m.preparedProof,s=prepared&&prepared.scope;
 check(reference&&Object.keys(reference).length===2&&/^[a-f0-9]{32}$/.test(reference.sourceWindowId||'')&&id(reference.intentoId)&&reference.sourceWindowId!==m.windowId,'PREPARED_REFERENCE_INVALID');
 check(source.version===2&&source.windowId===reference.sourceWindowId&&source.runtimeWindowId===m.runtimeWindowId&&keys.every(k=>JSON.stringify(source.continuation[k])===JSON.stringify(m.continuation[k]))&&require('node:util').isDeepStrictEqual(source.integrationProof,m.integrationProof),'PREPARED_SOURCE_CHANGED');
 check(['runtimeRoot','fixtureRunId','siteName','poolName','baseUrl','binding','actorRef','ambitoRef'].every(k=>source[k]===m[k]),'PREPARED_RUNTIME_CHANGED');
 check(result.status==='STOPPED'&&result.windowId===source.windowId&&result.stage==='UI_QUALIFICATION'&&result.runtimeRestored===true&&result.budget.sessions===2&&result.integrationExecutedHere===false&&result.integrationSourceWindowId===m.integrationProof.sourceWindowId,'PREPARED_STOP_CHANGED');
 check(prepared.status==='PREPARED_PAUSED'&&prepared.writerCalls===0&&s&&s.Version===2&&s.WindowId===source.windowId&&s.RuntimeWindowId===m.runtimeWindowId&&s.RuntimeRoot===m.runtimeRoot&&s.FixtureRunId===m.fixtureRunId&&s.LoteId===m.continuation.lotId&&s.RaizId===m.continuation.rootId&&s.ArchivoId===m.continuation.files[0]&&s.IntentoId===reference.intentoId&&Number.isInteger(s.RevisionLote)&&s.RevisionLote>0&&Number.isInteger(s.RevisionArchivo)&&s.RevisionArchivo>0,'PREPARED_NOT_VERIFIED');return s;
}
function validateStorage(m,source,result){
 const reference=m.selectedStorageProof,equal=require('node:util').isDeepStrictEqual;
 check(reference&&Object.keys(reference).length===2&&/^[a-f0-9]{32}$/.test(reference.sourceWindowId||'')&&reference.sourceWindowId!==m.windowId&&reference.intentoId===m.preparedProof?.intentoId,'STORAGE_REFERENCE_INVALID');
 check(source.version===2&&source.windowId===reference.sourceWindowId&&!source.selectedStorageProof&&source.runtimeWindowId===m.runtimeWindowId&&keys.every(k=>equal(source.continuation[k],m.continuation[k]))&&equal(source.integrationProof,m.integrationProof)&&equal(source.preparedProof,m.preparedProof)&&['runtimeRoot','fixtureRunId','siteName','poolName','baseUrl','binding','actorRef','ambitoRef'].every(k=>source[k]===m[k]),'STORAGE_SOURCE_CHANGED');
 check(result.status==='STOPPED'&&result.windowId===source.windowId&&result.stage==='UI_RESUME_SELECTED'&&result.code==='DOC133_LAB_RESUME_STORED_AUTOMATICALLY'&&result.runtimeRestored===true&&result.budget.sessions===1&&result.integrationExecutedHere===false&&result.preparationExecutedHere===false&&result.integrationSourceWindowId===m.integrationProof.sourceWindowId&&result.preparationSourceWindowId===m.preparedProof.sourceWindowId&&result.restartSourceWindowId===m.preparedProof.sourceWindowId,'STORAGE_STOP_CHANGED');
 return reference;
}
function validate(m,owner,fixture,result,error){
 const c=m.continuation;
 check(m.version===2&&owner.version===1&&m.runtimeWindowId===owner.windowId&&m.windowId!==owner.windowId&&m.fixtureRunId===owner.fixtureRunId,'OWNER_CHANGED');
 check(['runtimeRoot','siteName','poolName','baseUrl','binding','actorRef','ambitoRef'].every(k=>m[k]===owner[k]),'RUNTIME_CHANGED');
 check(c&&Object.keys(c).length===keys.length&&Object.keys(c).every(k=>keys.includes(k))&&keys.filter(k=>k!=='files').every(k=>id(c[k]))&&Array.isArray(c.files)&&c.files.length===2&&c.files.every(id)&&c.files[0]!==c.files[1]&&c.lotId!=='76','FIXTURE_INVALID');
 check(fixture&&keys.every(k=>JSON.stringify(c[k])===JSON.stringify(fixture[k])),'FIXTURE_CHANGED');
 check(result.status==='STOPPED'&&result.windowId===owner.windowId&&result.stage==='PREPARING_FIRST_ATTEMPT'&&result.code==='DOC133_LAB_NATIVE_PREPARE_STOPPED'&&result.runtimeRestored===true&&error.step==='PREPARE'&&error.type==='ArgumentException','SOURCE_NOT_QUALIFIED');
 check(m.maximumPlans===0&&m.maximumLots===0&&m.maximumExpedients===0&&m.maximumDocuments===1,'BUDGET_CHANGED');return c;
}
function assertView(m,view){
 const c=m.continuation,j=x=>typeof x==='string'?JSON.parse(x):x;
 const closed=!!m.integrationProof,storage=!!m.selectedStorageProof,active=!!m.preparedProof&&!storage;
 check(view.lot&&String(view.lot.lote_id)===c.lotId&&String(view.lot.plan_id)===c.planId&&String(view.lot.detencion_solicitada)===(closed&&!storage?'1':'0')&&(active?['DETENIENDO','EN_CURSO','PENDIENTE_VERIFICACION'].includes(view.lot.estado):closed&&!storage?view.lot.estado==='DETENIDO':['EN_CURSO','PARCIAL','LISTO'].includes(view.lot.estado))&&view.roots.length===1&&view.files.length===2,'CURRENT_LOT_CHANGED');
 const context=j(view.lot.contexto_doc),snapshot=j(view.lot.config_doc),root=view.roots[0],identity=j(root.identidad_expediente_doc);
 check(context.UsuarioRef==='141'&&context.AmbitoRef==='2'&&context.NivelRef==='7'&&snapshot.PerfilId==='24'&&snapshot.VersionId==='38'&&String(root.raiz_id)===c.rootId&&identity.ExpedienteId===c.expedientId&&identity.RelacionNivelId===c.relationId,'CURRENT_IDENTITY_CHANGED');
 const selected=view.files.find(f=>String(f.archivo_id)===c.files[0]),sibling=view.files.find(f=>String(f.archivo_id)===c.files[1]);
 check(selected&&sibling&&selected.estado_recepcion==='RECIBIDO'&&selected.estado_efecto===(active?'EN_CURSO':'NO_INICIADO')&&(active?String(selected.intento_activo_id)===m.preparedProof.intentoId:selected.intento_activo_id==null)&&selected.resultado_doc==null&&selected.valores_efectivos_doc!=null&&sibling.estado_efecto==='COMPLETADO','CURRENT_FILES_CHANGED');
 const attempts=view.attempts.filter(a=>String(a.archivo_id)===c.files[0]&&a.fase==='ALMACENAR');
 if(closed){const closedIds=[m.integrationProof.intentoId,...(storage?[m.selectedStorageProof.intentoId]:[])];check(attempts.length===(active||storage?2:1)&&closedIds.every(attemptId=>{const a=attempts.find(x=>String(x.intento_id)===attemptId);return a&&a.estado==='RECHAZADO'&&a.fin_utc!=null&&view.events.filter(e=>String(e.intento_id)===attemptId&&e.accion==='RECUPERAR_PREPARADO_V1'&&e.codigo==='EJECUCION_CERRADA_SIN_INVOCACION').length===1;}),'CLOSED_HISTORY_CHANGED');if(active){const current=attempts.find(a=>String(a.intento_id)===m.preparedProof.intentoId);check(current&&current.estado==='EN_CURSO'&&current.fin_utc==null,'ACTIVE_PREPARED_CHANGED');}}
 else check(attempts.length===0,'SELECTED_ATTEMPT_ALREADY_PRESENT');
 const result=j(sibling.resultado_doc);check(id(result.DocumentoId)&&id(result.InventarioId)&&view.attempts.filter(a=>String(a.archivo_id)===c.files[1]&&a.fase==='ALMACENAR'&&a.estado==='CONFIRMADO'&&a.fin_utc).length===1,'SIBLING_NOT_CONFIRMED');
 return c;
}
module.exports={validate,validateIntegration,validatePrepared,validateStorage,assertView};
