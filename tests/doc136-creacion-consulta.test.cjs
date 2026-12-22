'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
test('DOC136: consulta de evidencia de creación distingue identidad observada de resolución asistida sin efectos',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc136-creation-query-'));try{const {exe}=compileBehaviorHarness(folder);const result=execFileSync(exe,['--doc136-creation-query-only'],{encoding:'utf8',timeout:120000});assert.match(result,/DOC136 creation query native cases: 11/);console.log(result.trim());}
 finally{assert.ok(path.dirname(folder)===path.resolve(os.tmpdir())&&path.basename(folder).startsWith('doc136-creation-query-'));fs.rmSync(folder,{recursive:true,force:true});}
});
