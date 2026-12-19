'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const packager=require('../tools/e2e/scripts/package-doc135-consulta-gabinete.cjs');
const root=path.resolve(__dirname,'..');
function run(file,args,cwd=root){
  try{return execFileSync(file,args,{cwd,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});}
  catch(error){
    const output=(error.stdout||'')+'\n'+(error.stderr||'');
    fs.mkdirSync(path.join(root,'.tmp','doc135-implementation'),{recursive:true});
    fs.writeFileSync(path.join(root,'.tmp','doc135-implementation','last-native-failure.log'),output);
    const errors=output.split(/\r?\n/).filter(line=>/\berror\b|Exception/.test(line));
    throw new Error(errors.length?errors.join('\n'):output.slice(-2000));
  }
}
function compile(){
  fs.mkdirSync(path.join(root,'.tmp'),{recursive:true});
  const directory=fs.mkdtempSync(path.join(root,'.tmp','doc135-behavior-'));
  const msbuild='C:\\Program Files\\Microsoft Visual Studio\\18\\Enterprise\\MSBuild\\Current\\Bin\\amd64\\MSBuild.exe';
  const build=run(msbuild,['GestionDocumental-Docuarchi.net.vbproj','/t:Build','/p:Configuration=Debug','/p:OutputPath='+directory+path.sep,'/p:IntermediateOutputPath='+path.join(directory,'obj')+path.sep,'/v:quiet','/nologo']);
  fs.writeFileSync(path.join(directory,'build.log'),build);
  const compiler=run('powershell.exe',['-NoProfile','-Command','(Get-Command csc.exe -ErrorAction Stop).Source']).trim();
  const exe=path.join(directory,'Doc135Tests.exe');
  const references=['System.dll','System.Core.dll','System.Data.dll','System.Web.dll','System.Xml.dll','System.Xml.Linq.dll','System.IO.Compression.dll',path.join(directory,'GestionDocumental-Docuarchi.net.dll'),path.join(directory,'MySql.Data.dll'),path.join(directory,'Newtonsoft.Json.dll'),path.join(directory,'ExcelDataReader.dll')];
  run(compiler,['/nologo','/target:exe','/out:'+exe,...references.map(r=>'/reference:'+r),'tests/DocuarchiConsultaGabineteBehaviorTests.cs','tests/GabineteQueryDiagnosticsBehaviorTests.cs','tests/GabineteQueryDiagnosticPipelineTests.cs']);
  return {directory,exe};
}
module.exports={compile,run};
if(require.main===module){
test('DOC-135 ejecuta consultas parametrizadas, rangos, cursores protegidos y servicio compilados sin red',()=>{
  const project='GestionDocumental-Docuarchi.net.vbproj';
  const productAssets=packager.productAssets;
  const sources=[...fs.readFileSync(path.join(root,project),'utf8').matchAll(/<Compile\s+Include="([^"]+)"/g)].map(match=>match[1].replace(/\\/g,'/').replace(/&amp;/g,'&'));
  const inputs=[...new Set([project,...sources,...productAssets,'js/ui/jquery-3.4.1.min.js','js/jquery-ui-1.12.1.custom/jquery-ui.min.js','js/jquery-ui-1.12.1.custom/jquery-ui.min.css','js/java_general/general_code_java.js','bootstrap/js/bootstrap.min.js','bootstrap/css/bootstrap.min.css','tools/e2e/scripts/support/sii-diagnostic-read-capture.cjs','tools/e2e/scripts/adapters/importar-servicio-web-e2e-adapter.cjs','tests/doc135-sii-diagnostic-read-capture.test.cjs','tests/ImportarServicioWebDiagnosticBehaviorTests.cs','tests/ImportarServicioWebConfiguredFieldsBehaviorTests.cs','tests/doc135-sii-configured-fields.behavior.test.cjs','tests/DocuarchiConsultaGabineteBehaviorTests.cs','tests/GabineteQueryDiagnosticsBehaviorTests.cs','tests/GabineteQueryDiagnosticPipelineTests.cs','tests/Doc135PageExportWorkbookTests.cs','tests/doc135-consulta-gabinete.behavior.test.cjs','tests/doc135-consulta-gabinete-ui.test.cjs','tests/bootstrap-table-global-contract.test.cjs','tools/e2e/scripts/package-doc135-consulta-gabinete.cjs','tools/e2e/labs/doc135-query/DiagnosticProviderTests.cs','tools/e2e/labs/doc135-query/verify-diagnostics.ps1','tools/e2e/labs/doc135-query/validate-diagnostics.cjs','tests/doc135-gab-provider-proof.test.cjs'])].sort();
  const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const snapshot=()=>Object.fromEntries(inputs.map(file=>[file,hash(path.join(root,file))]));
  const before=snapshot();
  const harness=compile();
  const output=run(harness.exe,[],harness.directory);
  const siiOutput=require('./doc135-sii-configured-fields.behavior.test.cjs').runConfiguredFields(harness.directory);
  assert.match(siiOutput,/DOC135_SII_BEHAVIOR_PASS assertions=\d+/);
  fs.writeFileSync(path.join(harness.directory,'sii-diagnostic-result.txt'),siiOutput);
  assert.match(output,/DOC135_BEHAVIOR_PASS assertions=\d+/);
  assert.deepEqual(snapshot(),before,'las fuentes compiladas y los assets permanecen estables durante la prueba');
  fs.writeFileSync(path.join(harness.directory,'behavior-result.txt'),output);
  const runtimeDependencies=Object.fromEntries(fs.readdirSync(harness.directory).filter(name=>name.toLowerCase().endsWith('.dll')).sort().map(name=>[name,hash(path.join(harness.directory,name))]));
  const evidence={version:1,issueKey:'DOC-135',level:'offline_compiled_behavior',timestampUtc:new Date().toISOString(),baseCommit:run('git',['rev-parse','HEAD']).trim(),workingTreeDirty:run('git',['status','--porcelain']).length>0,status:'PASS',diagnosticAssertions:Number(siiOutput.match(/assertions=(\d+)/)[1]),assertions:Number(output.match(/DOC135_BEHAVIOR_PASS assertions=(\d+)/)[1]),gabDiagnosticAssertions:Number(output.match(/DOC135_GAB_DIAGNOSTIC_PASS assertions=(\d+)/)[1]),sourceInputs:before,runtimeDependencies,artifacts:{assemblySha256:hash(path.join(harness.directory,'GestionDocumental-Docuarchi.net.dll')),testExeSha256:hash(harness.exe)},externalOperations:{http:0,sql:0,deployment:false},limitations:['No acredita ASMX/MySQL reales, E2E de navegador, rendimiento ni despliegue.']};
  fs.writeFileSync(path.join(harness.directory,'evidence.json'),JSON.stringify(evidence,null,2));
  const evidenceDirectory=path.join(root,'.tmp','doc135-implementation');
  fs.mkdirSync(evidenceDirectory,{recursive:true});
  fs.writeFileSync(path.join(evidenceDirectory,'latest-evidence.json'),JSON.stringify({issueKey:'DOC-135',status:'PASS',evidence:path.relative(root,path.join(harness.directory,'evidence.json')),buildLog:path.relative(root,path.join(harness.directory,'build.log')),evidenceSha256:hash(path.join(harness.directory,'evidence.json'))},null,2));
  process.stdout.write(output);
  process.stdout.write(siiOutput);
  process.stdout.write('DOC135_EVIDENCE '+path.relative(root,path.join(harness.directory,'evidence.json'))+'\n');
});
test('DOC-135 empaqueta entradas unicas y payload permitido; detecta cambios y archivos extra',()=>{
 const {directory,manifest}=packager.createCandidate(root);
 assert.equal(manifest.projectEntries.compile,13);assert.equal(manifest.projectEntries.content,packager.productAssets.length);
 assert.ok(manifest.files.some(file=>file.path==='bin/GestionDocumental-Docuarchi.net.dll'));
 assert.ok(manifest.files.some(file=>file.path==='webservice/GabineteQueryRead.ashx'));
 assert.ok(manifest.files.every(file=>!/(^|\/)(tests|profiles|artifacts|App_Data|\.opsxj)\//i.test(file.path)&&!file.path.endsWith('.config')));
 const asset=path.join(directory,'js/Docuarchi/consulta-gabinete-state.js'),original=fs.readFileSync(asset);
 try{fs.writeFileSync(asset,Buffer.concat([original,Buffer.from('\n// fixture de alteracion\n')]));assert.throws(()=>packager.verifyCandidate(directory),/DOC135_PACKAGE_HASH_MISMATCH/);}
 finally{fs.writeFileSync(asset,original);}
 const extra=path.join(directory,'.env.jira');
 try{fs.writeFileSync(extra,'fixture-publica-sin-credenciales');assert.throws(()=>packager.verifyCandidate(directory),/DOC135_PACKAGE_EXTRA_FILES/);}
 finally{fs.unlinkSync(extra);}
 const manifestFile=path.join(directory,'candidate-manifest.json'),originalManifest=fs.readFileSync(manifestFile);
 try{fs.writeFileSync(manifestFile,JSON.stringify({...manifest,files:[...manifest.files,{path:'../fuera.config',sha256:'0'.repeat(64),bytes:0}]}));assert.throws(()=>packager.verifyCandidate(directory),/DOC135_PACKAGE_ENTRY_FORBIDDEN/);}
 finally{fs.writeFileSync(manifestFile,originalManifest);}
 assert.equal(packager.verifyCandidate(directory).files.length,manifest.files.length);
 process.stdout.write('DOC135_PACKAGE_PASS '+path.relative(root,directory)+' files='+manifest.files.length+'\n');
});
}
