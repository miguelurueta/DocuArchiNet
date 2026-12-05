'use strict';
// Composición del escenario nuevo sobre DOC111/114/117/130; sin otro transporte.
const crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs');
const protocol=require('./doc132-correccion-indices.cjs');
const {createProfileAdministrator,equalProfileData:equal,normalizeProfileRules:normalize}=require('./doc111-partial-profile.cjs');
const {createPlanControls,comparePublishedSnapshot}=require('./doc114-plan-importacion.cjs');
const check=(ok,c)=>{if(!ok)throw Error('DOC111_INDICES_'+c);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
const ORIGINAL="225-DOC132-7000000000-MODELO'PRUEBA.pdf",CORRECTED='225-DOC132-7000000000-MODELOPRUEBA.pdf';
function validateWindow(m,p){
 shared.validateProfile(p);
 const keys=['version','issueKey','windowId','actorRef','ambitoRef','dllSha256','sourceProfileId','sourceVersionId','originalName','correctedName','listingName','motivo'];
 if(m?.version===6)keys.push('existing');
 check(m&&Object.keys(m).length===keys.length&&keys.every(k=>Object.hasOwn(m,k))&&[5,6].includes(m.version)&&m.issueKey==='DOC-132'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&/^[a-f0-9]{64}$/.test(m.dllSha256||''),'WINDOW_INVALID');
 check(m.actorRef==='141'&&m.ambitoRef==='2'&&m.sourceProfileId==='29'&&m.sourceVersionId==='54'&&id(p.versionId)&&p.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&p.module==='GESTOR'&&p.nivelRef==='7'&&p.mode==='EXPEDIENTE','SCOPE_CHANGED');
 if(m.version===6){const e=m.existing,wanted={producerWindowId:'1ff025d7f36241bd6c0aeddc54cbbfe2',perfilId:'35',versionId:'56',planId:'124',loteId:'70',archivoId:'5156',raizId:'93'};check(equal(e,wanted)&&m.windowId!==e.producerWindowId&&p.versionId===e.versionId,'EXISTING_SCOPE_CHANGED');}
 const root='DOC132I'+(m.version===6?m.existing.producerWindowId:m.windowId).slice(0,12);
 check(p.rootNames[0]===root&&p.rootNames[1]==='UNUSED-NOT-SENT'&&p.fechaInicialImportacion==='2026-12-03'&&m.originalName===ORIGINAL&&m.correctedName===CORRECTED&&m.listingName==='7000000000'&&typeof m.motivo==='string'&&m.motivo.trim().length>0&&m.motivo.length<=500,'FIXTURE_CHANGED');
 for(const e of p.expectations)check(e.codigo===root&&e.nombre===root&&e.tipologiaId==='225'&&equal(e.indices,[{referencia:'547',tipo:'TEXTO',valor:'7000000000'},{referencia:'551',tipo:'TEXTO',valor:'MODELOPRUEBA'}]),'EXPECTATION_CHANGED');
 return m;
}
function derive(source,m){
 check(source?.PerfilId===m.sourceProfileId&&source.AmbitoRef===m.ambitoRef&&source.Activo===true&&source.Version?.VersionId===m.sourceVersionId&&source.Version.Estado==='PUBLICADA','SOURCE_CHANGED');
 const config=source.Version.Configuracion,all=source.Version.Reglas;
 check(config?.GabineteId===43&&config.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&config.AmbitoIntegridad==='EXPEDIENTE'&&equal(config.NombreListadoDocumental,{Modo:'SEGMENTOS',Posiciones:[2],QuitarExtension:true,Separador:'-'})&&Array.isArray(all)&&all.length===12,'SOURCE_CHANGED');
 const rules=all.filter(r=>r.Proveedor==null&&r.FuenteTipo!=='PROVEEDOR').map(r=>({...structuredClone(r),ReglaId:null}));
 check(rules.length===6,'SOURCE_RULE_CHANGED');
 for(const ref of ['547','551']){const r=one(rules.filter(r=>r.DestinoTipo==='INDICE_GABINETE'&&r.DestinoRef===ref));check(r.FuenteTipo==='ARCHIVO'&&r.TipoValor==='TEXTO'&&r.Extraccion==='SEGMENTO'&&r.Separador==='-'&&r.Posicion===(ref==='547'?2:3)&&r.EtapaResolucion==='PREFLIGHT'&&r.QuitarExtension===(ref==='551'),'SOURCE_RULE_CHANGED');}
 for(const ref of ['CODIGO','NOMBRE']){const r=one(rules.filter(r=>r.DestinoTipo==='CAMPO_EXPEDIENTE'&&r.DestinoRef===ref));check(r.FuenteTipo==='CARPETA'&&r.Extraccion==='COMPLETO','SOURCE_RULE_CHANGED');}
 check(one(rules.filter(r=>r.DestinoRef==='FECHA_INICIAL')).FuenteTipo==='IMPORTACION','SOURCE_RULE_CHANGED');
 const type=one(rules.filter(r=>r.DestinoTipo==='TIPOLOGIA'));check(type.FuenteTipo==='ARCHIVO'&&type.Extraccion==='SEGMENTO'&&type.Separador==='-'&&type.Posicion===0,'SOURCE_RULE_CHANGED');
 return {configuration:{...structuredClone(config),NombreVisible:'DOC132 indices '+(m.version===6?m.existing.producerWindowId:m.windowId).slice(0,12)},rules};
}
async function qualify(query,m,p,login){
 validateWindow(m,p);check(typeof login==='string'&&login.length>0,'ACCOUNT_REQUIRED');
 const user=one(await query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',[m.actorRef,login]));
 check(String(user.actor)===m.actorRef&&String(user.company)===m.ambitoRef&&String(user.active)==='1'&&String(user.allowed)==='1','ACCOUNT_CHANGED');
 const origins=[];for(const origin of ['RA','DA'])origins.push(one(await query(origin,'SELECT DATABASE() AS db,@@hostname AS host,@@port AS port,@@server_id AS instance',[])));
 check(origins.every(v=>['db','host','port','instance'].every(k=>v[k]!=null&&String(v[k]).length>0))&&equal(origins[0],origins[1]),'ORIGIN_NOT_PROVEN');
 const fields=await query('DA','SELECT d.id_detalle_gabinete,d.CAMPO,d.IS_REQUIRED_BACKEND,c.DATA_TYPE,c.CHARACTER_MAXIMUM_LENGTH,c.CHARACTER_SET_NAME,c.IS_NULLABLE,c.COLUMN_DEFAULT FROM system1 s INNER JOIN detalle_gabienete d ON d.id_gabinete=s.id_gabinete AND d.GABINETE=s.NOMBRE INNER JOIN information_schema.COLUMNS c ON c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME=s.NOMBRE AND c.COLUMN_NAME=d.CAMPO WHERE s.id_gabinete=? ORDER BY d.id_detalle_gabinete LIMIT 129',['43']);
 check(Array.isArray(fields)&&fields.length>0&&fields.length<=128,'FIELDS_UNAVAILABLE');
 for(const [ref,name,length] of [['547','NUMEROORDEN',40],['551','MODELO',60]]){const f=one(fields.filter(f=>String(f.id_detalle_gabinete)===ref));check(f.CAMPO===name&&f.DATA_TYPE==='varchar'&&Number(f.CHARACTER_MAXIMUM_LENGTH)===length&&f.CHARACTER_SET_NAME==='latin1','FIELD_CHANGED');}
 // Al quitar proveedores sólo se admiten sus columnas opcionales; no se inventan valores.
 const automatic=new Set(['ID','ID_EXPEDIENTE','NOMBRE','EXPEDIENTE','CLASEDOCUMENTO','NOMBRETITULAR','FECHA','TIPO_DOCUMENTAL']);
 for(const f of fields.filter(f=>!['547','551'].includes(String(f.id_detalle_gabinete))&&!automatic.has(f.CAMPO)))check(String(f.IS_REQUIRED_BACKEND)==='0'&&(f.IS_NULLABLE==='YES'||f.COLUMN_DEFAULT!=null),'OMITTED_FIELD_REQUIRED');
 const absent=one(await query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',[p.rootNames[0],m.actorRef,m.ambitoRef]));check(String(absent.total)===(m.version===6?'1':'0'),'ROOT_ALREADY_PRESENT');
 if(m.version===6){const e=m.existing,header=one(await query('RA','SELECT l.estado,l.plan_id,l.version_id,l.detencion_solicitada,r.estado AS raiz_estado,a.estado_recepcion,a.estado_efecto,a.intento_activo_id FROM ra_integracion_lote l INNER JOIN ra_integracion_raiz r ON r.lote_id=l.lote_id INNER JOIN ra_integracion_archivo a ON a.raiz_id=r.raiz_id WHERE l.lote_id=? AND r.raiz_id=? AND a.archivo_id=? AND l.solicitante_ref=? AND l.ambito_ref=? AND l.nivel_ref=? LIMIT 2',[e.loteId,e.raizId,e.archivoId,m.actorRef,m.ambitoRef,p.nivelRef]));check(header.estado==='EN_CURSO'&&String(header.plan_id)===e.planId&&String(header.version_id)===e.versionId&&String(header.detencion_solicitada)==='0'&&header.raiz_estado==='EXPEDIENTE_CONFIRMADO'&&header.estado_recepcion==='RECIBIDO'&&header.estado_efecto==='NO_INICIADO'&&header.intento_activo_id==null,'EXISTING_STORAGE_NOT_ELIGIBLE');const attempts=one(await query('RA',"SELECT COUNT(*) AS total FROM ra_integracion_intento WHERE lote_id=? AND (fase IN ('ALMACENAR','INCORPORAR') OR estado NOT IN ('CONFIRMADO','RECHAZADO'))",[e.loteId]));check(String(attempts.total)==='0','EXISTING_ATTEMPT_REQUIRES_REVIEW');}
}
async function correct({driver,controls,grant,manifest:m,loteId,archivoId}){
 check(grant.indicesWindow===m.windowId&&grant.listingWindow===m.windowId,'AUTHORIZATION_REQUIRED');
 grant.indicesCorrection={issueKey:'DOC-132',windowId:m.windowId,loteId,archivoId,write:false};
 const current=await driver.request('ConsultarCorreccionIndices',{loteId,archivoId});
 check(current.elegible===true&&current.nombreOriginal===m.originalName&&current.nombreEfectivo===m.originalName&&current.versionIndices===0&&current.versionNombre===0,'INITIAL_CORRECTION_INVALID');
 const field=one(current.campos.filter(f=>f.destinoRef==='551'));
 check(field.tipo==='TEXTO'&&field.valorHistorico==="MODELO'PRUEBA"&&field.valorEfectivo===field.valorHistorico&&field.longitudMaxima>='MODELOPRUEBA'.length&&/^[a-f0-9]{64}$/.test(field.capacidadHash||''),'INITIAL_FIELD_INVALID');
 const command=protocol.request({loteId,archivoId,revisionArchivoEsperada:current.revisionArchivo,revisionLoteEsperada:current.revisionLote,versionIndicesEsperada:0,versionNombreEsperada:0,claveOperacion:crypto.randomBytes(16).toString('hex'),motivo:m.motivo,cambios:[{destinoRef:'551',capacidadEsperada:field.capacidadHash,valorAnteriorEsperado:field.valorEfectivo,valorPropuesto:'MODELOPRUEBA'}],nombrePropuesto:m.correctedName},true);
 grant.indicesCorrection={...grant.indicesCorrection,write:true,requestSha256:protocol.digest(command)};
 await protocol.runCorrection({driver,controls,request:command,authorization:grant});return command;
}
async function runWindow({auth,profile,bytes,manifest:m,authorization,query,onReference=()=>{},onControl=()=>{},factories={}}){
 validateWindow(m,profile);shared.assertAuthorizations(authorization);check(authorization.listingWindow===m.windowId&&authorization.indicesWindow===m.windowId,'AUTHORIZATION_REQUIRED');
 if(m.version===6)return runExistingWindow({auth,profile,bytes,manifest:m,authorization,query,onReference,onControl,factories});
 const admin=factories.admin||await createProfileAdministrator(auth,profile);
 const source=await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}),sourceText=JSON.stringify(source),wanted=derive(source,m),code='DOC132I_'+m.windowId.slice(0,12).toUpperCase();
 let firstError;const observations=[];let storageCalls=0;
 try{
  const existing=await admin.call('ListarPerfiles',{codigo:code,pagina:1,tamanoPagina:2});check(existing.Total===0&&existing.Elementos?.length===0,'PROFILE_ALREADY_EXISTS');
  let p=await admin.call('CrearPerfil',{codigo:code,nombre:wanted.configuration.NombreVisible,descripcion:'E2E DOC132 indices; seis reglas sin proveedores, recursos conservados.'});
  const created={perfilId:p?.PerfilId,versionId:p?.Version?.VersionId};check(id(created.perfilId)&&id(created.versionId)&&created.perfilId!==m.sourceProfileId,'PROFILE_NOT_CONFIRMED');onReference(created);
  const identity=()=>check(p?.PerfilId===created.perfilId&&p.Version?.VersionId===created.versionId&&p.Version.PerfilId===p.PerfilId&&p.AmbitoRef===m.ambitoRef,'PROFILE_CHANGED');identity();
  p=await admin.call('GuardarBorrador',{...created,revisionVersionEsperada:p.Version.Revision,configuracion:wanted.configuration,reglas:wanted.rules});identity();
  check(equal(p.Version.Configuracion,wanted.configuration)&&equal(normalize(p.Version.Reglas),normalize(wanted.rules)),'PROFILE_CONTENT_CHANGED');
  p=await admin.call('PublicarVersion',{...created,revisionPerfilEsperada:p.Revision,revisionVersionEsperada:p.Version.Revision});identity();check(p.Version.Estado==='PUBLICADA','PROFILE_NOT_PUBLISHED');
  p=await admin.call('CambiarDisponibilidad',{perfilId:created.perfilId,revisionPerfilEsperada:p.Revision,activo:true});identity();check(p.Activo===true,'PROFILE_INACTIVE');
  profile={...profile,versionId:created.versionId};const grant={...authorization,nameWindow:m.windowId};
  const makeDriver=factories.createDriver||shared.createDriver;
  const plans=(...args)=>{const c=(factories.createPlanControls||createPlanControls)(...args);return {...c,verifyPlan:async(plan,request)=>{check(plan.snapshot?.PerfilId===created.perfilId&&equal(plan.snapshot.Configuracion,wanted.configuration)&&comparePublishedSnapshot({Reglas:normalize(plan.snapshot.Reglas)},{Reglas:normalize(wanted.rules)})&&one(plan.resultado.Elementos.filter(e=>e.Ambito==='ARCHIVO'&&e.ArchivoIdCliente==='a1')).NombreListadoDocumental===m.listingName,'PLAN_TARGET_CHANGED');return c.verifyPlan(plan,request);}};};
  const driverFactory=(...args)=>{let storage=false;const d=makeDriver(...args,{onObservation:o=>observations.push({...o,storage})});return {...d,request:async(op,payload,...rest)=>{storage=op==='AvanzarLote'&&payload.fase==='ALMACENAR';if(storage)check(++storageCalls===1,'SECOND_STORAGE_FORBIDDEN');try{return await d.request(op,payload,...rest);}finally{storage=false;}}};};
  const result=await (factories.runSingleFileWindow||require('./doc130-correccion-nombre.cjs').runSingleFileWindow)({auth,profile,bytes,manifest:m,authorization:grant,query,onReference,onControl,factories:{createDriver:driverFactory,createSelectControls:factories.createSelectControls||shared.createSelectControls,createPlanControls:plans}});
  check(storageCalls===1,'STORAGE_NOT_EXERCISED');
  return {...result,...created,newProfiles:1,newPlans:1,...await proveStored({auth,profile,manifest:m,query,result,observations,factories})};
 }catch(e){firstError=e;throw e;}finally{
  let status='FAILED';try{check(JSON.stringify(await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}))===sourceText,'SOURCE_MUTATED');status='COMPLETE';}catch(e){if(!firstError)throw e;}finally{onControl({kind:'SOURCE_POSTFLIGHT',status});}
 }
}
async function proveStored({auth,profile,manifest:m,query,result,observations,factories}){
  const makeDriver=factories.createDriver||shared.createDriver;
  const controls=(factories.createSelectControls||shared.createSelectControls)(query),before=await controls.snapshotIndices(result.loteId,result.archivoId);
  const view=await controls.snapshot(result.loteId),attempt=one(view.attempts.filter(a=>a.fase==='ALMACENAR'&&String(a.archivo_id)===result.archivoId));
  const binding=one(before.indicesVinculos),overlay=JSON.parse(binding.datos_doc);
  check(attempt.estado==='CONFIRMADO'&&String(binding.intento_id)===String(attempt.intento_id)&&Number(binding.version)===1&&overlay.Indices?.Valores?.some(v=>v.DestinoRef==='551'&&v.Valor==='MODELOPRUEBA'),'STORAGE_BINDING_CHANGED');
  const correction=JSON.parse(one(before.indicesCorrecciones).datos_doc),name=JSON.parse(one(before.correcciones).datos_doc);
  check(/^[a-f0-9]{64}$/.test(correction.SolicitudHash||'')&&name.ClaveOperacion==='INDICES_'+correction.SolicitudHash.slice(0,56)&&equal(correction.Nombre,name)&&name.Nombre?.Nombre===m.correctedName,'JOINT_BINDING_CHANGED');
  const corrected=one(observations.filter(o=>o.operation==='CorregirIndicesArchivo')),stored=one(observations.filter(o=>o.operation==='AvanzarLote'&&o.operationId!==corrected.operationId&&o.ok===true&&o.persistence==='REGISTRADO'&&o.storage===true));
  for(const o of [corrected,stored])check(o.ok===true&&o.httpStatus===200&&o.persistence==='REGISTRADO'&&/^[a-f0-9]{32}$/.test(o.operationId||''),'HISTORY_NOT_ACKNOWLEDGED');
  const manifest={version:4,issueKey:'DOC-132',windowId:m.windowId,actorRef:m.actorRef,ambitoRef:m.ambitoRef,loteId:result.loteId,archivoId:result.archivoId,correccionOperacionId:corrected.operationId,confirmacionOperacionId:stored.operationId};
  if(m.version===6)manifest.producerWindowId=m.existing.producerWindowId;
  const readGrant={environment:true,account:true,select:true,effects:false,discardable:false,listingWindow:m.windowId,diagnosticWindow:{...manifest,nivelRef:profile.nivelRef}};
  const reader=makeDriver(auth,profile,readGrant,{readOnly:true});await reader.refreshToken();
  const history=await (factories.runReadWindow||require('./doc131-diagnostico.cjs').runReadWindow)({driver:reader,query,manifest,profile});
  check(['historyRead','reopenUnchanged','cursorVerified','businessUnchanged'].every(k=>history[k]===true),'HISTORY_NOT_PROVEN');
  check(JSON.stringify(await controls.snapshotIndices(result.loteId,result.archivoId))===JSON.stringify(before),'HISTORY_CHANGED_CORRECTION');
  return {indicesCorrected:true,jointCorrection:true,singleWriter:true,historyRead:true,cursorVerified:true,reopenUnchanged:true,businessUnchanged:true,sourceProfilePreserved:true};
}
async function runExistingWindow({auth,profile,bytes,manifest:m,authorization,query,onReference,onControl,factories}){
 check(authorization.indicesExistingWindow===m.windowId,'EXISTING_AUTHORIZATION_REQUIRED');
 const e=m.existing,parse=v=>typeof v==='string'?JSON.parse(v):v;
 const admin=factories.admin||await createProfileAdministrator(auth,profile),source=await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}),sourceText=JSON.stringify(source),wanted=derive(source,m);
 const published=await admin.call('ObtenerPerfil',{perfilId:e.perfilId,versionId:e.versionId}),publishedText=JSON.stringify(published);
 check(published?.PerfilId===e.perfilId&&published.AmbitoRef===m.ambitoRef&&published.Activo===true&&published.Version?.VersionId===e.versionId&&published.Version.Estado==='PUBLICADA'&&equal(published.Version.Configuracion,wanted.configuration)&&equal(normalize(published.Version.Reglas),normalize(wanted.rules)),'EXISTING_PROFILE_CHANGED');
 const controls=(factories.createSelectControls||shared.createSelectControls)(query),plans=(factories.createPlanControls||createPlanControls)(query,profile,{userRef:m.actorRef,ambitoRef:m.ambitoRef});
 const grant={...authorization,nameCorrection:{issueKey:'DOC-132',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,write:false,names:[m.correctedName]}};
 const observations=[],driver=(factories.createDriver||shared.createDriver)(auth,profile,grant,{onObservation:o=>observations.push({...o,storage:o.operation==='AvanzarLote'})});
 await driver.refreshToken();const baseline=await plans.snapshot();let firstError,retained;
 onReference({perfilId:e.perfilId,versionId:e.versionId,planId:e.planId,loteId:e.loteId,archivoId:e.archivoId,raizId:e.raizId});
 try{
  const before=await controls.snapshot(e.loteId),context=parse(before.lot.contexto_doc),snapshot=parse(before.lot.config_doc);
  check(context?.UsuarioRef===m.actorRef&&context.AmbitoRef===m.ambitoRef&&context.NivelRef===profile.nivelRef&&String(before.lot.plan_id)===e.planId&&snapshot?.PerfilId===e.perfilId&&snapshot.VersionId===e.versionId&&equal(snapshot.Configuracion,wanted.configuration)&&comparePublishedSnapshot({Reglas:normalize(snapshot.Reglas)},{Reglas:normalize(wanted.rules)}),'EXISTING_CONTEXT_CHANGED');
  check(before.lot.estado==='EN_CURSO'&&String(before.lot.detencion_solicitada)==='0'&&before.roots.length===1&&before.files.length===1,'EXISTING_STORAGE_NOT_ELIGIBLE');
  const root=one(before.roots),file=one(before.files),identity=parse(root.identidad_expediente_doc);
  check(String(root.raiz_id)===e.raizId&&root.estado==='EXPEDIENTE_CONFIRMADO'&&root.intento_activo_id==null&&id(identity?.ExpedienteId)&&id(identity?.RelacionNivelId)&&identity.NivelRef===profile.nivelRef&&identity.OrigenLogico==='RA'&&String(file.archivo_id)===e.archivoId&&String(file.raiz_id)===e.raizId&&file.estado_recepcion==='RECIBIDO'&&file.estado_efecto==='NO_INICIADO'&&file.intento_activo_id==null&&file.resultado_doc==null,'EXISTING_STORAGE_NOT_ELIGIBLE');
  check(!before.attempts.some(a=>['ALMACENAR','INCORPORAR'].includes(a.fase)||!['CONFIRMADO','RECHAZADO'].includes(a.estado)),'EXISTING_ATTEMPT_REQUIRES_REVIEW');
  const historical=structuredClone(profile.expectations[0]);one(historical.indices.filter(i=>i.referencia==='551')).valor="MODELO'PRUEBA";shared.assertEffective(parse(file.valores_efectivos_doc),historical);
  retained=await controls.snapshotIndices(e.loteId,e.archivoId);const hash=crypto.createHash('sha256').update(bytes).digest('hex');
  check(String(retained.original.contenido_hash).toLowerCase()===hash&&String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length)&&retained.correcciones.length===0&&retained.indicesCorrecciones.length===0&&retained.indicesVinculos.length===0,'EXISTING_ORIGINAL_CHANGED');
  await controls.assertNoDocuments(before);
  await correct({driver,controls,grant,manifest:m,loteId:e.loteId,archivoId:e.archivoId});
  const current=one(await driver.pages(e.loteId,'ARCHIVOS'));check(current.recursoId===e.archivoId,'EXISTING_FILE_CHANGED');
  const stored=await driver.request('AvanzarLote',{loteId:e.loteId,recursoId:e.archivoId,fase:'ALMACENAR',revisionEsperada:current.revision,claveOperacion:crypto.randomBytes(16).toString('hex')});
  check(stored.loteId===e.loteId&&stored.archivoId===e.archivoId,'STORAGE_SCOPE_CHANGED');
  const view=await controls.snapshot(e.loteId);await require('./doc117-almacenamiento.cjs').verifyCorrectedNameStorage(controls,view,e.raizId,stored,profile.expectations[0],m.correctedName,m.listingName);
  const result={status:'PASS',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,perfilId:e.perfilId,versionId:e.versionId,continuation:true,plans:0,lots:0,roots:0,receipts:0,newProfiles:0,newPlans:0,documents:1,corrections:1,storageByIds:true,originalPreserved:true};
  const proof=await proveStored({auth,profile,manifest:m,query,result,observations,factories});return {...result,...proof};
 }catch(error){firstError=error;throw error;}finally{
  let finalError,status='FAILED';try{const after=await plans.snapshot();onControl({kind:'COUNTS',baseline,after});for(const field of ['plans','lots','roots','documents']){const delta=BigInt(after[field])-BigInt(baseline[field]);check(field==='documents'?delta>=0n&&delta<=1n&&(firstError||delta===1n):delta===0n,'EFFECT_BUDGET_EXCEEDED');}if(retained){const after=await controls.snapshotIndices(e.loteId,e.archivoId);check(equal(after.original,retained.original)&&after.detencion===retained.detencion,'ORIGINAL_CHANGED');}status='COMPLETE';}catch(error){if(!firstError)finalError=error;}finally{onControl({kind:'POSTFLIGHT',status});}
  let sourceStatus='FAILED';try{for(const [perfilId,versionId,text] of [[m.sourceProfileId,m.sourceVersionId,sourceText],[e.perfilId,e.versionId,publishedText]])check(JSON.stringify(await admin.call('ObtenerPerfil',{perfilId,versionId}))===text,'SOURCE_MUTATED');sourceStatus='COMPLETE';}catch(error){if(!firstError&&!finalError)finalError=error;}finally{onControl({kind:'SOURCE_POSTFLIGHT',status:sourceStatus});}
  if(finalError)throw finalError;
 }
}
function safeResult(v,m){
 const flags=['indicesCorrected','jointCorrection','singleWriter','historyRead','cursorVerified','reopenUnchanged','businessUnchanged','sourceProfilePreserved','storageByIds','originalPreserved'];
 if(v?.status!=='PASS'||v.windowId!==m.windowId||!['loteId','archivoId','perfilId','versionId'].every(k=>id(v[k]))||!flags.every(k=>v[k]===true)||!['documents','corrections'].every(k=>v[k]===1)||!/^[a-f0-9]{40}$/.test(v.head||'')||!['driverSha256','codeSha256','dllSha256'].every(k=>/^[a-f0-9]{64}$/.test(v[k]||''))||v.dllSha256!==m.dllSha256)return null;
 if(m.version===6){if(v.continuation!==true||!['plans','lots','roots','receipts','newProfiles','newPlans'].every(k=>v[k]===0)||!['loteId','archivoId','perfilId','versionId'].every(k=>v[k]===m.existing[k]))return null;}
 else if(!['roots','newProfiles','newPlans'].every(k=>v[k]===1))return null;
 const b=v.budget;if(!b||!['http','select'].every(k=>Number.isInteger(b[k])&&b[k]>0)||b.http>600||b.select>180||b.sessions!==1||b.stopped!==false)return null;
 return {...Object.fromEntries(['status','windowId','loteId','archivoId','perfilId','versionId','roots','documents','corrections','newProfiles','newPlans',...(m.version===6?['continuation','plans','lots','receipts']:[]),...flags,'head','codeSha256','driverSha256','dllSha256'].map(k=>[k,v[k]])),budget:{http:b.http,select:b.select,sessions:b.sessions,stopped:false}};
}
// Control técnico posterior a una ventana consumida. Sólo compone los SELECT
// existentes; no crea driver, sesión de aplicación ni invoca recuperación.
async function verifyStoredSelect({manifest:m,profile,bytes,sourceBlueprint,authorization,query,onReference=()=>{},factories={}}){
 validateWindow(m,profile);const e=m.existing;
 check(m.version===6&&authorization?.environment===true&&authorization.account===true&&authorization.select===true&&authorization.effects===false&&authorization.discardable===false&&authorization.indicesReadWindow===m.windowId&&authorization.indicesReadResource?.loteId===e.loteId&&authorization.indicesReadResource?.archivoId===e.archivoId,'READ_AUTHORIZATION_REQUIRED');
 const read=async(origin,sql,args)=>{check(['RA','DA'].includes(origin)&&/^SELECT\b/.test(sql)&&!/;|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE|SLEEP|BENCHMARK)\b/i.test(sql),'SELECT_REQUIRED');return query(origin,sql,args);};
 const parse=v=>typeof v==='string'?JSON.parse(v):v,wanted=derive(sourceBlueprint,m);
 const controls=(factories.createSelectControls||shared.createSelectControls)(read,{onPhysicalSchema:factories.onPhysicalSchema}),view=await controls.snapshot(e.loteId),context=parse(view.lot.contexto_doc),snapshot=parse(view.lot.config_doc);
 check(context?.UsuarioRef===m.actorRef&&context.AmbitoRef===m.ambitoRef&&context.NivelRef===profile.nivelRef&&String(view.lot.plan_id)===e.planId&&view.lot.estado==='COMPLETADO'&&String(view.lot.detencion_solicitada)==='0'&&snapshot?.PerfilId===e.perfilId&&snapshot.VersionId===e.versionId&&equal(snapshot.Configuracion,wanted.configuration)&&comparePublishedSnapshot({Reglas:normalize(snapshot.Reglas)},{Reglas:normalize(wanted.rules)}),'READ_CHECKPOINT_NOT_CONFIRMED');
 const file=one(view.files),root=one(view.roots),identity=parse(root.identidad_expediente_doc),stored=parse(file.resultado_doc);
 check(String(root.raiz_id)===e.raizId&&String(file.archivo_id)===e.archivoId&&String(file.raiz_id)===e.raizId&&file.estado_recepcion==='RECIBIDO'&&file.estado_efecto==='COMPLETADO'&&file.intento_activo_id==null&&root.intento_activo_id==null&&stored?.Estado==='CONFIRMADO'&&id(stored.DocumentoId)&&id(stored.InventarioId)&&id(identity?.ExpedienteId),'READ_CHECKPOINT_NOT_CONFIRMED');
 const attempt=one(view.attempts.filter(a=>a.fase==='ALMACENAR'&&String(a.archivo_id)===e.archivoId));
 check(attempt.estado==='CONFIRMADO'&&attempt.fin_utc!=null&&equal(parse(attempt.evidencia_doc),stored)&&!view.attempts.some(a=>!['CONFIRMADO','RECHAZADO'].includes(a.estado)),'READ_ATTEMPT_NOT_CONFIRMED');
 const expectedCheckpoint=authorization.indicesReadCheckpoint;
 if(expectedCheckpoint)check(expectedCheckpoint.documentoId===stored.DocumentoId&&expectedCheckpoint.inventarioId===stored.InventarioId&&expectedCheckpoint.intentoId===String(attempt.intento_id),'READ_CHECKPOINT_CHANGED');
 onReference({loteId:e.loteId,archivoId:e.archivoId,documentoId:stored.DocumentoId,inventarioId:stored.InventarioId,intentoId:String(attempt.intento_id)});
 const retained=await controls.snapshotIndices(e.loteId,e.archivoId),hash=crypto.createHash('sha256').update(bytes).digest('hex');
 check(String(retained.original.contenido_hash).toLowerCase()===hash&&String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length),'READ_ORIGINAL_CHANGED');
 const correction=parse(one(retained.indicesCorrecciones).datos_doc),name=parse(one(retained.correcciones).datos_doc),binding=one(retained.indicesVinculos),bound=parse(binding.datos_doc);
 check(correction.LoteId===e.loteId&&correction.ArchivoId===e.archivoId&&correction.RaizId===e.raizId&&correction.PlanId===e.planId&&correction.Contexto?.UsuarioRef===m.actorRef&&correction.Contexto.AmbitoRef===m.ambitoRef&&correction.Contexto.NivelRef===profile.nivelRef&&correction.Indices?.Version===1&&correction.VersionNombre===1&&correction.Indices.Valores.some(v=>v.DestinoRef==='551'&&v.Valor==='MODELOPRUEBA'&&/^[a-f0-9]{64}$/.test(v.CapacidadHash||''))&&correction.Cambios?.some(c=>c.destinoRef==='551'&&c.valorAnteriorEsperado==="MODELO'PRUEBA"&&c.valorPropuesto==='MODELOPRUEBA'),'READ_CORRECTION_CHANGED');
 check(/^[a-f0-9]{64}$/.test(correction.SolicitudHash||'')&&name.ClaveOperacion==='INDICES_'+correction.SolicitudHash.slice(0,56)&&equal(correction.Nombre,name)&&name.NombreOriginal===m.originalName&&name.Nombre?.Nombre===m.correctedName&&name.Nombre.Version===1&&String(binding.intento_id)===String(attempt.intento_id)&&Number(binding.version)===1&&equal(bound.Indices,correction.Indices),'READ_BINDING_CHANGED');
 const physical=await controls.verifyKnownDocument(view,e.raizId,{DocumentoId:stored.DocumentoId,InventarioId:stored.InventarioId},profile.expectations[0],m.correctedName,m.listingName);check(physical?.knownIdsVerified===true,'READ_PHYSICAL_NOT_PROVEN');
 const history=await read('RA',"SELECT operacion_ref,fase,codigo_publico,clasificacion,certeza FROM ra_integracion_diagnostico WHERE lote_id=? AND archivo_id=? AND usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND fase IN ('OPERATIVA','ALMACENAMIENTO') ORDER BY diagnostico_id LIMIT 33",[e.loteId,e.archivoId,m.actorRef,m.ambitoRef,profile.nivelRef]);
 check(Array.isArray(history)&&history.length===2&&history.every(r=>/^[a-f0-9]{32}$/.test(r.operacion_ref||''))&&new Set(history.map(r=>r.operacion_ref)).size===2&&one(history.filter(r=>r.fase==='ALMACENAMIENTO')).certeza==='CONFIRMADO'&&one(history.filter(r=>r.fase==='OPERATIVA')),'READ_HISTORY_NOT_PROVEN');
 for(const [perfilId,versionId,configuration,rules] of [[m.sourceProfileId,m.sourceVersionId,sourceBlueprint.Version.Configuracion,sourceBlueprint.Version.Reglas],[e.perfilId,e.versionId,wanted.configuration,wanted.rules]]){
  const version=one(await read('RA','SELECT version_id,perfil_id,estado,configuracion_doc FROM ra_integracion_perfil_version WHERE version_id=? AND perfil_id=? LIMIT 2',[versionId,perfilId]));
  const rows=await read('RA','SELECT regla_doc FROM ra_integracion_perfil_regla WHERE version_id=? ORDER BY destino_tipo,destino_ref LIMIT 129',[versionId]);
  check(String(version.version_id)===versionId&&String(version.perfil_id)===perfilId&&version.estado==='PUBLICADA'&&equal(parse(version.configuracion_doc),configuration)&&Array.isArray(rows)&&rows.length===rules.length&&equal(normalize(rows.map(r=>parse(r.regla_doc))),normalize(rules)),'READ_PUBLICATION_CHANGED');
 }
 check(equal(await controls.snapshot(e.loteId),view)&&equal(await controls.snapshotIndices(e.loteId,e.archivoId),retained),'READ_CHANGED_BUSINESS');
 return {status:'PASS',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,raizId:e.raizId,documentoId:stored.DocumentoId,inventarioId:stored.InventarioId,newEffects:0,checkpointVerified:true,singleWriter:true,jointCorrection:true,physicalIndicesVerified:true,originalMetadataPreserved:true,historyPersisted:true,publicationsVerified:true,businessUnchanged:true,applicationSession:false,apiHistoryRead:false,reopen:false};
}
async function measureStoredIndicesRead({manifest:m,profile,authorization,driver,controls,now=()=>require('node:perf_hooks').performance.now()}){
 validateWindow(m,profile);const e=m.existing,request={loteId:e.loteId,archivoId:e.archivoId,claveOperacion:null};
 check(m.version===6&&authorization?.effects===false&&authorization.discardable===false&&authorization.indicesCorrection?.write===false,'READ_AUTHORIZATION_REQUIRED');protocol.assertScope(authorization,request);
 const before=await controls.snapshotIndices(e.loteId,e.archivoId),start=now();
 const response=protocol.response(await driver.request('ConsultarCorreccionIndices',request),request),milliseconds=now()-start;
 check(Number.isFinite(milliseconds)&&milliseconds>=0&&response.elegible===false&&response.versionIndices===1&&response.versionNombre===1&&response.nombreOriginal===m.originalName&&response.nombreEfectivo===m.correctedName,'READ_PERFORMANCE_RESULT_CHANGED');
 const field=one(response.campos.filter(c=>c.destinoRef==='551')),record=JSON.parse(one(before.indicesCorrecciones).datos_doc),value=one(record.Indices.Valores.filter(v=>v.DestinoRef==='551'));
 check(field.valorHistorico==="MODELO'PRUEBA"&&field.valorEfectivo==='MODELOPRUEBA'&&field.capacidadHash===value.CapacidadHash&&field.tipo==='TEXTO','READ_PERFORMANCE_CAPACITY_CHANGED');
 check(equal(before,await controls.snapshotIndices(e.loteId,e.archivoId)),'READ_CHANGED_BUSINESS');
 return {status:'PASS',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,milliseconds,requests:1,newEffects:0,versionIndices:1,versionNombre:1,correctedValueVerified:true,capacityVerified:true,businessUnchanged:true};
}
module.exports={validateWindow,derive,qualify,correct,runWindow,safeResult,verifyStoredSelect,measureStoredIndicesRead,ORIGINAL,CORRECTED};
