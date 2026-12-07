'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
test('DOC133 causal: procedencia, pausa, historial acotado y CAS sin SQL operativo',()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-causal-'));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 const out=cp.execFileSync(exe,['--doc133-causal-only'],{cwd:dir,encoding:'utf8'});fs.writeFileSync(path.join(dir,'native.log'),out);assert.match(out,/DOC133 causal consolidation cases: 21 passed/);
 const guards=cp.execFileSync(exe,['--doc133-integration-guards'],{cwd:root,encoding:'utf8'});fs.writeFileSync(path.join(dir,'integration-guards.log'),guards);assert.match(guards,/no connection opened; real MySQL cases NOT_EXECUTED/);
});
