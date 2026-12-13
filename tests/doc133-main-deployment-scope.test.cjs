'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),test=require('node:test'),assert=require('node:assert/strict'),{assertAuthorization,assertStrictProof,sourceInputs}=require('../tools/e2e/scripts/run-doc133-main-deployment.cjs');
test('DOC133 main deployment requires its own exact LOCAL grant with zero SQL, authentication and pool restart',()=>{
 const m={windowId:'a'.repeat(32),application:'Default Web Site/GestionDocumental-Docuarchi.net',packageId:'b'.repeat(32)},a={version:1,windowId:m.windowId,authorized:true,environment:'LOCAL',application:m.application,packageId:m.packageId,scope:'DEPLOY_ONLY',allowICWorkPreparation:true,allowOwnedMaintenance:true,allowPermanentCommit:true,allowPoolRestart:false,allowSql:false,allowAuthenticatedSessions:false,maximumHttp:3,maximumSeconds:900};
 assert.equal(assertAuthorization(m,a),a);
 for(const patch of [{authorized:false},{windowId:'c'.repeat(32)},{application:'another app'},{allowPoolRestart:true},{allowSql:true},{allowAuthenticatedSessions:true},{maximumHttp:4},{allowICWorkPreparation:false},{allowPermanentCommit:false}])assert.throws(()=>assertAuthorization(m,{...a,...patch}),/AUTHORIZATION_REQUIRED/);
});
test('DOC133 A requires certified strict persistence in candidate and compatible return, bound to their DLL hashes',()=>{
 const m={variant:'STRICT_A',entries:[{candidateSha256:'a'.repeat(64),compatibleSha256:'b'.repeat(64)}],icWorkPolicy:{mode:'PRESERVE_EXISTING',snapshot:{status:'EXISTING_VERIFIED',modifyRule:true,noDenyRules:true}}};
 const proof={status:'STRICT_A_BINARIES_VERIFIED_NOT_DEPLOYED',strictCandidateVerified:true,strictReturnVerified:true,bothReadersVerified:true,candidateSha256:m.entries[0].candidateSha256,compatibleReturnSha256:m.entries[0].compatibleSha256};
 assert.doesNotThrow(()=>assertStrictProof(m,proof));
 for(const patch of [{strictCandidateVerified:false},{strictReturnVerified:false},{bothReadersVerified:false},{candidateSha256:'c'.repeat(64)},{compatibleReturnSha256:'d'.repeat(64)}])assert.throws(()=>assertStrictProof(m,{...proof,...patch}),/STRICT_A_NOT_CERTIFIED/);
 assert.throws(()=>assertStrictProof({...m,icWorkPolicy:{mode:'CREATE_NEW'}},proof),/ICWORK_POLICY_INVALID/);
});
test('DOC133 A grant preserves existing ICWork and acknowledges the preserved observed baseline',()=>{
 const m={version:2,windowId:'a'.repeat(32),application:'Default Web Site/GestionDocumental-Docuarchi.net',packageId:'b'.repeat(32)},a={version:1,windowId:m.windowId,authorized:true,environment:'LOCAL',application:m.application,packageId:m.packageId,scope:'DEPLOY_ONLY',allowICWorkPreparation:true,allowOwnedMaintenance:true,allowPermanentCommit:true,allowPoolRestart:false,allowSql:false,allowAuthenticatedSessions:false,maximumHttp:3,maximumSeconds:900,variant:'STRICT_A',icWorkMode:'PRESERVE_EXISTING',allowICWorkAclChange:false,preserveObservedBaseline:true,observedBaselineOriginUnconfirmedAccepted:true};
 assert.equal(assertAuthorization(m,a),a);
 for(const patch of [{variant:'LEGACY'},{icWorkMode:'CREATE_NEW'},{allowICWorkAclChange:true},{preserveObservedBaseline:false},{observedBaselineOriginUnconfirmedAccepted:false}])assert.throws(()=>assertAuthorization(m,{...a,...patch}),/STRICT_A_AUTHORIZATION_REQUIRED/);
});
test('DOC133 A binds its own full source snapshot and detects source edits or a changed proof before IIS access',()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-deploy-source-test-')),digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),inputs={};
 Object.assign(inputs,require('../tools/e2e/scripts/support/doc133-source-inputs.cjs').collectSourceInputs(root));
 const snapshot=path.join(dir,'source-inputs.json');fs.writeFileSync(snapshot,JSON.stringify(inputs));const m={version:2,directory:dir,sourceInputsSha256:digest(snapshot)};
 assert.deepEqual(sourceInputs(m),inputs);
 const source=Object.keys(inputs).find(name=>name.endsWith('.vb'));const original=inputs[source];inputs[source]='0'.repeat(64);fs.writeFileSync(snapshot,JSON.stringify(inputs));m.sourceInputsSha256=digest(snapshot);assert.throws(()=>sourceInputs(m),/PRODUCT_INPUT_CHANGED/);inputs[source]=original;
 const missing={...inputs};delete missing[source];fs.writeFileSync(snapshot,JSON.stringify(missing));m.sourceInputsSha256=digest(snapshot);assert.throws(()=>sourceInputs(m),/PRODUCT_INPUT_CHANGED/);
 fs.writeFileSync(snapshot,JSON.stringify(inputs));m.sourceInputsSha256=digest(snapshot);
 fs.appendFileSync(snapshot,' ');assert.throws(()=>sourceInputs(m),/SOURCE_PROOF_CHANGED/);
});
