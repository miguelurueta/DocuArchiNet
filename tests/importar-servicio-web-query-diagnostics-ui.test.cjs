'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const base='../js/workflow/importar-servicio-web/';
const core=require(base+'importar-servicio-web-core.js');
const mapper=require(base+'sii/importar-servicio-web-sii-contract-mapper.js');
const adapterFactory=require(base+'sii/importar-servicio-web-sii-adapter.js');
const list=require(base+'sii/importar-servicio-web-sii-list.js');
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};}
function setup(){const calls=[];const adapter={queryItems(request){const call=deferred();calls.push({request,...call});return call.promise}};return {calls,model:core.create({registry:{resolve:()=>({found:true,adapter})}})};}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('mapper conserva el error estructurado y el recibo de la respuesta actual',()=>{
  const response={Radicado:'S-FIXTURE-B',CorrelationId:'fixture-ref',Error:{Codigo:'SII_TOKEN_RENEWAL_FAILED',MensajeVisible:'No fue posible renovar el acceso a SII.',EsReintentable:true,ReferenciaTrazabilidad:'fixture-ref'}};
  assert.throws(()=>mapper.mapResponse(response),error=>error.Codigo===response.Error.Codigo && error.MensajeVisible===response.Error.MensajeVisible && error.ReferenciaTrazabilidad==='fixture-ref' && error.EsReintentable===true && error.Radicado==='S-FIXTURE-B');
});
test('mapper y adaptador conservan el motivo del resultado vacío',async()=>{
  const api={resolveCapabilities:async()=>({ContextAllowed:true,DocumentTypes:[]}),queryItems:async()=>({Items:[],ProviderResultCode:'SII_INSCRIPTIONS_EMPTY',MensajeVisible:'SII no encontró inscripciones.',CorrelationId:'fixture-ref',Radicado:'S-FIXTURE'})};
  const adapter=adapterFactory.create({api,mapper,list});const result=await adapter.queryItems({TaskId:101});
  assert.equal(result.ProviderResultCode,'SII_INSCRIPTIONS_EMPTY');assert.equal(result.MensajeVisible,'SII no encontró inscripciones.');assert.equal(result.CorrelationId,'fixture-ref');assert.equal(result.Radicado,'S-FIXTURE');
});
test('una respuesta vieja de A no sobrescribe B y la consulta limpia datos',async()=>{
  const {model,calls}=setup();const a=model.open('INTEGRACIONSII',{TaskId:101,Capability:'SEALS'});await flush();
  const b=model.query({TaskId:202,Capability:'SEALS'});await flush();assert.equal(model.getState().data,null);
  calls[1].resolve({Items:[],MensajeVisible:'Sin inscripciones de B.'});await b;
  calls[0].resolve({Items:[{externalKey:'old-A'}]});await a;
  assert.equal(model.getState().state,'vacio');assert.equal(model.getState().queryContext.TaskId,202);assert.deepEqual(model.getState().data.Items,[]);assert.equal(model.getState().message,'Sin inscripciones de B.');
});
test('respuesta y fallo viejos de la misma tarea quedan invalidados por generación',async()=>{
  for(const failure of [false,true]){const {model,calls}=setup();const old=model.open('INTEGRACIONSII',{TaskId:101});await flush();const fresh=model.query({TaskId:101});await flush();
    calls[1].resolve({Items:[{externalKey:'new'}]});await fresh;
    if(failure)calls[0].reject(new Error('OLD_FAILURE'));else calls[0].resolve({Items:[{externalKey:'old'}]});await old;
    assert.equal(model.getState().state,'resultados');assert.equal(model.getState().data.Items[0].externalKey,'new');
  }
});
test('cerrar y reabrir invalida callbacks anteriores sin transición de error',async()=>{
  const {model,calls}=setup();const old=model.open('INTEGRACIONSII',{TaskId:101});await flush();model.close();const fresh=model.open('INTEGRACIONSII',{TaskId:202});await flush();
  calls[0].reject(new Error('OLD_FAILURE'));await old;assert.equal(model.getState().state,'consultando');calls[1].resolve({Items:[]});await fresh;assert.equal(model.getState().state,'vacio');
});
test('error vigente limpia el resultado anterior y conserva detalle y referencia',async()=>{
  const {model,calls}=setup();const first=model.open('INTEGRACIONSII',{TaskId:101});await flush();calls[0].resolve({Items:[{externalKey:'A'}]});await first;
  const next=model.query({TaskId:202});await flush();assert.equal(model.getState().data,null);const error=Object.assign(new Error('EXTERNAL_TIMEOUT'),{Codigo:'EXTERNAL_TIMEOUT',MensajeVisible:'Tiempo agotado.',ReferenciaTrazabilidad:'ref-B',EsReintentable:true});calls[1].reject(error);await next;
  const state=model.getState();assert.equal(state.data,null);assert.equal(state.error,error);assert.equal(state.queryContext.TaskId,202);
});
test('el snapshot es inmutable y un cambio externo de tarea descarta la respuesta',async()=>{
  let task=101;const response=deferred();let captured;const model=core.create({registry:{resolve:()=>({found:true,adapter:{queryItems:r=>{captured=r;return response.promise}}})},isContextCurrent:r=>r.TaskId===task});
  const request={TaskId:101};const pending=model.open('INTEGRACIONSII',request);await flush();request.TaskId=999;assert.equal(captured.TaskId,101);assert.equal(Object.isFrozen(captured),true);task=202;response.resolve({Items:[{externalKey:'A'}]});await pending;assert.equal(model.getState().state,'cerrado');assert.equal(model.getState().data,null);
});
test('el modelo del adaptador no recibe filas de una llamada invalidada',async()=>{
  const pending=deferred();const model={items:[],replace(items){this.items=items;return {items}}};const adapter=adapterFactory.create({api:{resolveCapabilities:async()=>({ContextAllowed:true}),queryItems:()=>pending.promise},mapper,list:{create:()=>model}});
  const old=adapter.queryItems({TaskId:101});await flush();adapter.invalidate();pending.resolve({Items:[{ExternalKey:'old',DisplayName:'Old'}]});await old;assert.deepEqual(model.items,[]);
});
test('la plataforma registra diagnóstico como lectura y valida el perfil sin activar gates',async()=>{
  const registry=require('../tools/e2e/scripts/support/workflow-e2e-platform-registry.cjs');
  const {validateProfile}=require('../tools/e2e/scripts/support/workflow-e2e-platform-profile.cjs');
  const example=require('../tools/e2e/profiles/doc134-sii-query-diagnostics.profile.example.json');
  assert.equal(validateProfile(example).scenarioId,example.scenarioId);
  for(const outcome of ['ready','empty','error']){const scenario=registry.resolveScenario('import-sii-diagnostics-'+outcome);assert.equal(scenario.stage,'read');assert.equal(scenario.resource.mutating,false);assert.deepEqual(scenario.requiredAuthorizations,['environment']);for(const control of scenario.controls)assert.equal(scenario.controlExpectations[control],'unchanged');}
});
test('el adaptador E2E de diagnóstico llama únicamente QueryItems para éxito, vacío y error',async()=>{
  const adapter=require('../tools/e2e/scripts/adapters/importar-servicio-web-e2e-adapter.cjs').IMPORTAR_SERVICIO_WEB_E2E_ADAPTER;
  for(const [outcome,dto] of [['ready',{Items:[{ExternalKey:'fixture'}],ProviderResultCode:'SII_ITEMS_READY'}],['empty',{Items:[],ProviderResultCode:'SII_INSCRIPTIONS_EMPTY',MensajeVisible:'SII no encontró inscripciones.'}],['error',{Items:[],Error:{Codigo:'EXTERNAL_TIMEOUT',MensajeVisible:'Tiempo agotado.',ReferenciaTrazabilidad:'fixture-ref',EsReintentable:true}}]]){
    const operations=[];await adapter.executeRead({taskId:101,budgetMs:60000,profile:{scenarioId:'import-sii-diagnostics-'+outcome},invoke:async operation=>{operations.push(operation);return {dto,elapsedMs:1}}});assert.deepEqual(operations,['QueryItems']);
  }
});
