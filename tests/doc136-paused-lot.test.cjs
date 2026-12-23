'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const adapter=require('../tools/e2e/tests/support/doc136-paused-lot.cjs');
const scope=()=>({version:1,ticket:'DOC-136',windowId:'a'.repeat(32),baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',actorRef:'141',companyRef:'2',levelRef:'223',lotId:'87',totalFiles:1047,dllSha256:'400ad24f40a7414b7c3355b2fbb2f4cecc031c44f8f6570dfcb62cc95bb79a57',authorization:'USER_PAUSED_LOT87_FOR_QUERY_AND_RESUME_TEST',expiresUtc:new Date(Date.now()+3600000).toISOString()});
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const shot={lot:{lote_id:87,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'223'}),estado:'DETENIDO',revision:50,detencion_solicitada:1,total_archivos:1047},roots:[{raiz_id:99,datos_doc:'{}',identidad_expediente_doc:'{"ExpedienteId":"1"}',estado:'DETENIDO',revision:10}],files:Array.from({length:1047},(_,i)=>({archivo_id:i+1,raiz_id:99,estado_efecto:i<6?'COMPLETADO':'NO_INICIADO',resultado_doc:i<6?JSON.stringify({Estado:'CONFIRMADO',DocumentoId:String(100+i),InventarioId:String(200+i)}):null,intento_activo_id:null,revision:1})),attempts:[{intento_id:1,estado:'CONFIRMADO'}],events:[]};
 const state=()=>({loteId:'87',nivelRef:'223',totalArchivos:1047,revision:shot.lot.revision,estado:shot.lot.estado,detencionSolicitada:shot.lot.detencion_solicitada===1});
 const calls=[];
 const driver={refreshToken:async()=>{},reopen:async()=>{},request:async(op,p)=>{
  calls.push(op);assert.equal(p.loteId,'87');
  if(op==='ConsultarLote')return state();
  if(op==='ReanudarLote'){shot.lot.estado='EN_CURSO';shot.lot.detencion_solicitada=0;shot.lot.revision++;shot.roots[0].estado='EXPEDIENTE_CONFIRMADO';shot.roots[0].revision++;shot.events.push({accion:'REANUDAR_LOTE',codigo:'DETENCION_LEVANTADA'});return state();}
  if(op==='SolicitarDetencion'){shot.lot.estado='DETENIDO';shot.lot.detencion_solicitada=1;shot.lot.revision+=2;shot.roots[0].estado='DETENIDO';shot.roots[0].revision++;shot.events.push({accion:'SOLICITAR_DETENCION',codigo:'DETENCION_SOLICITADA'},{accion:'CONSOLIDAR_ESTADO',codigo:'LOTE_DETENIDO',recurso_tipo:'LOTE',recurso_id:87});return state();}
  throw Error('UNEXPECTED_OPERATION');
 }};
 return{shot,state,driver,calls,controls:{snapshot:async()=>copy(shot)}};
}
test('scope rejects foreign lots, actors and expired grants',()=>{
 for(const bad of [{lotId:'85'},{lotId:'86'},{actorRef:'1'},{baseUrl:'https://production.invalid/'},{expiresUtc:'2020-01-01T00:00:00Z'}])assert.throws(()=>adapter.validateScope({...scope(),...bad}),/^Error: DOC136_PAUSE_/);
});
test('transport guard excludes writer, receipt, other lot and command replay',()=>{
 const s=scope(),counts={};for(const op of ['AvanzarLote','RecibirArchivo','RecuperarDocumentoV2','ConfirmarPlan'])assert.throws(()=>adapter.guardRequest(s,op,{loteId:'87'},counts));
 assert.throws(()=>adapter.guardRequest(s,'ReanudarLote',{loteId:'86',revisionEsperada:1},counts));
 adapter.guardRequest(s,'ReanudarLote',{loteId:'87',revisionEsperada:1},counts);
 assert.throws(()=>adapter.guardRequest(s,'ReanudarLote',{loteId:'87',revisionEsperada:1},counts),/COMMAND_REPLAY_FORBIDDEN/);
});
test('unknown active resource and duplicate confirmed IDs prevent mutation',async()=>{
 for(const corrupt of [x=>x.files[8].intento_activo_id=3,x=>x.files[7].estado_efecto='INCIERTO',x=>x.files[1].resultado_doc=x.files[0].resultado_doc,x=>x.lot.detencion_solicitada=0]){
  const f=fixture();corrupt(f.shot);await assert.rejects(adapter.run({scope:scope(),...f}));assert.deepEqual(f.calls,['ConsultarLote']);
 }
});
test('one resume, discarded acknowledgement, durable query, one pause and reopen preserve all document evidence',async()=>{
 const f=fixture(),result=await adapter.run({scope:scope(),...f});
 assert.equal(result.status,'PASS_PAUSED_LOT_CONTROL');assert.equal(result.savedDocuments,6);assert.equal(result.finalState,'DETENIDO');
 assert.equal(f.calls.filter(x=>x==='ReanudarLote').length,1);assert.equal(f.calls.filter(x=>x==='SolicitarDetencion').length,1);assert.equal(result.newStorageRequests,0);assert.equal(result.newUploads,0);
 assert.ok(result.discardedResponseResolvedByRead);assert.ok(result.resourcesUnchanged);assert.equal(f.shot.lot.revision,53);
});
test('a changed document after resume stops and never replays the command',async()=>{
 const f=fixture(),original=f.driver.request;
 f.driver.request=async(...args)=>{const response=await original(...args);if(args[0]==='ReanudarLote')f.shot.files[0].resultado_doc=JSON.stringify({Estado:'CONFIRMADO',DocumentoId:'999',InventarioId:'200'});return response;};
 await assert.rejects(adapter.run({scope:scope(),...f}),/RESUME_RESOURCES_CHANGED/);assert.equal(f.calls.filter(x=>x==='ReanudarLote').length,1);assert.equal(f.calls.filter(x=>x==='SolicitarDetencion').length,0);
});
test('a browser pause can leave EN_CURSO: stop then resume once and preserve original server flag',async()=>{
 const f=fixture();f.shot.lot.estado='EN_CURSO';f.shot.lot.detencion_solicitada=0;f.shot.roots[0].estado='EXPEDIENTE_CONFIRMADO';
 const result=await adapter.run({scope:scope(),...f});
 assert.equal(result.status,'PASS_PAUSED_LOT_CONTROL');assert.equal(result.initialServerPaused,false);assert.equal(result.finalServerPaused,false);assert.equal(result.finalState,'EN_CURSO');
 assert.deepEqual(result.operationOrder,['SolicitarDetencion','ReanudarLote']);assert.equal(f.calls.filter(x=>x==='SolicitarDetencion').length,1);assert.equal(f.calls.filter(x=>x==='ReanudarLote').length,1);
 assert.equal(result.newAuditEvents,3);
});
test('remaining resume continuation never repeats the already consumed pause',async()=>{
 const f=fixture();f.shot.lot.revision=492;
 const continuation={...scope(),version:2,continuation:{windowId:'cbb3a2f74f54cec6f868478f4d4a134c',evidenceSha256:'b'.repeat(64)}};
 assert.throws(()=>adapter.guardRequest(continuation,'SolicitarDetencion',{loteId:'87',revisionEsperada:492},{}),/PAUSE_ALREADY_CONSUMED/);
 const result=await adapter.run({scope:continuation,...f});assert.deepEqual(result.operationOrder,['ReanudarLote']);assert.equal(result.pauseRequests,0);assert.equal(result.finalState,'EN_CURSO');assert.equal(result.newAuditEvents,1);
 assert.equal(f.calls.filter(x=>x==='ReanudarLote').length,1);assert.equal(f.calls.filter(x=>x==='SolicitarDetencion').length,0);
});
test('unrelated events are rejected despite a valid consolidation event',async()=>{
 const f=fixture(),original=f.driver.request;
 f.driver.request=async(...args)=>{const r=await original(...args);if(args[0]==='SolicitarDetencion')f.shot.events.push({accion:'RESULTADO_ALMACENAMIENTO_V2',codigo:'DOCUMENTO_CONFIRMADO'});return r;};
 await assert.rejects(adapter.run({scope:scope(),...f}),/CONTROL_AUDIT_INVALID/);
});
test('a read failure after sending resume does not guess, retry or store',async()=>{
 const f=fixture(),original=f.driver.request;let resumed=false;
 f.driver.request=async(op,p)=>{if(op==='ConsultarLote'&&resumed)throw Error('TRANSPORT_LOST');const r=await original(op,p);if(op==='ReanudarLote')resumed=true;return r;};
 await assert.rejects(adapter.run({scope:scope(),...f}),/TRANSPORT_LOST/);assert.equal(f.calls.filter(x=>x==='ReanudarLote').length,1);assert.ok(!f.calls.includes('AvanzarLote'));
});
