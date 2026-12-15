'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');

// These cases must fail before opening ODBC. No authenticated request or SQL runs.
for(const [name,change,code] of [
 ['retired laboratory',lab=>{lab.status='REMOVED_CONTROLLED_LAB_PRESERVED_FILES';},'DOC134_CONTROL_SCOPE_REQUIRED'],
 ['control path outside its owner',lab=>{lab.control=root;},'DOC134_CONTROL_PATH_INVALID'],
 ['duplicate tasks',lab=>{lab.controlTaskIds=[220609,220609];},'DOC134_CONTROL_TASK_SCOPE_INVALID'],
 ['task absent from authorized resources',lab=>{lab.tasks.enlase=220607;},'DOC134_CONTROL_TASK_INVALID'],
 ['nonnumeric task',lab=>{lab.controlTaskIds=['not-a-task'];},'DOC134_CONTROL_TASK_INVALID']
])test('control reader rejects '+name+' before database access',()=>{
 const id=crypto.randomUUID().replaceAll('-','');
 const directory=path.join(root,'.tmp','doc134-controlled-'+id),control=path.join(directory,'control');
 fs.mkdirSync(control,{recursive:true});
 fs.writeFileSync(path.join(control,'queries.json'),JSON.stringify(Array.from({length:9},(_,i)=>({id:'control-'+i,sql:'SELECT ?'}))));
 const lab={status:'INSTALLED_CONTROLLED_LAB',runId:id,control,tasks:{enlase:220609},controlTaskIds:[220609]};change(lab);
 const manifest=path.join(directory,'scope-negative.json');fs.writeFileSync(manifest,JSON.stringify(lab));
 const result=spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(root,'tools/e2e/scripts/capture-doc134-query-controls.ps1'),'-Manifest',manifest],{encoding:'utf8',windowsHide:true});
 assert.notEqual(result.status,0);assert.ok((result.stderr||'').includes(code),'expected scoped rejection '+code);
});
