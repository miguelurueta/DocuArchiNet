'use strict';
// Auth, transport, budgets, SQL controls and UI reopening stay in shared E2E helpers.
const crypto=require('node:crypto');
const check=(ok,code)=>{if(!ok)throw Error('DOC136_SEVEN_'+code);};
const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&Number(x)<=4294967295;
const json=x=>typeof x==='string'?JSON.parse(x):x;
const key=()=>crypto.randomBytes(16).toString('hex');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const one=(xs,code)=>{check(Array.isArray(xs)&&xs.length===1,code);return xs[0];};
function validateScope(s){
 check(s?.ticket==='DOC-136'&&[1,2].includes(s.version)&&/^[a-f0-9]{32}$/.test(s.windowId),'SCOPE_INVALID');
 if(s.version===2)check(s.continuation?.windowId==='041f1a1a92a634fa66a00d06864abf1d'&&s.continuation.preparationId==='43'&&/^[a-f0-9]{64}$/.test(s.continuation.evidenceSha256),'CONTINUATION_INVALID');
 check(s.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&s.actorRef==='141'&&s.companyRef==='2'&&s.levelRef==='223'&&s.versionId==='54','SCOPE_CHANGED');
 check(s.authorization==='USER_AUTHORIZED_MINIMAL_AUXILIARY_SEVEN_PHASES_VISIBLE_CHROMIUM'&&Date.parse(s.expiresUtc)>Date.now(),'AUTHORIZATION_REQUIRED');
 check(s.rootName==='DOC136_'+(s.version===2?s.continuation.windowId:s.windowId).slice(0,12)&&s.fileName==='225-ORDENES DE REPARACION-7004128695-FORTUNER SR 2.8.pdf','MATERIAL_CHANGED');
 check(s.importDate==='2026-12-23','IMPORT_DATE_REQUIRED');
 check(/^[a-f0-9]{32}$/.test(s.preparationKey||''),'PREPARATION_KEY_REQUIRED');
 check([s.dllSha256,s.fixtureSha256].every(x=>/^[a-f0-9]{64}$/.test(x))&&Number.isSafeInteger(s.fixtureBytes)&&s.fixtureBytes>0&&s.fixtureBytes<=2097152,'MATERIAL_CHANGED');return s;
}
function baseline(shot,s){
 const c=json(shot.lot.contexto_doc);
 check(String(shot.lot.lote_id)==='87'&&c.UsuarioRef===s.actorRef&&c.AmbitoRef===s.companyRef&&c.NivelRef===s.levelRef&&shot.lot.estado==='COMPLETADO','BASELINE_CHANGED');
 check(shot.roots.length===1&&shot.files.length===1047&&shot.files.every(f=>f.estado_efecto==='COMPLETADO'&&!f.intento_activo_id),'BASELINE_CHANGED');
 const refs=shot.files.map(f=>{const r=json(f.resultado_doc);check(r?.Estado==='CONFIRMADO'&&id(r.DocumentoId)&&id(r.InventarioId),'BASELINE_CHANGED');return[String(f.archivo_id),r.DocumentoId,r.InventarioId];});
 check(new Set(refs.map(x=>x[1])).size===1047&&new Set(refs.map(x=>x[2])).size===1047,'BASELINE_DUPLICATED');return hash(shot);
}
function own(shot,s,lot){
 const c=json(shot.lot.contexto_doc);
 check(String(shot.lot.lote_id)===lot&&lot!=='87'&&c.UsuarioRef===s.actorRef&&c.AmbitoRef===s.companyRef&&c.NivelRef===s.levelRef,'OWNER_CHANGED');
 check(shot.roots.length===1&&shot.files.length===1&&String(shot.lot.total_raices)==='1'&&String(shot.lot.total_archivos)==='1','AUXILIARY_NOT_MINIMAL');
 check(json(shot.roots[0].datos_doc).NombreOriginal===s.rootName&&shot.roots[0].cliente_raiz_id==='r1'&&shot.files[0].cliente_archivo_id==='a1','RESOURCE_CHANGED');return shot;
}
function attempt(shot,phase){return one(shot.attempts.filter(a=>a.fase===phase&&a.estado==='CONFIRMADO'&&a.fin_utc),'SINGLE_'+phase+'_PROOF_REQUIRED');}
function expectedValues(rows,s){
 const file=one(rows.filter(x=>x.Ambito==='ARCHIVO'),'PLAN_FILE_VALUES_REQUIRED');
 const values=file.Valores;
 check(Array.isArray(values)&&values.length>=9&&values.every(v=>!v.Diferido&&v.Valor!==null),'PLAN_VALUES_INCOMPLETE');
 const typology=one(values.filter(v=>v.DestinoTipo==='TIPOLOGIA'),'TYPOLOGY_REQUIRED');
 check(id(typology.Valor),'TYPOLOGY_REQUIRED');
 return {nombre:s.rootName,codigo:s.rootName,tipologiaId:typology.Valor,indices:values.filter(v=>v.DestinoTipo==='INDICE_GABINETE').map(v=>({referencia:v.DestinoRef,tipo:v.TipoValor,valor:v.Valor}))};
}
function guardCommand(operation,payload,counts){
 const name=operation==='AvanzarLote'?operation+':'+payload.fase:operation;
 const caps={IniciarPreparacionPlan:1,RegistrarPartePreparacion:2,ValidarPartePreparacion:2,SellarPreparacionPlan:1,ConfirmarPlan:1,UPLOAD:1,'AvanzarLote:CREAR_EXPEDIENTE':1,'AvanzarLote:MATERIALIZAR_VALORES':1,'AvanzarLote:ALMACENAR':1,VerificarCerrarLote:1};
 check(Object.hasOwn(caps,name)&&(counts[name]||0)<caps[name],'MUTATION_BUDGET');counts[name]=(counts[name]||0)+1;
}
function paginateReferenceAudit(query){
 const audit='SELECT evento_id,intento_id,recurso_tipo,recurso_id,accion,codigo FROM ra_integracion_evento WHERE lote_id=? ORDER BY evento_id';
 return async(origin,sql,args)=>{
  if(origin!=='RA'||sql!==audit||args.length!==1||String(args[0])!=='87')return query(origin,sql,args);
  const rows=[];let previous=0n;
  for(let offset=0;offset<30000;offset+=5000){
   const page=await query(origin,sql+' LIMIT 5000 OFFSET '+offset,args);
   check(Array.isArray(page)&&page.length<=5000,'REFERENCE_AUDIT_PAGE_INVALID');
   for(const row of page){check(id(String(row.evento_id))&&BigInt(row.evento_id)>previous,'REFERENCE_AUDIT_ORDER_CHANGED');previous=BigInt(row.evento_id);rows.push(row);}
   if(page.length<5000)return rows;
  }
  check(false,'REFERENCE_AUDIT_LIMIT');
 };
}
async function run({scope,call,upload,controls,pages,show,reference,onProgress=()=>{},verify}){
 const s=validateScope(scope),steps=[],before=baseline(await controls.snapshot('87'),s);
 const progress=async(phase,proof)=>{const row={phase,status:'PASS',...proof,utc:new Date().toISOString()};row.interface=await show(row);steps.push(row);onProgress(row);};
 const root={seleccionId:'s1',idCliente:'r1',nombre:s.rootName,fechaInicialImportacion:s.importDate};
 const file={idCliente:'a1',raizIdCliente:'r1',nombre:s.fileName,rutaRelativa:s.rootName+'/'+s.fileName,bytes:String(s.fixtureBytes),ultimaModificacionLocal:'0'};
 let prep;
 if(s.version===2){
  prep=await call('ConsultarPreparacionPlan',{preparacionId:s.continuation.preparationId,tipo:'PARTES',pagina:1});
  check(prep.preparacionId===s.continuation.preparationId&&prep.estado==='BORRADOR'&&prep.revision===5&&prep.partesRecibidas===2&&prep.partesValidadas===2&&prep.totalRaices===1&&prep.totalArchivos===1&&!prep.planId&&Array.isArray(prep.partes)&&prep.partes.length===2&&prep.partes.every(p=>p.numero===1&&p.estado==='VALIDADA')&&new Set(prep.partes.map(p=>p.tipo)).size===2&&prep.fechaInicialImportacion===s.importDate,'EXISTING_PREPARATION_CHANGED');
 }else prep=await call('IniciarPreparacionPlan',{nivelRef:s.levelRef,versionId:s.versionId,clavePreparacion:s.preparationKey,totalRaices:1,totalArchivos:1,totalBytes:String(s.fixtureBytes),partesRaices:1,partesArchivos:1});
 check(id(prep.preparacionId),'PREPARATION_ID_REQUIRED');reference({preparacionId:prep.preparacionId});
 if(s.version===1){
  for(const [tipo,raices,archivos] of [['RAICES',[root],[]],['ARCHIVOS',[],[file]]])prep=await call('RegistrarPartePreparacion',{preparacionId:prep.preparacionId,revisionEsperada:prep.revision,tipo,numero:1,raices,archivos});
  for(const tipo of ['RAICES','ARCHIVOS'])prep=await call('ValidarPartePreparacion',{preparacionId:prep.preparacionId,revisionEsperada:prep.revision,tipo,numero:1});
 }
 await call('SellarPreparacionPlan',{preparacionId:prep.preparacionId,revisionEsperada:prep.revision,claveCierre:s.preparationKey},true);
 prep=await call('ConsultarPreparacionPlan',{preparacionId:prep.preparacionId,tipo:'RESUMEN',pagina:1});
 check(prep.estado==='SELLADA'&&id(prep.planId)&&prep.partesValidadas===2,'PREPARATION_NOT_RECOVERED');reference({planId:prep.planId});
 const plan=await call('ConsultarRevisionPlan',{planId:prep.planId,revision:1,tipo:'RESUMEN',pagina:1});
 check(plan.puedeConfirmar===true&&plan.totalArchivos===1&&plan.unidadesElegibles===1&&plan.totalIncidencias===0,'PREFLIGHT_NOT_ELIGIBLE');
 const planValues=await call('ConsultarRevisionPlan',{planId:plan.planId,revision:plan.revision,tipo:'VALORES',pagina:1});
 const expected=expectedValues(planValues.valores,s);
 await progress(1,{name:'Preparación',preparationId:prep.preparacionId,planId:plan.planId,revision:plan.revision,serverState:prep.estado,transportCut:true,providerValuesVerified:expected.indices.length});
 await call('ConfirmarPlan',{planId:plan.planId,revisionEsperada:plan.revision,planHashEsperado:plan.planHash,claveConfirmacion:key()},true);
 const confirmation=await call('ConsultarConfirmacionLote',{planId:plan.planId});
 check(confirmation.confirmada===true&&id(confirmation.loteId)&&confirmation.accionDisponible==='CONSULTAR_LOTE','CONFIRMATION_NOT_RECOVERED');
 const lot=confirmation.loteId;reference({loteId:lot});
 let shot=own(await controls.snapshot(lot),s,lot);
 const rootId=String(shot.roots[0].raiz_id),fileId=String(shot.files[0].archivo_id);reference({raizId:rootId,archivoId:fileId});
 check(!shot.roots[0].identidad_expediente_doc&&!shot.files[0].resultado_doc&&shot.attempts.length===0,'CONFIRMATION_CREATED_EFFECTS');
 await progress(2,{name:'Confirmación',lotId:lot,rootId,fileId,transportCut:true,singleLot:true});
 await upload({loteId:lot,archivoId:fileId,claveIntento:key()},true);
 const receipt=await call('ConsultarRecuperacionRecepcion',{loteId:lot,archivoId:fileId});
 check(receipt.estadoRecepcion==='RECIBIDO'&&receipt.motivoCodigo==='RECEPCION_YA_CONFIRMADA','RECEIPT_NOT_RECOVERED');
 shot=own(await controls.snapshot(lot),s,lot);attempt(shot,'RECEPCION');
 check(shot.files[0].estado_recepcion==='RECIBIDO','RECEIPT_NOT_DURABLE');
 await progress(3,{name:'Recepción',lotId:lot,fileId,serverState:receipt.estadoRecepcion,transportCut:true,uploads:1});
 const command=async phase=>{const type=phase==='CREAR_EXPEDIENTE'?'RAICES':'ARCHIVOS';const row=one(await pages(lot,type),'RESOURCE_NOT_UNIQUE');return{loteId:lot,recursoId:row.recursoId,fase:phase,revisionEsperada:row.revision,claveOperacion:key()};};
 await call('AvanzarLote',await command('CREAR_EXPEDIENTE'),true);
 shot=own(await controls.snapshot(lot),s,lot);const creation=attempt(shot,'CREAR_EXPEDIENTE'),identity=json(shot.roots[0].identidad_expediente_doc);
 check(id(identity?.ExpedienteId)&&id(identity.RelacionNivelId),'CREATION_NOT_DURABLE');reference({expedienteId:identity.ExpedienteId,relacionId:identity.RelacionNivelId});
 const creationRead=await call('ConsultarRecuperacionCreacion',{loteId:lot,raizId:rootId,intentoId:String(creation.intento_id)});
 check(creationRead.motivoCodigo==='CREACION_YA_CONFIRMADA'&&creationRead.expedienteId===identity.ExpedienteId,'CREATION_NOT_RECOVERED');
 await progress(4,{name:'Creación de expediente',lotId:lot,expedientId:identity.ExpedienteId,relationId:identity.RelacionNivelId,attemptId:String(creation.intento_id),transportCut:true,creationAttempts:1});
 await call('AvanzarLote',await command('MATERIALIZAR_VALORES'),true);
 shot=own(await controls.snapshot(lot),s,lot);one(shot.events.filter(e=>e.accion==='MATERIALIZAR_VALORES'&&e.codigo==='VALORES_FIJADOS'),'SINGLE_VALUES_CHECKPOINT_REQUIRED');
 const values=json(shot.files[0].valores_efectivos_doc);check(Array.isArray(values)&&values.length>=9,'VALUES_NOT_DURABLE');
 const eligibility=await call('ConsultarReevaluacionValoresArchivo',{loteId:lot,archivoId:fileId});
 check(eligibility.elegible===false,'CONFIRMED_VALUES_REEVALUATION_ALLOWED');
 await progress(5,{name:'Índices',lotId:lot,fileId,values:values.length,transportCut:true,reevaluationEligible:false,eligibilityCode:eligibility.motivoCodigo});
 await call('AvanzarLote',await command('ALMACENAR'),true);
 shot=own(await controls.snapshot(lot),s,lot);const storage=attempt(shot,'ALMACENAR'),result=json(shot.files[0].resultado_doc);
 check(shot.files[0].estado_efecto==='COMPLETADO'&&!shot.files[0].intento_activo_id&&result?.Estado==='CONFIRMADO'&&id(result.DocumentoId)&&id(result.InventarioId),'STORAGE_NOT_DURABLE');
 reference({documentoId:result.DocumentoId,inventarioId:result.InventarioId,intentoId:String(storage.intento_id)});
 const recovery=await call('ConsultarRecuperacionDocumentoV2',{loteId:lot,intentoId:String(storage.intento_id),revisionLoteEsperada:Number(shot.lot.revision),revisionArchivoEsperada:Number(shot.files[0].revision)});
 check(recovery.capacidadVersion===1&&recovery.creacionConfirmada===true&&recovery.faseObservada==='RESULTADO'&&recovery.confirmacionDisponible===false&&recovery.cierreDisponible===false,'STORAGE_RECOVERY_INVALID');
 const physical=await verify(lot,expected);
 await progress(6,{name:'Almacenamiento',lotId:lot,documentId:result.DocumentoId,inventoryId:result.InventarioId,attemptId:String(storage.intento_id),transportCut:true,writerRequests:1,physicalControls:physical.documents});
 shot=own(await controls.snapshot(lot),s,lot);const closureKey=key();
 await call('VerificarCerrarLote',{loteId:lot,revisionEsperada:Number(shot.lot.revision),claveOperacion:closureKey},true);
 const closed=await call('ConsultarResultadoCierreLote',{loteId:lot,claveOperacion:closureKey});
 check(closed.cerrado===true&&closed.estado==='COMPLETADO'&&closed.repeticion===true&&closed.archivosVerificados===1&&closed.totalArchivos===1,'CLOSURE_NOT_RECOVERED');
 const final=own(await controls.snapshot(lot),s,lot);
 check(json(final.files[0].resultado_doc).DocumentoId===result.DocumentoId&&final.attempts.filter(a=>a.fase==='ALMACENAR').length===1,'WRITER_REPEATED');
 await progress(7,{name:'Cierre',lotId:lot,serverState:closed.estado,verifiedFiles:closed.archivosVerificados,transportCut:true,closureRecovered:true});
 check(baseline(await controls.snapshot('87'),s)===before,'BASELINE_MUTATED');
 return{status:'PASS_SEVEN_PHASE_LOST_ACK_RECOVERY',windowId:s.windowId,lotId:lot,planId:plan.planId,preparationId:prep.preparacionId,documentId:result.DocumentoId,inventoryId:result.InventarioId,steps,transportCuts:7,newUploads:1,writerRequests:1,baselineLot87Unchanged:true,baselineDocuments:1047,limitations:['CLIENT_ACK_LOSS_AFTER_SERVER_COMMIT','NO_INTERNAL_SERVER_CRASH_INJECTION','NO_PREPARED_AUTHORIZED_OR_INDEX_REJECTION_STATE_INJECTION','PHASE1_USES_PUBLISHED_SEGMENTED_API_WITH_ONE_FILE_NOT_UI_THRESHOLD']};
}
module.exports={validateScope,baseline,own,expectedValues,guardCommand,paginateReferenceAudit,run};
