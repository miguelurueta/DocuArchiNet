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
