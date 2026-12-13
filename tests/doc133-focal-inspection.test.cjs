'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const prepared=require('../tools/e2e/tests/support/doc133-preparado.cjs');
const profile={...require('../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json'),nivelRef:'223'};
const manifest={version:2,issueKey:'DOC-133',kind:'EXISTING_PREPARED',windowId:'f'.repeat(32),action:'INSPECT',inspectionMode:'FOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'223',loteId:'76',raizId:'99',archivoId:'10213',intentoId:'20163',revisionLoteEsperada:5489,revisionArchivoEsperada:5,dllSha256:'b'.repeat(64),maximumPages:50};
const grant={environment:true,account:true,select:true,effects:false,discardable:false,existingPrepared:manifest.windowId,preparedWindow:manifest};
const candidate={loteId:'76',raizId:'99',archivoId:'10213',intentoId:'20163',revisionLote:5489,revisionArchivo:5,faseObservada:'PREPARADO',creacionConfirmada:true,cierreDisponible:true,motivo:'PREPARADO_CANDIDATO'};
function fixture(){
 const state={owner:'141',revision:5489,active:'20163',overflow:false,secret:'PRIVATE_SYNTHETIC',siblingState:'INCIERTO'},seen=[],identity={ExpedienteId:'717',RelacionNivelId:'1141'};
 const query=async(origin,sql,args)=>{
  seen.push(sql);assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.match(sql,/LIMIT (?:1|2|17|129)$/);assert.doesNotMatch(sql,/SELECT \*|FOR UPDATE|;|\b(?:UPDATE|INSERT|DELETE|CALL)\b/);
  if(sql.startsWith('SELECT lote_id'))return[{solicitante_ref:state.owner,ambito_ref:'2',nivel_ref:'223',contexto_doc:JSON.stringify({UsuarioRef:state.owner,AmbitoRef:'2',NivelRef:'223',Private:state.secret}),estado:'EN_CURSO',revision:state.revision,detencion_solicitada:1}];
  if(sql.startsWith('SELECT raiz_id,lote_id'))return[{raiz_id:'99',estado:'INCIERTO',revision:4,identidad_expediente_doc:JSON.stringify(identity)}];
  if(sql.startsWith('SELECT archivo_id,raiz_id'))return[{archivo_id:'10213',estado_recepcion:'RECIBIDO',estado_efecto:'EN_CURSO',revision:5,intento_activo_id:state.active}];
  if(sql.startsWith('SELECT intento_id,raiz_id,archivo_id,fase,estado,evidencia_doc'))return[{intento_id:'20163',estado:'EN_CURSO',evidencia_doc:JSON.stringify({Fase:'PREPARADO',Private:state.secret}),fin_utc:null}];
  if(sql.startsWith('SELECT evento_id,intento_id,accion,codigo,detalle_doc'))return[{evento_id:'130394',accion:'RESERVAR_INTENTO',codigo:'INTENTO_RESERVADO',detalle_doc:state.secret},{evento_id:'130395',accion:'INICIAR_ALMACENAMIENTO_V2',codigo:'ALMACENAMIENTO_PREPARADO_V2'}];
  if(sql.includes('ORDER BY evento_id DESC LIMIT 1'))return[{evento_id:'123447',accion:'CONSOLIDAR_ESTADO',detalle_doc:state.secret}];
  if(sql.includes("codigo='RAIZ_INCIERTO'"))return[{evento_id:'123447'}];
  if(sql.startsWith('SELECT intento_id,raiz_id,archivo_id,fase,estado FROM'))return state.overflow?Array.from({length:129},(_,i)=>({intento_id:String(19000+i),archivo_id:'9678',fase:'ALMACENAR',estado:'INCIERTO'})):[{intento_id:'19093',archivo_id:'9678',fase:'ALMACENAR',estado:state.siblingState},{intento_id:'20163',archivo_id:'10213',fase:'ALMACENAR',estado:'EN_CURSO'}];
  if(sql.startsWith('SELECT archivo_id,estado_recepcion'))return[{archivo_id:'9678',estado_recepcion:'RECIBIDO',estado_efecto:'INCIERTO',intento_activo_id:'19093'},{archivo_id:'10213',estado_recepcion:'RECIBIDO',estado_efecto:'EN_CURSO',intento_activo_id:'20163'}];
  if(sql.startsWith('SELECT raiz_id,estado'))return[{raiz_id:'99',estado:'INCIERTO'}];
  if(sql.startsWith('SELECT intento_id,evidencia_doc'))return[{intento_id:'18000',fin_utc:'synthetic-date',evidencia_doc:JSON.stringify({Codigo:'EXPEDIENTE_CONFIRMADO',Expediente:identity})}];
  assert.fail('Unexpected historical traversal');
 };return {state,seen,controls:prepared.createControls(query,manifest,profile)};
}
async function run(f,response=candidate,change=()=>{}){
 const calls=[],driver={request:async(op)=>{calls.push(op);assert.equal(op,'ConsultarRecuperacionDocumentoV2');change();return response;}};
 const result=await prepared.runWindow({driver,controls:f.controls,manifest,profile,authorization:grant});return{result,calls};
}
test('focal inspection is a closed new version and cannot authorize CLOSE or inherited effects',()=>{
 assert.doesNotThrow(()=>prepared.validateWindow(manifest,profile));
 for(const patch of [{version:1},{action:'CLOSE'},{inspectionMode:'ALL'},{extra:true}])assert.throws(()=>prepared.validateWindow({...manifest,...patch},profile),/WINDOW_INVALID/);
 assert.throws(()=>prepared.assertAuthorization({...grant,effects:true},profile),/AUTHORIZATION_REQUIRED/);
 assert.throws(()=>prepared.assertScope(grant,profile,'RecuperarDocumentoV2',{loteId:'76'}),/SCOPE_REQUIRED/);
 assert.throws(()=>prepared.assertScope(grant,profile,'ConsultarRecursosLote',{loteId:'76',tipo:'ARCHIVOS',pagina:1,tamanoPagina:100}),/SCOPE_REQUIRED/);
});
test('focal inspection uses 22 bounded SELECT regardless of closed history and preserves causes without certifying siblings',async()=>{
 const f=fixture(),{result:r,calls}=await run(f);assert.equal(f.seen.length,22);assert.deepEqual(calls,['ConsultarRecuperacionDocumentoV2']);
 assert.equal(r.focalStateUnchanged,true);assert.equal(r.siblingsVerified,false);assert.equal(r.protectedHistoryVerified,false);assert.equal(r.closures,0);
 assert.equal(r.evidence.rootCause.status,'UNKNOWN_LEGACY_OR_MISSING');assert.equal(r.evidence.rootCause.predatesCurrentJournal,true);assert.equal(r.evidence.unresolvedAttempts[0].id,'19093');
 assert.equal(JSON.stringify(r).includes('PRIVATE_SYNTHETIC'),false);assert.deepEqual(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify(r),manifest),r);
});
test('focal negative eligibility is retained without closure and nested private fields or false certification are rejected',async()=>{
 const {result:r}=await run(fixture(),{...candidate,cierreDisponible:false,motivo:'EVIDENCIA_INSUFICIENTE'});
 assert.equal(r.eligibility.cierreDisponible,false);assert.deepEqual(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify(r),manifest),r);
 for(const patch of [{siblingsVerified:true},{protectedHistoryVerified:true},{evidence:{...r.evidence,private:'PRIVATE_SYNTHETIC'}},{evidence:{...r.evidence,root:{...r.evidence.root,id:'100'}}}])assert.equal(prepared.safeResult('DOC111_PREPARED_RESULT='+JSON.stringify({...r,...patch}),manifest),null);
});
test('focal overflow stops before API instead of truncating or increasing the budget',async()=>{
 const f=fixture();f.state.overflow=true;await assert.rejects(run(f),/FOCAL_READ_LIMIT/);assert.equal(f.seen.length,11);
});
test('changed target references and revisions stop before eligibility',async()=>{
 for(const patch of [{owner:'142'},{revision:5490},{active:'20164'}]){const f=fixture();Object.assign(f.state,patch);await assert.rejects(run(f),/OWNER_CHANGED|TARGET_CHANGED|ACTIVE_ATTEMPT_NOT_LOADED/);}
});
test('a changed other cause or private target evidence fails the read comparison',async()=>{
 for(const patch of [{siblingState:'RESERVADO'},{secret:'CHANGED_PRIVATE_SYNTHETIC'}]){const f=fixture();await assert.rejects(run(f,candidate,()=>Object.assign(f.state,patch)),/READ_CHANGED_STATE/);assert.equal(f.seen.length,22);}
});
test('focal CLI check accepts the new closed manifest without fixtures or private input',async()=>{
 const fs=require('node:fs'),path=require('node:path'),cli=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
 const dir=fs.mkdtempSync(path.resolve(__dirname,'../.tmp/doc133-focal-check-')),p=path.join(dir,'profile.json'),m=path.join(dir,'window.json');
 fs.writeFileSync(p,JSON.stringify({...profile,pdfFixture:'absent-private.pdf'}));fs.writeFileSync(m,JSON.stringify(manifest));
 const fail=()=>assert.fail('Unexpected private console or real execution');await cli.main(['--profile',p,'--scenario','EXPEDIENTE','--prepared-recovery-window',m,'--check'],{requireInteractiveConsole:fail,collectValue:fail,collectConfirmation:fail,runChild:fail});
});
test('prepared control exposes bounded counters and a public failure code without private properties',()=>{
 const value={windowId:manifest.windowId,status:'STOPPED',code:'DOC111_PREPARED_FOCAL_READ_LIMIT',http:30,select:12,sessions:1},line=r=>'DOC111_PREPARED_CONTROL='+JSON.stringify(r);
 assert.deepEqual(prepared.safeControl(line({...value,private:'PRIVATE_SYNTHETIC'}),manifest),value);
 for(const patch of [{select:24},{sessions:2},{code:'private text'},{http:601},{windowId:'a'.repeat(32)}])assert.equal(prepared.safeControl(line({...value,...patch}),manifest),null);
 assert.deepEqual(prepared.safeControl(line({...value,status:'PASS',code:null,select:23}),manifest),{...value,status:'PASS',code:null,select:23});
});
test('focal CLI retains the sanitized result and counters and clears private child inputs',async()=>{
 const fs=require('node:fs'),path=require('node:path'),cli=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs'),{result}=await run(fixture());
 const dir=fs.mkdtempSync(path.resolve(__dirname,'../.tmp/doc133-focal-cli-')),p=path.join(dir,'profile.json'),m=path.join(dir,'window.json');
 fs.writeFileSync(p,JSON.stringify(profile));fs.writeFileSync(m,JSON.stringify(manifest));let environment,privateValues,childCalls=0;
 const control={windowId:manifest.windowId,status:'PASS',code:null,http:20,select:23,sessions:1};
 await cli.main(['--profile',p,'--scenario','EXPEDIENTE','--prepared-recovery-window',m],{
  requireInteractiveConsole:()=>{},collectConfirmation:async(v,k)=>{v[k]='true';},collectValue:async(v,k)=>{privateValues=v;v[k]='SYNTHETIC_PRIVATE_VALUE';},
  runChild:async(command,args,cwd,env,options)=>{childCalls++;environment=env;assert.equal(env.DOC111_AUTH_EFFECTS,'false');assert.equal(env.DOC111_AUTH_DISCARDABLE,'false');
   const raw='RAW_PRIVATE_TEXT\nDOC111_PREPARED_RESULT='+JSON.stringify(result)+'\nDOC111_PREPARED_CONTROL='+JSON.stringify(control)+'\n';
   const sanitized=options.redactOutput(raw);assert.doesNotMatch(sanitized,/RAW_PRIVATE_TEXT|SYNTHETIC_PRIVATE_VALUE/);assert.match(sanitized,/DOC111_PREPARED_RESULT=/);assert.match(sanitized,/DOC111_PREPARED_CONTROL=/);return{code:0};
  }
 });
 assert.equal(childCalls,1);assert.deepEqual(Object.keys(privateValues),[]);assert.equal(Object.keys(environment).some(k=>k.startsWith('DOC111_')),false);
});
