'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const output=path.resolve('.tmp/doc131-implementacion/ui');fs.mkdirSync(output,{recursive:true});
async function install(page,mode='normal'){
 await page.evaluate(mode=>{
  document.getElementById('doc111-importacion').setAttribute('data-diagnostico-persistente','1');
  window.doc131Mode=mode;window.doc131HistoryCount=0;
  if(mode==='bulk-uncertain'){document.getElementById('doc111-importacion').setAttribute('data-correccion-nombre','1');}
  const original=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   if(window.doc131Mode==='bulk-uncertain'&&this.operation==='ConsultarCorreccionNombre'){
    const request=JSON.parse(body).solicitud;calls.push({operation:this.operation,request});this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:{loteId:request.loteId,archivoId:request.archivoId,nombreOriginal:'archivo-0.pdf',nombreEfectivo:'archivo-0.pdf',versionCorreccion:0,revisionArchivo:1,revisionLote:1,elegible:false,codigo:'OPERACION_EN_CURSO',resultadoOperacion:null}});queueMicrotask(()=>this.onload());return;
   }
   if(window.doc131Mode==='bulk-uncertain'&&['ConsultarLote','ConsultarRecursosLote'].includes(this.operation)){
    const loaded=this.onload,operation=this.operation;
    this.onload=()=>{const response=JSON.parse(this.responseText),data=response.datos;
     if(operation==='ConsultarLote'){data.estado='PENDIENTE_VERIFICACION';data.hayIncertidumbre=true;data.totalArchivos=1021;}
     else if(data.tipo==='ARCHIVOS'){const first=data.elementos[0];data.elementos=Array.from({length:25},(_,i)=>({...first,recursoId:String(78+i),nombre:'archivo-'+i+'.pdf',estado:i?'NO_INICIADO':'INCIERTO',estadoRecepcion:i?'PENDIENTE':'RECIBIDO',documentoId:i?null:'5913',tieneIntentoActivo:!i,intentoActivoId:i?null:'1813'}));data.totalOriginal=1021;data.totalFiltrado=1021;}
     this.responseText=JSON.stringify(response);loaded();};
   }
   if(this.operation!=='ConsultarDiagnosticosImportacion'){return original.call(this,body);}
   const request=JSON.parse(body).solicitud;calls.push({operation:this.operation,request});window.doc131HistoryCount++;
   const entry={diagnosticoId:request.antesDeId?'8':'9',operacionId:'b'.repeat(32),ocurridoUtc:'2026-12-01T12:00:00.000Z',fase:'ALMACENAMIENTO',codigo:'NOMBRE_ARCHIVO_INVALIDO',clasificacion:'RECHAZO_CONOCIDO',certezaObservada:'NO_INICIADO',loteId:request.loteId,archivoId:request.recursoId||'78',raizId:'52',planId:null,intentoId:null,detalleLimitado:false,incidencias:[{Codigo:'NOMBRE_ARCHIVO_INVALIDO',Mensaje:'PRIVATE_SQL_PASSWORD_MARKER'}]};
   if(window.doc131Mode==='bulk-uncertain'){entry.certezaObservada='INCIERTO';entry.intentoId='1813';entry.puntos=['VERIFICACION_DOCUMENTO','PRIVATE_POINT_MARKER'];entry.incidencias=[{Codigo:'NOMBRE_LISTADO_NO_CONFIRMADO',Campo:'DOCUMENTO:NOMBRE_LISTADO',Mensaje:'PRIVATE_SQL_PASSWORD_MARKER'}];}
   const send=()=>{this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'',incidencias:[],datos:{disponible:window.doc131Mode!=='absent',hastaId:window.doc131Mode==='empty'?null:'9',siguienteCursor:request.antesDeId||request.recursoId||window.doc131Mode!=='normal'?null:'9',elementos:['absent','empty'].includes(window.doc131Mode)?[]:[entry]}});this.onload();};
   if(window.doc131Mode==='late'||window.doc131Delay){window.doc131Release=send;}else{queueMicrotask(send);}
  };
 },mode);
}

test('DOC131: lote incierto conserva advertencia aunque la última consulta sea informativa',()=>fixture(async page=>{
 await install(page,'bulk-uncertain');await consult(page,'62');
 await page.getByRole('button',{name:'Ver nombre 78',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('Nombre consultado'));
 const notice=page.locator('.doc111-notice');assert.match(await notice.textContent(),/Lote 62.*resultado pendiente de verificación/);
 assert.equal(await notice.getAttribute('role'),'alert');
 assert.equal(await page.evaluate(()=>calls.filter(c=>['AvanzarLote','ReanudarLote','ReconciliarRecurso'].includes(c.operation)).length),0);
}));

test('DOC131: Ver diagnóstico enfoca el detalle recibido, visible sobre el pie, con 1021 archivos',()=>fixture(async page=>{
 await page.setViewportSize({width:1626,height:914});await install(page,'bulk-uncertain');await consult(page,'62');
 await page.evaluate(()=>window.doc131Delay=true);
 await page.getByRole('button',{name:'Ver acciones de archivo 78',exact:true}).click();await page.getByRole('button',{name:'Ver diagnóstico 78',exact:true}).click();
 await page.waitForFunction(()=>typeof window.doc131Release==='function');await page.evaluate(()=>window.doc131Release());
 const entry=page.locator('.doc131-history .doc131-entry').first();await entry.waitFor();
 assert.match(await entry.textContent(),/El documento existe, pero no se pudo confirmar el nombre del listado/);assert.match(await entry.textContent(),/Punto de la fase: Comprobación final del documento/);assert.doesNotMatch(await entry.textContent(),/PRIVATE_/);
 assert.match(await entry.textContent(),/Campo: Nombre del listado documental/);assert.match(await entry.textContent(),/no vuelvas a almacenar/);
 await page.screenshot({path:path.join(output,'detalle-1021-1626.png')});
 assert.equal(await entry.evaluate(e=>document.activeElement===e),true,'El foco debe llegar a la causa cuando termina la consulta');
 const cause=entry.locator('p').nth(1),certainty=entry.getByText('Certeza observada en esa fase: Resultado incierto',{exact:true}),footer=page.locator('.doc111-actionbar');
 const boxes=await Promise.all([cause.boundingBox(),certainty.boundingBox(),footer.boundingBox()]);
 assert.ok(boxes[0].y>=0&&boxes[1].y+boxes[1].height<=boxes[2].y,'La causa y la certeza no deben quedar ocultas por el pie');
 const specific=await entry.getByText(/Campo: Nombre del listado documental/).boundingBox();assert.ok(specific.y>=0&&specific.y+specific.height<=boxes[2].y,'La causa específica y el campo deben quedar visibles sobre el pie');
 assert.doesNotMatch(await entry.textContent(),/PRIVATE_SQL_PASSWORD_MARKER/);
 assert.equal(await page.evaluate(()=>calls.filter(c=>['AvanzarLote','ReanudarLote','ReconciliarRecurso','CorregirNombreArchivo'].includes(c.operation)).length),0);
}));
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
