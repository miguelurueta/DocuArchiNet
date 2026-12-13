'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const r=require('../tools/e2e/tests/support/doc133-closure-result-read.cjs'),factory=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js');
const key='a'.repeat(32),response=()=>({loteId:'76',claveOperacion:key,revisionLote:9000,estado:'COMPLETADO',cerrado:true,repeticion:true,archivosVerificados:994,totalArchivos:994,codigo:'LOTE_CERRADO_VERIFICADO',raizId:null,archivoId:null});
const request=(op,body={solicitud:{loteId:'76',claveOperacion:key}},method='POST',base=r.BASE)=>({url:()=>base+'webservice/WebServiceImportacionCarpetas.asmx/'+op,method:()=>method,postData:()=>JSON.stringify(body)});
test('DOC133 closure reader admits two exact reads; blocks every effect, changed key, origin and budget',()=>{
 const gate=r.createGate({key});
 for(const op of ['VerificarCerrarLote','AvanzarLote','ReanudarLote','RestaurarMetadatosDocumento','RecuperarDocumentoV2','ConsultarLote'])assert.equal(gate.allow(request(op)),false);
 assert.equal(gate.allow(request('ConsultarResultadoCierreLote',{solicitud:{loteId:'77',claveOperacion:key}})),false);
 assert.equal(gate.allow(request('ConsultarResultadoCierreLote',{solicitud:{loteId:'76',claveOperacion:'b'.repeat(32)}})),false);
 assert.equal(gate.allow(request('ConsultarResultadoCierreLote',{solicitud:{loteId:'76',claveOperacion:key},extra:true})),false);
 assert.equal(gate.allow(request('ConsultarResultadoCierreLote',undefined,'POST','https://elsewhere/')),false);
 assert.equal(gate.allow(request('ConsultarResultadoCierreLote')),true);assert.equal(gate.allow(request('ConsultarResultadoCierreLote')),true);assert.equal(gate.allow(request('ConsultarResultadoCierreLote')),false);
 assert.equal(gate.allow({url:()=>r.BASE+'gestor.aspx',method:()=> 'POST'}),true);assert.equal(gate.allow({url:()=>r.BASE+'gestor.aspx',method:()=> 'POST'}),true);assert.equal(gate.allow({url:()=>r.BASE+'gestor.aspx',method:()=> 'POST'}),false);
 assert.equal(gate.allow({url:()=>r.BASE+'ImportacionCarpetasUpload.ashx',method:()=> 'GET'}),false);
 assert.equal(gate.allow({url:()=> 'https://cdn.jsdelivr.net/npm/bootstrap-table@1.23.2/dist/bootstrap-table.min.js',method:()=> 'GET'}),true);
});
test('DOC133 permits only bounded empty status reads required by the existing login lifecycle',()=>{
 const gate=r.createGate({key}),status={url:()=>r.BASE+'webservice/WebServiceLoginSegundoFactor.asmx/ObtenerEstado',method:()=> 'POST',postData:()=> '{}'};
 for(const operation of ['Verificar','Reenviar','Cancelar'])assert.equal(gate.allow({...status,url:()=>r.BASE+'webservice/WebServiceLoginSegundoFactor.asmx/'+operation}),false);
 assert.equal(gate.allow({...status,postData:()=> '{"codigo":"PRIVATE"}'}),false);
 for(let i=0;i<3;i++)assert.equal(gate.allow(status),true);assert.equal(gate.allow(status),false);
});
async function browserRead(data,{status=200,network=false}={}){
 const sent=[];class Xhr{open(method,url){this.method=method;this.url=url;}setRequestHeader(){}send(body){sent.push({method:this.method,url:this.url,body});queueMicrotask(()=>{this.status=status;this.responseText=JSON.stringify({d:{ok:status===200,codigo:status===200?'OK':'ACCESO_DENEGADO',mensaje:'Synthetic response',datos:data,incidencias:[]}});if(network)this.onerror();else this.onload();});}abort(){}}
 const api=factory({XMLHttpRequest:Xhr}),context=vm.createContext({window:{ImportacionCarpetasApi:api},document:{getElementById:()=>({getAttribute:()=> 'PRIVATE_CSRF'})}});
 const fn=vm.runInContext('('+r.readFromPage.toString()+')',context),result=await fn({key,revision:9000});return{result:JSON.parse(JSON.stringify(result)),sent};
}
test('DOC133 closure reader exercises the production client and emits a key-free closed result',async()=>{
 const {result,sent}=await browserRead(response());assert.equal(result.ok,true);assert.equal(result.repeticion,true);assert.equal(result.archivosVerificados,994);assert.equal(JSON.stringify(result).includes(key),false);assert.equal(sent.length,1);assert.equal(sent[0].url,'/GestionDocumental-Docuarchi.net/webservice/WebServiceImportacionCarpetas.asmx/ConsultarResultadoCierreLote');
});
for(const kind of ['missing','count','revision','key','denied','network'])test('DOC133 closure reader stops without retry or raw body on '+kind,async()=>{
 let data=response();if(kind==='missing')data=null;if(kind==='count')data.totalArchivos=993;if(kind==='revision')data.revisionLote++;if(kind==='key')data.claveOperacion='b'.repeat(32);
 const {result,sent}=await browserRead(data,{status:kind==='denied'?403:200,network:kind==='network'});assert.equal(result.ok,false);assert.equal(sent.length,1);assert.equal(JSON.stringify(result).includes(key),false);
});
function sqlFixture(){
 const lot={estado:'COMPLETADO',root_state:'COMPLETADA',detencion_solicitada:'0',intento_activo_id:null,files:'994',completed:'994',total_archivos:'994',total_raices:'1',pending:'0',contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'223'}),revision:'9000',root_revision:'8'};
 const audit={Version:1,LoteId:'76',ClaveOperacion:key,RevisionNueva:9000,TotalArchivos:994,Raices:[{RaizId:'99',EventoId:'123447',RevisionNueva:8}]};
 const closure={evento_id:'134960',recurso_tipo:'LOTE',recurso_id:'76',accion:'CERRAR_LOTE_VERIFICADO_V1',codigo:'LOTE_CERRADO_VERIFICADO',actor_ref:'141',marker_id:'123447',marker_action:'CONSOLIDAR_ESTADO',marker_code:'RAIZ_INCIERTO',marker_root:'99',closure_count:'1',detalle_doc:JSON.stringify(audit)};
 const files=[['9678','19093','11455','32858'],['10213','20163','11990','33395'],['10213','20546','11990','33395']].map(([archivo_id,intento_id,DocumentoId,InventarioId])=>{const resultado_doc=JSON.stringify({DocumentoId,InventarioId});return{archivo_id,intento_id,estado_efecto:'COMPLETADO',intento_activo_id:null,resultado_doc,attempt_state:intento_id==='20163'?'RECHAZADO':'CONFIRMADO',evidencia_doc:intento_id==='20163'?JSON.stringify({Codigo:'EJECUCION_CERRADA_SIN_INVOCACION'}):resultado_doc};});
 let calls=0;const query=async(origin,sql,args)=>{assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/;|\b(?:UPDATE|INSERT|DELETE|LOCK|CALL)\b/);assert.equal((sql.match(/\?/g)||[]).length,args.length);calls++;return sql.startsWith('SELECT l.')?[lot]:sql.startsWith('SELECT e.')?[closure]:files;};return{lot,closure,files,query,calls:()=>calls};
}
test('DOC133 SQL read uses three parameterized SELECT and detects changed state by digest',async()=>{
 const f=sqlFixture(),before=await r.snapshot(f.query);assert.equal(f.calls(),3);assert.equal(before.key,key);assert.equal(before.revision,9000);f.lot.file_revisions='100';const after=await r.snapshot(f.query);assert.notEqual(before.digest,after.digest);
});
for(const kind of ['lot','marker','identity','prepared','duplicate'])test('DOC133 read-only snapshot rejects '+kind,async()=>{
 const f=sqlFixture();if(kind==='lot')f.lot.pending='1';if(kind==='marker')f.closure.marker_code='OTHER';if(kind==='identity')f.files[0].resultado_doc=JSON.stringify({DocumentoId:'999',InventarioId:'32858'});if(kind==='prepared')f.files[1].evidencia_doc='{}';if(kind==='duplicate')f.files[2]={...f.files[1]};await assert.rejects(r.snapshot(f.query),/DOC133_RESULT_/);
});
test('DOC133 account qualification binds private login to active owner 141/company2 before HTTP',async()=>{
 await assert.rejects(r.qualify(async()=>[{actor:'142',company:'2',active:'1',allowed:'1'}],'PRIVATE_LOGIN'),/ACCOUNT_CHANGED/);
 await r.qualify(async(_origin,sql,args)=>{assert.doesNotMatch(sql,/PRIVATE_LOGIN/);assert.deepEqual(args,['141','PRIVATE_LOGIN']);return[{actor:'141',company:'2',active:'1',allowed:'1'}];},'PRIVATE_LOGIN');
});
test('DOC133 aborts the unrelated landing navigation below the shared HTTP counter, without replacing responses',async()=>{
 const {createBudget}=require('../tools/e2e/tests/support/doc131-egresos.cjs');let handler,skipped=0,continued=0,aborted=0;
 const browser={newContext:async()=>({route:async(_pattern,fn)=>{handler=fn;},request:{},close:async()=>{}})};
 const budget=createBudget(r.withoutLandingPage(browser,()=>skipped++),async()=>[],{maximumSessions:1,maximumSelect:8,assertBrowserRequest:()=>true});
 try{await budget.browser.newContext();for(const p of ['Defaul/WebFormInicioDocuarchiGestion.aspx','gestor.aspx','Gestion/WebFormProducionDocumental.aspx']){const req={url:()=>r.BASE+p,method:()=> 'GET',isNavigationRequest:()=>true,frame:()=>({parentFrame:()=>null})};await handler({request:()=>req,continue:async()=>continued++,abort:async()=>aborted++});}assert.equal(skipped,1);assert.equal(aborted,1);assert.equal(continued,2);assert.equal(budget.snapshot().http,3);assert.equal(budget.snapshot().stopped,false);}finally{budget.dispose();}
});
