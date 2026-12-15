'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const {startSiiStub}=require('./support/doc134-sii-stub.cjs');
const root=path.resolve(__dirname,'../../..');
function load(){const pointer=JSON.parse(fs.readFileSync(path.join(root,'.tmp/doc134-refinement/controlled-lab-location.json'),'utf8'));const lab=JSON.parse(fs.readFileSync(pointer.manifest,'utf8').replace(/^\uFEFF/,''));const expected=path.join(root,'.tmp','doc134-controlled-'+lab.runId);if(!/^[a-f0-9]{32}$/.test(lab.runId)||lab.directory!==expected||lab.baseUrl!=='https://localhost/GestorIA/doc134-'+lab.runId.slice(0,8)+'/')throw new Error('DOC134_LAB_SCOPE_INVALID');return {lab,manifest:pointer.manifest};}
async function main(){
 const {lab,manifest}=load();
 if(process.argv.includes('--check')){console.log('DOC134_CONTROLLED_RUNNER_CHECK_PASS installed='+String(lab.status==='INSTALLED_CONTROLLED_LAB'));return;}
 if(lab.status!=='INSTALLED_CONTROLLED_LAB')throw new Error('DOC134_LAB_INSTALLATION_REQUIRED');
 const {resolveControls}=require('./support/workflow-e2e-platform-registry.cjs');
 const controls=resolveControls(['workflow-assignment-state','import-intent-state','import-item-state','import-transition-audit','import-expedient-state','import-document-relation-state','import-document-link-cache-state','import-document-index-state']).map(value=>({id:value.id,sql:value.query}));
 controls.push({id:'workflow-task-audit',sql:'SELECT usuario_workflow_idU_suario, fecha_hora, operacion, ID_TAREA_WORKFLOW, opcion, descripcion_opcion, ip_transacion, id_operacion FROM wf_log_workflow WHERE ID_TAREA_WORKFLOW = ? ORDER BY fecha_hora, id_operacion'});
 fs.writeFileSync(path.join(lab.control,'queries.json'),JSON.stringify(controls,null,2));
 const accountIndex=process.argv.indexOf('--account'),account=accountIndex>=0?process.argv[accountIndex+1]:null;
 if(!account||crypto.createHash('sha256').update(account.toLowerCase()).digest('hex')!==lab.accountSha256)throw new Error('DOC134_MANUAL_ACCOUNT_SCOPE_REQUIRED');
 const ownBrowser=process.argv.includes('--own-browser');
 const browserState=ownBrowser?null:JSON.parse(fs.readFileSync(path.join(root,'.tmp/doc134-refinement/manual-browser-session.json'),'utf8'));
 if(!ownBrowser&&(browserState.status!=='OPEN'||Date.parse(browserState.expiresUtc)-Date.now()<12*60*1000))throw new Error('DOC134_BROWSER_WINDOW_NEEDS_TWELVE_MINUTES');
 const stub=await startSiiStub({scenarioSource:()=>JSON.parse(fs.readFileSync(lab.stateFile,'utf8')),onRecord:counts=>{const target=path.join(lab.control,'backend-counts.json');fs.writeFileSync(target+'.next',JSON.stringify(counts,null,2));fs.renameSync(target+'.next',target);}});
 try{
  const initial=JSON.parse(fs.readFileSync(lab.stateFile,'utf8'));initial.endpoint=stub.baseUrl;initial.caseId='initial';initial.sequence=['success-empty'];fs.writeFileSync(lab.stateFile,JSON.stringify(initial,null,2));
  fs.writeFileSync(path.join(lab.control,'backend-counts.json'),'[]');
  const env={...process.env,FORCE_COLOR:'0',DOC134_CONTROLLED_MANIFEST:manifest,DOC134_CONTROLLED_OWN_BROWSER:ownBrowser?'true':'false',DOC134_MANUAL_ACCOUNT:account};delete env.NO_COLOR;
  if(browserState)env.DOC134_CONTROLLED_BROWSER=browserState.endpoint;else delete env.DOC134_CONTROLLED_BROWSER;
  const cli=require.resolve('@playwright/test/cli');
  const positiveEnlase=process.argv.includes('--enlase-positive');
  if(positiveEnlase&&(!Number.isSafeInteger(lab.tasks.enlase)||lab.tasks.enlase<=0))throw new Error('DOC134_ENLASE_SCOPE_REQUIRED');
  const filter=positiveEnlase?'@doc134-controlled.*10a':process.argv.includes('--enlase-only')?'@doc134-controlled.*10b':'@doc134-controlled';
  const result=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,[cli,'test','tests/doc134-sii-query-diagnostics.spec.cjs','--grep',filter,'--workers=1','--retries=0','--reporter=list'],{cwd:path.resolve(__dirname,'..'),env,stdio:'inherit',windowsHide:true});child.once('error',reject);child.once('close',resolve);});
  delete env.DOC134_MANUAL_ACCOUNT;
  if(result!==0)process.exitCode=result||1;
 }finally{await stub.close();}
}
if(require.main===module)main().catch(error=>{console.error(/^[A-Z0-9_]+$/.test(error.message)?error.message:'DOC134_CONTROLLED_RUN_FAILED');process.exitCode=2;});
module.exports={load};
