'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {startSiiStub}=require('../tools/e2e/scripts/support/doc134-sii-stub.cjs');
const post=(stub,operation)=>fetch(stub.baseUrl+operation,{method:'POST',body:'{}'});

test('stub cuenta renovación y reinicia contadores únicamente al cambiar el caso',async()=>{
 let state={caseId:'first',sequence:['expired','three-seals']},observations=[];
 const stub=await startSiiStub({scenarioSource:()=>state,onRecord:value=>{observations=value;}});
 try{
  for(const [operation,expected] of [['solicitarToken','0000'],['consultarInformacionSello','9998'],['solicitarToken','0000'],['consultarInformacionSello','0000']])assert.equal((await(await post(stub,operation)).json()).codigoerror,expected);
  assert.deepEqual([stub.counts().tokens,stub.counts().queries],[2,2]);
  state={caseId:'second',sequence:['known-empty']};
  assert.equal((await(await post(stub,'consultarInformacionSello')).json()).codigoerror,'9999');
  assert.deepEqual(observations.map(value=>[value.caseId,value.tokens,value.queries]),[['default',0,0],['first',2,2],['second',0,1]]);
 }finally{await stub.close();}
});

test('stub puede rechazar el segundo token sin convertirlo en rechazo HTTP',async()=>{
 const stub=await startSiiStub({tokenFailureAt:2});
 try{
  assert.equal((await(await post(stub,'solicitarToken')).json()).codigoerror,'0000');
  const rejected=await post(stub,'solicitarToken');assert.equal(rejected.status,200);assert.equal((await rejected.json()).codigoerror,'9999');
  assert.deepEqual([stub.counts().tokens,stub.counts().queries],[2,0]);
 }finally{await stub.close();}
});

test('respuesta tardía conserva el escenario capturado aunque empiece otra consulta',async()=>{
 let state={caseId:'slow',sequence:['three-seals'],delayMs:80},resolveSeen;
 const seen=new Promise(resolve=>{resolveSeen=resolve;});
 const stub=await startSiiStub({scenarioSource:()=>state,onRecord:()=>resolveSeen()});
 try{
  const slow=post(stub,'consultarInformacionSello');await seen;
  state={caseId:'new',sequence:['known-empty']};
  assert.equal((await(await post(stub,'consultarInformacionSello')).json()).codigoerror,'9999');
  assert.equal((await(await slow).json()).inscripciones.length,3);
 }finally{await stub.close();}
});

test('fallo HTTP sintético afecta a consulta y preserva token y endpoints cerrados',async()=>{
 const stub=await startSiiStub({scenarioSource:()=>({caseId:'unavailable',sequence:['three-seals'],statusCode:503})});
 try{
  assert.equal((await post(stub,'solicitarToken')).status,200);
  assert.equal((await post(stub,'consultarInformacionSello')).status,503);
  assert.equal((await post(stub,'admin')).status,404);
  assert.equal((await fetch(stub.baseUrl+'solicitarToken')).status,404);
 }finally{await stub.close();}
});
