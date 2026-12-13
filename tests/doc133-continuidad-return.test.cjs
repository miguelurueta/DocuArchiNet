'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
const {sha}=require('../tools/e2e/scripts/support/laboratory-runtime-lease.cjs'),policy=require('../tools/e2e/tests/support/doc133-retorno.cjs');
test('DOC133 compiled continuity codec and causal readers qualify candidate and return; previous proof denies downgrade',{skip:!process.env.DOC133_CONTINUITY_CANDIDATE||!process.env.DOC133_CONTINUITY_RETURN?'Requires isolated candidate/return directories; run after compiling both DLLs':false},()=>{
 const root=path.resolve(__dirname,'..');
 assert.ok(process.env.DOC133_CONTINUITY_CANDIDATE&&process.env.DOC133_CONTINUITY_RETURN,'Provide isolated compiled candidate and return directories');
 const dirs=[process.env.DOC133_CONTINUITY_CANDIDATE,process.env.DOC133_CONTINUITY_RETURN].map(p=>path.resolve(root,p));
 for(const d of dirs)assert.ok(d.startsWith(path.join(root,'.tmp')+path.sep));
 const dlls=dirs.map(d=>path.join(d,'bin/GestionDocumental-Docuarchi.net.dll')),live=path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'),before=sha(fs.readFileSync(live));
 const out=fs.mkdtempSync(path.join(root,'.tmp/doc133-continuity-readers-')),{exe}=compileBehaviorHarness(out);
 const log=cp.execFileSync(exe,['--doc133-continuity-readers',live,...dlls],{cwd:root,encoding:'utf8',windowsHide:true});fs.writeFileSync(path.join(out,'readers.log'),log);
 assert.match(log,/candidate and return retain canonical audit and reject unknown version/);
 const proof={version:2,issueKey:'DOC-133',kind:'READERS_VERIFIED',packages:dlls.map(f=>({dllSha256:sha(fs.readFileSync(f)),preparedReader:true,causalReader:true,continuityReader:true}))};
 const oldProof={...proof,version:1,packages:proof.packages.map(({continuityReader,...p})=>p)};
 for(const file of dlls){assert.equal(policy.supports(proof,file,['CONTINUAR_SEGURO_V1']),true);assert.equal(policy.supports(proof,file,['RESTAURAR_DOC_V1']),false);assert.equal(policy.supports(oldProof,file,['CONTINUAR_SEGURO_V1']),false);assert.equal(policy.supports(oldProof,file,['RECUPERAR_PREPARADO_V1']),true);}
 assert.equal(policy.supports(proof,live),false);assert.equal(sha(fs.readFileSync(live)),before);
 fs.writeFileSync(path.join(out,'reader-proof.json'),JSON.stringify(proof,null,2));fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({status:'PASS',sql:false,http:false,installed:false,activeDllUnchanged:true,proof},null,2));
});
