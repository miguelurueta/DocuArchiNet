'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');

const productAssets=Object.freeze([
 'Docuarchi/WebFormDaPrincipal.aspx',
 'Defaul/WebFormInicioDocuarchiGestion.aspx','js/inicio/menu-vertical-responsivo.js','Styles/menu-vertical-responsivo.css',
 'Docuarchi/WebFormDaVisorVersionPublico.aspx','Docuarchi/WebFormDaVisorDocuarchi.aspx','Docuarchi/WebFormDaVisorVersion.aspx',
 'js/Docuarchi/WebFormDaPrincipal.js','js/Docuarchi/JSOptionConsultaGabinete.js','js/Docuarchi/JSIndiceGabinete.js',
 ...['state','client','table','detail'].map(name=>'js/Docuarchi/consulta-gabinete-'+name+'.js'),
 'js/versiondocumento/gestion_version_documento.js',
 'Gestion_migracion/Web_form_gestion_migracion_documento.aspx',
 'RadicadorSimplificado/Web_form_radicacion_simpilificada.aspx',
 'radicador/WebFormConsultaRadicacion.aspx','radicador/WebFormRadicacionEntrante.aspx',
 'radicador/WebFormRadicacionEntranteInterna.aspx','workflow/Webworkflow.aspx',
 'webservice/WebServiceDocuarchi.asmx','webservice/GabineteQueryExport.ashx','webservice/GabineteQueryRead.ashx'
]);
const newCompile=Object.freeze([
 'Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryDiagnostics.vb',
 'Infrastructure/Workflow/ImportarServicioWeb/ImportExecutionDiagnostics.vb',
 'Modelo/Docuarchi/ConsultaGabinete/GabineteQueryDefinition.vb',
 'DTOs/Docuarchi/ConsultaGabinete/GabineteQueryDtos.vb',
 'Services/Docuarchi/ConsultaGabinete/GabineteQueryService.vb',
 'Services/Docuarchi/ConsultaGabinete/GabineteExportService.vb',
 'Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryAuthorizationAdapter.vb',
 'Infrastructure/Docuarchi/ConsultaGabinete/GabineteQuerySqlBuilder.vb',
 'Infrastructure/Docuarchi/ConsultaGabinete/GabineteQueryCursorProtector.vb',
 'Infrastructure/Docuarchi/ConsultaGabinete/GabineteExportWriter.vb',
 'Infrastructure/Repositories/Docuarchi/ConsultaGabinete/GabineteQueryRepository.vb',
 'webservice/GabineteQueryExport.ashx.vb','webservice/GabineteQueryRead.ashx.vb'
]);
const sha256=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const normalized=value=>String(value).replace(/\\/g,'/');

function inside(root,relative){
 if(typeof relative!=='string'||!relative||path.isAbsolute(relative)||relative.includes('\\')||relative.split('/').some(part=>!part||part==='.'||part==='..'||part.includes(':')))throw new Error('DOC135_PACKAGE_PATH_INVALID');
 const resolved=path.resolve(root,relative),prefix=path.resolve(root)+path.sep;
 if(!resolved.startsWith(prefix))throw new Error('DOC135_PACKAGE_PATH_INVALID');
 let current=path.resolve(root);
 for(const part of relative.split('/')){
  current=path.join(current,part);
  if(fs.existsSync(current)&&fs.lstatSync(current).isSymbolicLink())throw new Error('DOC135_PACKAGE_LINK_REJECTED');
 }
 return resolved;
}

