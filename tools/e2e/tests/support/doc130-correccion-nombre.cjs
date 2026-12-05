'use strict';
// Escenario DOC130 sobre DOC111/114/117. No crea sesión, transporte ni escritor.
const crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs');
const {createPlanControls}=require('./doc114-plan-importacion.cjs');
const {verifyCorrectedNameStorage}=require('./doc117-almacenamiento.cjs');
const {runNameCorrectionRace,runNameCorrectionLostAck,suppressCorrectionResponse}=require('./doc130-name-race.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_NAME_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const key=()=>crypto.randomBytes(16).toString('hex');
function validateWindow(m,profile){
 if(m?.issueKey==='DOC-132')return require('./doc132-nombre-listado.cjs').validateWindow(m,profile);
 if(m?.issueKey==='DOC-131')return require('./doc131-egresos.cjs').validateWindow(m,profile);
 if(m?.version===3)return require('./doc130-name-continuation.cjs').validateExistingWindow(m,profile);
 shared.validateProfile(profile);
 const fields=['version','issueKey','windowId','actorRef','ambitoRef','originalName','correctedName','motivo','dllSha256'];
 if(m?.version===2)fields.push('raceNames','lostAckName');
 check(m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===fields.length&&Object.keys(m).every(k=>fields.includes(k)),'WINDOW_INVALID');
 check([1,2].includes(m.version)&&m.issueKey==='DOC-130'&&/^[a-f0-9]{32}$/.test(m.windowId)&&id(m.actorRef)&&id(m.ambitoRef)&&/^[a-f0-9]{64}$/.test(m.dllSha256),'WINDOW_INVALID');
 check(['LOTE','EXPEDIENTE'].includes(profile.mode)&&profile.rootNames[0].startsWith('DOC130-'+m.windowId.slice(0,12)+'-'),'FIXTURE_SCOPE_INVALID');
 const names=[m.originalName,m.correctedName];
 if(m.version===2){check(Array.isArray(m.raceNames)&&m.raceNames.length===2,'WINDOW_INVALID');names.push(...m.raceNames,m.lostAckName);check(new Set(names).size===5,'WINDOW_INVALID');}
 for(const name of names)shared.nameCorrectionRequest({loteId:'1',archivoId:'1',revisionArchivoEsperada:1,revisionLoteEsperada:1,versionCorreccionEsperada:0,claveOperacion:'check',nombrePropuesto:name,motivo:m.motivo},true);
 check(/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,119}\.pdf$/.test(m.originalName)&&m.originalName!==m.correctedName,'FIXTURE_SCOPE_INVALID');
 return m;
}
async function runSingleFileWindow({auth,peerAuth,profile,bytes,manifest,authorization,query,onReference=()=>{},onControl=()=>{},beforeCorrection,factories={}}){
 validateWindow(manifest,profile);shared.assertAuthorizations(authorization);
 const extended=manifest.issueKey==='DOC-130'&&manifest.version===2;
 const indices=manifest.issueKey==='DOC-132'&&manifest.version===5;
 if(indices)check(authorization.indicesWindow===manifest.windowId,'AUTHORIZATION_REQUIRED');
 check(manifest.issueKey==='DOC-131'?authorization.egresosWindow===manifest.windowId&&typeof beforeCorrection==='function':authorization.nameWindow===manifest.windowId,'AUTHORIZATION_REQUIRED');
 if(authorization.diagnosticFaultWindow!==undefined)check(manifest.issueKey==='DOC-132'&&authorization.diagnosticFaultWindow===manifest.windowId&&typeof beforeCorrection==='function','AUTHORIZATION_REQUIRED');
 if(extended)check(peerAuth&&peerAuth!==auth&&authorization.nameExtendedWindow===manifest.windowId,'EXTENDED_AUTHORIZATION_REQUIRED');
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
  grant.nameCorrection={issueKey:manifest.issueKey,windowId:manifest.windowId,loteId,archivoId,write:true,names:extended?[manifest.correctedName,...manifest.raceNames,manifest.lostAckName]:[manifest.correctedName]};
  if(indices)grant.indicesUpload={windowId:manifest.windowId,loteId,archivoId,nombre:manifest.originalName,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
  await driver.receive(loteId,file,bytes,manifest.originalName);
  root=one(await driver.pages(loteId,'RAICES'));
  const created=await driver.request('AvanzarLote',{loteId,recursoId:root.recursoId,fase:'CREAR_EXPEDIENTE',revisionEsperada:root.revision,claveOperacion:key()});
  check(created.estado==='CONFIRMADO'&&id(created.expedienteId)&&id(created.relacionNivelId),'CREATION_NOT_CONFIRMED');
  file=one(await driver.pages(loteId,'ARCHIVOS'));
  check((await driver.request('AvanzarLote',{loteId,recursoId:archivoId,fase:'MATERIALIZAR_VALORES',revisionEsperada:file.revision,claveOperacion:key()})).estado==='CONFIRMADO','VALUES_NOT_CONFIRMED');
  const retained=await controls.snapshotNombre(loteId,archivoId);
  check(String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length)&&String(retained.original.contenido_hash).toLowerCase()===crypto.createHash('sha256').update(bytes).digest('hex'),'RECEIVED_BYTES_CHANGED');
  let correction;
  if(indices){correction=await require('./doc132-indices-window.cjs').correct({driver,controls,grant,manifest,loteId,archivoId});}
  else{
   const initial=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});
   check(initial.elegible===true&&initial.nombreOriginal===manifest.originalName&&initial.nombreEfectivo===manifest.originalName&&initial.versionCorreccion===0,'INITIAL_NAME_INVALID');
   correction={loteId,archivoId,revisionArchivoEsperada:initial.revisionArchivo,revisionLoteEsperada:initial.revisionLote,versionCorreccionEsperada:0,claveOperacion:key(),nombrePropuesto:manifest.correctedName,motivo:manifest.motivo};
   if(manifest.issueKey==='DOC-131'||authorization.diagnosticFaultWindow===manifest.windowId)await beforeCorrection({driver,controls,correction,grant});
   await shared.runNameCorrectionRoundTrip(driver,controls,correction,grant);
  }
  if(extended){
   const peer=(factories.createDriver||shared.createDriver)(peerAuth,profile,grant);await peer.refreshToken();
   const command=(current,name)=>({loteId,archivoId,revisionArchivoEsperada:current.revisionArchivo,revisionLoteEsperada:current.revisionLote,versionCorreccionEsperada:current.versionCorreccion,claveOperacion:key(),nombrePropuesto:name,motivo:manifest.motivo});
   const current=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});
   await runNameCorrectionRace({driver,peer,controls,requests:manifest.raceNames.map(name=>command(current,name)),authorization:grant});
   const next=await driver.request('ConsultarCorreccionNombre',{loteId,archivoId});
   const request=command(next,manifest.lostAckName);
   await runNameCorrectionLostAck({driver,controls,request,authorization:grant,createLostDriver:checkpoint=>{
    const loss=suppressCorrectionResponse({auth,profile,request,checkpoint});
    const lostDriver=(factories.createDriver||shared.createDriver)(loss.session,profile,grant);
    // Obtiene token de la página existente; no crea otra sesión/login.
    return {driver:{request:async(...args)=>{await lostDriver.refreshToken();return lostDriver.request(...args);}},wasDropped:loss.wasDropped};
   }});
  }
  const beforeStore=await controls.snapshotNombre(loteId,archivoId);
  const effectiveName=extended?manifest.lostAckName:manifest.correctedName,corrections=extended?3:1;
  const expected=structuredClone(profile.expectations[0]);
  if(indices)for(const change of correction.cambios){const item=one(expected.indices.filter(i=>i.referencia===change.destinoRef));check(item.valor===change.valorPropuesto,'INDICES_EXPECTATION_CHANGED');}
  const record=JSON.parse(beforeStore.correcciones.at(-1).datos_doc);
  check(record.LoteId===loteId&&record.ArchivoId===archivoId&&record.UsuarioRef===manifest.actorRef&&record.AmbitoRef===manifest.ambitoRef&&(extended||(indices?/^INDICES_[a-f0-9]{56}$/.test(record.ClaveOperacion):record.ClaveOperacion===correction.claveOperacion))&&record.Nombre?.Nombre===effectiveName&&record.Nombre.Version===corrections&&beforeStore.correcciones.length===corrections&&Array.isArray(record.Nombre.CamposNombre),'CORRECTION_BINDING_INVALID');
  for(const field of record.Nombre.CamposNombre){const matches=expected.indices.filter(i=>i.referencia===field);check(matches.length===1,'PROJECTION_NOT_EXPECTED');matches[0].valor=effectiveName;}
  file=one(await driver.pages(loteId,'ARCHIVOS'));
  const stored=await driver.request('AvanzarLote',{loteId,recursoId:archivoId,fase:'ALMACENAR',revisionEsperada:file.revision,claveOperacion:key()});
  check(stored.archivoId===archivoId&&stored.loteId===loteId,'STORAGE_SCOPE_CHANGED');
  const view=await controls.snapshot(loteId);
 await verifyCorrectedNameStorage(controls,view,root.recursoId,stored,expected,effectiveName,manifest.issueKey==='DOC-132'?manifest.listingName:undefined);
  const afterStore=await controls.snapshotNombre(loteId,archivoId);
  check(JSON.stringify(beforeStore.original)===JSON.stringify(afterStore.original)&&beforeStore.detencion===afterStore.detencion,'ORIGINAL_CHANGED');
  const confirmed=view.attempts.filter(t=>t.fase==='ALMACENAR'&&String(t.archivo_id)===archivoId);
  check(confirmed.length===1&&confirmed[0].estado==='CONFIRMADO','SINGLE_WRITER_NOT_PROVEN');
  return {status:'PASS',mode:profile.mode,windowId:manifest.windowId,loteId,archivoId,roots:1,documents:1,corrections,ownerRead:true,roundTrip:true,storageByIds:true,originalPreserved:true,concurrency:extended,lostAck:extended,otherAccount:false,recovery:false};
 }catch(error){firstError=error;throw error;}
 finally{
  // Controles finales independientes; nunca reenvían un comando fallido.
  let postflight='FAILED';
  try{const after=await planControls.snapshot();onControl({kind:'COUNTS',baseline,after});for(const field of ['plans','lots','roots','documents']){const wanted=field==='plans'&&factories.expectedNewPlans?factories.expectedNewPlans():1;check([0,1].includes(wanted),'EFFECT_BUDGET_INVALID');const delta=BigInt(after[field])-BigInt(baseline[field]);check(delta>=0n&&delta<=1n&&(firstError||delta===BigInt(wanted)),'EFFECT_BUDGET_EXCEEDED');}if(loteId&&archivoId)await controls.snapshotNombre(loteId,archivoId);postflight='COMPLETE';}
  catch(error){if(!firstError)throw error;}
  finally{onControl({kind:'POSTFLIGHT',status:postflight});}
 }
}
function safeNameFailureCode(error){
 const message=error?.message||'';
 if(/^DOC111_[A-Z_]{3,70}$/.test(message))return message;
 const transport=/^DOC110_TRANSPORT_FAILED: (ConsultarCorreccionNombre|CorregirNombreArchivo|AvanzarLote); resultado no confirmado\. Sin reintento automático\.$/.exec(message);
 if(transport)return {ConsultarCorreccionNombre:'DOC111_NAME_TRANSPORT_LOOKUP',CorregirNombreArchivo:'DOC111_NAME_TRANSPORT_CORRECTION',AvanzarLote:'DOC111_NAME_TRANSPORT_ADVANCE'}[transport[1]];
 if(message==='DOC117_CORRECTED_DOCUMENT_NOT_CONFIRMED')return 'DOC111_NAME_STORAGE_RESPONSE_NOT_CONFIRMED';
 if(/^DOC114_[A-Z_]{3,70}$/.test(message))return 'DOC111_NAME_PLAN_CONTROL_FAILED';
 if(error instanceof TypeError)return 'DOC111_NAME_CHECK_TYPE_ERROR';
 if(error instanceof SyntaxError)return 'DOC111_NAME_STORED_JSON_INVALID';
 return 'DOC111_NAME_CHECK_FAILED';
}
module.exports={validateWindow,runSingleFileWindow,safeNameFailureCode};
