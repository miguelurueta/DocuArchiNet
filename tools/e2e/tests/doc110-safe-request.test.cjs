'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {safePost}=require('./support/doc110-safe-request.cjs');
test('DOC110: fallo de transporte no expone cabeceras ni reintenta',async()=>{
  let calls=0;
  const request={post:async(url,options)=>{
    calls++;assert.equal(options.timeout,30000);assert.equal(options.maxRetries,0);
    throw new Error('cookie: SYNTHETIC_COOKIE X-Importacion-Perfil-CSRF: SYNTHETIC_TOKEN');
  }};
  await assert.rejects(()=>safePost(request,'http://synthetic.invalid/',{},'EnsayarReglas'),error=>{
    assert.match(error.message,/DOC110_TRANSPORT_FAILED: EnsayarReglas/);
    assert.doesNotMatch(error.stack,/SYNTHETIC_COOKIE|SYNTHETIC_TOKEN|cookie:/);
    assert.equal(error.cause,undefined);return true;
  });
  assert.equal(calls,1);
});
test('DOC110: respuesta confirmada se conserva',async()=>{
  const response={status:()=>409};
  assert.equal(await safePost({post:async()=>response},'http://synthetic.invalid/',{},'GuardarBorrador'),response);
});
test('DOC110: espera explícita de90/180s conserva un solo envío por llamada y nunca retries',async()=>{
 let calls=0;const response={};
 for(const timeout of [90000,180000])assert.equal(await safePost({post:async(_url,options)=>{calls++;assert.equal(options.timeout,timeout);assert.equal(options.maxRetries,0);assert.equal(options.maxRedirects,0);return response;}},'http://synthetic.invalid/',{maxRedirects:0,maxRetries:5},'CorregirNombreArchivo',timeout),response);
 assert.equal(calls,2);
});
test('DOC110: política fuera de límites falla antes de transporte y el timeout previo sigue fijo',async()=>{
 let calls=0;const request={post:async(_url,options)=>{calls++;assert.equal(options.timeout,30000);}};
 for(const timeout of [0,-1,30001,90001,180001,NaN,'90000',null])await assert.rejects(safePost(request,'http://synthetic.invalid/',{},'CorregirNombreArchivo',timeout),/TIMEOUT_POLICY_INVALID/);
 assert.equal(calls,0);await safePost(request,'http://synthetic.invalid/',{timeout:90000},'ConsultarLote');assert.equal(calls,1);
});
