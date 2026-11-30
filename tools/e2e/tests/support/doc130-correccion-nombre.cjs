'use strict';
// Escenario DOC130 sobre DOC111/114/117. No crea sesión, transporte ni escritor.
const crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs');
const {createPlanControls}=require('./doc114-plan-importacion.cjs');
const {verifyCorrectedNameStorage}=require('./doc117-almacenamiento.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_NAME_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const key=()=>crypto.randomBytes(16).toString('hex');
function validateWindow(m,profile){
 shared.validateProfile(profile);
 const fields=['version','issueKey','windowId','actorRef','ambitoRef','originalName','correctedName','motivo','dllSha256'];
 check(m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===fields.length&&Object.keys(m).every(k=>fields.includes(k)),'WINDOW_INVALID');
 check(m.version===1&&m.issueKey==='DOC-130'&&/^[a-f0-9]{32}$/.test(m.windowId)&&id(m.actorRef)&&id(m.ambitoRef)&&/^[a-f0-9]{64}$/.test(m.dllSha256),'WINDOW_INVALID');
 check(['LOTE','EXPEDIENTE'].includes(profile.mode)&&profile.rootNames[0].startsWith('DOC130-'+m.windowId.slice(0,12)+'-'),'FIXTURE_SCOPE_INVALID');
 for(const name of [m.originalName,m.correctedName])shared.nameCorrectionRequest({loteId:'1',archivoId:'1',revisionArchivoEsperada:1,revisionLoteEsperada:1,versionCorreccionEsperada:0,claveOperacion:'check',nombrePropuesto:name,motivo:m.motivo},true);
 check(/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,119}\.pdf$/.test(m.originalName)&&m.originalName!==m.correctedName,'FIXTURE_SCOPE_INVALID');
 return m;
}
async function runSingleFileWindow({auth,profile,bytes,manifest,authorization,query,onReference=()=>{},onControl=()=>{},factories={}}){
 validateWindow(manifest,profile);shared.assertAuthorizations(authorization);
 check(authorization.nameWindow===manifest.windowId,'AUTHORIZATION_REQUIRED');
 const controls=(factories.createSelectControls||shared.createSelectControls)(query);
 const planControls=(factories.createPlanControls||createPlanControls)(query,profile,{userRef:manifest.actorRef,ambitoRef:manifest.ambitoRef});
 const grant={...authorization};
 const driver=(factories.createDriver||shared.createDriver)(auth,profile,grant);
 const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'INVENTORY_CHANGED');return rows[0];};
 const rootName=profile.rootNames[0];let loteId,archivoId,firstError;
 await driver.refreshToken();
 const baseline=await planControls.snapshot();
 try{
  const opened=await driver.request('AbrirImportacion',{nivelRef:profile.nivelRef});check(opened.nivelRef===profile.nivelRef,'DESTINATION_CHANGED');
  const request={nivelRef:profile.nivelRef,versionId:profile.versionId,raices:[{seleccionId:'s1',idCliente:'r1',nombre:rootName}],archivos:[{idCliente:'a1',raizIdCliente:'r1',nombre:manifest.originalName,rutaRelativa:rootName+'/'+manifest.originalName,bytes:String(bytes.length),ultimaModificacionLocal:'0'}]};
  if(profile.fechaInicialImportacion!==undefined)request.raices[0].fechaInicialImportacion=profile.fechaInicialImportacion;
  const plan=await driver.request('PrepararPlan',request);
  check(id(plan.planId),'PLAN_INVALID');onReference({planId:plan.planId});
  check(plan.resultado?.PuedeConfirmar===true&&plan.resultado.UnidadesElegibles?.length===1&&plan.snapshot?.VersionId===profile.versionId&&plan.snapshot.Configuracion?.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&plan.snapshot.Configuracion.AmbitoIntegridad===profile.mode,'PLAN_NOT_ELIGIBLE');
  await planControls.verifyPlan(plan,request); // Identidad, manifiesto y huella antes de confirmar.
  const lot=await driver.request('ConfirmarPlan',{planId:plan.planId,revisionEsperada:plan.revision,planHashEsperado:plan.planHash,claveConfirmacion:key()});
  check(id(lot.loteId),'LOT_INVALID');loteId=lot.loteId;onReference({planId:plan.planId,loteId});
  let root=one(await driver.pages(loteId,'RAICES')),file=one(await driver.pages(loteId,'ARCHIVOS'));
  check(root.idCliente==='r1'&&file.idCliente==='a1'&&id(root.recursoId)&&id(file.recursoId),'INVENTORY_CHANGED');
  archivoId=file.recursoId;onReference({loteId,archivoId,raizId:root.recursoId});
  grant.nameCorrection={issueKey:'DOC-130',windowId:manifest.windowId,loteId,archivoId,write:true,names:[manifest.correctedName]};
  await driver.receive(loteId,file,bytes,manifest.originalName);
  root=one(await driver.pages(loteId,'RAICES'));
  const created=await driver.request('AvanzarLote',{loteId,recursoId:root.recursoId,fase:'CREAR_EXPEDIENTE',revisionEsperada:root.revision,claveOperacion:key()});
  check(created.estado==='CONFIRMADO'&&id(created.expedienteId)&&id(created.relacionNivelId),'CREATION_NOT_CONFIRMED');
  file=one(await driver.pages(loteId,'ARCHIVOS'));
  check((await driver.request('AvanzarLote',{loteId,recursoId:archivoId,fase:'MATERIALIZAR_VALORES',revisionEsperada:file.revision,claveOperacion:key()})).estado==='CONFIRMADO','VALUES_NOT_CONFIRMED');
  const initial=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});
  check(initial.elegible===true&&initial.nombreOriginal===manifest.originalName&&initial.nombreEfectivo===manifest.originalName&&initial.versionCorreccion===0,'INITIAL_NAME_INVALID');
  const retained=await controls.snapshotNombre(loteId,archivoId);
  check(String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length)&&String(retained.original.contenido_hash).toLowerCase()===crypto.createHash('sha256').update(bytes).digest('hex'),'RECEIVED_BYTES_CHANGED');
  const correction={loteId,archivoId,revisionArchivoEsperada:initial.revisionArchivo,revisionLoteEsperada:initial.revisionLote,versionCorreccionEsperada:0,claveOperacion:key(),nombrePropuesto:manifest.correctedName,motivo:manifest.motivo};
  await shared.runNameCorrectionRoundTrip(driver,controls,correction,grant);
  const beforeStore=await controls.snapshotNombre(loteId,archivoId);
  const expected=structuredClone(profile.expectations[0]);
  const record=JSON.parse(beforeStore.correcciones.at(-1).datos_doc);
  check(record.LoteId===loteId&&record.ArchivoId===archivoId&&record.UsuarioRef===manifest.actorRef&&record.AmbitoRef===manifest.ambitoRef&&record.ClaveOperacion===correction.claveOperacion&&record.Nombre?.Nombre===manifest.correctedName&&record.Nombre.Version===1&&Array.isArray(record.Nombre.CamposNombre),'CORRECTION_BINDING_INVALID');
  for(const field of record.Nombre.CamposNombre){const matches=expected.indices.filter(i=>i.referencia===field);check(matches.length===1,'PROJECTION_NOT_EXPECTED');matches[0].valor=manifest.correctedName;}
  file=one(await driver.pages(loteId,'ARCHIVOS'));
  const stored=await driver.request('AvanzarLote',{loteId,recursoId:archivoId,fase:'ALMACENAR',revisionEsperada:file.revision,claveOperacion:key()});
  check(stored.archivoId===archivoId&&stored.loteId===loteId,'STORAGE_SCOPE_CHANGED');
  const view=await controls.snapshot(loteId);
  await verifyCorrectedNameStorage(controls,view,root.recursoId,stored,expected,manifest.correctedName);
  const afterStore=await controls.snapshotNombre(loteId,archivoId);
  check(JSON.stringify(beforeStore.original)===JSON.stringify(afterStore.original)&&beforeStore.detencion===afterStore.detencion,'ORIGINAL_CHANGED');
  const confirmed=view.attempts.filter(t=>t.fase==='ALMACENAR'&&String(t.archivo_id)===archivoId);
  check(confirmed.length===1&&confirmed[0].estado==='CONFIRMADO','SINGLE_WRITER_NOT_PROVEN');
  return {status:'PASS',mode:profile.mode,windowId:manifest.windowId,loteId,archivoId,roots:1,documents:1,corrections:1,ownerRead:true,roundTrip:true,storageByIds:true,originalPreserved:true,concurrency:false,otherAccount:false,recovery:false};
 }catch(error){firstError=error;throw error;}
 finally{
  // Controles finales independientes; nunca reenvían un comando fallido.
  let postflight='FAILED';
  try{const after=await planControls.snapshot();onControl({kind:'COUNTS',baseline,after});for(const field of ['plans','lots','roots','documents']){const delta=BigInt(after[field])-BigInt(baseline[field]);check(delta>=0n&&delta<=1n&&(firstError||delta===1n),'EFFECT_BUDGET_EXCEEDED');}if(loteId&&archivoId)await controls.snapshotNombre(loteId,archivoId);postflight='COMPLETE';}
  catch(error){if(!firstError)throw error;}
  finally{onControl({kind:'POSTFLIGHT',status:postflight});}
 }
}
function safeNameFailureCode(error){
 const message=error?.message||'';
 if(/^DOC111_[A-Z_]{3,70}$/.test(message))return message;
 if(message==='DOC117_CORRECTED_DOCUMENT_NOT_CONFIRMED')return 'DOC111_NAME_STORAGE_RESPONSE_NOT_CONFIRMED';
 if(/^DOC114_[A-Z_]{3,70}$/.test(message))return 'DOC111_NAME_PLAN_CONTROL_FAILED';
 if(error instanceof TypeError)return 'DOC111_NAME_CHECK_TYPE_ERROR';
 if(error instanceof SyntaxError)return 'DOC111_NAME_STORED_JSON_INVALID';
 return 'DOC111_NAME_CHECK_FAILED';
}
module.exports={validateWindow,runSingleFileWindow,safeNameFailureCode};
