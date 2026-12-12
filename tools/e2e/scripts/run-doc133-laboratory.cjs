'use strict';
// Private TTY collector only; the existing DOC111 spec performs the scenario.
const fs=require('node:fs'),path=require('node:path'),consoleTools=require('./support/interactive-e2e-console.cjs'),runtime=require('./support/doc133-laboratory-runtime.cjs');
async function publicPreflight(m){
 const http=require('node:http'),url=new URL('gestor.aspx',m.baseUrl);
 const observations=await Promise.all(['localhost','127.0.0.1','::1'].map(hostname=>new Promise(resolve=>{
  let done=false;const finish=r=>{if(!done){done=true;resolve({hostname,...r});}};
  const req=http.get({hostname,port:url.port,path:url.pathname,headers:{Host:url.host}},response=>{let text='';response.on('data',b=>{if(text.length<1048576)text+=b;});response.on('end',()=>finish({status:response.statusCode,controls:text.includes('ContentPlacenter_DropDownListmodulos')&&text.includes('ContentPlacenter_TextBoxpasw')&&text.includes('da-login-submit'),gestor:/<option[^>]*value="GESTOR"/.test(text)}));});
  req.setTimeout(60000,()=>{req.destroy();finish({timeout:true});});req.on('error',()=>finish({failed:true}));
 })));
 if(observations.some(o=>o.status!==200||!o.controls||!o.gestor))throw Error('DOC133_LAB_PUBLIC_LOGIN_PREFLIGHT_FAILED');
 return{status:'PASS',authenticated:false,http:3,observations};
}
async function main(file,{collectValue=consoleTools.collectValue,collectConfirmation=consoleTools.collectConfirmation,runChild=consoleTools.runChild,requireInteractiveConsole=consoleTools.requireInteractiveConsole}={}){
 requireInteractiveConsole();file=path.resolve(file);const m=runtime.manifest(file),dir=path.dirname(file),values={},grant={};let env;
 if(m.purpose&&m.purpose!=='PREPARED_RECOVERY')throw Error('DOC133_LAB_SCENARIO_NOT_SUPPORTED');
 const state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT',realExecutionStarted:false};const save=()=>fs.writeFileSync(path.join(dir,'console-state.json'),JSON.stringify(state,null,2));
 if(fs.existsSync(path.join(dir,'console-state.json'))||fs.existsSync(path.join(dir,'window.claim.json')))throw Error('DOC133_LAB_CONSOLE_ALREADY_USED');save();
 try{
  const preflight=await publicPreflight(m);fs.writeFileSync(path.join(dir,'public-preflight.json'),JSON.stringify(preflight));
  const remaining=m.selectedStorageProof?'cero PREPARADO/integración/reinicio/cierre/reanudación nuevos; consultar el cierre existente '+m.selectedStorageProof.intentoId+' y guardar únicamente el archivo elegido, máximo un documento':m.preparedProof?'cero PREPARADO/integración/reinicio nuevos; consultar y cerrar exclusivamente el intento '+m.preparedProof.intentoId+', reanudar y como máximo un documento elegido':m.integrationProof?'un PREPARADO para cierre HTTP, sin repetir integración; como máximo un documento elegido':'dos PREPARADO, rollback/concurrencia, cierre y como máximo un documento elegido';
  const effects=m.version===2?'Continuar sólo lote '+m.continuation.lotId+'/archivo '+m.continuation.files[0]+': cero planes/lotes/expedientes/PDF/recepciones nuevos, cero almacenamiento del hermano; '+remaining+'. Conservar todos los recursos; primer fallo detiene':'Un plan/lote/expediente, dos PDF y máximo dos documentos; dos PREPARADO propios, rollback/concurrencia, cierre y continuidad elegida; primer fallo detiene';
  for(const [key,label]of [['environment','Laboratorio IIS LOCAL separado '+m.baseUrl],['account','Cuenta141/empresa2/nivel7'],['effects',effects],['discardable','Conservar todos los recursos y el staging; no tocar76/10213'],['select','Controles sólo SELECT, máximo180SELECT/600HTTP/15min; '+(m.preparedProof?'una sesión; reinicio previamente acreditado':'dos sesiones de la misma cuenta para verificar el reinicio del pool propio')]])await collectConfirmation(grant,key,label);
  for(const [key,label]of [['user','Usuario de la aplicación (cuenta141)'],['password','Contraseña de la aplicación'],['dbUser','Usuario SQL de sólo lectura RA/DA'],['dbPassword','Contraseña SQL de sólo lectura']]){state.waitingFor='private_input_'+key;save();await collectValue(values,key,label,{secret:true});}
  delete state.waitingFor;state.status='RUNNING';state.realExecutionStarted=true;save();
  env={...process.env,DOC133_LAB_MANIFEST:file,DOC133_LAB_AUTHORIZED:m.windowId,DOC111_E2E_AUTHORIZED:'true',DOC111_E2E_SCENARIO:'EXPEDIENTE',DOC111_E2E_MODULE:'GESTOR',DOC111_E2E_USER:values.user,DOC111_E2E_PASSWORD:values.password,DOC111_E2E_MYSQL_USER:values.dbUser,DOC111_E2E_MYSQL_PASSWORD:values.dbPassword,DOC111_DA_E2E_MYSQL_USER:values.dbUser,DOC111_DA_E2E_MYSQL_PASSWORD:values.dbPassword,DOC111_E2E_ODBC_DSN:'MembershipUsers',DOC111_DA_E2E_ODBC_DSN:'MembershipUsers'};
  for(const k of ['environment','account','effects','discardable','select']){if(grant[k]!=='true')throw Error('DOC133_LAB_AUTHORIZATION_REQUIRED');env['DOC111_AUTH_'+k.toUpperCase()]='true';}
  const child=await runChild(process.execPath,[path.join(runtime.ROOT,'tools/e2e/node_modules/@playwright/test/cli.js'),'test','tests/doc111-importacion-carpetas.spec.cjs','--grep','EXPEDIENTE','--retries=0','--workers=1','--max-failures=1','--reporter=list'],path.join(runtime.ROOT,'tools/e2e'),env,{nonInteractiveChild:true,redactOutput:text=>String(text).split(/\r?\n/).filter(x=>/^DOC133_LAB_PROGRESS=[A-Z_]+$/.test(x)).join('\n')+'\n'});
  const result=fs.existsSync(path.join(dir,'e2e-result.json'))?JSON.parse(fs.readFileSync(path.join(dir,'e2e-result.json'),'utf8')):null;
  state.status=child.code===0&&result?.status==='PASS'?'PASS':'STOPPED_REVIEW_REQUIRED';state.resultPresent=!!result;
 }catch{state.status=state.realExecutionStarted?'STOPPED_REVIEW_REQUIRED':'NOT_EXECUTED';}
 finally{for(const k of Object.keys(values))delete values[k];if(env)for(const k of Object.keys(env))if(/^DOC111_|^DOC133_/.test(k))delete env[k];state.credentialsCleared=true;state.finishedUtc=new Date().toISOString();save();console.log('DOC133_LAB_CONSOLE_RESULT='+JSON.stringify(state));}
 if(state.status!=='PASS')process.exitCode=2;return state;
}
if(require.main===module)main(process.argv[2]).catch(()=>{console.error('DOC133_LAB_PRECHECK_STOPPED');process.exitCode=2;});
module.exports={main,publicPreflight};
