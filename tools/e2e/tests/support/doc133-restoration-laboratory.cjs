'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),{promisify,isDeepStrictEqual:equal}=require('node:util');
const runtime=require('../../scripts/support/doc133-laboratory-runtime.cjs'),fixture=require('./doc133-restoration-fixture.cjs'),shared=require('./doc111-importacion-carpetas.cjs');
const {sources}=require('../../scripts/run-doc133-text-matrix.cjs'),{createBudget}=require('./doc131-egresos.cjs'),{queryRows}=require('../../scripts/support/doc32-e2e-odbc.cjs');
const execute=promisify(cp.execFile),read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const check=(value,code)=>{if(!value)throw Error('DOC133_FIXTURE_'+code);};
const MAXIMUM_NATIVE=Object.freeze({transactions:48,controlSelects:2048,seconds:900});
function load(file,expectedPurpose='RESTORATION_INTEGRATION'){
 file=path.resolve(file);const m=runtime.manifest(file),directory=path.dirname(file);
 check(['RESTORATION_INTEGRATION','RECOVERY_THREE_FILE_E2E'].includes(expectedPurpose)&&m.version===1&&m.purpose===expectedPurpose&&m.fixtureScope?.windowId===m.windowId&&m.fixtureScope.fixtureRunId===m.fixtureRunId&&/^[a-f0-9]{64}$/.test(m.fixtureCandidateSha256||'')&&/^[a-f0-9]{64}$/.test(m.environmentHash||'')&&m.fixtureInputHashes&&m.fixtureNativeHashes,'MANIFEST_INVALID');
 const baseline=()=>{
  check(equal(Object.keys(m.fixtureInputHashes).sort(),sources().concat(['GestionDocumental-Docuarchi.net.vbproj']).sort()),'SOURCE_INVENTORY_CHANGED');for(const [name,hash]of Object.entries(m.fixtureInputHashes))check(sha(path.join(runtime.ROOT,name))===hash,'SOURCE_CHANGED');
  const native=path.join(directory,'native');check(equal(Object.keys(m.fixtureNativeHashes).sort(),fs.readdirSync(native).sort()),'NATIVE_INVENTORY_CHANGED');
  for(const [name,hash]of Object.entries(m.fixtureNativeHashes)){check(!fs.lstatSync(path.join(native,name)).isSymbolicLink()&&sha(path.join(native,name))===hash,'NATIVE_CHANGED');}
  check(sha(path.join(m.runtimeRoot,'Web.config'))===m.fixtureConfigSha256,'CONFIG_CHANGED');
  check(read(path.join(native,'harness.json')).exe===path.join(native,'PerfilImportacionTests.exe'),'HARNESS_CHANGED');
 };
 baseline();return{file,m,directory,baseline,manifestSha256:sha(file)};
}
function authorize(x,grant){
 fixture.authorize(x.m.fixtureScope,grant,x.manifestSha256);
 check(grant.nativeRepair===true&&equal(grant.maximumNative,MAXIMUM_NATIVE),'NATIVE_AUTHORIZATION_REQUIRED');return grant;
}
function sealRepairGrant(x,scope,grant){
 authorize(x,grant);check(scope.WindowId===x.m.windowId&&scope.FixtureRunId===x.m.fixtureRunId&&scope.RuntimeRoot===x.m.runtimeRoot&&scope.CandidateDllSha256===x.m.fixtureCandidateSha256,'NATIVE_SCOPE_CHANGED');
 const scopeFile=path.join(x.directory,'native-restoration-scope.json');fs.writeFileSync(scopeFile,JSON.stringify(scope),{flag:'wx'});
 const authorization={authorized:true,windowId:x.m.windowId,environment:'LOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'7',scope:'RESTORE_NATIVE_OWN_FIXTURE',manifestSha256:x.manifestSha256,scopeSha256:sha(scopeFile),sourceAuthorizationSha256:sha(path.join(x.directory,'fixture-authorization.json'))};
 fs.writeFileSync(path.join(x.directory,'restoration-authorization.json'),JSON.stringify(authorization),{flag:'wx'});
}
async function runConfigured({browser,environment=process.env}){
 const x=load(environment.DOC133_LAB_MANIFEST),{m,directory,baseline}=x,grant=authorize(x,read(path.join(directory,'fixture-authorization.json'))),profile=shared.validateProfile(read(path.join(directory,'profile.json')));
 check(environment.DOC133_LAB_AUTHORIZED===m.windowId&&environment.DOC111_E2E_SCENARIO==='EXPEDIENTE'&&profile.baseUrl===m.baseUrl,'AUTHORIZATION_REQUIRED');
 check(['USER','PASSWORD','MYSQL_USER','MYSQL_PASSWORD'].every(key=>environment['DOC111_E2E_'+key]),'PRIVATE_INPUT_REQUIRED');
 check(!fs.existsSync(path.join(directory,'window.claim.json'))&&!fs.existsSync(path.join(directory,'e2e-result.json')),'WINDOW_CONSUMED');
 const appcmd=path.join(process.env.windir||'C:\\Windows','system32/inetsrv/appcmd.exe');
 const mapping=(await execute(appcmd,['list','vdir',m.siteName+'/GestionDocumental-Docuarchi.net/','/text:physicalPath'],{windowsHide:true})).stdout.trim();
 const pool=(await execute(appcmd,['list','app',m.siteName+'/GestionDocumental-Docuarchi.net','/text:applicationPool'],{windowsHide:true})).stdout.trim();
 const binding=(await execute(appcmd,['list','site',m.siteName,'/text:bindings'],{windowsHide:true})).stdout.trim();
 check(path.resolve(mapping)===m.runtimeRoot&&pool===m.poolName&&equal(binding.split(',').map(value=>value.trim()).sort(),['http/'+m.binding,'http/[::1]:'+new URL(m.baseUrl).port+':localhost'].sort()),'IIS_MAPPING_CHANGED');
 const store=require('../../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore();const lease=await store.acquire({contractId:'doc133-restoration-fixture',scope:'local',role:'two-files',resourceKey:m.windowId,generation:m.windowId});await store.consume(lease,m.windowId);
 fs.writeFileSync(path.join(directory,'window.claim.json'),JSON.stringify({windowId:m.windowId,startedUtc:new Date().toISOString()}),{flag:'wx'});
 let active,auth,stage='PRECHECK',failure,result={status:'STOPPED',windowId:m.windowId};
 const progress=value=>{stage=value;console.log('DOC133_LAB_PROGRESS='+value);fs.writeFileSync(path.join(directory,'progress.json'),JSON.stringify({stage,windowId:m.windowId,updatedUtc:new Date().toISOString()}));};
 const budget=createBudget(browser,(origin,sql,args)=>queryRows(sql,args,environment,origin==='RA'?'DOC111_E2E':'DOC111_DA_E2E'),{maximumSessions:1,maximumSelect:180,assertBrowserRequest:request=>{const url=new URL(request.url());return url.origin===new URL(m.baseUrl).origin?url.pathname.startsWith(new URL(m.baseUrl).pathname):!['localhost','127.0.0.1','docuarchi.local'].includes(url.hostname)&&request.method()==='GET';}});
 const admit=()=>{baseline();budget.assertActive();active.assertReady();check(sha(path.join(m.runtimeRoot,runtime.assets[0]))===m.fixtureCandidateSha256,'CANDIDATE_CHANGED');return true;};
 try{
  const owner=await budget.query('RA','SELECT u.id_Remit_Dest_Int AS actor,u.Empresa_Gestion_Documental_id_empresa AS company,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS allowed FROM remit_dest_interno u LEFT JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.id_Remit_Dest_Int=? AND u.Login_Usuario=? LIMIT 2',['141',environment.DOC111_E2E_USER]);
  check(owner.length===1&&String(owner[0].actor)==='141'&&String(owner[0].company)==='2'&&String(owner[0].active)==='1'&&String(owner[0].allowed)==='1','ACCOUNT_CHANGED');
  progress('ACTIVATING_RESTORATION_FIXTURE');active=await runtime.start(x.file);admit();
  progress('LOGIN');const authorization={environment:true,account:true,effects:true,discardable:true,select:true};auth=await shared.openSession(budget.browser,profile,environment,authorization);
  const driver=shared.createDriver(auth,profile,authorization);progress('PROVISIONING_RESTORATION_FIXTURE');
  const prepared=await fixture.prepare({scope:m.fixtureScope,grant,manifestSha256:x.manifestSha256,profile,bytes:shared.readFixture(profile),driver,query:budget.query,assertReady:admit,bindFixture:binding=>{authorization.doc133Laboratory=binding;},reference:(kind,id)=>fs.appendFileSync(path.join(directory,'references.ndjson'),JSON.stringify({kind,id})+'\n'),readClaim:()=>read(path.join(m.runtimeRoot,'App_Data/DOC133RestorationFixture/fault.claim.json')),runtimeRoot:m.runtimeRoot,candidateDllSha256:m.fixtureCandidateSha256,environmentHash:m.environmentHash});
  fs.writeFileSync(path.join(directory,'fixture.json'),JSON.stringify(prepared.fixture),{flag:'wx'});sealRepairGrant(x,prepared.nativeScope,grant);admit();
  progress('NATIVE_RESTORATION_ROLLBACK_AND_RACE');const integration=await require('./doc133-laboratory-host.cjs').native(m,'RESTORE');admit();
  check(integration.status==='PASS_REAL_RESTORATION_FIXTURE'&&integration.windowId===m.windowId&&integration.loteId===prepared.nativeScope.LoteId&&integration.archivoId===prepared.nativeScope.ArchivoId&&integration.intentoId===prepared.nativeScope.IntentoId&&integration.concurrentWinners===1&&integration.writerCalls===0&&integration.newDocuments===0&&integration.newReceipts===0&&integration.rollbackPoints>=7&&integration.rollbackPoints<=12&&integration.pausePreserved===true&&integration.siblingPreserved===true&&integration.originalPreserved===true&&integration.durableResultLookups===2&&integration.fullCharsetMatrixVerified===false&&integration.sqlDoubles===false,'NATIVE_RESULT_INVALID');
  result={status:'PASS_RESTORATION_LABORATORY',windowId:m.windowId,fixture:prepared.fixture,integration,provisioningStorageCalls:2,nativeRepairWriterCalls:0,resourcesPreserved:true,mainResourcesTouched:false,authenticatedIis:true,threeFileE2E:false};
 }catch(error){failure=true;budget.stop('UNEXPECTED_FAILURE');result={...result,status:'STOPPED',stage,code:/^(?:DOC133|DOC111|DOC119)_[A-Z0-9_]+$/.test(error.message)?error.message:'DOC133_FIXTURE_STOPPED_RESULT_UNCERTAIN'};if(error.storageOutcome)try{result.storageOutcome=fixture.storageFailureDetails(error);}catch{result.diagnosticCode='DOC133_FIXTURE_STORAGE_DIAGNOSTIC_INVALID';}}
 finally{
  if(auth)await auth.context.close().catch(()=>{});try{if(active)result.runtimeRestored=active.restore();}catch{result.status='STOPPED';result.runtimeRestored=false;result.code='DOC133_FIXTURE_RESTORATION_UNCONFIRMED';}
  budget.dispose();result.budget=budget.snapshot();result.finishedUtc=new Date().toISOString();fs.writeFileSync(path.join(directory,'e2e-result.json'),JSON.stringify(result,null,2));
 }
 if(failure||result.status!=='PASS_RESTORATION_LABORATORY')throw Error(result.code||'DOC133_FIXTURE_STOPPED');return result;
}
module.exports={MAXIMUM_NATIVE,load,authorize,sealRepairGrant,runConfigured};
if(require.main===module)try{
 check(process.argv.length===4&&process.argv[2]==='--check-native','ARGUMENT_INVALID');const x=load(process.argv[3]);authorize(x,read(path.join(x.directory,'fixture-authorization.json')));
 check(fs.existsSync(path.join(x.directory,'window.claim.json'))&&read(path.join(x.directory,'window.claim.json')).windowId===x.m.windowId&&!fs.existsSync(path.join(x.directory,'native-restore.claim'))&&!fs.existsSync(path.join(x.directory,'e2e-result.json')),'WINDOW_CONSUMED');
 console.log(JSON.stringify({status:'NATIVE_RESTORATION_PREFLIGHT_PASS',windowId:x.m.windowId}));
}catch{console.error('DOC133_FIXTURE_NATIVE_PREFLIGHT_STOPPED');process.exitCode=2;}
