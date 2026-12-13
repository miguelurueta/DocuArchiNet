'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const runtime=require('../tools/e2e/scripts/support/doc133-laboratory-runtime.cjs');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function fixture(){
 const dir=fs.mkdtempSync(path.join(runtime.ROOT,'.tmp/doc133-preparation-'));
 const candidate=path.join(dir,'current'),compatible=path.join(dir,'return');
 for(const [root,label] of [[candidate,'current'],[compatible,'return']]){
  fs.mkdirSync(path.join(root,'bin'),{recursive:true});
  for(const asset of runtime.assets.slice(0,2))fs.writeFileSync(path.join(root,asset),label+asset);
 }
 const proof={version:4,issueKey:'DOC-133',kind:'READERS_VERIFIED',packages:[candidate,compatible].map(root=>({dllSha256:hash(fs.readFileSync(path.join(root,runtime.assets[0]))),preparedReader:true,causalReader:true,continuityReader:true,restorationReader:true,closureReader:true}))};
 const proofFile=path.join(dir,'readers.json');fs.writeFileSync(proofFile,JSON.stringify(proof));
 return{dir,candidate,compatible,proof,proofFile};
}
function laboratory(f){
 const id=crypto.randomBytes(16).toString('hex'),dir=path.join(runtime.ROOT,'.tmp','doc133-lab-'+id),site=path.join(dir,'site');
 for(const asset of runtime.assets){fs.mkdirSync(path.dirname(path.join(site,asset)),{recursive:true});fs.writeFileSync(path.join(site,asset),asset.startsWith('bin/')?fs.readFileSync(path.join(f.compatible,asset)):'unchanged fixture');}
 const file=path.join(dir,'laboratory.json');fs.writeFileSync(file,JSON.stringify({version:1,issueKey:'DOC-133',windowId:id,fixtureRunId:crypto.randomBytes(16).toString('hex'),runtimeRoot:site,siteName:'DOC133Lab-'+id,poolName:'DOC133Lab-'+id,baseUrl:'http://localhost:8199/GestionDocumental-Docuarchi.net/',binding:'127.0.0.1:8199:localhost',actorRef:'141',ambitoRef:'2',preserveResources:true,maximumPlans:1,maximumLots:1,maximumExpedients:1,maximumDocuments:2}));
 return{dir,site,file};
}
test('DOC133 laboratory accepts explicitly selected current builds and all five certified readers',()=>{
 const f=fixture(),result=runtime.checkPreparation(f.candidate,f.compatible,f.proofFile);
 assert.equal(result.status,'PREPARATION_INPUTS_VERIFIED');assert.equal(result.protocols,5);
 assert.equal(result.candidateRoot,f.candidate);assert.equal(result.compatibleRoot,f.compatible);
 assert.equal(result.candidateDllSha256,f.proof.packages[0].dllSha256);
 assert.equal(result.compatibleDllSha256,f.proof.packages[1].dllSha256);
 if(process.platform==='win32')assert.equal(runtime.checkPreparation(f.candidate.toUpperCase(),f.compatible,f.proofFile).candidateDllSha256,result.candidateDllSha256);
});
test('DOC133 laboratory rejects missing selection, roots outside .tmp and incomplete builds',()=>{
 const f=fixture();assert.throws(()=>runtime.checkPreparation(undefined,f.compatible,f.proofFile),/BUILD_REQUIRED/);
 assert.throws(()=>runtime.checkPreparation(runtime.ROOT,f.compatible,f.proofFile),/BUILD_OUTSIDE_TMP/);
 fs.unlinkSync(path.join(f.candidate,runtime.assets[1]));assert.throws(()=>runtime.checkPreparation(f.candidate,f.compatible,f.proofFile));
});
test('DOC133 laboratory rejects v3 return proof and bytes changed after certification',()=>{
 const f=fixture();f.proof.version=3;for(const p of f.proof.packages)delete p.closureReader;fs.writeFileSync(f.proofFile,JSON.stringify(f.proof));
 assert.throws(()=>runtime.checkPreparation(f.candidate,f.compatible,f.proofFile),/READER_PROOF_CHANGED/);
 const g=fixture();fs.appendFileSync(path.join(g.compatible,runtime.assets[0]),'changed');
 assert.throws(()=>runtime.checkPreparation(g.candidate,g.compatible,g.proofFile),/READER_PROOF_CHANGED/);
});
test('DOC133 laboratory rejects a build reached through a junction before copying',()=>{
 const f=fixture(),linked=path.join(f.dir,'linked');fs.symlinkSync(f.candidate,linked,'junction');
 assert.throws(()=>runtime.checkPreparation(linked,f.compatible,f.proofFile),/REPARSE_BUILD/);
 assert.equal(fs.existsSync(path.join(f.dir,'runtime.json')),false);
});
test('DOC133 PowerShell preparer rejects unqualified input before creating a site directory',()=>{
 const f=fixture(),id=crypto.randomBytes(16).toString('hex'),dir=path.join(runtime.ROOT,'.tmp','doc133-lab-'+id);
 assert.throws(()=>cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(runtime.ROOT,'tools/e2e/scripts/prepare-doc133-laboratory.ps1'),'-WindowId',id,'-CandidateRoot',runtime.ROOT,'-CompatibleRoot',f.compatible,'-ReaderProof',f.proofFile],{windowsHide:true,stdio:'pipe'}));
 assert.equal(fs.existsSync(dir),false);
});
test('DOC133 laboratory missing build fails before candidate, journals or maintenance are created',()=>{
 const f=fixture(),lab=laboratory(f),before=runtime.assets.map(asset=>hash(fs.readFileSync(path.join(lab.site,asset))));
 assert.throws(()=>runtime.prepare(lab.file,f.proofFile),/BUILD_REQUIRED/);
 for(const name of ['candidate','runtime.json','protocols-possible.json','journal-0.json'])assert.equal(fs.existsSync(path.join(lab.dir,name)),false);
 assert.equal(fs.existsSync(path.join(lab.site,'app_offline.htm')),false);
 assert.deepEqual(runtime.assets.map(asset=>hash(fs.readFileSync(path.join(lab.site,asset)))),before);
});
test('DOC133 laboratory stages explicit candidate and five-protocol return without activating it',()=>{
 const f=fixture(),lab=laboratory(f),before=runtime.assets.map(asset=>hash(fs.readFileSync(path.join(lab.site,asset))));
 const prepared=runtime.prepare(lab.file,f.proofFile,{candidateRoot:f.candidate});
 assert.equal(prepared.entries.length,6);
 for(const asset of runtime.assets.slice(0,2))assert.deepEqual(fs.readFileSync(path.join(lab.dir,'candidate',asset)),fs.readFileSync(path.join(f.candidate,asset)));
 assert.equal(JSON.parse(fs.readFileSync(path.join(lab.dir,'protocols-possible.json'),'utf8')).length,5);
 assert.deepEqual(runtime.assets.map(asset=>hash(fs.readFileSync(path.join(lab.site,asset)))),before);
 for(const name of ['backup','reserve','journal-0.json','window.claim.json'])assert.equal(fs.existsSync(path.join(lab.dir,name)),false);
 assert.equal(fs.existsSync(path.join(lab.site,'app_offline.htm')),false);
});
test('DOC133 PREPARADO console and host reject a restoration window before HTTP, private input or a claim',async()=>{
 const f=fixture(),lab=laboratory(f),manifest=JSON.parse(fs.readFileSync(lab.file,'utf8'));manifest.purpose='RESTORATION_INTEGRATION';fs.writeFileSync(lab.file,JSON.stringify(manifest));
 await assert.rejects(require('../tools/e2e/scripts/run-doc133-laboratory.cjs').main(lab.file,{requireInteractiveConsole(){}}),/DOC133_LAB_SCENARIO_NOT_SUPPORTED/);
 await assert.rejects(require('../tools/e2e/tests/support/doc133-laboratory-host.cjs').runConfigured({environment:{DOC133_LAB_MANIFEST:lab.file}}),/DOC133_LAB_SCENARIO_NOT_SUPPORTED/);
 for(const name of ['console-state.json','public-preflight.json','window.claim.json'])assert.equal(fs.existsSync(path.join(lab.dir,name)),false);
});
