'use strict';
// Real browser DOM/product scripts with controlled ASMX replies; no IIS authentication or business writes.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require('../tools/e2e/node_modules/@playwright/test');
const root=path.resolve(__dirname,'..');
const markup=fs.readFileSync(path.join(root,'workflow/Webworkflow.aspx'),'utf8');
const modal=markup.slice(markup.indexOf('<div id="importar-servicio-web-modal"'),markup.indexOf('<div id="workflow-return-user-previous-modern-modal"'));
const registration=fs.readFileSync(path.join(root,'workflow/Webworkflow.aspx.vb'),'utf8');
const scripts=[...registration.matchAll(/RegisterImportarServicioWebScript\("[^"]+", "\.\.\/([^?]+)\?v=/g)].map(m=>path.join(root,m[1]));
for(const [missing,completedStatus] of [[false,'Completada'],[false,'Completado'],[true,'Recuperable']])test('recovery result renders '+(missing?'missing resource safely':'confirmed existing document')+' ('+completedStatus+')',async t=>{
 const browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const context=await browser.newContext();const page=await context.newPage();
 await page.route('http://doc137.test/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><body><input id="fixture-task" value="220615"><button id="fixture-open" data-import-modern-active="true" data-import-provider-id="INTEGRACIONSII" data-import-capability="" data-import-task-input-id="fixture-task">Importar</button>'+modal+'</body></html>'}));
 await page.goto('http://doc137.test/workflow/Webworkflow.aspx');
 await page.evaluate(({missing,completedStatus})=>{
  window.__recoveryCalls=[];
  const intent='a'.repeat(32),key='docuarchi-import-reference-v1:'+location.pathname.toLowerCase()+':220615:INTEGRACIONSII:';
  sessionStorage.setItem(key,JSON.stringify({IntentId:intent,TaskId:220615,ProviderId:'INTEGRACIONSII',Capability:''}));
  window.__referenceKey=key;
  window.fetch=async(url,options)=>{const op=String(url).split('/').pop();window.__recoveryCalls.push(op);if(op!=='GetImportIntent')throw Error('UNEXPECTED_MUTATION_OR_QUERY');return{ok:true,status:200,json:async()=>({d:{IntentId:intent,Status:missing?'Recuperable':completedStatus,Items:[{ClientItemId:'fixture-item',ExternalKey:'fixture-key',TaskId:220615,Status:missing?'Recuperable':'Disponible',DocumentId:missing?null:5251,DocumentName:missing?null:'Sello de inscripcion',ErrorCode:missing?'DOCUMENT_PHYSICAL_RESOURCE_MISSING':null,Message:missing?'El registro existe, pero el recurso físico no está disponible.':'Documento disponible.'}]}})};};
 },{missing,completedStatus});
 for(const script of scripts)await page.addScriptTag({path:script});
 await page.waitForFunction(()=>!!window.ImportarServicioWebUi?.getActiveControl());
 await page.locator('#fixture-open').click();
 await page.getByRole('button',{name:'Consultar estado de la importación anterior',exact:true}).click();
 await page.waitForFunction(()=>document.getElementById('importar-servicio-web-progress-status').textContent.includes('Estado consultado; no se ha repetido la ejecución.'),null,{timeout:3000});
 const result=await page.evaluate(()=>({text:document.getElementById('importar-servicio-web-progress').textContent,state:document.querySelector('#importar-servicio-web-progress-results li')?.getAttribute('data-result-state'),summary:document.getElementById('importar-servicio-web-progress-summary').textContent,stage:document.querySelector('[data-import-step="4"]')?.getAttribute('data-step-state'),hasReference:!!sessionStorage.getItem(window.__referenceKey),calls:window.__recoveryCalls}));
 assert.doesNotMatch(result.text,/undefined|NaN/);assert.equal(result.state,missing?'Recuperable':'Importada');assert.equal(result.stage,'active');
 assert.match(result.summary,missing?/fallidas: 1/:/Guardadas: 1/);assert.equal(result.hasReference,missing);assert.deepEqual(result.calls,['GetImportIntent']);
 assert.match(result.text,missing?/El registro existe, pero el recurso físico no está disponible/:/Documento disponible/);
});
