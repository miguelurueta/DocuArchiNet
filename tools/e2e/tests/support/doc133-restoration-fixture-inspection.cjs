'use strict';
const crypto=require('node:crypto'),{isDeepStrictEqual:equal}=require('node:util'),{FILE_NAME}=require('./doc111-importacion-carpetas.cjs');
const MAXIMUM=Object.freeze({select:12,seconds:600,http:0,applicationSessions:0,mutations:0});
const check=(value,code)=>{if(!value)throw Error('DOC133_FIXTURE_READ_'+code);};
const id=value=>typeof value==='string'&&/^[1-9][0-9]{0,9}$/.test(value)&&BigInt(value)<=4294967295n;
const parse=value=>{try{return JSON.parse(value);}catch{throw Error('DOC133_FIXTURE_READ_DATA_INVALID');}};
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
const SCOPES=Object.freeze([
 Object.freeze({parentWindowId:'4f9b6c59891e4ef08c17605a5dc6c6e9',fixtureRunId:'bb31c0d08cc640459c4a7d32116db425',planId:'142',loteId:'82',raizId:'105',archivoId:'14965',hermanoId:'14966',intentoId:'27361',actorRef:'141',ambitoRef:'2',nivelRef:'7'}),
 Object.freeze({parentWindowId:'1e5f216fbaeeffda63c3e6381b2a3832',fixtureRunId:'421a32ddb40f49cf535a0672d64f9361',planId:'143',loteId:'83',raizId:'106',archivoId:'14967',hermanoId:'14968',intentoId:'27366',actorRef:'141',ambitoRef:'2',nivelRef:'7'})
]);
function validateScope(s){check(SCOPES.some(known=>equal(s,known)),'SCOPE_INVALID');return s;}
const state=value=>{check(['RESERVADO','EN_CURSO','CONFIRMADO','INCIERTO','COMPLETADO','PENDIENTE_VERIFICACION','DETENIDO','RECHAZADO','PARCIAL','EXPEDIENTE_CONFIRMADO'].includes(value),'STATE_INVALID');return value;};
async function inspect({scope,query}){
 const s=validateScope(scope),reads=[];let result;
 for(let pass=0;pass<2;pass++){
  const rows=[];
  const select=async(sql,args)=>{const value=await query(sql,args);rows.push(value);return value;};
  const control=one(await select('SELECT l.lote_id,l.plan_id,l.contexto_doc,l.config_doc,l.estado,l.revision,l.detencion_solicitada,l.total_raices,l.total_archivos,r.raiz_id,r.datos_doc,r.cliente_raiz_id,r.identidad_expediente_doc FROM ra_integracion_lote l INNER JOIN ra_integracion_raiz r ON r.lote_id=l.lote_id WHERE l.lote_id=? AND l.plan_id=? AND r.raiz_id=? LIMIT 2',[s.loteId,s.planId,s.raizId]));
  const context=parse(control.contexto_doc),snapshot=parse(control.config_doc),root=parse(control.datos_doc),identity=parse(control.identidad_expediente_doc);
  check(String(control.lote_id)===s.loteId&&String(control.plan_id)===s.planId&&String(control.raiz_id)===s.raizId&&String(control.total_raices)==='1'&&String(control.total_archivos)==='2'&&context.UsuarioRef===s.actorRef&&context.AmbitoRef===s.ambitoRef&&context.NivelRef===s.nivelRef&&snapshot.PerfilId==='24'&&snapshot.VersionId==='38'&&root.NombreOriginal==='DOC120-'+s.fixtureRunId+'-RES'&&control.cliente_raiz_id==='r1'&&identity.OrigenLogico==='RA'&&identity.NivelRef===s.nivelRef&&id(identity.ExpedienteId),'OWNER_CHANGED');
  const files=await select('SELECT f.archivo_id,f.raiz_id,f.cliente_archivo_id,f.estado_recepcion,f.estado_efecto,f.intento_activo_id,f.revision,f.resultado_doc FROM ra_integracion_archivo f INNER JOIN ra_integracion_raiz r ON r.raiz_id=f.raiz_id WHERE r.lote_id=? AND f.archivo_id IN (?,?) ORDER BY f.archivo_id LIMIT 3',[s.loteId,s.archivoId,s.hermanoId]);
  check(files.length===2,'FILES_CHANGED');const file=one(files.filter(row=>String(row.archivo_id)===s.archivoId)),sibling=one(files.filter(row=>String(row.archivo_id)===s.hermanoId));
  check(String(file.raiz_id)===s.raizId&&String(sibling.raiz_id)===s.raizId&&file.cliente_archivo_id==='a1'&&sibling.cliente_archivo_id==='a2'&&file.estado_recepcion==='RECIBIDO'&&sibling.estado_recepcion==='RECIBIDO','FILES_CHANGED');
  const stored=parse(file.resultado_doc),siblingStored=parse(sibling.resultado_doc);check(id(stored.DocumentoId)&&id(stored.InventarioId)&&id(siblingStored.DocumentoId)&&id(siblingStored.InventarioId)&&stored.DocumentoId!==siblingStored.DocumentoId&&stored.InventarioId!==siblingStored.InventarioId,'DOCUMENT_REFERENCES_INVALID');
  const attempt=one(await select('SELECT intento_id,lote_id,raiz_id,archivo_id,fase,estado,fin_utc,evidencia_doc FROM ra_integracion_intento WHERE lote_id=? AND intento_id=? AND archivo_id=? LIMIT 2',[s.loteId,s.intentoId,s.archivoId]));
  check(String(attempt.intento_id)===s.intentoId&&String(attempt.lote_id)===s.loteId&&String(attempt.raiz_id)===s.raizId&&String(attempt.archivo_id)===s.archivoId&&attempt.fase==='ALMACENAR'&&equal(parse(attempt.evidencia_doc),stored),'ATTEMPT_CHANGED');
  const events=await select("SELECT evento_id,accion,codigo FROM ra_integracion_evento WHERE lote_id=? AND intento_id=? AND recurso_tipo='ARCHIVO' AND recurso_id=? ORDER BY evento_id LIMIT 65",[s.loteId,s.intentoId,s.archivoId]);
  check(events.length>0&&events.length<=64&&events.every(row=>id(String(row.evento_id))&&/^[A-Z0-9_]{1,100}$/.test(row.accion)&&/^[A-Z0-9_]{1,100}$/.test(row.codigo)),'EVENTS_INVALID');
  const cabinet=String(snapshot.Configuracion.GabineteId);check(id(cabinet),'CABINET_INVALID');
  const schema=one(await select("SELECT s.id_gabinete AS gabineteId,(SELECT COUNT(*) FROM information_schema.COLUMNS c WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME=s.NOMBRE AND UPPER(c.COLUMN_NAME)='NOMBRE') AS nombreColumnCount FROM system1 s WHERE s.id_gabinete=? LIMIT 2",[cabinet]));
  check(String(schema.gabineteId)===cabinet&&['0','1'].includes(String(schema.nombreColumnCount)),'SCHEMA_INVALID');
  const text=one(await select('SELECT r.ID_REGISTRO_PRODUCION_DOCUMENTAL AS inventarioId,r.ID_DOCUMENTO_DOCUARCHI_ALMACEN AS documentoId,CONVERT(r.SEGUNDO_NOMBRE_DOCUMENTO USING utf8) AS listado,CONVERT(i.segundo_nombre USING utf8) AS indice FROM registro_producion_documental r INNER JOIN ra_cert_indice_expediente i ON i.registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL=r.ID_REGISTRO_PRODUCION_DOCUMENTAL WHERE r.ID_REGISTRO_PRODUCION_DOCUMENTAL=? AND r.ID_DOCUMENTO_DOCUARCHI_ALMACEN=? AND r.EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=? AND r.ID_EMPRESA_DOCUMENTO=? AND r.ID_USUARIO_GESTION=? AND i.expediente_archivo_ID_EXPEDIENTE=? LIMIT 2',[stored.InventarioId,stored.DocumentoId,identity.ExpedienteId,s.ambitoRef,s.actorRef,identity.ExpedienteId]));
  check(String(text.inventarioId)===stored.InventarioId&&String(text.documentoId)===stored.DocumentoId,'TEXT_IDENTITY_CHANGED');
  reads.push(crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex'));
  result={status:'READ_COMPLETE_RESTORATION_FIXTURE',loteId:s.loteId,raizId:s.raizId,archivoId:s.archivoId,hermanoId:s.hermanoId,intentoId:s.intentoId,documentoId:stored.DocumentoId,inventarioId:stored.InventarioId,expedienteId:identity.ExpedienteId,loteEstado:state(control.estado),archivoEstado:state(file.estado_efecto),hermanoEstado:state(sibling.estado_efecto),intentoEstado:state(attempt.estado),resultadoEstado:state(stored.Estado),intentoConFin:!!attempt.fin_utc,referenciaActiva:file.intento_activo_id!=null,detencionSolicitada:String(control.detencion_solicitada)==='1',gabineteTieneNombre:String(schema.nombreColumnCount)==='1',indiceCoincideConOriginal:text.indice===FILE_NAME,listadoCoincideConOriginal:text.listado===FILE_NAME,eventos:events.map(row=>({accion:row.accion,codigo:row.codigo})),reparacionEjecutada:false,pdfBytesVerified:false};
 }
 check(reads[0]===reads[1],'VIEW_CHANGED');return{...result,viewSha256:reads[0],passes:2};
}
module.exports={MAXIMUM,SCOPES,validateScope,inspect};
