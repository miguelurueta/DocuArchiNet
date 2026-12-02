'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const output=path.resolve('.tmp/doc131-implementacion/ui');fs.mkdirSync(output,{recursive:true});
async function install(page,mode='normal'){
 await page.evaluate(mode=>{
  document.getElementById('doc111-importacion').setAttribute('data-diagnostico-persistente','1');
  window.doc131Mode=mode;window.doc131HistoryCount=0;
  const original=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   if(this.operation!=='ConsultarDiagnosticosImportacion'){return original.call(this,body);}
   const request=JSON.parse(body).solicitud;calls.push({operation:this.operation,request});window.doc131HistoryCount++;
   const entry={diagnosticoId:request.antesDeId?'8':'9',operacionId:'b'.repeat(32),ocurridoUtc:'2026-12-01T12:00:00.000Z',fase:'ALMACENAMIENTO',codigo:'NOMBRE_ARCHIVO_INVALIDO',clasificacion:'RECHAZO_CONOCIDO',certezaObservada:'NO_INICIADO',loteId:request.loteId,archivoId:request.recursoId||'78',raizId:'52',planId:null,intentoId:null,detalleLimitado:false,incidencias:[{Codigo:'NOMBRE_ARCHIVO_INVALIDO',Mensaje:'PRIVATE_SQL_PASSWORD_MARKER'}]};
   const send=()=>{this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'',incidencias:[],datos:{disponible:window.doc131Mode!=='absent',hastaId:window.doc131Mode==='empty'?null:'9',siguienteCursor:request.antesDeId||request.recursoId||window.doc131Mode!=='normal'?null:'9',elementos:['absent','empty'].includes(window.doc131Mode)?[]:[entry]}});this.onload();};
   if(window.doc131Mode==='late'){window.doc131Release=send;}else{queueMicrotask(send);}
  };
 },mode);
}
test('DOC131: historial consultable por archivo y paginado sin repetir una mutación',()=>fixture(async page=>{
 await install(page);await consult(page,'62');
 const history=page.locator('.doc131-history');await history.locator('summary').click();await history.getByText('Diagnóstico de operación · Guardado del documento',{exact:true}).waitFor();
 assert.match(await history.textContent(),/Sin inicio comprobado/);assert.doesNotMatch(await history.textContent(),/PRIVATE_SQL_PASSWORD_MARKER/);
 await history.getByRole('button',{name:'Diagnósticos anteriores',exact:true}).click();await page.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarDiagnosticosImportacion'&&c.request.antesDeId==='9'));
 await page.getByRole('button',{name:'Ver acciones de archivo 78',exact:true}).click();await page.getByRole('button',{name:'Ver diagnóstico 78',exact:true}).click();
 await page.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarDiagnosticosImportacion'&&c.request.recursoId==='78'&&c.request.tipoRecurso==='ARCHIVO'));
 assert.match(await history.textContent(),/Archivo 78/);assert.equal(await page.evaluate(()=>calls.filter(c=>!['AbrirImportacion','ConsultarLote','ConsultarRecursosLote','ConsultarDiagnosticosImportacion'].includes(c.operation)).length),0);
 await history.locator('h4').waitFor();
 await page.setViewportSize({width:390,height:844});await history.evaluate(e=>e.scrollIntoView({block:'start'}));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(output,'historial-archivo-390.png')});
 await page.setViewportSize({width:1280,height:900});await history.evaluate(e=>e.scrollIntoView({block:'start'}));await page.screenshot({path:path.join(output,'historial-archivo-1280.png')});
}));

test('DOC131: cerrar y reabrir recupera historia del servidor y admite teclado',()=>fixture(async page=>{
 await install(page);await consult(page,'62');await page.waitForFunction(()=>window.doc131HistoryCount===1);
 await page.getByRole('button',{name:'Cerrar',exact:true}).click();
 await page.locator('.doc120-close-modal [data-doc111-action="confirmar-cierre"]').click();await page.locator('.doc111-overlay').waitFor({state:'hidden'});
 await page.locator('[data-doc111-open]').click();await consult(page,'62');await page.waitForFunction(()=>window.doc131HistoryCount>=2);
 const summary=page.locator('.doc131-history summary');await summary.focus();await page.keyboard.press('Enter');
 await page.locator('.doc131-history').getByText('Diagnóstico de operación · Guardado del documento',{exact:true}).waitFor();
 assert.equal(await summary.evaluate(e=>document.activeElement===e),true);
}));
test('DOC131: respuesta tardía de otro lote no se aplica al recurso actual',()=>fixture(async page=>{
 await install(page,'late');await consult(page,'62');await page.waitForFunction(()=>!!window.doc131Release);await page.evaluate(()=>window.doc131ReleaseOld=window.doc131Release);
 await page.evaluate(()=>window.doc131Mode='normal');await consult(page,'63');await page.evaluate(()=>window.doc131ReleaseOld());
 const history=page.locator('.doc131-history');await history.locator('summary').click();await history.getByText('Diagnóstico de operación · Guardado del documento',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='AvanzarLote').length),0);assert.doesNotMatch(await history.textContent(),/lote 62/);
}));
for(const [mode,text] of [['empty','No hay un diagnóstico registrado'],['absent','El diagnóstico persistente no está disponible']])test('DOC131: '+mode+' conserva consulta sin inventar error',()=>fixture(async page=>{
 await install(page,mode);await consult(page,'62');const history=page.locator('.doc131-history');await history.locator('summary').click();await history.getByText(new RegExp(text)).waitFor();
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='AvanzarLote').length),0);assert.equal(await history.locator('article').count(),0);
}));

test('DOC131: lote completado anterior conserva resultado y muestra historial vacío',()=>fixture(async page=>{
 await install(page,'empty');
 await page.evaluate(()=>{
  const original=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   if(this.operation==='ConsultarLote'){
    const loaded=this.onload;this.onload=()=>{const response=JSON.parse(this.responseText);response.datos.estado='COMPLETADO';response.datos.accionesPermitidas=['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA'];this.responseText=JSON.stringify(response);loaded();};
   }
   return original.call(this,body);
  };
 });
 await consult(page,'62');await page.getByRole('heading',{name:'Importación finalizada',exact:true}).waitFor();
 const history=page.locator('.doc131-history');await history.locator('summary').click();await history.getByText(/No hay un diagnóstico registrado/).waitFor();
 await page.getByRole('button',{name:'Ver acciones de archivo 78',exact:true}).click();await page.getByRole('button',{name:'Ver diagnóstico 78',exact:true}).click();
 await page.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarDiagnosticosImportacion'&&c.request.tipoRecurso==='ARCHIVO'&&c.request.recursoId==='78'));
 await history.getByText(/No hay un diagnóstico registrado/).waitFor();assert.match(await history.textContent(),/Archivo 78/);
 assert.doesNotMatch(await history.textContent(),/No se pudo consultar|no está disponible/);assert.equal(await history.locator('article').count(),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>['AvanzarLote','ConfirmarPlan','CorregirNombreArchivo','ReanudarLote','RecuperarDocumentoV2'].includes(c.operation)).length),0);
}));
