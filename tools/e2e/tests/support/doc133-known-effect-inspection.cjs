'use strict';
// Diagnóstico parcial por IDs conocidos. No confirma un efecto ni ejecuta reconciliación.
const {isDeepStrictEqual}=require('node:util');
const check=(ok,c)=>{if(!ok)throw Error('DOC133_KNOWN_EFFECT_'+c);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const parse=v=>{try{return typeof v==='string'?JSON.parse(v):v;}catch{check(false,'JSON_INVALID');}};
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
async function inspect({query,scope:s}){
 check(s&&['loteId','raizId','archivoId','intentoId','actorRef','ambitoRef','nivelRef','documentoId','inventarioId','expedienteId','relacionId'].every(k=>id(s[k]))&&Number.isInteger(s.revisionLote)&&s.revisionLote>0&&Number.isInteger(s.revisionArchivo)&&s.revisionArchivo>0,'SCOPE_INVALID');
 let used=0;
 const rows=async(origin,sql,args)=>{check(++used<=12&&['RA','DA'].includes(origin)&&/^SELECT\b/.test(sql)&&!/;|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE)\b/i.test(sql),'BUDGET_OR_SELECT_REQUIRED');const result=await query(origin,sql,args);check(Array.isArray(result),'ROWS_INVALID');return result;};
 const lot=one(await rows('RA','SELECT solicitante_ref,ambito_ref,nivel_ref,contexto_doc,config_doc,estado,revision,detencion_solicitada FROM ra_integracion_lote WHERE lote_id=? LIMIT 2',[s.loteId])),context=parse(lot.contexto_doc),config=parse(lot.config_doc)?.Configuracion;
 check(String(lot.solicitante_ref)===s.actorRef&&String(lot.ambito_ref)===s.ambitoRef&&String(lot.nivel_ref)===s.nivelRef&&context?.UsuarioRef===s.actorRef&&context?.AmbitoRef===s.ambitoRef&&context?.NivelRef===s.nivelRef,'OWNER_CHANGED');
 check(Number(lot.revision)===s.revisionLote&&String(lot.detencion_solicitada)==='1','LOT_CHANGED');
 check(config?.OrigenGabinete==='DA'&&id(String(config.GabineteId)),'CABINET_SCOPE_INVALID');
 const root=one(await rows('RA','SELECT identidad_expediente_doc,estado,revision FROM ra_integracion_raiz WHERE lote_id=? AND raiz_id=? LIMIT 2',[s.loteId,s.raizId])),identity=parse(root.identidad_expediente_doc);
 check(identity?.OrigenLogico==='RA'&&identity.NivelRef===s.nivelRef&&identity.ExpedienteId===s.expedienteId&&identity.RelacionNivelId===s.relacionId,'EXPEDITION_CHANGED');
 const file=one(await rows('RA','SELECT estado_recepcion,estado_efecto,revision,intento_activo_id,resultado_doc,valores_efectivos_doc FROM ra_integracion_archivo WHERE raiz_id=? AND archivo_id=? LIMIT 2',[s.raizId,s.archivoId])),result=parse(file.resultado_doc),values=parse(file.valores_efectivos_doc);
 check(Number(file.revision)===s.revisionArchivo&&String(file.intento_activo_id)===s.intentoId&&file.estado_efecto==='INCIERTO'&&file.estado_recepcion==='RECIBIDO','FILE_CHANGED');
 check(result?.DocumentoId===s.documentoId&&result.InventarioId===s.inventarioId,'RESULT_REFERENCES_CHANGED');
 check(result.OrigenGabinete===config.OrigenGabinete&&String(result.GabineteId)===String(config.GabineteId)&&isDeepStrictEqual(result.Expediente,identity),'RESULT_CONTEXT_CHANGED');
 const attempt=one(await rows('RA','SELECT estado,evidencia_doc,fin_utc FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND archivo_id=? AND intento_id=? AND fase=\'ALMACENAR\' LIMIT 2',[s.loteId,s.raizId,s.archivoId,s.intentoId])),evidence=parse(attempt.evidencia_doc);
 check(attempt.estado==='INCIERTO'&&attempt.fin_utc==null,'ATTEMPT_CHANGED');
 const cabinet=one(await rows('DA','SELECT NOMBRE FROM system1 WHERE id_gabinete=? LIMIT 2',[String(config.GabineteId)]));
 check(typeof cabinet.NOMBRE==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(cabinet.NOMBRE),'PHYSICAL_IDENTIFIER_INVALID');
 const exp=await rows('RA','SELECT e.ID_EXPEDIENTE,e.ID_USUARIO_GESTION,e.ID_EMPRESA_EXPEDIENTE,r.id_registro,r.ra_pro_niveles_id_nivel AS nivel FROM expediente_archivo e INNER JOIN ra_pro_niveles_has_expediente_archivo r ON r.expediente_archivo_ID_EXPEDIENTE=e.ID_EXPEDIENTE WHERE e.ID_EXPEDIENTE=? AND r.id_registro=? LIMIT 2',[s.expedienteId,s.relacionId]);
 const document=await rows('DA','SELECT ID,ID_INVENTARIO_DOCUMENTAL,ID_EXPEDIENTE,ID_USUARIO_GESTION FROM `'+cabinet.NOMBRE+'` WHERE ID=? LIMIT 2',[s.documentoId]);
 const inventory=await rows('RA','SELECT ID_REGISTRO_PRODUCION_DOCUMENTAL,ID_DOCUMENTO_DOCUARCHI_ALMACEN,EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE,NOMBRE_GABINETE,ID_EMPRESA_DOCUMENTO,ID_USUARIO_GESTION FROM registro_producion_documental WHERE ID_REGISTRO_PRODUCION_DOCUMENTAL=? LIMIT 2',[s.inventarioId]);
 const indices=await rows('RA','SELECT registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL AS inventario,expediente_archivo_ID_EXPEDIENTE AS expediente FROM ra_cert_indice_expediente WHERE registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=? LIMIT 2',[s.inventarioId]);
 const creation=await rows('RA',"SELECT evidencia_doc,fin_utc FROM ra_integracion_intento WHERE lote_id=? AND raiz_id=? AND fase='CREAR_EXPEDIENTE' AND estado='CONFIRMADO' LIMIT 2",[s.loteId,s.raizId]);
 const journal=await rows('RA','SELECT evento_id,accion,codigo FROM ra_integracion_evento WHERE lote_id=? AND intento_id=? ORDER BY evento_id LIMIT 17',[s.loteId,s.intentoId]);
 const marker=await rows('RA',"SELECT evento_id,accion FROM ra_integracion_evento WHERE lote_id=? AND recurso_tipo='RAIZ' AND recurso_id=? AND accion IN ('CONSOLIDAR_ESTADO','CONSOLIDAR_CAUSAS_V1') ORDER BY evento_id DESC LIMIT 1",[s.loteId,s.raizId]);
 check(exp.length<=2&&document.length<=2&&inventory.length<=2&&indices.length<=2&&creation.length<=2&&journal.length<=16&&marker.length<=1,'READ_LIMIT');
 const equal=(row,fields)=>row&&Object.entries(fields).every(([k,v])=>String(row[k])===v),created=creation.length===1?parse(creation[0].evidencia_doc):null;
 const checks={
  frozenResultsMatch:isDeepStrictEqual(result,evidence),resultExpeditionMatches:isDeepStrictEqual(result.Expediente,identity),effectiveValuesMatch:isDeepStrictEqual(result.ValoresEfectivos,values),resultCabinetMatches:result.OrigenGabinete===config.OrigenGabinete&&String(result.GabineteId)===String(config.GabineteId),
  expeditionRelation:exp.length===1&&equal(exp[0],{ID_EXPEDIENTE:s.expedienteId,ID_USUARIO_GESTION:s.actorRef,ID_EMPRESA_EXPEDIENTE:s.ambitoRef,id_registro:s.relacionId,nivel:s.nivelRef}),
  documentPresent:document.length===1,inventoryPresent:inventory.length===1,indexUnique:indices.length===1,
  documentRelation:document.length===1&&equal(document[0],{ID:s.documentoId,ID_INVENTARIO_DOCUMENTAL:s.inventarioId,ID_EXPEDIENTE:s.expedienteId,ID_USUARIO_GESTION:s.actorRef}),
  inventoryRelation:inventory.length===1&&equal(inventory[0],{ID_REGISTRO_PRODUCION_DOCUMENTAL:s.inventarioId,ID_DOCUMENTO_DOCUARCHI_ALMACEN:s.documentoId,EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE:s.expedienteId,NOMBRE_GABINETE:cabinet.NOMBRE,ID_EMPRESA_DOCUMENTO:s.ambitoRef,ID_USUARIO_GESTION:s.actorRef}),
  indexRelation:indices.length===1&&equal(indices[0],{inventario:s.inventarioId,expediente:s.expedienteId}),
  creationConfirmed:!!(created&&creation[0].fin_utc&&created.Codigo==='EXPEDIENTE_CONFIRMADO'&&isDeepStrictEqual(created.Expediente,identity)),
  invocationRecorded:journal.some(e=>e.accion==='AUTORIZAR_INVOCACION_DOCUMENTAL'),returnRecorded:journal.some(e=>e.accion==='OBSERVAR_RETORNO_DOCUMENTAL')
 };
 return{status:Object.values(checks).every(v=>v===true)?'READ_COMPLETE_RELATIONS_MATCH':'READ_COMPLETE_MISMATCH',references:Object.fromEntries(['loteId','raizId','archivoId','intentoId','documentoId','inventarioId','expedienteId','relacionId'].map(k=>[k,s[k]])),checks,failedChecks:Object.keys(checks).filter(k=>!checks[k]),latestRootMarker:marker[0]&&id(String(marker[0].evento_id))?String(marker[0].evento_id):null,fullCatalogVerification:false,pdfBytesVerified:false,causalAttributionVerified:false,reconciliationAuthorized:false,select:used,http:0,applicationSessions:0,mutations:0};
}
module.exports={inspect};
