'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{assertAuthorization}=require('../tools/e2e/scripts/run-doc133-main-deployment.cjs');
test('DOC133 main deployment requires its own exact LOCAL grant with zero SQL, authentication and pool restart',()=>{
 const m={windowId:'a'.repeat(32),application:'Default Web Site/GestionDocumental-Docuarchi.net',packageId:'b'.repeat(32)},a={version:1,windowId:m.windowId,authorized:true,environment:'LOCAL',application:m.application,packageId:m.packageId,scope:'DEPLOY_ONLY',allowICWorkPreparation:true,allowOwnedMaintenance:true,allowPermanentCommit:true,allowPoolRestart:false,allowSql:false,allowAuthenticatedSessions:false,maximumHttp:3,maximumSeconds:900};
 assert.equal(assertAuthorization(m,a),a);
 for(const patch of [{authorized:false},{windowId:'c'.repeat(32)},{application:'another app'},{allowPoolRestart:true},{allowSql:true},{allowAuthenticatedSessions:true},{maximumHttp:4},{allowICWorkPreparation:false},{allowPermanentCommit:false}])assert.throws(()=>assertAuthorization(m,{...a,...patch}),/AUTHORIZATION_REQUIRED/);
});
