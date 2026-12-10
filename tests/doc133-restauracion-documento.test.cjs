'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
test('DOC133 restoration native service/core and real NTFS leases (SQL/catalog/transaction doubles)',()=>{
 const out=fs.mkdtempSync(path.join(__dirname,'../.tmp/doc133-restoration-')),{exe}=compileBehaviorHarness(out);
 const log=cp.execFileSync(exe,['--doc133-restoration-only'],{encoding:'utf8',windowsHide:true});fs.writeFileSync(path.join(out,'result.log'),log);
 assert.match(log,/DOC-133 restoration cases: 17 passed/);
});
