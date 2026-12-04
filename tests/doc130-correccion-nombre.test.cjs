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

// Extensión del mismo fixture/runner. Todo HTTP/SQL de estos casos es simulado.
async function installIndices(page,mode='ok'){
 await page.evaluate(mode=>{
  document.getElementById('doc111-importacion').setAttribute('data-correccion-indices','1');
  window.received=true;window.indicesMode=mode;window.indicesVersion=0;window.indicesNombreVersion=0;window.indicesValue="COROLLA CROSS SEG'";window.indicesName="10'.pdf";window.indicesResult=null;window.indicesRequest=null;
  const previous=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const request=JSON.parse(body).solicitud,op=this.operation;
   if(op==='ConsultarCorreccionIndices'||op==='CorregirIndicesArchivo'){
    calls.push({operation:op,request});
    if(op==='CorregirIndicesArchivo'){
     window.indicesRequest=JSON.parse(JSON.stringify(request));
     if(indicesMode==='video-name'&&request.nombrePropuesto===null||indicesMode==='bad-name'){
      const invalid=indicesMode==='bad-name';this.status=409;this.responseText=JSON.stringify({ok:false,codigo:invalid?'NOMBRE_ARCHIVO_INVALIDO':'CONFIGURACION_INVALIDA',mensaje:'PRIVATE_NAME_DETAIL',incidencias:invalid?[]:[{Campo:'NOMBRE',Codigo:'TEXTO_LEGACY_INVALIDO',Mensaje:'PRIVATE_NAME_DETAIL'}],datos:null});queueMicrotask(()=>this.onload());return;
     }
     if(indicesMode==='reject'){
      this.status=409;this.responseText=JSON.stringify({ok:false,codigo:'CONFIGURACION_INVALIDA',mensaje:'PRIVATE_SQL_SENTINEL',incidencias:[{Campo:'INDICE_GABINETE:551',Codigo:'TEXTO_LEGACY_INVALIDO',Mensaje:'PRIVATE_SQL_SENTINEL'}],datos:null});queueMicrotask(()=>this.onload());return;
     }
     if(indicesMode!=='not-received'||window.indicesReplayed){
      indicesVersion=1;indicesNombreVersion=request.nombrePropuesto===null?0:1;indicesValue=request.cambios[0].valorPropuesto;indicesName=request.nombrePropuesto||indicesName;
      indicesResult={claveOperacion:request.claveOperacion,archivoId:request.archivoId,versionIndices:1,versionNombre:indicesNombreVersion,revisionArchivo:2,revisionLote:2};
     }
     if(indicesMode==='lost'||indicesMode==='not-received'&&!window.indicesReplayed){queueMicrotask(()=>this.onerror());return;}
     this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:indicesMode==='malformed'?{...indicesResult,archivoId:'999'}:indicesResult});queueMicrotask(()=>this.onload());return;
    }
    const result=indicesResult&&request.claveOperacion===indicesResult.claveOperacion?indicesResult:null;
    const data={loteId:request.loteId,archivoId:request.archivoId,nombreOriginal:"10'.pdf",nombreEfectivo:indicesName,revisionArchivo:1+indicesVersion,revisionLote:1+indicesVersion,versionIndices:indicesVersion,versionNombre:indicesNombreVersion,elegible:indicesMode!=='readonly',codigo:indicesMode==='readonly'?'CORRECCION_NO_PERMITIDA':'OK',campos:[{destinoRef:'551',capacidadHash:'c'.repeat(64),etiqueta:'Modelo',tipo:'TEXTO',longitudMaxima:160,obligatorio:true,charset:'latin1',valorHistorico:"COROLLA CROSS SEG'",valorEfectivo:indicesValue}],resultadoOperacion:result};
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:data});queueMicrotask(()=>this.onload());return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const done=this.onload;this.onload=()=>{
     const envelope=JSON.parse(this.responseText),data=envelope.datos,rev=1+indicesVersion;
     if(op==='ConsultarLote')Object.assign(data,{estado:'DETENIDO',revision:rev,detencionSolicitada:true,hayIntentosActivos:false,hayIncertidumbre:false,totalArchivos:1021,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA','REANUDAR_LOTE']});
     else{data.revisionLectura=rev;if(request.tipo==='ARCHIVOS'){data.totalOriginal=1021;data.totalFiltrado=1021;data.elementos.forEach(f=>Object.assign(f,{nombre:"10'.pdf",estadoRecepcion:'RECIBIDO',estado:'NO_INICIADO',valoresEfectivosFijados:true,revision:rev}));}}
     this.responseText=JSON.stringify(envelope);done();
    };
   }
   previous.call(this,body);
  };
 },mode);
 await consult(page,'29');
}
async function openIndices(page){await page.getByRole('button',{name:'Corregir índices 78',exact:true}).click();await page.getByLabel('Modelo · índice 551',{exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('[data-doc111-action="consultar-indices"]').disabled);}
async function fillIndices(page){await page.getByLabel('Modelo · índice 551',{exact:true}).fill('COROLLA CROSS SEG');await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).fill('10-corregido.pdf');await page.getByLabel('Motivo de la corrección de índices',{exact:true}).fill('Corregir nombre y modelo con comilla');}
const saveIndices=page=>page.getByRole('button',{name:'Confirmar corrección de índices',exact:true});
const indiceWrites=page=>page.evaluate(()=>calls.filter(c=>['CorregirIndicesArchivo','CorregirNombreArchivo','AvanzarLote','ReanudarLote'].includes(c.operation)));

