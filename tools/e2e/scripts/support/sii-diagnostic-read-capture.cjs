'use strict';
const {randomUUID,createHash}=require('node:crypto');

function fail(code){const error=new Error(code);error.code=code;throw error;}
function documents(result,expectedIntent,expectedCount,taskId){
  const dto=result?.dto;
  if(!dto||dto.Error||dto.IntentId!==expectedIntent||dto.Status!=='Completado'||
      !Array.isArray(dto.Items)||dto.Items.length!==expectedCount)fail('IMPORT_E2E_DIAGNOSTIC_BASELINE_INVALID');
  const ids=[];
  for(const item of dto.Items){
    if(item.Status!=='Disponible'||item.TaskId!==taskId||item.PersistenceKnown!==true||
       !Number.isSafeInteger(item.DocumentId)||item.DocumentId<=0||ids.includes(item.DocumentId))fail('IMPORT_E2E_DIAGNOSTIC_DOCUMENT_INVALID');
    ids.push(item.DocumentId);
  }
  return ids.sort((a,b)=>a-b);
}

// Trusted harness callbacks only. This helper neither logs in nor issues SQL,
// mutating import operations, request fault flags or browser response substitutions.
async function captureDiagnosticRead({get,arm,readEvent,probePrivateLog,intentId,taskId,expectedCount,budgetMs}){
  if(![get,arm,readEvent,probePrivateLog].every(x=>typeof x==='function')||
     !/^[a-f0-9]{32}$/.test(intentId||'')||!Number.isSafeInteger(taskId)||taskId<=0||
     !Number.isInteger(expectedCount)||expectedCount<1||expectedCount>20||
     !Number.isSafeInteger(budgetMs)||budgetMs<=0)fail('IMPORT_E2E_DIAGNOSTIC_INPUT_INVALID');
  const started=Date.now();
  const checkBudget=()=>{if(Date.now()-started>budgetMs)fail('IMPORT_E2E_DIAGNOSTIC_BUDGET_EXCEEDED');};
  try{
    const prefix='diag-15-10-'+randomUUID();
    const before=await get(prefix+'-before');checkBudget();
    const ids=documents(before,intentId,expectedCount,taskId);
    await arm();checkBudget();
    const reference=prefix+'-fault';
    const failed=await get(reference);checkBudget();
    const dto=failed?.dto,error=dto?.Error;
    if(failed.httpStatus!==200||dto.IntentId!==intentId||dto.CorrelationId!==reference||
       error?.Codigo!=='WORKFLOW_RECONCILIATION_UNAVAILABLE'||error.ReferenciaTrazabilidad!==reference||
       error.EsReintentable!==false||!error.MensajeVisible||!error.Significado||
       /SELECT\s|__doc135_diag_missing_|MySqlException|System\.Data|password=|DETAIL_REDACTED/i.test(JSON.stringify(dto)))fail('IMPORT_E2E_DIAGNOSTIC_PUBLIC_ERROR_INVALID');
    const observed=await readEvent(reference);checkBudget();
    const event=observed?.event;
    if(!event||event.Reference!==reference||event.IntentId!==intentId||event.TaskId!==taskId||
       event.Operation!=='GetImportIntent'||event.Stage!=='WORKFLOW_SNAPSHOT'||
       !Array.isArray(event.Exceptions)||!event.Exceptions.some(x=>x.MySqlNumber===1146)||
       /SELECT\s|__doc135_diag_missing_|password=/i.test(JSON.stringify(event)))fail('IMPORT_E2E_DIAGNOSTIC_PRIVATE_EVENT_INVALID');
    const denied=await probePrivateLog(observed.fileName);checkBudget();
    if(![400,403,404].includes(denied))fail('IMPORT_E2E_DIAGNOSTIC_LOG_EXPOSED');
    const after=await get(prefix+'-after');checkBudget();
    if(JSON.stringify(documents(after,intentId,expectedCount,taskId))!==JSON.stringify(ids))fail('IMPORT_E2E_DIAGNOSTIC_IDS_CHANGED');
    return Object.freeze({result:after,proof:Object.freeze({
      version:1,status:'PASS',level:'iis_authenticated_read_with_server_fixture',
      baselineCount:ids.length,finalCount:ids.length,getCalls:3,armedFaults:1,
      publicCode:error.Codigo,publicHttp:failed.httpStatus,stage:event.Stage,engineErrorNumber:1146,
      referenceMatched:true,referenceSha256:createHash('sha256').update(reference).digest('hex'),
      idsUnchanged:true,privateLogHttp:denied,elapsedMs:Date.now()-started
    })});
  }catch(error){
    if(/^IMPORT_E2E_DIAGNOSTIC_[A-Z_]+$/.test(error?.code||''))throw error;
    fail('IMPORT_E2E_DIAGNOSTIC_CALLBACK_FAILED');
  }
}
module.exports={captureDiagnosticRead};
