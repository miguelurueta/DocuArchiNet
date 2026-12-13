'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
test('DOC133 text matrix compiles the production SQL primitive and rejects missing authority/scope before connections',()=>{
 const directory=path.join(__dirname,'..','.tmp','doc133-text-matrix-guards-'+require('node:crypto').randomBytes(16).toString('hex'));fs.mkdirSync(directory);
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(directory);
 const output=cp.execFileSync(exe,['--doc133-text-matrix-guards'],{encoding:'utf8',windowsHide:true});assert.match(output,/DOC133 text matrix guards: PASS; connections=0/);assert.match(output,/MySQL matrix NOT_EXECUTED/);
 assert.match(output,/Unicode read and safe failure diagnostics: PASS; SQL doubles; connections=0/);
});
test('DOC133 text matrix authorization binds the exact temporary-only budget and manifest',()=>{
 const {authorize,MAXIMUM}=require('../tools/e2e/scripts/run-doc133-text-matrix.cjs'),target='24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91',m={windowId:'a'.repeat(32),kind:'MYSQL_TEMPORARY_TEXT_MATRIX',maximum:MAXIMUM};
 const a={version:1,authorized:true,windowId:m.windowId,kind:m.kind,environment:'LOCAL',manifestSha256:'b'.repeat(64),maximum:MAXIMUM,targetSha256:target};authorize(m,a,a.manifestSha256);
 for(const mutation of [{authorized:false},{environment:'OTHER'},{windowId:'c'.repeat(32)},{targetSha256:'d'.repeat(64)},{maximum:{...MAXIMUM,businessTableWrites:1}},{maximum:{...MAXIMUM,temporaryTables:4}}])assert.throws(()=>authorize(m,{...a,...mutation},a.manifestSha256),/AUTHORIZATION_REQUIRED/);
 const maximum={...MAXIMUM,commands:2048};assert.throws(()=>authorize({...m,maximum},{...a,maximum},a.manifestSha256),/AUTHORIZATION_REQUIRED/);
});
test('DOC133 text matrix bridge rejects another purpose before native claims, credentials or SQL',()=>{
 const root=path.resolve(__dirname,'..'),windowId=require('node:crypto').randomBytes(16).toString('hex'),directory=path.join(root,'.tmp','doc133-text-matrix-'+windowId);fs.mkdirSync(directory);
 fs.writeFileSync(path.join(directory,'proposal.json'),JSON.stringify({windowId,kind:'OTHER',environment:'LOCAL'}));fs.writeFileSync(path.join(directory,'authorization.json'),'{}');
 assert.throws(()=>cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(root,'tools/e2e/scripts/invoke-doc133-text-matrix.ps1'),'-WindowId',windowId],{windowsHide:true,stdio:'pipe'}));
 const failure=JSON.parse(fs.readFileSync(path.join(directory,'native-error.json'),'utf8'));assert.equal(failure.code,'DOC133_TEXT_MANIFEST_INVALID');assert.equal(fs.existsSync(path.join(directory,'native.claim')),false);
});

function matrixFixture(){
 const crypto=require('node:crypto'),api=require('../tools/e2e/scripts/run-doc133-text-matrix.cjs'),root=path.resolve(__dirname,'..'),windowId=crypto.randomBytes(16).toString('hex'),directory=path.join(root,'.tmp','doc133-text-matrix-'+windowId),native=path.join(directory,'native');
 fs.mkdirSync(native,{recursive:true});
 for(const name of ['PerfilImportacionTests.exe','PerfilImportacion.dll','MySql.Data.dll','Newtonsoft.Json.dll','itextsharp.dll','guards.log'])fs.writeFileSync(path.join(native,name),'LOCAL PREFLIGHT FIXTURE ONLY');
 const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),file=path.join(directory,'proposal.json');
 const m={version:1,issueKey:'DOC-133',kind:'MYSQL_TEMPORARY_TEXT_MATRIX',environment:'LOCAL',windowId,targetSha256:'24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91',port:3306,dsn:'MembershipUsers',maximum:api.MAXIMUM,sources:Object.fromEntries(api.sources().map(name=>[name,hash(path.join(root,name))])),native:Object.fromEntries(fs.readdirSync(native).map(name=>[name,hash(path.join(native,name))]))};
 const write=(name,value)=>fs.writeFileSync(path.join(directory,name),JSON.stringify(value));
 const seal=(manifest=m)=>{write('proposal.json',manifest);write('authorization.json',{version:1,authorized:true,windowId,kind:m.kind,environment:'LOCAL',manifestSha256:hash(file),maximum:manifest.maximum,targetSha256:m.targetSha256});};
 seal();return{api,m,directory,file,native,write,seal};
}

