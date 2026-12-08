'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createUiGate,assertStoredTransition}=require('../tools/e2e/tests/support/doc133-laboratory-host.cjs');
const {createBudget}=require('../tools/e2e/tests/support/doc131-egresos.cjs');
const m={baseUrl:'http://localhost:8133/GestionDocumental-Docuarchi.net/'},target={LoteId:'900',ArchivoId:'901',IntentoId:'902',RevisionLote:7,RevisionArchivo:4};
const request=(operation,payload,base=m.baseUrl)=>({url:()=>base+'webservice/WebServiceImportacionCarpetas.asmx/'+operation,method:()=>'POST',postDataJSON:()=>({solicitud:payload})});
const close={loteId:'900',intentoId:'902',revisionLoteEsperada:7,revisionArchivoEsperada:4};
test('DOC133 UI gate requires a separately armed decision and exact own identity/revisions; rejects duplicates and main site',()=>{
 const seen=[],gate=createUiGate(m,()=>target,x=>seen.push(x));assert.equal(gate.allow(request('RecuperarDocumentoV2',close)),false);
 gate.arm({operation:'RecuperarDocumentoV2'});
 for(const p of [{...close,loteId:'76'},{...close,intentoId:'20163'},{...close,revisionArchivoEsperada:3},{...close,extra:true}])assert.equal(gate.allow(request('RecuperarDocumentoV2',p)),false);
 assert.equal(gate.allow(request('RecuperarDocumentoV2',close,'https://localhost/GestionDocumental-Docuarchi.net/')),false);
 assert.equal(gate.allow(request('RecuperarDocumentoV2',close)),true);assert.equal(gate.allow(request('RecuperarDocumentoV2',close)),false);
 gate.arm({operation:'ReanudarLote',revision:8});assert.equal(gate.allow(request('AvanzarLote',{loteId:'900'})),false);
 assert.equal(gate.allow(request('ReanudarLote',{loteId:'900',revisionEsperada:8})),true);
 assert.equal(gate.allow(request('AvanzarLote',{loteId:'900',recursoId:'901',fase:'ALMACENAR',revisionEsperada:5,claveOperacion:'once'})),false);
 gate.arm({operation:'AvanzarLote',revision:5});assert.equal(gate.allow(request('AvanzarLote',{loteId:'900',recursoId:'903',fase:'ALMACENAR',revisionEsperada:5,claveOperacion:'once'})),false);
 assert.equal(gate.allow(request('AvanzarLote',{loteId:'900',recursoId:'901',fase:'ALMACENAR',revisionEsperada:5,claveOperacion:'once'})),true);
 assert.deepEqual(seen,['RecuperarDocumentoV2','ReanudarLote','AvanzarLote']);
});
async function routeHarness(options={}){
 let handler,continued=0,aborted=0;const context={request:{},route:async(_,fn)=>{handler=fn;},close:async()=>{}};
 const budget=createBudget({newContext:async()=>context},()=>{throw Error('Unexpected SQL');},options);await budget.browser.newContext({});
 return{budget,run:async r=>{await handler({request:()=>r,continue:async()=>{continued++;},abort:async()=>{aborted++;}});return{continued,aborted};}};
}
test('DOC133 storage-only gate rejects repeated closure and resume even when armed',()=>{
 const seen=[],gate=createUiGate({...m,selectedStorageProof:{intentoId:'902'}},()=>target,x=>seen.push(x));
 gate.arm({operation:'RecuperarDocumentoV2'});assert.equal(gate.allow(request('RecuperarDocumentoV2',close)),false);
 const resume=createUiGate({...m,selectedStorageProof:{intentoId:'902'}},()=>target,()=>{});resume.arm({operation:'ReanudarLote',revision:8});assert.equal(resume.allow(request('ReanudarLote',{loteId:'900',revisionEsperada:8})),false);
 assert.deepEqual(seen,[]);
});
test('DOC133 selected storage preserves prior closed attempts, history and sibling, with exactly one new confirmed attempt',()=>{
 const clone=x=>JSON.parse(JSON.stringify(x)),before={attempts:[{intento_id:'902',archivo_id:'901',estado:'RECHAZADO'}],events:[{evento_id:'1',codigo:'EJECUCION_CERRADA_SIN_INVOCACION'}],files:[{archivo_id:'903',estado_efecto:'COMPLETADO'}]},after=clone(before);
 after.attempts.push({intento_id:'904',archivo_id:'901',fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'2026-12-08'});
 assert.equal(assertStoredTransition(before,after,target),'904');
 for(const alter of [v=>v.attempts[0].estado='EN_CURSO',v=>v.events[0].codigo='OTHER',v=>v.files[0].estado_efecto='NO_INICIADO',v=>v.attempts.push({...v.attempts[1],intento_id:'905'}),v=>v.attempts[1].archivo_id='903']){const candidate=clone(after);alter(candidate);assert.throws(()=>assertStoredTransition(before,candidate,target));}
});
test('DOC133 explicit UI exception preserves shared default mutation rejection',async()=>{
 const h=await routeHarness();try{assert.deepEqual(await h.run(request('RecuperarDocumentoV2',close)),{continued:0,aborted:1});assert.equal(h.budget.snapshot().stopped,true);}finally{h.budget.dispose();}
});
test('DOC133 budget allows one armed mutation and rejects another target and destination before sending',async()=>{
 const gate=createUiGate(m,()=>target,()=>{});gate.arm({operation:'RecuperarDocumentoV2'});
 const h=await routeHarness({allowBrowserMutation:gate.allow,assertBrowserRequest:r=>new URL(r.url()).origin===new URL(m.baseUrl).origin});
 try{assert.deepEqual(await h.run(request('RecuperarDocumentoV2',close)),{continued:1,aborted:0});assert.deepEqual(await h.run(request('RecuperarDocumentoV2',close)),{continued:1,aborted:1});}finally{h.budget.dispose();}
 const other=await routeHarness({allowBrowserMutation:()=>true,assertBrowserRequest:()=>false});try{assert.deepEqual(await other.run(request('RecuperarDocumentoV2',close)),{continued:0,aborted:1});}finally{other.budget.dispose();}
});
