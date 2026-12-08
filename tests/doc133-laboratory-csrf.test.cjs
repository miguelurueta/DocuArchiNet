'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createInitializedDriver,prepareAfterVerifiedIntegration}=require('../tools/e2e/tests/support/doc133-laboratory-host.cjs');
const grant={environment:true,account:true,effects:true,discardable:true,select:true};
const profile={baseUrl:'http://localhost:8134/GestionDocumental-Docuarchi.net/',nivelRef:'7'};
function auth(token,observed){return{page:{locator:selector=>({getAttribute:async field=>{assert.equal(selector,'#doc111-importacion');assert.equal(field,'data-token');return token;}})},context:{request:{post:async(url,options)=>{observed.push({url,options});return{status:()=>200,json:async()=>({d:{ok:true,datos:{loteId:'77',revision:21}}})};}}}};}
test('DOC133 continuation sends current CSRF on its first resume without calling a producer',async()=>{
 const observed=[],driver=await createInitializedDriver(auth('fixture-csrf-session-one',observed),profile,grant);
 await driver.request('ReanudarLote',{loteId:'77',revisionEsperada:20});assert.equal(observed.length,1);assert.ok(observed[0].url.endsWith('/ReanudarLote'));assert.equal(observed[0].options.headers['X-Importacion-Carpetas-CSRF'],'fixture-csrf-session-one');
});
test('DOC133 initialization refuses a missing token before any HTTP mutation',async()=>{
 for(const token of [null,'']){const observed=[];await assert.rejects(createInitializedDriver(auth(token,observed),profile,grant),/TOKEN_UNAVAILABLE/);assert.equal(observed.length,0);}
});
test('DOC133 a fresh authenticated session obtains its own CSRF instead of reusing the pre-restart token',async()=>{
 const observed=[],before=await createInitializedDriver(auth('fixture-before-restart',observed),profile,grant),after=await createInitializedDriver(auth('fixture-after-restart',observed),profile,grant);
 await before.request('ReanudarLote',{loteId:'77',revisionEsperada:20});await after.request('ReanudarLote',{loteId:'77',revisionEsperada:22});assert.deepEqual(observed.map(x=>x.options.headers['X-Importacion-Carpetas-CSRF']),['fixture-before-restart','fixture-after-restart']);
});
test('DOC133 E2E-only preparation uses the initialized transport and never reruns integration or producers',async()=>{
 const observed=[],calls=[],fixture={lotId:'77',rootId:'100',files:['10589','10590']},m={version:2,windowId:'a'.repeat(32),runtimeWindowId:'b'.repeat(32),runtimeRoot:'BOUND_ROOT',fixtureRunId:'c'.repeat(32),integrationProof:{sourceWindowId:'d'.repeat(32),intentoId:'20168'}},view={lot:{revision:20},files:[{archivo_id:'10589',revision:6}]};
 const candidate=auth('fixture-current-session',observed);candidate.context.request.post=async(url,options)=>{observed.push({url,options});return{status:()=>200,json:async()=>({d:{ok:true,datos:url.endsWith('/ConsultarRecuperacionDocumentoV2')?{loteId:'77',raizId:'100',archivoId:'10589',intentoId:'20168',faseObservada:'RESULTADO',motivo:'INTENTO_CERRADO',creacionConfirmada:true,cierreDisponible:false}:{loteId:'77',revision:21}}})};};
 const driver=await createInitializedDriver(candidate,profile,grant),scope={IntentoId:'20169'};
 const result=await prepareAfterVerifiedIntegration({m,fixture,view,driver,nativeStep:async step=>{calls.push(step);return{status:'PREPARED_PAUSED',scope};},saveScope:s=>{assert.equal(s.ArchivoId,'10589');},progress:()=>{}});
 assert.equal(result,scope);assert.deepEqual(calls,['PREPARE']);assert.deepEqual(observed.map(x=>x.url.split('/').pop()),['ConsultarRecuperacionDocumentoV2','ReanudarLote']);assert.ok(observed.every(x=>x.options.headers['X-Importacion-Carpetas-CSRF']==='fixture-current-session'));
 assert.deepEqual(observed[0].options.data.solicitud,{loteId:'77',intentoId:'20168',revisionLoteEsperada:20,revisionArchivoEsperada:6});
});
test('DOC133 a contradictory historical query stops the E2E-only flow before resume or preparation',async()=>{
 const called=[];await assert.rejects(prepareAfterVerifiedIntegration({m:{integrationProof:{intentoId:'20168'}},fixture:{lotId:'77',rootId:'100',files:['10589','10590']},view:{lot:{revision:20},files:[{archivo_id:'10589',revision:6}]},driver:{request:async op=>{called.push(op);return{motivo:'EVIDENCIA_INSUFICIENTE'};}},nativeStep:async()=>{throw Error('UNEXPECTED_NATIVE');},saveScope:()=>{throw Error('UNEXPECTED_SCOPE');},progress:()=>{}}),/EXISTING_CLOSURE_NOT_VERIFIED/);assert.deepEqual(called,['ConsultarRecuperacionDocumentoV2']);
});
