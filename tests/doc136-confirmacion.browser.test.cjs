'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const ui=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetas.js'),{fixture}=require('./support/doc120-importacion-browser.cjs');
const action=(page,name)=>page.locator('[data-doc111-action="'+name+'"]').filter({visible:true}).first();
const decision=(action='REINTENTAR_CONFIRMACION')=>({planId:'45',nivelRef:'7',confirmada:action==='CONSULTAR_LOTE',loteId:action==='CONSULTAR_LOTE'?'34':null,decisionVersion:1,accionDisponible:action,motivoCodigo:{REINTENTAR_CONFIRMACION:'MISMO_PLAN_REVISABLE',PREPARAR_REVISION:'PLAN_VENCIDO_SIN_LOTE',DIAGNOSTICO:'CONFIRMACION_NO_CONCLUYENTE',CONSULTAR_LOTE:'LOTE_CONFIRMADO'}[action],revisionEsperada:action==='REINTENTAR_CONFIRMACION'?2:null,planHashEsperado:action==='REINTENTAR_CONFIRMACION'?'a'.repeat(64):null});
test('DOC136 confirmation UI: lectura negativa antigua no concede un comando',()=>{
 assert.equal(ui.normalizarDecisionConfirmacion({planId:'45',nivelRef:'7',confirmada:false},'45').accionDisponible,'DIAGNOSTICO');
 assert.equal(ui.normalizarDecisionConfirmacion(decision(),'45').revisionEsperada,2);
 for(const change of [{planId:'46'},{nivelRef:'x'},{loteId:'34'},{decisionVersion:2},{revisionEsperada:0},{revisionEsperada:4294967295},{planHashEsperado:'x'},{motivoCodigo:'LOTE_CONFIRMADO'}])assert.throws(()=>ui.normalizarDecisionConfirmacion({...decision(),...change},'45'));
 assert.equal(ui.normalizarDecisionConfirmacion(decision('CONSULTAR_LOTE'),'45').loteId,'34');
});
async function beforeLoad(page){await page.evaluate(()=>{
 const scope='e'.repeat(32),entries=new Map([['DOC120_PREP_'+scope,JSON.stringify({v:1,preparacionId:'90'})]]);document.getElementById('doc111-importacion').setAttribute('data-recuperacion',scope);
 Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>entries.get(k)||null,setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)},configurable:true});
});await page.addScriptTag({path:path.resolve(__dirname,'../js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js')});}
async function setup(page,option={}){await page.evaluate(option=>{
 window.confirmationCase={state:option.state||'SELLADA',decision:option.decision||'REINTENTAR_CONFIRMACION',outcome:option.outcome||'success',legacy:!!option.legacy,confirmed:option.confirmed||false,planEvenExpired:!!option.planEvenExpired};const send=XMLHttpRequest.prototype.send;
 XMLHttpRequest.prototype.send=function(body){const r=JSON.parse(body).solicitud,op=this.operation;
  if(!['ConsultarPreparacionPlan','ConsultarConfirmacionLote','ConfirmarPlan'].includes(op)){send.call(this,body);return;}
  calls.push({operation:op,request:r});const reply=data=>{this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:data});this.onload();};
  queueMicrotask(()=>{
   if(op==='ConsultarPreparacionPlan'){reply({preparacionId:'90',estado:confirmationCase.state,partesValidadas:1,partesRecibidas:1,totalArchivos:1,archivosRevisados:1,planId:confirmationCase.state==='SELLADA'||confirmationCase.planEvenExpired?'45':null});return;}
   if(op==='ConsultarConfirmacionLote'){
    const code=confirmationCase.confirmed?'CONSULTAR_LOTE':confirmationCase.decision,data={planId:'45',nivelRef:'7',confirmada:confirmationCase.confirmed,loteId:confirmationCase.confirmed?'34':null};
    if(!confirmationCase.legacy)Object.assign(data,{decisionVersion:1,accionDisponible:code,motivoCodigo:{CONSULTAR_LOTE:'LOTE_CONFIRMADO',REINTENTAR_CONFIRMACION:'MISMO_PLAN_REVISABLE',PREPARAR_REVISION:'PLAN_VENCIDO_SIN_LOTE',DIAGNOSTICO:'CONFIRMACION_NO_CONCLUYENTE'}[code],revisionEsperada:code==='REINTENTAR_CONFIRMACION'?2:null,planHashEsperado:code==='REINTENTAR_CONFIRMACION'?'a'.repeat(64):null});
    reply(data);return;
   }
   const finish=()=>{confirmationCase.confirmed=true;if(confirmationCase.outcome==='lost'){this.onerror();return;}reply({planId:r.planId,nivelRef:'7',loteId:confirmationCase.outcome==='invalid'?'invalid':'34',revision:1,estado:'RECIBIENDO'});};
   if(confirmationCase.outcome==='hold'){window.releaseConfirmation=finish;}else finish();
  });
 };
},option);}
const mutations=page=>page.evaluate(()=>calls.filter(c=>['ConfirmarPlan','PrepararPlan','IniciarPreparacionPlan','RegistrarPartePreparacion','RECEPCION','AvanzarLote'].includes(c.operation)));
async function review(page){await action(page,'consultar-preparacion').click();await page.locator('.doc136-confirmacion').waitFor();}
test('DOC136 confirmation browser: preparación de otra ventana distingue inventario perdido y no avanza',()=>fixture(async page=>{
 await setup(page,{state:'BORRADOR'});await action(page,'consultar-preparacion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('no conserva el inventario local'));assert.equal(await action(page,'continuar-preparacion').count(),0);assert.deepEqual(await mutations(page),[]);
},beforeLoad));
test('DOC136 confirmation browser: sellada ya confirmada recupera el lote sin confirmar ni enviar',()=>fixture(async page=>{
 await setup(page,{confirmed:true});await action(page,'consultar-preparacion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('Lote 34 recuperado'));assert.deepEqual(await mutations(page),[]);assert.equal(await action(page,'reintentar-confirmacion').count(),0);
},beforeLoad));
test('DOC136 confirmation browser: servidor anterior conserva diagnóstico sin preparar otra revisión',()=>fixture(async page=>{
 await setup(page,{legacy:true});await review(page);assert.equal(await action(page,'reintentar-confirmacion').count(),0);assert.equal(await action(page,'nueva-revision-confirmacion').count(),0);assert.deepEqual(await mutations(page),[]);
},beforeLoad));
test('DOC136 confirmation browser: reintento explícito usa mismo plan, revisión y huella sin encadenar fases',()=>fixture(async page=>{
 await setup(page);await review(page);assert.deepEqual(await mutations(page),[]);await page.evaluate(()=>window.confirm=()=>false);await action(page,'reintentar-confirmacion').click();assert.deepEqual(await mutations(page),[]);
 await page.evaluate(()=>window.confirm=()=>true);await action(page,'reintentar-confirmacion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('Lote 34 recuperado'));
 const effects=await mutations(page);assert.equal(effects.length,1);assert.equal(effects[0].operation,'ConfirmarPlan');assert.equal(effects[0].request.planId,'45');assert.equal(effects[0].request.revisionEsperada,2);assert.equal(effects[0].request.planHashEsperado,'a'.repeat(64));assert.match(effects[0].request.claveConfirmacion,/^web_[a-f0-9]{32}$/);
},beforeLoad));
for(const outcome of ['lost','invalid'])test('DOC136 confirmation browser: '+outcome+' consulta el mismo plan y no vuelve a confirmar',()=>fixture(async page=>{
 await setup(page,{outcome});await review(page);await action(page,'reintentar-confirmacion').click();await action(page,'consultar-confirmacion').waitFor();assert.equal((await mutations(page)).length,1);
 await action(page,'consultar-confirmacion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('Lote 34 recuperado'));assert.equal((await mutations(page)).length,1);
},beforeLoad));
test('DOC136 confirmation browser: vencida abre selección sólo por decisión explícita',()=>fixture(async page=>{
 await setup(page,{decision:'PREPARAR_REVISION'});await review(page);assert.equal(await action(page,'reintentar-confirmacion').count(),0);await action(page,'nueva-revision-confirmacion').click();await page.getByLabel('Perfil publicado').waitFor();assert.deepEqual(await mutations(page),[]);
},beforeLoad));
test('DOC136 confirmation browser: doble clic se limita a una solicitud y no crea otra revisión',()=>fixture(async page=>{
 await setup(page,{outcome:'hold'});await review(page);await action(page,'reintentar-confirmacion').click();await page.waitForFunction(()=>typeof releaseConfirmation==='function');assert.equal((await mutations(page)).length,1);assert.equal(await action(page,'reintentar-confirmacion').count(),0);await page.evaluate(()=>releaseConfirmation());await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('Lote 34 recuperado'));assert.equal((await mutations(page)).length,1);
},beforeLoad));
test('DOC136 confirmation browser: verificar referencia tras cerrar abre una consulta, nunca una confirmación automática',()=>fixture(async page=>{
 await setup(page);await review(page);await action(page,'verificar-referencia').click();await page.locator('.doc136-confirmacion').waitFor();await action(page,'reintentar-confirmacion').waitFor();assert.deepEqual(await mutations(page),[]);
},beforeLoad));

test('DOC136 confirmation browser: preparación vencida sin plan no confirma ni envía',()=>fixture(async page=>{
 await setup(page,{state:'EXPIRADA'});await action(page,'consultar-preparacion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('ya no está vigente'));assert.deepEqual(await mutations(page),[]);
},beforeLoad));
test('DOC136 confirmation browser: una preparación vencida con referencia de plan consulta antes de proponer otra',()=>fixture(async page=>{
 await setup(page,{state:'EXPIRADA',planEvenExpired:true,confirmed:true});await action(page,'consultar-preparacion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('Lote 34 recuperado'));assert.deepEqual(await mutations(page),[]);
},beforeLoad));
