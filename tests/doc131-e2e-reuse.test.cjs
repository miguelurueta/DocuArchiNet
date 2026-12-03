'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const history=require('../tools/e2e/tests/support/doc131-diagnostico.cjs');
const {createDriver}=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const manifest=()=>({version:1,issueKey:'DOC-131',windowId:'a'.repeat(32),actorRef:'1',ambitoRef:'2',dllSha256:'d'.repeat(64),loteId:'20',archivoId:'30',rechazoOperacionId:'b'.repeat(32),confirmacionOperacionId:'c'.repeat(32)});
const profile=()=>({baseUrl:'https://test.invalid/app/',module:'GESTOR',ignoreHttpsErrors:false,timeoutMilliseconds:30000,odbcDsn:'synthetic-ra',docuarchiOdbcDsn:'synthetic-da',nivelRef:'7',versionId:'8',mode:'LOTE',pdfFixture:'doc111-carga-individual.pdf',rootNames:['DOC131-'+ 'a'.repeat(12)+'-root','unused'],expectations:[1,2].map(()=>({codigo:'x',nombre:'x',tipologiaId:'9',indices:[{referencia:'1',tipo:'TEXTO',valor:'x'}]}))});
const grant=()=>({environment:true,account:true,select:true,effects:false,discardable:false,diagnosticWindow:{...manifest(),nivelRef:'7'}});
const request=()=>({nivelRef:'7',loteId:'20',tipoRecurso:'ARCHIVO',recursoId:'30',operacionId:'b'.repeat(32),tamanoPagina:1});
test('DOC132 E2E: rechazo planificado requiere permiso explícito y conserva negocio con un solo envío',async()=>{
 const correction={loteId:'20',archivoId:'30',revisionArchivoEsperada:1},observations=[],scope={issueKey:'DOC-132',windowId:'a'.repeat(32),loteId:'20',archivoId:'30'},grant={environment:true,account:true,select:true,effects:true,discardable:true,diagnosticFaultWindow:scope.windowId,listingWindow:scope.windowId,nameCorrection:scope};let requests=0;
 const controls={snapshot:async()=>({synthetic:'unchanged'}),snapshotNombre:async()=>({version:0})},driver={request:async(op,p)=>{requests++;assert.equal(op,'CorregirNombreArchivo');assert.equal(p.revisionArchivoEsperada,2);observations.push({operation:op,ok:false,httpStatus:409,persistence:'REGISTRADO',operationId:'b'.repeat(32)});throw Object.assign(Error('DOC111_OPERATION_NOT_CONFIRMED'),{operation:op,httpStatus:409,serverCode:'CONFLICTO_REVISION'});}};
 await assert.rejects(history.proveExpectedStaleCorrection({driver,controls,correction,grant:{...grant,diagnosticFaultWindow:'c'.repeat(32)},observations}),/AUTHORIZATION_REQUIRED/);assert.equal(requests,0);
 const result=await history.proveExpectedStaleCorrection({driver,controls,correction,grant,observations});assert.equal(requests,1);assert.equal(result.newEffects,0);assert.equal(result.operationId,'b'.repeat(32));
});
test('DOC132 E2E: ventana correctiva reutiliza lector DOC131, exige causa y no produce efectos',async()=>{
 const m={...manifest(),version:3,issueKey:'DOC-132',producerWindowId:'e'.repeat(32),rechazoCerteza:'INCIERTO',rechazoCodigo:'CONFLICTO_REVISION',expectedCause:'CONFLICTO_REVISION'},p={...profile(),rootNames:['DOC132'+'e'.repeat(12)+'-20261202','UNUSED-NOT-SENT']};
 assert.equal(history.validateWindow(m,p).issueKey,'DOC-132');
 const a={environment:true,account:true,select:true,effects:false,discardable:false,listingWindow:m.windowId,diagnosticWindow:{...m,nivelRef:p.nivelRef}};
 history.assertScope(a,request());assert.throws(()=>history.assertScope({...a,listingWindow:'f'.repeat(32)},request()),/AUTHORIZATION_REQUIRED/);assert.throws(()=>history.validateWindow({...m,expectedCause:'PRIVATE_UNKNOWN'},p),/WINDOW_INVALID/);
 let requests=0,selects=0;const query=async(origin,sql,args)=>{selects++;assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/FOR UPDATE|\b(?:UPDATE|INSERT|DELETE)\b/);return sql.includes('ra_integracion_lote ')?[{solicitante_ref:'1',ambito_ref:'2',nivel_ref:'7'}]:sql.includes('ra_integracion_raiz WHERE')?[{datos_doc:JSON.stringify({NombreOriginal:p.rootNames[0]})}]:sql.includes('ra_integracion_intento WHERE')?[{fase:'ALMACENAR',estado:'CONFIRMADO'}]:[];};
 const d={reopen:async()=>{},request:async(op,r)=>{requests++;assert.equal(op,'ConsultarDiagnosticosImportacion');return {disponible:true,hastaId:'9',siguienteCursor:null,elementos:r.antesDeId?[]:[{diagnosticoId:'9',operacionId:r.operacionId,loteId:'20',archivoId:'30',codigo:r.operacionId===m.rechazoOperacionId?'CONFLICTO_REVISION':'OK',clasificacion:'RECHAZO_CONOCIDO',fase:'ALMACENAMIENTO',certezaObservada:r.operacionId===m.confirmacionOperacionId?'CONFIRMADO':'INCIERTO',incidencias:[]}]};}};
 const result=await history.runReadWindow({driver:d,query,manifest:m,profile:p});assert.equal(result.expectedCauseVerified,true);assert.equal(result.newEffects,0);assert.equal(requests,4);assert.equal(selects,10);
 await assert.rejects(history.runReadWindow({driver:d,query,manifest:{...m,expectedCause:'VALOR_DOCUMENTAL_NO_COINCIDE'},profile:p}),/EXPECTED_CAUSE_NOT_PROVEN/);assert.equal(requests,5,'Primer fallo inesperado detiene sin repetir consulta ni avanzar');
});
async function driver(options={}){
 const calls=[],auth={page:{locator:()=>({getAttribute:async()=>'synthetic'})},context:{request:{post:async(url,r)=>{calls.push({url,r});if(options.fail)throw Error('PRIVATE_SENTINEL');return {status:()=>200,json:async()=>({ok:true,codigo:'OK',datos:{disponible:true,elementos:[]}})};}}}};
 const d=createDriver(auth,profile(),options.grant||grant(),{readOnly:true});await d.refreshToken();return {d,calls};
}
test('DOC131 E2E: un PASS acotado conserva la parada anterior y no acredita escenarios ajenos',()=>{
 const cases=require('../tools/e2e/fixtures/doc131-diagnostic-cases.json');assert.equal(cases.status,'ACCEPTED_WITH_LIMITS');assert.equal(cases.acceptance.decision,'acepto');assert.equal(cases.acceptance.additionalRealRuns,false);assert.deepEqual(cases.acceptance.acceptedRealLimits,['D02','D03','D04','D05']);assert.equal(cases.automaticRetries,0);assert.equal(cases.firstUnexpectedFailureStops,true);assert.deepEqual(cases.cases.map(c=>c.id),['D01','D02','D03','D04','D05']);assert.equal(cases.readSubset.newEffects,0);
 assert.equal(cases.evidenceWindows[0].status,'CONSUMED_STOPPED');const current=cases.evidenceWindows[1];assert.equal(current.status,'CONSUMED_PASS');assert.equal(current.documents,1);assert.equal(current.singleWriter,true);assert.equal(current.lostAck,false);assert.equal(current.otherAccount,false);assert.equal(current.reopenUnchanged,false);assert.equal(cases.cases[0].real,'EXECUTED_BOUNDED');assert.ok(cases.cases.slice(1).every(c=>c.real==='PARTIAL'&&c.pending.length>0));
});
test('DOC131 E2E: manifiesto cerrado excluye recursos consumidos y otro ticket',()=>{
 assert.equal(history.validateWindow(manifest(),profile()).issueKey,'DOC-131');for(const extra of [{issueKey:'DOC-130'},{loteId:'64'},{secret:'private'},{confirmacionOperacionId:'b'.repeat(32)}])assert.throws(()=>history.validateWindow({...manifest(),...extra},profile()));
 assert.throws(()=>runner.parseArgs(['--profile','x','--scenario','LOTE','--diagnostic-profile','y','--name-profile','z']),/HISTORY_ARGUMENT_INVALID/);
});
test('DOC131 E2E: check no solicita consola, credenciales ni red',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'doc131-check-'));try{
  const p=path.join(dir,'profile.json'),m=path.join(dir,'window.json');fs.writeFileSync(p,JSON.stringify(profile()));fs.writeFileSync(m,JSON.stringify(manifest()));
  await runner.main(['--check','--profile',p,'--scenario','LOTE','--diagnostic-profile',m],{requireInteractiveConsole(){throw Error('console not expected');}});
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('DOC131 E2E: rechazo antes de HTTP por autoridad, recurso o operación ajenos',async()=>{
 for(const payload of [{...request(),recursoId:'31'},{...request(),nivelRef:'8'},{...request(),operacionId:'e'.repeat(32)},{...request(),usuarioRef:'999'}]){const f=await driver();await assert.rejects(f.d.request('ConsultarDiagnosticosImportacion',payload),/HISTORY_SCOPE_REQUIRED/);assert.equal(f.calls.length,0);}
 const g=grant();delete g.diagnosticWindow;const f=await driver({grant:g});await assert.rejects(f.d.request('ConsultarDiagnosticosImportacion',request()),/HISTORY_AUTHORIZATION_REQUIRED/);assert.equal(f.calls.length,0);
});
test('DOC131 E2E: una lectura usa transporte actual; timeout sin replay ni detalle privado',async()=>{
 const f=await driver();await f.d.request('ConsultarDiagnosticosImportacion',request());assert.equal(f.calls.length,1);assert.equal(f.calls[0].r.maxRetries,0);assert.equal(f.calls[0].r.maxRedirects,0);
 await assert.rejects(f.d.request('AvanzarLote',{}),/READONLY_OPERATION_REQUIRED/);assert.equal(f.calls.length,1);
 const failed=await driver({fail:true});await assert.rejects(failed.d.request('ConsultarDiagnosticosImportacion',request()),e=>!e.message.includes('PRIVATE_SENTINEL'));assert.equal(failed.calls.length,1);
});
test('DOC131 E2E: segmento completo solo lee y detecta cambios de negocio',async()=>{
 const m=manifest();let requests=0,selects=0,reopened=0;
 const schema=require('./Fixtures/ProduccionDocumental/doc111-esquema-instalado-mysql51.json');
 const columns=new Map();for(const c of schema.Columnas){if(!columns.has(c.TABLE_NAME))columns.set(c.TABLE_NAME,new Set());columns.get(c.TABLE_NAME).add(c.COLUMN_NAME);}
 const query=async(origin,sql,args)=>{
  selects++;assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/FOR UPDATE|\b(?:INSERT|UPDATE|DELETE)\b/);assert.deepEqual(args,['20']);
  const aliases=new Map();for(const t of sql.matchAll(/\b(?:FROM|JOIN) (ra_integracion_\w+)(?: (?!WHERE\b|INNER\b|JOIN\b)([a-z]\w*))?/g)){assert.ok(columns.has(t[1]));aliases.set(t[2]||t[1],t[1]);}
  for(const r of sql.matchAll(/\b([a-z]\w*)\.(\w+)\b/g))assert.ok(columns.get(aliases.get(r[1]))?.has(r[2]),'Columna ajena al esquema: '+r[0]);
  const bare=/\bWHERE (\w+)=\?/.exec(sql);if(bare)assert.ok(aliases.size===1&&columns.get([...aliases.values()][0]).has(bare[1]),'Columna inexistente en control SELECT: '+bare[1]);
  return sql.includes('ra_integracion_lote ')?[{solicitante_ref:'1',ambito_ref:'2',nivel_ref:'7'}]:[];
 };
 const d={reopen:async lot=>{assert.equal(lot,'20');reopened++;},request:async(op,r)=>{requests++;assert.equal(op,'ConsultarDiagnosticosImportacion');return {disponible:true,hastaId:'9',siguienteCursor:null,elementos:r.antesDeId?[]:[{diagnosticoId:'9',operacionId:r.operacionId,loteId:'20',archivoId:'30',clasificacion:'RECHAZO_CONOCIDO',fase:'ALMACENAMIENTO',certezaObservada:r.operacionId===m.confirmacionOperacionId?'CONFIRMADO':'NO_INICIADO'}]};}};
 const result=await history.runReadWindow({driver:d,query,manifest:m,profile:profile()});assert.equal(requests,4);assert.equal(selects,10);assert.equal(reopened,1);assert.equal(result.newEffects,0);assert.ok(history.safeResult('DOC111_HISTORY_RESULT='+JSON.stringify(result),m));assert.equal(history.safeResult('DOC111_HISTORY_RESULT='+JSON.stringify({...result,historyRead:false}),m),null);
});
