'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('../tools/opsxj/node_modules/jsdom');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=require('../js/workflow/session-workflow.js');

test('los cuatro hosts registran el mismo componente y las versiones de sus assets cambiados',()=>{
 for(const host of ['Defaul/WebFormInicioDocuarchiGestion.aspx','workflow/WebFormContenedorPageWF.aspx','workflow/Webworkflow.aspx','Docuarchi/WebFormDaPrincipal.aspx']){
  const html=read(host),tags=html.match(/<script[^>]+data-docuarchi-session[^>]*>/g)||[];assert.equal(tags.length,1,host);
  assert.match(tags[0],/data-app-root="\.\.\/"/);assert.match(tags[0],/session-workflow\.js\?v=20261224-doc137-1/);
 }
 for(const script of ['js/inicio/WebFormInicioDocuarchiGestion.js','js/workflow/WebFormContenedorPageWF.js'])assert.match(read(script),/if \(!window\.DocuarchiSession\).*6030/);
 const server=read('workflow/Webworkflow.aspx.vb');
 for(const file of ['api','ui','intent-client'])assert.match(server,new RegExp('importar-servicio-web-'+file+'\\.js\\?v=20261224-doc137-1'));
});

test('cambiar menú conserva el timer del coordinador y UpdatePanel instala un solo observador',async()=>{
 const dom=new JSDOM('<body><iframe></iframe>',{url:'https://fixture.invalid/Gestor/Defaul/Main.aspx',runScripts:'outside-only'}),w=dom.window;
 try{
  let handlers=0;const timers=new Map();let id=0;
  w.setTimeout=(fn,delay)=>{timers.set(++id,{fn,delay});return id;};w.clearTimeout=id=>timers.delete(id);
  let load;w.Sys={Application:{add_load:f=>load=f},WebForms:{PageRequestManager:{getInstance:()=>({add_endRequest:()=>handlers++})}}};
  // WebForms devuelve la misma instancia real durante los postbacks parciales.
  const manager=w.Sys.WebForms.PageRequestManager.getInstance();w.Sys.WebForms.PageRequestManager.getInstance=()=>manager;
  const client=core.create(w,{request:async()=>({status:200,data:{active:true}})});w.DocuarchiSession=client;client.start();load();load();assert.equal(handlers,1);
  const source=read('js/inicio/WebFormInicioDocuarchiGestion.js'),start=source.indexOf('function detener_polling_contadores_inicio()'),end=source.indexOf('\nwindow.addEventListener("pagehide"',start);
  w.eval('var INTERVAL_REMPLAZA_PENDIETES_APROBACION,INTERVAL_REMPLADATOS_COMPARTIDOS,INTERVAL_REMPLAZA_LISTA_TRAMITES,INTERVAL_REMPLAZA_DATOS_LISTA_TAREAS,INTERVAL_SESION_ITEM_MANTENT_SSION_GESTOR,INTERVAL_LOG_SESION;'+source.slice(start,end));
  w.detener_polling_contadores_inicio();assert.equal(timers.size,1);assert.notEqual(client.state().phase,'expired');
 }finally{w.close();}
});

test('consulta JSON con caducidad conocida notifica inmediatamente y 403 no expira',async t=>{
 const {QueryClient}=require('../js/Docuarchi/consulta-gabinete-client');let notices=0;const previous=global.DocuarchiSession;
 global.DocuarchiSession={notify:e=>{if(core.isSessionError(e))notices++;}};t.after(()=>global.DocuarchiSession=previous);
 const client=new QueryClient('/Gestor/webservice/WebServiceDocuarchi.asmx/',async()=>({status:200,ok:true,json:async()=>({d:{Estado:'Error',Correlacion:'fixture',Error:{Codigo:'GAB_QUERY_SESSION_EXPIRED',MensajeVisible:'Sesión vencida'}}})}));
 await assert.rejects(client.query({}),e=>e.code==='GAB_QUERY_SESSION_EXPIRED'&&e.correlation==='fixture');assert.equal(notices,1);
 client.fetch=async()=>({status:403,ok:false});await assert.rejects(client.query({}),e=>e.code==='GAB_QUERY_FORBIDDEN');assert.equal(notices,1);
});

test('reabrir modal con referencia ofrece sólo consulta y conserva el error completo',async()=>{
 const html=read('workflow/Webworkflow.aspx');const parsed=new JSDOM(html.slice(html.indexOf('<div id="importar-servicio-web-modal"')));const markup=parsed.window.document.getElementById('importar-servicio-web-modal').outerHTML;parsed.window.close();
 const dom=new JSDOM('<body><input id="task" value="5"><button id="trigger" data-import-task-input-id="task" data-import-capability="CONSTANCIAS_INSCRIPCION"></button>'+markup,{url:'https://fixture.invalid/Gestor/workflow/Webworkflow.aspx',runScripts:'outside-only'}),w=dom.window;
 try{
  w.eval(read('js/workflow/importar-servicio-web/importar-servicio-web-api.js'));w.eval(read('js/workflow/importar-servicio-web/importar-servicio-web-ui.js'));
  const get=id=>w.document.getElementById('importar-servicio-web-'+id);let reads=0,opens=0;const responses=[];
  const c={trigger:w.document.getElementById('trigger'),providerId:'INTEGRACIONSII',modal:get('modal'),dialog:get('dialog'),title:get('title'),subtitle:w.document.querySelector('.importar-servicio-web__subtitle'),closeButton:get('close'),listPanel:get('list'),status:get('status'),results:get('results'),contextTask:get('context-task'),contextRecord:get('context-record'),progressStatus:get('progress-status'),progressView:{hide(){},renderResult:r=>responses.push(r)},reconciliation:{adapt:r=>r},core:{open:()=>opens++},intentClient:{pendingReference:()=>({IntentId:'a'.repeat(32)}),readPending:async()=>{reads++;throw {Codigo:'SESSION_AUTHENTICATION_REQUIRED',MensajeVisible:'Sesión vencida',Significado:'Ingrese y consulte estado',ReferenciaTrazabilidad:'fixture-ref'};}}};
  w.ImportarServicioWebUi.open(c);assert.equal(opens,0);const button=c.status.querySelector('button');assert.match(button.textContent,/Consultar estado/);button.click();await new Promise(r=>setImmediate(r));
  assert.equal(reads,1);assert.equal(button.disabled,false);assert.match(c.status.textContent,/SESSION_AUTHENTICATION_REQUIRED/);assert.match(c.status.textContent,/Ingrese y consulte estado/);assert.match(c.status.textContent,/fixture-ref/);
  c.intentClient.readPending=async()=>{reads++;return {IntentId:'a'.repeat(32),Status:'Completada',Items:[]};};button.click();await new Promise(r=>setImmediate(r));assert.equal(responses.length,1);assert.equal(reads,2);assert.equal(opens,0);assert.match(c.progressStatus.textContent,/no se ha repetido/);
 }finally{w.close();}
});
