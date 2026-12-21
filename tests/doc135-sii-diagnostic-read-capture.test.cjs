'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {captureDiagnosticRead}=require('../tools/e2e/scripts/support/sii-diagnostic-read-capture.cjs');
const {IMPORTAR_SERVICIO_WEB_E2E_ADAPTER}=require('../tools/e2e/scripts/adapters/importar-servicio-web-e2e-adapter.cjs');
function fixture(){
  const f={intentId:'a'.repeat(32),taskId:220612,expectedCount:3,budgetMs:3000,calls:0,arms:0};
  f.get=async reference=>{
    f.calls++;
    if(reference.endsWith('-fault'))return {httpStatus:200,dto:{IntentId:f.intentId,CorrelationId:reference,Error:{Codigo:'WORKFLOW_RECONCILIATION_UNAVAILABLE',ReferenciaTrazabilidad:reference,EsReintentable:false,MensajeVisible:'No fue posible consultar.',Significado:'Revisar referencia.'}}};
    return {httpStatus:200,dto:{IntentId:f.intentId,Status:'Completado',Items:[101,102,103].map(DocumentId=>({DocumentId,TaskId:f.taskId,Status:'Disponible',PersistenceKnown:true}))}};
  };
  f.arm=async()=>{f.arms++;};
  f.readEvent=async Reference=>({fileName:'private.jsonl',event:{Reference,IntentId:f.intentId,TaskId:f.taskId,Operation:'GetImportIntent',Stage:'WORKFLOW_SNAPSHOT',Exceptions:[{MySqlNumber:1146,Message:'MYSQL_1146'}]}});
  f.probePrivateLog=async()=>404;
  return f;
}
test('secuencia de lectura hace tres Get, arma una sola vez y conserva los tres IDs',async()=>{
  const f=fixture(),r=await captureDiagnosticRead(f);
  assert.equal(f.calls,3);assert.equal(f.arms,1);assert.equal(r.proof.idsUnchanged,true);
  assert.equal(r.proof.getCalls,3);assert.equal(r.proof.engineErrorNumber,1146);assert.equal(r.proof.privateLogHttp,404);
  assert.match(r.proof.referenceSha256,/^[a-f0-9]{64}$/);assert.equal(r.proof.baselineCount,3);
});
test('una linea base invalida no arma el fallo',async()=>{
  const f=fixture();f.get=async()=>({dto:{Error:{Codigo:'FORBIDDEN'}}});
  await assert.rejects(captureDiagnosticRead(f),{code:'IMPORT_E2E_DIAGNOSTIC_BASELINE_INVALID'});assert.equal(f.arms,0);
});
for(const mode of ['wrong-code','raw-error','wrong-reference','wrong-stage','no-event','wrong-db-code','readable-log','changed-ids']){
  test('rechaza '+mode+' sin convertir el fallo en evidencia positiva',async()=>{
    const f=fixture(),get=f.get,read=f.readEvent;
    f.get=async reference=>{const r=await get(reference);if(reference.endsWith('-fault')){
      if(mode==='wrong-code')r.dto.Error.Codigo='IMPORT_UNAVAILABLE';
      if(mode==='raw-error')r.dto.Error.MensajeVisible='SELECT password=sentinel';
      if(mode==='wrong-reference')r.dto.Error.ReferenciaTrazabilidad='wrong';
    }else if(mode==='changed-ids'&&reference.endsWith('-after'))r.dto.Items[0].DocumentId=999;return r;};
    f.readEvent=async reference=>{if(mode==='no-event')return null;const r=await read(reference);if(mode==='wrong-stage')r.event.Stage='EXECUTE';if(mode==='wrong-db-code')r.event.Exceptions[0].MySqlNumber=1054;return r;};
    if(mode==='readable-log')f.probePrivateLog=async()=>200;
    await assert.rejects(captureDiagnosticRead(f),error=>/^IMPORT_E2E_DIAGNOSTIC_/.test(error.code));
    assert.equal(f.arms,1);assert.ok(f.calls<=3);
  });
}
test('fallos de callbacks no publican sus mensajes internos',async()=>{
  const f=fixture();f.arm=async()=>{throw new Error('password=sentinel');};
  await assert.rejects(captureDiagnosticRead(f),error=>error.code==='IMPORT_E2E_DIAGNOSTIC_CALLBACK_FAILED'&&!error.message.includes('sentinel'));
});
for(const sampleSize of [undefined,3]){
  test('reutiliza el adaptador de lectura con cardinalidad '+(sampleSize||1),async()=>{
    const f=fixture(),count=sampleSize||1;
    const dto={Items:Array.from({length:count},(_,i)=>({DocumentId:101+i,TaskId:f.taskId,Status:'Disponible',PersistenceKnown:true}))};
    let calls=0;
    const result=await IMPORTAR_SERVICIO_WEB_E2E_ADAPTER.executeRead({
      invoke:async operation=>{assert.equal(operation,'GetImportIntent');calls++;return {dto,elapsedMs:1};},
      taskId:f.taskId,budgetMs:1000,profile:{scenarioId:'import-sii-recovery',intentId:f.intentId,...(sampleSize?{sampleSize}:{})}
    });
    assert.equal(result.count,count);assert.equal(calls,1);
  });
}
test('el adaptador rechaza cantidad distinta de la declarada',async()=>{
  await assert.rejects(IMPORTAR_SERVICIO_WEB_E2E_ADAPTER.executeRead({
    invoke:async()=>({dto:{Items:[]},elapsedMs:1}),taskId:220612,budgetMs:1000,
    profile:{scenarioId:'import-sii-recovery',intentId:'a'.repeat(32),sampleSize:3}
  }),error=>error.code==='IMPORT_E2E_STORED_DOCUMENT_COUNT_INVALID');
});
