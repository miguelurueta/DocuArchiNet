'use strict';
// Continuación acotada del runner DOC111: nunca prepara ni confirma otro lote.
const shared=require('./doc111-importacion-carpetas.cjs'),{validateScope}=require('../../scripts/support/doc132-reception-candidate.cjs'),{equalProfileData:equal}=require('./doc111-partial-profile.cjs'),crypto=require('node:crypto');
const check=(ok,c)=>{if(!ok)throw Error('DOC132_RECEPTION_'+c);},one=rows=>{check(Array.isArray(rows)&&rows.length===1,'NOT_UNIQUE');return rows[0];},parse=v=>typeof v==='string'?JSON.parse(v):v,id=v=>/^[1-9][0-9]{0,9}$/.test(String(v||''));
async function readExistingLot({scope,profile,controls}){
 validateScope(scope);check(scope.continuation,'CONTINUATION_REQUIRED');const s=scope.continuation,view=await controls.snapshot(s.loteId),context=parse(view.lot.contexto_doc),snapshot=parse(view.lot.config_doc),config=snapshot?.Configuracion;
 check(String(view.lot.lote_id)===s.loteId&&String(view.lot.plan_id)===s.planId&&view.lot.estado==='EN_CURSO'&&String(view.lot.detencion_solicitada)==='0'&&String(view.lot.total_raices)==='1'&&String(view.lot.total_archivos)==='2'&&String(view.lot.total_bytes)===String(BigInt(scope.bytes)*2n),'EXISTING_LOT_CHANGED');
 check(context.UsuarioRef==='141'&&context.AmbitoRef==='2'&&context.NivelRef==='7'&&snapshot.PerfilId==='35'&&snapshot.VersionId==='56'&&config.GabineteId===43&&config.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&config.AmbitoIntegridad==='EXPEDIENTE'&&equal(config.NombreListadoDocumental,{Modo:'SEGMENTOS',Posiciones:[2],QuitarExtension:true,Separador:'-'})&&snapshot.Reglas.length===6&&snapshot.Reglas.every(r=>r.Proveedor==null&&r.FuenteTipo!=='PROVEEDOR'),'EXISTING_CONFIGURATION_CHANGED');
 const root=one(view.roots),identity=parse(root.identidad_expediente_doc),rootData=parse(root.datos_doc);
 check(String(root.raiz_id)===s.raizId&&root.cliente_raiz_id==='r1'&&rootData.NombreOriginal===scope.rootName&&root.intento_activo_id==null&&id(identity?.ExpedienteId)&&id(identity?.RelacionNivelId)&&identity.NivelRef==='7'&&identity.OrigenLogico==='RA','EXISTING_ROOT_CHANGED');
 check(view.files.length===2&&!view.attempts.some(a=>a.fase==='ALMACENAR'||a.fin_utc==null)&&view.attempts.some(a=>a.fase==='CREAR_EXPEDIENTE'&&a.estado==='CONFIRMADO'&&String(a.raiz_id)===s.raizId)&&!view.events.some(e=>/CORREGIR|RECUPER|RECONCIL|LIMPIEZA/.test(e.accion)),'EXISTING_ATTEMPTS_CHANGED');
 const originals=[];
 for(let n=0;n<2;n++){
  const fileId=n?s.archivoB:s.archivoA,file=one(view.files.filter(f=>String(f.archivo_id)===fileId));
  check(String(file.raiz_id)===s.raizId&&file.cliente_archivo_id==='a'+(n+1)&&String(file.bytes_previstos)===scope.bytes&&file.estado_efecto==='NO_INICIADO'&&file.estado_recepcion===(n?'PENDIENTE':'RECIBIDO')&&file.intento_activo_id==null&&file.resultado_doc==null&&String(file.revision)===(n?'1':'4'),'EXISTING_FILE_CHANGED');
  const original=await controls.snapshotIndices(s.loteId,fileId),source=original.original,origin=parse(source.origen_doc);
  check(origin.IdCliente==='a'+(n+1)&&origin.Nombre===scope.fileNames[n]&&origin.RutaRelativa===scope.rootName+'/'+scope.fileNames[n]&&String(source.bytes_previstos)===scope.bytes&&original.correcciones.length===0&&original.indicesCorrecciones.length===0&&original.indicesVinculos.length===0,'EXISTING_SOURCE_CHANGED');
  if(n===0){check(String(source.bytes_recibidos)===scope.bytes&&String(source.contenido_hash).toLowerCase()===scope.contentSha256&&typeof source.staging_ref==='string'&&source.staging_ref.length>0,'EXISTING_ORIGINAL_CHANGED');shared.assertEffective(parse(file.valores_efectivos_doc),profile.expectations[n]);}
  else check(source.bytes_recibidos==null&&source.contenido_hash==null&&source.staging_ref==null,'SECOND_RECEIVED_EARLY');
  shared.assertEffective(parse(source.plan_valores_doc),profile.expectations[n]);originals.push(original);
 }
 await controls.assertNoDocuments(view);return{view,originals};
}
function requirePersistedUncertain(view,scope,proof){
 const s=scope.continuation,file=one(view.files.filter(f=>String(f.archivo_id)===s.archivoA)),attempt=one(view.attempts.filter(a=>String(a.archivo_id)===s.archivoA&&a.fase==='ALMACENAR')),b=one(view.files.filter(f=>String(f.archivo_id)===s.archivoB)),result=parse(attempt.evidencia_doc);
 check(view.lot.estado==='PENDIENTE_VERIFICACION'&&String(view.lot.detencion_solicitada)==='0'&&file.estado_recepcion==='RECIBIDO'&&file.estado_efecto==='INCIERTO'&&String(file.intento_activo_id)===String(attempt.intento_id)&&attempt.estado==='INCIERTO'&&attempt.fin_utc==null&&result.Estado==='INCIERTO'&&equal(parse(file.resultado_doc),result),'UNCERTAINTY_NOT_RETAINED');
 check(proof.Version===2&&proof.Origen==='SERVIDOR'&&proof.Fase==='RETORNO_OBSERVADO'&&proof.Inicio.LoteId===s.loteId&&proof.Inicio.ArchivoId===s.archivoA&&proof.Inicio.IntentoId===String(attempt.intento_id)&&id(proof.Retorno.DocumentoId)&&id(proof.Retorno.InventarioId)&&proof.Retorno.DocumentoId===result.DocumentoId&&proof.Retorno.InventarioId===result.InventarioId,'DURABLE_RETURN_REQUIRED');
 check(b.estado_efecto==='NO_INICIADO'&&b.intento_activo_id==null&&!view.attempts.some(a=>String(a.archivo_id)===s.archivoB&&a.fase==='ALMACENAR'),'SECOND_WRITER_FOUND');
 const events=view.events.filter(e=>String(e.intento_id)===String(attempt.intento_id));
 check(events.filter(e=>e.accion==='OBSERVAR_RETORNO_DOCUMENTAL').length===1&&events.filter(e=>e.accion==='RESULTADO_ALMACENAMIENTO_V2'&&e.codigo==='RESULTADO_INCIERTO').length===1&&!view.events.some(e=>/RECUPER|RECONCIL/.test(e.accion)),'PERSISTED_RESULT_REQUIRED');
 return{file,attempt,events,proof};
}
async function runContinuation({scope,profile,bytes,authorization,driver,controls,plans,fault,onReference=()=>{}}){
 require('./doc132-reception-window.cjs').validate(scope,profile,bytes,authorization);const s=scope.continuation;check(s,'CONTINUATION_REQUIRED');await fault.assertReady(scope);
 const baseline=await plans.snapshot(),publication=await plans.publication();await readExistingLot({scope,profile,controls});
 onReference({planId:s.planId,loteId:s.loteId,raizId:s.raizId,archivoA:s.archivoA,archivoB:s.archivoB});await driver.refreshToken();
 check((await driver.request('AbrirImportacion',{nivelRef:'7'})).nivelRef==='7','DESTINATION_CHANGED');check((await driver.request('ConsultarLote',{loteId:s.loteId})).procesamientoIndependiente===true,'INDEPENDENCE_NOT_PROVEN');
 const files=await driver.pages(s.loteId,'ARCHIVOS'),a=one(files.filter(f=>f.recursoId===s.archivoA)),b=one(files.filter(f=>f.recursoId===s.archivoB));check(files.length===2&&a.idCliente==='a1'&&b.idCliente==='a2'&&a.revision===4&&b.revision===1,'EXISTING_FILE_CHANGED');
 // Revalidar SELECT tras abrir la sesión, antes de consumir el único escritor.
 await readExistingLot({scope,profile,controls});authorization.receptionStorage={issueKey:'DOC-132',windowId:scope.windowId,loteId:s.loteId,archivoId:s.archivoA};let uncertain=false;
 try{uncertain=(await driver.request('AvanzarLote',{loteId:s.loteId,recursoId:s.archivoA,fase:'ALMACENAR',revisionEsperada:a.revision,claveOperacion:crypto.randomBytes(16).toString('hex')}))?.estado==='INCIERTO';}catch(e){if(e.httpStatus===409&&e.serverCode==='RESULTADO_INCIERTO')uncertain=true;else throw e;}
 check(uncertain,'PERSISTED_UNCERTAINTY_NOT_OBSERVED');const marker=await fault.readProof();check(marker.windowId===scope.windowId&&marker.loteId===s.loteId&&marker.archivoId===s.archivoA&&equal(marker.confirmacion,{callbacks:1,verificada:true,retenidas:1,cerrado:true,ocupado:false}),'CONFIRMATION_NOT_WITHHELD');
 const before=await controls.snapshot(s.loteId),proof=await controls.durableReturn(s.loteId,s.archivoA,marker.intentoId),retained=requirePersistedUncertain(before,scope,proof);check(String(retained.attempt.intento_id)===marker.intentoId,'ATTEMPT_CHANGED');
 check(one(before.files.filter(f=>String(f.archivo_id)===s.archivoB)).estado_recepcion==='PENDIENTE','SECOND_RECEIVED_EARLY');
 const physical={DocumentoId:proof.Retorno.DocumentoId,InventarioId:proof.Retorno.InventarioId};await controls.verifyKnownDocument(before,s.raizId,physical,profile.expectations[0],scope.fileNames[0],'7000000001');
 const original=await controls.snapshotIndices(s.loteId,s.archivoA);check((await driver.request('ConsultarLote',{loteId:s.loteId})).procesamientoIndependiente===true,'INDEPENDENCE_NOT_PROVEN');
 const freshB=one((await driver.pages(s.loteId,'ARCHIVOS')).filter(f=>f.recursoId===s.archivoB));check(freshB.idCliente==='a2'&&freshB.revision===1,'SECOND_RECEIVED_EARLY');await fault.assertReady(scope);await driver.receive(s.loteId,freshB,bytes,scope.fileNames[1]);
 const after=await controls.snapshot(s.loteId),afterProof=await controls.durableReturn(s.loteId,s.archivoA,marker.intentoId),preserved=requirePersistedUncertain(after,scope,afterProof);
 check(one(after.files.filter(f=>String(f.archivo_id)===s.archivoB)).estado_recepcion==='RECIBIDO'&&equal(retained,preserved)&&equal(before.roots,after.roots)&&equal(original,await controls.snapshotIndices(s.loteId,s.archivoA)),'RECEPTION_CHANGED_UNCERTAIN_FILE');
 check(await plans.publication()===publication,'PUBLICATION_CHANGED');const final=await plans.snapshot();for(const k of ['plans','lots','roots','documents'])check(BigInt(final[k])-BigInt(baseline[k])===(k==='documents'?1n:0n),'COUNTS_CHANGED');
 return{status:'PASS',windowId:scope.windowId,loteId:s.loteId,archivoA:s.archivoA,archivoB:s.archivoB,intentoId:marker.intentoId,documentoId:physical.DocumentoId,inventarioId:physical.InventarioId,plans:0,lots:0,roots:0,documents:1,receipts:1,storageCalls:1,corrections:0,recoveries:0,continuation:true,secondReceived:true,uncertainPreserved:true,durableReturnVerified:true,confirmationWithheld:true,physicalDocumentVerified:true,publicationUnchanged:true,laboratoryVariant:true};
}
function createContinuationControls(base,query){return{...base,durableReturn:async(lot,file,attempt)=>{
 check(lot==='71'&&file==='5157'&&id(attempt),'RETURN_SCOPE_CHANGED');const rows=await query('RA',"SELECT detalle_doc FROM ra_integracion_evento WHERE lote_id=? AND recurso_tipo='ARCHIVO' AND recurso_id=? AND intento_id=? AND accion='OBSERVAR_RETORNO_DOCUMENTAL' AND codigo='RETORNO_DOCUMENTAL_OBSERVADO' AND actor_ref=? ORDER BY evento_id LIMIT 2",[lot,file,attempt,'141']);return parse(one(rows).detalle_doc);
}};}
module.exports={readExistingLot,requirePersistedUncertain,runContinuation,createContinuationControls};
