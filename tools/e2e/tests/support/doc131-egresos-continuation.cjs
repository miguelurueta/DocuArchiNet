'use strict';
// Continuación sobre IDs existentes. No prepara, confirma, recibe, crea o corrige.
const crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs'),egresos=require('./doc131-egresos.cjs'),history=require('./doc131-diagnostico.cjs');
const {createPlanControls}=require('./doc114-plan-importacion.cjs');
const {verifyCorrectedNameStorage}=require('./doc117-almacenamiento.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_EGRESOS_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'EXISTING_ROW_NOT_UNIQUE');return rows[0];};
const parse=v=>typeof v==='string'?JSON.parse(v):v;
async function runExistingWindow({auth,profile,bytes,manifest,authorization,query,onReference=()=>{},onControl=()=>{},factories={}}){
 egresos.validateWindow(manifest,profile);shared.assertAuthorizations(authorization);
 check(manifest.version===2&&authorization.egresosWindow===manifest.windowId&&authorization.egresosExistingWindow===manifest.windowId,'EXISTING_AUTHORIZATION_REQUIRED');
 const e=manifest.existing,{loteId,archivoId,raizId}=e;
 const controls=(factories.createSelectControls||shared.createSelectControls)(query),plans=(factories.createPlanControls||createPlanControls)(query,profile,{userRef:manifest.actorRef,ambitoRef:manifest.ambitoRef});
 const grant={...authorization,nameCorrection:{issueKey:'DOC-131',windowId:manifest.windowId,loteId,archivoId,write:false,names:[]}};
 let phase='EXISTING_PREFLIGHT',firstError,retained,storageObservation,storagePosts=0;
 const makeDriver=factories.createDriver||shared.createDriver;
 const inner=makeDriver(auth,profile,grant,{onObservation:o=>{if(o.operation==='AvanzarLote')storageObservation=o;}});
 const driver={refreshToken:()=>inner.refreshToken(),request:async(op,r)=>{
  check(r?.loteId===loteId,'EXISTING_RESOURCE_CHANGED');
  if(op==='AvanzarLote'){check(r.recursoId===archivoId&&r.fase==='ALMACENAR'&&storagePosts===0,'EXISTING_OPERATION_FORBIDDEN');storagePosts++;}
  else check(op==='ConsultarCorreccionNombre'&&r.archivoId===archivoId,'EXISTING_OPERATION_FORBIDDEN');
  return inner.request(op,r);
 }};
 const baseline=await plans.snapshot();onReference({planId:e.planId,loteId,raizId,archivoId});
 try{
  const link=one(await query('RA','SELECT plan_id,solicitante_ref,ambito_ref,nivel_ref,version_id FROM ra_integracion_lote WHERE lote_id=? LIMIT 2',[loteId]));
  check(String(link.plan_id)===e.planId&&String(link.solicitante_ref)===manifest.actorRef&&String(link.ambito_ref)===manifest.ambitoRef&&String(link.nivel_ref)===profile.nivelRef&&String(link.version_id)===profile.versionId,'EXISTING_CONTEXT_CHANGED');
  const before=await controls.snapshot(loteId),context=parse(before.lot.contexto_doc),snapshot=parse(before.lot.config_doc);
  check(context?.UsuarioRef===manifest.actorRef&&context.AmbitoRef===manifest.ambitoRef&&context.NivelRef===profile.nivelRef&&snapshot?.VersionId===profile.versionId&&snapshot.Configuracion?.OrigenGabinete==='DA'&&String(snapshot.Configuracion.GabineteId)==='10'&&snapshot.Configuracion.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&snapshot.Configuracion.AmbitoIntegridad==='EXPEDIENTE','EXISTING_CONTEXT_CHANGED');
  check(before.lot.estado==='EN_CURSO'&&String(before.lot.detencion_solicitada)==='0'&&before.roots.length===1&&before.files.length===1&&String(before.lot.total_raices)==='1'&&String(before.lot.total_archivos)==='1','EXISTING_NOT_ELIGIBLE');
  const root=before.roots[0],file=before.files[0],identity=parse(root.identidad_expediente_doc);
  check(String(root.raiz_id)===raizId&&parse(root.datos_doc)?.NombreOriginal===profile.rootNames[0]&&root.estado==='EXPEDIENTE_CONFIRMADO'&&root.intento_activo_id==null&&id(identity?.ExpedienteId)&&id(identity?.RelacionNivelId)&&identity.NivelRef===profile.nivelRef&&identity.OrigenLogico==='RA'&&String(file.archivo_id)===archivoId&&String(file.raiz_id)===raizId&&file.estado_recepcion==='RECIBIDO'&&file.estado_efecto==='NO_INICIADO'&&file.intento_activo_id==null&&file.resultado_doc==null,'EXISTING_NOT_ELIGIBLE');
  check(!before.attempts.some(a=>['ALMACENAR','INCORPORAR'].includes(a.fase)||!['CONFIRMADO','RECHAZADO'].includes(a.estado)),'EXISTING_ATTEMPT_REQUIRES_REVIEW');
  shared.assertEffective(parse(file.valores_efectivos_doc),profile.expectations[0]);
  retained=await controls.snapshotNombre(loteId,archivoId);
  check(crypto.createHash('sha256').update(bytes).digest('hex')===manifest.fixtureSha256&&String(retained.original.contenido_hash).toLowerCase()===manifest.fixtureSha256&&String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length)&&retained.correcciones.length===1,'EXISTING_ORIGINAL_CHANGED');
  const record=parse(retained.correcciones[0].datos_doc);
  check(record.LoteId===loteId&&record.ArchivoId===archivoId&&record.RaizId===raizId&&record.UsuarioRef===manifest.actorRef&&record.AmbitoRef===manifest.ambitoRef&&record.NivelRef===profile.nivelRef&&record.NombreOriginal===manifest.originalName&&record.Nombre?.Version===1&&record.Nombre.Nombre===manifest.correctedName&&Array.isArray(record.Nombre.CamposNombre),'EXISTING_CORRECTION_CHANGED');
  const expected=structuredClone(profile.expectations[0]);
  for(const field of record.Nombre.CamposNombre){const matches=expected.indices.filter(i=>i.referencia===field);check(matches.length===1,'EXISTING_PROJECTION_CHANGED');matches[0].valor=manifest.correctedName;}
  await controls.assertNoDocuments(before);
  const expedition=one(await query('RA','SELECT e.CODIGO_UNICO,e.ALEAS_EXPEDIENTE,CAST(e.FECHA_EXTREMA_INICIAL AS CHAR) AS fecha,r.ra_pro_niveles_id_nivel AS nivel FROM expediente_archivo e INNER JOIN ra_pro_niveles_has_expediente_archivo r ON r.expediente_archivo_ID_EXPEDIENTE=e.ID_EXPEDIENTE WHERE e.ID_EXPEDIENTE=? AND r.id_registro=? AND e.ID_USUARIO_GESTION=? AND e.ID_EMPRESA_EXPEDIENTE=? LIMIT 2',[identity.ExpedienteId,identity.RelacionNivelId,manifest.actorRef,manifest.ambitoRef]));
  check(expedition.CODIGO_UNICO===profile.rootNames[0]&&expedition.ALEAS_EXPEDIENTE===profile.rootNames[0]&&expedition.fecha==='2007-02-26'&&String(expedition.nivel)===profile.nivelRef,'EXISTING_EXPEDITION_CHANGED');
  const rejection=one(await query('RA',"SELECT operacion_ref FROM ra_integracion_diagnostico WHERE lote_id=? AND archivo_id=? AND usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND fase='CORREGIR_NOMBRE' AND codigo_publico='CONFLICTO_REVISION' AND clasificacion='RECHAZO_CONOCIDO' AND certeza='INCIERTO' ORDER BY diagnostico_id LIMIT 2",[loteId,archivoId,manifest.actorRef,manifest.ambitoRef,profile.nivelRef]));
  check(/^[a-f0-9]{32}$/.test(rejection.operacion_ref||''),'EXISTING_REJECTION_MISSING');
  const readManifest={version:2,issueKey:'DOC-131',windowId:manifest.windowId,actorRef:manifest.actorRef,ambitoRef:manifest.ambitoRef,dllSha256:manifest.dllSha256,loteId,archivoId,rechazoOperacionId:rejection.operacion_ref,rechazoCerteza:'INCIERTO',rechazoCodigo:'CONFLICTO_REVISION'};
  const readGrant={environment:true,account:true,select:true,effects:false,discardable:false,diagnosticWindow:{...readManifest,nivelRef:profile.nivelRef}};
  const read=makeDriver(auth,profile,readGrant,{readOnly:true});await read.refreshToken();
  phase='HISTORY_LOOKUP';const request={nivelRef:profile.nivelRef,loteId,tipoRecurso:'ARCHIVO',recursoId:archivoId,operacionId:rejection.operacion_ref,tamanoPagina:1};
  const rejected=await read.request('ConsultarDiagnosticosImportacion',request),row=one(rejected?.elementos);
  check(rejected.disponible===true&&row.operacionId===rejection.operacion_ref&&row.loteId===loteId&&row.archivoId===archivoId&&row.codigo==='CONFLICTO_REVISION'&&row.clasificacion==='RECHAZO_CONOCIDO'&&row.certezaObservada==='INCIERTO','EXISTING_REJECTION_MISSING');
  await driver.refreshToken();phase='STORAGE_LOOKUP';
  const current=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});
  check(current.elegible===true&&current.nombreOriginal===manifest.originalName&&current.nombreEfectivo===manifest.correctedName&&current.versionCorreccion===1&&current.revisionArchivo===Number(file.revision)&&current.revisionLote===Number(before.lot.revision),'EXISTING_CORRECTION_CHANGED');
  phase='STORAGE_COMMAND';
  const stored=await driver.request('AvanzarLote',{loteId,recursoId:archivoId,fase:'ALMACENAR',revisionEsperada:current.revisionArchivo,claveOperacion:crypto.randomBytes(16).toString('hex')});
  check(stored.loteId===loteId&&stored.archivoId===archivoId,'EXISTING_STORAGE_SCOPE_CHANGED');
  phase='STORAGE_PROOF';const view=await controls.snapshot(loteId);await verifyCorrectedNameStorage(controls,view,raizId,stored,expected,manifest.correctedName);
  const attempts=view.attempts.filter(a=>a.fase==='ALMACENAR'&&String(a.archivo_id)===archivoId);check(attempts.length===1&&attempts[0].estado==='CONFIRMADO','EXISTING_SINGLE_WRITER_NOT_PROVEN');
  const bindings=await query('RA','SELECT n.intento_id,n.version,n.datos_doc FROM ra_integracion_intento_nombre n INNER JOIN ra_integracion_intento i ON i.intento_id=n.intento_id WHERE i.lote_id=? AND n.archivo_id=? ORDER BY n.intento_id LIMIT 2',[loteId,archivoId]);
  const binding=one(bindings);check(String(binding.intento_id)===String(attempts[0].intento_id)&&Number(binding.version)===1&&parse(binding.datos_doc)?.Nombre?.Nombre===manifest.correctedName,'EXISTING_STORAGE_BINDING_CHANGED');
  check(storageObservation?.ok===true&&storageObservation.httpStatus===200&&storageObservation.persistence==='REGISTRADO','EXISTING_STORAGE_DIAGNOSTIC_MISSING');
  readManifest.confirmacionOperacionId=storageObservation.operationId;readGrant.diagnosticWindow.confirmacionOperacionId=storageObservation.operationId;
  phase='HISTORY_PROOF';const proof=await history.runReadWindow({driver:read,query,manifest:readManifest,profile,verifyReopen:false});
  return {status:'PASS',windowId:manifest.windowId,loteId,archivoId,continuation:true,plans:0,lots:0,roots:0,receipts:0,documents:1,corrections:0,historyRead:proof.historyRead,cursorVerified:proof.cursorVerified,businessUnchanged:proof.businessUnchanged,storageByIds:true,originalPreserved:true,singleWriter:true,newSessionRead:false,reopenUnchanged:false,otherAccount:false,lostAck:false};
 }catch(error){firstError=error;throw error;}
 finally{
  let status='FAILED';try{
   const after=await plans.snapshot();for(const key of ['plans','lots','roots'])check(after[key]===baseline[key],'EXISTING_NEW_RESOURCE_FOUND');
   const delta=BigInt(after.documents)-BigInt(baseline.documents);check(delta>=0n&&delta<=1n&&(firstError||delta===1n),'EXISTING_DOCUMENT_BUDGET');
   if(retained){const fresh=await controls.snapshotNombre(loteId,archivoId);check(JSON.stringify(fresh.original)===JSON.stringify(retained.original)&&JSON.stringify(fresh.correcciones)===JSON.stringify(retained.correcciones)&&fresh.detencion===retained.detencion,'EXISTING_ORIGINAL_CHANGED');}
   status='COMPLETE';
  }catch(error){if(!firstError)throw error;}
  finally{onControl({kind:'POSTFLIGHT',status,phase});}
 }
}
function safeResult(line,m){
 const prefix='DOC111_EGRESOS_RESULT=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!line.startsWith(prefix))return null;let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
 const flags=['continuation','historyRead','cursorVerified','businessUnchanged','storageByIds','originalPreserved','singleWriter'],zero=['plans','lots','roots','receipts','corrections'];
 if(m?.version!==2||r.status!=='PASS'||r.windowId!==m.windowId||r.loteId!==m.existing.loteId||r.archivoId!==m.existing.archivoId||r.documents!==1||!zero.every(k=>r[k]===0)||!flags.every(k=>r[k]===true)||!['newSessionRead','reopenUnchanged','otherAccount','lostAck'].every(k=>r[k]===false)||r.budget?.sessions!==1||r.budget.stopped!==false||!['http','select'].every(k=>Number.isInteger(r.budget[k])&&r.budget[k]>0&&r.budget[k]<=egresos.LIMITS[k])||!/^[a-f0-9]{40}$/.test(r.head||'')||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(r[k]||''))||r.dllSha256!==m.dllSha256)return null;
 return {status:'PASS',windowId:r.windowId,loteId:r.loteId,archivoId:r.archivoId,documents:1,...Object.fromEntries(zero.map(k=>[k,0])),...Object.fromEntries(flags.map(k=>[k,true])),newSessionRead:false,reopenUnchanged:false,otherAccount:false,lostAck:false,budget:{http:r.budget.http,select:r.budget.select,sessions:1,stopped:false},head:r.head,codeSha256:r.codeSha256,driverSha256:r.driverSha256,dllSha256:r.dllSha256};
}
module.exports={runExistingWindow,safeResult};
