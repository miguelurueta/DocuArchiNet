'use strict';
// Provisioning core for the existing DOC111 session, driver and SELECT controls.
// Does not authenticate, install a runtime, invoke native repair or run on import.
const crypto=require('node:crypto'),{isDeepStrictEqual:equal}=require('node:util'),shared=require('./doc111-importacion-carpetas.cjs');
const candidate=require('../../scripts/support/doc133-restoration-fixture-candidate.cjs');
const MAXIMUM=Object.freeze({plans:1,lots:1,expedients:1,receipts:2,storageCalls:2,newDocuments:2,stopRequests:1});
const check=(value,code)=>{if(!value)throw Error('DOC133_FIXTURE_'+code);};
const id=value=>typeof value==='string'&&/^[1-9][0-9]{0,9}$/.test(value)&&BigInt(value)<=4294967295n;
const json=value=>{try{return typeof value==='string'?JSON.parse(value):value;}catch{throw Error('DOC133_FIXTURE_JSON_INVALID');}};
const one=(rows,predicate=()=>true)=>{const found=rows.filter(predicate);check(found.length===1,'CORRELATION_INVALID');return found[0];};
function authorize(scope,grant,manifestSha256){
 candidate.validateScope(scope);
 check(grant?.authorized===true&&grant.version===1&&grant.windowId===scope.windowId&&grant.fixtureRunId===scope.fixtureRunId&&grant.environment==='LOCAL'&&grant.actorRef==='141'&&grant.ambitoRef==='2'&&grant.nivelRef==='7'&&grant.scope==='PROVISION_RESTORATION_FIXTURE'&&/^[a-f0-9]{64}$/.test(manifestSha256)&&grant.manifestSha256===manifestSha256&&equal(grant.maximum,MAXIMUM),'AUTHORIZATION_REQUIRED');
 check(Date.parse(scope.expiresUtc)>Date.now(),'EXPIRED');
}
function validateBindings(scope,{runtimeRoot,candidateDllSha256,environmentHash}){check(runtimeRoot===require('node:path').join(candidate.ROOT,'.tmp','doc133-lab-'+scope.windowId,'site')&&[candidateDllSha256,environmentHash].every(value=>/^[a-f0-9]{64}$/.test(value||'')),'RUNTIME_INVALID');}
function storageFailureDetails(error){
 const value=error.storageOutcome;check(value&&Object.keys(value).sort().join(',')==='archivoId,expectedState,observedState,role'&&id(value.archivoId)&&['SELECTED','SIBLING'].includes(value.role)&&value.expectedState===(value.role==='SELECTED'?'INCIERTO':'CONFIRMADO')&&['CONFIRMADO','INCIERTO','RECHAZADO','EN_CURSO','NO_INICIADO','UNKNOWN'].includes(value.observedState),'STORAGE_DIAGNOSTIC_INVALID');return{...value};
}
function seal({scope,fixture,view,claim,runtimeRoot,candidateDllSha256,environmentHash}){
 candidate.validateScope(scope);validateBindings(scope,{runtimeRoot,candidateDllSha256,environmentHash});
 check([fixture.planId,fixture.lotId,fixture.rootId,fixture.expedientId,fixture.relationId,...fixture.files].every(id)&&fixture.files.length===2&&fixture.files[0]!==fixture.files[1],'REFERENCES_INVALID');
 const lot=view.lot,root=one(view.roots),selected=one(view.files,row=>String(row.archivo_id)===fixture.files[0]),sibling=one(view.files,row=>String(row.archivo_id)===fixture.files[1]);
 const context=json(lot.contexto_doc),snapshot=json(lot.config_doc),rootData=json(root.datos_doc),identity=json(root.identidad_expediente_doc),result=json(selected.resultado_doc);
 check(String(lot.lote_id)===fixture.lotId&&String(lot.plan_id)===fixture.planId&&String(lot.total_raices)==='1'&&String(lot.total_archivos)==='2'&&String(lot.detencion_solicitada)==='1'&&context?.UsuarioRef==='141'&&context.AmbitoRef==='2'&&context.NivelRef==='7'&&snapshot?.PerfilId==='24'&&snapshot.VersionId==='38','OWNER_CHANGED');
 check(view.files.length===2&&String(root.raiz_id)===fixture.rootId&&root.cliente_raiz_id==='r1'&&rootData?.NombreOriginal==='DOC120-'+scope.fixtureRunId+'-RES'&&identity?.OrigenLogico==='RA'&&identity.NivelRef==='7'&&identity.ExpedienteId===fixture.expedientId&&identity.RelacionNivelId===fixture.relationId,'ROOT_CHANGED');
 check(selected.cliente_archivo_id==='a1'&&sibling.cliente_archivo_id==='a2'&&String(selected.raiz_id)===fixture.rootId&&String(sibling.raiz_id)===fixture.rootId&&selected.estado_recepcion==='RECIBIDO'&&selected.estado_efecto==='INCIERTO'&&String(selected.bytes_previstos)==='677'&&sibling.estado_efecto==='COMPLETADO'&&sibling.intento_activo_id==null,'FILE_CHANGED');
 check(result?.Estado==='INCIERTO'&&id(result.DocumentoId)&&id(result.InventarioId)&&id(String(selected.intento_activo_id)),'UNCERTAIN_DOCUMENT_REQUIRED');
 const attempt=one(view.attempts,row=>String(row.intento_id)===String(selected.intento_activo_id));
 check(attempt.estado==='INCIERTO'&&!attempt.fin_utc&&attempt.fase==='ALMACENAR'&&String(attempt.archivo_id)===fixture.files[0]&&String(attempt.raiz_id)===fixture.rootId&&equal(json(attempt.evidencia_doc),result),'ATTEMPT_CHANGED');
 const siblingResult=json(sibling.resultado_doc);check(siblingResult?.Estado==='CONFIRMADO'&&id(siblingResult.DocumentoId)&&id(siblingResult.InventarioId)&&siblingResult.DocumentoId!==result.DocumentoId&&siblingResult.InventarioId!==result.InventarioId,'SIBLING_CHANGED');
 check(claim?.version===1&&claim.windowId===scope.windowId&&claim.status==='ARGUMENT_SELECTED'&&claim.writerCompleted===false&&claim.argumentType==='RutaArchivoAlmacenar'&&claim.copySha256===candidate.contentSha256&&claim.loteId===fixture.lotId&&claim.raizId===fixture.rootId&&claim.archivoId===fixture.files[0]&&claim.intentoId===String(attempt.intento_id),'FAULT_CLAIM_CHANGED');
 const revision=value=>Number.isInteger(Number(value))&&Number(value)>0&&Number(value)<4294967294;
 check(revision(lot.revision)&&revision(selected.revision),'REVISION_INVALID');
 return{Version:1,WindowId:scope.windowId,FixtureRunId:scope.fixtureRunId,EnvironmentHash:environmentHash,RuntimeRoot:runtimeRoot,CandidateDllSha256:candidateDllSha256,PlanId:fixture.planId,LoteId:fixture.lotId,RaizId:fixture.rootId,ArchivoId:fixture.files[0],IntentoId:String(attempt.intento_id),DocumentoId:result.DocumentoId,InventarioId:result.InventarioId,RevisionLote:Number(lot.revision),RevisionArchivo:Number(selected.revision),PreserveResources:true};
}
async function prepare({scope,grant,manifestSha256,profile,bytes,driver,query,assertReady,readClaim,reference,bindFixture,...bindings}){
 authorize(scope,grant,manifestSha256);shared.validateProfile(profile);
 validateBindings(scope,bindings);const url=new URL(profile.baseUrl);check(url.protocol==='http:'&&url.hostname==='localhost'&&Number(url.port)>=8133&&Number(url.port)<=8199&&url.pathname==='/GestionDocumental-Docuarchi.net/'&&profile.odbcDsn==='MembershipUsers'&&profile.docuarchiOdbcDsn==='MembershipUsers','PROFILE_SCOPE_INVALID');
 check(profile.mode==='EXPEDIENTE'&&profile.nivelRef==='7'&&profile.versionId==='38'&&Buffer.isBuffer(bytes)&&bytes.length===677&&crypto.createHash('sha256').update(bytes).digest('hex')===candidate.contentSha256&&[query,assertReady,readClaim,reference,bindFixture].every(value=>typeof value==='function'),'PREPARATION_INPUT_INVALID');
 const admit=async()=>check(await assertReady()===true,'RUNTIME_NOT_READY');await admit();
 const rootName='DOC120-'+scope.fixtureRunId+'-RES';
 const present=await query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',[rootName,'141','2']);check(present.length===1&&String(present[0].total)==='0','FIXTURE_ALREADY_PRESENT');
 const references=[];
 const guarded={};for(const method of ['refreshToken','request','pages','receive'])guarded[method]=async(...args)=>{await admit();return driver[method](...args);};
 const fixture=await shared.prepareFileReservationFixture(guarded,profile,bytes,scope.fixtureRunId,(kind,value)=>{check(id(value),'REFERENCE_INVALID');references.push({kind,id:value});reference(kind,value);},async planId=>{
  const rows=await query('RA','SELECT usuario_ref,ambito_ref,nivel_ref,version_id,estado FROM ra_integracion_plan WHERE plan_id=? LIMIT 2',[planId]);check(rows.length===1&&String(rows[0].usuario_ref)==='141'&&String(rows[0].ambito_ref)==='2'&&String(rows[0].nivel_ref)==='7'&&String(rows[0].version_id)==='38'&&rows[0].estado==='REVISABLE','PLAN_CHANGED');
 });
 fixture.rootId=one(references,row=>row.kind==='raiz').id;
 await bindFixture({issueKey:'DOC-133',windowId:scope.windowId,loteId:fixture.lotId,raizId:fixture.rootId,archivoIds:[...fixture.files],restorationWindowId:scope.windowId,restorationArchivoId:fixture.files[0]});
 for(const [index,expected]of [[1,'CONFIRMADO'],[0,'INCIERTO']]){
  const row=one(await guarded.pages(fixture.lotId,'ARCHIVOS'),item=>item.recursoId===fixture.files[index]);
  const result=await guarded.request('AvanzarLote',{loteId:fixture.lotId,recursoId:row.recursoId,fase:'ALMACENAR',revisionEsperada:row.revision,claveOperacion:crypto.randomBytes(16).toString('hex')},index===0?'DOC133_RESTORATION_UNCERTAIN':false);
  if(result?.estado!==expected){const error=Error('DOC133_FIXTURE_STORAGE_OUTCOME_UNEXPECTED');error.storageOutcome={role:index===0?'SELECTED':'SIBLING',archivoId:row.recursoId,expectedState:expected,observedState:['CONFIRMADO','INCIERTO','RECHAZADO','EN_CURSO','NO_INICIADO'].includes(result?.estado)?result.estado:'UNKNOWN'};throw error;}
 }
 const controls=shared.createSelectControls(query);let view=await controls.snapshot(fixture.lotId);
 check(String(view.lot.detencion_solicitada)==='0','PAUSE_CHANGED');
 await guarded.request('SolicitarDetencion',{loteId:fixture.lotId,revisionEsperada:Number(view.lot.revision)});
 await admit();view=await controls.snapshot(fixture.lotId);const claim=await readClaim();
 return{status:'PROVISIONED_SCOPE_REQUIRES_NATIVE_QUALIFICATION',fixture,nativeScope:seal({scope,fixture,view,claim,...bindings}),storageCalls:2,repairExecuted:false};
}
module.exports={MAXIMUM,authorize,seal,prepare,storageFailureDetails};
