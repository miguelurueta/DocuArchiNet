'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDriver,nameCorrectionRequest,assertNameCorrectionAuthorization,runNameCorrectionRoundTrip,createSelectControls}=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const cases=require('../tools/e2e/fixtures/doc130-name-cases.json');
const input=()=>({loteId:'20',archivoId:'30',revisionArchivoEsperada:3,revisionLoteEsperada:7,versionCorreccionEsperada:0,claveOperacion:'correction-1',nombrePropuesto:'corregido.pdf',motivo:'Corregir nombre'});
const authorization=()=>({environment:true,account:true,select:true,effects:true,discardable:true,nameCorrection:{issueKey:'DOC-130',windowId:'a'.repeat(32),loteId:'20',archivoId:'30',write:true,names:['corregido.pdf']}});
const result=()=>({claveOperacion:'correction-1',nombre:'corregido.pdf',versionCorreccion:1,revisionArchivo:4,revisionLote:8});
async function fixture(options={}){
 const calls=[],grant=options.authorization??authorization();
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-csrf'})},context:{request:{post:async(url,request)=>{calls.push({url,request});if(options.fail)throw Error('PRIVATE_TRANSPORT_SENTINEL');return {status:()=>200,json:async()=>({ok:true,codigo:'OK',datos:options.result??result()})};}}}};
 const driver=createDriver(auth,{baseUrl:'https://test.invalid/app/'},grant,options.readOnly?{readOnly:true}:{});await driver.refreshToken();return {driver,calls};
}
test('DOC130 E2E: cinco escenarios propuestos conservan alcance y cero retry',()=>{assert.equal(cases.status,'PROPOSED_NOT_EXECUTED');assert.equal(cases.scopeFromAuthorizedWindow,true);assert.equal(cases.firstUnexpectedFailureStops,true);assert.equal(cases.automaticRetries,0);assert.deepEqual(cases.cases.map(c=>c.id),['E2E-N01','E2E-N02','E2E-N03','E2E-N04','E2E-N05']);});
test('DOC130 E2E: rechaza autorización anterior o recurso/nombre fuera de ventana antes de HTTP',async()=>{
 for(const change of [a=>delete a.nameCorrection,a=>a.nameCorrection.issueKey='DOC-128',a=>a.nameCorrection.archivoId='31',a=>a.nameCorrection.write=false,a=>a.nameCorrection.names=['other.pdf']]){
  const grant=authorization();change(grant);const f=await fixture({authorization:grant});await assert.rejects(f.driver.request('CorregirNombreArchivo',input()),/AUTHORIZATION_REQUIRED/);assert.equal(f.calls.length,0);
 }
});
test('DOC130 E2E: transporte existente con clave/revisiones y maxRetries cero',async()=>{const f=await fixture();assert.deepEqual(await f.driver.request('CorregirNombreArchivo',input()),result());assert.equal(f.calls.length,1);assert.equal(f.calls[0].request.maxRetries,0);assert.equal(f.calls[0].request.maxRedirects,0);assert.deepEqual(f.calls[0].request.data.solicitud,input());});
test('DOC130 E2E: solo la corrección de la ventana ampliada usa90s; v1 y lecturas mantienen30s',async()=>{
 for(const extended of [true,false]){
  const grant=authorization();grant.nameWindow=grant.nameCorrection.windowId;if(extended)grant.nameExtendedWindow=grant.nameWindow;
  const f=await fixture({authorization:grant});await f.driver.request('CorregirNombreArchivo',input());assert.equal(f.calls[0].request.timeout,extended?90000:30000);assert.equal(f.calls[0].request.maxRetries,0);
  await f.driver.request('ConsultarLote',{loteId:'20'});assert.equal(f.calls[1].request.timeout,30000);assert.equal(f.calls[1].request.maxRetries,0);
 }
});
test('DOC130 E2E: una ventana ampliada distinta no amplía el tiempo de espera',async()=>{
 const grant=authorization();grant.nameWindow=grant.nameCorrection.windowId;grant.nameExtendedWindow='b'.repeat(32);
 const f=await fixture({authorization:grant});await f.driver.request('CorregirNombreArchivo',input());assert.equal(f.calls[0].request.timeout,30000);
});
test('DOC130 E2E: guardado del archivo existente usa180s y rechaza otro recurso/fase antes de HTTP',async()=>{
 const grant=authorization();grant.nameWindow=grant.nameExtendedWindow=grant.nameExistingWindow=grant.nameCorrection.windowId;
 const f=await fixture({authorization:grant}),request={loteId:'20',recursoId:'30',fase:'ALMACENAR',revisionEsperada:3,claveOperacion:'store'};
 await f.driver.request('AvanzarLote',request);assert.equal(f.calls[0].request.timeout,180000);assert.equal(f.calls[0].request.maxRetries,0);
 for(const payload of [{...request,recursoId:'31'},{...request,loteId:'21'},{...request,fase:'CREAR_EXPEDIENTE'}])await assert.rejects(f.driver.request('AvanzarLote',payload),/NAME_EXISTING_SCOPE_REQUIRED/);
 await assert.rejects(f.driver.request('PrepararPlan',{}),/NAME_EXISTING_SCOPE_REQUIRED/);assert.equal(f.calls.length,1);
 const legacy=authorization();legacy.nameWindow=legacy.nameExtendedWindow=legacy.nameCorrection.windowId;
 const old=await fixture({authorization:legacy});await old.driver.request('AvanzarLote',request);assert.equal(old.calls[0].request.timeout,30000);
});
test('DOC130 E2E: error de transporte detiene sin retry y no filtra detalle privado',async()=>{const f=await fixture({fail:true});await assert.rejects(f.driver.request('CorregirNombreArchivo',input()),e=>/Sin reintento/.test(e.message)&&!e.message.includes('PRIVATE_TRANSPORT'));assert.equal(f.calls.length,1);});
test('DOC130 E2E: contrato cerrado y respuesta incompatible se rechazan',async()=>{assert.throws(()=>nameCorrectionRequest({...input(),empresa:'2'},true),/CONTRACT_INVALID/);assert.throws(()=>nameCorrectionRequest({...input(),revisionArchivoEsperada:0},true),/REVISION_INVALID/);const f=await fixture({result:{...result(),versionCorreccion:2}});await assert.rejects(f.driver.request('CorregirNombreArchivo',input()),/NAME_RESPONSE_INVALID/);assert.equal(f.calls.length,1);});
test('DOC130 E2E: ventana de lectura no concede corrección',async()=>{const grant=authorization();grant.effects=false;grant.discardable=false;grant.nameCorrection.write=false;const f=await fixture({authorization:grant,readOnly:true});await assert.rejects(f.driver.request('CorregirNombreArchivo',input()),/READONLY_OPERATION_REQUIRED/);assert.equal(f.calls.length,0);});
test('DOC130 E2E: roundtrip compuesto conserva original/intentos y no solicita otro efecto',async()=>{
 const requests=[],snapshots=[{original:{hash:'synthetic',nombre:'original.pdf'},detencion:1,correcciones:[],intentos:[]},{original:{hash:'synthetic',nombre:'original.pdf'},detencion:1,correcciones:[{version:1}],intentos:[]}];
 const driver={request:async(op,payload)=>{requests.push(op);return op==='CorregirNombreArchivo'?result():{nombreEfectivo:'corregido.pdf',resultadoOperacion:{claveOperacion:payload.claveOperacion}};},reopen:async()=>requests.push('reopen')};
 const proof=await runNameCorrectionRoundTrip(driver,{snapshotNombre:async()=>snapshots.shift()},input(),authorization());assert.equal(proof.status,'PASS');assert.deepEqual(requests,['CorregirNombreArchivo','reopen','ConsultarCorreccionNombre']);
});
test('DOC130 E2E: controles nuevos emiten exclusivamente SELECT con referencias acotadas',async()=>{const calls=[];const controls=createSelectControls(async(origin,sql,args)=>{calls.push({origin,sql,args});return sql.includes('origen_doc')?[{archivo_id:'30'}]:sql.includes('detencion_solicitada')?[{detencion_solicitada:1}]:[];});await controls.snapshotNombre('20','30');assert.equal(calls.length,4);for(const c of calls){assert.equal(c.origin,'RA');assert.match(c.sql,/^SELECT /);assert.doesNotMatch(c.sql,/FOR UPDATE|INSERT|UPDATE|DELETE/);assert.equal(c.args[0],'20');}});
