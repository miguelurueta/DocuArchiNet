'use strict';
const fs=require('node:fs'),path=require('node:path'),consoleTools=require('./support/interactive-e2e-console.cjs');
const runtime=require('./support/doc133-laboratory-runtime.cjs');
async function main(file,options={}){
 const purpose=runtime.manifest(file).purpose,host=require(purpose==='RECOVERY_THREE_FILE_EXISTING_E2E'?'../tests/support/doc133-three-file-continuation.cjs':purpose==='RECOVERY_THREE_FILE_E2E'?'../tests/support/doc133-three-file-e2e.cjs':'../tests/support/doc133-restoration-laboratory.cjs');
 const x=host.load(file),{m,directory}=x;host.authorize(x,JSON.parse(fs.readFileSync(path.join(directory,'fixture-authorization.json'),'utf8')));
 (options.requireInteractiveConsole||consoleTools.requireInteractiveConsole)();
 if(fs.existsSync(path.join(directory,'console-state.json'))||fs.existsSync(path.join(directory,'window.claim.json')))throw Error('DOC133_FIXTURE_CONSOLE_CONSUMED');
 const values={},state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT'},save=()=>fs.writeFileSync(path.join(directory,'console-state.json'),JSON.stringify(state));let environment;
 save();try{
  for(const [key,label]of [['user','Cuenta de aplicación LOCAL 141'],['password','Contraseña de aplicación'],['dbUser','Cuenta SQL LOCAL de sólo lectura para controles'],['dbPassword','Contraseña SQL de sólo lectura']]){state.waitingFor=key;save();await(options.collectValue||consoleTools.collectValue)(values,key,label,{secret:true});}
  delete state.waitingFor;x.baseline();state.status='RUNNING';save();
  environment={...process.env,DOC133_LAB_MANIFEST:x.file,DOC133_LAB_AUTHORIZED:m.windowId,DOC111_E2E_AUTHORIZED:'true',DOC111_E2E_SCENARIO:'EXPEDIENTE',DOC111_E2E_MODULE:'GESTOR',DOC111_E2E_USER:values.user,DOC111_E2E_PASSWORD:values.password,DOC111_E2E_MYSQL_USER:values.dbUser,DOC111_E2E_MYSQL_PASSWORD:values.dbPassword,DOC111_DA_E2E_MYSQL_USER:values.dbUser,DOC111_DA_E2E_MYSQL_PASSWORD:values.dbPassword,DOC111_E2E_ODBC_DSN:'MembershipUsers',DOC111_DA_E2E_ODBC_DSN:'MembershipUsers'};
  for(const key of ['environment','account','effects','discardable','select'])environment['DOC111_AUTH_'+key.toUpperCase()]='true';
  const child=await(options.runChild||consoleTools.runChild)(process.execPath,[path.join(runtime.ROOT,'tools/e2e/node_modules/@playwright/test/cli.js'),'test','tests/doc111-importacion-carpetas.spec.cjs','--grep','EXPEDIENTE','--retries=0','--workers=1','--max-failures=1','--reporter=list'],path.join(runtime.ROOT,'tools/e2e'),environment,{nonInteractiveChild:true,redactOutput:text=>String(text).split(/\r?\n/).filter(line=>/^DOC133_LAB_PROGRESS=[A-Z_]+$/.test(line)).join('\n')+'\n'});
  const result=fs.existsSync(path.join(directory,'e2e-result.json'))?JSON.parse(fs.readFileSync(path.join(directory,'e2e-result.json'),'utf8')):null;state.status=child.code===0&&result?.status===(['RECOVERY_THREE_FILE_E2E','RECOVERY_THREE_FILE_EXISTING_E2E'].includes(purpose)?'PASS_THREE_FILE_RECOVERY_E2E':'PASS_RESTORATION_LABORATORY')?'PASS':'STOPPED_REVIEW_REQUIRED';
 }catch{state.status='STOPPED_REVIEW_REQUIRED';}
 finally{for(const key of Object.keys(values))delete values[key];if(environment)for(const key of Object.keys(environment))if(/^DOC111_|^DOC133_/.test(key))delete environment[key];delete state.waitingFor;state.credentialsCleared=true;state.finishedUtc=new Date().toISOString();save();}
 return state;
}
if(require.main===module)main(process.argv[2]).then(result=>{console.log(JSON.stringify(result));if(result.status!=='PASS')process.exitCode=2;}).catch(()=>{console.error('DOC133_FIXTURE_CONSOLE_PREFLIGHT_STOPPED');process.exitCode=2;});
module.exports={main};
