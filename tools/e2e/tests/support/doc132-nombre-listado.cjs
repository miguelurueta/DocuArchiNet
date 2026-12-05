'use strict';
// Orquestación sobre DOC111/114/117/130; login, HTTP, carga y SQL son compartidos.
const shared=require('./doc111-importacion-carpetas.cjs');
const {createPlanControls,comparePublishedSnapshot}=require('./doc114-plan-importacion.cjs');
const {createProfileAdministrator,equalProfileData:equal,normalizeProfileRules:rules}=require('./doc111-partial-profile.cjs');
const check=(ok,c)=>{if(!ok)throw Error('DOC111_LISTING_'+c);};
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const NAME={Modo:'SEGMENTOS',Separador:'-',Posiciones:[1,3],QuitarExtension:true};
const continuations=new WeakMap();
function validateWindow(m,p){
 if([5,6].includes(m?.version))return require('./doc132-indices-window.cjs').validateWindow(m,p);
 shared.validateProfile(p);const keys=['version','issueKey','windowId','actorRef','ambitoRef','dllSha256','sourceProfileId','sourceVersionId','originalName','correctedName','listingName','motivo'];
 if([2,3,4].includes(m?.version))keys.push('existing');
 check(m&&Object.keys(m).length===keys.length&&keys.every(k=>Object.hasOwn(m,k))&&[1,2,3,4].includes(m.version)&&m.issueKey==='DOC-132','WINDOW_INVALID');
 check(/^[a-f0-9]{32}$/.test(m.windowId||'')&&/^[a-f0-9]{64}$/.test(m.dllSha256||'')&&m.actorRef==='141'&&m.ambitoRef==='2','WINDOW_INVALID');
 check(p.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&p.module==='GESTOR'&&p.nivelRef==='7'&&p.mode==='EXPEDIENTE'&&m.sourceProfileId==='26'&&m.sourceVersionId==='40'&&id(p.versionId),'SCOPE_CHANGED');
 if([2,3,4].includes(m.version)){const e=m.existing,fields=['producerWindowId','perfilId','versionId','planId',...(m.version>=3?['loteId','archivoId','raizId']:[])];check(e&&Object.keys(e).length===fields.length&&fields.every(k=>Object.hasOwn(e,k))&&/^[a-f0-9]{32}$/.test(e.producerWindowId||'')&&e.producerWindowId!==m.windowId&&fields.filter(k=>k!=='producerWindowId').every(k=>id(e[k]))&&e.perfilId!==m.sourceProfileId&&e.versionId!==m.sourceVersionId&&p.versionId===e.versionId,'EXISTING_SCOPE_INVALID');}
 const producer=[2,3,4].includes(m.version)?m.existing.producerWindowId:m.windowId;
 check(p.rootNames[0]==='DOC132'+producer.slice(0,12)+'-20261202'&&p.rootNames[1]==='UNUSED-NOT-SENT','ROOT_CHANGED');
 check(m.originalName==='001-79-2026-CLIENTE.pdf'&&m.correctedName==='001-79-2026-CORREGIDO.pdf'&&m.listingName==='79-CLIENTE'&&typeof m.motivo==='string'&&m.motivo.length>0&&m.motivo.length<=500,'NAME_CHANGED');
 return m;
}
async function qualify(query,m,p,login,now=Date.now){
 if([5,6].includes(m?.version))return require('./doc132-indices-window.cjs').qualify(query,m,p,login);
 validateWindow(m,p);continuations.delete(m);check(typeof login==='string'&&login.length>0,'ACCOUNT_REQUIRED');
 const user=one(await query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',[m.actorRef,login]));
 check(String(user.actor)===m.actorRef&&String(user.company)===m.ambitoRef&&String(user.active)==='1'&&String(user.allowed)==='1','ACCOUNT_CHANGED');
 const origins=[];for(const origin of ['RA','DA'])origins.push(one(await query(origin,'SELECT DATABASE() AS db,@@hostname AS host,@@port AS port,@@server_id AS instance',[])));
 check(origins.every(v=>['db','host','port','instance'].every(k=>v[k]!=null&&String(v[k]).length>0))&&equal(origins[0],origins[1]),'ORIGIN_NOT_PROVEN');
 const column=one(await query('DA',"SELECT c.DATA_TYPE,c.CHARACTER_MAXIMUM_LENGTH,c.CHARACTER_SET_NAME,t.ENGINE,t.TABLE_TYPE FROM information_schema.COLUMNS c INNER JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME='registro_producion_documental' AND c.COLUMN_NAME='SEGUNDO_NOMBRE_DOCUMENTO' LIMIT 2",[]));
 check(column.ENGINE==='InnoDB'&&column.TABLE_TYPE==='BASE TABLE'&&['varchar','char','text','mediumtext','longtext','tinytext'].includes(column.DATA_TYPE)&&Number(column.CHARACTER_MAXIMUM_LENGTH)>=m.listingName.length&&['utf8','latin1','ascii'].includes(column.CHARACTER_SET_NAME),'CAPACITY_NOT_AVAILABLE');
 const absent=one(await query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',[p.expectations[0].codigo,m.actorRef,m.ambitoRef]));check(String(absent.total)===(m.version>=3?'1':'0'),'ROOT_ALREADY_PRESENT');
 if(m.version>=3){
  const e=m.existing,header=one(await query('RA',"SELECT l.estado,l.plan_id,l.version_id,r.estado AS raiz_estado,a.estado_recepcion,a.estado_efecto,a.intento_activo_id FROM ra_integracion_lote l INNER JOIN ra_integracion_raiz r ON r.lote_id=l.lote_id INNER JOIN ra_integracion_archivo a ON a.raiz_id=r.raiz_id WHERE l.lote_id=? AND r.raiz_id=? AND a.archivo_id=? AND l.solicitante_ref=? AND l.ambito_ref=? AND l.nivel_ref=? LIMIT 2",[e.loteId,e.raizId,e.archivoId,m.actorRef,m.ambitoRef,p.nivelRef]));
  check(header.estado===(m.version===4?'COMPLETADO':'EN_CURSO')&&String(header.plan_id)===e.planId&&String(header.version_id)===e.versionId&&(m.version===4||header.raiz_estado==='EXPEDIENTE_CONFIRMADO')&&header.estado_recepcion==='RECIBIDO'&&header.estado_efecto===(m.version===4?'COMPLETADO':'NO_INICIADO')&&header.intento_activo_id==null,'EXISTING_STORAGE_NOT_ELIGIBLE');
  const attempts=one(await query('RA',m.version===4?"SELECT COUNT(*) AS total FROM ra_integracion_intento WHERE lote_id=? AND estado NOT IN ('CONFIRMADO','RECHAZADO')":"SELECT COUNT(*) AS total FROM ra_integracion_intento WHERE lote_id=? AND (fase IN ('ALMACENAR','INCORPORAR') OR estado NOT IN ('CONFIRMADO','RECHAZADO'))",[e.loteId]));check(String(attempts.total)==='0','EXISTING_ATTEMPT_REQUIRES_REVIEW');
  if(m.version===4){const confirmed=one(await query('RA',"SELECT COUNT(*) AS total FROM ra_integracion_intento WHERE lote_id=? AND fase='ALMACENAR' AND estado='CONFIRMADO'",[e.loteId]));check(String(confirmed.total)==='1','CHECKPOINT_NOT_CONFIRMED');}
  continuations.set(m,{existingStorage:m.version===3,existingRead:m.version===4});
 }
 if(m.version===2){
  const e=m.existing,header=one(await query('RA',"SELECT estado,HEX(plan_hash) AS plan_hash,DATE_FORMAT(expira_utc,'%Y-%m-%dT%H:%i:%sZ') AS expira_utc FROM ra_integracion_plan WHERE plan_id=? AND usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=? LIMIT 2",[e.planId,m.actorRef,m.ambitoRef,p.nivelRef,e.versionId]));
  check(header.estado==='REVISABLE'&&/^[a-f0-9]{64}$/i.test(header.plan_hash||'')&&Number.isFinite(Date.parse(header.expira_utc)),'EXISTING_PLAN_CHANGED');
  const lots=one(await query('RA','SELECT COUNT(*) AS total FROM ra_integracion_lote WHERE solicitante_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=?',[m.actorRef,m.ambitoRef,p.nivelRef,e.versionId]));check(String(lots.total)==='0','EXISTING_LOT_REQUIRES_REVIEW');
  continuations.set(m,{planHash:header.plan_hash.toLowerCase(),replaceExpired:Date.parse(header.expira_utc)<=now()+300000});
 }
}
function validateSource(source,m){
 check(source?.PerfilId===m.sourceProfileId&&source.AmbitoRef===m.ambitoRef&&source.Activo===true&&source.Version?.VersionId===m.sourceVersionId&&source.Version.Estado==='PUBLICADA','SOURCE_CHANGED');
 const cfg=source.Version.Configuracion,rr=source.Version.Reglas;
 check(cfg.GabineteId===10&&cfg.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&cfg.AmbitoIntegridad==='EXPEDIENTE'&&cfg.NombreListadoDocumental==null&&Array.isArray(rr)&&rr.length===5,'SOURCE_CHANGED');
 const r=(type,ref)=>one(rr.filter(x=>x.DestinoTipo===type&&x.DestinoRef===ref));
 const code=r('CAMPO_EXPEDIENTE','CODIGO'),name=r('CAMPO_EXPEDIENTE','NOMBRE'),date=r('CAMPO_EXPEDIENTE','FECHA_INICIAL'),type=r('TIPOLOGIA','TIPO_DOCUMENTAL'),deferred=r('INDICE_GABINETE','14');
 check(code.FuenteTipo==='CARPETA'&&code.Extraccion==='SEGMENTO'&&code.Separador==='-'&&code.Posicion===0&&name.FuenteTipo==='CARPETA'&&name.Extraccion==='COMPLETO','SOURCE_RULE_CHANGED');
 check(date.FuenteTipo==='CARPETA'&&date.Extraccion==='SEGMENTO'&&date.Posicion===1&&date.Separador==='-'&&date.FormatoFecha==='yyyyMMdd'&&type.FuenteTipo==='ARCHIVO'&&type.Extraccion==='SEGMENTO'&&type.Separador==='-'&&type.Posicion===1&&type.QuitarExtension===true,'SOURCE_RULE_CHANGED');
 check(deferred.FuenteTipo==='EXPEDIENTE'&&deferred.PropiedadExpediente==='ID'&&deferred.EtapaResolucion==='TRAS_EXPEDIENTE','SOURCE_RULE_CHANGED');return source;
}
async function runWindow({auth,profile,bytes,manifest:m,authorization,query,onReference=()=>{},onControl=()=>{},factories={}}){
 if([5,6].includes(m?.version))return require('./doc132-indices-window.cjs').runWindow({auth,profile,bytes,manifest:m,authorization,query,onReference,onControl,factories});
 validateWindow(m,profile);shared.assertAuthorizations(authorization);check(authorization.listingWindow===m.windowId,'AUTHORIZATION_REQUIRED');
 if(factories.beforeCorrection!==undefined||authorization.diagnosticFaultWindow!==undefined)check(m.version===1&&typeof factories.beforeCorrection==='function'&&authorization.diagnosticFaultWindow===m.windowId,'AUTHORIZATION_REQUIRED');
 if(m.version>=3)return runExistingStorageWindow({auth,profile,bytes,manifest:m,authorization,query,onReference,onControl,factories});
 const admin=factories.admin||await createProfileAdministrator(auth,profile);
 const source=validateSource(await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}),m),sourceText=JSON.stringify(source);
 const producer=m.version===2?m.existing.producerWindowId:m.windowId;
 const code='DOC132_'+producer.slice(0,12).toUpperCase(),title='DOC132 listado '+producer.slice(0,12);
 if(m.version!==2){const existing=await admin.call('ListarPerfiles',{codigo:code,pagina:1,tamanoPagina:2});check(existing.Total===0&&existing.Elementos?.length===0,'PROFILE_ALREADY_EXISTS');}
 const resume=m.version===2?continuations.get(m):null;check(m.version!==2||resume,'CONTINUATION_PREFLIGHT_REQUIRED');
 let created,firstError,result,lostAck=false,recovery=false,prepared=false,newPlans=0;
 const configuration={...structuredClone(source.Version.Configuracion),NombreVisible:title,NombreListadoDocumental:structuredClone(NAME)},wantedRules=source.Version.Reglas.map(r=>({...r,ReglaId:null}));
 try{
  let p=m.version===2?await admin.call('ObtenerPerfil',{perfilId:m.existing.perfilId,versionId:m.existing.versionId}):await admin.call('CrearPerfil',{codigo:code,nombre:title,descripcion:'Prueba DOC132 autorizada; conservar recursos.'});
  check(id(p?.PerfilId)&&id(p?.Version?.VersionId)&&p.PerfilId!==m.sourceProfileId&&p.Version.PerfilId===p.PerfilId,'PROFILE_NOT_CONFIRMED');created={perfilId:p.PerfilId,versionId:p.Version.VersionId};onReference(created);
  if(m.version===2)check(created.perfilId===m.existing.perfilId&&created.versionId===m.existing.versionId,'EXISTING_PROFILE_CHANGED');
  const identity=()=>check(p?.PerfilId===created.perfilId&&p.Version?.VersionId===created.versionId&&p.AmbitoRef===m.ambitoRef,'PROFILE_NOT_CONFIRMED');
  if(m.version!==2){p=await admin.call('GuardarBorrador',{...created,revisionVersionEsperada:p.Version.Revision,configuracion:configuration,reglas:wantedRules});identity();}
  check(equal(p.Version.Configuracion,configuration)&&equal(rules(p.Version.Reglas),rules(wantedRules)),'PROFILE_CONTENT_CHANGED');
  if(m.version!==2){p=await admin.call('PublicarVersion',{...created,revisionPerfilEsperada:p.Revision,revisionVersionEsperada:p.Version.Revision});identity();}
  check(p.Version.Estado==='PUBLICADA','PROFILE_NOT_PUBLISHED');
  if(p.Activo!==true&&m.version!==2){p=await admin.call('CambiarDisponibilidad',{perfilId:created.perfilId,revisionPerfilEsperada:p.Revision,activo:true});identity();}
  check(p.Activo===true,'PROFILE_INACTIVE');
  profile={...profile,versionId:created.versionId};const grant={...authorization,nameWindow:m.windowId};
  const baseControls=(factories.createSelectControls||shared.createSelectControls)(query);
  const controls={...baseControls,verifyKnownDocument:async(view,rootId,stored,expected,technical,listing)=>{const identity=JSON.parse(one(view.roots.filter(r=>String(r.raiz_id)===rootId)).identidad_expediente_doc);const resolved=structuredClone(expected);check(resolved.indices.length===1&&resolved.indices[0].referencia==='14'&&resolved.indices[0].valor==='CONFIRMED_EXPEDIENTE_ID','DEFERRED_EXPECTATION_CHANGED');resolved.indices[0].valor=identity.ExpedienteId;return baseControls.verifyKnownDocument(view,rootId,stored,resolved,technical,listing);}};
  const planFactory=factories.createPlanControls||createPlanControls;
  const wrappedPlans=(...args)=>{const c=planFactory(...args);return {...c,verifyPlan:async(plan,request)=>{const item=one(plan.resultado.Elementos.filter(e=>e.Ambito==='ARCHIVO'&&e.ArchivoIdCliente==='a1'));check(item.NombreListadoDocumental===m.listingName&&equal(plan.snapshot.Configuracion.NombreListadoDocumental,NAME),'PLAN_TARGET_CHANGED');return c.verifyPlan(plan,request);}};};
  const driverFactory=(...args)=>{const d=(factories.createDriver||shared.createDriver)(...args);return {...d,request:async(op,payload,...rest)=>{
   if(op==='PrepararPlan'){
    check(!prepared,'SECOND_PREPARATION_FORBIDDEN');prepared=true;
    if(m.version===2){
     const pc=wrappedPlans(query,profile,{userRef:m.actorRef,ambitoRef:m.ambitoRef});
     const stored=await pc.readExisting(m.existing.planId,resume.planHash);check(stored.snapshot?.PerfilId===created.perfilId&&stored.snapshot.VersionId===created.versionId&&equal(stored.snapshot.Configuracion,configuration)&&comparePublishedSnapshot({Reglas:rules(stored.snapshot.Reglas)},{Reglas:rules(wantedRules)}),'EXISTING_PLAN_SNAPSHOT_CHANGED');
     await pc.verifyPlan(stored,payload);if(!resume.replaceExpired)return stored;
    }
    const next=await d.request(op,payload,...rest);check(id(next?.planId),'PLAN_NOT_CONFIRMED');newPlans=1;return next;
   }
   if(op!=='AvanzarLote'||payload.fase!=='ALMACENAR')return d.request(op,payload,...rest);
   check(!lostAck,'SECOND_STORAGE_FORBIDDEN');const withheld=await d.request(op,payload,...rest);check(withheld.estado==='CONFIRMADO','STORAGE_NOT_CONFIRMED');lostAck=true;
   // Retener la primera entrega al consumidor. La recuperación toma IDs del
   // checkpoint por SELECT, nunca reenvía AvanzarLote ni deduce por el nombre.
   const view=await controls.snapshot(payload.loteId),attempt=one(view.attempts.filter(i=>String(i.archivo_id)===payload.recursoId&&i.fase==='ALMACENAR'));
   check(attempt.estado==='CONFIRMADO'&&id(String(attempt.intento_id)),'CHECKPOINT_NOT_CONFIRMED');const before=JSON.stringify(view);
   const reconciled=await d.request('ReconciliarRecurso',{loteId:payload.loteId,intentoId:String(attempt.intento_id),revisionEsperada:Number(view.lot.revision)});
   check(reconciled.resuelta===true&&reconciled.repeticion===true&&reconciled.estado==='CONFIRMADO'&&id(reconciled.documentoId)&&id(reconciled.inventarioId),'RECOVERY_NOT_CONFIRMED');
   check(JSON.stringify(await controls.snapshot(payload.loteId))===before,'RECOVERY_CHANGED_CHECKPOINT');recovery=true;
   return {loteId:payload.loteId,archivoId:payload.recursoId,estado:reconciled.estado,documentoId:reconciled.documentoId,inventarioId:reconciled.inventarioId};
  }};};
  result=await (factories.runSingleFileWindow||require('./doc130-correccion-nombre.cjs').runSingleFileWindow)({auth,profile,bytes,manifest:m,authorization:grant,query,onReference,onControl,beforeCorrection:factories.beforeCorrection,factories:{createDriver:driverFactory,createSelectControls:()=>controls,createPlanControls:wrappedPlans,expectedNewPlans:()=>newPlans}});
  check(lostAck&&recovery,'RECOVERY_NOT_EXERCISED');
  const verifyDriver=(factories.createDriver||shared.createDriver)(auth,profile,grant);await verifyDriver.refreshToken();await verifyDriver.reopen(result.loteId);
  const before=await controls.snapshot(result.loteId);await verifyDriver.request('ConsultarLote',{loteId:result.loteId});check(JSON.stringify(await controls.snapshot(result.loteId))===JSON.stringify(before),'REOPEN_CHANGED_CHECKPOINT');
  return {...result,...created,listingVerified:true,sourceProfilePreserved:true,lostAck:true,recovery:true,reopenUnchanged:true,newProfiles:m.version===2?0:1,existingProfileReused:m.version===2,existingPlanUsed:m.version===2&&!resume.replaceExpired,newPlans};
 }catch(e){firstError=e;const code=failureCode(e);if(code!==e?.message)throw Error(code);throw e;}
 finally{let status='FAILED';try{check(JSON.stringify(await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}))===sourceText,'SOURCE_MUTATED');status='COMPLETE';}catch(e){if(!firstError)throw e;}finally{onControl({kind:'SOURCE_POSTFLIGHT',status});}}
}
// Continuación sobre el archivo recibido/corregido: mismos controles DOC114/117,
// sesión y transporte DOC111; ninguna preparación, recepción o corrección nueva.
async function runExistingStorageWindow({auth,profile,bytes,manifest:m,authorization,query,onReference,onControl,factories}){
 const readOnly=m.version===4;
 check(continuations.get(m)?.[readOnly?'existingRead':'existingStorage']===true,'CONTINUATION_PREFLIGHT_REQUIRED');continuations.delete(m);
 const e=m.existing,parse=v=>typeof v==='string'?JSON.parse(v):v;
 const admin=factories.admin||await createProfileAdministrator(auth,profile);
 const source=validateSource(await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}),m),sourceText=JSON.stringify(source);
 const controls=(factories.createSelectControls||shared.createSelectControls)(query),plans=(factories.createPlanControls||createPlanControls)(query,profile,{userRef:m.actorRef,ambitoRef:m.ambitoRef});
 const grant={...authorization,...(readOnly?{effects:false,discardable:false}:{}),nameWindow:m.windowId,nameCorrection:{issueKey:'DOC-132',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,write:false,names:[m.correctedName]}};
 const raw=(factories.createDriver||shared.createDriver)(auth,profile,grant,readOnly?{readOnly:true}:{});let storage=0,recovery=0,firstError,retained;
 const request=async(op,payload)=>{
  if(readOnly)check(op==='ConsultarLote'&&payload.loteId===e.loteId,'CONTINUATION_MUTATION_FORBIDDEN');
  if(op==='AvanzarLote'){check(payload.loteId===e.loteId&&payload.recursoId===e.archivoId&&payload.fase==='ALMACENAR'&&storage===0,'CONTINUATION_MUTATION_FORBIDDEN');storage++;}
  else if(op==='ReconciliarRecurso'){check(payload.loteId===e.loteId&&storage===1&&recovery===0,'CONTINUATION_MUTATION_FORBIDDEN');recovery++;}
  else check(['ConsultarCorreccionNombre','ConsultarLote'].includes(op)&&payload.loteId===e.loteId,'CONTINUATION_MUTATION_FORBIDDEN');
  return raw.request(op,payload);
 };
 await raw.refreshToken();const baseline=await plans.snapshot();
 onReference({perfilId:e.perfilId,versionId:e.versionId,planId:e.planId,loteId:e.loteId,archivoId:e.archivoId,raizId:e.raizId});
 try{
  const before=await controls.snapshot(e.loteId),context=parse(before.lot.contexto_doc),snapshot=parse(before.lot.config_doc);
  check(context?.UsuarioRef===m.actorRef&&context.AmbitoRef===m.ambitoRef&&context.NivelRef===profile.nivelRef&&String(before.lot.plan_id)===e.planId&&snapshot?.PerfilId===e.perfilId&&snapshot.VersionId===e.versionId&&equal(snapshot.Configuracion.NombreListadoDocumental,NAME)&&snapshot.Configuracion.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&snapshot.Configuracion.AmbitoIntegridad===profile.mode,'EXISTING_CONTEXT_CHANGED');
  check(before.lot.estado===(readOnly?'COMPLETADO':'EN_CURSO')&&String(before.lot.detencion_solicitada)==='0'&&before.roots.length===1&&before.files.length===1,'EXISTING_STORAGE_NOT_ELIGIBLE');
  const root=one(before.roots),file=one(before.files),identity=parse(root.identidad_expediente_doc);
  check(String(root.raiz_id)===e.raizId&&(readOnly||root.estado==='EXPEDIENTE_CONFIRMADO')&&root.intento_activo_id==null&&id(identity?.ExpedienteId)&&id(identity?.RelacionNivelId)&&identity.NivelRef===profile.nivelRef&&identity.OrigenLogico==='RA'&&String(file.archivo_id)===e.archivoId&&String(file.raiz_id)===e.raizId&&file.estado_recepcion==='RECIBIDO'&&file.estado_efecto===(readOnly?'COMPLETADO':'NO_INICIADO')&&file.intento_activo_id==null&&(readOnly||file.resultado_doc==null),'EXISTING_STORAGE_NOT_ELIGIBLE');
  check(!before.attempts.some(a=>(!readOnly&&['ALMACENAR','INCORPORAR'].includes(a.fase))||!['CONFIRMADO','RECHAZADO'].includes(a.estado)),'EXISTING_ATTEMPT_REQUIRES_REVIEW');
  const expected=structuredClone(profile.expectations[0]);check(expected.indices.length===1&&expected.indices[0].referencia==='14'&&expected.indices[0].valor==='CONFIRMED_EXPEDIENTE_ID','DEFERRED_EXPECTATION_CHANGED');expected.indices[0].valor=identity.ExpedienteId;shared.assertEffective(parse(file.valores_efectivos_doc),expected);
  retained=await controls.snapshotNombre(e.loteId,e.archivoId);const fixtureHash=require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  check(String(retained.original.contenido_hash).toLowerCase()===fixtureHash&&String(retained.original.bytes_previstos)===String(bytes.length)&&String(retained.original.bytes_recibidos)===String(bytes.length)&&retained.correcciones.length===1,'EXISTING_ORIGINAL_CHANGED');
  const correction=parse(one(retained.correcciones).datos_doc);
  check(correction.LoteId===e.loteId&&correction.ArchivoId===e.archivoId&&correction.RaizId===e.raizId&&correction.UsuarioRef===m.actorRef&&correction.AmbitoRef===m.ambitoRef&&correction.NombreOriginal===m.originalName&&correction.Nombre?.Version===1&&correction.Nombre.Nombre===m.correctedName&&Array.isArray(correction.Nombre.CamposNombre)&&correction.Nombre.CamposNombre.length===0,'EXISTING_CORRECTION_CHANGED');
  const goal=parse(one(await query('RA',"SELECT detalle_doc FROM ra_integracion_evento WHERE lote_id=? AND recurso_tipo='ARCHIVO' AND recurso_id=? AND accion='OBJETIVO_NOMBRE_LISTADO_V1' AND actor_ref=? AND intento_id IS NULL ORDER BY evento_id LIMIT 2",[e.loteId,e.archivoId,m.actorRef])).detalle_doc);
  check(goal.PlanId===e.planId&&goal.LoteId===e.loteId&&goal.RaizId===e.raizId&&goal.ArchivoId===e.archivoId&&goal.Valor===m.listingName,'EXISTING_TARGET_CHANGED');
  let stored;
  if(readOnly){const result=parse(file.resultado_doc);check(result?.Estado==='CONFIRMADO'&&id(result.DocumentoId)&&id(result.InventarioId),'CHECKPOINT_NOT_CONFIRMED');stored={loteId:e.loteId,archivoId:e.archivoId,estado:result.Estado,documentoId:result.DocumentoId,inventarioId:result.InventarioId};}
  else{
   await controls.assertNoDocuments(before);
   const current=await request('ConsultarCorreccionNombre',{loteId:e.loteId,archivoId:e.archivoId});check(current.elegible===true&&current.nombreOriginal===m.originalName&&current.nombreEfectivo===m.correctedName&&current.versionCorreccion===1&&current.revisionArchivo===Number(file.revision)&&current.revisionLote===Number(before.lot.revision),'EXISTING_CORRECTION_CHANGED');
   stored=await request('AvanzarLote',{loteId:e.loteId,recursoId:e.archivoId,fase:'ALMACENAR',revisionEsperada:current.revisionArchivo,claveOperacion:require('node:crypto').randomBytes(16).toString('hex')});
  }
  check(stored.loteId===e.loteId&&stored.archivoId===e.archivoId&&stored.estado==='CONFIRMADO','STORAGE_NOT_CONFIRMED');
  // Retener la entrega al consumidor y recuperar el checkpoint sin almacenar otra vez.
  const view=readOnly?before:await controls.snapshot(e.loteId),attempt=one(view.attempts.filter(a=>a.fase==='ALMACENAR'&&String(a.archivo_id)===e.archivoId));check(attempt.estado==='CONFIRMADO'&&id(String(attempt.intento_id)),'CHECKPOINT_NOT_CONFIRMED');
  if(readOnly)check(equal(parse(attempt.evidencia_doc),parse(file.resultado_doc)),'CHECKPOINT_NOT_CONFIRMED');
  const checkpoint=JSON.stringify(view),reconciled=readOnly?stored:await request('ReconciliarRecurso',{loteId:e.loteId,intentoId:String(attempt.intento_id),revisionEsperada:Number(view.lot.revision)});
  check((readOnly||(reconciled.resuelta===true&&reconciled.repeticion===true))&&reconciled.estado==='CONFIRMADO'&&id(reconciled.documentoId)&&id(reconciled.inventarioId),'RECOVERY_NOT_CONFIRMED');
  check(JSON.stringify(await controls.snapshot(e.loteId))===checkpoint,'RECOVERY_CHANGED_CHECKPOINT');
  await require('./doc117-almacenamiento.cjs').verifyCorrectedNameStorage(controls,view,e.raizId,{loteId:e.loteId,archivoId:e.archivoId,estado:reconciled.estado,documentoId:reconciled.documentoId,inventarioId:reconciled.inventarioId},expected,m.correctedName,m.listingName);
  await raw.reopen(e.loteId);await request('ConsultarLote',{loteId:e.loteId});check(JSON.stringify(await controls.snapshot(e.loteId))===checkpoint,'REOPEN_CHANGED_CHECKPOINT');
  check(storage===(readOnly?0:1)&&recovery===(readOnly?0:1),'RECOVERY_NOT_EXERCISED');
  if(readOnly)return {status:'PASS',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,perfilId:e.perfilId,versionId:e.versionId,documentoId:stored.documentoId,inventarioId:stored.inventarioId,continuation:true,readOnly:true,verifiedDocuments:1,plans:0,lots:0,roots:0,receipts:0,documents:0,corrections:0,totalCorrections:1,newProfiles:0,newPlans:0,existingProfileReused:true,listingVerified:true,sourceProfilePreserved:true,lostAck:false,recovery:false,reopenUnchanged:true,storageByIds:true,originalPreserved:true,singleWriter:true};
  return {status:'PASS',windowId:m.windowId,loteId:e.loteId,archivoId:e.archivoId,perfilId:e.perfilId,versionId:e.versionId,continuation:true,plans:0,lots:0,roots:0,receipts:0,documents:1,corrections:0,totalCorrections:1,newProfiles:0,newPlans:0,existingProfileReused:true,listingVerified:true,sourceProfilePreserved:true,lostAck:true,recovery:true,reopenUnchanged:true,storageByIds:true,originalPreserved:true,singleWriter:true};
 }catch(error){firstError=error;throw error;}
 finally{
  let finalError,status='FAILED';try{const after=await plans.snapshot();onControl({kind:'COUNTS',baseline,after});for(const field of ['plans','lots','roots','documents']){const delta=BigInt(after[field])-BigInt(baseline[field]);check(!readOnly&&field==='documents'?delta>=0n&&delta<=1n&&(firstError||delta===1n):delta===0n,'EFFECT_BUDGET_EXCEEDED');}if(retained){const fresh=await controls.snapshotNombre(e.loteId,e.archivoId);check(JSON.stringify(fresh.original)===JSON.stringify(retained.original)&&JSON.stringify(fresh.correcciones)===JSON.stringify(retained.correcciones)&&fresh.detencion===retained.detencion,'ORIGINAL_CHANGED');}status='COMPLETE';}catch(error){if(!firstError)finalError=error;}finally{onControl({kind:'POSTFLIGHT',status});}
  let sourceStatus='FAILED';try{check(JSON.stringify(await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}))===sourceText,'SOURCE_MUTATED');sourceStatus='COMPLETE';}catch(error){if(!firstError&&!finalError)finalError=error;}finally{onControl({kind:'SOURCE_POSTFLIGHT',status:sourceStatus});}
  if(finalError)throw finalError;
 }
}
function safeExistingResult(v,m){
 if(m.version===4){
  const flags=['continuation','readOnly','existingProfileReused','listingVerified','sourceProfilePreserved','reopenUnchanged','storageByIds','originalPreserved','singleWriter'],zero=['plans','lots','roots','receipts','documents','corrections','newProfiles','newPlans'];
  if(v.status!=='PASS'||v.windowId!==m.windowId||v.loteId!==m.existing.loteId||v.archivoId!==m.existing.archivoId||v.perfilId!==m.existing.perfilId||v.versionId!==m.existing.versionId||!id(v.documentoId)||!id(v.inventarioId)||v.verifiedDocuments!==1||v.totalCorrections!==1||v.lostAck!==false||v.recovery!==false||!zero.every(k=>v[k]===0)||!flags.every(k=>v[k]===true)||!/^[a-f0-9]{40}$/.test(v.head||'')||!['driverSha256','codeSha256','dllSha256'].every(k=>/^[a-f0-9]{64}$/.test(v[k]||''))||v.dllSha256!==m.dllSha256)return null;
  return Object.fromEntries(['status','windowId','loteId','archivoId','perfilId','versionId','documentoId','inventarioId','verifiedDocuments','totalCorrections','lostAck','recovery',...zero,...flags,'head','codeSha256','driverSha256','dllSha256'].map(k=>[k,v[k]]));
 }
 const flags=['continuation','existingProfileReused','listingVerified','sourceProfilePreserved','lostAck','recovery','reopenUnchanged','storageByIds','originalPreserved','singleWriter'],zero=['plans','lots','roots','receipts','corrections','newProfiles','newPlans'];
 if(v.status!=='PASS'||v.windowId!==m.windowId||v.loteId!==m.existing.loteId||v.archivoId!==m.existing.archivoId||v.perfilId!==m.existing.perfilId||v.versionId!==m.existing.versionId||v.documents!==1||v.totalCorrections!==1||!zero.every(k=>v[k]===0)||!flags.every(k=>v[k]===true)||!/^[a-f0-9]{40}$/.test(v.head||'')||!['driverSha256','codeSha256','dllSha256'].every(k=>/^[a-f0-9]{64}$/.test(v[k]||''))||v.dllSha256!==m.dllSha256)return null;
 return Object.fromEntries(['status','windowId','loteId','archivoId','perfilId','versionId','documents','totalCorrections',...zero,...flags,'head','codeSha256','driverSha256','dllSha256'].map(k=>[k,v[k]]));
}
async function runDiagnosticWindow(args){
 const {manifest:m,profile,authorization,auth,query,onReference=()=>{},factories={}}=args;
 validateWindow(m,profile);shared.assertAuthorizations(authorization);
 check(m.version===1&&authorization.listingWindow===m.windowId&&authorization.diagnosticFaultWindow===m.windowId,'AUTHORIZATION_REQUIRED');
 const history=require('./doc131-diagnostico.cjs'),observations=[];let rejected;
 const createDriver=(a,p,g,options={})=>(factories.createDriver||shared.createDriver)(a,p,g,{...options,onObservation:o=>observations.push(o)});
 const result=await (factories.runListingWindow||runWindow)({...args,factories:{...factories,createDriver,beforeCorrection:async context=>{
  check(!rejected,'SECOND_REJECTION_FORBIDDEN');
  rejected=await (factories.proveExpectedStaleCorrection||history.proveExpectedStaleCorrection)({...context,observations});
 }}});
 check(rejected&&rejected.loteId===result.loteId&&rejected.archivoId===result.archivoId,'REJECTION_NOT_PROVEN');
 const stored=observations.filter(o=>o.operation==='AvanzarLote'&&o.ok&&o.persistence==='REGISTRADO').at(-1);
 check(stored,'STORAGE_DIAGNOSTIC_MISSING');
 const manifest={version:3,issueKey:'DOC-132',windowId:require('node:crypto').randomBytes(16).toString('hex'),actorRef:m.actorRef,ambitoRef:m.ambitoRef,dllSha256:m.dllSha256,loteId:result.loteId,archivoId:result.archivoId,rechazoOperacionId:rejected.operationId,confirmacionOperacionId:stored.operationId,rechazoCerteza:'INCIERTO',rechazoCodigo:'CONFLICTO_REVISION',expectedCause:'CONFLICTO_REVISION',producerWindowId:m.windowId};
 const readProfile={...profile,versionId:result.versionId};history.validateWindow(manifest,readProfile);
 const grant={environment:true,account:true,select:true,effects:false,discardable:false,listingWindow:manifest.windowId,diagnosticWindow:{...manifest,nivelRef:profile.nivelRef}};
 const driver=createDriver(auth,readProfile,grant,{readOnly:true});await driver.refreshToken();
 const proof=await (factories.runReadWindow||history.runReadWindow)({driver,query,manifest,profile:readProfile});
 check(['historyRead','reopenUnchanged','cursorVerified','businessUnchanged','expectedCauseVerified'].every(k=>proof[k]===true),'HISTORY_NOT_PROVEN');
 return {...result,diagnosticRejected:true,...Object.fromEntries(['historyRead','cursorVerified','businessUnchanged','expectedCauseVerified'].map(k=>[k,true]))};
}
function safeResult(line,m,requireDiagnostic=false){if(!m)return null;line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();const prefix='DOC111_LISTING_RESULT=';if(!line.startsWith(prefix))return null;let v;try{v=JSON.parse(line.slice(prefix.length));}catch{return null;}
 if(requireDiagnostic&&m.version!==1)return null;
 if([5,6].includes(m.version))return require('./doc132-indices-window.cjs').safeResult(v,m);
 if(m.version>=3)return safeExistingResult(v,m);
 const flags=['listingVerified','sourceProfilePreserved','lostAck','recovery','reopenUnchanged','storageByIds','originalPreserved'];if(v.status!=='PASS'||v.windowId!==m.windowId||!['loteId','archivoId','perfilId','versionId'].every(k=>id(v[k]))||v.roots!==1||v.documents!==1||v.corrections!==1||!flags.every(k=>v[k]===true)||v.newProfiles!==(m.version===2?0:1)||!/^[a-f0-9]{40}$/.test(v.head)||!['driverSha256','codeSha256','dllSha256'].every(k=>/^[a-f0-9]{64}$/.test(v[k])))return null;
 if(m.version===2&&(v.perfilId!==m.existing.perfilId||v.versionId!==m.existing.versionId||v.existingProfileReused!==true||typeof v.existingPlanUsed!=='boolean'||v.newPlans!==(v.existingPlanUsed?0:1)))return null;
 const diagnosticFlags=['diagnosticRejected','historyRead','cursorVerified','businessUnchanged','expectedCauseVerified'];if(requireDiagnostic&&(m.version!==1||!diagnosticFlags.every(k=>v[k]===true)))return null;
 return Object.fromEntries(['status','windowId','loteId','archivoId','perfilId','versionId','roots','documents','corrections','newProfiles','newPlans','existingProfileReused','existingPlanUsed',...flags,...(requireDiagnostic?diagnosticFlags:[]),'head','codeSha256','driverSha256','dllSha256'].map(k=>[k,v[k]]));}
