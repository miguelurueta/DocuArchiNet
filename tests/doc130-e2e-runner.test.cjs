'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {validateWindow,runSingleFileWindow}=require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs');
const runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const {verifyCorrectedNameStorage}=require('../tools/e2e/tests/support/doc117-almacenamiento.cjs');
const windowId='a'.repeat(32);
const manifest=()=>({version:1,issueKey:'DOC-130',windowId,actorRef:'141',ambitoRef:'2',originalName:'original.pdf',correctedName:'corregido.pdf',motivo:'Corregir el nombre de prueba',dllSha256:'b'.repeat(64)});
const profile=()=>({...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json'),'utf8')),mode:'LOTE',rootNames:['DOC130-'+windowId.slice(0,12)+'-prueba','no-utilizada']});
const authorization=()=>({environment:true,account:true,effects:true,discardable:true,select:true,nameWindow:windowId});
const extendedManifest=()=>({...manifest(),version:2,raceNames:['carrera-a.pdf','carrera-b.pdf'],lostAckName:'final.pdf'});

test('DOC130 E2E: el filtro del CLI conserva ambas respuestas de carrera y descarta campos privados',()=>{
 const race={winnerCount:0,responses:[{role:'OWNER',status:'REJECTED',code:'DOC111_OPERATION_NOT_CONFIRMED',httpStatus:409,serverCode:'CONFLICTO_REVISION',cookie:'PRIVATE'},{role:'PEER',status:'REJECTED',code:'TRANSPORT_FAILED',httpStatus:null,serverCode:null}],password:'PRIVATE'};
 const value={mode:'EXPEDIENTE',stage:'REC',code:'DOC111_NAME_RACE_WINNER_NOT_UNIQUE',race,body:'PRIVATE'},line=v=>'DOC111_REC_FAILURE='+JSON.stringify(v);
 const safe=runner.safeFailure(line(value),'EXPEDIENTE');assert.equal(safe.race.winnerCount,0);assert.equal(safe.race.responses.length,2);assert.doesNotMatch(JSON.stringify(safe),/PRIVATE|cookie|password|body/);
 assert.equal(runner.safeFailure(line({...value,race:{...race,winnerCount:2}}),'EXPEDIENTE').race,undefined);
});
test('DOC130 E2E: el fallo del segundo login conserva etapa y código cerrado',()=>{
 const value=runner.safeFailure('DOC111_REC_FAILURE='+JSON.stringify({mode:'EXPEDIENTE',stage:'LOGIN_PEER',code:'DOC111_LOGIN_CREDENTIALS_REJECTED',password:'PRIVATE'}),'EXPEDIENTE');
 assert.deepEqual(value,{mode:'EXPEDIENTE',stage:'LOGIN_PEER',code:'DOC111_LOGIN_CREDENTIALS_REJECTED'});
});

test('DOC130 E2E: manifiesto ampliado exige nombres distintos y contrato cerrado sin ampliar v1',()=>{
 assert.deepEqual(validateWindow(extendedManifest(),profile()),extendedManifest());
 for(const change of [m=>m.raceNames.pop(),m=>m.raceNames=['x.pdf','x.pdf'],m=>m.lostAckName=m.correctedName,m=>m.raceNames[0]='no.pdf\'',m=>m.version=3,m=>m.extra=true]){
  const m=extendedManifest();change(m);assert.throws(()=>validateWindow(m,profile()),/DOC111_/);
 }
 assert.throws(()=>validateWindow({...manifest(),raceNames:['a.pdf','b.pdf']},profile()),/WINDOW_INVALID/);
});

test('DOC130 E2E: reporte ampliado exige carrera/acuse perdido y conserva pendientes otra cuenta y recuperación',()=>{
 const m=extendedManifest(),value={status:'PASS',mode:'LOTE',windowId,loteId:'21',archivoId:'41',roots:1,documents:1,corrections:3,ownerRead:true,roundTrip:true,storageByIds:true,originalPreserved:true,concurrency:true,lostAck:true,otherAccount:false,recovery:false,head:'a'.repeat(40),codeSha256:'b'.repeat(64),driverSha256:'c'.repeat(64)};
 const line=v=>'DOC111_NAME_RESULT='+JSON.stringify(v);
 assert.equal(runner.safeNameResult(line(value),'LOTE',m).corrections,3);
 for(const change of [{corrections:1},{concurrency:false},{lostAck:false},{otherAccount:true},{recovery:true}])assert.equal(runner.safeNameResult(line({...value,...change}),'LOTE',m),null);
 assert.equal(runner.safeNameResult(line(value),'LOTE',manifest()),null);
});

test('DOC130 E2E: autorización ampliada se solicita con presupuesto concreto y se transmite al spec previo',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc130-extended-'));const labels=[];let captured;
 try{
  fs.writeFileSync(path.join(folder,'profile.json'),JSON.stringify(profile()));fs.writeFileSync(path.join(folder,'window.json'),JSON.stringify(extendedManifest()));
  await assert.rejects(runner.main(['--profile',path.join(folder,'profile.json'),'--scenario','LOTE','--name-profile',path.join(folder,'window.json')],{
   requireInteractiveConsole(){},collectConfirmation:async(target,key,label)=>{labels.push(label);target[key]='true';},collectValue:async(target,key)=>target[key]='PRIVATE',
   runChild:async(_exe,args,_cwd,environment)=>{captured=environment;assert.equal(environment.DOC111_AUTH_NAME_EXTENDED,'true');assert.ok(args.includes('--retries=0'));assert.ok(args.includes('--max-failures=1'));return {code:2};}
  }),/DOC111_REC_FAILED/);
  assert.ok(labels.some(label=>label.includes('cuatro solicitudes')&&label.includes('tres versiones')&&label.includes('dos sesiones')));
  assert.equal(captured.DOC111_E2E_PASSWORD,undefined);assert.equal(captured.DOC111_E2E_MYSQL_PASSWORD,undefined);
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('DOC130 E2E: fallo local del comprobador conserva categoría cerrada sin mensaje privado',()=>{
 const {safeNameFailureCode}=require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs');
 assert.equal(safeNameFailureCode(Error('DOC111_NAME_ORIGINAL_CHANGED')),'DOC111_NAME_ORIGINAL_CHANGED');
 assert.equal(safeNameFailureCode(Error('DOC117_CORRECTED_DOCUMENT_NOT_CONFIRMED')),'DOC111_NAME_STORAGE_RESPONSE_NOT_CONFIRMED');
 assert.equal(safeNameFailureCode(Error('DOC114_STORED_CONTEXT_INVALID')),'DOC111_NAME_PLAN_CONTROL_FAILED');
 assert.equal(safeNameFailureCode(new TypeError('PRIVATE_VALUE')),'DOC111_NAME_CHECK_TYPE_ERROR');
 assert.equal(safeNameFailureCode(new SyntaxError('PRIVATE_JSON')),'DOC111_NAME_STORED_JSON_INVALID');
 for(const value of [Error('PRIVATE_SQL_AND_PASSWORD'),null,{},Error('DOC117_PRIVATE_DETAIL')])assert.equal(safeNameFailureCode(value),'DOC111_NAME_CHECK_FAILED');
});
test('DOC130 E2E: transporte y fase de continuación mantienen diagnóstico cerrado',()=>{
 const {safeNameFailureCode}=require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs');
 for(const [operation,code] of [['ConsultarCorreccionNombre','LOOKUP'],['CorregirNombreArchivo','CORRECTION'],['AvanzarLote','ADVANCE']])assert.equal(safeNameFailureCode(Error('DOC110_TRANSPORT_FAILED: '+operation+'; resultado no confirmado. Sin reintento automático.')),'DOC111_NAME_TRANSPORT_'+code);
 const line=phase=>'DOC111_REC_FAILURE='+JSON.stringify({mode:'EXPEDIENTE',stage:'REC',code:'DOC111_NAME_TRANSPORT_ADVANCE',namePhase:phase,cookie:'PRIVATE'});
 assert.equal(runner.safeFailure(line('STORAGE_COMMAND'),'EXPEDIENTE').namePhase,'STORAGE_COMMAND');
 assert.equal(runner.safeFailure(line('PRIVATE_PASSWORD'),'EXPEDIENTE').namePhase,undefined);
 assert.equal(safeNameFailureCode(Error('DOC110_TRANSPORT_FAILED: PRIVATE_PASSWORD')),'DOC111_NAME_CHECK_FAILED');
});
function fixture(failOperation,controlFailure=false){
 const calls=[],controls=[],requests=[],m=manifest(),p=profile();let corrected=false,saved=false,lastCorrection;
 const resource={idCliente:'r1',recursoId:'31',revision:2},file={idCliente:'a1',recursoId:'41',revision:3};
 const bytes=Buffer.from('%PDF-synthetic');
 const original={archivo_id:'41',contenido_hash:require('node:crypto').createHash('sha256').update(bytes).digest('hex'),bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length),valores_efectivos_doc:'unchanged'};
 const counts={plans:'0',lots:'0',roots:'0',documents:'0'};
 const driver={refreshToken:async()=>{},pages:async(_lot,type)=>[type==='RAICES'?resource:file],receive:async()=>{calls.push('RecibirArchivo');if(failOperation==='RecibirArchivo')throw Error('DOC111_FIRST_FAILURE');},reopen:async()=>{calls.push('Reabrir');},request:async(operation,request)=>{
  calls.push(operation);requests.push({operation,request:structuredClone(request)});if(operation===failOperation)throw Error('DOC111_FIRST_FAILURE');
  switch(operation){
   case 'AbrirImportacion':return {nivelRef:p.nivelRef};
   case 'PrepararPlan':counts.plans='1';return {planId:'11',revision:1,planHash:'hash',snapshot:{VersionId:p.versionId,Configuracion:{ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:p.mode}},resultado:{PuedeConfirmar:true,UnidadesElegibles:['r1']}};
   case 'ConfirmarPlan':counts.lots='1';return {loteId:'21'};
   case 'ConsultarCorreccionNombre':return {elegible:true,nombreOriginal:m.originalName,nombreEfectivo:corrected?m.correctedName:m.originalName,versionCorreccion:corrected?1:0,revisionArchivo:4,revisionLote:8,resultadoOperacion:corrected?{claveOperacion:lastCorrection.claveOperacion}:null};
   case 'CorregirNombreArchivo':corrected=true;lastCorrection=request;return {claveOperacion:request.claveOperacion,nombre:m.correctedName,versionCorreccion:1,revisionArchivo:5,revisionLote:9};
   case 'AvanzarLote':
    if(request.fase===failOperation)throw Error('DOC111_FIRST_FAILURE');
    if(request.fase==='CREAR_EXPEDIENTE'){counts.roots='1';return {estado:'CONFIRMADO',expedienteId:'51',relacionNivelId:'61'};}
    if(request.fase==='MATERIALIZAR_VALORES')return {estado:'CONFIRMADO'};
    assert.equal(request.fase,'ALMACENAR');assert.equal(corrected,true);saved=true;counts.documents='1';return {estado:'CONFIRMADO',loteId:'21',archivoId:'41',documentoId:'71',inventarioId:'81'};
   default:throw Error('UNEXPECTED_OPERATION');
  }
 }};
 const snapshots=()=>({original,detencion:0,intentos:[],correcciones:corrected?[{datos_doc:JSON.stringify({LoteId:'21',ArchivoId:'41',UsuarioRef:'141',AmbitoRef:'2',ClaveOperacion:lastCorrection.claveOperacion,Nombre:{Nombre:m.correctedName,Version:1,CamposNombre:[]}})}]:[]});
 const select={snapshotNombre:async()=>snapshots(),snapshot:async()=>({attempts:saved?[{fase:'ALMACENAR',archivo_id:'41',estado:'CONFIRMADO'}]:[]}),verifyKnownDocument:async(_view,root,result)=>{calls.push('VerificarPorIds');assert.equal(root,'31');assert.deepEqual(result,{DocumentoId:'71',InventarioId:'81'});}};
 let countReads=0;
 const plans={snapshot:async()=>{countReads++;if(controlFailure&&countReads>1)throw Error('DOC111_CONTROL_FAILURE');return {...counts};},verifyPlan:async()=>calls.push('VerificarPlan')};
 return {calls,controls,requests,original,options:{auth:{},profile:p,bytes,manifest:m,authorization:authorization(),query:async()=>{throw Error('NO_REAL_SQL');},onControl:info=>controls.push(info),factories:{createDriver:()=>driver,createSelectControls:()=>select,createPlanControls:()=>plans}}};
}
test('DOC130 E2E: ASMX camelCase se adapta al comprobador DOC117 por IDs conocidos',async()=>{
 let received;await verifyCorrectedNameStorage({verifyKnownDocument:async(...args)=>received=args},{},'3',{estado:'CONFIRMADO',documentoId:'7',inventarioId:'8'},{},'nombre.pdf');
 assert.deepEqual(received[2],{DocumentoId:'7',InventarioId:'8'});
 let calls=0;await assert.rejects(verifyCorrectedNameStorage({verifyKnownDocument:async()=>calls++},{},'3',{estado:'CONFIRMADO',documentoId:'0',inventarioId:'8'},{},'nombre.pdf'),/NOT_CONFIRMED/);assert.equal(calls,0);
});
test('DOC130 E2E: manifiesto cerrado vincula ventana, raíz nueva y dos nombres',()=>{
 assert.equal(validateWindow(manifest(),profile()).windowId,windowId);
 for(const mutate of [m=>m.issueKey='DOC-128',m=>m.windowId='old',m=>m.originalName=m.correctedName,m=>m.password='PRIVATE',m=>m.dllSha256='bad']){const m=manifest();mutate(m);assert.throws(()=>validateWindow(m,profile()));}
 assert.throws(()=>validateWindow(manifest(),{...profile(),rootNames:['historical','other']}),/FIXTURE_SCOPE_INVALID/);
});
test('DOC130 E2E: comando existente admite integridad completa y excluye continuaciones anteriores',()=>{
 const args=['--profile','local.json','--scenario','LOTE','--name-profile','window.json'];assert.equal(runner.parseArgs(args)['name-profile'],'window.json');
 for(const extra of [['--diagnose'],['--verify-lot','21'],['--resume-lot','21','--close-attempt','31'],['--partial-profile','p.json']])assert.throws(()=>runner.parseArgs([...args,...extra]),/NAME_ARGUMENT_INVALID/);
 assert.equal(runner.parseArgs(args.map(v=>v==='LOTE'?'EXPEDIENTE':v)).scenario,'EXPEDIENTE');
 assert.throws(()=>runner.parseArgs(args.map(v=>v==='LOTE'?'PARCIAL':v)),/NAME_ARGUMENT_INVALID/);
});
test('DOC130 E2E: recorrido compuesto hace un solo plan/lote/PDF/corrección/almacenamiento y verifica postflight',async()=>{
 const f=fixture();const result=await runSingleFileWindow(f.options);assert.equal(result.storageByIds,true);assert.equal(result.concurrency,false);assert.equal(result.recovery,false);
 for(const op of ['PrepararPlan','ConfirmarPlan','RecibirArchivo','CorregirNombreArchivo','VerificarPorIds'])assert.equal(f.calls.filter(s=>s===op).length,1);
 assert.equal(f.calls.filter(s=>s==='AvanzarLote').length,3);assert.ok(f.calls.indexOf('VerificarPlan')<f.calls.indexOf('ConfirmarPlan'));assert.ok(f.calls.indexOf('Reabrir')<f.calls.indexOf('VerificarPorIds'));assert.equal(f.controls.at(-1).status,'COMPLETE');
});
test('DOC130 E2E: fecha de importación pertenece a cada raíz del contrato ASMX cerrado',async()=>{
 const f=fixture();f.options.profile.fechaInicialImportacion='2024-02-29';await runSingleFileWindow(f.options);
 const request=f.requests.find(r=>r.operation==='PrepararPlan').request;
 assert.deepEqual(Object.keys(request).sort(),['archivos','nivelRef','raices','versionId']);
 assert.equal(request.raices.length,1);assert.equal(request.raices[0].fechaInicialImportacion,'2024-02-29');
});
test('DOC130 E2E: perfil histórico conserva ausencia de fecha en solicitud y raíces',async()=>{
 const f=fixture();await runSingleFileWindow(f.options);const request=f.requests.find(r=>r.operation==='PrepararPlan').request;
 assert.equal(Object.hasOwn(request,'fechaInicialImportacion'),false);assert.equal(Object.hasOwn(request.raices[0],'fechaInicialImportacion'),false);
});
test('DOC130 E2E: cada primer fallo corta efectos posteriores sin retry y conserva el primer diagnóstico',async()=>{
 for(const operation of ['AbrirImportacion','PrepararPlan','ConfirmarPlan','RecibirArchivo','CREAR_EXPEDIENTE','MATERIALIZAR_VALORES','CorregirNombreArchivo','ALMACENAR']){
  const f=fixture(operation,true);await assert.rejects(runSingleFileWindow(f.options),/DOC111_FIRST_FAILURE/);
  assert.equal(f.controls.at(-1).status,'FAILED');assert.equal(f.calls.filter(c=>c===operation).length,operation==='CREAR_EXPEDIENTE'||operation==='MATERIALIZAR_VALORES'||operation==='ALMACENAR'?0:1);assert.equal(f.calls.includes('VerificarPorIds'),false);
 }
});
test('DOC130 E2E: autorización de otra ventana se rechaza antes de cualquier efecto',async()=>{
 const f=fixture();f.options.authorization.nameWindow='c'.repeat(32);await assert.rejects(runSingleFileWindow(f.options),/AUTHORIZATION_REQUIRED/);assert.deepEqual(f.calls,[]);
});
test('DOC130 E2E: hash o longitud recibidos distintos detienen antes de corregir o almacenar',async()=>{
 for(const field of ['contenido_hash','bytes_previstos','bytes_recibidos']){const f=fixture();f.original[field]='0';await assert.rejects(runSingleFileWindow(f.options),/RECEIVED_BYTES_CHANGED/);assert.equal(f.calls.includes('CorregirNombreArchivo'),false);assert.equal(f.calls.includes('VerificarPorIds'),false);assert.equal(f.controls.at(-1).status,'COMPLETE');}
});
test('DOC130 E2E: salida saneada no permite convertir cobertura parcial en aceptación integral',()=>{
 const value={status:'PASS',mode:'LOTE',windowId,loteId:'21',archivoId:'41',roots:1,documents:1,corrections:1,ownerRead:true,roundTrip:true,storageByIds:true,originalPreserved:true,concurrency:false,otherAccount:false,recovery:false,head:'a'.repeat(40),codeSha256:'b'.repeat(64),driverSha256:'c'.repeat(64),password:'PRIVATE'};
 const line=v=>'DOC111_NAME_RESULT='+JSON.stringify(v);assert.equal(JSON.stringify(runner.safeNameResult(line(value),'LOTE',manifest())).includes('PRIVATE'),false);
 assert.equal(runner.safeNameResult(line({...value,concurrency:true}),'LOTE',manifest()),null);assert.equal(runner.safeNameResult(line(value),'LOTE',{windowId:'c'.repeat(32)}),null);
 const ref=runner.safeNameReference('DOC111_NAME_REFERENCE='+JSON.stringify({windowId,loteId:'21',cookie:'PRIVATE'}),'LOTE',manifest());assert.deepEqual(ref,{windowId,loteId:'21'});
});
test('DOC130 E2E: --check usa el comando previo sin consola, SQL, navegador ni consumo',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc130-check-'));
 try{fs.writeFileSync(path.join(folder,'profile.json'),JSON.stringify(profile()));fs.writeFileSync(path.join(folder,'window.json'),JSON.stringify(manifest()));await runner.main(['--profile',path.join(folder,'profile.json'),'--scenario','LOTE','--name-profile',path.join(folder,'window.json'),'--check'],{requireInteractiveConsole(){throw Error('NO_TTY_ALLOWED');}});}
 finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('DOC130 E2E: consola previa exige el resultado de la misma ventana, redacción y cero retry',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc130-console-'));
 const value={status:'PASS',mode:'LOTE',windowId,loteId:'21',archivoId:'41',roots:1,documents:1,corrections:1,ownerRead:true,roundTrip:true,storageByIds:true,originalPreserved:true,concurrency:false,otherAccount:false,recovery:false,head:'a'.repeat(40),codeSha256:'b'.repeat(64),driverSha256:'c'.repeat(64)};
 try{
  fs.writeFileSync(path.join(folder,'profile.json'),JSON.stringify(profile()));fs.writeFileSync(path.join(folder,'window.json'),JSON.stringify(manifest()));
  const args=['--profile',path.join(folder,'profile.json'),'--scenario','LOTE','--name-profile',path.join(folder,'window.json')];let captured;
  const runtime={requireInteractiveConsole(){},collectConfirmation:async(target,key)=>target[key]='true',collectValue:async(target,key)=>target[key]='PRIVATE',runChild:async(_exe,childArgs,_cwd,environment,options)=>{
   captured=environment;assert.equal(JSON.parse(environment.DOC111_E2E_NAME_PROFILE).windowId,windowId);assert.ok(childArgs.includes('--retries=0'));assert.ok(childArgs.includes('--max-failures=1'));assert.ok(childArgs.includes('tests/doc111-importacion-carpetas.spec.cjs'));
   const safe=options.redactOutput('PRIVATE\nDOC111_NAME_CONTROL='+JSON.stringify({windowId,status:'COMPLETE',password:'PRIVATE'})+'\nDOC111_NAME_RESULT='+JSON.stringify({...value,password:'PRIVATE'}));
   assert.doesNotMatch(safe,/PRIVATE/);assert.match(safe,/DOC111_NAME_CONTROL=/);assert.match(safe,/DOC111_NAME_RESULT=/);return {code:0};
  }};
  await runner.main(args,runtime);assert.equal(captured.DOC111_E2E_PASSWORD,undefined);assert.equal(captured.DOC111_E2E_MYSQL_PASSWORD,undefined);
  let called=0;await assert.rejects(runner.main(args,{...runtime,collectConfirmation:async()=>{},runChild:async()=>called++}),/AUTHORIZATION_REQUIRED/);assert.equal(called,0);
  await assert.rejects(runner.main(args,{...runtime,runChild:async(_exe,_args,_cwd,_env,options)=>{options.redactOutput('DOC111_REC_RESULT='+JSON.stringify({status:'PASS',mode:'LOTE'}));return {code:0};}}),/REC_FAILED/);
  for(const status of ['FAILED',null])await assert.rejects(runner.main(args,{...runtime,runChild:async(_exe,_args,_cwd,_env,options)=>{options.redactOutput('DOC111_NAME_RESULT='+JSON.stringify(value));if(status)options.redactOutput('DOC111_NAME_CONTROL='+JSON.stringify({windowId,status}));return {code:0};}}),/REC_FAILED/);
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('DOC130 E2E: lease existente consume la ventana antes de conexiones y prohíbe reutilizarla',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc130-lease-'));
 try{
  const store=require('../tools/e2e/scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore({root:folder});
  const request={contractId:'doc130-name-window',scope:'local',role:'single-file',resourceKey:windowId,generation:windowId};
  const lease=await store.acquire(request);await store.consume(lease,windowId);await assert.rejects(store.acquire(request),error=>error.code==='E2E_RESOURCE_CONSUMED');
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
