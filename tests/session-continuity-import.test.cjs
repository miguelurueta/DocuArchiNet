'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const apiFactory=require('../js/workflow/importar-servicio-web/importar-servicio-web-api.js');
const intentFactory=require('../js/workflow/importar-servicio-web/importar-servicio-web-intent-client.js');
const adapterFactory=require('../js/workflow/importar-servicio-web/sii/importar-servicio-web-sii-adapter.js');
const core=require('../js/workflow/session-workflow.js');
test('fetch conserva el diagnóstico 401 y la referencia de intención inmediatamente',async t=>{
 let notices=0;const previous=global.DocuarchiSession;global.DocuarchiSession={notify:e=>{if(core.isSessionError(e))notices++;}};t.after(()=>{global.DocuarchiSession=previous;});
 const api=apiFactory.create({transport:()=>Promise.resolve({ok:false,status:401,json:()=>Promise.resolve({d:{IntentId:'a'.repeat(32),CorrelationId:'fixture-correlation',Error:{Codigo:'SESSION_AUTHENTICATION_REQUIRED',MensajeVisible:'Sesión vencida',Significado:'Ingrese y consulte estado',ReferenciaTrazabilidad:'fixture-ref'}}})})});
 await assert.rejects(api.executeImportIntent({IntentId:'a'.repeat(32)}),e=>e.Codigo==='SESSION_AUTHENTICATION_REQUIRED'&&e.IntentId==='a'.repeat(32)&&e.Significado==='Ingrese y consulte estado'&&e.ReferenciaTrazabilidad==='fixture-ref');assert.equal(notices,1);
});
test('403 y 503 mantienen su clasificación sin notificar expiración',async t=>{
 let expired=0;const previous=global.DocuarchiSession;global.DocuarchiSession={notify:e=>{if(core.isSessionError(e))expired++;}};t.after(()=>global.DocuarchiSession=previous);
 for(const status of [403,503]){const api=apiFactory.create({transport:()=>Promise.resolve({ok:false,status,json:()=>Promise.resolve({d:{Error:{Codigo:status===403?'FORBIDDEN':'IMPORT_UNAVAILABLE',MensajeVisible:'fixture'}}})})});await assert.rejects(api.queryItems({}),e=>e.status===status);}
 assert.equal(expired,0);
});
test('capacidades preserva el error real y no inicia la consulta posterior',async()=>{
 let queries=0;const adapter=adapterFactory.create({api:{resolveCapabilities:()=>Promise.resolve({ContextAllowed:false,Error:{Codigo:'SESSION_AUTHENTICATION_REQUIRED',MensajeVisible:'Sesión vencida',Significado:'Ingrese nuevamente'}}),queryItems:()=>queries++},mapper:{},list:{create:()=>({replace:()=>{}})}});
 await assert.rejects(adapter.queryItems({}),e=>e.Codigo==='SESSION_AUTHENTICATION_REQUIRED'&&e.Significado==='Ingrese nuevamente');assert.equal(queries,0);
});
test('retorno conserva sólo referencia mínima y consulta sin ejecutar de nuevo',async()=>{
 const rows=new Map(),storage={getItem:k=>rows.get(k)||null,setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};let creates=0,reads=0,executes=0;
 const context={TaskId:5,ProviderId:'INTEGRACIONSII',Capability:'CONSTANCIAS_INSCRIPCION',CorrelationId:'fixture'};
 const api={preflightImport:()=>Promise.resolve({Executable:true,ContextFingerprint:'fingerprint',Requirements:[],EffectPlans:[]}),createImportIntent:()=>{creates++;return Promise.resolve({IntentId:'a'.repeat(32),Status:'Creada'});},getImportIntent:r=>{reads++;assert.equal(r.IntentId,'a'.repeat(32));return Promise.resolve({IntentId:r.IntentId,Status:'Completada',Items:[]});},executeImportIntent:()=>executes++};
 const first=intentFactory.create({api,storage});await first.preflight(context,[]);await first.confirm();assert.equal(creates,1);
 const reopened=intentFactory.create({api,storage});assert.equal(reopened.pendingReference({...context,TaskId:6}),null);assert.deepEqual(Object.keys(reopened.pendingReference(context)).sort(),['Capability','IntentId','ProviderId','TaskId']);
 await reopened.preflight(context,[]);await assert.rejects(reopened.confirm(),/IMPORT_RESULT_REVIEW_REQUIRED/);await reopened.readPending(context);assert.equal(reads,1);assert.equal(executes,0);assert.equal(creates,1);assert.equal(reopened.pendingReference(context),null);
});
