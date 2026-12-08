'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const continuation=require('../tools/e2e/tests/support/doc133-laboratory-continuation.cjs'),{scopeFor}=require('../tools/e2e/tests/support/doc133-laboratory-host.cjs');
const clone=x=>JSON.parse(JSON.stringify(x));
const fixture={planId:'135',lotId:'77',files:['10589','10590'],expedientId:'718',relationId:'1142',rootId:'100'};
const owner={version:1,windowId:'a'.repeat(32),fixtureRunId:'b'.repeat(32),runtimeRoot:'BOUND_OWNER_ROOT',siteName:'OWN_SITE',poolName:'OWN_POOL',baseUrl:'http://localhost:8134/GestionDocumental-Docuarchi.net/',binding:'127.0.0.1:8134:localhost',actorRef:'141',ambitoRef:'2'};
const manifest={...owner,version:2,windowId:'c'.repeat(32),runtimeWindowId:owner.windowId,continuation:fixture,maximumPlans:0,maximumLots:0,maximumExpedients:0,maximumDocuments:1};
const stopped={status:'STOPPED',windowId:owner.windowId,stage:'PREPARING_FIRST_ATTEMPT',code:'DOC133_LAB_NATIVE_PREPARE_STOPPED',runtimeRestored:true},error={step:'PREPARE',type:'ArgumentException'};
test('DOC133 continuation binds the original disposable fixture and zero producers to a distinct window',()=>{
 assert.equal(continuation.validate(manifest,owner,fixture,stopped,error),fixture);
 for(const change of [m=>m.windowId=owner.windowId,m=>m.runtimeWindowId='d'.repeat(32),m=>m.continuation.files.reverse(),m=>m.continuation.lotId='76',m=>m.maximumPlans=1,m=>m.maximumDocuments=2,m=>m.runtimeRoot='ANOTHER_SITE',m=>m.continuation.extra=true]){
  const candidate=clone(manifest);change(candidate);assert.throws(()=>continuation.validate(candidate,owner,fixture,stopped,error));
 }
 assert.throws(()=>continuation.validate(manifest,owner,fixture,{...stopped,runtimeRestored:false},error));
 assert.throws(()=>continuation.validate(manifest,owner,fixture,stopped,{...error,type:'MySqlException'}));
});
function view(){return{lot:{lote_id:'77',plan_id:'135',detencion_solicitada:0,estado:'EN_CURSO',contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'}),config_doc:JSON.stringify({PerfilId:'24',VersionId:'38'})},roots:[{raiz_id:'100',identidad_expediente_doc:JSON.stringify({ExpedienteId:'718',RelacionNivelId:'1142'})}],files:[{archivo_id:'10589',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null,valores_efectivos_doc:'[]'},{archivo_id:'10590',estado_efecto:'COMPLETADO',resultado_doc:JSON.stringify({DocumentoId:'99',InventarioId:'100'})}],attempts:[{archivo_id:'10590',fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'2026-12-07'}]};}
test('DOC133 continuation requires a pending selected file, populated sibling and current original context before effects',()=>{
 assert.equal(continuation.assertView(manifest,view()),fixture);
 for(const change of [v=>v.lot.detencion_solicitada=1,v=>v.lot.plan_id='134',v=>v.files[0].intento_activo_id='20163',v=>v.attempts.push({archivo_id:'10589',fase:'ALMACENAR'}),v=>v.files[1].estado_efecto='INCIERTO',v=>v.roots[0].identidad_expediente_doc=JSON.stringify({ExpedienteId:'719',RelacionNivelId:'1142'}),v=>v.lot.contexto_doc=JSON.stringify({UsuarioRef:'142',AmbitoRef:'2',NivelRef:'7'}),v=>v.files.push({...v.files[0],archivo_id:'10591'})]){const candidate=view();change(candidate);assert.throws(()=>continuation.assertView(manifest,candidate));}
});
test('DOC133 native scopes keep execution identity distinct from the physical staging owner',()=>{
 const current=scopeFor(manifest,fixture);assert.equal(current.Version,2);assert.equal(current.WindowId,manifest.windowId);assert.equal(current.RuntimeWindowId,owner.windowId);assert.equal(current.RuntimeRoot,owner.runtimeRoot);assert.equal(current.ArchivoId,'10589');
 const original=scopeFor(owner,fixture);assert.equal(original.Version,1);assert.equal(Object.hasOwn(original,'RuntimeWindowId'),false);
});
test('DOC133 E2E-only continuation requires the real prior integration PASS and exact acknowledged stop',()=>{
 const source=clone(manifest),current={...clone(manifest),windowId:'d'.repeat(32),integrationProof:{sourceWindowId:source.windowId,intentoId:'20168'}};
 const proof={status:'PASS',windowId:source.windowId,loteId:'77',archivoId:'10589',intentoId:'20168',rollbackPoints:5,concurrentWriteWinners:1,writerCalls:0,newDocuments:0,newReceipts:0,pausePreserved:true,siblingPreserved:true,originalPreserved:true,durableHistoryVerified:true};
 const result={status:'STOPPED',windowId:source.windowId,stage:'PREPARING_HTTP_CLOSURE',operation:'ReanudarLote',httpStatus:403,serverCode:'SOLICITUD_NO_VERIFICADA',runtimeRestored:true,integration:clone(proof)};
 assert.deepEqual(continuation.validateIntegration(current,source,result,proof),proof);
 for(const alter of [p=>p.rollbackPoints=4,p=>p.concurrentWriteWinners=2,p=>p.writerCalls=1,p=>p.siblingPreserved=false,p=>p.intentoId='20169']){const candidate=clone(proof);alter(candidate);assert.throws(()=>continuation.validateIntegration(current,source,{...result,integration:candidate},candidate));}
 assert.throws(()=>continuation.validateIntegration(current,source,{...result,httpStatus:500},proof));
 assert.throws(()=>continuation.validateIntegration(current,{...source,runtimeRoot:'ANOTHER_ROOT'},result,proof));
});
test('DOC133 E2E-only continuation accepts only the paused durable negative closure and no subsequent attempt',()=>{
 const m={...manifest,integrationProof:{sourceWindowId:'e'.repeat(32),intentoId:'20168'}},current=view();current.lot.detencion_solicitada=1;current.lot.estado='DETENIDO';current.attempts.push({archivo_id:'10589',fase:'ALMACENAR',intento_id:'20168',estado:'RECHAZADO',fin_utc:'2026-12-08'});current.events=[{intento_id:'20168',accion:'RECUPERAR_PREPARADO_V1',codigo:'EJECUCION_CERRADA_SIN_INVOCACION'}];
 assert.equal(continuation.assertView(m,current),fixture);
 for(const alter of [v=>v.attempts.push({archivo_id:'10589',fase:'ALMACENAR',intento_id:'20169'}),v=>v.events[0].accion='CONSOLIDAR_ESTADO',v=>v.attempts[1].estado='EN_CURSO',v=>v.lot.detencion_solicitada=0]){const candidate=clone(current);alter(candidate);assert.throws(()=>continuation.assertView(m,candidate));}
});
test('DOC133 already-prepared continuation binds the exact pre-restart preparation and qualified stop',()=>{
 const source={...manifest,integrationProof:{sourceWindowId:'d'.repeat(32),intentoId:'20168'}},m={...source,windowId:'e'.repeat(32),preparedProof:{sourceWindowId:source.windowId,intentoId:'20169'}};
 const prepared={status:'PREPARED_PAUSED',writerCalls:0,scope:{Version:2,WindowId:source.windowId,RuntimeWindowId:source.runtimeWindowId,RuntimeRoot:source.runtimeRoot,FixtureRunId:source.fixtureRunId,LoteId:'77',RaizId:'100',ArchivoId:'10589',IntentoId:'20169',RevisionLote:24,RevisionArchivo:7}};
 const result={status:'STOPPED',windowId:source.windowId,stage:'UI_QUALIFICATION',runtimeRestored:true,budget:{sessions:2},integrationExecutedHere:false,integrationSourceWindowId:source.integrationProof.sourceWindowId};
 assert.equal(continuation.validatePrepared(m,source,result,prepared),prepared.scope);
 for(const alter of [x=>x.writerCalls=1,x=>x.scope.IntentoId='20170',x=>x.scope.RuntimeRoot='OTHER_ROOT',x=>x.scope.ArchivoId='10590']){const candidate=clone(prepared);alter(candidate);assert.throws(()=>continuation.validatePrepared(m,source,result,candidate));}
 assert.throws(()=>continuation.validatePrepared(m,source,{...result,stage:'UI_STORE_SELECTED'},prepared));
});
test('DOC133 active existing preparation requires only its exact open attempt and the prior durable closure',()=>{
 const m={...manifest,integrationProof:{sourceWindowId:'d'.repeat(32),intentoId:'20168'},preparedProof:{sourceWindowId:'e'.repeat(32),intentoId:'20169'}},current=view();current.lot.detencion_solicitada=1;current.lot.estado='DETENIENDO';current.files[0].estado_efecto='EN_CURSO';current.files[0].intento_activo_id='20169';current.attempts.push({archivo_id:'10589',fase:'ALMACENAR',intento_id:'20168',estado:'RECHAZADO',fin_utc:'2026-12-08'},{archivo_id:'10589',fase:'ALMACENAR',intento_id:'20169',estado:'EN_CURSO',fin_utc:null});current.events=[{intento_id:'20168',accion:'RECUPERAR_PREPARADO_V1',codigo:'EJECUCION_CERRADA_SIN_INVOCACION'}];
 assert.equal(continuation.assertView(m,current),fixture);
 for(const alter of [v=>v.files[0].intento_activo_id='20170',v=>v.attempts[2].estado='CONFIRMADO',v=>v.attempts.push({archivo_id:'10589',fase:'ALMACENAR',intento_id:'20170'}),v=>v.files[0].estado_efecto='COMPLETADO']){const candidate=clone(current);alter(candidate);assert.throws(()=>continuation.assertView(m,candidate));}
});
test('DOC133 storage-only continuation binds the exact acknowledged close/resume window and no other stop',()=>{
 const source={...manifest,integrationProof:{sourceWindowId:'d'.repeat(32),intentoId:'20168'},preparedProof:{sourceWindowId:'e'.repeat(32),intentoId:'20169'}},m={...source,windowId:'f'.repeat(32),selectedStorageProof:{sourceWindowId:source.windowId,intentoId:'20169'}};
 const result={status:'STOPPED',windowId:source.windowId,stage:'UI_RESUME_SELECTED',code:'DOC133_LAB_RESUME_STORED_AUTOMATICALLY',runtimeRestored:true,budget:{sessions:1},integrationExecutedHere:false,preparationExecutedHere:false,integrationSourceWindowId:source.integrationProof.sourceWindowId,preparationSourceWindowId:source.preparedProof.sourceWindowId,restartSourceWindowId:source.preparedProof.sourceWindowId};
 assert.equal(continuation.validateStorage(m,source,result),m.selectedStorageProof);
 for(const change of [{stage:'UI_STORE_SELECTED'},{runtimeRestored:false},{preparationExecutedHere:true},{code:'OTHER'}])assert.throws(()=>continuation.validateStorage(m,source,{...result,...change}));
 assert.throws(()=>continuation.validateStorage(m,{...source,preparedProof:{...source.preparedProof,intentoId:'20170'}},result));
});
test('DOC133 resumed storage-only fixture requires both durable negative closures and no new attempt or stored result',()=>{
 const m={...manifest,integrationProof:{sourceWindowId:'d'.repeat(32),intentoId:'20168'},preparedProof:{sourceWindowId:'e'.repeat(32),intentoId:'20169'},selectedStorageProof:{sourceWindowId:'f'.repeat(32),intentoId:'20169'}},current=view();
 current.attempts.push(...['20168','20169'].map(id=>({archivo_id:'10589',fase:'ALMACENAR',intento_id:id,estado:'RECHAZADO',fin_utc:'2026-12-08'})));current.events=['20168','20169'].map(id=>({intento_id:id,accion:'RECUPERAR_PREPARADO_V1',codigo:'EJECUCION_CERRADA_SIN_INVOCACION'}));
 assert.equal(continuation.assertView(m,current),fixture);
 for(const alter of [v=>v.lot.detencion_solicitada=1,v=>v.files[0].intento_activo_id='20170',v=>v.files[0].resultado_doc='{}',v=>v.events.pop(),v=>v.attempts.push({archivo_id:'10589',fase:'ALMACENAR',intento_id:'20170'}),v=>v.attempts[2].estado='EN_CURSO']){const candidate=clone(current);alter(candidate);assert.throws(()=>continuation.assertView(m,candidate));}
});
