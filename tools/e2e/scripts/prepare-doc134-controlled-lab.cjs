'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../..');
function run(file,args){try{return execFileSync(file,args,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});}catch{throw new Error('DOC134_LAB_BUILD_FAILED');}}
function prepare(){
  const accountIndex=process.argv.indexOf('--account'),taskIndex=process.argv.indexOf('--enlase-task');
  const explicitAccount=accountIndex>=0?process.argv[accountIndex+1]:null;
  const enlaseTask=taskIndex>=0?Number(process.argv[taskIndex+1]):null;
  if(taskIndex>=0&&(!explicitAccount||!Number.isSafeInteger(enlaseTask)||enlaseTask<=0))throw new Error('DOC134_ENLASE_SCOPE_INVALID');
  if(explicitAccount&&!/^[a-zA-Z0-9_.-]{1,100}$/.test(explicitAccount))throw new Error('DOC134_ACCOUNT_INVALID');
  const id=crypto.randomUUID().replaceAll('-','');
  const directory=path.join(root,'.tmp','doc134-controlled-'+id);
  const application=path.join(directory,'app'),control=path.join(directory,'control');
  fs.mkdirSync(control,{recursive:true});
  fs.cpSync(path.join(root,'.tmp/doc134-refinement/publish'),application,{recursive:true});
  const harness=require(path.join(root,'tests/importar-servicio-web-query-diagnostics.behavior.test.cjs')).compile();
  fs.copyFileSync(path.join(harness.directory,'GestionDocumental-Docuarchi.net.dll'),path.join(application,'bin/GestionDocumental-Docuarchi.net.dll'));
  const compiler=run('powershell.exe',['-NoProfile','-Command','(Get-Command csc.exe -ErrorAction Stop).Source']).trim();
  const fixture=path.join(application,'bin/Doc134LabFixture.dll');
  const refs=['System.dll','System.Core.dll','System.Configuration.dll','System.Web.dll','System.Web.Services.dll','System.Web.Extensions.dll','System.Net.Http.dll','System.Xml.dll',path.join(application,'bin/GestionDocumental-Docuarchi.net.dll'),path.join(application,'bin/Newtonsoft.Json.dll')];
  run(compiler,['/nologo','/target:library','/out:'+fixture,...refs.map(value=>'/reference:'+value),'tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/Doc134LabService.cs']);
  const stateFile=path.join(control,'scenario.json');
  const account=explicitAccount?{account:{sha256:crypto.createHash('sha256').update(explicitAccount.toLowerCase()).digest('hex')}}:JSON.parse(fs.readFileSync(path.join(root,'.tmp/doc134-refinement/e2e-candidate-proposal.json'),'utf8'));
  fs.writeFileSync(stateFile,JSON.stringify({runId:id,accountSha256:account.account.sha256,caseId:'unconfigured',endpoint:'http://127.0.0.1:1/',timeoutMs:2000,throwRecorder:false,sequence:['success-empty']},null,2));
  fs.writeFileSync(path.join(control,'observations.jsonl'),'');
  const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  fs.writeFileSync(path.join(application,'Web.config'),`<configuration><appSettings><add key="Doc134LabStateFile" value="${escape(stateFile)}"/><add key="Doc134LabRunId" value="${id}"/></appSettings><system.webServer><modules><add name="Doc134ReadOnlyModule" type="Doc134Lab.ReadOnlyModule, Doc134LabFixture"/></modules></system.webServer></configuration>`);
  fs.writeFileSync(path.join(application,'webservice/WebServiceImportarServicioWebModern.asmx'),'<%@ WebService Language="C#" Class="Doc134Lab.QueryService" %>');
  fs.mkdirSync(path.join(application,'Temp_Image'),{recursive:true});
  const relativeApp='GestorIA/doc134-'+id.slice(0,8);
  const tasks=enlaseTask?{enlase:enlaseTask}:{ready:220607,empty:220610};
  const manifest={status:'PREPARED_NOT_AUTHORIZED',runId:id,directory,application,control,stateFile,site:'Default Web Site',applicationName:relativeApp,pool:'Doc134Lab-'+id.slice(0,8),baseUrl:'https://localhost/'+relativeApp+'/',accountSha256:account.account.sha256,tasks,controlTaskIds:Object.values(tasks),parentConfigInherited:true,credentialsCopied:false,sqlMutations:false,modernBusinessMethodsBlocked:true,mainSiteModified:false,assemblySha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(application,'bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex'),fixtureSha256:crypto.createHash('sha256').update(fs.readFileSync(fixture)).digest('hex')};
  fs.writeFileSync(path.join(directory,'laboratory.json'),JSON.stringify(manifest,null,2));
  fs.writeFileSync(path.join(root,'.tmp/doc134-refinement/controlled-lab-location.json'),JSON.stringify({manifest:path.join(directory,'laboratory.json')},null,2));
  console.log(JSON.stringify({status:manifest.status,manifest:path.join(directory,'laboratory.json'),baseUrl:manifest.baseUrl,compiled:true,credentialsCopied:false,mainSiteModified:false}));
}
if(require.main===module)try{prepare();}catch(error){console.error(error.message==='DOC134_LAB_BUILD_FAILED'?error.message:'DOC134_LAB_PREPARATION_FAILED');process.exitCode=1;}
module.exports={prepare};
