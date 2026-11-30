'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const out=path.resolve(__dirname,'../.tmp/importacion-diagnostico-bloqueo');fs.mkdirSync(out,{recursive:true});

async function activeFile(page,failOnStore=false){
 await page.evaluate(failOnStore=>{
  window.diagnosticFailed=!failOnStore;
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const request=JSON.parse(body).solicitud;
   if(this.operation==='AvanzarLote'&&request.fase==='ALMACENAR'){
    calls.push({operation:this.operation,request});window.diagnosticFailed=true;
    this.status=409;this.responseText=JSON.stringify({ok:false,codigo:'CAPACIDAD_NO_DISPONIBLE',mensaje:'PRIVATE_SQL_PASSWORD_MARKER',incidencias:[{Campo:'almacenamiento',Codigo:'NOMBRE_ARCHIVO_INVALIDO',Mensaje:'PRIVATE_SQL_PASSWORD_MARKER'},{Campo:'PRIVATE_PATH',Codigo:'PRIVATE_CODE',Mensaje:'PRIVATE_SQL_PASSWORD_MARKER'}],operacionId:'b'.repeat(32),datos:{intentoId:'6161'}});
    queueMicrotask(()=>this.onload());return;
   }
   if(this.operation==='ConsultarLote'||this.operation==='ConsultarRecursosLote'){
    const callback=this.onload;
    this.onload=()=>{
     const envelope=JSON.parse(this.responseText),data=envelope.datos;
     if(this.operation==='ConsultarLote')Object.assign(data,{estado:'EN_CURSO',hayIntentosActivos:window.diagnosticFailed,hayIncertidumbre:false,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA',...(!window.diagnosticFailed?['SOLICITAR_AVANCE']:[])]});
     else if(request.tipo==='RAICES')data.elementos.forEach(r=>Object.assign(r,{estado:'EXPEDIENTE_CONFIRMADO',expedienteId:'704',relacionNivelId:'1128',revision:3}));
     else data.elementos.forEach(f=>Object.assign(f,{recursoId:'3113',estado:window.diagnosticFailed?'EN_CURSO':'NO_INICIADO',estadoRecepcion:'RECIBIDO',valoresEfectivosFijados:true,tieneIntentoActivo:window.diagnosticFailed,intentoActivoId:window.diagnosticFailed?'6161':null}));
     this.responseText=JSON.stringify(envelope);callback();
    };
   }
   send.call(this,body);
  };
 },failOnStore);
 await consult(page,'62');
}

test('DOC120-DIAG01: lote reabierto ofrece diagnóstico del bloqueo sin inventar el error original ni repetir efectos',()=>fixture(async page=>{
 await activeFile(page);
 const panel=page.locator('.doc120-block-diagnostic');
 await panel.getByText('Ver error y diagnóstico',{exact:true}).waitFor();
 const callsBefore=await page.evaluate(()=>calls.length);
 await page.getByRole('button',{name:'Revisar bloqueo',exact:true}).click();
 assert.equal(await panel.evaluate(el=>el.open),true);
 assert.match(await panel.textContent(),/Esta consulta no incluye el error original/);
 for(const text of ['62','3113','6161','Guardado del documento','EN_CURSO','RECIBIDO'])assert.match(await panel.textContent(),new RegExp(text));
 assert.equal(await page.evaluate(()=>calls.length),callsBefore);
 assert.equal(await page.locator('[data-doc111-action="fase"],[data-doc111-action="reconciliar"]').count(),0);
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('[data-doc111-action="consultar"]').disabled);
 assert.equal(await panel.evaluate(el=>el.open),true);
 assert.equal(await page.evaluate(()=>calls.filter(c=>!['AbrirImportacion','ConsultarLote','ConsultarRecursosLote'].includes(c.operation)).length),0);
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Revisar bloqueo',exact:true}).click();
 const bounds=await panel.locator('summary').boundingBox(),scroll=await page.locator('.doc111-scroll').boundingBox();
 assert.ok(bounds.y>=scroll.y && bounds.y+bounds.height<=scroll.y+scroll.height);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:path.join(out,'diagnostico-sin-error-original-390.png')});
}));

test('DOC120-DIAG02: conserva el motivo público tras HTTP 409 y consultas sin exponer el mensaje privado',()=>fixture(async page=>{
 await activeFile(page,true);
 await page.getByRole('button',{name:'Ver acciones de archivo 3113',exact:true}).click();
 await page.getByRole('button',{name:'Almacenar archivo 3113',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.doc111-notice')?.textContent.includes('Referencia de diagnóstico'));
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();
 await page.getByRole('button',{name:'Revisar bloqueo',exact:true}).click();
 const panel=page.locator('.doc120-block-diagnostic');
 assert.equal(await panel.evaluate(el=>el.open),true);
 assert.match(await panel.textContent(),/CAPACIDAD_NO_DISPONIBLE/);
 assert.match(await panel.textContent(),/b{32}/);
 assert.match(await panel.textContent(),/dependencia necesaria/);
 assert.match(await panel.textContent(),/Respuesta HTTP: 409/);
 assert.match(await panel.textContent(),/Detalle devuelto por el servidor/);
 assert.match(await panel.textContent(),/almacenamiento · NOMBRE_ARCHIVO_INVALIDO/);
 assert.match(await panel.textContent(),/Revise su nombre y extensión/);
 assert.doesNotMatch(await panel.textContent(),/PRIVATE_PATH|PRIVATE_CODE/);
 assert.doesNotMatch(await panel.textContent(),/no incluye el error original/);
 assert.doesNotMatch(await page.locator('body').textContent(),/PRIVATE_SQL_PASSWORD_MARKER/);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='AvanzarLote').length),1);
 assert.equal(await page.locator('[data-doc111-action="fase"],[data-doc111-action="reconciliar"]').count(),0);
 await page.screenshot({path:path.join(out,'diagnostico-error-409-1280.png')});
}));
