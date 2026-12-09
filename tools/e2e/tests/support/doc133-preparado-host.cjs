'use strict';
// Se ejecuta dentro de la spec DOC111: mismo login, CSRF, SELECT y leases.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const shared=require('./doc111-importacion-carpetas.cjs'),scenario=require('./doc133-preparado.cjs');
const {createBudget}=require('./doc131-egresos.cjs');
const {queryRows}=require('../../scripts/support/doc32-e2e-odbc.cjs');
const runtimeDll=path.resolve(__dirname,'../../../../bin/GestionDocumental-Docuarchi.net.dll');
function assertRuntime(m,{readFile=fs.readFileSync}={}){if(crypto.createHash('sha256').update(readFile(runtimeDll)).digest('hex')!==m.dllSha256)throw Error('DOC111_PREPARED_RUNTIME_CHANGED');}
async function runConfigured({browser,environment=process.env}){
 const p=shared.validateProfile(JSON.parse(environment.DOC111_E2E_PROFILE));
 const m=scenario.validateWindow(JSON.parse(environment.DOC111_E2E_PREPARED_WINDOW),p);
 const a={...Object.fromEntries(['environment','account','select','effects','discardable'].map(k=>[k,environment['DOC111_AUTH_'+k.toUpperCase()]==='true'])),preparedWindow:m,existingPrepared:environment.DOC111_AUTH_EXISTING_PREPARED};
 scenario.assertAuthorization(a,p);
 if(environment.DOC111_E2E_SCENARIO!==p.mode||environment.DOC111_E2E_AUTHORIZED!=='true')throw Error('DOC111_PREPARED_AUTHORIZATION_REQUIRED');
 const verifyRuntime=()=>assertRuntime(m);verifyRuntime();
 await scenario.consumeWindow(m,p); // Incluso un SELECT fallido consume esta ventana.
 const started=Number(environment.DOC111_PREPARED_STARTED);
 if(!Number.isSafeInteger(started)||started>Date.now()||Date.now()-started>=900000)throw Error('DOC111_PREPARED_TIME_LIMIT');
 const budget=createBudget(browser,(origin,sql,args)=>queryRows(sql,args,environment,origin==='RA'?'DOC111_E2E':'DOC111_DA_E2E'),{started,maximumSessions:1,maximumSelect:m.version===2?23:180});let auth,completed=false,failureCode=null;
 try{
  const owners=await budget.query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',[m.actorRef,environment.DOC111_E2E_USER]);
  if(owners.length!==1||String(owners[0].company)!==m.ambitoRef||String(owners[0].active)!=='1'||String(owners[0].allowed)!=='1')throw Error('DOC111_PREPARED_ACCOUNT_CHANGED');
  auth=await shared.openSession(budget.browser,p,environment,a);
  const base=shared.createDriver(auth,p,a,{readOnly:m.action==='INSPECT'});await base.refreshToken();
  const driver={request:async(...args)=>{budget.assertActive();verifyRuntime();return base.request(...args);}};
  const result=await scenario.runWindow({driver,controls:scenario.createControls(budget.query,m,p),manifest:m,profile:p,authorization:a});
  budget.assertActive();verifyRuntime();completed=true;console.log('DOC111_PREPARED_RESULT='+JSON.stringify(result));return result;
 }catch(error){failureCode=/^(?:DOC111|DOC133)_[A-Z0-9_]{3,80}$/.test(error?.message||'')?error.message:'DOC111_PREPARED_WINDOW_FAILED';throw Error(failureCode);
 }finally{
  budget.dispose();if(auth)await auth.context.close().catch(()=>{});
  const b=budget.snapshot();console.log('DOC111_PREPARED_CONTROL='+JSON.stringify({windowId:m.windowId,status:completed?'PASS':'STOPPED',code:failureCode,http:b.http,select:b.select,sessions:b.sessions}));
 }
}
module.exports={runConfigured,assertRuntime};
