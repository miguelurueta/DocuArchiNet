'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {JSDOM}=require('../tools/opsxj/node_modules/jsdom');
const core=require('../js/workflow/session-workflow.js');
function fixture(options={}){
 const dom=new JSDOM('<!doctype html><body><p id="document">Documento conservado</p></body>',{url:options.url||'https://fixture.invalid/Gestor/Defaul/Main.aspx'}),w=dom.window;
 let now=0,id=0,calls=0;const timers=new Map();
 w.setTimeout=(fn,delay)=>{timers.set(++id,{fn,at:now+Number(delay)});return id;};w.clearTimeout=id=>timers.delete(id);
 const request=options.request||(()=>Promise.resolve({status:200,data:{active:true}}));
 const client=core.create(w,{...options,now:()=>now,request:()=>{calls++;return request();}});w.DocuarchiSession=client;
 return {w,client,dom,timers,calls:()=>calls,tick(ms){now+=ms;for(const [key,value]of [...timers])if(value.at<=now){timers.delete(key);value.fn();}},close(){dom.window.close();}};
}
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
test('un ciclo nominal por minuto, idempotente y sin interacción de teclado',async t=>{
 const f=fixture();t.after(()=>f.close());f.client.start();f.client.start();f.tick(0);await flush();assert.equal(f.calls(),1);assert.equal(f.timers.size,1);
 f.tick(59999);await flush();assert.equal(f.calls(),1);f.tick(1);await flush();assert.equal(f.calls(),2);assert.equal(f.w.document.querySelector('#document').textContent,'Documento conservado');
});
test('la petición en vuelo se comparte y no se apilan renovaciones',async t=>{
 let resolve;const f=fixture({request:()=>new Promise(r=>resolve=r)});t.after(()=>f.close());
 const a=f.client.check(),b=f.client.check();assert.equal(a,b);await flush();assert.equal(f.calls(),1);f.tick(180000);assert.equal(f.calls(),1);resolve({status:200,data:{active:true}});await a;assert.equal(f.timers.size,1);
});
test('503 con active:false y red recuperada no expulsan al usuario',async t=>{
 let step=0;const f=fixture({request:()=>++step===1?Promise.resolve({status:503,data:{active:false}}):Promise.resolve({status:200,data:{active:true}})});t.after(()=>f.close());
 await f.client.check();assert.equal(f.client.state().phase,'unavailable');assert.equal(f.w.document.querySelector('[role=alertdialog]'),null);f.tick(15000);await flush();assert.equal(f.client.state().phase,'active');
});
test('401 de operación avisa inmediatamente y una respuesta vieja no revive sesión',async t=>{
 let resolve;const f=fixture({request:()=>new Promise(r=>resolve=r)});t.after(()=>f.close());const pending=f.client.check();await flush();
 assert.equal(f.client.notify({status:401}),true);assert.equal(f.w.document.querySelectorAll('[role=alertdialog]').length,1);
 f.client.notify({Codigo:'SESSION_AUTHENTICATION_REQUIRED'});resolve({status:200,data:{active:true}});await pending;assert.equal(f.client.state().phase,'expired');assert.equal(f.timers.size,0);
});
test('permiso, contexto parcial y HTML desconocido no equivalen a sesión vencida',async t=>{
 const f=fixture({request:()=>Promise.resolve({status:200,data:null,redirected:true,url:'https://other.invalid/login'})});t.after(()=>f.close());
 for(const error of [{status:403},{Codigo:'SESSION_WORKFLOW_USER_UNAVAILABLE'},{Codigo:'SESSION_TASK_UNAVAILABLE'},{status:503},{message:'INICIAR SESIÓN'}])assert.equal(f.client.notify(error),false);
 await f.client.check();assert.equal(f.client.state().phase,'unavailable');assert.equal(f.w.document.querySelector('[role=alertdialog]'),null);
});
test('pagehide/pageshow, foco y online reanudan sin perder el ciclo ni crear ráfagas',async t=>{
 const f=fixture();t.after(()=>f.close());f.client.start();f.tick(0);await flush();f.w.dispatchEvent(new f.w.Event('pagehide'));assert.equal(f.timers.size,0);
 f.w.dispatchEvent(new f.w.Event('pageshow'));f.tick(0);await flush();assert.equal(f.timers.size,1);f.w.dispatchEvent(new f.w.Event('focus'));f.w.dispatchEvent(new f.w.Event('online'));assert.equal(f.calls(),1);
 f.tick(60000);await flush();assert.equal(f.calls(),2);assert.equal(f.timers.size,1);
});
test('contexto Docuarchi perdido con sesión general válida no expulsa del Workflow',async t=>{
 const f=fixture();t.after(()=>f.close());await f.client.check();assert.equal(f.calls(),1);
 assert.equal(f.client.notify({code:'GAB_QUERY_SESSION_EXPIRED'}),false);await flush();assert.equal(f.calls(),2);assert.equal(f.client.state().phase,'active');assert.equal(f.w.document.querySelector('[role=alertdialog]'),null);
});
test('el código legacy de Docuarchi comprueba inmediatamente si la sesión general también caducó',async t=>{
 let valid=true;const f=fixture({request:async()=>valid?{status:200,data:{active:true}}:{status:401,data:{active:false}}});t.after(()=>f.close());await f.client.check();valid=false;
 f.client.notify({Codigo:'GAB_QUERY_SESSION_EXPIRED'});await flush();assert.equal(f.calls(),2);assert.equal(f.client.state().phase,'expired');assert.equal(f.w.document.querySelectorAll('[role=alertdialog]').length,1);
});
test('un iframe delega control y aviso en su contenedor sin temporizador propio',async t=>{
 const f=fixture();t.after(()=>f.close());const element=f.w.document.createElement('iframe');f.w.document.body.appendChild(element);const child=element.contentWindow;let calls=0;
 const client=core.create(child,{appRoot:'https://fixture.invalid/Gestor/',request:()=>{calls++;return Promise.resolve({status:200,data:{active:true}});}});child.DocuarchiSession=client;client.start();await client.check();assert.equal(calls,0);assert.equal(f.calls(),1);assert.equal(client.ownsRenewal(),false);
 client.notify({Codigo:'SESSION_AUTHENTICATION_REQUIRED'});assert.equal(f.client.state().phase,'expired');assert.equal(child.document.querySelector('[role=alertdialog]'),null);
});
test('logout explícito se propaga sólo por aplicación y cerrar pestaña no hace logout',async t=>{
 const channels=[];class Channel{constructor(name){this.name=name;channels.push(this);}postMessage(data){for(const c of channels)if(c!==this&&c.name===this.name&&c.onmessage)c.onmessage({data});}}
 const a=fixture(),b=fixture(),other=fixture({url:'https://fixture.invalid/Other/Defaul/Main.aspx'});t.after(()=>[a,b,other].forEach(f=>f.close()));
 for(const f of [a,b,other]){f.w.BroadcastChannel=Channel;f.client.start();}
 a.w.dispatchEvent(new a.w.Event('pagehide'));assert.notEqual(b.client.state().phase,'expired');a.client.announceLogout();assert.equal(b.client.state().phase,'expired');assert.notEqual(other.client.state().phase,'expired');
});
