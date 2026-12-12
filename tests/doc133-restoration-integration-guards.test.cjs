'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
test('DOC133 RESTORE bridge rejects a preparation grant before native claims or connection resolution',()=>{
 const root=path.resolve(__dirname,'..'),id=require('node:crypto').randomBytes(16).toString('hex'),dir=path.join(root,'.tmp','doc133-lab-'+id);
 fs.mkdirSync(dir);fs.writeFileSync(path.join(dir,'laboratory.json'),JSON.stringify({version:1,windowId:id,runtimeRoot:path.join(dir,'site'),purpose:'RESTORATION_INTEGRATION'}));
 fs.writeFileSync(path.join(dir,'window.claim.json'),'{}');
 fs.writeFileSync(path.join(dir,'restoration-authorization.json'),JSON.stringify({authorized:true,windowId:id,scope:'PREPARATION_ONLY',environment:'LOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'7'}));
 assert.throws(()=>cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(root,'tools/e2e/scripts/invoke-doc133-laboratory-native.ps1'),'-WindowId',id,'-Step','RESTORE'],{cwd:root,windowsHide:true,stdio:'pipe'}));
 const result=JSON.parse(fs.readFileSync(path.join(dir,'native-restore-error.json'),'utf8'));
 assert.equal(result.code,'DOC133_REPAIR_AUTHORIZATION_REQUIRED');assert.equal(fs.existsSync(path.join(dir,'native-restore.claim')),false);
});
test('DOC133 RESTORE bridge binds the fixture identity before loading a native harness or credentials',()=>{
 const crypto=require('node:crypto'),root=path.resolve(__dirname,'..'),id=crypto.randomBytes(16).toString('hex'),dir=path.join(root,'.tmp','doc133-lab-'+id),hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 fs.mkdirSync(dir);const manifest=path.join(dir,'laboratory.json'),scope=path.join(dir,'native-restoration-scope.json');
 fs.writeFileSync(manifest,JSON.stringify({version:1,windowId:id,fixtureRunId:crypto.randomBytes(16).toString('hex'),runtimeRoot:path.join(dir,'site'),purpose:'RESTORATION_INTEGRATION'}));
 fs.writeFileSync(scope,JSON.stringify({Version:1,WindowId:id,FixtureRunId:crypto.randomBytes(16).toString('hex'),RuntimeRoot:path.join(dir,'site')}));
 fs.writeFileSync(path.join(dir,'window.claim.json'),'{}');
 fs.writeFileSync(path.join(dir,'restoration-authorization.json'),JSON.stringify({authorized:true,windowId:id,scope:'RESTORE_NATIVE_OWN_FIXTURE',environment:'LOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'7',manifestSha256:hash(manifest),scopeSha256:hash(scope)}));
 assert.throws(()=>cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(root,'tools/e2e/scripts/invoke-doc133-laboratory-native.ps1'),'-WindowId',id,'-Step','RESTORE'],{cwd:root,windowsHide:true,stdio:'pipe'}));
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'native-restore-error.json'),'utf8')).code,'DOC133_REPAIR_SCOPE_INVALID');
 assert.equal(fs.existsSync(path.join(dir,'native-restore.claim')),false);assert.equal(fs.existsSync(path.join(dir,'native')),false);
});
test('DOC133 real restoration entry binds native methods and denies unscoped access before a connection',()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-repair-integration-guards-')),{exe}=compileBehaviorHarness(dir);
 const run=mode=>cp.execFileSync(exe,[mode],{cwd:root,encoding:'utf8',windowsHide:true});
 const guards=run('--doc133-restoration-integration-guards');fs.writeFileSync(path.join(dir,'guards.log'),guards);
 assert.match(guards,/DOC133 restoration integration guards: passed; connections=0; real MySQL NOT_EXECUTED/);
 const regression=run('--doc133-restoration-only');fs.writeFileSync(path.join(dir,'restoration-regression.log'),regression);
 assert.match(regression,/DOC-133 restoration cases: 20 passed/);
 fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify({status:'PASS_LOCAL_GUARDS_AND_REGRESSION',nativeEntryCompiled:true,realConnections:0,realIntegrationExecuted:false,restorationSql:'DOUBLES',ntfs:'REAL_LOCAL_FIXTURES'}));
});