function safeMarker(line,m){if(!m)return null;line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();const match=/^(DOC111_LISTING_REFERENCE|DOC111_LISTING_CONTROL|DOC111_LISTING_BUDGET|DOC111_LISTING_COUNTS)=(.+)$/.exec(line);if(!match)return null;let v;try{v=JSON.parse(match[2]);}catch{return null;}if(v.windowId!==m.windowId)return null;
 if(match[1].endsWith('COUNTS')){const keys=['plans','lots','roots','documents'];if(![v.baseline,v.after].every(o=>o&&keys.every(k=>/^\d{1,12}$/.test(String(o[k])))))return null;return {prefix:match[1],kind:'COUNTS',value:{windowId:m.windowId,...Object.fromEntries(['baseline','after'].map(name=>[name,Object.fromEntries(keys.map(k=>[k,String(v[name][k])]))]))}};}
 if(match[1].endsWith('REFERENCE')){const keys=['planId','loteId','archivoId','raizId','perfilId','versionId'].filter(k=>Object.hasOwn(v,k));if(!keys.length||!keys.every(k=>id(v[k])))return null;return {prefix:match[1],kind:'REFERENCE',value:{windowId:m.windowId,...Object.fromEntries(keys.map(k=>[k,v[k]]))}};}
 if(match[1].endsWith('CONTROL')){if(!['POSTFLIGHT','SOURCE_POSTFLIGHT'].includes(v.kind)||!['COMPLETE','FAILED'].includes(v.status))return null;return {prefix:match[1],kind:'CONTROL',value:{windowId:m.windowId,kind:v.kind,status:v.status}};}
 if(!['http','select','sessions'].every(k=>Number.isInteger(v[k])&&v[k]>=0)||v.http>600||v.select>180||v.sessions>1||typeof v.stopped!=='boolean')return null;
 return {prefix:match[1],kind:'BUDGET',value:{windowId:m.windowId,http:v.http,select:v.select,sessions:v.sessions,stopped:v.stopped}};
}
function failureCode(e){
 const value=e?.message||'';if(/^DOC111_[A-Z_]{3,70}$/.test(value))return value;
 if(/^DOC132_INDICES_[A-Z_]{3,50}$/.test(value))return value.replace('DOC132_','DOC111_');
 const transport=/^DOC110_TRANSPORT_FAILED: (ConsultarCorreccionIndices|CorregirIndicesArchivo); resultado no confirmado\. Sin reintento automático\.$/.exec(value);
 if(transport)return transport[1]==='ConsultarCorreccionIndices'?'DOC111_INDICES_TRANSPORT_LOOKUP':'DOC111_INDICES_TRANSPORT_CORRECTION';
 const known=['STORED_RESULT_CHANGED','STORED_PLAN_INVALID','STORED_EXPIRY_INVALID','STORED_MANIFEST_CHANGED','STORED_CONTEXT_INVALID','STORED_JSON_INVALID','STORED_VERSION_CHANGED','STORED_SCHEMA_INVALID'];
 for(const code of known)if(value==='DOC114_'+code)return 'DOC111_LISTING_'+code;
 if(/^DOC110_TRANSPORT_FAILED: [A-Za-z]+; resultado no confirmado\. Sin reintento automático\.$/.test(value))return 'DOC111_LISTING_TRANSPORT_NOT_CONFIRMED';return 'DOC111_LISTING_UNEXPECTED_ERROR';
}
module.exports={runIndicesCorrection:require('./doc132-correccion-indices.cjs').runCorrection,NAME,validateWindow,validateSource,qualify,runWindow,runDiagnosticWindow,safeResult,safeMarker,failureCode};