test('DOC132 índices: confirma nombre y campo juntos una vez sin guardar ni reanudar',()=>fixture(async page=>{
 await installIndices(page);await openIndices(page);assert.equal((await indiceWrites(page)).length,0);
 await fillIndices(page);await saveIndices(page).evaluate(button=>{button.click();button.click();});
 await page.waitForFunction(()=>window.calls.some(c=>c.operation==='ConsultarCorreccionIndices'&&c.request.claveOperacion));
 await page.getByText('Corrección de índices confirmada.',{exact:false}).waitFor();
 const mutations=await indiceWrites(page);assert.equal(mutations.length,1);assert.equal(mutations[0].operation,'CorregirIndicesArchivo');
 assert.deepEqual(mutations[0].request.cambios,[{destinoRef:'551',capacidadEsperada:'c'.repeat(64),valorAnteriorEsperado:"COROLLA CROSS SEG'",valorPropuesto:'COROLLA CROSS SEG'}]);
 assert.equal(mutations[0].request.nombrePropuesto,'10-corregido.pdf');assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).inputValue(),'COROLLA CROSS SEG');
}));

test('DOC132 índices: rechazo por campo mantiene borrador, foco y detalle seguro',()=>fixture(async page=>{
 await installIndices(page,'reject');await openIndices(page);await fillIndices(page);await saveIndices(page).click();
 await page.waitForFunction(()=>document.querySelector('[data-doc132-indice="551"]')?.getAttribute('aria-invalid')==='true');
 assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).inputValue(),'COROLLA CROSS SEG');
 assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).evaluate(e=>e===document.activeElement),true);
 assert.equal((await page.locator('body').textContent()).includes('PRIVATE_SQL_SENTINEL'),false);
 assert.equal((await indiceWrites(page)).length,1);
}));

for(const mode of ['lost','malformed'])test('DOC132 índices: '+mode+' exige consultar la misma clave sin retry',()=>fixture(async page=>{
 await installIndices(page,mode);await openIndices(page);await fillIndices(page);await saveIndices(page).click();
 await page.getByText('Resultado pendiente de comprobar.',{exact:false}).waitFor();
 assert.equal((await indiceWrites(page)).length,1);assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).isDisabled(),true);
 await page.getByRole('button',{name:'Consultar resultado de índices',exact:true}).click();
 await page.getByText('Corrección de índices confirmada.',{exact:false}).waitFor();
 const reads=await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarCorreccionIndices'));
 assert.equal(reads.at(-1).request.claveOperacion,(await indiceWrites(page))[0].request.claveOperacion);assert.equal((await indiceWrites(page)).length,1);
}));

