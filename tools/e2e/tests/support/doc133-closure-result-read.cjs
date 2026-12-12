'use strict';
const crypto=require('node:crypto'),{isDeepStrictEqual:equal}=require('node:util');
const {SCOPE}=require('./doc133-final-case-inspection.cjs');
const BASE='https://localhost/GestionDocumental-Docuarchi.net/';
const MAXIMUM=Object.freeze({select:8,http:600,applicationSessions:1,resultQueries:2,mutations:0,seconds:900});
const check=(ok,code)=>{if(!ok)throw Error('DOC133_RESULT_'+code);};
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
function priorVerified(prior){check(prior?.status==='READ_COMPLETE_FINAL_CASE'&&equal(prior.scope,SCOPE)&&prior.closureEventId==='134960'&&prior.rootMarkerId==='123447'&&prior.nativeClosureVerified&&prior.nativeJournalsVerified&&prior.stableRead&&equal(prior.selected,[{archivoId:'9678',intentoId:'19093',documentoId:'11455',inventarioId:'32858'},{archivoId:'10213',intentoId:'20546',documentoId:'11990',inventarioId:'33395'}]),'PRIOR_EVIDENCE_INVALID');}
async function qualify(query,login){
 const owner=one(await query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',[SCOPE.actorRef,login]));
 check(String(owner.actor)==='141'&&String(owner.company)==='2'&&String(owner.active)==='1'&&String(owner.allowed)==='1','ACCOUNT_CHANGED');
}
async function snapshot(query){
 const lot=one(await query('RA',"SELECT l.lote_id,l.plan_id,l.solicitante_ref,l.ambito_ref,l.nivel_ref,l.contexto_doc,l.config_doc,l.estado,l.revision,l.detencion_solicitada,l.total_raices,l.total_archivos,r.raiz_id,r.estado AS root_state,r.revision AS root_revision,r.intento_activo_id,r.identidad_expediente_doc,(SELECT COUNT(*) FROM ra_integracion_archivo a WHERE a.raiz_id=r.raiz_id) AS files,(SELECT COUNT(*) FROM ra_integracion_archivo a WHERE a.raiz_id=r.raiz_id AND a.estado_efecto='COMPLETADO' AND a.intento_activo_id IS NULL) AS completed,(SELECT SUM(a.revision) FROM ra_integracion_archivo a WHERE a.raiz_id=r.raiz_id) AS file_revisions,(SELECT COUNT(*) FROM ra_integracion_intento i WHERE i.lote_id=l.lote_id) AS attempts,(SELECT COUNT(*) FROM ra_integracion_intento i WHERE i.lote_id=l.lote_id AND i.estado IN ('RESERVADO','EN_CURSO','INCIERTO')) AS pending FROM ra_integracion_lote l INNER JOIN ra_integracion_raiz r ON r.lote_id=l.lote_id WHERE l.lote_id=? AND l.solicitante_ref=? AND l.ambito_ref=? AND l.nivel_ref=? AND r.raiz_id=? LIMIT 2",['76','141','2','223','99']));
 check(lot.estado==='COMPLETADO'&&lot.root_state==='COMPLETADA'&&String(lot.detencion_solicitada)==='0'&&lot.intento_activo_id==null&&Number(lot.files)===994&&Number(lot.completed)===994&&Number(lot.total_archivos)===994&&Number(lot.total_raices)===1&&Number(lot.pending)===0,'LOT_CHANGED');
 const context=JSON.parse(lot.contexto_doc);check(context.UsuarioRef==='141'&&context.AmbitoRef==='2'&&context.NivelRef==='223','CONTEXT_CHANGED');
 const closure=one(await query('RA',"SELECT e.evento_id,e.lote_id,e.recurso_tipo,e.recurso_id,e.accion,e.codigo,e.actor_ref,e.detalle_doc,m.evento_id AS marker_id,m.accion AS marker_action,m.codigo AS marker_code,m.recurso_id AS marker_root,(SELECT COUNT(*) FROM ra_integracion_evento x WHERE x.lote_id=e.lote_id) AS event_count,(SELECT MAX(x.evento_id) FROM ra_integracion_evento x WHERE x.lote_id=e.lote_id) AS last_event,(SELECT COUNT(*) FROM ra_integracion_evento x WHERE x.lote_id=e.lote_id AND x.accion='CERRAR_LOTE_VERIFICADO_V1') AS closure_count FROM ra_integracion_evento e INNER JOIN ra_integracion_evento m ON m.lote_id=e.lote_id WHERE e.lote_id=? AND e.evento_id=? AND m.evento_id=? LIMIT 2",['76','134960','123447']));
 check(String(closure.evento_id)==='134960'&&closure.recurso_tipo==='LOTE'&&String(closure.recurso_id)==='76'&&closure.accion==='CERRAR_LOTE_VERIFICADO_V1'&&closure.codigo==='LOTE_CERRADO_VERIFICADO'&&String(closure.actor_ref)==='141'&&String(closure.marker_id)==='123447'&&closure.marker_action==='CONSOLIDAR_ESTADO'&&closure.marker_code==='RAIZ_INCIERTO'&&String(closure.marker_root)==='99'&&Number(closure.closure_count)===1,'CLOSURE_CHANGED');
 const audit=JSON.parse(closure.detalle_doc);
 check(audit.Version===1&&audit.LoteId==='76'&&/^[a-f0-9]{32}$/.test(audit.ClaveOperacion||'')&&audit.RevisionNueva===Number(lot.revision)&&audit.TotalArchivos===994&&audit.Raices?.length===1&&audit.Raices[0].RaizId==='99'&&audit.Raices[0].EventoId==='123447'&&audit.Raices[0].RevisionNueva===Number(lot.root_revision),'AUDIT_CHANGED');
 const files=await query('RA',"SELECT a.archivo_id,a.raiz_id,a.estado_efecto,a.revision,a.intento_activo_id,a.resultado_doc,i.intento_id,i.estado AS attempt_state,i.evidencia_doc FROM ra_integracion_archivo a INNER JOIN ra_integracion_intento i ON i.archivo_id=a.archivo_id AND i.lote_id=? WHERE a.raiz_id=? AND a.archivo_id IN (?,?) AND i.intento_id IN (?,?,?) ORDER BY i.intento_id LIMIT 4",['76','99','9678','10213','19093','20163','20546']);
 check(files.length===3,'FILES_CHANGED');
 for(const row of files){const existing=String(row.archivo_id)==='9678';check(['9678','10213'].includes(String(row.archivo_id))&&row.estado_efecto==='COMPLETADO'&&row.intento_activo_id==null,'FILE_STATE_CHANGED');const result=JSON.parse(row.resultado_doc);check(result.DocumentoId===(existing?'11455':'11990')&&result.InventarioId===(existing?'32858':'33395'),'IDENTITY_CHANGED');if(String(row.intento_id)==='20163')check(row.attempt_state==='RECHAZADO'&&JSON.parse(row.evidencia_doc).Codigo==='EJECUCION_CERRADA_SIN_INVOCACION','PREPARED_CHANGED');else check(String(row.intento_id)===(existing?'19093':'20546')&&row.attempt_state==='CONFIRMADO'&&equal(result,JSON.parse(row.evidencia_doc)),'ATTEMPT_CHANGED');}
 check(new Set(files.map(row=>String(row.intento_id))).size===3,'ATTEMPTS_NOT_UNIQUE');
 return{digest:hash({lot,closure,files}),key:audit.ClaveOperacion,revision:Number(lot.revision),closureSha256:hash(closure.detalle_doc)};
}
function createGate({key,onResult=()=>{}}){
 let reads=0,logins=0,loginStatusReads=0;const base=new URL(BASE),staticHosts=['fonts.googleapis.com','fonts.gstatic.com','cdnjs.cloudflare.com','cdn.jsdelivr.net'];
 return{allow(request){
  const u=new URL(request.url()),method=request.method();
  if(u.origin!==base.origin)return method==='GET'&&u.protocol==='https:'&&staticHosts.includes(u.hostname)&&!u.username&&!u.password;
  if(!u.pathname.startsWith(base.pathname)||u.username||u.password)return false;
  if(method==='GET')return !/\.(?:asmx|ashx)(?:\/|$)/i.test(u.pathname)||/\/(?:WebResource|ScriptResource)\.axd$/i.test(u.pathname);
  if(method!=='POST')return false;
  if(u.pathname===base.pathname+'gestor.aspx')return ++logins<=2;
  // segundo-factor.js restores the status on DOMContentLoaded and WebForms
  // endRequest. Permit that empty read, never Verify/Resend/Cancel commands.
  if(u.pathname===base.pathname+'webservice/WebServiceLoginSegundoFactor.asmx/ObtenerEstado'){
   let payload;try{payload=JSON.parse(request.postData()||'');}catch{return false;}
   return equal(payload,{})&&++loginStatusReads<=3;
  }
  if(u.pathname!==base.pathname+'webservice/WebServiceImportacionCarpetas.asmx/ConsultarResultadoCierreLote')return false;
  let body;try{body=JSON.parse(request.postData()||'');}catch{return false;}
  if(!equal(Object.keys(body).sort(),['solicitud'])||!equal(body.solicitud,{loteId:'76',claveOperacion:key})||reads>=2)return false;
  reads++;onResult(reads);return true;
 },snapshot:()=>({resultQueries:reads,loginPosts:logins,loginStatusReads})};
}
// Executed in the real authenticated page. The product client validates the
// envelope, CSRF transport and result; only a closed, key-free record leaves it.
async function readFromPage({key,revision}){
 let client;
 try{
  const host=document.getElementById('doc111-importacion');
  if(!host||!window.ImportacionCarpetasApi)throw Error();
  client=window.ImportacionCarpetasApi.crear({url:'/GestionDocumental-Docuarchi.net/webservice/WebServiceImportacionCarpetas.asmx',uploadUrl:'/GestionDocumental-Docuarchi.net/ImportacionCarpetasUpload.ashx',token:host.getAttribute('data-token'),timeout:30000});
  const data=await client.invocar('ConsultarResultadoCierreLote',{loteId:'76',claveOperacion:key});
  if(!data||data.loteId!=='76'||data.claveOperacion!==key||data.revisionLote!==revision||data.estado!=='COMPLETADO'||data.cerrado!==true||data.repeticion!==true||data.archivosVerificados!==994||data.totalArchivos!==994||data.codigo!=='LOTE_CERRADO_VERIFICADO'||data.raizId!==null||data.archivoId!==null)throw Error();
  return{ok:true,loteId:'76',revisionLote:revision,estado:'COMPLETADO',cerrado:true,repeticion:true,archivosVerificados:994,totalArchivos:994,codigo:'LOTE_CERRADO_VERIFICADO'};
 }catch(error){const allowed=['SESION_REQUERIDA','ACCESO_DENEGADO','RESPUESTA_INVALIDA','SOLICITUD_NO_VERIFICADA','ERROR_RED','TIEMPO_AGOTADO','CSRF_INVALIDO'];return{ok:false,code:allowed.includes(error?.codigo)?error.codigo:'RESULT_NOT_VERIFIED',httpStatus:Number.isInteger(error?.httpStatus)?error.httpStatus:0};}
 finally{client?.cerrar();}
}
function unrelatedLanding(request){
 const u=new URL(request.url()),base=new URL(BASE);
 return request.method()==='GET'&&u.origin===base.origin&&u.pathname.startsWith(base.pathname)&&request.isNavigationRequest()&&request.frame().parentFrame()===null&&!['gestor.aspx','Gestion/WebFormProducionDocumental.aspx'].some(p=>u.pathname===base.pathname+p);
}
// Keep the shared login form/session intact. After its acknowledgement, the
// session helper navigates directly to Production. Abort the unrelated home
// navigation so its menu, counters and session-log commands never start.
// This sits below createBudget: the aborted request is still counted.
function withoutLandingPage(browser,onSkip){return{newContext:async options=>{
 const context=await browser.newContext(options);
 return new Proxy(context,{get(target,key){
  if(key==='route')return(pattern,handler)=>target.route(pattern,route=>handler(new Proxy(route,{get(original,method){
   if(method==='continue')return async(...args)=>{if(unrelatedLanding(original.request())){onSkip();return original.abort('aborted');}return original.continue(...args);};
   const value=original[method];return typeof value==='function'?value.bind(original):value;
  }})));
  const value=target[key];return typeof value==='function'?value.bind(target):value;
 }});
}};}
module.exports={BASE,MAXIMUM,priorVerified,qualify,snapshot,createGate,readFromPage,unrelatedLanding,withoutLandingPage,check};
