'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{randomBytes}=require('node:crypto'),api=require('../tools/e2e/tests/support/doc133-three-file-continuation.cjs');
const copy=x=>JSON.parse(JSON.stringify(x)),id=()=>randomBytes(16).toString('hex');
function scope(){const owner={version:1,windowId:api.OWNER,purpose:'RECOVERY_THREE_FILE_E2E',fixtureRunId:id(),runtimeRoot:'synthetic/site',baseUrl:'http://localhost:8138/app/'};const m={version:3,purpose:'RECOVERY_THREE_FILE_EXISTING_E2E',windowId:id(),runtimeWindowId:api.OWNER,fixtureRunId:owner.fixtureRunId,runtimeRoot:owner.runtimeRoot,baseUrl:owner.baseUrl,fixture:copy(api.FIXTURE),maximum:api.MAXIMUM,maximumPlans:0,maximumLots:0,maximumExpedients:0,maximumDocuments:1};return{m,owner,result:{status:'STOPPED',code:'DOC111_REOPEN_FAILED',runtimeRestored:true}};}
test('existing continuation binds only the preserved three-file fixture and grants no new provisioning',()=>{
 const s=scope();api.validateRuntime(s.m,s.owner,copy(api.FIXTURE),s.result);
 for(const change of [m=>m.fixture.lotId='83',m=>m.runtimeWindowId=id(),m=>m.maximumLots=1,m=>m.maximumDocuments=2,m=>m.maximum={...api.MAXIMUM,storageCalls:2},m=>m.purpose='RECOVERY_THREE_FILE_E2E']){const s=scope();change(s.m);assert.throws(()=>api.validateRuntime(s.m,s.owner,copy(api.FIXTURE),s.result),/DOC133_THREE_/);}
 const s2=scope();s2.result.runtimeRestored=false;assert.throws(()=>api.validateRuntime(s2.m,s2.owner,copy(api.FIXTURE),s2.result),/DOC133_THREE_/);
});
test('existing continuation authorization binds a new manifest and the repair-first operation scope',()=>{
 const {m}=scope(),x={m,manifestSha256:'a'.repeat(64)},a={version:1,authorized:true,windowId:m.windowId,fixtureRunId:m.fixtureRunId,manifestSha256:x.manifestSha256,environment:'LOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'7',scope:'THREE_FILE_EXISTING_REPAIR_THEN_CONTINUE',maximum:api.MAXIMUM};api.authorize(x,a);
 for(const change of [{authorized:false},{windowId:api.OWNER},{scope:'THREE_FILE_RECOVERY_UI_E2E'},{maximum:{...api.MAXIMUM,newDocuments:2}}])assert.throws(()=>api.authorize(x,{...a,...change}),/AUTHORIZATION_REQUIRED/);
});
test('repair before storage preserves both siblings and attempts and requires the original document identity and pause',()=>{
 const f=api.FIXTURE,target={documentoId:f.documentoId,inventarioId:f.inventarioId},before={lot:{detencion_solicitada:'1'},files:[{archivo_id:f.files[0],estado_efecto:'INCIERTO',intento_activo_id:f.intentoId,resultado_doc:JSON.stringify({Estado:'INCIERTO',DocumentoId:f.documentoId,InventarioId:f.inventarioId})},{archivo_id:f.files[1],estado_efecto:'COMPLETADO'},{archivo_id:f.files[2],estado_efecto:'NO_INICIADO'}],attempts:[{archivo_id:f.files[0],intento_id:f.intentoId,estado:'INCIERTO'},{archivo_id:f.files[1],intento_id:'27371',estado:'CONFIRMADO'}],roots:[{raiz_id:f.rootId,identidad_expediente_doc:'stable'}],events:[{evento_id:'1'}]};
 const after=copy(before);after.files[0].estado_efecto='COMPLETADO';after.files[0].intento_activo_id=null;after.files[0].resultado_doc=JSON.stringify({Estado:'CONFIRMADO',DocumentoId:f.documentoId,InventarioId:f.inventarioId});after.attempts[0].estado='CONFIRMADO';after.events.push({evento_id:'2'});api.assertRepair(before,after,f,target);
 for(const change of [v=>v.lot.detencion_solicitada='0',v=>v.files[2].estado_efecto='COMPLETADO',v=>v.attempts.push({archivo_id:f.files[0]}),v=>v.attempts[1].estado='INCIERTO',v=>v.events.shift(),v=>v.files[0].resultado_doc='{}']){const v=copy(after);change(v);assert.throws(()=>api.assertRepair(before,v,f,target),/DOC133_THREE_/);}
});
test('final continuation rejects duplicate writers or a changed repaired identity',()=>{
 const f=api.FIXTURE,target={documentoId:f.documentoId,inventarioId:f.inventarioId},view={files:f.files.map((archivo_id,i)=>({archivo_id,estado_efecto:'COMPLETADO',intento_activo_id:null,resultado_doc:JSON.stringify({Estado:'CONFIRMADO',DocumentoId:i===0?f.documentoId:String(20000+i),InventarioId:i===0?f.inventarioId:String(40000+i)})})),attempts:f.files.map(archivo_id=>({archivo_id,fase:'ALMACENAR'}))};api.assertFinal(view,f,target);
 for(const change of [v=>v.attempts.push({archivo_id:f.files[0],fase:'ALMACENAR'}),v=>v.files[2].estado_efecto='NO_INICIADO',v=>v.files[0].resultado_doc=JSON.stringify({Estado:'CONFIRMADO',DocumentoId:'1',InventarioId:'2'})]){const v=copy(view);change(v);assert.throws(()=>api.assertFinal(v,f,target),/DOC133_THREE_/);}
});
test('storage-only finish admits neither another repair nor another continuation budget',()=>{
 const s=scope();Object.assign(s.m,{finishStorage:true,recoveryWindowId:api.RECOVERY,recoveryHashes:{'e2e-result.json':'710283fd82b7d9cc8c37eeda0c17cfb979991d69eb19f8aad86255055d464590'},maximum:api.MAXIMUM_FINISH});api.validateRuntime(s.m,s.owner,copy(api.FIXTURE),s.result);
 for(const key of ['continuations','restorations','poolRecycles']){const m=copy(s.m);m.maximum[key]=1;assert.throws(()=>api.validateRuntime(m,s.owner,copy(api.FIXTURE),s.result),/BUDGET/);}
});
test('the gate accepts the actual storage key generated by the production UI',()=>require('./support/doc120-importacion-browser.cjs').fixture(async page=>{
 await page.evaluate(()=>{window.received=true;window.twoFiles=true;const send=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(body){if(this.operation==='AvanzarLote'){window.doc133ObservedStorage=JSON.parse(body).solicitud;return;}return send.call(this,body);};});
 await require('./support/doc120-importacion-browser.cjs').consult(page);await page.getByRole('button',{name:'Ver acciones de archivo 79',exact:true}).click();await page.getByRole('button',{name:'Almacenar archivo 79',exact:true}).click();await page.waitForFunction(()=>!!window.doc133ObservedStorage);const payload=await page.evaluate(()=>window.doc133ObservedStorage),m={baseUrl:'http://localhost:8138/app/'},f={lotId:'29',files:['77','78','79']},gate=require('../tools/e2e/tests/support/doc133-three-file-e2e.cjs').createGate(m,f,{});
 assert.match(payload.claveOperacion,/^web_[a-f0-9]{32}$/);gate.arm('AvanzarLote',payload.revisionEsperada);assert.equal(gate.allow({url:()=>m.baseUrl+'webservice/WebServiceImportacionCarpetas.asmx/AvanzarLote',method:()=> 'POST',postDataJSON:()=>({solicitud:payload})}),true);
}));
test('a reopened independent pending file requires a fresh read-only capacity before its single storage',()=>require('./support/doc120-importacion-browser.cjs').fixture(async page=>{
 await page.evaluate(()=>{
  const send=XMLHttpRequest.prototype.send;window.doc133Stored=0;
  XMLHttpRequest.prototype.send=function(body){const request=JSON.parse(body).solicitud,op=this.operation;
   if(op==='ConsultarContinuidadSegura'||op==='AvanzarLote'){
    calls.push({operation:op,request});const data=op==='ConsultarContinuidadSegura'?{loteId:'76',revisionLote:10,estado:'PENDIENTE_VERIFICACION',detencionSolicitada:false,pagina:1,tamanoPagina:25,hayMas:false,puedeContinuar:false,motivo:'LOTE_NO_PAUSADO',excluidos:[],recursos:[{archivoId:'14971',raizId:'107',revisionArchivo:6,revisionRaiz:3,elegible:true,motivo:null}],observacion:'synthetic-only',caducaUtc:new Date(Date.now()+300000).toISOString()}:{loteId:'76',archivoId:'14971',raizId:'107',fase:'ALMACENAR',estado:'CONFIRMADO',codigo:'DOCUMENTO_CONFIRMADO',documentoId:'20000',inventarioId:'40000',gabineteId:'10'};
    if(op==='AvanzarLote')doc133Stored++;this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:data});queueMicrotask(()=>this.onload());return;
   }
   const ready=this.onload;this.onload=()=>{const raw=JSON.parse(this.responseText),d=raw.datos;
    if(op==='ConsultarLote')Object.assign(d,{estado:'PENDIENTE_VERIFICACION',revision:10,totalArchivos:3,hayIntentosActivos:false,hayIncertidumbre:true,procesamientoIndependiente:true,escritorVivo:false,detencionSolicitada:false,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','CONSULTAR_CONTINUIDAD_SEGURA','SOLICITAR_AVANCE']});
    if(op==='ConsultarRecursosLote'){d.revisionLectura=10;d.elementos=request.tipo==='RAICES'?[{recursoId:'107',nombre:'Synthetic',estado:'PARCIAL',expedienteId:'724',relacionNivelId:'1148',tieneIntentoActivo:false,revision:3}]:[{recursoId:'14971',raizId:'107',idCliente:'a3',nombre:'pending.pdf',estadoRecepcion:'RECIBIDO',estado:doc133Stored?'COMPLETADO':'NO_INICIADO',revision:6,valoresEfectivosFijados:true,tieneIntentoActivo:false}];d.totalOriginal=d.totalFiltrado=d.elementos.length;}
    this.responseText=JSON.stringify(raw);ready.call(this);};return send.call(this,body);
  };
 });
 await require('./support/doc120-importacion-browser.cjs').consult(page,'76');await page.getByRole('button',{name:'Ver acciones de archivo 14971',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Almacenar archivo 14971',exact:true}).count(),0);
 await page.getByRole('button',{name:'Revisar continuidad 14971',exact:true}).click();await page.getByRole('button',{name:'Almacenar archivo 14971',exact:true}).click();await page.waitForFunction(()=>doc133Stored===1);
 assert.deepEqual(await page.evaluate(()=>calls.filter(c=>['ConsultarContinuidadSegura','ContinuarPendientesSeguros','AvanzarLote'].includes(c.operation)).map(c=>c.operation)),['ConsultarContinuidadSegura','AvanzarLote']);
}));
