'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),{isDeepStrictEqual:equal,promisify}=require('node:util');
const tty=require('./support/interactive-e2e-console.cjs'),{queryRows}=require('./support/doc32-e2e-odbc.cjs'),{inspect,SCOPE,MAXIMUM}=require('../tests/support/doc133-final-case-inspection.cjs');
const ROOT=path.resolve(__dirname,'../../..'),execute=promisify(cp.execFile),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const PRIOR='.tmp/doc133-close76-25562022ff8dfccb2028b2d4677416b7/result.json';
const TARGET='24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91';
const SOURCES=Object.freeze(['tools/e2e/scripts/inspect-doc133-final-case.cjs','tools/e2e/tests/support/doc133-final-case-inspection.cjs','tests/ImportacionCarpetasFinalEvidenceTests.cs','tests/PerfilImportacionBehaviorTestRunner.cs','tests/doc110-perfil-importacion-behavior.test.cjs','tools/e2e/scripts/support/interactive-e2e-console.cjs','tools/e2e/scripts/support/doc32-e2e-odbc.cjs','tools/e2e/scripts/query-doc32-odbc-fingerprint.ps1','tools/e2e/scripts/support/doc115-readonly-failure.ps1','Modelo/ProduccionDocumental/ImportacionCarpetas/CierreLoteImportacion.vb','Modelo/ProduccionDocumental/ImportacionCarpetas/DocumentosAlmacenamientoV2Importacion.vb','Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.DocumentoV2.vb',PRIOR,'bin/GestionDocumental-Docuarchi.net.dll']);
const check=(value,code)=>{if(!value)throw Error('DOC133_FINAL_WINDOW_'+code);};
function validate(m){
 const keys=['version','issueKey','kind','status','windowId','environment','scope','maximum','targetSha256','profileSha256','sources','native'];
 check(m&&Object.keys(m).length===keys.length&&keys.every(key=>Object.hasOwn(m,key))&&m.version===1&&m.issueKey==='DOC-133'&&m.kind==='SQL_READ_ONLY_FINAL_CASE'&&m.status==='PREPARED_NOT_AUTHORIZED'&&/^[a-f0-9]{32}$/.test(m.windowId||'')&&m.environment==='LOCAL'&&equal(m.scope,SCOPE)&&equal(m.maximum,MAXIMUM)&&m.targetSha256===TARGET,'MANIFEST_INVALID');
 check(/^[a-f0-9]{64}$/.test(m.profileSha256||'')&&Object.keys(m.sources||{}).length===SOURCES.length&&SOURCES.every(file=>/^[a-f0-9]{64}$/.test(m.sources[file]||''))&&m.native&&Object.keys(m.native).length===2&&['exeSha256','librarySha256'].every(key=>/^[a-f0-9]{64}$/.test(m.native[key]||'')),'HASHES_INVALID');return m;
}
function load(file,{root=ROOT}={}){
 file=path.resolve(file);const m=validate(read(file)),directory=path.join(root,'.tmp','doc133-final-case-'+m.windowId);check(file===path.join(directory,'proposal.json'),'PATH_INVALID');
 for(const target of [directory,file,path.join(directory,'profile.json'),path.join(directory,'native')])check(!fs.lstatSync(target).isSymbolicLink(),'REPARSE_PATH');
 const baseline=()=>{
  check(SOURCES.every(source=>sha(path.join(root,source))===m.sources[source])&&!fs.existsSync(path.join(root,'app_offline.htm')),'SOURCE_OR_RUNTIME_CHANGED');
  check(sha(path.join(directory,'profile.json'))===m.profileSha256&&sha(path.join(directory,'native/PerfilImportacionTests.exe'))===m.native.exeSha256&&sha(path.join(directory,'native/PerfilImportacion.dll'))===m.native.librarySha256,'INPUT_CHANGED');
 };
 check(!fs.existsSync(path.join(directory,'claim.json'))&&!fs.existsSync(path.join(directory,'result.json')),'WINDOW_CONSUMED');baseline();const profile=read(path.join(directory,'profile.json'));check(equal(Object.keys(profile).sort(),['docuarchiOdbcDsn','odbcDsn'])&&Object.values(profile).every(value=>typeof value==='string'&&/^[A-Za-z0-9 _.-]{1,128}$/.test(value)),'PROFILE_INVALID');return{m,directory,profile,root,baseline,file};
}
function assertAuthorization(m,a,manifestSha256){check(a&&a.version===1&&a.authorized===true&&a.windowId===m.windowId&&a.kind===m.kind&&a.environment==='LOCAL'&&a.manifestSha256===manifestSha256&&equal(a.scope,m.scope)&&equal(a.maximum,m.maximum),'AUTHORIZATION_REQUIRED');}
function decode(exe,packet,{spawn=cp.spawn}={}){
 return new Promise((resolve,reject)=>{
  const input=JSON.stringify(packet);if(Buffer.byteLength(input)>2097152){reject(Error('DOC133_FINAL_NATIVE_INPUT_LIMIT'));return;}
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','ComSpec','PATHEXT'].includes(key)));
  const child=spawn(exe,['--doc133-final-evidence-stdin'],{windowsHide:true,stdio:['pipe','pipe','pipe'],env});let stdout='',settled=false;
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve(value);};
  const timer=setTimeout(()=>{child.kill();finish(Error('DOC133_FINAL_NATIVE_TIMEOUT'));},30000);
  child.stdout.setEncoding('utf8');child.stdout.on('data',chunk=>{stdout+=chunk;if(stdout.length>131072){child.kill();finish(Error('DOC133_FINAL_NATIVE_OUTPUT_LIMIT'));}});
  child.stderr.resume();child.once('error',()=>finish(Error('DOC133_FINAL_NATIVE_START_FAILED')));child.stdin.on('error',()=>finish(Error('DOC133_FINAL_NATIVE_INPUT_FAILED')));
  child.once('close',code=>{if(code!==0){finish(Error('DOC133_FINAL_NATIVE_REJECTED'));return;}try{finish(null,JSON.parse(stdout.replace(/^\uFEFF/,'')));}catch{finish(Error('DOC133_FINAL_NATIVE_OUTPUT_INVALID'));}});child.stdin.end(input);
 });
}
function prepare(){
 const windowId=crypto.randomBytes(16).toString('hex'),directory=path.join(ROOT,'.tmp','doc133-final-case-'+windowId);fs.mkdirSync(path.join(directory,'native'),{recursive:true});
 const live=sha(path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'));
 const {exe}=require('../../../tests/doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(path.join(directory,'native'));
 const log=cp.execFileSync(exe,['--doc133-final-evidence-tests'],{cwd:ROOT,windowsHide:true,encoding:'utf8'});fs.writeFileSync(path.join(directory,'native/codec-tests.log'),log,{flag:'wx'});
 fs.copyFileSync(path.join(ROOT,'.tmp/doc133-selected-metadata-66a127504fe1f9b634a2d378ebfa0880/profile.json'),path.join(directory,'profile.json'),fs.constants.COPYFILE_EXCL);
 const m={version:1,issueKey:'DOC-133',kind:'SQL_READ_ONLY_FINAL_CASE',status:'PREPARED_NOT_AUTHORIZED',windowId,environment:'LOCAL',scope:SCOPE,maximum:MAXIMUM,targetSha256:TARGET,profileSha256:sha(path.join(directory,'profile.json')),sources:Object.fromEntries(SOURCES.map(source=>[source,sha(path.join(ROOT,source))])),native:{exeSha256:sha(exe),librarySha256:sha(path.join(directory,'native/PerfilImportacion.dll'))}};
 check(sha(path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'))===live,'ACTIVE_DLL_CHANGED');const file=path.join(directory,'proposal.json');fs.writeFileSync(file,JSON.stringify(m,null,2),{flag:'wx'});load(file);return{windowId,directory,file,status:'PREPARED_NOT_AUTHORIZED',maximum:MAXIMUM};
}
async function main(args,options={}){
 if(args.length===1&&args[0]==='--prepare')return prepare();
 const [mode,file]=args;check(args.length===2&&['--check','--execute'].includes(mode),'ARGUMENT_INVALID');const x=load(file,options),{m,directory,profile,root,baseline}=x;
 if(mode==='--check')return{windowId:m.windowId,status:'CHECK_PASS_NO_CONNECTION',maximum:m.maximum};
 assertAuthorization(m,read(path.join(directory,'authorization.json')),sha(x.file));(options.requireInteractiveConsole||tty.requireInteractiveConsole)();
 fs.writeFileSync(path.join(directory,'claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 const state={windowId:m.windowId,status:'WAITING_PRIVATE_INPUT',select:0,http:0,applicationSessions:0,mutations:0},save=()=>fs.writeFileSync(path.join(directory,'state.json'),JSON.stringify(state,null,2)),values={};let environment;
 let report={windowId:m.windowId,status:'STOPPED',http:0,applicationSessions:0,mutations:0};save();
 try{
  for(const[key,label]of [['user','Cuenta SQL de sólo lectura LOCAL'],['password','Contraseña SQL de sólo lectura']]){state.waitingFor=key;save();await (options.collectValue||tty.collectValue)(values,key,label,{secret:true});check(typeof values[key]==='string'&&values[key].length>0,'PRIVATE_INPUT_REQUIRED');}
  delete state.waitingFor;baseline();state.status='READING';save();const deadline=Date.now()+600000;
  environment={...process.env,DOC133_RA_E2E_ODBC_DSN:profile.odbcDsn,DOC133_DA_E2E_ODBC_DSN:profile.docuarchiOdbcDsn,DOC133_RA_E2E_MYSQL_USER:values.user,DOC133_RA_E2E_MYSQL_PASSWORD:values.password,DOC133_DA_E2E_MYSQL_USER:values.user,DOC133_DA_E2E_MYSQL_PASSWORD:values.password,DOC133_RA_E2E_EXPECTED_TARGET_HASH:TARGET,DOC133_DA_E2E_EXPECTED_TARGET_HASH:TARGET};
  const query=async(origin,sql,params)=>{baseline();check(state.select<32&&Date.now()<deadline,'BUDGET');state.select++;save();return(options.queryRows||queryRows)(sql,params,environment,origin==='RA'?'DOC133_RA_E2E':'DOC133_DA_E2E',{execute:(exe,argv,opts)=>execute(exe,argv,{...opts,timeout:Math.max(1,Math.min(30000,deadline-Date.now()))})});};
  const result=await inspect({query,scope:m.scope,priorClosure:read(path.join(root,PRIOR)),decode:async packet=>{baseline();return(options.decode||decode)(path.join(directory,'native/PerfilImportacionTests.exe'),packet);}});baseline();check(Date.now()<deadline,'BUDGET');report={windowId:m.windowId,...result};
 }catch(error){report.code=/^(?:DOC111|DOC133)_[A-Z0-9_]{1,100}$/.test(error.message)?error.message:'DOC133_FINAL_READ_STOPPED';}
 finally{
  for(const key of Object.keys(values))delete values[key];if(environment)for(const key of Object.keys(environment))if(/^DOC133_/.test(key))delete environment[key];
  report.select=state.select;report.finishedUtc=new Date().toISOString();fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify(report,null,2));delete state.waitingFor;state.status=report.status;state.credentialsCleared=true;state.finishedUtc=report.finishedUtc;save();
 }
 return{windowId:m.windowId,status:report.status,select:state.select,http:0,mutations:0,credentialsCleared:true};
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{console.log(JSON.stringify(result));if(!['PREPARED_NOT_AUTHORIZED','CHECK_PASS_NO_CONNECTION','READ_COMPLETE_FINAL_CASE'].includes(result.status))process.exitCode=2;}).catch(error=>{console.error(/^DOC133_[A-Z0-9_]+$/.test(error.message)?error.message:'DOC133_FINAL_PREFLIGHT_STOPPED');process.exitCode=2;});
module.exports={main,prepare,load,validate,assertAuthorization,decode,SOURCES,ROOT,TARGET,PRIOR};
