'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runNameCorrectionRace,runNameCorrectionLostAck,suppressCorrectionResponse,safeRaceDiagnostics}=require('../tools/e2e/tests/support/doc130-name-race.cjs');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const profile={baseUrl:'https://test.invalid/app/'};
const request=(name='a.pdf',key='key-a')=>({loteId:'20',archivoId:'30',revisionArchivoEsperada:3,revisionLoteEsperada:7,versionCorreccionEsperada:0,claveOperacion:key,nombrePropuesto:name,motivo:'Prueba controlada'});
const authorization=()=>({environment:true,account:true,select:true,effects:true,discardable:true,nameCorrection:{issueKey:'DOC-130',windowId:'a'.repeat(32),loteId:'20',archivoId:'30',write:true,names:['a.pdf','b.pdf']}});
function fixture(){
 const calls=[],history=[],operations=new Map();let version=0,name='original.pdf';
 const snapshot=()=>({original:{archivo_id:'30',hash:'synthetic-original'},detencion:1,intentos:[{estado:'CONFIRMADO',fase:'RECEPCION'}],correcciones:structuredClone(history)});
 const controls={snapshotNombre:async()=>snapshot()};
 async function execute(operation,payload){
  calls.push({operation,payload:structuredClone(payload)});
  if(operation==='ConsultarCorreccionNombre')return {loteId:'20',archivoId:'30',nombreOriginal:'original.pdf',nombreEfectivo:name,elegible:true,versionCorreccion:version,revisionArchivo:3+version,revisionLote:7+version,resultadoOperacion:operations.get(payload.claveOperacion)||null};
  assert.equal(operation,'CorregirNombreArchivo');
  if(payload.versionCorreccionEsperada!==version)throw Object.assign(Error('DOC111_OPERATION_NOT_CONFIRMED'),{httpStatus:409,serverCode:'CONFLICTO_REVISION'});
  version++;name=payload.nombrePropuesto;
  const result={claveOperacion:payload.claveOperacion,nombre:name,versionCorreccion:version,revisionArchivo:3+version,revisionLote:7+version};
  operations.set(payload.claveOperacion,result);history.push({datos_doc:JSON.stringify({LoteId:'20',ArchivoId:'30',UsuarioRef:'141',AmbitoRef:'2',ClaveOperacion:payload.claveOperacion,Nombre:{Nombre:name,Version:version,CamposNombre:[]}})});
  return result;
 }
 const driver={request:execute},peer={request:execute};
 return {calls,history,controls,driver,peer,execute,snapshot,authorization:authorization(),requests:[request(),request('b.pdf','key-b')]};
}
test('DOC130 N03: las dos solicitudes salen antes de resolver; un ganador y consulta de ambas claves',async()=>{
 for(const winner of [0,1]){
  const f=fixture();let release;const gate=new Promise(resolve=>release=resolve),started=[];
  const client=index=>({request:async(op,payload)=>{if(op!=='CorregirNombreArchivo')return f.execute(op,payload);started.push(index);if(index!==winner)await gate;else{await Promise.resolve();assert.deepEqual(started,[0,1]);}try{return await f.execute(op,payload);}finally{if(index===winner)release();}}});
  const result=await runNameCorrectionRace({...f,driver:client(0),peer:client(1)});
  assert.equal(result.winner,winner);assert.equal(f.history.length,1);
  assert.equal(f.calls.filter(c=>c.operation==='CorregirNombreArchivo').length,2);assert.equal(f.calls.filter(c=>c.operation==='ConsultarCorreccionNombre').length,2);
  assert.equal(result.documentWrites,0);assert.equal(f.snapshot().detencion,1);
 }
});
test('DOC130 N03: cualquier fallo distinto del conflicto previsto corta antes de consultar o almacenar',async()=>{
 const f=fixture();f.peer={request:async()=>{throw Object.assign(Error('DOC111_OPERATION_NOT_CONFIRMED'),{httpStatus:500,serverCode:'ERROR_INTERNO'});}};
 await assert.rejects(runNameCorrectionRace(f),/RACE_UNEXPECTED_FAILURE/);assert.equal(f.calls.length,1);
});
test('DOC130 N03: cero o dos ganadores no se aceptan',async()=>{
 for(const success of [false,true]){const f=fixture();f.driver={request:async()=>{if(success)return {};throw Error('PRIVATE');}};f.peer={request:f.driver.request};await assert.rejects(runNameCorrectionRace(f),/RACE_WINNER_NOT_UNIQUE/);assert.equal(f.calls.length,0);}
});
test('DOC130 N03: conserva ambas categorías de fallo sin mensajes, cookies o payloads',async()=>{
 const f=fixture();f.driver={request:async()=>{throw Object.assign(Error('DOC111_OPERATION_NOT_CONFIRMED'),{httpStatus:409,serverCode:'CONFLICTO_REVISION',cookie:'PRIVATE'});}};
 f.peer={request:async()=>{throw Error('DOC110_TRANSPORT_FAILED: CorregirNombreArchivo; PRIVATE_PASSWORD');}};
 await assert.rejects(runNameCorrectionRace(f),error=>{
  assert.deepEqual(error.raceDiagnostics,{winnerCount:0,responses:[{role:'OWNER',status:'REJECTED',code:'DOC111_OPERATION_NOT_CONFIRMED',httpStatus:409,serverCode:'CONFLICTO_REVISION'},{role:'PEER',status:'REJECTED',code:'TRANSPORT_FAILED',httpStatus:null,serverCode:null}]});
  assert.doesNotMatch(JSON.stringify(error.raceDiagnostics),/PRIVATE|PASSWORD|cookie/);return /WINNER_NOT_UNIQUE/.test(error.message);
 });assert.equal(f.calls.length,0);
});
test('DOC130 N03: dos respuestas confirmadas retienen conteo, nunca su cuerpo',async()=>{
 const f=fixture();f.driver={request:async()=>({password:'PRIVATE'})};f.peer={request:f.driver.request};
 await assert.rejects(runNameCorrectionRace(f),error=>{assert.equal(error.raceDiagnostics.winnerCount,2);assert.ok(error.raceDiagnostics.responses.every(r=>r.status==='CONFIRMED'&&r.httpStatus===200));assert.doesNotMatch(JSON.stringify(error.raceDiagnostics),/PRIVATE/);return true;});
});
test('DOC130 N03: diagnóstico saneado rechaza roles, conteos y códigos discordantes',()=>{
 const value={winnerCount:1,responses:[{role:'OWNER',status:'CONFIRMED',code:'CONFIRMED',httpStatus:200,serverCode:null,password:'PRIVATE'},{role:'PEER',status:'REJECTED',code:'DOC111_OPERATION_NOT_CONFIRMED',httpStatus:409,serverCode:'CONFLICTO_REVISION'}],cookie:'PRIVATE'};
 assert.doesNotMatch(JSON.stringify(safeRaceDiagnostics(value)),/PRIVATE|cookie|password/);
 for(const change of [v=>v.winnerCount=0,v=>v.responses[0].role='PEER',v=>v.responses[1].serverCode='PRIVATE',v=>v.responses[0].code='UNKNOWN_FAILURE',v=>v.responses.pop()]){const v=structuredClone(value);change(v);assert.equal(safeRaceDiagnostics(v),null);}
});
test('DOC130 N03: revisiones distintas, misma clave, mismo nombre o falta de permiso no despachan',async()=>{
 for(const change of [f=>f.requests[1].revisionLoteEsperada++,f=>f.requests[1].claveOperacion='key-a',f=>f.requests[1].nombrePropuesto='a.pdf',f=>f.authorization.nameCorrection.write=false,f=>f.peer=f.driver]){
  const f=fixture();change(f);await assert.rejects(runNameCorrectionRace(f),/SCOPE_INVALID|AUTHORIZATION_REQUIRED/);assert.equal(f.calls.length,0);
 }
});
test('DOC130 N03: modificación del original, intentos o detención invalida el resultado',async()=>{
 for(const field of ['original','intentos','detencion']){
  const f=fixture();let reads=0;f.controls.snapshotNombre=async()=>{const result=f.snapshot();if(++reads>1)result[field]=null;return result;};
  await assert.rejects(runNameCorrectionRace(f),/ORIGINAL_OR_EFFECT_CHANGED/);assert.equal(f.calls.length,2);
 }
});
test('DOC130 N03: una consulta que atribuye la clave perdedora al ganador se rechaza',async()=>{
 const f=fixture(),original=f.driver.request;f.driver.request=async(op,payload)=>{const result=await original(op,payload);if(op==='ConsultarCorreccionNombre'&&payload.claveOperacion==='key-b')result.resultadoOperacion={claveOperacion:'key-a'};return result;};
 await assert.rejects(runNameCorrectionRace(f),/RACE_LOOKUP_INVALID/);assert.equal(f.history.length,1);
});
async function lostFixture(change={}){
 const f=fixture(),posts=[];let disposed=0;
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{
  posts.push({url,options});if(change.transportFailure)throw Error('PRIVATE_COOKIE');
  const operation=url.endsWith('/CorregirNombreArchivo')?'CorregirNombreArchivo':'ConsultarCorreccionNombre';
  const result=await f.execute(operation,options.data.solicitud);
  return {status:()=>change.status??200,json:async()=>({ok:true,datos:result}),dispose:async()=>{if(change.disposeFailure)throw Error('PRIVATE_DISPOSE');disposed++;}};
 }}}};
 const driver=shared.createDriver(auth,profile,f.authorization);await driver.refreshToken();
 let injected;
 const createLostDriver=checkpoint=>{
  injected=suppressCorrectionResponse({auth,profile,request:request(),checkpoint:change.checkpointFailure?async()=>{throw Error('PRIVATE_SQL');}:checkpoint});
  const client=shared.createDriver(injected.session,profile,f.authorization);
  return {driver:{request:async(...args)=>{await client.refreshToken();return client.request(...args);}},wasDropped:injected.wasDropped};
 };
 return {...f,driver,posts,createLostDriver,request:request(),disposed:()=>disposed,injected:()=>injected};
}
test('DOC130 N03: pierde el cuerpo solo tras commit y resuelve por consulta con misma clave, sin retry',async()=>{
 const f=await lostFixture(),proof=await runNameCorrectionLostAck(f);
 assert.equal(proof.lookupOnly,true);assert.equal(f.history.length,1);assert.equal(f.disposed(),1);
 assert.deepEqual(f.calls.map(c=>c.operation),['CorregirNombreArchivo','ConsultarCorreccionNombre']);
 for(const post of f.posts){assert.equal(post.options.maxRetries,0);assert.equal(post.options.maxRedirects,0);}
 assert.equal(f.posts[1].options.data.solicitud.claveOperacion,'key-a');assert.equal(f.snapshot().detencion,1);
});
test('DOC130 N03: fallo de red, HTTP o SELECT no se confunde con el acuse perdido previsto',async()=>{
 for(const change of [{transportFailure:true},{status:500},{checkpointFailure:true},{disposeFailure:true}]){
  const f=await lostFixture(change);await assert.rejects(runNameCorrectionLostAck(f),/LOSS_OUTCOME_UNCONFIRMED/);
  assert.equal(f.posts.length,1);assert.equal(f.calls.some(c=>c.operation==='ConsultarCorreccionNombre'),false);assert.equal(f.injected().wasDropped(),false);
 }
});
test('DOC130 N03: resultado de consulta incompatible detiene sin repetir la corrección',async()=>{
 const f=await lostFixture(),original=f.driver.request;f.driver.request=async(...args)=>{const r=await original(...args);r.resultadoOperacion.nombre='different.pdf';return r;};
 await assert.rejects(runNameCorrectionLostAck(f),/NAME_RESPONSE_INVALID/);assert.equal(f.posts.length,2);assert.equal(f.history.length,1);
});
test('DOC130 N03: interceptor consumido impide un segundo POST idéntico y no intercepta otra operación',async()=>{
 const f=await lostFixture();let checkpoints=0;
 const raw={context:{request:{post:async()=>({status:()=>200,dispose:async()=>{}})}}};let posts=0;
 const base=raw.context.request.post;raw.context.request.post=async(...args)=>{posts++;return base(...args);};
 const loss=suppressCorrectionResponse({auth:raw,profile,request:f.request,checkpoint:async()=>checkpoints++});
 const url=profile.baseUrl+'webservice/WebServiceImportacionCarpetas.asmx/CorregirNombreArchivo',options={data:{solicitud:f.request}};
 await assert.rejects(loss.session.context.request.post(url,options),/DELIVERY_SUPPRESSED/);
 await assert.rejects(loss.session.context.request.post(url,options),/ALREADY_CONSUMED/);
 await loss.session.context.request.post(profile.baseUrl+'Consulta',{});assert.equal(posts,2);assert.equal(checkpoints,1);
});