test('DOC132 índices: reenvío explícito conserva payload y borrador tras consulta sin acuse',()=>fixture(async page=>{
 await installIndices(page,'not-received');await openIndices(page);await fillIndices(page);await saveIndices(page).click();
 await page.getByText('Resultado pendiente de comprobar.',{exact:false}).waitFor();await page.getByRole('button',{name:'Consultar resultado de índices',exact:true}).click();
 const resend=page.getByRole('button',{name:'Reenviar la misma corrección de índices',exact:true});await resend.waitFor();
 assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).inputValue(),'COROLLA CROSS SEG');assert.equal((await indiceWrites(page)).length,1);
 await page.evaluate(()=>window.indicesReplayed=true);await resend.click();await page.getByText('Corrección de índices confirmada.',{exact:false}).waitFor();
 const writes=await indiceWrites(page);assert.equal(writes.length,2);assert.deepEqual(writes[0].request,writes[1].request);
}));

test('DOC132 índices: recurso inelegible informa el estado y no permite confirmar',()=>fixture(async page=>{
 await installIndices(page,'readonly');await openIndices(page);assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).isDisabled(),true);
 assert.equal(await saveIndices(page).count(),0);await page.getByRole('button',{name:'Cerrar revisión de índices',exact:true}).click();assert.equal((await indiceWrites(page)).length,0);
}));

test('DOC132 índices: con1021 archivos conserva filtros y restaura foco al confirmar',()=>fixture(async page=>{
 await installIndices(page);
 await page.locator('summary').filter({hasText:'Filtrar archivos'}).click();await page.getByLabel('Efecto documental',{exact:true}).selectOption('NO_INICIADO');await page.getByLabel('Recepción',{exact:true}).selectOption('RECIBIDO');
 await page.getByRole('button',{name:'Aplicar filtros de archivos',exact:true}).click();await page.waitForFunction(()=>window.calls.some(c=>c.operation==='ConsultarRecursosLote'&&c.request.tipo==='ARCHIVOS'&&c.request.estado==='NO_INICIADO'));
 await openIndices(page);await fillIndices(page);await saveIndices(page).click();await page.getByText('Corrección de índices confirmada.',{exact:false}).waitFor();
 assert.equal(await page.getByLabel('Efecto documental',{exact:true}).inputValue(),'NO_INICIADO');assert.equal(await page.getByLabel('Recepción',{exact:true}).inputValue(),'RECIBIDO');
 assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).evaluate(e=>e===document.activeElement),true);
 const requests=await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarRecursosLote'&&c.request.tipo==='ARCHIVOS'));
 assert.equal(requests.at(-1).request.estado,'NO_INICIADO');assert.equal(requests.at(-1).request.estadoRecepcion,'RECIBIDO');assert.equal((await indiceWrites(page)).length,1);
}));

test('DOC132 grabación140117: índice, nombre PDF y motivo son bloques legibles a1140 y720px',()=>fixture(async page=>{
 await installIndices(page);await openIndices(page);
 for(const width of [1140,720]){
  await page.setViewportSize({width,height:870});
  const model=await page.getByLabel('Modelo · índice 551',{exact:true}).boundingBox(),name=await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).boundingBox(),reason=await page.getByLabel('Motivo de la corrección de índices',{exact:true}).boundingBox();
  assert.ok(name.y>=model.y+model.height+8,'PDF name shares the index row');assert.ok(reason.y>=name.y+name.height+8,'reason shares the PDF name row');assert.ok(name.width>300&&reason.width>300,'name/reason inputs remain cramped');
  assert.equal(await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).inputValue(),'');assert.notEqual(await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).getAttribute('placeholder'),"10'.pdf");
  await page.screenshot({path:path.join(out,'doc132-correccion-conjunta-'+width+'.png')});
 }
}));

