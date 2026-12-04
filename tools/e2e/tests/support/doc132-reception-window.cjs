'use strict';
// Subrecorrido del runner DOC111: usa su driver, planes y controles SELECT.
const crypto=require('node:crypto'),shared=require('./doc111-importacion-carpetas.cjs');
const {validateScope}=require('../../scripts/support/doc132-reception-candidate.cjs');
const {equalProfileData:equal}=require('./doc111-partial-profile.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC132_RECEPTION_'+c);},one=r=>{check(Array.isArray(r)&&r.length===1,'NOT_UNIQUE');return r[0];},parse=v=>typeof v==='string'?JSON.parse(v):v,key=()=>crypto.randomBytes(16).toString('hex');
function validate(scope,profile,bytes,authorization){
 validateScope(scope);shared.validateProfile(profile);shared.assertAuthorizations(authorization);
 check(authorization.receptionWindow===scope.windowId&&authorization.runtimeActivation===true,'AUTHORIZATION_REQUIRED');
 check(profile.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&profile.module==='GESTOR'&&profile.mode==='EXPEDIENTE'&&profile.nivelRef==='7'&&profile.versionId==='56'&&profile.rootNames[0]===scope.rootName,'PROFILE_CHANGED');
 check(String(bytes.length)===scope.bytes&&crypto.createHash('sha256').update(bytes).digest('hex')===scope.contentSha256,'BYTES_CHANGED');
 for(let i=0;i<2;i++){const e=profile.expectations[i];check(e.codigo===scope.rootName&&e.nombre===scope.rootName&&e.tipologiaId==='225'&&equal(e.indices,[{referencia:'547',tipo:'TEXTO',valor:'700000000'+(i+1)},{referencia:'551',tipo:'TEXTO',valor:'MODELOPRUEBA'}]),'EXPECTATION_CHANGED');}
}
function focal(view,fileId){const file=one(view.files.filter(f=>String(f.archivo_id)===fileId)),attempt=one(view.attempts.filter(a=>a.fase==='ALMACENAR'&&String(a.archivo_id)===fileId)),evidence=parse(attempt.evidencia_doc);return{file,attempt,evidence};}
function requireUncertain(view,a,b){
 const f=focal(view,a),pending=one(view.files.filter(f=>String(f.archivo_id)===b));
 check(view.lot.estado==='PENDIENTE_VERIFICACION'&&String(view.lot.detencion_solicitada)==='0'&&f.file.estado_efecto==='INCIERTO'&&f.file.estado_recepcion==='RECIBIDO'&&String(f.file.intento_activo_id)===String(f.attempt.intento_id)&&f.attempt.estado==='EN_CURSO'&&f.attempt.fin_utc==null,'UNCERTAINTY_NOT_RETAINED');
 check(f.evidence.Version===2&&f.evidence.Origen==='SERVIDOR'&&f.evidence.Fase==='RETORNO_OBSERVADO'&&f.evidence.Inicio.ArchivoId===a&&f.evidence.Inicio.LoteId===String(view.lot.lote_id)&&f.evidence.Retorno.DocumentoId&&f.evidence.Retorno.InventarioId,'DURABLE_RETURN_REQUIRED');
 check(pending.estado_efecto==='NO_INICIADO'&&pending.intento_activo_id==null&&!view.attempts.some(t=>String(t.archivo_id)===b&&t.fase==='ALMACENAR'),'SECOND_WRITER_FOUND');return f;
}
async function runWindow({scope,profile,bytes,authorization,driver,controls,plans,fault,onReference=()=>{}}){
 validate(scope,profile,bytes,authorization);await fault.assertReady(scope);let storageCalls=0;
 const baseline=await plans.snapshot(),publication=await plans.publication();
 await driver.refreshToken();check((await driver.request('AbrirImportacion',{nivelRef:'7'})).nivelRef==='7','DESTINATION_CHANGED');
 const request={nivelRef:'7',versionId:'56',raices:[{seleccionId:'s1',idCliente:'r1',nombre:scope.rootName,fechaInicialImportacion:profile.fechaInicialImportacion}],archivos:scope.fileNames.map((nombre,i)=>({idCliente:'a'+(i+1),raizIdCliente:'r1',nombre,rutaRelativa:scope.rootName+'/'+nombre,bytes:scope.bytes,ultimaModificacionLocal:'0'}))};
 const plan=scope.existing?await plans.readReusable():await driver.request('PrepararPlan',request);onReference({planId:plan.planId});
 if(scope.existing)check(plan.planId===scope.existing.planId,'EXISTING_PLAN_CHANGED');
 check(plan.resultado?.PuedeConfirmar===true&&plan.resultado.UnidadesElegibles?.length===1&&plan.snapshot?.PerfilId==='35'&&plan.snapshot.VersionId==='56'&&plan.snapshot.Configuracion?.GabineteId===43&&plan.snapshot.Reglas?.length===6&&plan.snapshot.Reglas.every(r=>r.Proveedor==null&&r.FuenteTipo!=='PROVEEDOR'),'PLAN_NOT_ELIGIBLE');
 const config=plan.snapshot.Configuracion;check(config.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&config.AmbitoIntegridad==='EXPEDIENTE'&&equal(config.NombreListadoDocumental,{Modo:'SEGMENTOS',Posiciones:[2],QuitarExtension:true,Separador:'-'}),'PLAN_CONFIGURATION_CHANGED');
 for(let i=0;i<2;i++){const element=one(plan.resultado.Elementos.filter(e=>e.Ambito==='ARCHIVO'&&e.ArchivoIdCliente==='a'+(i+1)));shared.assertEffective(element.Valores,profile.expectations[i]);check(element.NombreListadoDocumental==='700000000'+(i+1),'PLAN_LISTING_CHANGED');}
 await plans.verifyPlan(plan,request);
 const lot=await driver.request('ConfirmarPlan',{planId:plan.planId,revisionEsperada:plan.revision,planHashEsperado:plan.planHash,claveConfirmacion:key()}),loteId=lot.loteId;
 check(/^[1-9][0-9]*$/.test(loteId)&&!['68','70'].includes(loteId),'LOT_INVALID');onReference({planId:plan.planId,loteId});
 let root=one(await driver.pages(loteId,'RAICES'));const files=await driver.pages(loteId,'ARCHIVOS');check(root.idCliente==='r1'&&files.length===2,'INVENTORY_CHANGED');
 const ordered=[1,2].map(i=>one(files.filter(f=>f.idCliente==='a'+i))),a=ordered[0].recursoId,b=ordered[1].recursoId;
 check(a!==b&&![a,b].some(id=>['4134','4135','5156'].includes(id)),'PROTECTED_FILE');onReference({loteId,raizId:root.recursoId,archivoA:a,archivoB:b});
 authorization.receptionStorage={issueKey:'DOC-132',windowId:scope.windowId,loteId,archivoId:a};
 await driver.receive(loteId,ordered[0],bytes,scope.fileNames[0]);
 root=one(await driver.pages(loteId,'RAICES'));
 check((await driver.request('AvanzarLote',{loteId,recursoId:root.recursoId,fase:'CREAR_EXPEDIENTE',revisionEsperada:root.revision,claveOperacion:key()})).estado==='CONFIRMADO','CREATION_NOT_CONFIRMED');
 let file=one((await driver.pages(loteId,'ARCHIVOS')).filter(f=>f.recursoId===a));
 check((await driver.request('AvanzarLote',{loteId,recursoId:a,fase:'MATERIALIZAR_VALORES',revisionEsperada:file.revision,claveOperacion:key()})).estado==='CONFIRMADO','VALUES_NOT_CONFIRMED');
 const initial=await controls.snapshot(loteId);check(one(initial.files.filter(f=>String(f.archivo_id)===b)).estado_recepcion==='PENDIENTE','SECOND_RECEIVED_EARLY');await controls.assertNoDocuments(initial);
 const state=await driver.request('ConsultarLote',{loteId});check(state.procesamientoIndependiente===true,'INDEPENDENCE_NOT_PROVEN');
 file=one((await driver.pages(loteId,'ARCHIVOS')).filter(f=>f.recursoId===a));await fault.assertReady(scope);
 let expectedLoss=false;storageCalls++;
 try{const result=await driver.request('AvanzarLote',{loteId,recursoId:a,fase:'ALMACENAR',revisionEsperada:file.revision,claveOperacion:key()});expectedLoss=result?.estado==='INCIERTO';}catch(e){if(e.httpStatus===409&&e.serverCode==='RESULTADO_INCIERTO')expectedLoss=true;else throw e;}
 check(expectedLoss,'INTERNAL_ACK_LOSS_NOT_OBSERVED');
 const marker=await fault.readProof();check(marker.windowId===scope.windowId&&marker.loteId===loteId&&marker.archivoId===a&&equal(marker.acuse,{fase:'OBSERVAR',callbacks:3,acusesValidos:3,perdidas:1,cerrado:true,ocupado:false}),'INTERNAL_ACK_LOSS_NOT_PROVEN');
 const before=await controls.snapshot(loteId),retained=requireUncertain(before,a,b);check(String(retained.attempt.intento_id)===marker.intentoId,'ATTEMPT_CHANGED');
 const physicalResult={DocumentoId:retained.evidence.Retorno.DocumentoId,InventarioId:retained.evidence.Retorno.InventarioId};
 await controls.verifyKnownDocument(before,root.recursoId,physicalResult,profile.expectations[0],scope.fileNames[0]);
 const original=await controls.snapshotNombre(loteId,a);
 const second=one((await driver.pages(loteId,'ARCHIVOS')).filter(f=>f.recursoId===b));await driver.receive(loteId,second,bytes,scope.fileNames[1]);
 const after=await controls.snapshot(loteId),preserved=requireUncertain(after,a,b);
 check(one(after.files.filter(f=>String(f.archivo_id)===b)).estado_recepcion==='RECIBIDO'&&equal(retained,preserved)&&equal(original,await controls.snapshotNombre(loteId,a)),'RECEPTION_CHANGED_UNCERTAIN_FILE');
 check(!after.events.some(e=>String(e.intento_id)===marker.intentoId&&/RECUPER|RECONCIL|RESULTADO_DOCUMENTO/.test(e.accion)),'UNEXPECTED_RECOVERY');
 check(await plans.publication()===publication,'PUBLICATION_CHANGED');const final=await plans.snapshot();
 for(const k of ['plans','lots','roots','documents'])check(BigInt(final[k])-BigInt(baseline[k])===(k==='plans'&&scope.existing?0n:1n),'COUNTS_CHANGED');
 check(storageCalls===1,'SECOND_WRITER_FOUND');
 return{status:'PASS',windowId:scope.windowId,loteId,archivoA:a,archivoB:b,intentoId:marker.intentoId,documentoId:physicalResult.DocumentoId,inventarioId:physicalResult.InventarioId,plans:scope.existing?0:1,lots:1,roots:1,documents:1,receipts:2,storageCalls:1,corrections:0,recoveries:0,secondReceived:true,uncertainPreserved:true,durableReturnVerified:true,internalAckLossVerified:true,physicalDocumentVerified:true,publicationUnchanged:true,laboratoryVariant:true};
}
async function readReusablePlan({scope,query,plans,now=Date.now}){
 validateScope(scope);check(scope.existing,'EXISTING_PLAN_REQUIRED');
 const h=one(await query('RA',"SELECT p.estado,HEX(p.plan_hash) AS huella,DATE_FORMAT(p.expira_utc,'%Y-%m-%dT%H:%i:%sZ') AS expira_utc,(SELECT COUNT(*) FROM ra_integracion_lote l WHERE l.plan_id=p.plan_id) AS lots FROM ra_integracion_plan p WHERE p.plan_id=? AND p.usuario_ref=? AND p.ambito_ref=? AND p.nivel_ref=? AND p.version_id=? LIMIT 2",[scope.existing.planId,'141','2','7','56']));
 check(h.estado==='REVISABLE','EXISTING_PLAN_NOT_REUSABLE_STATE');
 check(String(h.lots)==='0','EXISTING_PLAN_NOT_REUSABLE_HAS_LOT');
 check(/^[a-f0-9]{64}$/i.test(h.huella||''),'EXISTING_PLAN_NOT_REUSABLE_HASH');
 const remaining=Date.parse(h.expira_utc)-now();check(Number.isFinite(remaining),'EXISTING_PLAN_NOT_REUSABLE_EXPIRY');check(remaining>0,'EXISTING_PLAN_NOT_REUSABLE_EXPIRED');check(remaining>900000,'EXISTING_PLAN_NOT_REUSABLE_SHORT_WINDOW');
 return plans.readExisting(scope.existing.planId,h.huella.toLowerCase());
}
module.exports={validate,requireUncertain,runWindow,readReusablePlan};
