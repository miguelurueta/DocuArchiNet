'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
test('DOC133 trabajo: límites legacy, lease, originales y preflight en .NET real sin SQL/HTTP',()=>{
 const dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-work-'));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 const output=cp.execFileSync(exe,['--doc133-work-only'],{cwd:dir,encoding:'utf8'});
 fs.writeFileSync(path.join(dir,'native.log'),output);
 assert.match(output,/DOC133 private work cases: 8 passed/);
 assert.match(output,/DOC133 initial name review: 13 passed/);
 assert.match(output,/DOC133 initial character review: 21 passed/);
});
