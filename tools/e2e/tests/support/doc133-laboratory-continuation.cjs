'use strict';
const check=(v,c)=>{if(!v)throw Error('DOC133_LAB_CONTINUATION_'+c);};
const keys=['planId','lotId','files','expedientId','relationId','rootId'];
const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&BigInt(x)<=4294967295n;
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
 check(view.lot&&String(view.lot.lote_id)===c.lotId&&String(view.lot.plan_id)===c.planId&&String(view.lot.detencion_solicitada)==='0'&&['EN_CURSO','PARCIAL','LISTO'].includes(view.lot.estado)&&view.roots.length===1&&view.files.length===2,'CURRENT_LOT_CHANGED');
 const context=j(view.lot.contexto_doc),snapshot=j(view.lot.config_doc),root=view.roots[0],identity=j(root.identidad_expediente_doc);
 check(context.UsuarioRef==='141'&&context.AmbitoRef==='2'&&context.NivelRef==='7'&&snapshot.PerfilId==='24'&&snapshot.VersionId==='38'&&String(root.raiz_id)===c.rootId&&identity.ExpedienteId===c.expedientId&&identity.RelacionNivelId===c.relationId,'CURRENT_IDENTITY_CHANGED');
 const selected=view.files.find(f=>String(f.archivo_id)===c.files[0]),sibling=view.files.find(f=>String(f.archivo_id)===c.files[1]);
 check(selected&&sibling&&selected.estado_recepcion==='RECIBIDO'&&selected.estado_efecto==='NO_INICIADO'&&selected.intento_activo_id==null&&selected.resultado_doc==null&&selected.valores_efectivos_doc!=null&&sibling.estado_efecto==='COMPLETADO','CURRENT_FILES_CHANGED');
 check(view.attempts.filter(a=>String(a.archivo_id)===c.files[0]&&a.fase==='ALMACENAR').length===0,'SELECTED_ATTEMPT_ALREADY_PRESENT');
 const result=j(sibling.resultado_doc);check(id(result.DocumentoId)&&id(result.InventarioId)&&view.attempts.filter(a=>String(a.archivo_id)===c.files[1]&&a.fase==='ALMACENAR'&&a.estado==='CONFIRMADO'&&a.fin_utc).length===1,'SIBLING_NOT_CONFIRMED');
 return c;
}
module.exports={validate,assertView};