function validateProject(root){
 const project=fs.readFileSync(path.join(root,'GestionDocumental-Docuarchi.net.vbproj'),'utf8');
 for(const [kind,files] of [['Compile',newCompile],['Content',productAssets]]){
  const entries=[...project.matchAll(new RegExp('<'+kind+'\\s+Include="([^"]+)"','g'))].map(match=>normalized(match[1]).replace(/&amp;/g,'&').toLowerCase());
  for(const file of files)if(entries.filter(entry=>entry===file.toLowerCase()).length!==1)throw new Error('DOC135_PROJECT_ENTRY_INVALID: '+file);
 }
 const page=fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8');
 for(const file of productAssets.filter(file=>file.startsWith('js/Docuarchi/'))){
  const references=[...page.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map(match=>match[1]);
  const version=file==='js/Docuarchi/consulta-gabinete-client.js'?'20261219-doc135-listbox1':file==='js/Docuarchi/JSOptionConsultaGabinete.js'?'20261219-doc135-prefix1':file==='js/Docuarchi/consulta-gabinete-table.js'?'20261219-doc135-layout1':file==='js/Docuarchi/WebFormDaPrincipal.js'?'20261219-doc135-listbox1':file==='js/Docuarchi/JSIndiceGabinete.js'?'20261217-doc135-5':file==='js/Docuarchi/consulta-gabinete-detail.js'?'20261218-doc135-dates1':'20261218-doc135-dates1';
  const expected='../'+file+'?v='+version;
  if(references.filter(reference=>reference===expected).length!==1)throw new Error('DOC135_CACHE_VERSION_INVALID: '+file);
 }
 const shell=fs.readFileSync(path.join(root,'Defaul/WebFormInicioDocuarchiGestion.aspx'),'utf8');
 for(const reference of ['../Styles/menu-vertical-responsivo.css?v=20261220-shell-click1','../js/inicio/menu-vertical-responsivo.js?v=20261220-shell-click1']){
  if(shell.split('"'+reference+'"').length!==2)throw new Error('DOC135_SHELL_ASSET_VERSION_INVALID');
 }
 let versionConsumers = 0;
 for (const file of productAssets.filter(file => file.endsWith('.aspx'))) {
  const markup = fs.readFileSync(path.join(root,file),'utf8');
  const references = [...markup.matchAll(/<script\b[^>]*\bsrc="([^"]*gestion_version_documento\.js[^"]*)"/gi)].map(match=>match[1]);
  if (!references.length) continue;
  if (references.length !== 1 || references[0] !== '../js/versiondocumento/gestion_version_documento.js?v=20261218-doc135-versions1') throw new Error('DOC135_VERSION_COMPONENT_CACHE_INVALID: '+file);
  versionConsumers++;
 }
 if (versionConsumers !== 7) throw new Error('DOC135_VERSION_CONSUMERS_INVALID');
 return {compile:newCompile.length,content:productAssets.length};
}

function loadProof(root){
 const pointer=JSON.parse(fs.readFileSync(path.join(root,'.tmp/doc135-implementation/latest-evidence.json'),'utf8'));
 const relative=normalized(pointer.evidence);
 if(!/^\.tmp\/doc135-behavior-[A-Za-z0-9]+\/evidence\.json$/.test(relative))throw new Error('DOC135_COMPILED_EVIDENCE_REQUIRED');
 const evidenceFile=inside(root,relative);
 if(sha256(evidenceFile)!==pointer.evidenceSha256)throw new Error('DOC135_EVIDENCE_HASH_MISMATCH');
 const evidence=JSON.parse(fs.readFileSync(evidenceFile,'utf8'));
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true}).trim();
 if(evidence.issueKey!=='DOC-135'||evidence.status!=='PASS'||evidence.level!=='offline_compiled_behavior'||head!==evidence.baseCommit)throw new Error('DOC135_COMPILED_EVIDENCE_STALE');
 if(!Number.isInteger(evidence.diagnosticAssertions)||evidence.diagnosticAssertions<=0||!evidence.sourceInputs['tests/ImportarServicioWebDiagnosticBehaviorTests.cs'])throw new Error('DOC135_DIAGNOSTIC_PROOF_REQUIRED');
 if(!Number.isInteger(evidence.gabDiagnosticAssertions)||evidence.gabDiagnosticAssertions<=0||!evidence.sourceInputs['tests/GabineteQueryDiagnosticsBehaviorTests.cs'])throw new Error('DOC135_GAB_DIAGNOSTIC_PROOF_REQUIRED');
 if(!evidence.runtimeDependencies||!Object.keys(evidence.runtimeDependencies).length)throw new Error('DOC135_DEPENDENCY_PROOF_REQUIRED');
 for(const [file,expected] of Object.entries(evidence.sourceInputs))if(sha256(inside(root,file))!==expected)throw new Error('DOC135_SOURCE_CHANGED: '+file);
 for(const file of productAssets)if(!evidence.sourceInputs[file])throw new Error('DOC135_ASSET_PROOF_MISSING: '+file);
 const build=path.dirname(evidenceFile);
 for(const [name,expected] of Object.entries(evidence.runtimeDependencies)){
  if(!/^[A-Za-z0-9_.-]+\.dll$/i.test(name)||sha256(inside(build,name))!==expected)throw new Error('DOC135_DEPENDENCY_CHANGED');
 }
 if(evidence.runtimeDependencies['GestionDocumental-Docuarchi.net.dll']!==evidence.artifacts.assemblySha256)throw new Error('DOC135_ASSEMBLY_PROOF_MISMATCH');
 return {evidence,pointer,build};
}

function listFiles(directory,prefix=''){
 const files=[];
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  if(entry.isSymbolicLink())throw new Error('DOC135_PACKAGE_LINK_REJECTED');
  const relative=prefix+entry.name;
  if(entry.isDirectory())files.push(...listFiles(path.join(directory,entry.name),relative+'/'));
  else if(entry.isFile())files.push(relative);
  else throw new Error('DOC135_PACKAGE_ENTRY_INVALID');
 }
 return files;
}

