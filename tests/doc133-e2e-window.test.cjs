'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const prepared=require('../tools/e2e/tests/support/doc133-preparado.cjs');
const cli=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const profile={...require('../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json'),pdfFixture:'deliberately-absent.pdf',nivelRef:'7',mode:'EXPEDIENTE'};
const manifest={version:1,issueKey:'DOC-133',kind:'EXISTING_PREPARED',windowId:'a'.repeat(32),action:'CLOSE',actorRef:'141',ambitoRef:'2',nivelRef:'7',loteId:'76',raizId:'99',archivoId:'10213',intentoId:'20163',revisionLoteEsperada:8,revisionArchivoEsperada:4,dllSha256:'b'.repeat(64),maximumPages:30};
const grant=(m=manifest)=>({environment:true,account:true,select:true,effects:m.action==='CLOSE',discardable:false,existingPrepared:m.windowId,preparedWindow:m});
const request={loteId:'76',intentoId:'20163',revisionLoteEsperada:8,revisionArchivoEsperada:4};
const ack={loteId:'76',intentoId:'20163',fase:'ALMACENAR',estado:'RECHAZADO',codigo:'EJECUCION_CERRADA_SIN_INVOCACION',resuelta:true,repeticion:false,cierreSinInvocacion:true,documentoConfirmado:false,expedienteId:'200',relacionNivelId:'201',gabineteId:'10',documentoId:null,inventarioId:null};

