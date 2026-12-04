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
 check(m&&Object.keys(m).length===keys.length&&keys.every(k=>Object.hasOwn(m,k))&&m.version===5&&m.issueKey==='DOC-132'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&/^[a-f0-9]{64}$/.test(m.dllSha256||''),'WINDOW_INVALID');
 check(m.actorRef==='141'&&m.ambitoRef==='2'&&m.sourceProfileId==='29'&&m.sourceVersionId==='54'&&id(p.versionId)&&p.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&p.module==='GESTOR'&&p.nivelRef==='7'&&p.mode==='EXPEDIENTE','SCOPE_CHANGED');
 const root='DOC132I'+m.windowId.slice(0,12);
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
 return {configuration:{...structuredClone(config),NombreVisible:'DOC132 indices '+m.windowId.slice(0,12)},rules};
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
 const absent=one(await query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',[p.rootNames[0],m.actorRef,m.ambitoRef]));check(String(absent.total)==='0','ROOT_ALREADY_PRESENT');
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
  const controls=(factories.createSelectControls||shared.createSelectControls)(query),before=await controls.snapshotIndices(result.loteId,result.archivoId);
  const view=await controls.snapshot(result.loteId),attempt=one(view.attempts.filter(a=>a.fase==='ALMACENAR'&&String(a.archivo_id)===result.archivoId));
  const binding=one(before.indicesVinculos),overlay=JSON.parse(binding.datos_doc);
  check(attempt.estado==='CONFIRMADO'&&String(binding.intento_id)===String(attempt.intento_id)&&Number(binding.version)===1&&overlay.Indices?.Valores?.some(v=>v.DestinoRef==='551'&&v.Valor==='MODELOPRUEBA'),'STORAGE_BINDING_CHANGED');
  const correction=JSON.parse(one(before.indicesCorrecciones).datos_doc),name=JSON.parse(one(before.correcciones).datos_doc);
  check(/^[a-f0-9]{64}$/.test(correction.SolicitudHash||'')&&name.ClaveOperacion==='INDICES_'+correction.SolicitudHash.slice(0,56)&&equal(correction.Nombre,name)&&name.Nombre?.Nombre===m.correctedName,'JOINT_BINDING_CHANGED');
  const corrected=one(observations.filter(o=>o.operation==='CorregirIndicesArchivo')),stored=one(observations.filter(o=>o.operation==='AvanzarLote'&&o.operationId!==corrected.operationId&&o.ok===true&&o.persistence==='REGISTRADO'&&o.storage===true));
  for(const o of [corrected,stored])check(o.ok===true&&o.httpStatus===200&&o.persistence==='REGISTRADO'&&/^[a-f0-9]{32}$/.test(o.operationId||''),'HISTORY_NOT_ACKNOWLEDGED');
  const manifest={version:4,issueKey:'DOC-132',windowId:m.windowId,actorRef:m.actorRef,ambitoRef:m.ambitoRef,loteId:result.loteId,archivoId:result.archivoId,correccionOperacionId:corrected.operationId,confirmacionOperacionId:stored.operationId};
  const readGrant={environment:true,account:true,select:true,effects:false,discardable:false,listingWindow:m.windowId,diagnosticWindow:{...manifest,nivelRef:profile.nivelRef}};
  const reader=makeDriver(auth,profile,readGrant,{readOnly:true});await reader.refreshToken();
  const history=await (factories.runReadWindow||require('./doc131-diagnostico.cjs').runReadWindow)({driver:reader,query,manifest,profile});
  check(['historyRead','reopenUnchanged','cursorVerified','businessUnchanged'].every(k=>history[k]===true),'HISTORY_NOT_PROVEN');
  check(JSON.stringify(await controls.snapshotIndices(result.loteId,result.archivoId))===JSON.stringify(before),'HISTORY_CHANGED_CORRECTION');
  return {...result,...created,newProfiles:1,newPlans:1,indicesCorrected:true,jointCorrection:true,singleWriter:true,historyRead:true,cursorVerified:true,reopenUnchanged:true,businessUnchanged:true,sourceProfilePreserved:true};
 }catch(e){firstError=e;throw e;}finally{
  let status='FAILED';try{check(JSON.stringify(await admin.call('ObtenerPerfil',{perfilId:m.sourceProfileId,versionId:m.sourceVersionId}))===sourceText,'SOURCE_MUTATED');status='COMPLETE';}catch(e){if(!firstError)throw e;}finally{onControl({kind:'SOURCE_POSTFLIGHT',status});}
 }
}
function safeResult(v,m){
 const flags=['indicesCorrected','jointCorrection','singleWriter','historyRead','cursorVerified','reopenUnchanged','businessUnchanged','sourceProfilePreserved','storageByIds','originalPreserved'];
 if(v?.status!=='PASS'||v.windowId!==m.windowId||!['loteId','archivoId','perfilId','versionId'].every(k=>id(v[k]))||!flags.every(k=>v[k]===true)||!['roots','documents','corrections','newProfiles','newPlans'].every(k=>v[k]===1)||!/^[a-f0-9]{40}$/.test(v.head||'')||!['driverSha256','codeSha256','dllSha256'].every(k=>/^[a-f0-9]{64}$/.test(v[k]||''))||v.dllSha256!==m.dllSha256)return null;
 const b=v.budget;if(!b||!['http','select'].every(k=>Number.isInteger(b[k])&&b[k]>0)||b.http>600||b.select>180||b.sessions!==1||b.stopped!==false)return null;
 return {...Object.fromEntries(['status','windowId','loteId','archivoId','perfilId','versionId','roots','documents','corrections','newProfiles','newPlans',...flags,'head','codeSha256','driverSha256','dllSha256'].map(k=>[k,v[k]])),budget:{http:b.http,select:b.select,sessions:b.sessions,stopped:false}};
}
module.exports={validateWindow,derive,qualify,correct,runWindow,safeResult,ORIGINAL,CORRECTED};
