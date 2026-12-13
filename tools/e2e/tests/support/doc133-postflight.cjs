'use strict';
const shared=require('./doc111-importacion-carpetas.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC133_POSTFLIGHT_'+c);};
async function verify({query,profile,fixtureRunId,controls=shared.createSelectControls(query)}){
 const view=await controls.snapshot('77'),context=JSON.parse(view.lot.contexto_doc),root=view.roots[0],identity=JSON.parse(root.identidad_expediente_doc);
 check(view.roots.length===1&&String(root.raiz_id)==='100'&&view.files.length===2&&context.UsuarioRef==='141'&&context.AmbitoRef==='2'&&context.NivelRef==='7'&&identity.ExpedienteId==='718'&&identity.RelacionNivelId==='1142','IDENTITY_CHANGED');
 check(view.lot.estado==='COMPLETADO'&&String(view.lot.detencion_solicitada)==='0'&&view.files.every(f=>f.estado_efecto==='COMPLETADO'&&f.estado_recepcion==='RECIBIDO'&&f.intento_activo_id==null),'LOT_NOT_COMPLETE');
 for(const id of ['20168','20169'])check(view.attempts.filter(a=>String(a.intento_id)===id&&String(a.archivo_id)==='10589'&&a.fase==='ALMACENAR'&&a.estado==='RECHAZADO'&&a.fin_utc!=null).length===1&&view.events.filter(e=>String(e.intento_id)===id&&e.accion==='RECUPERAR_PREPARADO_V1'&&e.codigo==='EJECUCION_CERRADA_SIN_INVOCACION').length===1,'CLOSURE_HISTORY_CHANGED');
 const expected={...profile.expectations[0],nombre:'DOC120-'+fixtureRunId+'-RES',codigo:'DOC120-'+fixtureRunId+'-RES'},proofs=[];
 for(const [fileId,name]of [['10589',shared.FILE_NAME],['10590','DOC111 Ordenes 0008.pdf']]){
  const file=view.files.find(f=>String(f.archivo_id)===fileId);check(file&&String(file.raiz_id)==='100','FILE_CHANGED');const result=JSON.parse(file.resultado_doc),attempts=view.attempts.filter(a=>String(a.archivo_id)===fileId&&a.fase==='ALMACENAR');
  const confirmed=attempts.filter(a=>a.estado==='CONFIRMADO'&&a.fin_utc!=null);check(attempts.length===(fileId==='10589'?3:1)&&confirmed.length===1&&(fileId!=='10589'||String(confirmed[0].intento_id)==='20170')&&require('node:util').isDeepStrictEqual(JSON.parse(confirmed[0].evidencia_doc),result),'STORAGE_NOT_UNIQUE');
  check(result.Estado==='CONFIRMADO'&&/^[1-9][0-9]{0,9}$/.test(result.DocumentoId)&&/^[1-9][0-9]{0,9}$/.test(result.InventarioId),'RESULT_INVALID');
  await controls.verifySelectedDocument(view,'100',result,expected,name);
  proofs.push({archivoId:fileId,intentoId:String(confirmed[0].intento_id),documentoId:result.DocumentoId,inventarioId:result.InventarioId,physicalVerified:true});
 }
 return{status:'PASS',loteId:'77',raizId:'100',expedienteId:'718',relacionId:'1142',lotComplete:true,negativeClosures:['20168','20169'],documents:proofs,mutations:0,http:0,applicationSessions:0};
}
module.exports={verify};
