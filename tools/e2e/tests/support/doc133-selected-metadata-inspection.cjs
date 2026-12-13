'use strict';
// Sólo lectura: reutiliza verificación por IDs de DOC111. No concede reconciliación.
const crypto=require('node:crypto'),{isDeepStrictEqual:equal}=require('node:util');
const {inspect:inspectRelations}=require('./doc133-known-effect-inspection.cjs');
const {createSelectControls}=require('./doc111-importacion-carpetas.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC133_SELECTED_METADATA_'+c);};
const json=v=>{check(typeof v==='string'&&v.length<=131072,'JSON_LIMIT');try{return JSON.parse(v);}catch{check(false,'JSON_INVALID');}};
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function inspect({query,scope,now=Date.now,onDocumentComparison}){
 let used=0,records=[];const deadline=now()+600000;
 const read=async(origin,sql,args)=>{
  check(now()<deadline&&used<128&&['RA','DA'].includes(origin)&&/^SELECT\b/.test(sql)&&!/;|--|\/\*|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE)\b/i.test(sql),'BUDGET_OR_SELECT_REQUIRED');
  const limit=/LIMIT \d+$/.test(sql)?sql:sql+(sql.includes('information_schema.COLUMNS')?' LIMIT 1025':' LIMIT 2');used++;
  const rows=await query(origin,limit,args);check(Array.isArray(rows)&&rows.length<=1025,'ROWS_LIMIT');
  check(rows.every(row=>Object.values(row).every(v=>typeof v!=='string'||v.length<=131072)),'VALUE_LIMIT');records.push({origin,sql:limit,args,rows});return rows;
 };
 async function scan(){
  const relationStart=records.length,relations=await inspectRelations({query:read,scope});
  check(relations.status==='READ_COMPLETE_RELATIONS_MATCH','RELATIONS_MISMATCH');
  const row=prefix=>one(records.slice(relationStart).find(r=>r.sql.startsWith(prefix))?.rows);
  const lot=row('SELECT solicitante_ref'),root=row('SELECT identidad_expediente_doc'),file=row('SELECT estado_recepcion'),creation=row('SELECT evidencia_doc,fin_utc');
  check(lot.estado==='PENDIENTE_VERIFICACION'&&root.estado==='INCIERTO','AGGREGATES_CHANGED');
  const origins=[];for(const origin of ['RA','DA'])origins.push(one(await read(origin,'SELECT DATABASE() AS db,@@hostname AS host,@@port AS port,@@server_id AS instance',[])));
  check(origins.every(v=>['db','host','port','instance'].every(k=>v[k]!=null&&String(v[k]).length>0))&&equal(origins[0],origins[1]),'ORIGINS_NOT_PROVEN');
  const rootData=one(await read('RA','SELECT datos_doc FROM ra_integracion_raiz WHERE lote_id=? AND raiz_id=? LIMIT 2',[scope.loteId,scope.raizId]));
  const original=one(await read('RA','SELECT origen_doc FROM ra_integracion_archivo WHERE raiz_id=? AND archivo_id=? LIMIT 2',[scope.raizId,scope.archivoId]));
  const corrections=one(await read('RA','SELECT (SELECT COUNT(*) FROM ra_integracion_intento_nombre WHERE intento_id=? AND archivo_id=?) AS names,(SELECT COUNT(*) FROM ra_integracion_intento_indice WHERE intento_id=? AND archivo_id=?) AS indices',[scope.intentoId,scope.archivoId,scope.intentoId,scope.archivoId]));
  // Los overlays requieren el proyector nativo: nunca usar el nombre original en su lugar.
  check(String(corrections.names)==='0'&&String(corrections.indices)==='0','CORRECTION_REQUIRES_NATIVE');
  const config=json(lot.config_doc).Configuracion,data=json(rootData.datos_doc),name=json(original.origen_doc).Nombre,values=json(file.valores_efectivos_doc);
  check(data.Esquema===1&&Array.isArray(data.ValoresPlan)&&Array.isArray(values)&&values.length<=128,'VALUES_INVALID');
  const value=(type,ref)=>{const selected=data.ValoresPlan.filter(v=>v.DestinoTipo===type&&v.DestinoRef===ref&&v.Diferido!==true);check(selected.length===1&&typeof selected[0].Valor==='string','ROOT_VALUE_INVALID');return selected[0].Valor;};
  const types=values.filter(v=>v.DestinoTipo==='TIPOLOGIA'&&v.Diferido!==true),indices=values.filter(v=>v.DestinoTipo==='INDICE_GABINETE');
  check(types.length===1&&typeof types[0].Valor==='string'&&indices.length<=32&&indices.every(v=>v.Diferido!==true&&typeof v.DestinoRef==='string'&&typeof v.TipoValor==='string')&&new Set(indices.map(v=>v.DestinoRef)).size===indices.length,'INDICES_LIMIT_OR_INVALID');
  const expected={codigo:value('CAMPO_EXPEDIENTE','CODIGO'),nombre:value('CAMPO_EXPEDIENTE','NOMBRE'),tipologiaId:types[0].Valor,indices:indices.map(v=>({referencia:v.DestinoRef,tipo:v.TipoValor,valor:v.Valor}))};
  let listing;
  if(config.NombreListadoDocumental!=null){
   const target=one(await read('RA',"SELECT detalle_doc FROM ra_integracion_evento WHERE lote_id=? AND recurso_tipo='ARCHIVO' AND recurso_id=? AND accion='OBJETIVO_NOMBRE_LISTADO_V1' AND intento_id IS NULL AND actor_ref=? ORDER BY evento_id LIMIT 2",[scope.loteId,scope.archivoId,scope.actorRef])),objective=json(target.detalle_doc);
   check(objective.Version===1&&objective.LoteId===scope.loteId&&objective.RaizId===scope.raizId&&objective.ArchivoId===scope.archivoId&&typeof objective.Valor==='string','LISTING_TARGET_INVALID');listing=objective.Valor;
  }
  const view={lot,roots:[{...root,raiz_id:scope.raizId}],attempts:[{...creation,raiz_id:scope.raizId,fase:'CREAR_EXPEDIENTE',estado:'CONFIRMADO'}]};
  await createSelectControls(read,{onDocumentComparison}).verifySelectedDocument(view,scope.raizId,json(file.resultado_doc),expected,name,listing);
  return{latestRootMarker:relations.latestRootMarker,indices:indices.length,listingChecked:listing!==undefined};
 }
 const before=await scan(),beforeHash=hash(records);records=[];const after=await scan();check(beforeHash===hash(records)&&equal(before,after),'STATE_CHANGED');
 return{status:'READ_COMPLETE_SELECTED_METADATA_MATCH',references:{...scope},selectedPhysicalMetadataVerified:true,listingChecked:before.listingChecked,indexCount:before.indices,latestRootMarker:before.latestRootMarker,stableBeforeAfter:true,fullCatalogVerification:false,pdfBytesVerified:false,causalAttributionVerified:false,reconciliationAuthorized:false,select:used,http:0,applicationSessions:0,mutations:0};
}
module.exports={inspect};