function verifyCandidate(directory){
 if(fs.lstatSync(directory).isSymbolicLink())throw new Error('DOC135_PACKAGE_LINK_REJECTED');
 const manifest=JSON.parse(fs.readFileSync(path.join(directory,'candidate-manifest.json'),'utf8'));
 if(manifest.version!==1||manifest.issueKey!=='DOC-135'||manifest.mode!=='local_update_package'||!Array.isArray(manifest.files))throw new Error('DOC135_PACKAGE_MANIFEST_INVALID');
 const expected=new Set();
 for(const item of manifest.files){
  if(expected.has(item.path)||(!productAssets.includes(item.path)&&!/^bin\/[A-Za-z0-9_.-]+\.dll$/i.test(item.path)))throw new Error('DOC135_PACKAGE_ENTRY_FORBIDDEN');
  expected.add(item.path);
  const file=inside(directory,item.path);
  if(sha256(file)!==item.sha256||fs.statSync(file).size!==item.bytes)throw new Error('DOC135_PACKAGE_HASH_MISMATCH');
 }
 if(productAssets.some(file=>!expected.has(file))||!expected.has('bin/GestionDocumental-Docuarchi.net.dll'))throw new Error('DOC135_PACKAGE_PAYLOAD_MISSING');
 const actual=listFiles(directory).sort(),declared=[...expected,'candidate-manifest.json'].sort();
 if(JSON.stringify(actual)!==JSON.stringify(declared))throw new Error('DOC135_PACKAGE_EXTRA_FILES');
 return manifest;
}

function createCandidate(root){
 const entries=validateProject(root);
 const {evidence,pointer,build}=loadProof(root);
 const temp=inside(root,'.tmp');
 const directory=fs.mkdtempSync(path.join(temp,'doc135-candidate-'));
 const files=[];
 const copy=(source,relative)=>{
  const destination=inside(directory,relative);
  fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(source,destination,fs.constants.COPYFILE_EXCL);
  files.push({path:relative,sha256:sha256(destination),bytes:fs.statSync(destination).size});
 };
 for(const relative of productAssets)copy(inside(root,relative),relative);
 for(const name of Object.keys(evidence.runtimeDependencies).sort())copy(inside(build,name),'bin/'+name);
 // Reject an input changed while files were being copied, before publishing a local pointer.
 loadProof(root);
 const manifest={version:1,issueKey:'DOC-135',mode:'local_update_package',createdUtc:new Date().toISOString(),baseCommit:evidence.baseCommit,workingTreeDirty:evidence.workingTreeDirty,sourceFingerprint:digest(evidence.sourceInputs),compiledEvidenceSha256:pointer.evidenceSha256,projectEntries:entries,requirements:['Instalacion WebForms compatible con configuracion, datos y archivos existentes.','Validacion real y autorizacion de piloto/retorno pendientes (B-01/B-02/B-03).'],files:files.sort((a,b)=>a.path.localeCompare(b.path))};
 fs.writeFileSync(path.join(directory,'candidate-manifest.json'),JSON.stringify(manifest,null,2),{flag:'wx'});
 verifyCandidate(directory);
 const pointerFile=inside(root,'.tmp/doc135-implementation/latest-candidate.json');
 fs.writeFileSync(pointerFile,JSON.stringify({issueKey:'DOC-135',status:'PREPARED_LOCAL',directory:normalized(path.relative(root,directory)),manifestSha256:sha256(path.join(directory,'candidate-manifest.json')),compiledEvidenceSha256:pointer.evidenceSha256,deployed:false},null,2));
 return {directory,manifest};
}

if(require.main===module){
 try{
  const root=path.resolve(__dirname,'../../..');
  if(process.argv.length===3&&process.argv[2]==='--create'){
   const result=createCandidate(root);console.log('DOC135_CANDIDATE_PREPARED '+normalized(path.relative(root,result.directory))+' files='+result.manifest.files.length);
  }else if(process.argv.length===3&&process.argv[2]==='--check'){
   const pointer=JSON.parse(fs.readFileSync(path.join(root,'.tmp/doc135-implementation/latest-candidate.json'),'utf8'));
   if(!/^\.tmp\/doc135-candidate-[A-Za-z0-9]+$/.test(pointer.directory))throw new Error('DOC135_PACKAGE_PATH_INVALID');
   const directory=inside(root,pointer.directory);
   if(sha256(path.join(directory,'candidate-manifest.json'))!==pointer.manifestSha256)throw new Error('DOC135_PACKAGE_MANIFEST_CHANGED');
   const manifest=verifyCandidate(directory);const proof=loadProof(root);
   if(manifest.compiledEvidenceSha256!==proof.pointer.evidenceSha256||pointer.compiledEvidenceSha256!==proof.pointer.evidenceSha256)throw new Error('DOC135_CANDIDATE_STALE');
   console.log('DOC135_CANDIDATE_VERIFIED files='+manifest.files.length+' deployed=false');
  }else throw new Error('Use --create o --check; no hay opcion de despliegue.');
 }catch(error){console.error(/^DOC135_[A-Z0-9_]+/.test(error.message)?error.message:'DOC135_PACKAGE_FAILED');process.exitCode=1;}
}
module.exports={productAssets,newCompile,validateProject,createCandidate,verifyCandidate,loadProof};
