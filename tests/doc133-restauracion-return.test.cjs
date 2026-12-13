'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs'),{sha}=require('../tools/e2e/scripts/support/laboratory-runtime-lease.cjs'),policy=require('../tools/e2e/tests/support/doc133-retorno.cjs');
test('DOC133 compiled restoration readers qualify all four protocols and reject downgrade without proof',{skip:!process.env.DOC133_RESTORATION_CANDIDATE||!process.env.DOC133_RESTORATION_RETURN?'Requires isolated candidate/return builds':false},()=>{
 const root=path.resolve(__dirname,'..'),dirs=[process.env.DOC133_RESTORATION_CANDIDATE,process.env.DOC133_RESTORATION_RETURN].map(p=>path.resolve(root,p));for(const d of dirs)assert.ok(d.startsWith(path.join(root,'.tmp')+path.sep));
 const dlls=dirs.map(d=>path.join(d,'bin/GestionDocumental-Docuarchi.net.dll')),live=path.join(root,'bin/GestionDocumental-Docuarchi.net.dll'),before=sha(fs.readFileSync(live)),out=fs.mkdtempSync(path.join(root,'.tmp/doc133-restoration-readers-')),{exe}=compileBehaviorHarness(out);
 const log=cp.execFileSync(exe,['--doc133-restoration-readers',live,...dlls],{cwd:root,encoding:'utf8',windowsHide:true});fs.writeFileSync(path.join(out,'readers.log'),log);assert.match(log,/candidate and return read four protocols/);
 const proof={version:3,issueKey:'DOC-133',kind:'READERS_VERIFIED',packages:dlls.map(file=>({dllSha256:sha(fs.readFileSync(file)),preparedReader:true,causalReader:true,continuityReader:true,restorationReader:true}))};
 const previous={...proof,version:2,packages:proof.packages.map(({restorationReader,...p})=>p)};
 for(const file of dlls){assert.equal(policy.supports(proof,file,policy.PROTOCOLS.filter(p=>p!=='CERRAR_LOTE_VERIFICADO_V1')),true);assert.equal(policy.supports(previous,file,['RESTAURAR_DOC_V1']),false);assert.equal(policy.supports(previous,file,['CONTINUAR_SEGURO_V1']),true);}
 assert.equal(policy.supports(proof,live),false);assert.equal(sha(fs.readFileSync(live)),before);fs.writeFileSync(path.join(out,'reader-proof.json'),JSON.stringify(proof,null,2));fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({status:'PASS',readerProof:proof,activeDllUnchanged:true,installed:false,sql:false,http:false},null,2));
});
