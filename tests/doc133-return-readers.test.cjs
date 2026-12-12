'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const build=require('../tools/e2e/scripts/build-doc133-compatible-return.cjs');
const {createRuntimeLease,watchRuntimeLease,sha}=require('../tools/e2e/scripts/support/laboratory-runtime-lease.cjs');
const policy=require('../tools/e2e/tests/support/doc133-retorno.cjs');
const legacyProtocols=policy.PROTOCOLS.filter(p=>['RECUPERAR_PREPARADO_V1','CONSOLIDAR_CAUSAS_V1'].includes(p));
test('DOC133 explicit historical binary and compiled returns preserve the two original protocols',{
 skip:!process.env.DOC133_READER_PREVIOUS||!process.env.DOC133_READER_CANDIDATE||!process.env.DOC133_RETURN_BUILD?'Requires explicit isolated historical/candidate/return builds; active DLL is not an incompatible fixture':false
},async()=>{
 const root=build.ROOT,dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-readers-'));
 const isolated=input=>{const file=path.resolve(root,input),relative=path.relative(path.join(root,'.tmp'),file);assert.ok(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative),'Reader fixture must stay in .tmp');assert.equal(fs.realpathSync(file),file,'Reader fixture must not follow a junction');return file;};
 const returnDir=isolated(process.env.DOC133_RETURN_BUILD);
 const returnBuild=fs.existsSync(path.join(returnDir,'build-result.json'))?JSON.parse(fs.readFileSync(path.join(returnDir,'build-result.json'),'utf8')):build.build(returnDir);
 assert.equal(returnBuild.status,'COMPILED_COMPATIBLE_RETURN_NOT_CERTIFIED');
 const previous=isolated(process.env.DOC133_READER_PREVIOUS),feature=isolated(process.env.DOC133_READER_CANDIDATE),compatible=isolated(returnBuild.candidatePath);
 assert.equal(compatible,path.join(returnDir,'bin/GestionDocumental-Docuarchi.net.dll'));
 const live=path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'),activeHash=sha(fs.readFileSync(live));
 const originalHash=sha(fs.readFileSync(previous)),featureHash=sha(fs.readFileSync(feature));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 const output=cp.execFileSync(exe,['--doc133-readers',previous,feature,compatible],{cwd:root,encoding:'utf8'});fs.writeFileSync(path.join(dir,'native-readers.log'),output);
 assert.match(output,/DOC133 compiled readers: previous incompatible; feature and return read both protocols/);
 const proof={version:1,issueKey:'DOC-133',kind:'READERS_VERIFIED',packages:[feature,compatible].map(file=>({dllSha256:sha(fs.readFileSync(file)),preparedReader:true,causalReader:true}))};
 fs.writeFileSync(path.join(dir,'reader-proof.json'),JSON.stringify(proof,null,2));
 const history=path.join(dir,'history.json');fs.writeFileSync(history,JSON.stringify({protocols:policy.PROTOCOLS,immutable:'synthetic audit retained'}));const historyHash=sha(fs.readFileSync(history));
 const makeLease=(name,baseline,candidate)=>{
  const area=path.join(dir,name),target=path.join(area,'site/bin/GestionDocumental-Docuarchi.net.dll'),m={runtimeRoot:path.join(area,'site'),candidatePath:path.join(area,'candidate.dll'),backupPath:path.join(area,'backup.dll'),reserveBackupPath:path.join(area,'reserve.dll'),leaseJournal:path.join(area,'lease.json'),originalSha256:sha(fs.readFileSync(baseline)),candidateSha256:sha(fs.readFileSync(candidate))};
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(baseline,target);fs.copyFileSync(candidate,m.candidatePath);
  const lease=createRuntimeLease(m,{root:dir,target,errorPrefix:'DOC133_RETURN_',tag:name},fs,()=>true);lease.backup();fs.writeFileSync(m.leaseJournal,JSON.stringify({stage:'GUARD_READY',ownerPid:process.pid,guardPid:process.pid+1000}));lease.activate();return {m,lease,target};
 };
 const bad=makeLease('incompatible',previous,feature);
 for(const protocol of policy.PROTOCOLS)assert.throws(()=>policy.restoreCompatible(bad.lease,proof,[protocol]),/INCOMPATIBLE_READER/);
 const badGuard=policy.withCompatibleReturn(bad.lease,proof,()=>[...legacyProtocols]);
 await assert.rejects(watchRuntimeLease({...bad.m,maximumRuntimeSeconds:60},String(process.pid),badGuard,{errorPrefix:'DOC133_RETURN_',alive:()=>false}),/INCOMPATIBLE_READER/);
 assert.equal(sha(fs.readFileSync(bad.target)),featureHash);assert.equal(sha(fs.readFileSync(history)),historyHash);
 assert.throws(()=>policy.restoreCompatible(bad.lease,proof,null),/DURABLE_STATE_UNKNOWN/);
 // Corrección hacia adelante sólo en este sitio temporal; el lease anterior
 // ve un cambio externo y no puede sobreescribir el lector compatible.
 fs.copyFileSync(compatible,bad.target);assert.throws(()=>bad.lease.restore(),/EXTERNAL_CHANGE/);assert.equal(sha(fs.readFileSync(history)),historyHash);
 const good=makeLease('compatible',compatible,feature);assert.throws(()=>policy.restoreCompatible(good.lease,proof,['CONTINUAR_SEGURO_V1']),/INCOMPATIBLE_READER/);const goodGuard=policy.withCompatibleReturn(good.lease,proof,()=>[...legacyProtocols]);await watchRuntimeLease({...good.m,maximumRuntimeSeconds:60},String(process.pid),goodGuard,{errorPrefix:'DOC133_RETURN_',alive:()=>false});assert.equal(sha(fs.readFileSync(good.target)),returnBuild.candidateSha256);
 const before=makeLease('before-event',previous,feature);policy.restoreCompatible(before.lease,null,[]);assert.equal(sha(fs.readFileSync(before.target)),originalHash);
 assert.equal(sha(fs.readFileSync(previous)),originalHash);assert.equal(sha(fs.readFileSync(history)),historyHash);assert.equal(sha(fs.readFileSync(live)),activeHash);
 fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify({issueKey:'DOC-133',status:'PASS',compiledReadersVerified:true,previousReaderIncompatible:true,incompatibleRestoreBlocked:true,compatibleRestoreVerified:true,forwardFixRetainsHistory:true,activeDllUnchanged:true,sql:false,iis:false,returnDllSha256:returnBuild.candidateSha256,featureDllSha256:featureHash},null,2));
});