test('EXISTING_PREPARED binds the application DLL instead of a tools/bin path before authentication',()=>{
 const host=require('../tools/e2e/tests/support/doc133-preparado-host.cjs'),active=path.resolve(__dirname,'../bin/GestionDocumental-Docuarchi.net.dll'),bytes=Buffer.from('synthetic-application-dll'),sha=require('node:crypto').createHash('sha256').update(bytes).digest('hex'),readFile=file=>{assert.equal(file,active);return bytes;};
 assert.doesNotThrow(()=>host.assertRuntime({...manifest,dllSha256:sha},{readFile}));assert.throws(()=>host.assertRuntime({...manifest,dllSha256:'0'.repeat(64)},{readFile}),/RUNTIME_CHANGED/);
});
test('EXISTING_PREPARED uses exact IDs without a discardable grant and permits one closure',async()=>{
 let calls=0;const auth={page:{locator:()=>({getAttribute:async()=> 'synthetic-csrf'})},context:{request:{post:async()=>{calls++;return{status:()=>200,json:async()=>({ok:true,codigo:ack.codigo,datos:ack})};}}}};
 const d=shared.createDriver(auth,profile,grant());await d.refreshToken();
 for(const [operation,payload] of [['PrepararPlan',{}],['AvanzarLote',{loteId:'76',fase:'ALMACENAR',recursoId:'10213'}],['RecuperarDocumentoV2',{...request,intentoId:'20164'}],['ConsultarLote',{loteId:'77'}]])await assert.rejects(d.request(operation,payload),/PREPARED_SCOPE_REQUIRED/);
 await assert.rejects(d.receive('76',{recursoId:'10213'},Buffer.from('synthetic')),/READONLY_OPERATION_REQUIRED/);assert.equal(calls,0);
 assert.equal((await d.request('RecuperarDocumentoV2',request)).cierreSinInvocacion,true);assert.equal(calls,1);
 await assert.rejects(d.request('RecuperarDocumentoV2',request),/PREPARED_COMMAND_BUDGET/);assert.equal(calls,1);
});
test('EXISTING_PREPARED rejects inherited producer grants and retains old driver authorization',()=>{
 for(const patch of [{discardable:true},{existingPrepared:'c'.repeat(32)},{effects:false},{nameCorrection:{}},{select:false}])assert.throws(()=>shared.createDriver({},profile,{...grant(),...patch}),/PREPARED_/);
 assert.throws(()=>shared.createDriver({},profile,{environment:true,account:true,select:true,effects:true,discardable:false}),/AUTHORIZATION_REQUIRED/);
 const m={...manifest,action:'INSPECT'};const d=shared.createDriver({},profile,grant(m),{readOnly:true});return assert.rejects(d.request('RecuperarDocumentoV2',request),/PREPARED_SCOPE_REQUIRED/);
});
test('a consumed prepared window cannot be acquired for another execution',async()=>{
 const dir=fs.mkdtempSync(path.resolve(__dirname,'../.tmp/doc133-leases-'));
 const store=require('../tools/e2e/scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore({root:dir});
 await prepared.consumeWindow(manifest,profile,store);await assert.rejects(prepared.consumeWindow(manifest,profile,store),/E2E_RESOURCE_CONSUMED/);
});
test('CLI check for an existing resource needs no fixture, credentials, console or network',async()=>{
 const root=path.resolve(__dirname,'../.tmp');fs.mkdirSync(root,{recursive:true});const dir=fs.mkdtempSync(path.join(root,'doc133-check-'));
 const p=path.join(dir,'profile.json'),m=path.join(dir,'window.json');fs.writeFileSync(p,JSON.stringify(profile));fs.writeFileSync(m,JSON.stringify(manifest));
 const fail=()=>assert.fail('check requested private input');await cli.main(['--profile',p,'--scenario','EXPEDIENTE','--prepared-recovery-window',m,'--check'],{requireInteractiveConsole:fail,collectConfirmation:fail,collectValue:fail,runChild:fail});
 for(const extra of ['--listing-profile','--name-profile','--resume-lot','--verify-lot','--diagnostic-profile'])assert.throws(()=>cli.parseArgs(['--profile',p,'--scenario','EXPEDIENTE','--prepared-recovery-window',m,extra,'1']),/PREPARED_AMBIGUOUS_WINDOW/);
 assert.throws(()=>prepared.validateWindow({...manifest,revisionArchivoEsperada:0},profile));assert.throws(()=>prepared.validateWindow({...manifest,password:'private'},profile));
});
function controlsFixture(m=manifest,large=false){
 const identity={OrigenLogico:'RA',NivelRef:'7',ExpedienteId:'200',RelacionNivelId:'201'};
 const state={lot:{lote_id:76,plan_id:3,solicitante_ref:141,ambito_ref:2,nivel_ref:7,config_doc:JSON.stringify({Configuracion:{GabineteId:10,OrigenGabinete:'DA'}}),contexto_doc:'{}',estado:'EN_CURSO',revision:8,detencion_solicitada:1},root:{raiz_id:99,identidad_expediente_doc:JSON.stringify(identity)},file:{archivo_id:10213,estado_efecto:'EN_CURSO',estado_recepcion:'RECIBIDO',intento_activo_id:20163,revision:4,resultado_doc:null},attempt:{intento_id:20163,estado:'EN_CURSO',fase:'ALMACENAR',fin_utc:null},journal:[{evento_id:1,accion:'RESERVAR_INTENTO'},{evento_id:2,accion:'ALMACENAMIENTO_PREPARADO_V2'}]};
 const tables={ra_integracion_archivo:Array.from({length:large?1102:2},(_,i)=>({archivo_id:i+1,privateValue:'synthetic-preserve'})),ra_integracion_intento:[{intento_id:1,estado:'CONFIRMADO'}],ra_integracion_evento:[{evento_id:1,accion:'RESERVAR_INTENTO'}],synthetic_cabinet:[{ID:1,indexValue:'preserve'},{ID:2,indexValue:'preserve'}],registro_producion_documental:[{ID_REGISTRO_PRODUCION_DOCUMENTAL:1}],ra_cert_indice_expediente:[{id_indice:1}]};
 const seen=[];const query=async(origin,sql,args)=>{
  seen.push({origin,sql,args});assert.match(sql,/^SELECT\b/);assert.doesNotMatch(sql,/;|FOR UPDATE/);
  if(sql.startsWith('SELECT lote_id,'))return [structuredClone(state.lot)];
  if(sql.startsWith('SELECT * FROM ra_integracion_raiz'))return [structuredClone(state.root)];
  if(sql.startsWith('SELECT * FROM ra_integracion_archivo'))return [structuredClone(state.file)];
  if(sql.startsWith('SELECT * FROM ra_integracion_intento'))return [structuredClone(state.attempt)];
  if(sql.startsWith('SELECT evento_id,accion'))return structuredClone(state.journal);
  if(sql.startsWith('SELECT intento_id,evidencia_doc'))return [{intento_id:1,fin_utc:'synthetic-date',evidencia_doc:JSON.stringify({Codigo:'EXPEDIENTE_CONFIRMADO',Expediente:identity,Creacion:{IntentoId:'1'}})}];
  if(sql.startsWith('SELECT NOMBRE FROM'))return [{NOMBRE:'synthetic_cabinet'}];
  if(sql.includes('information_schema.STATISTICS'))return [{COLUMN_NAME:'id_indice'}];
  if(sql.startsWith('SELECT (SELECT COUNT(*)')){assert.match(sql,/ra_integracion_plan WHERE usuario_ref=/);return [{planes:1,lotes:1,expedientes:1}];}
  const matched=/SELECT \* FROM `([^`]+)`.* AND `([^`]+)`>\?/.exec(sql);assert.ok(matched,'Unexpected SELECT');const limit=(m.version===3?m.historyPageRows:100)+1;assert.ok(sql.endsWith('LIMIT '+limit));
  return tables[matched[1]].filter(r=>BigInt(r[matched[2]])>BigInt(args.at(-1))).slice(0,limit).map(r=>structuredClone(r));
 };
 return {controls:prepared.createControls(query,m,profile),state,tables,seen};
}
test('focal controls paginate over 1000 rows and fail on an exhausted explicit budget',async()=>{
 const f=controlsFixture(manifest,true);const s=await f.controls.snapshot();assert.equal(s.pages,17);assert.equal(f.seen.filter(q=>q.sql.includes('FROM `ra_integracion_archivo`')).length,12);assert.match(s.protectedHash,/^[a-f0-9]{64}$/);
 await assert.rejects(controlsFixture({...manifest,maximumPages:1},true).controls.snapshot(),/HISTORY_BUDGET/);
});
test('explicit version3 closes with full protection over large history without widening version1 or focal INSPECT',async()=>{
 const m={...manifest,version:3,maximumPages:80,historyPageRows:500};assert.doesNotThrow(()=>prepared.validateWindow(m,profile));
 for(const patch of [{version:1},{version:2},{action:'INSPECT'},{maximumPages:81},{historyPageRows:1000},{inspectionMode:'FOCAL'}])assert.throws(()=>prepared.validateWindow({...m,...patch},profile),/WINDOW_INVALID/);
 const f=controlsFixture(m,true);f.state.root.estado='INCIERTO';f.tables.ra_integracion_evento=Array.from({length:6001},(_,i)=>({evento_id:i+1,accion:'SYNTHETIC_PROTECTED_EVENT'}));
 const d=driverFixture(f,m),result=await prepared.runWindow({...d,controls:f.controls,manifest:m,profile,authorization:grant(m)});
 assert.deepEqual(d.calls,['ConsultarRecuperacionDocumentoV2','RecuperarDocumentoV2']);assert.equal(result.siblingsUnchanged,true);assert.equal(result.closures,1);assert.equal(result.newDocuments,0);
 assert.equal(f.seen.filter(q=>q.sql.includes('FROM `ra_integracion_evento`')).length,26);assert.ok(f.seen.length<=178);assert.deepEqual(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify(result),m),result);
 assert.equal(result.postflight.estadoRaiz,'INCIERTO');assert.equal(result.postflight.revisionArchivo,5);assert.equal(result.postflight.pausa,true);
 assert.equal(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify({...result,postflight:{...result.postflight,pausa:false}}),m),null);
 const old=controlsFixture(manifest,true);old.tables.ra_integracion_evento=f.tables.ra_integracion_evento;await assert.rejects(old.controls.snapshot(),/HISTORY_BUDGET/);
 const exhausted=controlsFixture({...m,maximumPages:1},true);await assert.rejects(exhausted.controls.snapshot(),/HISTORY_BUDGET/);
 const unpaused=controlsFixture(m);unpaused.state.lot.detencion_solicitada=0;await assert.rejects(prepared.runWindow({driver:{request:()=>assert.fail('Unpaused closure sent')},controls:unpaused.controls,manifest:m,profile,authorization:grant(m)}),/PAUSE_REQUIRED/);
});
test('version3 detects a change late in protected history and never sends another closure',async()=>{
 const m={...manifest,version:3,maximumPages:80,historyPageRows:500},f=controlsFixture(m),d=driverFixture(f,m),original=d.driver.request;
 f.tables.ra_integracion_evento=Array.from({length:6001},(_,i)=>({evento_id:i+1,accion:'SYNTHETIC_PROTECTED_EVENT'}));
 d.driver.request=async(...args)=>{const response=await original(...args);if(args[0]==='RecuperarDocumentoV2')f.tables.ra_integracion_evento[5500].accion='CHANGED';return response;};
 await assert.rejects(prepared.runWindow({...d,controls:f.controls,manifest:m,profile,authorization:grant(m)}),/SIBLING_OR_BUSINESS_CHANGED/);assert.equal(d.calls.filter(v=>v==='RecuperarDocumentoV2').length,1);
});
function driverFixture(f,m=manifest,{changeSibling=false,ambiguous=false}={}){
 const calls=[];const driver={request:async(op,req)=>{calls.push(op);assert.deepEqual(req,request);
  if(op==='ConsultarRecuperacionDocumentoV2')return {loteId:m.loteId,raizId:m.raizId,archivoId:m.archivoId,intentoId:m.intentoId,revisionLote:8,revisionArchivo:4,cierreDisponible:true,creacionConfirmada:true,faseObservada:'PREPARADO',motivo:'PREPARADO_CANDIDATO'};
  assert.equal(op,'RecuperarDocumentoV2');if(ambiguous)throw Error('synthetic-lost-response');f.state.attempt.estado='RECHAZADO';f.state.attempt.fin_utc='synthetic-date';f.state.file.estado_efecto='NO_INICIADO';f.state.file.intento_activo_id=null;f.state.file.revision++;f.state.lot.revision++;
  f.state.journal.push({evento_id:3,accion:'RECUPERAR_PREPARADO_V1',codigo:'EJECUCION_CERRADA_SIN_INVOCACION'});if(changeSibling)f.tables.synthetic_cabinet[1].indexValue='unexpected';return ack;
 }};return {driver,calls};
}
test('closure window preserves existing documents, siblings and pause without resuming or storing',async()=>{
 const f=controlsFixture(),d=driverFixture(f);const result=await prepared.runWindow({...d,controls:f.controls,manifest,profile,authorization:grant()});
 assert.deepEqual(d.calls,['ConsultarRecuperacionDocumentoV2','RecuperarDocumentoV2']);assert.equal(result.siblingsUnchanged,true);assert.equal(result.newDocuments,0);assert.equal(result.pausePreserved,true);
 assert.deepEqual(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify(result),manifest),result);assert.equal(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify({...result,newDocuments:1}),manifest),null);
});
test('sibling changes and ambiguous closure stop without another mutation',async()=>{
 for(const options of [{changeSibling:true},{ambiguous:true}]){const f=controlsFixture(),d=driverFixture(f,manifest,options);await assert.rejects(prepared.runWindow({...d,controls:f.controls,manifest,profile,authorization:grant()}),options.ambiguous?/lost-response/:/SIBLING_OR_BUSINESS_CHANGED/);assert.equal(d.calls.filter(x=>x==='RecuperarDocumentoV2').length,1);}
});
test('inspection window only queries and keeps all observed state unchanged',async()=>{
 const m={...manifest,action:'INSPECT'},f=controlsFixture(m),d=driverFixture(f,m);const result=await prepared.runWindow({...d,controls:f.controls,manifest:m,profile,authorization:grant(m)});assert.deepEqual(d.calls,['ConsultarRecuperacionDocumentoV2']);assert.equal(result.closures,0);
 assert.equal(result.eligibility.motivo,'PREPARADO_CANDIDATO');assert.equal(result.eligibility.cierreDisponible,true);
 assert.deepEqual(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify({...result,privateText:'synthetic-private'}),m),result);
 assert.deepEqual(prepared.safeResult('\x1b[32m  DOC111_PREPARED_RESULT='+JSON.stringify(result)+'  \x1b[0m',m),result);
 assert.equal(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify({...result,eligibility:undefined}),m),null);
});

