'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const out=path.resolve(__dirname,'../.tmp/doc130-implementacion/ui');fs.mkdirSync(out,{recursive:true});
async function install(page,mode='ok'){
 await page.evaluate(mode=>{
  document.getElementById('doc111-importacion').setAttribute('data-correccion-nombre','1');
  window.nombreMode=mode;window.received=true;window.nombreVersion=0;window.nombreKey=null;window.nombreValue="10'.pdf";window.nombreRequest=null;
  const previous=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const request=JSON.parse(body).solicitud,op=this.operation;
   if(op==='ConsultarCorreccionNombre'||op==='CorregirNombreArchivo'){
    calls.push({operation:op,request});
    if(op==='CorregirNombreArchivo'){
     if(nombreMode==='reject'){this.status=409;this.responseText=JSON.stringify({ok:false,codigo:'CONFLICTO_REVISION',mensaje:'PRIVATE_DETAIL_SENTINEL',incidencias:[],datos:null});queueMicrotask(()=>this.onload());return;}
     nombreRequest=request;
     if(nombreMode!=='not-received' || window.replayed){nombreVersion=1;nombreKey=request.claveOperacion;nombreValue=request.nombrePropuesto;}
     if(nombreMode==='lost'||nombreMode==='not-received'&&!window.replayed){queueMicrotask(()=>this.onerror());return;}
     const data={claveOperacion:request.claveOperacion,nombre:request.nombrePropuesto,versionCorreccion:1,revisionArchivo:2,revisionLote:2};
     if(nombreMode==='malformed')data.claveOperacion='other-operation';
     this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:data});queueMicrotask(()=>this.onload());return;
    }
    const result=nombreKey&&request.claveOperacion===nombreKey?{claveOperacion:nombreKey,nombre:nombreValue,versionCorreccion:1,revisionArchivo:2,revisionLote:2}:null;
    const data={loteId:request.loteId,archivoId:request.archivoId,nombreOriginal:"10'.pdf",nombreEfectivo:nombreValue,versionCorreccion:nombreVersion,revisionArchivo:1+nombreVersion,revisionLote:1+nombreVersion,elegible:true,codigo:'OK',requiereIndices:false,resultadoOperacion:result};
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:data});queueMicrotask(()=>this.onload());return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const done=this.onload;this.onload=()=>{
     const envelope=JSON.parse(this.responseText),data=envelope.datos,rev=1+nombreVersion;
     if(op==='ConsultarLote')Object.assign(data,{estado:'DETENIDO',revision:rev,detencionSolicitada:true,hayIntentosActivos:false,hayIncertidumbre:false,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA','REANUDAR_LOTE']});
     else{data.revisionLectura=rev;if(request.tipo==='ARCHIVOS')data.elementos.forEach(f=>Object.assign(f,{nombre:"10'.pdf",estadoRecepcion:'RECIBIDO',estado:'NO_INICIADO',valoresEfectivosFijados:true,revision:rev}));}
     this.responseText=JSON.stringify(envelope);done();
    };
   }
   previous.call(this,body);
  };
 },mode);
 await consult(page,'29');
}
async function open(page){
 try{await page.getByRole('button',{name:'Corregir nombre 78',exact:true}).click();await page.getByLabel('Nombre PDF corregido',{exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('[data-doc130-field="nombre"]').disabled);}
 catch(error){fs.writeFileSync(path.join(out,'synthetic-diagnostic.json'),JSON.stringify(await page.evaluate(()=>({calls:window.calls,body:document.body.textContent})),null,2));throw error;}
}
async function fill(page){await page.getByLabel('Nombre PDF corregido',{exact:true}).fill('10-corregido.pdf');await page.getByLabel('Motivo de la corrección',{exact:true}).fill('Retirar comilla del nombre');}
const save=page=>page.getByRole('button',{name:'Confirmar corrección del nombre',exact:true});
const mutations=page=>page.evaluate(()=>calls.filter(c=>['CorregirNombreArchivo','AvanzarLote','ReanudarLote'].includes(c.operation)));
const idle=page=>page.waitForFunction(()=>!document.querySelector('[data-doc111-action="consultar-nombre"]').disabled);

test('DOC130: servidor anterior conserva la vista sin ofrecer una operación que no publica',()=>fixture(async page=>{
 await page.evaluate(()=>window.received=true);await consult(page,'29');
 assert.equal(await page.getByRole('button',{name:'Corregir nombre 78',exact:true}).count(),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarCorreccionNombre').length),0);
}));

test('DOC130: consulta/corrección separadas, mismo archivo, sin guardar PDF ni reanudar',()=>fixture(async page=>{
 await install(page);await open(page);assert.equal((await mutations(page)).length,0);
 await page.keyboard.press('Tab');assert.equal(await page.getByLabel('Motivo de la corrección',{exact:true}).evaluate(e=>e===document.activeElement),true);
 await page.keyboard.press('Shift+Tab');assert.equal(await page.getByLabel('Nombre PDF corregido',{exact:true}).evaluate(e=>e===document.activeElement),true);
 assert.equal(await page.getByLabel('Nombre PDF corregido',{exact:true}).inputValue(),"10'.pdf");
 await fill(page);await save(page).evaluate(button=>{button.click();button.click();});
 await page.waitForFunction(()=>window.nombreVersion===1);await idle(page);
 const effects=await mutations(page);assert.equal(effects.length,1);assert.equal(effects[0].request.archivoId,'78');assert.equal(effects[0].request.loteId,'29');assert.equal(effects[0].request.revisionArchivoEsperada,1);assert.equal(effects[0].request.revisionLoteEsperada,1);
 assert.match(await page.locator('[data-doc130-editor]').textContent(),/Nombre original: 10'.pdf/);assert.match(await page.locator('[data-doc130-editor]').textContent(),/Nombre de almacenamiento: 10-corregido.pdf/);
 assert.match(await page.locator('.doc111-next').textContent(),/detenid/i);
 await page.screenshot({path:path.join(out,'nombre-confirmado-1280.png')});
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:path.join(out,'nombre-confirmado-390.png')});
 await page.getByRole('button',{name:'Cerrar revisión del nombre',exact:true}).click();await open(page);
 assert.equal(await page.getByLabel('Nombre PDF corregido',{exact:true}).inputValue(),'10-corregido.pdf');assert.equal((await mutations(page)).length,1);
}));
test('DOC130: validación visible y cancelación sin escritura',()=>fixture(async page=>{
 await install(page);await open(page);await page.getByLabel('Motivo de la corrección',{exact:true}).fill('Corregir');await save(page).click();
 await page.getByRole('alert').filter({hasText:'Escribe un nombre PDF válido'}).waitFor();assert.equal((await mutations(page)).length,0);
 assert.equal(await page.getByLabel('Nombre PDF corregido',{exact:true}).getAttribute('aria-invalid'),'true');assert.equal(await page.getByLabel('Nombre PDF corregido',{exact:true}).evaluate(e=>e===document.activeElement),true);
 await fill(page);await page.evaluate(()=>window.confirm=()=>false);await save(page).click();assert.equal((await mutations(page)).length,0);
 await page.getByRole('button',{name:'Cerrar revisión del nombre',exact:true}).click();assert.equal(await page.locator('[data-doc130-editor]').count(),0);
}));
test('DOC130: acuse perdido consulta la misma clave sin retry de escritura',()=>fixture(async page=>{
 await install(page,'lost');await open(page);await fill(page);await save(page).click();
 await page.getByText('Esta corrección no tiene un resultado confirmado.',{exact:false}).waitFor();await idle(page);
 assert.equal((await mutations(page)).length,1);assert.equal(await save(page).count(),0);
 await page.getByRole('button',{name:'Consultar resultado de corrección',exact:true}).click();await idle(page);
 assert.equal(await page.getByText('Esta corrección no tiene un resultado confirmado.',{exact:false}).count(),0);
 const calls=await page.evaluate(()=>window.calls.filter(c=>c.operation==='ConsultarCorreccionNombre'));
 assert.equal(calls.at(-1).request.claveOperacion,(await mutations(page))[0].request.claveOperacion);assert.equal((await mutations(page)).length,1);
}));
test('DOC130: respuesta incompatible conserva resultado incierto y exige consulta',()=>fixture(async page=>{
 await install(page,'malformed');await open(page);await fill(page);await save(page).click();
 await page.getByText('Esta corrección no tiene un resultado confirmado.',{exact:false}).waitFor();await idle(page);assert.equal((await mutations(page)).length,1);
 await page.getByRole('button',{name:'Consultar resultado de corrección',exact:true}).click();await idle(page);assert.equal((await mutations(page)).length,1);
}));
test('DOC130: rechazo cierto es legible y conserva el original sin filtrar detalle interno',()=>fixture(async page=>{
 await install(page,'reject');await open(page);await fill(page);await save(page).click();await idle(page);
 assert.doesNotMatch(await page.locator('[data-doc130-editor]').textContent(),/PRIVATE_DETAIL_SENTINEL/);assert.match(await page.locator('[data-doc130-editor]').textContent(),/cambi|Consulta|consulta/i);assert.equal(await page.evaluate(()=>window.nombreVersion),0);assert.equal((await mutations(page)).length,1);
}));
test('DOC130: reenviar requiere consulta previa y una decisión explícita con payload idéntico',()=>fixture(async page=>{
 await install(page,'not-received');await open(page);await fill(page);await save(page).click();await idle(page);
 assert.equal(await page.getByRole('button',{name:'Reenviar la misma corrección',exact:true}).count(),0);
 await page.getByRole('button',{name:'Consultar resultado de corrección',exact:true}).click();await idle(page);
 assert.equal((await mutations(page)).length,1);await page.evaluate(()=>window.replayed=true);
 await page.getByRole('button',{name:'Reenviar la misma corrección',exact:true}).click();await page.waitForFunction(()=>window.nombreVersion===1);await idle(page);
 const effects=await mutations(page);assert.equal(effects.length,2);assert.deepEqual(effects[0],effects[1]);
}));
test('DOC130: tras confirmar el nombre, Reanudar envía la acción existente solo al pulsarla',()=>fixture(async page=>{
 await install(page);await open(page);await fill(page);await save(page).click();await page.waitForFunction(()=>window.nombreVersion===1);await idle(page);
 assert.equal((await mutations(page)).length,1);
 await page.evaluate(()=>{
  const previous=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(body){if(this.operation!=='ReanudarLote'){return previous.call(this,body);}calls.push({operation:this.operation,request:JSON.parse(body).solicitud});this.status=409;this.responseText=JSON.stringify({ok:false,codigo:'CONFLICTO_REVISION',mensaje:'Rechazo sintético posterior a la solicitud explícita',incidencias:[],datos:null});queueMicrotask(()=>this.onload());};
 });
 await page.getByRole('button',{name:'Reanudar importación',exact:true}).click();
 await page.waitForFunction(()=>calls.some(c=>c.operation==='ReanudarLote'));
 const effects=await mutations(page);assert.equal(effects.length,2);assert.equal(effects[1].operation,'ReanudarLote');assert.equal(effects[1].request.loteId,'29');assert.equal(effects[1].request.revisionEsperada,2);
}));
