'use strict';
// Host del escenario dentro de la spec DOC111; login/transporte/SQL existentes.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const shared=require('./doc111-importacion-carpetas.cjs'),{createBudget}=require('./doc131-egresos.cjs'),{createPlanControls}=require('./doc114-plan-importacion.cjs'),scenario=require('./doc132-reception-window.cjs'),runtime=require('../../scripts/support/doc132-reception-runtime.cjs'),{ROOT,validateScope}=require('../../scripts/support/doc132-reception-candidate.cjs'),{queryRows}=require('../../scripts/support/doc32-e2e-odbc.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC132_RECEPTION_'+c);},json=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const continuation=require('./doc132-reception-continuation.cjs');
async function runConfigured({browser,environment=process.env}){
 const file=path.resolve(environment.DOC132_RECEPTION_MANIFEST||''),relative=path.relative(path.join(ROOT,'.tmp'),file);check(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative),'MANIFEST_PATH_INVALID');
 const m=runtime.load(file),scope=validateScope(m.scope),profile=shared.validateProfile(json(m.profilePath));
 check(environment.DOC132_RECEPTION_AUTHORIZED===scope.windowId&&environment.DOC111_E2E_SCENARIO==='EXPEDIENTE','AUTHORIZATION_REQUIRED');
 const grant={...Object.fromEntries(['environment','account','effects','discardable','select'].map(k=>[k,environment['DOC111_AUTH_'+k.toUpperCase()]==='true'])),runtimeActivation:true,receptionWindow:scope.windowId};
 shared.assertAuthorizations(grant);check(environment.DOC111_E2E_USER&&environment.DOC111_E2E_PASSWORD&&environment.DOC111_E2E_MYSQL_USER&&environment.DOC111_E2E_MYSQL_PASSWORD,'PRIVATE_INPUT_REQUIRED');
 const bytes=shared.readFixture(profile);scenario.validate(scope,profile,bytes,grant);
 fs.writeFileSync(path.join(path.dirname(file),'spec.claim.json'),JSON.stringify({windowId:scope.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const budget=createBudget(browser,(origin,sql,args)=>queryRows(sql,args,environment,origin==='RA'?'DOC111_E2E':'DOC111_DA_E2E'),{maximumSessions:1,maximumSelect:180});let fault,auth,result={status:'STOPPED',windowId:scope.windowId},firstError,lastOperation=null,lastPhase=null;
 try{
  const owners=await budget.query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',['141',environment.DOC111_E2E_USER]);check(owners.length===1&&String(owners[0].actor)==='141'&&String(owners[0].company)==='2'&&String(owners[0].active)==='1'&&String(owners[0].allowed)==='1','ACCOUNT_CHANGED');
  const roots=await budget.query('RA','SELECT COUNT(*) AS total FROM expediente_archivo WHERE CODIGO_UNICO=? AND ID_USUARIO_GESTION=? AND ID_EMPRESA_EXPEDIENTE=?',[scope.rootName,'141','2']);check(roots.length===1&&String(roots[0].total)===(scope.continuation?'1':'0'),'ROOT_ALREADY_PRESENT');
  const plans=createPlanControls(budget.query,profile,{userRef:'141',ambitoRef:'2'});
  const controls=continuation.createContinuationControls(shared.createSelectControls(budget.query),budget.query);
  if(scope.continuation)await continuation.readExistingLot({scope,profile,controls});
  if(scope.existing){plans.readReusable=()=>scenario.readReusablePlan({scope,query:budget.query,plans});await plans.readReusable();}
  fault=await runtime.start(file);auth=await shared.openSession(budget.browser,profile,environment,grant);
  const base=shared.createDriver(auth,profile,grant),driver={...base,request:async(...args)=>{lastOperation=args[0];lastPhase=args[1]?.fase??null;budget.assertActive();await fault.assertReady(scope);return base.request(...args);},pages:async(...args)=>{lastOperation='ConsultarRecursosLote';lastPhase=null;budget.assertActive();await fault.assertReady(scope);return base.pages(...args);},receive:async(...args)=>{lastOperation='RecibirArchivo';lastPhase='RECEPCION';budget.assertActive();await fault.assertReady(scope);return base.receive(...args);}};
  result=await (scope.continuation?continuation.runContinuation:scenario.runWindow)({scope,profile,bytes,authorization:grant,driver,controls,plans,fault,onReference:r=>{check(Object.values(r).every(v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)),'REFERENCE_INVALID');fs.appendFileSync(path.join(path.dirname(file),'references.ndjson'),JSON.stringify(r)+'\n');console.log('DOC132_RECEPTION_REFERENCE='+JSON.stringify({windowId:scope.windowId,...r}));}});
  budget.assertActive();await fault.assertReady(scope);
  check(cp.execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim()===m.head&&!cp.execFileSync('git',['status','--porcelain'],{cwd:ROOT,encoding:'utf8'}).trim(),'SOURCE_CHANGED');
  Object.assign(result,{head:m.head,laboratoryDllSha256:m.candidateSha256,productDllSha256:m.originalSha256});
 }catch(e){firstError=e;budget.stop('UNEXPECTED_FAILURE');result={...result,status:'STOPPED',code:/^(?:DOC111|DOC114|DOC132)_[A-Z0-9_]+$/.test(e.message)?e.message:'DOC132_RECEPTION_FAILED',operation:e.operation??lastOperation,phase:lastPhase,operationId:e.operationId??null,diagnosticPersistence:e.diagnosticPersistence??null,httpStatus:e.httpStatus??null,serverCode:e.serverCode??null};}
 finally{
  try{if(fault){result.runtimeRestored=fault.restore();}}catch{result.status='STOPPED';result.runtimeRestored=false;result.code='DOC132_RECEPTION_RESTORATION_UNCONFIRMED';}
  budget.dispose();if(auth)await auth.context.close().catch(()=>{});result.budget=budget.snapshot();fs.writeFileSync(path.join(path.dirname(file),'e2e-result.json'),JSON.stringify(result,null,2));console.log('DOC132_RECEPTION_RESULT='+JSON.stringify(result));
 }
 if(firstError||result.status!=='PASS')throw Error(result.code||'DOC132_RECEPTION_STOPPED');return result;
}
module.exports={runConfigured};
