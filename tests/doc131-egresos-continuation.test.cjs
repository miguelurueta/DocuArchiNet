'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs'),egresos=require('../tools/e2e/tests/support/doc131-egresos.cjs'),continuation=require('../tools/e2e/tests/support/doc131-egresos-continuation.cjs'),runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const bytes=Buffer.from('%PDF-synthetic-existing'),hash=crypto.createHash('sha256').update(bytes).digest('hex'),windowId='b'.repeat(32),producerWindowId='a'.repeat(32),rootName='DOC131-'+producerWindowId.slice(0,12)+'-EGRESOS_1846_20070226';
const manifest=()=>({version:2,issueKey:'DOC-131',windowId,actorRef:'141',ambitoRef:'2',dllSha256:'d'.repeat(64),originalName:'1846.pdf',correctedName:'1846-DOC131.pdf',motivo:'Conservar corrección existente',fixturePath:path.join(os.tmpdir(),rootName,'1846.pdf'),fixtureSha256:hash,fixtureBytes:bytes.length,existing:{producerWindowId,planId:'117',loteId:'65',raizId:'88',archivoId:'4131'}});
const profile=()=>({baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',module:'GESTOR',ignoreHttpsErrors:false,timeoutMilliseconds:900000,odbcDsn:'synthetic-ra',docuarchiOdbcDsn:'synthetic-da',nivelRef:'7',versionId:'45',mode:'EXPEDIENTE',pdfFixture:'1846.pdf',rootNames:[rootName,'unused'],expectations:[1,2].map(()=>({codigo:rootName,nombre:rootName,tipologiaId:'50',indices:[{referencia:'21',tipo:'ENTERO',valor:'1846'}]}))});
function fixture(failure){
 const m=manifest(),p=profile(),posts=[],controls=[],references=[];let stored=false,snapshots=0;
 const original={contenido_hash:hash,bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length)};
 const record={LoteId:'65',ArchivoId:'4131',RaizId:'88',UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7',NombreOriginal:'1846.pdf',Nombre:{Nombre:'1846-DOC131.pdf',Version:1,CamposNombre:[]}};
 if(failure==='correction')record.Nombre.Version=2;if(failure==='hash')original.contenido_hash='0'.repeat(64);
 const nameSnapshot=()=>({original:structuredClone(original),detencion:0,correcciones:[{datos_doc:JSON.stringify(record)}],intentos:[]});
 const snapshot=()=>({lot:{contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'}),config_doc:JSON.stringify({VersionId:'45',Configuracion:{OrigenGabinete:'DA',GabineteId:10,ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE'}}),estado:'EN_CURSO',detencion_solicitada:0,total_raices:1,total_archivos:1,revision:11},roots:[{raiz_id:'88',datos_doc:JSON.stringify({NombreOriginal:failure==='root'?'different':rootName}),estado:'EXPEDIENTE_CONFIRMADO',intento_activo_id:null,identidad_expediente_doc:JSON.stringify({ExpedienteId:'707',RelacionNivelId:'1131',NivelRef:'7',OrigenLogico:'RA'})}],files:[{archivo_id:'4131',raiz_id:'88',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null,revision:8,valores_efectivos_doc:JSON.stringify([{DestinoTipo:'TIPOLOGIA',DestinoRef:'TIPO_DOCUMENTAL',Valor:'50',Diferido:false},{DestinoTipo:'INDICE_GABINETE',DestinoRef:'21',TipoValor:'ENTERO',Valor:'1846',Diferido:false}])}],attempts:stored?[{intento_id:'9000',fase:'ALMACENAR',archivo_id:'4131',estado:'CONFIRMADO'}]:failure==='attempt'?[{fase:'ALMACENAR',estado:'RECHAZADO'}]:[],events:[]});
 const select={snapshot:async()=>snapshot(),snapshotNombre:async()=>{const r=nameSnapshot();if(failure==='postflight'&&stored)r.correcciones=[];return r;},assertNoDocuments:async()=>{if(failure==='document')throw Error('DOC111_DOCUMENT_ALREADY_PRESENT');},verifyKnownDocument:async(_v,root,ids)=>{assert.equal(root,'88');assert.deepEqual(ids,{DocumentoId:'71',InventarioId:'81'});if(failure==='physical')throw Error('DOC111_PHYSICAL_MISMATCH');}};
 const query=async(origin,sql,args)=>{
  assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/FOR UPDATE|\b(?:INSERT|UPDATE|DELETE)\b/);
  if(sql.startsWith('SELECT plan_id'))return [{plan_id:failure==='plan'?'118':'117',solicitante_ref:'141',ambito_ref:'2',nivel_ref:'7',version_id:'45'}];
  if(sql.startsWith('SELECT operacion_ref'))return failure==='rejection'?[]:[{operacion_ref:'a'.repeat(32)}];
  if(sql.startsWith('SELECT n.intento_id'))return [{intento_id:'9000',version:1,datos_doc:JSON.stringify({Nombre:{Nombre:m.correctedName}})}];
  if(sql.startsWith('SELECT e.CODIGO_UNICO'))return [{CODIGO_UNICO:rootName,ALEAS_EXPEDIENTE:rootName,fecha:failure==='date'?'2007-02-27':'2007-02-26',nivel:'7'}];
  return sql.includes('FROM ra_integracion_lote ')?[{solicitante_ref:'141',ambito_ref:'2',nivel_ref:'7'}]:[];
 };
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'}),reload:async()=>assert.fail('NO_RELOAD_ALLOWED')},context:{request:{post:async(url,options)=>{
  const op=url.split('/').pop(),r=options.data.solicitud;posts.push({op,r});assert.equal(options.maxRetries,0);assert.equal(options.maxRedirects,0);let data,diagnostico;
  if(op==='ConsultarCorreccionNombre')data={loteId:'65',archivoId:'4131',elegible:true,nombreOriginal:m.originalName,nombreEfectivo:m.correctedName,versionCorreccion:1,revisionArchivo:failure==='revision'?9:8,revisionLote:11};
  else if(op==='AvanzarLote'){assert.equal(r.fase,'ALMACENAR');assert.equal(r.recursoId,'4131');assert.equal(r.revisionEsperada,8);if(failure==='transport')throw Error('PRIVATE');stored=true;data={loteId:'65',archivoId:'4131',estado:'CONFIRMADO',documentoId:'71',inventarioId:'81'};diagnostico={operacionId:'b'.repeat(32),estadoPersistencia:failure==='diagnostic'?'NO_CONFIRMADO':'REGISTRADO'};}
  else{assert.equal(op,'ConsultarDiagnosticosImportacion');data={disponible:true,hastaId:'10',siguienteCursor:null,elementos:r.antesDeId?[]:[{diagnosticoId:r.operacionId[0]==='a'?'9':'10',operacionId:r.operacionId,loteId:'65',archivoId:'4131',codigo:r.operacionId[0]==='a'?'CONFLICTO_REVISION':'OK',clasificacion:r.operacionId[0]==='a'?'RECHAZO_CONOCIDO':'RESULTADO_OBSERVADO',certezaObservada:r.operacionId[0]==='a'?'INCIERTO':'CONFIRMADO',fase:r.operacionId[0]==='a'?'CORREGIR_NOMBRE':'ALMACENAMIENTO'}]};}
  return {status:()=>200,json:async()=>({ok:true,codigo:'OK',datos:data,diagnostico})};
 }}}};
 const plans={snapshot:async()=>{snapshots++;if(failure==='count'&&snapshots>1)return {plans:'11',lots:'20',roots:'30',documents:stored?'41':'40'};return {plans:'10',lots:'20',roots:'30',documents:stored?'41':'40'};}};
 return {posts,controls,references,options:{auth,profile:p,bytes,manifest:m,authorization:{environment:true,account:true,select:true,effects:true,discardable:true,egresosWindow:windowId,egresosExistingWindow:windowId},query,onReference:r=>references.push(r),onControl:c=>controls.push(c),factories:{createSelectControls:()=>select,createPlanControls:()=>plans}}};
}
test('DOC131 continuación: valida el archivo existente, consulta historia y almacena una sola vez, sin recarga ni corrección',async()=>{
 const f=fixture(),result=await continuation.runExistingWindow(f.options);assert.equal(result.documents,1);assert.equal(result.corrections,0);assert.equal(result.reopenUnchanged,false);assert.equal(result.newSessionRead,false);
 assert.equal(f.posts.filter(p=>p.op==='AvanzarLote').length,1);assert.ok(f.posts.every(p=>['AvanzarLote','ConsultarCorreccionNombre','ConsultarDiagnosticosImportacion'].includes(p.op)));assert.equal(f.controls.at(-1).status,'COMPLETE');assert.equal(f.controls.at(-1).phase,'HISTORY_PROOF');assert.equal(result.singleWriter,true);
});
test('DOC131 continuación: cambios de plan/raíz/huella/corrección/revisión o intento/documento previo detienen antes del almacenamiento',async()=>{
 for(const failure of ['plan','root','hash','correction','revision','attempt','document','rejection','date']){const f=fixture(failure);await assert.rejects(continuation.runExistingWindow(f.options));assert.equal(f.posts.some(p=>p.op==='AvanzarLote'),false,failure);}
});
test('DOC131 continuación: timeout, fallo físico/diagnóstico o postflight no reenvía el único almacenamiento',async()=>{
 for(const failure of ['transport','physical','diagnostic','postflight','count']){const f=fixture(failure);await assert.rejects(continuation.runExistingWindow(f.options));assert.equal(f.posts.filter(p=>p.op==='AvanzarLote').length,1,failure);if(['count','postflight'].includes(failure))assert.equal(f.controls.at(-1).status,'FAILED');}
});
test('DOC131 continuación: requiere concesión existente propia y ventana distinta de la consumida',async()=>{
 const producer=fixture();await assert.rejects(egresos.runProducerWindow({...producer.options,openReader:async()=>assert.fail('NO_NEW_SESSION')}),/AUTHORIZATION_REQUIRED/);assert.equal(producer.posts.length,0);
 const f=fixture();delete f.options.authorization.egresosExistingWindow;await assert.rejects(continuation.runExistingWindow(f.options),/AUTHORIZATION_REQUIRED/);assert.equal(f.posts.length,0);
 for(const mutate of [m=>m.windowId=m.existing.producerWindowId,m=>m.existing.loteId='64',m=>m.existing.extra=true,m=>m.extra=true]){const m=manifest();mutate(m);assert.throws(()=>egresos.validateWindow(m,profile()));}
});
test('DOC131 continuación: --check del manifiesto existente no abre consola ni conecta; consola transmite el alcance de un solo almacenamiento',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'doc131-existing-'));try{
  const p=profile(),m=manifest();fs.mkdirSync(path.join(dir,rootName));m.fixturePath=path.join(dir,rootName,m.originalName);fs.writeFileSync(m.fixturePath,bytes);const pp=path.join(dir,'profile.json'),mp=path.join(dir,'window.json');fs.writeFileSync(pp,JSON.stringify(p));fs.writeFileSync(mp,JSON.stringify(m));const args=['--profile',pp,'--scenario','EXPEDIENTE','--egresos-profile',mp];
  await runner.main([...args,'--check'],{requireInteractiveConsole(){assert.fail('CONSOLE_NOT_ALLOWED');}});const labels=[];let captured;
  await assert.rejects(runner.main(args,{requireInteractiveConsole(){},collectConfirmation:async(t,k,l)=>{labels.push(l);t[k]='true';},collectValue:async(t,k)=>t[k]='PRIVATE',runChild:async(_exe,args,_cwd,env)=>{captured=env;assert.equal(env.DOC111_AUTH_EGRESOS_EXISTING,'true');assert.ok(args.includes('--retries=0'));assert.ok(args.includes('--max-failures=1'));return {code:2};}}),/REC_FAILED/);
  assert.ok(labels.some(l=>l.includes('lote 65/archivo 4131')&&l.includes('una sesión')&&l.includes('único almacenamiento')));assert.equal(captured.DOC111_E2E_PASSWORD,undefined);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('DOC131 continuación: límite de una sesión impide el segundo login',async()=>{
 const b=egresos.createBudget({newContext:async()=>({request:{},route:async()=>{},close:async()=>{}})},async()=>[],{maximumSessions:1});try{await b.browser.newContext({});await assert.rejects(b.browser.newContext({}),/LIMIT_SESSIONS/);assert.equal(b.snapshot().sessions,1);}finally{b.dispose();}
});
test('DOC131 continuación: resultado saneado no acepta nuevos recursos ni atribuye otra reapertura/sesión',async()=>{
 const f=fixture(),r={...await continuation.runExistingWindow(f.options),budget:{http:150,select:70,sessions:1,stopped:false},head:'a'.repeat(40),codeSha256:'b'.repeat(64),driverSha256:'c'.repeat(64),dllSha256:manifest().dllSha256};const line=v=>'DOC111_EGRESOS_RESULT='+JSON.stringify(v);
 assert.equal(egresos.safeResult(line({...r,password:'PRIVATE'}),manifest()).singleWriter,true);
 for(const extra of [{corrections:1},{loteId:'66'},{newSessionRead:true},{reopenUnchanged:true},{budget:{...r.budget,sessions:2}}])assert.equal(egresos.safeResult(line({...r,...extra}),manifest()),null);
 assert.equal(egresos.safeBudget('DOC111_EGRESOS_BUDGET='+JSON.stringify({windowId,http:150,select:70,sessions:2,stopped:false,firstCode:null}),manifest()),null);
 const safe=runner.safeNameControl('DOC111_NAME_CONTROL='+JSON.stringify({windowId,status:'COMPLETE',phase:'STORAGE_PROOF',password:'PRIVATE'}),manifest());assert.deepEqual(safe,{windowId,status:'COMPLETE',phase:'STORAGE_PROOF'});
});
