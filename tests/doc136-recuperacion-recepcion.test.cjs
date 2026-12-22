'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
test('DOC136: recuperación de recepción con temporales reales y transacciones simuladas',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc136-receipt-recovery-'));try{
  const {exe}=compileBehaviorHarness(folder);const result=execFileSync(exe,['--doc136-receipt-recovery-only'],{encoding:'utf8',timeout:120000});assert.match(result,/DOC136 receipt recovery native cases: 20/);console.log(result.trim());
 }finally{assert.ok(path.dirname(folder)===path.resolve(os.tmpdir())&&path.basename(folder).startsWith('doc136-receipt-recovery-'));fs.rmSync(folder,{recursive:true,force:true});}
});
