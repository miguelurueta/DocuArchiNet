'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
test('DOC136: decisión de confirmación conserva lote y exige prueba serializada para la salida negativa',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'doc136-confirmation-'));
 try{const {exe}=compileBehaviorHarness(dir),run=cp.spawnSync(exe,['--doc136-confirmation-decision-only'],{encoding:'utf8',windowsHide:true,timeout:120000});assert.equal(run.status,0,run.stdout+'\n'+run.stderr);assert.match(run.stdout,/DOC136 confirmation native cases: 16/);process.stdout.write(run.stdout);}finally{assert.ok(path.dirname(path.resolve(dir))===path.resolve(os.tmpdir())&&path.basename(dir).startsWith('doc136-confirmation-'));fs.rmSync(dir,{recursive:true,force:true});}
});
