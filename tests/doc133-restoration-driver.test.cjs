'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createDriver}=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const MODE='DOC133_RESTORATION_UNCERTAIN',windowId='a'.repeat(32);
async function fixture(){
 const calls=[],profile={baseUrl:'http://localhost:8137/GestionDocumental-Docuarchi.net/'},grant={environment:true,account:true,effects:true,discardable:true,select:true,doc133Laboratory:{issueKey:'DOC-133',windowId,loteId:'83',raizId:'106',archivoIds:['14967','14968'],restorationWindowId:windowId,restorationArchivoId:'14967'}};
 const data={loteId:'83',raizId:'106',archivoId:'14967',intentoId:'27366',fase:'ALMACENAR',estado:'INCIERTO',codigo:'RESULTADO_INCIERTO',repeticion:false,expedienteId:'723',relacionNivelId:'1147',gabineteId:'10',documentoId:'19281',inventarioId:'36990'};
 const state={status:409,body:{ok:false,codigo:'RESULTADO_INCIERTO',datos:data}},request={loteId:'83',recursoId:'14967',fase:'ALMACENAR',revisionEsperada:4,claveOperacion:'b'.repeat(32)};
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{calls.push({url,options});return{status:()=>state.status,json:async()=>({d:state.body})};}}}};
 const driver=createDriver(auth,profile,grant);await driver.refreshToken();return{calls,profile,grant,data,state,request,driver};
}
test('DOC133 restoration explicitly observes the canonical uncertain HTTP409 without confirming, replaying or returning aliases',async()=>{
 const f=await fixture(),value=await f.driver.request('AvanzarLote',f.request,MODE);assert.deepEqual(value,f.data);assert.equal(value.estado,'INCIERTO');value.estado='changed';assert.equal(f.data.estado,'INCIERTO');
 assert.equal(f.calls.length,1);assert.equal(f.calls[0].options.timeout,180000);assert.equal(f.calls[0].options.maxRetries,0);assert.equal(f.calls[0].options.maxRedirects,0);assert.equal(f.calls[0].options.headers['X-Importacion-Carpetas-CSRF'],'synthetic-token');
 const source=fs.readFileSync(path.join(__dirname,'../DTOs/ProduccionDocumental/ImportacionCarpetas/ImportacionCarpetasDtos.vb'),'utf8').match(/Public Class AvanceLoteImportacionResultado[\s\S]*?End Class/)[0];
 assert.deepEqual([...source.matchAll(/Public Property (\w+)/g)].map(match=>match[1]).sort(),Object.keys(f.data).sort());
});
test('DOC133 shared driver still rejects uncertain envelopes by default and preserves existing barrier expectations',async()=>{
 const f=await fixture();await assert.rejects(f.driver.request('AvanzarLote',f.request),error=>error.message==='DOC111_OPERATION_NOT_CONFIRMED'&&error.httpStatus===409&&error.serverCode==='RESULTADO_INCIERTO');
 f.state.body.codigo='OPERACION_EN_CURSO';assert.equal(await f.driver.request('AvanzarLote',f.request,true),undefined);assert.equal(f.calls.length,2);
});
test('DOC133 uncertain observation requires the exact own selected resource and explicit window before sending',async()=>{
 for(const change of [f=>delete f.grant.doc133Laboratory,f=>delete f.grant.doc133Laboratory.restorationWindowId,f=>f.grant.doc133Laboratory.restorationWindowId='c'.repeat(32),f=>f.profile.baseUrl='http://localhost/GestionDocumental-Docuarchi.net/',f=>f.request.recursoId='14968',f=>f.request.loteId='82',f=>f.request.fase='CREAR_EXPEDIENTE',f=>f.request.revisionEsperada=0,f=>f.request.claveOperacion='invalid',f=>f.request.documentoId='19281']){
  const f=await fixture();change(f);await assert.rejects(f.driver.request('AvanzarLote',f.request,MODE),/RESTORATION_SCOPE_REQUIRED|CONTRACT_INVALID/);assert.equal(f.calls.length,0);
 }
});
test('DOC133 uncertain observation rejects malformed, foreign and confirming responses after one send',async()=>{
 for(const change of [f=>f.state.status=200,f=>f.state.body.ok=true,f=>f.state.body.codigo='ERROR_INTERNO',f=>f.data.estado='CONFIRMADO',f=>f.data.codigo='DOCUMENTO_CONFIRMADO',f=>f.data.loteId='82',f=>f.data.raizId='105',f=>f.data.archivoId='14968',f=>f.data.repeticion=true,f=>f.data.documentoId=null,f=>f.data.inventarioId=36990,f=>f.data.intentoId='0',f=>f.data.private='PRIVATE',f=>delete f.data.fase]){
  const f=await fixture();change(f);await assert.rejects(f.driver.request('AvanzarLote',f.request,MODE),error=>/RESTORATION_OUTCOME_UNEXPECTED|RESTORATION_RESPONSE_INVALID|CONTRACT_INVALID/.test(error.message)&&!error.message.includes('PRIVATE'));assert.equal(f.calls.length,1);
 }
});