test('inspection preserves a valid negative decision without attempting closure',async()=>{
 const m={...manifest,action:'INSPECT'},f=controlsFixture(m),d=driverFixture(f,m),original=d.driver.request;
 d.driver.request=async(...args)=>({...await original(...args),cierreDisponible:false,faseObservada:'AUTORIZADO',motivo:'INVOCACION_AUTORIZADA_SIN_RETORNO'});
 const result=await prepared.runWindow({...d,controls:f.controls,manifest:m,profile,authorization:grant(m)});
 assert.deepEqual(d.calls,['ConsultarRecuperacionDocumentoV2']);assert.equal(result.eligibility.cierreDisponible,false);assert.equal(result.eligibility.motivo,'INVOCACION_AUTORIZADA_SIN_RETORNO');
 assert.deepEqual(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify(result),m),result);
 for(const patch of [{privateText:'synthetic-private'},{motivo:'synthetic-private'},{creacionConfirmada:'true'},{raizId:'100'},{revisionArchivo:5},{motivo:'PREPARADO_CANDIDATO'},{motivo:'INTENTO_CERRADO'},{cierreDisponible:true}])assert.equal(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify({...result,eligibility:{...result.eligibility,...patch}}),m),null);
});

test('malformed eligibility stops before closure even when availability is true',async()=>{
 for(const patch of [{motivo:'unexpected'},{creacionConfirmada:false},{faseObservada:'AUTORIZADO'},{privateText:'synthetic-private'},{revisionLote:9}]){
  const f=controlsFixture(),d=driverFixture(f),original=d.driver.request;d.driver.request=async(...args)=>({...await original(...args),...patch});
  await assert.rejects(prepared.runWindow({...d,controls:f.controls,manifest,profile,authorization:grant()}),/QUERY_INVALID/);assert.deepEqual(d.calls,['ConsultarRecuperacionDocumentoV2']);
 }
});
test('a fresh inspection window can read an already closed attempt without another closure',async()=>{
 const m={...manifest,action:'INSPECT'},f=controlsFixture(m);f.state.attempt.estado='RECHAZADO';f.state.attempt.fin_utc='synthetic-date';f.state.file.estado_efecto='NO_INICIADO';f.state.file.intento_activo_id=null;
 const d=driverFixture(f,m);d.driver.request=async()=>{d.calls.push('ConsultarRecuperacionDocumentoV2');return {loteId:m.loteId,raizId:m.raizId,archivoId:m.archivoId,intentoId:m.intentoId,revisionLote:8,revisionArchivo:4,cierreDisponible:false,creacionConfirmada:true,faseObservada:'RESULTADO',motivo:'INTENTO_CERRADO'};};
 assert.equal((await prepared.runWindow({...d,controls:f.controls,manifest:m,profile,authorization:grant(m)})).closures,0);assert.equal(d.calls.length,1);
});
