'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
test('DOC133 preparado: guarda nativa, época independiente, rollback y replay sin writer real',()=>{
 const dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-prepared-'));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 const output=cp.execFileSync(exe,['--doc133-prepared-only'],{cwd:dir,encoding:'utf8'});
 fs.writeFileSync(path.join(dir,'native.log'),output);assert.match(output,/DOC133 prepared recovery cases: 19 passed/);
});
