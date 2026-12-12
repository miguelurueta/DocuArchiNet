'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{fixture}=require('./support/doc120-importacion-browser.cjs'),{consult}=require('../tools/e2e/tests/support/doc119-seguimiento.cjs'),{createDriver}=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
test('DOC133 reopen uses the visible modern reference modal and reads files without issuing a mutation',()=>fixture(async page=>{
 // The browser fixture uses synthetic XMLHttpRequest and produces no network
 // Response event. Forward those exact responses to the reader's observation.
 await page.evaluate(()=>{window.doc133ReadResponses=[];const open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(method,url){this.doc133ProbeUrl=url;return open.apply(this,arguments);};XMLHttpRequest.prototype.send=function(body){const ready=this.onload;this.onload=()=>{doc133ReadResponses.push({url:this.doc133ProbeUrl,status:this.status,body:JSON.parse(this.responseText),request:JSON.parse(body)});ready.call(this);};return send.call(this,body);};});
 const observed=new Proxy(page,{get(target,key){if(key==='waitForResponse')return async predicate=>{let cursor=0;const deadline=Date.now()+5000;while(Date.now()<deadline){const records=await page.evaluate(()=>window.doc133ReadResponses);while(cursor<records.length){const r=records[cursor++],response={url:()=>new URL(r.url,'http://synthetic.invalid/').href,status:()=>r.status,json:async()=>r.body,request:()=>({method:()=> 'POST',postData:()=>JSON.stringify(r.request)})};if(await predicate(response))return response;}await new Promise(resolve=>setTimeout(resolve,10));}throw Object.assign(Error('synthetic response timeout'),{name:'TimeoutError'});};const value=target[key];return typeof value==='function'?value.bind(target):value;}});
 const result=await consult(observed,'76');assert.equal(result.loteId,'76');assert.equal(result.tipo,'ARCHIVOS');const calls=await page.evaluate(()=>window.calls);assert.ok(calls.some(c=>c.operation==='ConsultarLote'&&c.request.loteId==='76'));assert.equal(calls.some(c=>!/^Consultar|^Abrir|^Listar/.test(c.operation)),false);
}));
test('DOC133 reopen retains only its closed failure phase and known reader code',async()=>{
 const grant={environment:true,account:true,effects:true,discardable:true,select:true},profile={baseUrl:'http://localhost:8138/app/',timeoutMilliseconds:30000};
 for(const phase of ['RELOAD','TOKEN','QUERY_CONTROL']){
  const auth={page:{reload:async()=>{if(phase==='RELOAD')throw Error('PRIVATE');},locator:()=>({getAttribute:async()=>{if(phase==='TOKEN')throw Error('PRIVATE');return'synthetic';},waitFor:async()=>{throw Error('PRIVATE');}})},context:{request:{}}};
  await assert.rejects(createDriver(auth,profile,grant).reopen('84'),error=>error.message==='DOC111_REOPEN_FAILED'&&error.reopenPhase===phase&&!JSON.stringify(error).includes('PRIVATE'));
 }
});
