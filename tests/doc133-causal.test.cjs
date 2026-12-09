'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
test('DOC133 causal: procedencia, pausa, historial acotado y CAS sin SQL operativo',()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-causal-'));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 const out=cp.execFileSync(exe,['--doc133-causal-only'],{cwd:dir,encoding:'utf8'});fs.writeFileSync(path.join(dir,'native.log'),out);assert.match(out,/DOC133 causal consolidation cases: 28 passed/);
 const guards=cp.execFileSync(exe,['--doc133-integration-guards'],{cwd:root,encoding:'utf8'});fs.writeFileSync(path.join(dir,'integration-guards.log'),guards);assert.match(guards,/no connection opened; real MySQL cases NOT_EXECUTED/);
});
test('DOC133 causal: las DLL completas de candidato y retorno conservan D-06 y el binario previo reproduce el defecto',{
 skip:!['DOC133_A_CANDIDATE_DLL','DOC133_A_RETURN_DLL','DOC133_A_LEGACY_DLL'].every(k=>process.env[k])?'Requiere tres DLL explícitas; no instala ni compila producto automáticamente':false
},()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-causal-binaries-')),{exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 for(const [key,mode]of [['DOC133_A_CANDIDATE_DLL','STRICT'],['DOC133_A_RETURN_DLL','STRICT'],['DOC133_A_LEGACY_DLL','LEGACY']]){
  const file=path.resolve(process.env[key]);assert.ok(fs.existsSync(file));const output=cp.execFileSync(exe,['--doc133-reconciliation-binary',file,mode],{cwd:root,encoding:'utf8'});fs.writeFileSync(path.join(dir,key+'.log'),output);assert.match(output,new RegExp('compiled reconciliation '+mode.toLowerCase()+': passed'));
 }
});
