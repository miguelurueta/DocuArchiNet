'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const test=require('node:test');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
test('DOC133 complete native documentary review (SELECT doubles; no database)',()=>{
  const directory=fs.mkdtempSync(path.join(__dirname,'../.tmp/doc133-document-review-'));
  const {exe}=compileBehaviorHarness(directory);
  const output=execFileSync(exe,['--doc133-review-only'],{encoding:'utf8',windowsHide:true});
  fs.writeFileSync(path.join(directory,'result.log'),output);
  assert.match(output,/DOC-133 full documentary comparison: 27 pure cases and native SELECT adapter matrix passed/);
  assert.match(output,/DOC-133 continuity control cases: 16 passed/);
});
