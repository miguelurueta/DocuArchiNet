'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),test=require('node:test'),assert=require('node:assert/strict');
const {validate,load,main,assertAuthorization,safeComparison,COMPARISON_FIELDS,MAXIMUM,SCHEMA_MAXIMUM,SOURCE_FILES}=require('../tools/e2e/scripts/inspect-doc133-selected-metadata.cjs');
const root=path.resolve(__dirname,'..'),sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function fixture(){
 const localRoot=fs.mkdtempSync(path.join(root,'.tmp/doc133-selected-window-test-'));fs.mkdirSync(path.join(localRoot,'bin'));fs.writeFileSync(path.join(localRoot,'bin/GestionDocumental-Docuarchi.net.dll'),'synthetic-dll');
 for(const file of SOURCE_FILES){const target=path.join(localRoot,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,file),target);}
 const windowId=crypto.randomBytes(16).toString('hex'),dir=path.join(localRoot,'.tmp/doc133-selected-metadata-'+windowId);fs.mkdirSync(dir,{recursive:true});const profile=path.join(dir,'profile.json');fs.writeFileSync(profile,JSON.stringify({odbcDsn:'synthetic',docuarchiOdbcDsn:'synthetic'}));
 const scope={loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',actorRef:'141',ambitoRef:'2',nivelRef:'223',documentoId:'11455',inventarioId:'32858',expedienteId:'717',relacionId:'1141',revisionLote:5491,revisionArchivo:6};
 const m={version:1,issueKey:'DOC-133',kind:'SQL_READ_ONLY_SELECTED_METADATA',windowId,status:'PREPARED_NOT_AUTHORIZED',environment:'LOCAL',scope,maximum:{...MAXIMUM},dllSha256:sha(path.join(localRoot,'bin/GestionDocumental-Docuarchi.net.dll')),profileSha256:sha(profile),sourceFiles:SOURCE_FILES.map(file=>({file,sha256:sha(path.join(localRoot,file))}))};
 const file=path.join(dir,'proposal.json'),save=()=>fs.writeFileSync(file,JSON.stringify(m));save();return{m,dir,file,profile,save,options:{root:localRoot}};
}
test('selected metadata --check validates a closed unconsumed window without credentials, SQL or claim',async()=>{
 const f=fixture(),r=await main(['--check',f.file],f.options);assert.equal(r.status,'CHECK_PASS');assert.equal(r.realExecution,false);for(const name of ['claim.json','authorization.json','state.json','result.json'])assert.equal(fs.existsSync(path.join(f.dir,name)),false);
});
test('recovery schema uses its own exact kind and 64 SELECT authorization, never the metadata budget',async()=>{
 const f=fixture();f.m.kind='SQL_READ_ONLY_RECOVERY_SCHEMA';f.m.maximum={...SCHEMA_MAXIMUM};f.save();const checked=await main(['--check',f.file],f.options);assert.deepEqual(checked.maximum,SCHEMA_MAXIMUM);assert.equal(checked.realExecution,false);
 assert.throws(()=>validate({...f.m,maximum:{...MAXIMUM}}),/MANIFEST_INVALID/);
 const authorization={version:1,authorized:true,windowId:f.m.windowId,kind:f.m.kind,environment:'LOCAL',manifestSha256:sha(f.file),scope:f.m.scope,maximum:{...SCHEMA_MAXIMUM}};
 assert.doesNotThrow(()=>assertAuthorization(f.m,authorization,sha(f.file)));
 assert.throws(()=>assertAuthorization(f.m,{...authorization,kind:'SQL_READ_ONLY_SELECTED_METADATA'},sha(f.file)),/AUTHORIZATION_REQUIRED/);
 assert.equal(fs.existsSync(path.join(f.dir,'claim.json')),false);
});
test('selected metadata comparison reporting is closed to thirteen booleans and never accepts raw values',()=>{
 const flags=Object.fromEntries(COMPARISON_FIELDS.map(k=>[k,true]));flags.listingName=false;assert.deepEqual(safeComparison(flags).failedChecks,['listingName']);
 for(const patch of [{...flags,listingName:'PRIVATE-NAME'},{...flags,raw:'PRIVATE-NAME'},{...flags,expedition:undefined}])assert.throws(()=>safeComparison(patch),/COMPARISON_INVALID/);
});
test('selected metadata window rejects wider budgets, another environment, unknown fields and noncanonical scope',()=>{
 const f=fixture();assert.equal(validate(f.m),f.m);
 for(const patch of [{environment:'PRODUCTION'},{extra:true},{maximum:{...MAXIMUM,select:129}},{maximum:{...MAXIMUM,http:1}},{maximum:{...MAXIMUM,mutations:1}},{scope:{...f.m.scope,intentoId:'019093'}},{scope:{...f.m.scope,revisionLote:0}}])assert.throws(()=>validate({...f.m,...patch}));
});
test('selected metadata rejects consumed windows, altered DSN profiles, source proof and DLL baseline before execution',()=>{
 const used=fixture();fs.writeFileSync(path.join(used.dir,'claim.json'),'{}');assert.throws(()=>load(used.file,used.options),/WINDOW_CONSUMED/);
 const profile=fixture();fs.appendFileSync(profile.profile,' ');assert.throws(()=>load(profile.file,profile.options),/PROFILE_CHANGED/);
 const source=fixture();source.m.sourceFiles[0].sha256='a'.repeat(64);source.save();assert.throws(()=>load(source.file,source.options),/SOURCES_CHANGED/);
 const dll=fixture();dll.m.dllSha256='b'.repeat(64);dll.save();assert.throws(()=>load(dll.file,dll.options),/RUNTIME_CHANGED/);
});
test('selected metadata execution requires authorization tied to exact manifest, resources and budgets',async()=>{
 const f=fixture(),a={version:1,authorized:true,windowId:f.m.windowId,kind:f.m.kind,environment:'LOCAL',manifestSha256:sha(f.file),scope:f.m.scope,maximum:MAXIMUM};assert.doesNotThrow(()=>assertAuthorization(f.m,a,sha(f.file)));
 for(const patch of [{authorized:false},{manifestSha256:'c'.repeat(64)},{windowId:'a'.repeat(32)},{scope:{...f.m.scope,archivoId:'9679'}},{maximum:{...MAXIMUM,select:129}}])assert.throws(()=>assertAuthorization(f.m,{...a,...patch},sha(f.file)),/AUTHORIZATION_REQUIRED/);
 await assert.rejects(main(['--execute',f.file],f.options));assert.equal(fs.existsSync(path.join(f.dir,'claim.json')),false);
});
test('selected metadata clears private inputs and emits only a closed failure when its private collector is interrupted',async()=>{
 const f=fixture(),collector=require('../tools/e2e/scripts/support/interactive-e2e-console.cjs'),previous={requireInteractiveConsole:collector.requireInteractiveConsole,collectValue:collector.collectValue};let captured;
 fs.writeFileSync(path.join(f.dir,'authorization.json'),JSON.stringify({version:1,authorized:true,windowId:f.m.windowId,kind:f.m.kind,environment:'LOCAL',manifestSha256:sha(f.file),scope:f.m.scope,maximum:MAXIMUM}));
 collector.requireInteractiveConsole=()=>{};collector.collectValue=async(values,key)=>{captured=values;values[key]='CREDENTIAL_SENTINEL';throw Error('CREDENTIAL_SENTINEL');};
 try{
  const r=await main(['--execute',f.file],f.options);assert.equal(r.status,'STOPPED');assert.equal(r.credentialsCleared,true);assert.equal(r.select,0);assert.deepEqual(captured,{});
  for(const name of ['result.json','state.json','claim.json'])assert.equal(fs.readFileSync(path.join(f.dir,name),'utf8').includes('CREDENTIAL_SENTINEL'),false);
  await assert.rejects(main(['--execute',f.file],f.options),/WINDOW_CONSUMED/);
 }finally{Object.assign(collector,previous);}
});