test('DOC132 grabación140117: MODELO corregido y nombre pendiente enfoca NOMBRE y permite confirmar ambos',()=>fixture(async page=>{
 await installIndices(page,'video-name');await openIndices(page);await page.getByLabel('Modelo · índice 551',{exact:true}).fill('COROLLA CROSS SEG');await page.getByLabel('Motivo de la corrección de índices',{exact:true}).fill('Corregir modelo y nombre');await saveIndices(page).click();
 const name=page.getByLabel('Nombre PDF corregido (opcional)',{exact:true});await page.waitForFunction(()=>document.querySelector('[data-doc132-indices-field="nombre"]')?.getAttribute('aria-invalid')==='true');
 assert.equal(await name.evaluate(e=>e===document.activeElement),true);assert.match(await page.locator('[data-doc132-indices-editor]').textContent(),/comilla simple/i);assert.match(await page.locator('[data-doc132-indices-editor]').textContent(),/misma corrección/i);assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).inputValue(),'COROLLA CROSS SEG');assert.equal((await indiceWrites(page)).length,1);assert.equal(await page.evaluate(()=>indicesVersion),0);
 assert.match(await page.locator('.doc111-dialog [role="alert"]').first().textContent(),/^No se confirmó la corrección de índices: el nombre PDF también requiere corrección\./);
 await page.screenshot({path:path.join(out,'doc132-nombre-pendiente.png')});
 await name.fill('10-corregido.pdf');await saveIndices(page).click();await page.getByText('Corrección de índices confirmada.',{exact:false}).waitFor();const writes=await indiceWrites(page);assert.equal(writes.length,2);assert.equal(writes[0].request.nombrePropuesto,null);assert.equal(writes[1].request.nombrePropuesto,'10-corregido.pdf');assert.ok(writes.every(c=>c.operation==='CorregirIndicesArchivo'));assert.equal((await page.locator('body').textContent()).includes('PRIVATE_NAME_DETAIL'),false);
}));

test('DOC132 grabación140117: nombre propuesto inválido sin incidencias enfoca el nombre y conserva borrador',()=>fixture(async page=>{
 await installIndices(page,'bad-name');await openIndices(page);await fillIndices(page);await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).fill("10'.pdf");await saveIndices(page).click();
 await page.waitForFunction(()=>document.querySelector('[data-doc132-indices-field="nombre"]')?.getAttribute('aria-invalid')==='true');assert.equal(await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).evaluate(e=>e===document.activeElement),true);assert.equal(await page.getByLabel('Nombre PDF corregido (opcional)',{exact:true}).inputValue(),"10'.pdf");assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).inputValue(),'COROLLA CROSS SEG');assert.equal((await indiceWrites(page)).length,1);assert.equal((await page.locator('body').textContent()).includes('PRIVATE_NAME_DETAIL'),false);
}));

test('DOC132 grabación140117: copiar nombre vigente es explícito y no guarda ni altera índices',()=>fixture(async page=>{
 await installIndices(page);await openIndices(page);await page.getByLabel('Modelo · índice 551',{exact:true}).fill('COROLLA CROSS SEG');await page.getByRole('button',{name:'Copiar nombre vigente para editar',exact:true}).click();
 const name=page.getByLabel('Nombre PDF corregido (opcional)',{exact:true});assert.equal(await name.inputValue(),"10'.pdf");assert.equal(await name.evaluate(e=>e===document.activeElement),true);assert.equal(await page.getByLabel('Modelo · índice 551',{exact:true}).inputValue(),'COROLLA CROSS SEG');assert.equal((await indiceWrites(page)).length,0);
}));

test('DOC132 grabación140117: CSS y tres componentes cliente comparten una revisión de caché',()=>{
 const page=fs.readFileSync(path.join(__dirname,'../Gestion/WebFormProducionDocumental.aspx'),'utf8'),versions=['ImportacionCarpetas.css','ImportacionCarpetasApi.js','ImportacionCarpetasVista.js','ImportacionCarpetas.js'].map(asset=>{const line=page.split(/\r?\n/).find(line=>line.includes('/'+asset+'?v='));assert.ok(line,'asset reference missing');return /\?v=([^"']+)/.exec(line)[1];});assert.equal(new Set(versions).size,1);assert.notEqual(versions[0],'doc132-indices-20261203-1');
});

test('DOC130: servidor anterior conserva la vista sin ofrecer una operación que no publica',()=>fixture(async page=>{
 await page.evaluate(()=>window.received=true);await consult(page,'29');
 assert.equal(await page.getByRole('button',{name:'Corregir nombre 78',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Corregir índices 78',exact:true}).count(),0);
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
