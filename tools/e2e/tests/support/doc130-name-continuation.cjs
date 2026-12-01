'use strict';
const crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs');
const {createPlanControls}=require('./doc114-plan-importacion.cjs');
const {verifyCorrectedNameStorage}=require('./doc117-almacenamiento.cjs');
const {runNameCorrectionLostAck,suppressCorrectionResponse}=require('./doc130-name-race.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_NAME_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const closed=(value,fields)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&Object.keys(value).every(k=>fields.includes(k));
const parse=value=>typeof value==='string'?JSON.parse(value):value;
const safeNamePhase=value=>['EXISTING_PREFLIGHT','CORRECTION_LOOKUP','CORRECTION_LOST_ACK','STORAGE_LOOKUP','STORAGE_COMMAND','STORAGE_PROOF','FINAL_COUNTS'].includes(value)?value:null;
function validateExistingWindow(m,profile){
 shared.validateProfile(profile);
 check(closed(m,['version','issueKey','windowId','actorRef','ambitoRef','originalName','correctedName','motivo','dllSha256','existing']),'WINDOW_INVALID');
 check(m.version===3&&m.issueKey==='DOC-130'&&/^[a-f0-9]{32}$/.test(m.windowId)&&id(m.actorRef)&&id(m.ambitoRef)&&/^[a-f0-9]{64}$/.test(m.dllSha256)&&['LOTE','EXPEDIENTE'].includes(profile.mode),'WINDOW_INVALID');
 const e=m.existing;
 check(closed(e,['loteId','archivoId','raizId','expedienteId','relacionNivelId','versionCorreccion','historyNames','originalSha256'])&&['loteId','archivoId','raizId','expedienteId','relacionNivelId'].every(k=>id(e[k]))&&e.versionCorreccion===2&&Array.isArray(e.historyNames)&&e.historyNames.length===2&&/^[a-f0-9]{64}$/.test(e.originalSha256),'EXISTING_SCOPE_INVALID');
 const names=[m.originalName,...e.historyNames,m.correctedName];check(new Set(names).size===4,'EXISTING_SCOPE_INVALID');
 for(const nombrePropuesto of names)shared.nameCorrectionRequest({loteId:e.loteId,archivoId:e.archivoId,revisionArchivoEsperada:1,revisionLoteEsperada:1,versionCorreccionEsperada:0,claveOperacion:'check',nombrePropuesto,motivo:m.motivo},true);
 return m;
}
async function runExistingFileWindow({auth,profile,bytes,manifest,authorization,query,onReference=()=>{},onControl=()=>{},factories={}}){
 validateExistingWindow(manifest,profile);shared.assertAuthorizations(authorization);
 check(authorization.nameWindow===manifest.windowId&&authorization.nameExtendedWindow===manifest.windowId&&authorization.nameExistingWindow===manifest.windowId,'EXISTING_AUTHORIZATION_REQUIRED');
 const e=manifest.existing,{loteId,archivoId}=e;
 const controls=(factories.createSelectControls||shared.createSelectControls)(query),planControls=(factories.createPlanControls||createPlanControls)(query,profile,{userRef:manifest.actorRef,ambitoRef:manifest.ambitoRef});
 const grant={...authorization,nameCorrection:{issueKey:'DOC-130',windowId:manifest.windowId,loteId,archivoId,write:true,names:[manifest.correctedName]}};
 const createDriver=factories.createDriver||shared.createDriver,driver=createDriver(auth,profile,grant);await driver.refreshToken();
 const baseline=await planControls.snapshot();let firstError,retained,phase='EXISTING_PREFLIGHT';
 onReference({loteId,archivoId,raizId:e.raizId});
 try{
  const before=await controls.snapshot(loteId),context=parse(before.lot.contexto_doc),snapshot=parse(before.lot.config_doc);
  check(context?.UsuarioRef===manifest.actorRef&&context.AmbitoRef===manifest.ambitoRef&&context.NivelRef===profile.nivelRef&&snapshot?.VersionId===profile.versionId&&snapshot.Configuracion?.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&snapshot.Configuracion.AmbitoIntegridad===profile.mode,'EXISTING_CONTEXT_CHANGED');
  check(before.lot.estado==='EN_CURSO'&&Number(before.lot.detencion_solicitada)===0&&before.roots.length===1&&before.files.length===1,'EXISTING_NOT_ELIGIBLE');
  const root=before.roots[0],file=before.files[0],identity=parse(root.identidad_expediente_doc);
  check(String(root.raiz_id)===e.raizId&&root.estado==='EXPEDIENTE_CONFIRMADO'&&root.intento_activo_id==null&&identity?.ExpedienteId===e.expedienteId&&identity.RelacionNivelId===e.relacionNivelId&&String(file.archivo_id)===archivoId&&String(file.raiz_id)===e.raizId&&file.estado_recepcion==='RECIBIDO'&&file.estado_efecto==='NO_INICIADO'&&file.intento_activo_id==null&&file.resultado_doc==null&&!before.attempts.some(a=>['ALMACENAR','INCORPORAR'].includes(a.fase)||['RESERVADO','EN_CURSO','INCIERTO'].includes(a.estado)),'EXISTING_NOT_ELIGIBLE');
  shared.assertEffective(parse(file.valores_efectivos_doc),profile.expectations[0]);
  retained=await controls.snapshotNombre(loteId,archivoId);
  check(crypto.createHash('sha256').update(bytes).digest('hex')===e.originalSha256&&String(retained.original.contenido_hash).toLowerCase()===e.originalSha256&&String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length)&&retained.correcciones.length===2,'EXISTING_ORIGINAL_OR_HISTORY_CHANGED');
  retained.correcciones.forEach((row,index)=>{const record=parse(row.datos_doc);check(record.LoteId===loteId&&record.ArchivoId===archivoId&&record.UsuarioRef===manifest.actorRef&&record.AmbitoRef===manifest.ambitoRef&&record.NombreOriginal===manifest.originalName&&record.Nombre?.Version===index+1&&record.Nombre.Nombre===e.historyNames[index],'EXISTING_ORIGINAL_OR_HISTORY_CHANGED');});
  phase='CORRECTION_LOOKUP';const current=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});
  check(current.elegible===true&&current.nombreOriginal===manifest.originalName&&current.nombreEfectivo===e.historyNames[1]&&current.versionCorreccion===2,'EXISTING_NOT_ELIGIBLE');
  const request={loteId,archivoId,revisionArchivoEsperada:current.revisionArchivo,revisionLoteEsperada:current.revisionLote,versionCorreccionEsperada:2,claveOperacion:crypto.randomBytes(16).toString('hex'),nombrePropuesto:manifest.correctedName,motivo:manifest.motivo};
  phase='CORRECTION_LOST_ACK';await runNameCorrectionLostAck({driver,controls,request,authorization:grant,createLostDriver:checkpoint=>{
   const loss=suppressCorrectionResponse({auth,profile,request,checkpoint}),lostDriver=createDriver(loss.session,profile,grant);
   return {driver:{request:async(...args)=>{await lostDriver.refreshToken();return lostDriver.request(...args);}},wasDropped:loss.wasDropped};
  }});
  const beforeStore=await controls.snapshotNombre(loteId,archivoId),record=parse(beforeStore.correcciones.at(-1).datos_doc);
  check(beforeStore.correcciones.length===3&&record.ClaveOperacion===request.claveOperacion&&record.Nombre?.Version===3&&record.Nombre.Nombre===manifest.correctedName&&Array.isArray(record.Nombre.CamposNombre),'CORRECTION_BINDING_INVALID');
  const expected=structuredClone(profile.expectations[0]);
  for(const field of record.Nombre.CamposNombre){const matches=expected.indices.filter(i=>i.referencia===field);check(matches.length===1,'PROJECTION_NOT_EXPECTED');matches[0].valor=manifest.correctedName;}
  phase='STORAGE_LOOKUP';const fresh=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});check(fresh.elegible===true&&fresh.versionCorreccion===3&&fresh.nombreEfectivo===manifest.correctedName,'EXISTING_NOT_ELIGIBLE');
  phase='STORAGE_COMMAND';const stored=await driver.request('AvanzarLote',{loteId,recursoId:archivoId,fase:'ALMACENAR',revisionEsperada:fresh.revisionArchivo,claveOperacion:crypto.randomBytes(16).toString('hex')});
  check(stored.loteId===loteId&&stored.archivoId===archivoId,'STORAGE_SCOPE_CHANGED');
  phase='STORAGE_PROOF';const view=await controls.snapshot(loteId);await verifyCorrectedNameStorage(controls,view,e.raizId,stored,expected,manifest.correctedName);
  const after=await controls.snapshotNombre(loteId,archivoId);
  check(JSON.stringify(after.original)===JSON.stringify(retained.original)&&after.detencion===retained.detencion&&JSON.stringify(after.correcciones.slice(0,2))===JSON.stringify(retained.correcciones)&&after.correcciones.length===3,'ORIGINAL_CHANGED');
  const attempts=view.attempts.filter(t=>t.fase==='ALMACENAR'&&String(t.archivo_id)===archivoId);check(attempts.length===1&&attempts[0].estado==='CONFIRMADO','SINGLE_WRITER_NOT_PROVEN');
  const bindings=await query('RA','SELECT n.intento_id,n.version,n.datos_doc FROM ra_integracion_intento_nombre n INNER JOIN ra_integracion_intento i ON i.intento_id=n.intento_id WHERE i.lote_id=? AND n.archivo_id=? ORDER BY n.intento_id LIMIT 2',[loteId,archivoId]);
  check(bindings.length===1&&String(bindings[0].intento_id)===String(attempts[0].intento_id)&&Number(bindings[0].version)===3&&parse(bindings[0].datos_doc)?.Nombre?.Nombre===manifest.correctedName,'STORAGE_BINDING_INVALID');
  return {status:'PASS',mode:profile.mode,windowId:manifest.windowId,loteId,archivoId,continuation:true,roots:0,documents:1,corrections:1,totalCorrections:3,ownerRead:true,roundTrip:false,storageByIds:true,originalPreserved:true,concurrency:false,lostAck:true,otherAccount:false,recovery:false};
 }catch(error){if(error instanceof Error)error.namePhase=phase;firstError=error;throw error;}
 finally{
  let postflight='FAILED';
  try{const after=await planControls.snapshot();onControl({kind:'COUNTS',baseline,after});for(const field of ['plans','lots','roots','documents']){const delta=BigInt(after[field])-BigInt(baseline[field]);check(field==='documents'?delta>=0n&&delta<=1n&&(firstError||delta===1n):delta===0n,'EFFECT_BUDGET_EXCEEDED');}await controls.snapshotNombre(loteId,archivoId);postflight='COMPLETE';}
  catch(error){if(!firstError){if(error instanceof Error)error.namePhase='FINAL_COUNTS';throw error;}}
  finally{onControl({kind:'POSTFLIGHT',status:postflight});}
 }
}
module.exports={validateExistingWindow,runExistingFileWindow,safeNamePhase};
