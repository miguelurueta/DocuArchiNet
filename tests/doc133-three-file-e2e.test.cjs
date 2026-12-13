'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const api=require('../tools/e2e/tests/support/doc133-three-file-e2e.cjs'),shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const copy=value=>JSON.parse(JSON.stringify(value)),guid=()=>crypto.randomBytes(16).toString('hex');
function scenario(){
 const fixture={planId:'101',lotId:'501',rootId:'601',files:['701','702','703'],expedientId:'801',relationId:'901'},m={windowId:guid(),fixtureRunId:guid(),baseUrl:'http://localhost:8138/GestionDocumental-Docuarchi.net/'};
 const proof={Estado:'INCIERTO',DocumentoId:'1001',InventarioId:'1101'},sibling={Estado:'CONFIRMADO',DocumentoId:'1002',InventarioId:'1102'};
 const view={lot:{lote_id:'501',plan_id:'101',total_archivos:'3',total_raices:'1',detencion_solicitada:'1',revision:10,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'}),config_doc:JSON.stringify({PerfilId:'24',VersionId:'38'})},roots:[{raiz_id:'601',datos_doc:JSON.stringify({NombreOriginal:'DOC120-'+m.fixtureRunId+'-RES'}),identidad_expediente_doc:JSON.stringify({ExpedienteId:'801'})}],files:[{archivo_id:'701',raiz_id:'601',cliente_archivo_id:'a1',estado_recepcion:'RECIBIDO',estado_efecto:'INCIERTO',intento_activo_id:'1201',resultado_doc:JSON.stringify(proof)},{archivo_id:'702',raiz_id:'601',cliente_archivo_id:'a2',estado_recepcion:'RECIBIDO',estado_efecto:'COMPLETADO',resultado_doc:JSON.stringify(sibling)},{archivo_id:'703',raiz_id:'601',cliente_archivo_id:'a3',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null}],attempts:[{intento_id:'1201',archivo_id:'701',fase:'ALMACENAR',estado:'INCIERTO',fin_utc:null,evidencia_doc:JSON.stringify(proof)},{intento_id:'1202',archivo_id:'702',fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'synthetic',evidencia_doc:JSON.stringify(sibling)}],events:[{evento_id:'1301',accion:'RESERVAR_INTENTO',detalle_doc:'synthetic-original-history'}]};
 const claim={windowId:m.windowId,loteId:'501',archivoId:'701',intentoId:'1201',argumentType:'RutaArchivoAlmacenar',copySha256:require('../tools/e2e/scripts/support/doc133-restoration-fixture-candidate.cjs').contentSha256,writerCompleted:false};
 const target={intentoId:'1201',documentoId:'1001',inventarioId:'1101'};
 return{fixture,m,view,claim,target};
}
test('DOC133 three-file provisioner explicitly creates three receipts and materializations without storing',async()=>{
 for(const scenario of ['TWO_FILES','RECOVERY_THREE_FILE_E2E']){
  const count=scenario==='TWO_FILES'?2:3,calls=[];let names;
  const driver={refreshToken:async()=>{},pages:async(lot,kind)=>kind==='RAICES'?[{idCliente:'r1',recursoId:'601',revision:1}]:names.map((nombre,i)=>({idCliente:'a'+(i+1),recursoId:String(701+i),revision:2})),receive:async(lot,file,bytes,name)=>calls.push({operation:'receive',file:file.recursoId,name}),request:async(operation,payload)=>{
   calls.push({operation,payload});if(operation==='AbrirImportacion')return{nivelRef:'7'};
   if(operation==='PrepararPlan'){names=payload.archivos.map(row=>row.nombre);assert.equal(names.length,count);return{planId:'101',revision:1,planHash:'a'.repeat(64),resultado:{PuedeConfirmar:true,UnidadesElegibles:[{}]},snapshot:{PerfilId:'24',VersionId:'38'}};}
   if(operation==='ConfirmarPlan')return{loteId:'501'};
   if(operation==='AvanzarLote'){assert.ok(['CREAR_EXPEDIENTE','MATERIALIZAR_VALORES'].includes(payload.fase));return{estado:'CONFIRMADO',expedienteId:'801',relacionNivelId:'901'};}throw Error('UNEXPECTED_TEST_OPERATION');
  }};
  const result=await shared.prepareFileReservationFixture(driver,{nivelRef:'7',versionId:'38'},Buffer.alloc(677),guid(),()=>{},async()=>{},scenario);
  assert.equal(result.files.length,count);assert.equal(calls.filter(c=>c.operation==='receive').length,count);assert.equal(calls.filter(c=>c.payload?.fase==='MATERIALIZAR_VALORES').length,count);assert.equal(calls.filter(c=>c.payload?.fase==='CREAR_EXPEDIENTE').length,1);assert.equal(calls.some(c=>c.payload?.fase==='ALMACENAR'),false);
 }
 await assert.rejects(shared.prepareFileReservationFixture({}, {},Buffer.alloc(677),guid(),()=>{},async()=>{},'FOUR_FILES'),/SCENARIO_INVALID/);
});
test('DOC133 three-file initial seal requires its own uncertain, confirmed and pending identities',()=>{
 const s=scenario();assert.deepEqual(api.assertInitial(s.view,s.fixture,s.m,s.claim),s.target);
 for(const change of [s=>s.view.lot.total_archivos='2',s=>s.view.files[2].estado_efecto='COMPLETADO',s=>s.view.files[0].estado_efecto='COMPLETADO',s=>s.claim.archivoId='702',s=>s.fixture.lotId='83']){const f=scenario();change(f);assert.throws(()=>api.assertInitial(f.view,f.fixture,f.m,f.claim),/DOC133_THREE_/);}
});
test('DOC133 continuity changes only lot control and adds its event, preserving every document and attempt',()=>{
 const s=scenario(),after=copy(s.view);after.lot.detencion_solicitada='0';after.lot.revision++;after.events.push({evento_id:'1302',accion:'CONTINUAR_PENDIENTES_V1'});api.assertContinuity(s.view,after);
 for(const change of [v=>v.files[0].estado_efecto='COMPLETADO',v=>v.files[2].intento_activo_id='999',v=>v.attempts[0].estado='CONFIRMADO',v=>v.events[0].detalle_doc='changed']){const invalid=copy(after);change(invalid);assert.throws(()=>api.assertContinuity(s.view,invalid),/DOC133_THREE_/);}
});
test('DOC133 storage and repair assertions preserve history, siblings and exactly one storage attempt per file',()=>{
 const s=scenario(),stored=copy(s.view),third={Estado:'CONFIRMADO',DocumentoId:'1003',InventarioId:'1103'};stored.files[2].estado_efecto='COMPLETADO';stored.files[2].resultado_doc=JSON.stringify(third);stored.attempts.push({intento_id:'1203',archivo_id:'703',fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'synthetic'});api.assertStored(s.view,stored,s.fixture);
 const repaired=copy(stored);repaired.files[0].estado_efecto='COMPLETADO';repaired.files[0].intento_activo_id=null;repaired.files[0].resultado_doc=JSON.stringify({Estado:'CONFIRMADO',DocumentoId:'1001',InventarioId:'1101'});api.assertRestored(stored,repaired,s.fixture,s.target);
 const repeated=copy(repaired);repeated.attempts.push({intento_id:'1204',archivo_id:'701',fase:'ALMACENAR'});assert.throws(()=>api.assertRestored(stored,repeated,s.fixture,s.target),/WRITER_COUNT/);
 const changed=copy(stored);changed.files[1].resultado_doc='{}';assert.throws(()=>api.assertStored(s.view,changed,s.fixture),/PROTECTED/);
});
function request(m,operation,payload){return{url:()=>m.baseUrl+'webservice/WebServiceImportacionCarpetas.asmx/'+operation,method:()=> 'POST',postDataJSON:()=>({solicitud:payload})};}
test('DOC133 UI gate requires an explicit decision, exact resource, revision and closed payload before a single send',()=>{
 const s=scenario(),gate=api.createGate(s.m,s.fixture,s.target),payload={loteId:'501',recursoId:'703',fase:'ALMACENAR',revisionEsperada:5,claveOperacion:'web_'+guid()};
 assert.equal(gate.allow(request(s.m,'AvanzarLote',payload)),false);gate.arm('AvanzarLote',5);
 for(const change of [{recursoId:'701'},{loteId:'83'},{revisionEsperada:4},{fase:'MATERIALIZAR_VALORES'},{actorRef:'141'}])assert.equal(gate.allow(request(s.m,'AvanzarLote',{...payload,...change})),false);
 assert.equal(gate.allow(request(s.m,'AvanzarLote',payload)),true);assert.equal(gate.allow(request(s.m,'AvanzarLote',payload)),false);assert.throws(()=>gate.arm('AvanzarLote',5),/REPEATED/);
});
test('DOC133 lost acknowledgement sends once, verifies server success, suppresses only its reply and forbids replay',async()=>{
 for(const operation of ['ContinuarPendientesSeguros','RestaurarMetadatosDocumento']){
  const s=scenario(),gate=api.createGate(s.m,s.fixture,s.target),payload=operation==='ContinuarPendientesSeguros'?{loteId:'501',archivoId:'703',pagina:1,tamanoPagina:25,observacion:'synthetic',revisionEsperada:10,claveOperacion:guid()}:{loteId:'501',intentoId:'1201',observacion:'synthetic',revisionEsperada:10,claveOperacion:guid()},r=request(s.m,operation,payload);gate.arm(operation,10,true);assert.equal(gate.allow(r),true);
  let sends=0,aborts=0;const route={fetch:async options=>{sends++;assert.equal(options.maxRetries,0);assert.equal(options.maxRedirects,0);return{status:()=>200,json:async()=>({d:{ok:true,datos:{loteId:'501',claveOperacion:payload.claveOperacion,repeticion:false,verificado:true,documentoId:'1001',inventarioId:'1101'}}})};},abort:async()=>aborts++};
  await gate.handle(route,r);assert.equal(sends,1);assert.equal(aborts,1);assert.equal(gate.acks[operation].suppressed,true);await assert.rejects(gate.handle(route,r),/RESPONSE_UNBOUND/);assert.equal(sends,1);assert.equal(gate.allow(r),false);
 }
});
test('DOC133 three-file authorization binds explicit UI effects and rejects an enlarged budget',()=>{
 const s=scenario();s.m.fixtureScope={version:1,issueKey:'DOC-133',kind:'RESTORATION_FIXTURE',windowId:s.m.windowId,fixtureRunId:s.m.fixtureRunId,expiresUtc:new Date(Date.now()+3600000).toISOString().replace('Z','0000Z')};const x={m:s.m,manifestSha256:'a'.repeat(64)},a={version:1,authorized:true,windowId:s.m.windowId,fixtureRunId:s.m.fixtureRunId,environment:'LOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'7',scope:'THREE_FILE_RECOVERY_UI_E2E',manifestSha256:x.manifestSha256,maximum:api.MAXIMUM};api.authorize(x,a);
 for(const change of [{authorized:false},{scope:'PROVISION_RESTORATION_FIXTURE'},{maximum:{...api.MAXIMUM,newDocuments:4}},{windowId:guid()}])assert.throws(()=>api.authorize(x,{...a,...change}),/AUTHORIZATION_REQUIRED/);
});
test('DOC133 acknowledgement hook runs only after the shared budget authorizes the browser mutation',async()=>{
 const {createBudget}=require('../tools/e2e/tests/support/doc131-egresos.cjs');for(const allowed of [false,true]){
  let handler,hooks=0,continued=0,aborted=0;const context={route:async(pattern,fn)=>handler=fn,request:{},close:async()=>{}},browser={newContext:async()=>context};
  const budget=createBudget(browser,async()=>[],{allowBrowserMutation:()=>allowed,handleBrowserMutation:async()=>hooks++});await budget.browser.newContext({});
  const r={url:()=> 'http://localhost:8138/app/webservice/WebServiceImportacionCarpetas.asmx/RestaurarMetadatosDocumento',method:()=> 'POST'},route={request:()=>r,continue:async()=>continued++,abort:async()=>aborted++};await handler(route);assert.equal(hooks,allowed?1:0);assert.equal(continued,0);assert.equal(aborted,allowed?0:1);assert.equal(budget.snapshot().http,1);budget.dispose();
 }
});
test('DOC133 uncertain storage accepts three identities only when the same explicit three-file window is armed',async()=>{
 const s=scenario(),grant={environment:true,account:true,effects:true,discardable:true,select:true,doc133Laboratory:{issueKey:'DOC-133',windowId:s.m.windowId,loteId:'501',raizId:'601',archivoIds:s.fixture.files,restorationWindowId:s.m.windowId,restorationArchivoId:'701'}},data={loteId:'501',raizId:'601',archivoId:'701',intentoId:'1201',fase:'ALMACENAR',estado:'INCIERTO',codigo:'RESULTADO_INCIERTO',repeticion:false,expedienteId:'801',relacionNivelId:'901',gabineteId:'10',documentoId:'1001',inventarioId:'1101'};let sends=0;
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async()=>{sends++;return{status:()=>409,json:async()=>({d:{ok:false,codigo:'RESULTADO_INCIERTO',datos:data}})};}}}},driver=shared.createDriver(auth,{baseUrl:s.m.baseUrl},grant);await driver.refreshToken();const p={loteId:'501',recursoId:'701',fase:'ALMACENAR',revisionEsperada:4,claveOperacion:guid()};
 await assert.rejects(driver.request('AvanzarLote',p,'DOC133_RESTORATION_UNCERTAIN'),/SCOPE_REQUIRED/);assert.equal(sends,0);grant.doc133Laboratory.threeFileWindowId=s.m.windowId;assert.equal((await driver.request('AvanzarLote',p,'DOC133_RESTORATION_UNCERTAIN')).estado,'INCIERTO');assert.equal(sends,1);
});
test('DOC133 three-file runtime budget stays distinct from the prior two-file scenarios',()=>{
 const fs=require('node:fs'),path=require('node:path'),runtime=require('../tools/e2e/scripts/support/doc133-laboratory-runtime.cjs'),windowId=guid(),dir=path.join(runtime.ROOT,'.tmp','doc133-lab-'+windowId),site=path.join(dir,'site');fs.mkdirSync(site,{recursive:true});
 const m={version:1,issueKey:'DOC-133',windowId,fixtureRunId:guid(),runtimeRoot:site,siteName:'DOC133Lab-'+windowId,poolName:'DOC133Lab-'+windowId,baseUrl:'http://localhost:8138/GestionDocumental-Docuarchi.net/',binding:'127.0.0.1:8138:localhost',actorRef:'141',ambitoRef:'2',preserveResources:true,maximumPlans:1,maximumLots:1,maximumExpedients:1,maximumDocuments:3,purpose:'RECOVERY_THREE_FILE_E2E'},file=path.join(dir,'laboratory.json');
 fs.writeFileSync(file,JSON.stringify(m));assert.equal(runtime.manifest(file).maximumDocuments,3);fs.writeFileSync(file,JSON.stringify({...m,purpose:'RESTORATION_INTEGRATION'}));assert.throws(()=>runtime.manifest(file),/BUDGET_CHANGED/);fs.writeFileSync(file,JSON.stringify({...m,maximumDocuments:4}));assert.throws(()=>runtime.manifest(file),/BUDGET_CHANGED/);
});
test('DOC133 page reload budget is explicit while prior callers retain the600HTTP ceiling',async()=>{
 const {createBudget}=require('../tools/e2e/tests/support/doc131-egresos.cjs');
 for(const maximum of [600,1800]){let sent=0;const browser={newContext:async()=>({route:async()=>{},request:{post:async()=>{sent++;return{};}},close:async()=>{}})},budget=createBudget(browser,async()=>[],maximum===1800?{maximumHttp:maximum}:{}),context=await budget.browser.newContext({});for(let i=0;i<maximum;i++)await context.request.post('synthetic-only',{});await assert.rejects(context.request.post('synthetic-only',{}),/LIMIT_HTTP/);assert.equal(sent,maximum);assert.equal(budget.snapshot().http,maximum);budget.dispose();}
 assert.throws(()=>createBudget({},async()=>[],{maximumHttp:1801}),/HTTP_LIMIT_INVALID/);
});
