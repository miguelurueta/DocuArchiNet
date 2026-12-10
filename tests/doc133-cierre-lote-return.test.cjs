'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),test=require('node:test');
const policy=require('../tools/e2e/tests/support/doc133-retorno.cjs');
test('DOC133 closure return requires its fifth certified reader and preserves older scoped proofs',()=>{
 const dir=fs.mkdtempSync(path.resolve('.tmp/doc133-closure-policy-')),dll=path.join(dir,'fixture.dll');fs.writeFileSync(dll,'synthetic reader policy fixture');
 const p={dllSha256:crypto.createHash('sha256').update(fs.readFileSync(dll)).digest('hex'),preparedReader:true,causalReader:true,continuityReader:true,restorationReader:true,closureReader:true};
 const proof={version:4,issueKey:'DOC-133',kind:'READERS_VERIFIED',packages:[p]};assert.equal(policy.supports(proof,dll),true);
 const {closureReader,...old}=p,previous={...proof,version:3,packages:[old]};assert.equal(policy.supports(previous,dll),false);assert.equal(policy.supports(previous,dll,policy.PROTOCOLS.filter(p=>p!=='CERRAR_LOTE_VERIFICADO_V1')),true);
 assert.throws(()=>policy.supports({...proof,packages:[{...p,closureReader:false}]},dll),/PROOF_INVALID/);
});