async function fullWindow(failOperation){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const {runSingleFileWindow}=require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs');
 const f=fixture(),bytes=Buffer.from('%PDF-synthetic'),windowId='a'.repeat(32),calls=[],counts={plans:'0',lots:'0',roots:'0',documents:'0'};
 const p={...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json'),'utf8')),mode:'LOTE',rootNames:['DOC130-'+windowId.slice(0,12)+'-race','not-used']};
 const manifest={version:2,issueKey:'DOC-130',windowId,actorRef:'141',ambitoRef:'2',originalName:'original.pdf',correctedName:'a.pdf',raceNames:['b.pdf','c.pdf'],lostAckName:'d.pdf',motivo:'Prueba controlada',dllSha256:'b'.repeat(64)};
 const grant={environment:true,account:true,select:true,effects:true,discardable:true,nameWindow:windowId,nameExtendedWindow:windowId};
 let saved=false;const original={archivo_id:'30',bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length),contenido_hash:crypto.createHash('sha256').update(bytes).digest('hex')};
 const select={snapshotNombre:async()=>({...f.snapshot(),original}),snapshot:async()=>({attempts:saved?[{fase:'ALMACENAR',archivo_id:'30',estado:'CONFIRMADO'}]:[]}),verifyKnownDocument:async(_view,_root,result,_expected,name)=>{assert.deepEqual(result,{DocumentoId:'71',InventarioId:'81'});assert.equal(name,'d.pdf');calls.push('VERIFY_IDS');}};
 const makeAuth=()=>({page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{
  const operation=url.endsWith('/CorregirNombreArchivo')?'CorregirNombreArchivo':'ConsultarCorreccionNombre';
  try{const result=await f.execute(operation,options.data.solicitud);return {status:()=>200,json:async()=>({ok:true,datos:result}),dispose:async()=>{}};}
  catch(error){return {status:()=>error.httpStatus,json:async()=>({ok:false,codigo:error.serverCode})};}
 }}}});
 const factory=(auth,profile,authorization)=>{
  const client=shared.createDriver(auth,profile,authorization);
  return {...client,pages:async(_lot,type)=>[{idCliente:type==='RAICES'?'r1':'a1',recursoId:type==='RAICES'?'31':'30',revision:3}],receive:async()=>calls.push('RECEIVE'),reopen:async()=>calls.push('REOPEN'),request:async(operation,payload)=>{
   if(['ConsultarCorreccionNombre','CorregirNombreArchivo'].includes(operation))return client.request(operation,payload);
   calls.push(operation==='AvanzarLote'?payload.fase:operation);if(failOperation&&failOperation===payload.fase)throw Error('DOC111_EXPECTED_TEST_STOP');
   if(operation==='AbrirImportacion')return {nivelRef:p.nivelRef};
   if(operation==='PrepararPlan'){counts.plans='1';return {planId:'11',revision:1,planHash:'synthetic',snapshot:{VersionId:p.versionId,Configuracion:{ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:p.mode}},resultado:{PuedeConfirmar:true,UnidadesElegibles:['r1']}};}
   if(operation==='ConfirmarPlan'){counts.lots='1';return {loteId:'20'};}
   if(payload.fase==='CREAR_EXPEDIENTE'){counts.roots='1';return {estado:'CONFIRMADO',expedienteId:'51',relacionNivelId:'61'};}
   if(payload.fase==='MATERIALIZAR_VALORES')return {estado:'CONFIRMADO'};
   assert.equal(payload.fase,'ALMACENAR');assert.equal(f.history.length,3);saved=true;counts.documents='1';return {estado:'CONFIRMADO',loteId:'20',archivoId:'30',documentoId:'71',inventarioId:'81'};
  }};
 };
 const controls=[];
 const options={auth:makeAuth(),peerAuth:makeAuth(),profile:p,bytes,manifest,authorization:grant,query:async()=>{throw Error('NO_REAL_SQL');},onControl:info=>controls.push(info),factories:{createDriver:factory,createSelectControls:()=>select,createPlanControls:()=>({snapshot:async()=>({...counts}),verifyPlan:async()=>{}})}};
 return {f,calls,counts,controls,options,run:()=>runSingleFileWindow(options)};
}
test('DOC130 N03 integrado: runner previo conserva un lote/documento y tres correcciones con cuatro POST',async()=>{
 const f=await fullWindow(),result=await f.run();assert.equal(result.corrections,3);assert.equal(result.concurrency,true);assert.equal(result.lostAck,true);assert.equal(result.recovery,false);assert.equal(result.otherAccount,false);
 assert.equal(f.f.calls.filter(c=>c.operation==='CorregirNombreArchivo').length,4);assert.equal(f.calls.filter(c=>c==='ALMACENAR').length,1);assert.equal(f.calls.at(-1),'VERIFY_IDS');assert.equal(f.controls.at(-1).status,'COMPLETE');
});
test('DOC130 N03 integrado: ventana o segunda sesión ausente se rechazan antes de efectos',async()=>{
 for(const field of ['nameExtendedWindow','peerAuth']){const f=await fullWindow();if(field==='peerAuth')delete f.options.peerAuth;else delete f.options.authorization[field];await assert.rejects(f.run(),/EXTENDED_AUTHORIZATION_REQUIRED/);assert.equal(f.calls.length,0);assert.equal(f.f.calls.length,0);}
});
test('DOC130 N03 integrado: fallo de almacenamiento conserva tres versiones y no reintenta',async()=>{
 const f=await fullWindow('ALMACENAR');await assert.rejects(f.run(),/EXPECTED_TEST_STOP/);assert.equal(f.f.history.length,3);assert.equal(f.calls.filter(c=>c==='ALMACENAR').length,1);assert.equal(f.calls.includes('VERIFY_IDS'),false);assert.equal(f.controls.at(-1).status,'COMPLETE');
});
