'use strict';
// Productor acotado sobre DOC111/114/117/119/130; no implementa login ni transporte.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs');
const history=require('./doc131-diagnostico.cjs');
const {createPlanControls}=require('./doc114-plan-importacion.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_EGRESOS_'+code);};
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'ROW_NOT_UNIQUE');return rows[0];};
const json=value=>typeof value==='string'?JSON.parse(value):value;
const LIMITS=Object.freeze({http:600,select:180,sessions:2,milliseconds:900000});
function validateWindow(m,p){
 shared.validateProfile(p);
 const fields=['version','issueKey','windowId','actorRef','ambitoRef','dllSha256','originalName','correctedName','motivo','fixturePath','fixtureSha256','fixtureBytes'];
 if(m?.version===2)fields.push('existing');
 check(m&&Object.keys(m).length===fields.length&&Object.keys(m).every(k=>fields.includes(k))&&[1,2].includes(m.version)&&m.issueKey==='DOC-131','WINDOW_INVALID');
 check(/^[a-f0-9]{32}$/.test(m.windowId||'')&&[m.dllSha256,m.fixtureSha256].every(x=>/^[a-f0-9]{64}$/.test(x||'')),'WINDOW_INVALID');
 check(m.actorRef==='141'&&m.ambitoRef==='2'&&p.nivelRef==='7'&&p.versionId==='45'&&p.mode==='EXPEDIENTE'&&p.module==='GESTOR','SCOPE_CHANGED');
 if(m.version===2){const e=m.existing,keys=['producerWindowId','planId','loteId','raizId','archivoId'];check(e&&Object.keys(e).length===keys.length&&Object.keys(e).every(k=>keys.includes(k))&&/^[a-f0-9]{32}$/.test(e.producerWindowId||'')&&e.producerWindowId!==m.windowId&&['planId','loteId','raizId','archivoId'].every(k=>typeof e[k]==='string'&&/^[1-9][0-9]{0,9}$/.test(e[k])&&BigInt(e[k])<=4294967295n)&&!['50','52','63','64'].includes(e.loteId),'EXISTING_SCOPE_INVALID');}
 const rootWindow=m.version===2?m.existing.producerWindowId:m.windowId;
 check(p.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/'&&p.rootNames[0]==='DOC131-'+rootWindow.slice(0,12)+'-EGRESOS_1846_20070226'&&p.fechaInicialImportacion===undefined,'SCOPE_CHANGED');
 check(m.originalName==='1846.pdf'&&m.correctedName==='1846-DOC131.pdf'&&Number.isSafeInteger(m.fixtureBytes)&&m.fixtureBytes>0&&m.fixtureBytes<=2*1024*1024,'FIXTURE_CHANGED');
 shared.nameCorrectionRequest({loteId:'1',archivoId:'1',revisionArchivoEsperada:1,revisionLoteEsperada:1,versionCorreccionEsperada:0,claveOperacion:'check',nombrePropuesto:m.correctedName,motivo:m.motivo},true);
 check(typeof m.fixturePath==='string'&&path.isAbsolute(m.fixturePath)&&path.basename(m.fixturePath)===m.originalName&&path.basename(path.dirname(m.fixturePath))===p.rootNames[0],'FIXTURE_PATH_INVALID');
 return m;
}
function readMaterial(m,p){
 validateWindow(m,p);const target=fs.realpathSync(m.fixturePath),bytes=fs.readFileSync(target);
 check(bytes.length===m.fixtureBytes&&sha(bytes)===m.fixtureSha256&&bytes.subarray(0,5).toString()==='%PDF-','FIXTURE_CHANGED');return bytes;
}
function createBudget(browser,query,{now=Date.now,onChange=()=>{},started=now(),maximumSessions=2,maximumSelect=180,maximumHttp=600,allowBrowserMutation,handleBrowserMutation,assertBrowserRequest}={}){
 check([1,2].includes(maximumSessions),'SESSION_LIMIT_INVALID');
 check(Number.isInteger(maximumSelect)&&maximumSelect>0&&maximumSelect<=LIMITS.select,'SELECT_LIMIT_INVALID');
 check(Number.isInteger(maximumHttp)&&maximumHttp>0&&maximumHttp<=1800,'HTTP_LIMIT_INVALID');
 const counts={http:0,select:0,sessions:0},contexts=[];let stopped=false,firstCode=null;
 const stop=code=>{stopped=true;firstCode=firstCode||code;onChange({...counts,stopped,firstCode});};
 function take(key){check(!stopped||key==='select','WINDOW_STOPPED');if(now()-started>=LIMITS.milliseconds){stop('TIME_LIMIT');check(false,'TIME_LIMIT');}if(counts[key]>=(key==='sessions'?maximumSessions:key==='select'?maximumSelect:key==='http'?maximumHttp:LIMITS[key])){stop('LIMIT_'+key.toUpperCase());check(false,'LIMIT_'+key.toUpperCase());}counts[key]++;onChange({...counts,stopped,firstCode});}
 const wrapped={newContext:async options=>{
  take('sessions');const context=await browser.newContext(options);contexts.push(context);
  await context.route('**/*',async route=>{
   try{take('http');const r=route.request(),u=new URL(r.url());if(assertBrowserRequest)check(assertBrowserRequest(r)===true,'BROWSER_DESTINATION_FORBIDDEN');
    // El navegador consulta la UI; todas las mutaciones de importación van por
    // el driver instrumentado. No permitir que un evento de UI duplique efectos.
    const mutation=/\/(?:ImportacionCarpetasUpload|FileUploadHandler)\.ashx$/i.test(u.pathname)||(/\/WebServiceImportacionCarpetas\.asmx\//i.test(u.pathname)&&!/^Consultar|^Abrir|^Listar/.test(u.pathname.split('/').pop()));
    check(!mutation||typeof allowBrowserMutation==='function'&&allowBrowserMutation(r)===true,'BROWSER_MUTATION_FORBIDDEN');
    if(mutation&&typeof handleBrowserMutation==='function')await handleBrowserMutation(route,r);else await route.continue();
   }catch{stop(firstCode||'BROWSER_SCOPE');await route.abort().catch(()=>{});for(const c of contexts)void c.close().catch(()=>{});}
  });
  const request=new Proxy(context.request,{get(target,key){if(key==='post')return async(...args)=>{take('http');return target.post(...args);};const value=target[key];return typeof value==='function'?value.bind(target):value;}});
  return new Proxy(context,{get(target,key){if(key==='request')return request;const value=target[key];return typeof value==='function'?value.bind(target):value;}});
 }};
 const select=async(origin,sql,args)=>{
  check(['RA','DA'].includes(origin)&&/^SELECT\b/i.test(sql)&&!/;|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE|SLEEP|BENCHMARK)\b/i.test(sql),'SELECT_REQUIRED');take('select');
  try{return await query(origin,sql,args);}catch{stop('SELECT_FAILED');throw Error('DOC111_EGRESOS_SELECT_FAILED');}
 };
 const timer=setTimeout(()=>{stop('TIME_LIMIT');for(const c of contexts)c.close().catch(()=>{});},Math.max(1,LIMITS.milliseconds-(now()-started)));timer.unref();
 return {browser:wrapped,query:select,stop,dispose:()=>clearTimeout(timer),assertActive:()=>check(!stopped&&now()-started<LIMITS.milliseconds,'WINDOW_STOPPED'),snapshot:()=>({...counts,stopped,firstCode})};
}
async function qualify(query,m,p,login){
 check(typeof login==='string'&&login.trim().length>0,'ACCOUNT_REQUIRED');
 const owner=one(await query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',[m.actorRef,login.trim()]));
 check(String(owner.actor)===m.actorRef&&String(owner.company)===m.ambitoRef&&String(owner.active)==='1'&&String(owner.allowed)==='1','ACCOUNT_CHANGED');
 one(await query('RA','SELECT n.id_nivel FROM ra_pro_niveles n INNER JOIN remit_dest_interno u ON u.id_Remit_Dest_Int=n.remit_dest_interno_id_Remit_Dest_Int WHERE n.id_nivel=? AND n.estado_nivel=1 AND u.Empresa_Gestion_Documental_id_empresa=? AND (u.id_Remit_Dest_Int=? OR EXISTS(SELECT 1 FROM ra_pro_permisos_niveles p WHERE p.ra_pro_niveles_id_nivel=n.id_nivel AND p.remit_dest_interno_id_Remit_Dest_Int=? AND p.estado_permiso=1 AND p.agregar_expediente=1 AND p.carga_archivo=1)) LIMIT 2',[p.nivelRef,m.ambitoRef,m.actorRef,m.actorRef]));
 const identity=one(await query('RA',"SELECT p.perfil_id,v.version_id FROM ra_integracion_perfil p INNER JOIN ra_integracion_perfil_version v ON v.perfil_id=p.perfil_id WHERE p.perfil_id=? AND p.ambito_ref=? AND p.activo=1 AND v.version_id=? AND v.estado='PUBLICADA' LIMIT 2",['28',m.ambitoRef,p.versionId]));check(String(identity.perfil_id)==='28'&&String(identity.version_id)===p.versionId,'PROFILE_CHANGED');
 const controls=createPlanControls(query,p,{userRef:m.actorRef,ambitoRef:m.ambitoRef});
 const published=json(await controls.publication()),c=json(published.version.configuracion_doc),rules=published.rules.map(r=>json(r.regla_doc));
 check(published.version.estado==='PUBLICADA'&&String(published.version.version_id)==='45'&&c.OrigenGabinete==='DA'&&String(c.GabineteId)==='10'&&c.ModoIntegridad==='COMPLETO_OBLIGATORIO'&&c.AmbitoIntegridad==='EXPEDIENTE'&&rules.length===8,'PUBLICATION_CHANGED');
 for(const [key,value] of Object.entries({FondoRef:'1',InstrumentoRef:'3',AreaRef:'46',SerieRef:'2',SubserieRef:'2',TipoExpedienteRef:'7',UnidadDocumentalRef:'1'}))check(String(c[key])===value,'CLASSIFICATION_CHANGED');
 const rule=(type,ref)=>one(rules.filter(r=>r.DestinoTipo===type&&r.DestinoRef===ref));
 for(const field of ['CODIGO','NOMBRE'])check(rule('CAMPO_EXPEDIENTE',field).FuenteTipo==='CARPETA','ROOT_RULE_CHANGED');
 for(const [type,ref] of [['CAMPO_EXPEDIENTE','FECHA_INICIAL'],['INDICE_GABINETE','23']]){const r=rule(type,ref);check(r.FuenteTipo==='CARPETA'&&r.Extraccion==='SEGMENTO'&&r.Separador==='_'&&r.Posicion===2&&r.FormatoFecha==='yyyyMMdd','DATE_RULE_CHANGED');}
 check(rule('TIPOLOGIA','TIPO_DOCUMENTAL').ValorConstante==='50'&&rule('TIPOLOGIA','TIPO_DOCUMENTAL').FuenteTipo==='CONSTANTE'&&rule('INDICE_GABINETE','21').FuenteTipo==='ARCHIVO'&&rule('INDICE_GABINETE','21').QuitarExtension===true,'FILE_RULE_CHANGED');
 const nit=rule('INDICE_GABINETE','13'),beneficiary=rule('INDICE_GABINETE','17');
 for(const r of [nit,beneficiary])check(r.FuenteTipo==='PROVEEDOR'&&r.Proveedor?.ProveedorId==='1'&&r.Proveedor.VersionId==='1'&&r.Proveedor.Clave?.FuenteTipo==='ARCHIVO'&&r.Proveedor.Clave.QuitarExtension===true,'PROVIDER_RULE_CHANGED');
 const provider=one(await query('RA',"SELECT v.conexion_ref,v.tabla_nombre,v.clave_columna,v.clave_tipo,v.empresa_columna,v.propiedades_doc FROM ra_integracion_proveedor p INNER JOIN ra_integracion_proveedor_version v ON v.proveedor_id=p.proveedor_id WHERE p.ambito_ref=? AND p.proveedor_id=? AND v.version_id=? AND p.activo=1 AND v.estado='PUBLICADA' LIMIT 2",['2','1','1']));
 check(provider.conexion_ref==='DA'&&provider.tabla_nombre==='imp_02_egresos'&&provider.clave_columna==='CONSECUTIVO'&&provider.clave_tipo==='TEXTO'&&!provider.empresa_columna,'PROVIDER_CHANGED');
 const properties=json(provider.propiedades_doc);check(one(properties.filter(x=>x.Nombre===nit.Proveedor.Propiedad)).Columna==='NIT'&&one(properties.filter(x=>x.Nombre===beneficiary.Proveedor.Propiedad)).Columna==='BENEFICIARIO','PROVIDER_CHANGED');
 const source=one(await query('DA','SELECT CAST(CONSECUTIVO AS CHAR) AS source_key,CAST(NIT AS CHAR) AS nit,CAST(BENEFICIARIO AS CHAR) AS beneficiary FROM imp_02_egresos WHERE CONSECUTIVO=? LIMIT 2',['1846']));
 check(source.source_key==='1846'&&typeof source.nit==='string'&&source.nit.length<=20&&typeof source.beneficiary==='string'&&source.beneficiary.length<=255&&nit.LongitudMaxima===20&&beneficiary.LongitudMaxima===255,'SOURCE_CHANGED');
 // Comprobar la definición SQL11 antes de login/efectos; sin instalar ni reparar.
 const schema=await query('RA',"SELECT COLUMN_NAME,COLUMN_TYPE,IS_NULLABLE,COLLATION_NAME,EXTRA FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY ORDINAL_POSITION",['ra_integracion_diagnostico']);
 const wanted=['diagnostico_id','operacion_ref','ambito_ref','usuario_ref','nivel_ref','sello_destino','plan_id','lote_id','raiz_id','archivo_id','intento_id','fase','codigo_publico','clasificacion','certeza','ocurrido_utc','diagnostico_doc'];
 const types=['int(10) unsigned','char(32)','varchar(128)','varchar(128)','varchar(128)','binary(32)',...Array(5).fill('int(10) unsigned'),'varchar(40)','varchar(64)','varchar(40)','varchar(40)','datetime','text'];
 check(schema.length===wanted.length&&wanted.every((name,i)=>schema[i].COLUMN_NAME===name&&schema[i].COLUMN_TYPE===types[i]&&schema[i].EXTRA===(i===0?'auto_increment':'')&&schema[i].IS_NULLABLE===([6,7,8,9,10].includes(i)?'YES':'NO')&&(!/char|text/.test(types[i])||schema[i].COLLATION_NAME==='ascii_bin')),'SCHEMA_CHANGED');
 const indexes=await query('RA',"SELECT INDEX_NAME,COLUMN_NAME,NON_UNIQUE,SUB_PART FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY INDEX_NAME,SEQ_IN_INDEX",['ra_integracion_diagnostico']);
 for(const [name,columns] of Object.entries({PRIMARY:'diagnostico_id',uq_diagnostico_operacion:'operacion_ref',ix_diagnostico_contexto:'ambito_ref,usuario_ref,nivel_ref,diagnostico_id',ix_diagnostico_lote:'ambito_ref,usuario_ref,lote_id,diagnostico_id',ix_diagnostico_recurso:'lote_id,archivo_id,diagnostico_id',ix_diagnostico_plan:'plan_id,diagnostico_id'})){
  const parts=indexes.filter(i=>i.INDEX_NAME===name);check(parts.map(i=>i.COLUMN_NAME).join(',')===columns&&parts.every(i=>i.SUB_PART===null&&String(i.NON_UNIQUE)===(name==='PRIMARY'||name==='uq_diagnostico_operacion'?'0':'1')),'SCHEMA_CHANGED');
 }
 const table=one(await query('RA',"SELECT ENGINE,TABLE_COLLATION,(SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE k WHERE k.TABLE_SCHEMA=DATABASE() AND k.TABLE_NAME='ra_integracion_diagnostico' AND k.REFERENCED_TABLE_NAME IS NOT NULL) AS FK_COUNT FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",['ra_integracion_diagnostico']));
 check(table.ENGINE==='InnoDB'&&table.TABLE_COLLATION==='ascii_bin'&&String(table.FK_COUNT)==='0','SCHEMA_CHANGED');
 await query('RA','SELECT lote_id,archivo_id,version,clave_operacion,datos_doc,evento_id FROM ra_integracion_nombre_correccion LIMIT 0',[]);
 const existing=one(await query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',[p.rootNames[0],m.actorRef,m.ambitoRef]));check(String(existing.total)===(m.version===2?'1':'0'),'ROOT_ALREADY_PRESENT');
 const expected={codigo:p.rootNames[0],nombre:p.rootNames[0],tipologiaId:'50',indices:[{referencia:'21',tipo:'ENTERO',valor:'1846'},{referencia:'23',tipo:'FECHA',valor:'2007-02-26'},{referencia:'13',tipo:'TEXTO',valor:source.nit},{referencia:'17',tipo:'TEXTO',valor:source.beneficiary}]};
 return {...p,expectations:[expected,structuredClone(expected)]};
}
async function runProducerWindow({auth,profile,bytes,manifest,authorization,query,openReader,onReference=()=>{},onControl=()=>{},factories={}}){
 validateWindow(manifest,profile);shared.assertAuthorizations(authorization);check(manifest.version===1&&authorization.egresosWindow===manifest.windowId&&typeof openReader==='function','AUTHORIZATION_REQUIRED');
 const observations=[];let rejectedId,storedId,reader,readGrant,loteId,archivoId,raizId,planId;
 const driverFactory=factories.createDriver||shared.createDriver,commands={};
 const take=key=>{const limit=key==='CorregirNombreArchivo'?2:1;check((commands[key]||0)<limit,'COMMAND_BUDGET');commands[key]=(commands[key]||0)+1;};
 const producerDriver=(a,p,g)=>{
  const inner=driverFactory(a,p,g,{onObservation:o=>observations.push(o),onReference});
  return {...inner,receive:async(lot,file,data,name)=>{check(lot===loteId&&file.recursoId===archivoId&&name===manifest.originalName&&sha(data)===manifest.fixtureSha256,'UPLOAD_SCOPE');take('RecibirArchivo');return inner.receive(lot,file,data,name);},request:async(op,r)=>{
   if(op==='PrepararPlan'){check(r.nivelRef===profile.nivelRef&&r.versionId==='45'&&r.raices?.length===1&&r.raices[0].nombre===profile.rootNames[0]&&r.archivos?.length===1&&r.archivos[0].nombre===manifest.originalName,'PLAN_SCOPE');take(op);}
   else if(op==='ConfirmarPlan'){check(r.planId===planId,'PLAN_SCOPE');take(op);}
   else if(op==='AvanzarLote'){check(r.loteId===loteId&&['CREAR_EXPEDIENTE','MATERIALIZAR_VALORES','ALMACENAR'].includes(r.fase)&&r.recursoId===(r.fase==='CREAR_EXPEDIENTE'?raizId:archivoId),'PHASE_SCOPE');take(r.fase);}
   else if(op==='CorregirNombreArchivo'){check(r.loteId===loteId&&r.archivoId===archivoId&&r.nombrePropuesto===manifest.correctedName,'CORRECTION_SCOPE');take(op);}
   else check(['AbrirImportacion','ConsultarCorreccionNombre','ConsultarLote','ConsultarRecursosLote'].includes(op),'OPERATION_FORBIDDEN');
   return inner.request(op,r);
  }};
 };
 const readError=async driver=>{
  const page=await driver.request('ConsultarDiagnosticosImportacion',{nivelRef:profile.nivelRef,loteId,tipoRecurso:'ARCHIVO',recursoId:archivoId,operacionId:rejectedId,tamanoPagina:1});
  const row=one(page?.elementos);check(page.disponible===true&&row.operacionId===rejectedId&&row.loteId===loteId&&row.archivoId===archivoId&&row.codigo==='CONFLICTO_REVISION'&&row.clasificacion==='RECHAZO_CONOCIDO'&&row.certezaObservada==='INCIERTO','REJECTION_NOT_PERSISTED');return page;
 };
 const planFactory=factories.createPlanControls||createPlanControls;
 const result=await require('./doc130-correccion-nombre.cjs').runSingleFileWindow({auth,profile,bytes,manifest,authorization,query,onReference:r=>{if(r.planId)planId=r.planId;if(r.loteId)loteId=r.loteId;if(r.archivoId)archivoId=r.archivoId;if(r.raizId)raizId=r.raizId;onReference(r);},onControl,
  factories:{...factories,createDriver:producerDriver,createPlanControls:(...args)=>{
   const c=planFactory(...args);return {...c,verifyPlan:async(plan,request)=>{
    const values=one(plan.resultado?.Elementos?.filter(e=>e.Ambito==='RAIZ'&&e.RaizIdCliente==='r1')).Valores;
    const date=one(values.filter(v=>v.DestinoTipo==='CAMPO_EXPEDIENTE'&&v.DestinoRef==='FECHA_INICIAL'));
    check(date.Valor==='2007-02-26'&&date.FuenteTipo==='CARPETA'&&date.TipoValor==='FECHA','PLAN_DATE_CHANGED');
    return c.verifyPlan(plan,request);
   }};
  }},
  beforeCorrection:async({driver,controls,correction,grant})=>{
   const before=await controls.snapshotNombre(loteId,archivoId),state=await controls.snapshot(loteId);
   const stale={...correction,claveOperacion:crypto.randomBytes(16).toString('hex'),revisionArchivoEsperada:correction.revisionArchivoEsperada+1};
   let rejected=false;try{await driver.request('CorregirNombreArchivo',stale);}catch(error){check(error.message==='DOC111_OPERATION_NOT_CONFIRMED'&&error.operation==='CorregirNombreArchivo'&&error.httpStatus===409&&error.serverCode==='CONFLICTO_REVISION','UNEXPECTED_REJECTION');rejected=true;}
   check(rejected,'STALE_REVISION_ACCEPTED');const observation=observations.at(-1);
   check(observation?.operation==='CorregirNombreArchivo'&&observation.ok===false&&observation.httpStatus===409&&observation.persistence==='REGISTRADO','DIAGNOSTIC_NOT_ACKNOWLEDGED');rejectedId=observation.operationId;
   check(JSON.stringify(before)===JSON.stringify(await controls.snapshotNombre(loteId,archivoId))&&JSON.stringify(state)===JSON.stringify(await controls.snapshot(loteId)),'REJECTION_CHANGED_BUSINESS');
   readGrant={environment:true,account:true,select:true,effects:false,discardable:false,diagnosticWindow:{version:2,issueKey:'DOC-131',windowId:manifest.windowId,actorRef:manifest.actorRef,ambitoRef:manifest.ambitoRef,dllSha256:manifest.dllSha256,loteId,archivoId,rechazoOperacionId:rejectedId,rechazoCerteza:'INCIERTO',rechazoCodigo:'CONFLICTO_REVISION',nivelRef:profile.nivelRef}};
   // El productor no obtiene autoridad lectora ampliada por tener permiso de escritura.
   const owner=driverFactory(auth,profile,readGrant,{readOnly:true});await owner.refreshToken();const saved=await readError(owner);await owner.reopen(loteId);check(JSON.stringify(saved)===JSON.stringify(await readError(owner)),'REOPEN_CHANGED');
   reader=await openReader();const second=driverFactory(reader,profile,readGrant,{readOnly:true});await second.refreshToken();check(JSON.stringify(saved)===JSON.stringify(await readError(second)),'NEW_SESSION_CHANGED');
   // Recargar la página renueva CSRF; volver a obtenerlo antes de la corrección explícita.
   await driver.refreshToken();
  }});
 const stored=observations.filter(o=>o.operation==='AvanzarLote'&&o.ok&&o.persistence==='REGISTRADO').at(-1);check(stored,'STORAGE_DIAGNOSTIC_MISSING');storedId=stored.operationId;
 readGrant.diagnosticWindow.confirmacionOperacionId=storedId;
 const readManifest={...readGrant.diagnosticWindow};delete readManifest.nivelRef;history.validateWindow(readManifest,profile);
 const driver=driverFactory(reader,profile,readGrant,{readOnly:true});await driver.refreshToken();
 const verified=await history.runReadWindow({driver,query,manifest:readManifest,profile});
 return {status:'PASS',windowId:manifest.windowId,loteId:result.loteId,archivoId:result.archivoId,roots:1,documents:1,corrections:1,rejectionRead:true,newSessionRead:true,historyRead:verified.historyRead,cursorVerified:verified.cursorVerified,businessUnchanged:verified.businessUnchanged,storageByIds:result.storageByIds,originalPreserved:result.originalPreserved,otherAccount:false,lostAck:false};
}
function safeResult(line,m){
 if(m?.version===2)return require('./doc131-egresos-continuation.cjs').safeResult(line,m);
 const prefix='DOC111_EGRESOS_RESULT=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!m||!line.startsWith(prefix))return null;let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
 const flags=['rejectionRead','newSessionRead','historyRead','cursorVerified','businessUnchanged','storageByIds','originalPreserved'];
 if(r.status!=='PASS'||r.windowId!==m.windowId||!['loteId','archivoId'].every(k=>/^[1-9][0-9]{0,9}$/.test(r[k]||'')&&BigInt(r[k])<=4294967295n)||r.roots!==1||r.documents!==1||r.corrections!==1||r.otherAccount!==false||r.lostAck!==false||!flags.every(k=>r[k]===true)||!r.budget||r.budget.stopped!==false||r.budget.sessions!==2||!['http','select','sessions'].every(k=>Number.isInteger(r.budget[k])&&r.budget[k]>0&&r.budget[k]<=LIMITS[k])||!/^[a-f0-9]{40}$/.test(r.head||'')||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(r[k]||''))||r.dllSha256!==m.dllSha256)return null;
 return {status:'PASS',windowId:r.windowId,loteId:r.loteId,archivoId:r.archivoId,roots:1,documents:1,corrections:1,...Object.fromEntries(flags.map(k=>[k,true])),otherAccount:false,lostAck:false,budget:{http:r.budget.http,select:r.budget.select,sessions:r.budget.sessions,stopped:false},head:r.head,codeSha256:r.codeSha256,driverSha256:r.driverSha256,dllSha256:r.dllSha256};
}
function safeBudget(line,m){
 const prefix='DOC111_EGRESOS_BUDGET=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!m||!line.startsWith(prefix))return null;let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
 const codes=['TIME_LIMIT','LIMIT_HTTP','LIMIT_SELECT','LIMIT_SESSIONS','BROWSER_SCOPE','SELECT_FAILED','UNEXPECTED_FAILURE'];
 if(r.windowId!==m.windowId||!['http','select','sessions'].every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=(k==='sessions'&&m.version===2?1:LIMITS[k]))||typeof r.stopped!=='boolean'||(r.stopped?!codes.includes(r.firstCode):r.firstCode!==null))return null;
 return {windowId:r.windowId,http:r.http,select:r.select,sessions:r.sessions,stopped:r.stopped,firstCode:r.firstCode};
}
module.exports={LIMITS,validateWindow,readMaterial,createBudget,qualify,runProducerWindow,safeResult,safeBudget};
