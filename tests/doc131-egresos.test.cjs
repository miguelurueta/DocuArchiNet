'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const egresos=require('../tools/e2e/tests/support/doc131-egresos.cjs');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const bytes=Buffer.from('%PDF-synthetic-egresos'),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),windowId='a'.repeat(32),rootName='DOC131-'+windowId.slice(0,12)+'-EGRESOS_1846_20070226';
const manifest=()=>({version:1,issueKey:'DOC-131',windowId,actorRef:'141',ambitoRef:'2',dllSha256:'d'.repeat(64),originalName:'1846.pdf',correctedName:'1846-DOC131.pdf',motivo:'Corrección explícita de prueba',fixturePath:path.join(os.tmpdir(),rootName,'1846.pdf'),fixtureSha256:hash(bytes),fixtureBytes:bytes.length});
const profile=()=>({baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',module:'GESTOR',ignoreHttpsErrors:true,timeoutMilliseconds:900000,odbcDsn:'synthetic-ra',docuarchiOdbcDsn:'synthetic-da',nivelRef:'7',versionId:'45',mode:'EXPEDIENTE',pdfFixture:'1846.pdf',rootNames:[rootName,'unused'],expectations:[1,2].map(()=>({codigo:rootName,nombre:rootName,tipologiaId:'50',indices:[{referencia:'21',tipo:'ENTERO',valor:'1846'}]}))});
const grant=()=>({environment:true,account:true,select:true,effects:true,discardable:true,egresosWindow:windowId});
const codeEvidence=()=>({head:'a'.repeat(40),codeSha256:'b'.repeat(64),driverSha256:'c'.repeat(64),dllSha256:manifest().dllSha256});
function fixture(failure){
 const m=manifest(),p=profile(),posts=[],events=[],history=[],counts={plans:'0',lots:'0',roots:'0',documents:'0'};let version=0,lastKey,stored=false,readerCount=0,postflight;
 const original={bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length),contenido_hash:hash(bytes)},root={idCliente:'r1',recursoId:'31',revision:2},file={idCliente:'a1',recursoId:'41',revision:3};
 const observation=(operation,ok)=>{const operationId=(history.length+1).toString(16).padStart(32,'0');history.push({diagnosticoId:String(history.length+1),operacionId:operationId,loteId:'21',archivoId:'41',codigo:ok?'OK':'CONFLICTO_REVISION',clasificacion:ok?'RESULTADO_OBSERVADO':'RECHAZO_CONOCIDO',certezaObservada:ok?'CONFIRMADO':'INCIERTO',fase:operation==='AvanzarLote'?'ALMACENAMIENTO':'CORREGIR_NOMBRE'});return {operacionId:operationId,estadoPersistencia:failure==='missing-diagnostic'&&!ok?'NO_CONFIRMADO':'REGISTRADO'};};
 const auth=role=>({page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{
  const op=url.split('/').pop(),r=options.data?.solicitud;posts.push({op,r,role});assert.equal(options.maxRetries,0);assert.equal(options.maxRedirects,0);
  if(failure&&(failure===op||failure===r?.fase))throw Error('PRIVATE_TRANSPORT_SENTINEL');
  let data,ok=true,status=200,diagnostico;
  switch(op){
   case 'AbrirImportacion':data={nivelRef:'7'};break;
   case 'PrepararPlan':counts.plans='1';data={planId:'11',revision:1,planHash:'b'.repeat(64),snapshot:{VersionId:'45',Configuracion:{ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE'}},resultado:{PuedeConfirmar:true,UnidadesElegibles:['r1'],Elementos:[{Ambito:'RAIZ',RaizIdCliente:'r1',Valores:[{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'FECHA_INICIAL',Valor:failure==='wrong-date'?'2026-12-01':'2007-02-26',FuenteTipo:'CARPETA',TipoValor:'FECHA'}]}]}};break;
   case 'ConfirmarPlan':counts.lots='1';data={loteId:'21'};break;
   case 'ConsultarLote':data={loteId:'21',nivelRef:'7',maximoTamanoPagina:25};break;
   case 'ConsultarRecursosLote':data={loteId:'21',tipo:r.tipo,pagina:r.pagina,tamanoPagina:r.tamanoPagina,elementos:[r.tipo==='RAICES'?root:file],revisionLectura:1,totalFiltrado:1,totalOriginal:1};break;
   case 'ImportacionCarpetasUpload.ashx':data={loteId:'21',archivoId:'41',estadoRecepcion:'RECIBIDO'};break;
   case 'AvanzarLote':
    if(r.fase==='CREAR_EXPEDIENTE'){counts.roots='1';data={estado:'CONFIRMADO',expedienteId:'51',relacionNivelId:'61'};}
    else if(r.fase==='MATERIALIZAR_VALORES')data={estado:'CONFIRMADO'};
    else{assert.equal(version,1);counts.documents='1';stored=true;data={estado:'CONFIRMADO',loteId:'21',archivoId:'41',documentoId:'71',inventarioId:'81'};}
    diagnostico=observation(op,true);break;
   case 'ConsultarCorreccionNombre':data={loteId:'21',archivoId:'41',elegible:true,nombreOriginal:m.originalName,nombreEfectivo:version?m.correctedName:m.originalName,versionCorreccion:version,revisionArchivo:4+version,revisionLote:8+version,resultadoOperacion:version?{claveOperacion:lastKey}:null};break;
   case 'CorregirNombreArchivo':
    if(r.revisionArchivoEsperada!==4+version){ok=false;status=failure==='wrong-status'?500:409;diagnostico=observation(op,false);}
    else{version++;lastKey=r.claveOperacion;data={claveOperacion:lastKey,nombre:m.correctedName,versionCorreccion:version,revisionArchivo:5,revisionLote:9};diagnostico=observation(op,true);}
    break;
   case 'ConsultarDiagnosticosImportacion':{
    const found=history.filter(h=>h.operacionId===r.operacionId);const row=structuredClone(found[0]);if(failure==='missing-history')data={disponible:true,elementos:[]};else data={disponible:true,hastaId:row?.diagnosticoId,siguienteCursor:null,elementos:r.antesDeId?[]:[row]};break;
   }
   default:throw Error('UNEXPECTED_FAKE_POST');
  }
  return {status:()=>status,json:async()=>({ok,codigo:ok?'OK':'CONFLICTO_REVISION',datos:data,diagnostico})};
 }}}});
 const nameSnapshot=()=>({original,detencion:0,intentos:[],correcciones:version?[{datos_doc:JSON.stringify({LoteId:'21',ArchivoId:'41',UsuarioRef:'141',AmbitoRef:'2',ClaveOperacion:lastKey,Nombre:{Nombre:m.correctedName,Version:1,CamposNombre:[]}})}]:[]});
 const controls={snapshotNombre:async()=>structuredClone(nameSnapshot()),snapshot:async()=>({attempts:stored?[{fase:'ALMACENAR',archivo_id:'41',estado:'CONFIRMADO'}]:[]}),verifyKnownDocument:async(_view,id,result)=>{assert.equal(id,'31');assert.deepEqual(result,{DocumentoId:'71',InventarioId:'81'});events.push('PHYSICAL_BY_IDS');}};
 const query=async(origin,sql)=>{assert.equal(origin,'RA');assert.match(sql,/^SELECT /);return sql.includes('ra_integracion_lote ')?[{solicitante_ref:'141',ambito_ref:'2',nivel_ref:'7'}]:[];};
 const factories={createDriver:(a,p,g,options)=>{const d=shared.createDriver(a,p,g,options);d.reopen=async()=>events.push('REOPEN');return d;},createSelectControls:()=>controls,createPlanControls:()=>({snapshot:async()=>({...counts}),verifyPlan:async()=>events.push('PLAN_VERIFIED')})};
 return {posts,events,counts,readerCount:()=>readerCount,postflight:()=>postflight,options:{auth:auth('OWNER'),profile:p,bytes,manifest:m,authorization:grant(),query,openReader:async()=>{readerCount++;events.push('NEW_SESSION');return auth('READER');},onControl:c=>{if(c.kind==='POSTFLIGHT')postflight=c.status;},factories}};
}
test('DOC131 Egresos: composición reutiliza transporte y recorrido, rechaza una vez, consulta otra sesión y guarda una vez',async()=>{
 const f=fixture(),r=await egresos.runProducerWindow(f.options);
 assert.equal(r.rejectionRead,true);assert.equal(r.newSessionRead,true);assert.equal(r.businessUnchanged,true);assert.equal(f.readerCount(),1);assert.equal(f.postflight(),'COMPLETE');
 assert.equal(f.posts.filter(p=>p.op==='CorregirNombreArchivo').length,2);assert.equal(f.posts.filter(p=>p.r?.fase==='ALMACENAR').length,1);assert.equal(f.posts.filter(p=>p.op==='ImportacionCarpetasUpload.ashx').length,1);
 const corrections=f.posts.filter(p=>p.op==='CorregirNombreArchivo');assert.notEqual(corrections[0].r.claveOperacion,corrections[1].r.claveOperacion);assert.equal(corrections[0].r.revisionArchivoEsperada,corrections[1].r.revisionArchivoEsperada+1);
 assert.ok(f.posts.some(p=>p.role==='READER'&&p.op==='ConsultarDiagnosticosImportacion'));assert.ok(f.events.includes('PHYSICAL_BY_IDS'));assert.deepEqual(f.counts,{plans:'1',lots:'1',roots:'1',documents:'1'});
});
test('DOC131 Egresos: primer fallo inesperado no corrige ni almacena después; sin retry',async()=>{
 for(const failure of ['PrepararPlan','ConfirmarPlan','CREAR_EXPEDIENTE','MATERIALIZAR_VALORES','CorregirNombreArchivo','wrong-status','missing-diagnostic','missing-history','wrong-date']){
  const f=fixture(failure);await assert.rejects(egresos.runProducerWindow(f.options),e=>!e.message.includes('PRIVATE_TRANSPORT_SENTINEL'));
  assert.equal(f.posts.filter(p=>p.op==='CorregirNombreArchivo').length<=1,true,failure);assert.equal(f.posts.some(p=>p.r?.fase==='ALMACENAR'),false,failure);assert.equal(f.postflight(),'COMPLETE');
 }
});
test('DOC131 Egresos: grant de otro ticket o ventana y material cambiado fallan antes de efectos',async()=>{
 for(const mutate of [o=>delete o.authorization.egresosWindow,o=>o.manifest.issueKey='DOC-130',o=>o.manifest.windowId='b'.repeat(32)]){
  const f=fixture();mutate(f.options);await assert.rejects(egresos.runProducerWindow(f.options));assert.equal(f.posts.length,0);
 }
 const g=grant();g.nameCorrection={issueKey:'DOC-131',windowId:'b'.repeat(32),loteId:'21',archivoId:'41',write:true,names:['1846-DOC131.pdf']};let posts=0;
 const d=shared.createDriver({context:{request:{post:async()=>posts++}}},profile(),g);await assert.rejects(d.request('ConsultarCorreccionNombre',{loteId:'21',archivoId:'41'}),/NAME_AUTHORIZATION_REQUIRED/);assert.equal(posts,0);
});
test('DOC131 Egresos: check verifica el PDF y hash sin consola, red o credenciales',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'doc131-egresos-check-'));try{
  const p=profile(),m=manifest();fs.mkdirSync(path.join(dir,rootName));m.fixturePath=path.join(dir,rootName,m.originalName);fs.writeFileSync(m.fixturePath,bytes);
  const pp=path.join(dir,'profile.json'),mp=path.join(dir,'window.json');fs.writeFileSync(pp,JSON.stringify(p));fs.writeFileSync(mp,JSON.stringify(m));const args=['--profile',pp,'--scenario','EXPEDIENTE','--egresos-profile',mp,'--check'];
  await runner.main(args,{requireInteractiveConsole(){throw Error('NO_CONSOLE_ALLOWED');}});fs.appendFileSync(m.fixturePath,'changed');await assert.rejects(runner.main(args),/FIXTURE_CHANGED/);
  for(const extra of [['--name-profile','x'],['--diagnostic-profile','x'],['--verify-lot','64'],['--diagnose']])assert.throws(()=>runner.parseArgs([...args,...extra]),/EGRESOS_ARGUMENT_INVALID|PROFILE_AND_SCENARIO_REQUIRED/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('DOC131 Egresos: límites reales de HTTP/SELECT/sesiones/tiempo y bloqueo de mutación desde UI',async()=>{
 let http=0,select=0,clock=0,routeHandler,aborted=0;
 const context={route:async(_glob,f)=>{routeHandler=f;},close:async()=>{},request:{post:async()=>http++}};
 const budget=egresos.createBudget({newContext:async()=>context},async()=>{select++;return [];},{now:()=>clock});
 try{
  const a=await budget.browser.newContext({});await budget.browser.newContext({});await assert.rejects(budget.browser.newContext({}),/LIMIT_SESSIONS/);assert.equal(budget.snapshot().sessions,2);
  await assert.rejects(a.request.post('x',{}),/WINDOW_STOPPED/);assert.equal(http,0);
  await budget.query('RA','SELECT 1',[]);assert.equal(select,1);await assert.rejects(budget.query('RA','DELETE FROM x',[]),/SELECT_REQUIRED/);
 }finally{budget.dispose();}
 const b=egresos.createBudget({newContext:async()=>context},async()=>[],{now:()=>clock});try{
  const a=await b.browser.newContext({});for(let i=0;i<600;i++)await a.request.post('x',{});await assert.rejects(a.request.post('x',{}),/LIMIT_HTTP/);assert.equal(http,600);
 }finally{b.dispose();}
 const c=egresos.createBudget({newContext:async()=>context},async()=>[],{now:()=>clock});try{
  await c.browser.newContext({});await routeHandler({request:()=>({url:()=>profile().baseUrl+'generic_control/ImportacionCarpetasUpload.ashx'}),abort:async()=>aborted++,continue:async()=>assert.fail('forbidden request forwarded')});assert.equal(aborted,1);assert.equal(c.snapshot().stopped,true);
 }finally{c.dispose();}
 const d=egresos.createBudget({},async()=>[],{now:()=>clock});try{for(let i=0;i<180;i++)await d.query('RA','SELECT 1',[]);await assert.rejects(d.query('RA','SELECT 1',[]),/LIMIT_SELECT/);}finally{d.dispose();}
 const e=egresos.createBudget({},async()=>[],{now:()=>clock});try{clock=900000;await assert.rejects(e.query('RA','SELECT 1',[]),/TIME_LIMIT/);}finally{e.dispose();}
});
test('DOC131 Egresos: salida exige garantías y contadores completos, sin publicar texto privado',async()=>{
 const f=fixture(),r={...await egresos.runProducerWindow(f.options),...codeEvidence(),budget:{http:100,select:100,sessions:2,stopped:false,password:'PRIVATE'}};
 const line=value=>'DOC111_EGRESOS_RESULT='+JSON.stringify(value);assert.doesNotMatch(JSON.stringify(egresos.safeResult(line({...r,cookie:'PRIVATE'}),manifest())),/PRIVATE|cookie|password/);
 for(const change of [{newSessionRead:false},{budget:{http:601,select:100,sessions:2,stopped:false}},{lostAck:true},{windowId:'b'.repeat(32)}])assert.equal(egresos.safeResult(line({...r,...change}),manifest()),null);
 const budget={windowId,http:0,select:1,sessions:0,stopped:true,firstCode:'SELECT_FAILED',password:'PRIVATE'};
 assert.doesNotMatch(JSON.stringify(egresos.safeBudget('DOC111_EGRESOS_BUDGET='+JSON.stringify(budget),manifest())),/PRIVATE/);
 assert.equal(egresos.safeBudget('DOC111_EGRESOS_BUDGET='+JSON.stringify({...budget,http:601}),manifest()),null);
});
function qualificationQuery(change){
 const config={OrigenGabinete:'DA',GabineteId:10,ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE',FondoRef:'1',InstrumentoRef:'3',AreaRef:'46',SerieRef:'2',SubserieRef:'2',TipoExpedienteRef:'7',UnidadDocumentalRef:'1'};
 const rule=(DestinoTipo,DestinoRef,extra)=>({DestinoTipo,DestinoRef,...extra}),date={FuenteTipo:'CARPETA',Extraccion:'SEGMENTO',Separador:'_',Posicion:2,FormatoFecha:'yyyyMMdd'};
 const provider=property=>({FuenteTipo:'PROVEEDOR',LongitudMaxima:property==='nit'?20:255,Proveedor:{ProveedorId:'1',VersionId:'1',Propiedad:property,Clave:{FuenteTipo:'ARCHIVO',QuitarExtension:true}}});
 const rules=[...['CODIGO','NOMBRE'].map(f=>rule('CAMPO_EXPEDIENTE',f,{FuenteTipo:'CARPETA'})),rule('CAMPO_EXPEDIENTE','FECHA_INICIAL',date),rule('INDICE_GABINETE','23',date),rule('TIPOLOGIA','TIPO_DOCUMENTAL',{FuenteTipo:'CONSTANTE',ValorConstante:'50'}),rule('INDICE_GABINETE','21',{FuenteTipo:'ARCHIVO',QuitarExtension:true}),rule('INDICE_GABINETE','13',provider('nit')),rule('INDICE_GABINETE','17',provider('beneficiary'))];
 const ddl=fs.readFileSync(path.join(__dirname,'../Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-diagnostico-persistente-mysql51.sql'),'utf8');
 const schema=[...ddl.matchAll(/^  ([a-z_]+) (INT UNSIGNED|CHAR\(32\)|VARCHAR\(\d+\)|BINARY\(32\)|DATETIME|TEXT)([^\r\n]*)/gm)].map(([,name,type,rest])=>({COLUMN_NAME:name,COLUMN_TYPE:type==='INT UNSIGNED'?'int(10) unsigned':type.toLowerCase(),IS_NULLABLE:rest.includes('NOT NULL')?'NO':'YES',COLLATION_NAME:/CHAR|TEXT/.test(type)?'ascii_bin':null,EXTRA:rest.includes('AUTO_INCREMENT')?'auto_increment':''}));
 const indexes=[...ddl.matchAll(/^  (PRIMARY KEY|UNIQUE KEY ([a-z_]+)|KEY ([a-z_]+)) \(([^)]+)\)/gm)].flatMap(([,kind,unique,name,columns])=>columns.split(',').map(column=>({INDEX_NAME:unique||name||'PRIMARY',COLUMN_NAME:column,NON_UNIQUE:kind.startsWith('KEY ')?1:0,SUB_PART:null})));
 return async(origin,sql,args)=>{
  assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE)\b/);
  if(sql.includes('u.Login_Usuario')){assert.equal(args[1],'synthetic-login');return [{actor:'141',company:'2',active:'1',allowed:change==='account'?'0':'1'}];}
  if(sql.includes('FROM ra_pro_niveles n'))return [{id_nivel:'7'}];
  if(sql.includes('FROM ra_integracion_perfil p'))return [{perfil_id:'28',version_id:'45'}];
  if(sql.includes('configuracion_doc'))return [{version_id:'45',estado:'PUBLICADA',configuracion_doc:JSON.stringify(config)}];
  if(sql.includes('ra_integracion_perfil_regla'))return rules.map(r=>({regla_doc:JSON.stringify(r)}));
  if(sql.includes('ra_integracion_proveedor p'))return [{conexion_ref:'DA',tabla_nombre:'imp_02_egresos',clave_columna:'CONSECUTIVO',clave_tipo:'TEXTO',empresa_columna:null,propiedades_doc:JSON.stringify([{Nombre:'nit',Columna:'NIT'},{Nombre:'beneficiary',Columna:'BENEFICIARIO'}])}];
  if(sql.includes('FROM imp_02_egresos'))return change==='source'?[]:[{source_key:'1846',nit:'synthetic-nit',beneficiary:'synthetic-beneficiary'}];
  if(sql.includes('information_schema.COLUMNS'))return change==='schema'?schema.slice(1):schema;
  if(sql.includes('information_schema.STATISTICS'))return change==='index'?indexes.slice(1):indexes;
  if(sql.includes('information_schema.TABLES'))return [{ENGINE:'InnoDB',TABLE_COLLATION:'ascii_bin',FK_COUNT:0}];
  if(sql.includes('ra_integracion_nombre_correccion'))return [];
  if(sql.includes('FROM expediente_archivo'))return [{total:change==='existing'?'1':'0'}];
  throw Error('UNEXPECTED_PREFLIGHT_SQL');
 };
}
test('DOC131 Egresos: preflight SELECT comprueba cuenta, publicación, proveedor, fuente y SQL11 antes de efectos',async()=>{
 const qualified=await egresos.qualify(qualificationQuery(),manifest(),profile(),'synthetic-login');assert.equal(qualified.expectations[0].indices.find(i=>i.referencia==='13').valor,'synthetic-nit');
 for(const failure of ['account','source','schema','index','existing'])await assert.rejects(egresos.qualify(qualificationQuery(failure),manifest(),profile(),'synthetic-login'));
});
test('DOC131 Egresos: preflight existente admite solo la raíz ya creada y conserva el vínculo a la ventana productora',async()=>{
 const m={...manifest(),version:2,windowId:'b'.repeat(32),existing:{producerWindowId:windowId,planId:'117',loteId:'65',raizId:'88',archivoId:'4131'}};egresos.validateWindow(m,profile());
 await egresos.qualify(qualificationQuery('existing'),m,profile(),'synthetic-login');
 await assert.rejects(egresos.qualify(qualificationQuery(),m,profile(),'synthetic-login'),/ROOT_ALREADY_PRESENT/);
});
test('DOC131 Egresos: consola previa exige autorización concreta, filtra salida y libera secretos; no lanza sin autorización',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'doc131-egresos-console-'));try{
  const p=profile(),m=manifest();fs.mkdirSync(path.join(dir,rootName));m.fixturePath=path.join(dir,rootName,m.originalName);fs.writeFileSync(m.fixturePath,bytes);
  const pp=path.join(dir,'profile.json'),mp=path.join(dir,'window.json');fs.writeFileSync(pp,JSON.stringify(p));fs.writeFileSync(mp,JSON.stringify(m));const args=['--profile',pp,'--scenario','EXPEDIENTE','--egresos-profile',mp];
  const f=fixture(),result={...await egresos.runProducerWindow(f.options),...codeEvidence(),budget:{http:100,select:100,sessions:2,stopped:false}};let captured,called=0;const labels=[];
  const runtime={requireInteractiveConsole(){},collectConfirmation:async(target,key,label)=>{labels.push(label);target[key]='true';},collectValue:async(target,key)=>target[key]='PRIVATE',runChild:async(_exe,args,_cwd,env,options)=>{
   called++;captured=env;assert.equal(env.DOC111_AUTH_EGRESOS,'true');assert.equal(env.DOC111_E2E_HISTORY_PROFILE,'');assert.ok(args.includes('--retries=0'));assert.ok(args.includes('--max-failures=1'));assert.ok(args.includes('tests/doc111-importacion-carpetas.spec.cjs'));
   const safe=options.redactOutput('PRIVATE\nDOC111_EGRESOS_CONTROL='+JSON.stringify({windowId,status:'COMPLETE',cookie:'PRIVATE'})+'\nDOC111_EGRESOS_RESULT='+JSON.stringify({...result,password:'PRIVATE'}));assert.doesNotMatch(safe,/PRIVATE/);return {code:0};
  }};
  await runner.main(args,runtime);assert.equal(called,1);assert.equal(captured.DOC111_E2E_PASSWORD,undefined);assert.equal(captured.DOC111_E2E_MYSQL_PASSWORD,undefined);assert.ok(labels.some(l=>l.includes('dos correcciones')&&l.includes('dos sesiones')));
  await assert.rejects(runner.main(args,{...runtime,collectConfirmation:async()=>{}}),/AUTHORIZATION_REQUIRED/);assert.equal(called,1);
  for(const control of [null,'FAILED'])await assert.rejects(runner.main(args,{...runtime,runChild:async(_exe,_args,_cwd,_env,options)=>{options.redactOutput('DOC111_EGRESOS_RESULT='+JSON.stringify(result));if(control)options.redactOutput('DOC111_EGRESOS_CONTROL='+JSON.stringify({windowId,status:control}));return {code:0};}}),/REC_FAILED/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
