'use strict';
// Navegador real con transporte controlado; no autentica contra IIS ni escribe negocio.
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium,expect}=require('../tools/e2e/node_modules/@playwright/test');
const root=path.join(__dirname,'..');
const source=p=>fs.readFileSync(path.join(root,p),'utf8');
function sessionTag(host){const tag=source(host).match(/<script[^>]*data-docuarchi-session[^>]*><\/script>/);assert.ok(tag,host);return tag[0];}
async function lab(t){
 const state={status:200,requests:[],executes:0};
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://fixture.invalid').pathname;
  if(pathname.endsWith('/refresh_session.ashx')){state.requests.push({owner:new URL(req.headers.referer).pathname,status:state.status});res.writeHead(state.status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({active:state.status===200}));return;}
  if(pathname.includes('WebServiceImportarServicioWebModern.asmx/')){if(pathname.endsWith('/ExecuteImportIntent'))state.executes++;res.writeHead(401,{'Content-Type':'application/json'});res.end(JSON.stringify({d:{IntentId:'a'.repeat(32),Error:{Codigo:'SESSION_AUTHENTICATION_REQUIRED',MensajeVisible:'Su sesión ha caducado.',Significado:'Inicie sesión y consulte el resultado antes de repetir.',ReferenciaTrazabilidad:'fixture-browser'}}}));return;}
  if(pathname.includes('/js/')){const asset=pathname.slice(pathname.indexOf('/js/')+1);if(!['js/workflow/session-workflow.js','js/workflow/importar-servicio-web/importar-servicio-web-api.js'].includes(asset)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type','application/javascript');res.end(source(asset));return;}
  const isMain=pathname.endsWith('/Main.aspx'),isContainer=pathname.endsWith('/WebFormContenedorPageWF.aspx');
  const host=isMain?'Defaul/WebFormInicioDocuarchiGestion.aspx':isContainer?'workflow/WebFormContenedorPageWF.aspx':'Docuarchi/WebFormDaPrincipal.aspx';
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end('<!doctype html><html><head>'+sessionTag(host)+'</head><body><h1>Laboratorio DOC-137</h1><p id="document">Documento de prueba conservado</p>'+(isMain||isContainer?'<iframe title="Documento" src="../Docuarchi/WebFormDaPrincipal.aspx"></iframe>':'')+'<script src="../js/workflow/importar-servicio-web/importar-servicio-web-api.js"></script></body></html>');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});const context=await browser.newContext();
 t.after(async()=>{await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));});
 return {state,context,base:'http://127.0.0.1:'+server.address().port+'/Gestor/'};
}

test('Chromium: minuto nominal, iframe delegado, consulta independiente y 401 entre sondeos',async t=>{
 const {state,context,base}=await lab(t),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();await page.goto(base+'Defaul/Main.aspx');await expect.poll(()=>state.requests.length).toBe(1);await expect.poll(()=>page.evaluate(()=>window.DocuarchiSession.state().phase)).toBe('active');
 const frame=page.frames().find(f=>f.url().includes('/Docuarchi/'));assert.ok(frame);
 assert.equal(await frame.evaluate(()=>window.DocuarchiSession.ownsRenewal()),false);
 assert.equal(await page.evaluate(()=>window.DocuarchiSession.ownsRenewal()),true);
 await page.clock.runFor(60000);await expect.poll(()=>state.requests.length).toBe(2);
 const independent=await context.newPage();independent.on('pageerror',e=>errors.push(e.message));await independent.clock.install();await independent.goto(base+'workflow/WebFormContenedorPageWF.aspx');await expect.poll(()=>state.requests.length).toBe(3);await expect.poll(()=>independent.evaluate(()=>window.DocuarchiSession.state().phase)).toBe('active');
 await page.close();await independent.clock.runFor(60000);await expect.poll(()=>state.requests.length).toBe(4);await expect.poll(()=>independent.evaluate(()=>window.DocuarchiSession.state().phase)).toBe('active');
 assert.ok(state.requests.every(r=>!r.owner.includes('/Docuarchi/')),'ningún heartbeat del iframe');
 state.status=503;await independent.clock.runFor(1500);await independent.evaluate(()=>window.DocuarchiSession.check());assert.equal(await independent.evaluate(()=>window.DocuarchiSession.state().phase),'unavailable');assert.equal(await independent.locator('[role="alertdialog"]').count(),0);
 state.status=200;await independent.clock.runFor(15000);await expect.poll(()=>independent.evaluate(()=>window.DocuarchiSession.state().phase)).toBe('active');
 const before=state.requests.length;
 const error=await independent.evaluate(async()=>{try{await window.ImportarServicioWebApi.create().queryItems({SchemaVersion:'1.0',TaskId:5,ProviderId:'INTEGRACIONSII'});}catch(e){return {code:e.Codigo,meaning:e.Significado,reference:e.ReferenciaTrazabilidad};}});
 assert.equal(error.code,'SESSION_AUTHENTICATION_REQUIRED');assert.match(error.meaning,/consulte el resultado/);assert.equal(error.reference,'fixture-browser');
 await expect(independent.locator('[role="alertdialog"]')).toBeVisible();assert.equal(await independent.evaluate(()=>window.DocuarchiSession.state().phase),'expired');assert.equal(state.requests.length,before,'aviso de operación sin esperar otro heartbeat');assert.equal(state.executes,0);
 assert.equal(await independent.locator('#document').textContent(),'Documento de prueba conservado');assert.deepEqual(errors,[]);
});

test('Chromium: logout explícito avisa a la otra ventana de la misma aplicación',async t=>{
 const {context,base}=await lab(t),a=await context.newPage(),b=await context.newPage();await a.goto(base+'Defaul/Main.aspx');await b.goto(base+'workflow/WebFormContenedorPageWF.aspx');
 await expect.poll(()=>a.evaluate(()=>window.DocuarchiSession.state().phase)).toBe('active');await expect.poll(()=>b.evaluate(()=>window.DocuarchiSession.state().phase)).toBe('active');
 await a.evaluate(()=>window.DocuarchiSession.announceLogout());await expect(b.locator('[role="alertdialog"]')).toBeVisible();assert.equal(await b.evaluate(()=>window.DocuarchiSession.state().phase),'expired');
});