test('DOC133 native preflight binds inventory, manifest, authorization and single-use claims without SQL',async()=>{
 const {api,m,directory,file,native,write,seal}=matrixFixture();
 assert.equal((await api.main(['--check',file])).status,'CHECK_PASS_NO_CONNECTION');
 assert.throws(()=>api.load(file,{native:true}),/WINDOW_CONSUMED/);
 write('claim.json',{windowId:m.windowId});
 assert.equal((await api.main(['--check-native',file])).status,'NATIVE_CHECK_PASS_NO_CONNECTION');
 assert.throws(()=>api.load(file),/WINDOW_CONSUMED/);
 write('claim.json',{windowId:'f'.repeat(32)});assert.throws(()=>api.load(file,{native:true}),/CLAIM_INVALID/);write('claim.json',{windowId:m.windowId});
 write('authorization.json',{});assert.throws(()=>api.load(file,{native:true}),/AUTHORIZATION_REQUIRED/);seal();
 seal({...m,sources:{}});assert.throws(()=>api.load(file,{native:true}),/SOURCE_CHANGED/);seal();
 seal({...m,native:{}});assert.throws(()=>api.load(file,{native:true}),/NATIVE_CHANGED/);seal();
 seal({...m,sources:{...m.sources,'tests/doc133-text-matrix.test.cjs':'0'.repeat(64)}});assert.throws(()=>api.load(file,{native:true}),/SOURCE_CHANGED/);seal();
 fs.appendFileSync(path.join(native,'guards.log'),'CHANGED');assert.throws(()=>api.load(file,{native:true}),/NATIVE_CHANGED/);fs.writeFileSync(path.join(native,'guards.log'),'LOCAL PREFLIGHT FIXTURE ONLY');
 const before=api.load(file,{native:true});seal({...m,extra:'changed after load'});assert.throws(before.baseline,/PATH_OR_RUNTIME_CHANGED/);seal();
 fs.writeFileSync(path.join(directory,'native.claim'),'');assert.throws(()=>api.load(file,{native:true}),/WINDOW_CONSUMED/);
});

test('DOC133 direct PowerShell bridge denies an expanded budget before native claim or SQL',()=>{
 const {m,directory,write,seal}=matrixFixture();write('claim.json',{windowId:m.windowId});seal({...m,maximum:{...m.maximum,businessTableWrites:1}});
 assert.throws(()=>cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.resolve(__dirname,'../tools/e2e/scripts/invoke-doc133-text-matrix.ps1'),'-WindowId',m.windowId],{windowsHide:true,stdio:'pipe'}));
 const failure=JSON.parse(fs.readFileSync(path.join(directory,'native-error.json'),'utf8'));assert.match(failure.code,/DOC133_TEXT_(MANIFEST_INVALID|NATIVE_PREFLIGHT_FAILED)/);assert.equal(fs.existsSync(path.join(directory,'native.claim')),false);
});

test('DOC133 failure evidence retains closed phases and bounded partial counts without private details',()=>{
 const {failureDetails}=require('../tools/e2e/scripts/run-doc133-text-matrix.cjs');
 const details={phase:'ROUNDTRIP',charset:'latin1',field:'nombre_indice',commands:103,transactions:25,registeredTemporaryTables:2,roundTrips:9,staleCasRejected:12,rollbackPoints:3,preflightRejectedWithoutUpdate:4,businessTableWrites:0,http:0,applicationSessions:0,writerCalls:0};
 assert.deepEqual(failureDetails({...details,connection:'PRIVATE',value:'PRIVATE',message:'PRIVATE'}),details);
 for(const change of [{phase:'PRIVATE'},{charset:'PRIVATE'},{field:'PRIVATE'},{commands:1025},{transactions:-1},{roundTrips:28},{businessTableWrites:1},{http:1}])assert.throws(()=>failureDetails({...details,...change}),/FAILURE_DETAILS_INVALID/);
});
