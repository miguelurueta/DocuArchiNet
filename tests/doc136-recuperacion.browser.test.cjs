'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ui=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetas.js');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const action=(page,name)=>page.locator('[data-doc111-action="'+name+'"]').filter({visible:true}).first();
const scope='d'.repeat(32),storageKey='DOC136_RECEPCION_'+scope;
function resource(){return {recursoId:'78',raizId:'52',revision:5,estado:'NO_INICIADO',estadoRecepcion:'INCIERTO',tieneIntentoActivo:true,intentoActivoId:'88',nombre:'10.pdf',bytesPrevistos:'6',ultimaModificacionLocal:'0'};}
function model(row=resource()){return {loteId:'76',estado:{loteId:'76',revision:10,recuperacionRecepcionVersion:1,estado:'RECIBIENDO',accionesPermitidas:[]},resultados:{elementos:[row]}};}
function capability(row=resource()){return {loteId:'76',archivoId:'78',intentoId:'88',revisionLote:10,revisionArchivo:5,estadoRecepcion:row.estadoRecepcion,estadoEfecto:'NO_INICIADO',clasificacion:'PARCIAL',acciones:['CERRAR_SIN_EFECTOS'],motivoCodigo:'CIERRE_SIN_EFECTOS_DISPONIBLE',mensaje:'UNTRUSTED TECHNICAL MESSAGE'};}
test('DOC136 UI: capacidad ligada a lote, archivo, intento y revisiones; mensaje local cerrado',()=>{
 const row=resource(),m=model(row),v=capability(row),c=ui.normalizarRecuperacionRecepcion(v,m,row);
 assert.doesNotMatch(c.mensaje,/UNTRUSTED/);m.recuperacionRecepcion={'78':c};assert.equal(ui.capacidadRecepcion(m,row),c);
 for(const change of [{loteId:'77'},{archivoId:'79'},{intentoId:'89'},{revisionLote:11},{revisionArchivo:6},{acciones:['ALMACENAR']},{acciones:['VERIFICAR','CERRAR_SIN_EFECTOS']},{clasificacion:'OCUPADO'},{motivoCodigo:'__proto__'}])assert.throws(()=>ui.normalizarRecuperacionRecepcion({...v,...change},m,row));
 m.estado.revision++;assert.equal(ui.capacidadRecepcion(m,row),null);
});
test('DOC136 UI: reenviar exige capacidad actual y el mismo original; seleccionar no ejecuta',()=>{
 const row={...resource(),estadoRecepcion:'RECHAZADO',tieneIntentoActivo:false,intentoActivoId:null},m=model(row),v={...capability(row),acciones:['REENVIAR'],motivoCodigo:'REENVIO_DISPONIBLE'};
 const c=ui.normalizarRecuperacionRecepcion(v,m,row),file={name:'10.pdf',size:6,lastModified:0};m.recuperacionRecepcion={'78':c};assert.equal(ui.reenvioRecepcionDisponible(m,row),true);
 assert.equal(ui.validarReseleccion(row,file,c),file);assert.throws(()=>ui.validarReseleccion(row,file));assert.throws(()=>ui.validarReseleccion(row,{...file,size:7},c));assert.throws(()=>ui.validarReseleccion(row,file,{...c,revisionArchivo:6}));
 for(const change of [{recepcionPendiente:{}},{mutacionIncierta:true},{estado:{...m.estado,detencionSolicitada:true}},{estado:{...m.estado,recuperacionRecepcionVersion:undefined}}])assert.equal(ui.reenvioRecepcionDisponible({...m,...change},row),false);
});
test('DOC136 UI: almacenamiento conserva sólo referencias y una instancia nueva sólo las lee',()=>{
 const entries=new Map(),store={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)},ref={loteId:'76',archivoId:'78',claveOperacion:'a'.repeat(32)};
 const a=ui.crearReferenciasRecuperacionRecepcion(store,scope);assert.equal(a.guardar(ref),true);assert.deepEqual(JSON.parse(entries.get(storageKey)),ref);
 assert.deepEqual(ui.crearReferenciasRecuperacionRecepcion(store,scope).leer(),ref);assert.throws(()=>a.guardar({...ref,accion:'CERRAR_SIN_EFECTOS'}));assert.equal(ui.crearReferenciasRecuperacionRecepcion(store,'e'.repeat(32)).leer(),null);
 entries.set(storageKey,JSON.stringify({...ref,token:'PRIVATE'}));assert.equal(ui.crearReferenciasRecuperacionRecepcion(store,scope).leer(),null);assert.equal(entries.has(storageKey),false);
});
async function beforeLoad(page){await page.evaluate(scope=>{
 document.getElementById('doc111-importacion').setAttribute('data-recuperacion',scope);
 const entries=new Map();window.receiptStorage=entries;Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>entries.get(k)||null,setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)},configurable:true});
},scope);}
async function setup(page,kind='partial',outcome='success',version=true){await page.evaluate(({kind,outcome,version})=>{
 window.receipt={kind,outcome,version,revision:10,fileRevision:5,state:'INCIERTO',active:true,record:null};
 const send=XMLHttpRequest.prototype.send;
 XMLHttpRequest.prototype.send=function(body){
  if(body instanceof FormData){
   const request={loteId:body.get('loteId'),archivoId:body.get('archivoId'),claveIntento:body.get('claveIntento')};calls.push({operation:'RECEPCION',request});
   queueMicrotask(()=>{receipt.state='RECIBIDO';receipt.active=false;receipt.revision++;receipt.fileRevision++;this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Recibido sintético',incidencias:[],datos:{...request,intentoId:'89',estadoRecepcion:'RECIBIDO'}});this.onload();});return;
  }
  const r=JSON.parse(body).solicitud,op=this.operation;
  if(['ConsultarRecuperacionRecepcion','RecuperarRecepcion','ConsultarResultadoRecuperacionRecepcion'].includes(op)){
   calls.push({operation:op,request:r});const reply=data=>{this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:data});this.onload();};
   queueMicrotask(()=>{
    if(op==='ConsultarRecuperacionRecepcion'){
     const closed=receipt.state==='RECHAZADO',complete=receipt.kind==='complete',busy=receipt.kind==='busy',historical=receipt.kind==='historical';
     let data={loteId:r.loteId,archivoId:r.archivoId,intentoId:'88',revisionLote:receipt.revision,revisionArchivo:receipt.fileRevision,estadoRecepcion:receipt.state,estadoEfecto:'NO_INICIADO',clasificacion:busy?'OCUPADO':complete?'COMPLETO_VERIFICADO':'PARCIAL',acciones:busy||historical?[]:closed?['REENVIAR']:complete?['VERIFICAR']:['CERRAR_SIN_EFECTOS'],motivoCodigo:busy?'RECEPCION_OCUPADA':historical?'PROTOCOLO_NO_ACREDITADO':closed?'REENVIO_DISPONIBLE':complete?'COMPLETO_VERIFICABLE':'CIERRE_SIN_EFECTOS_DISPONIBLE',mensaje:'texto técnico no visible'};
     if(receipt.outcome==='invalid-capability')data.revisionArchivo++;reply(data);return;
    }
    if(op==='ConsultarResultadoRecuperacionRecepcion'){reply({...r,estado:receipt.record?'REGISTRADO':'SIN_RESULTADO_CONFIRMADO',resultado:receipt.record});return;}
    const finish=()=>{
     if(receipt.outcome==='reject'){this.status=403;this.responseText=JSON.stringify({ok:false,codigo:'ACCESO_DENEGADO',mensaje:'Denegado',incidencias:[],datos:null});this.onload();return;}
     receipt.revision++;receipt.fileRevision++;receipt.active=false;receipt.state=r.accion==='VERIFICAR'?'RECIBIDO':'RECHAZADO';
     receipt.record={loteId:r.loteId,archivoId:r.archivoId,intentoId:r.intentoId,claveOperacion:r.claveOperacion,accion:r.accion,revisionLote:receipt.revision,revisionArchivo:receipt.fileRevision,estadoEfecto:'NO_INICIADO',estadoRecepcion:receipt.state,estado:r.accion==='VERIFICAR'?'VERIFICADA':'CERRADA_SIN_EFECTOS',codigo:r.accion==='VERIFICAR'?'ARCHIVO_RECIBIDO':'RECEPCION_CERRADA_SIN_EFECTOS'};
     if(receipt.outcome==='lost'){this.onerror();return;}
     reply(receipt.outcome==='invalid-result'?{...receipt.record,archivoId:'79'}:receipt.record);
    };
    if(receipt.outcome==='hold'){window.releaseReceipt=finish;return;}finish();
   });return;
  }
  if(['ConsultarLote','ConsultarRecursosLote'].includes(op)){
   const callback=this.onload;this.onload=()=>{const env=JSON.parse(this.responseText),d=env.datos;
    if(op==='ConsultarLote'){Object.assign(d,{revision:receipt.revision,estado:receipt.kind==='historical'?'PENDIENTE_VERIFICACION':'RECIBIENDO',detencionSolicitada:receipt.kind==='historical',hayIntentosActivos:receipt.active,hayIncertidumbre:receipt.active,procesamientoIndependiente:true,escritorVivo:false});if(receipt.version)d.recuperacionRecepcionVersion=1;}
    else{d.revisionLectura=receipt.revision;if(r.tipo==='ARCHIVOS'){d.elementos=[{recursoId:'78',raizId:'52',idCliente:'a1',nombre:'10.pdf',rutaRelativa:'EGRPRUEBA_00000004_20060913/10.pdf',bytesPrevistos:'6',ultimaModificacionLocal:'0',estado:'NO_INICIADO',estadoRecepcion:receipt.state,revision:receipt.fileRevision,tieneIntentoActivo:receipt.active,intentoActivoId:receipt.active?'88':null,valoresEfectivosFijados:false}];d.totalOriginal=d.totalFiltrado=1;}}
    this.responseText=JSON.stringify(env);callback();};
  }
  send.call(this,body);
 };
},{kind,outcome,version});await consult(page,'76');}
const mutations=page=>page.evaluate(()=>calls.filter(c=>['RecuperarRecepcion','RECEPCION','ConfirmarPlan','AvanzarLote','ReconciliarRecurso'].includes(c.operation)));
async function inspect(page){await action(page,'ver-accion').last().click();await action(page,'consultar-recuperacion-recepcion').click();await page.locator('.doc136-recepcion[tabindex]').waitFor();}

test('DOC136 browser: servidor anterior no publica acciones ni recibe RPC nuevos',()=>fixture(async page=>{
 await setup(page,'partial','success',false);assert.equal(await action(page,'consultar-recuperacion-recepcion').count(),0);assert.deepEqual(await mutations(page),[]);assert.equal(await page.evaluate(()=>calls.some(c=>/RecuperacionRecepcion|RecuperarRecepcion/.test(c.operation))),false);
},beforeLoad));
for(const kind of ['busy','historical'])test('DOC136 browser: '+kind+' ofrece explicación sin cierre ni verificación',()=>fixture(async page=>{
 await setup(page,kind);await inspect(page);assert.equal(await action(page,'cerrar-recepcion').count(),0);assert.equal(await action(page,'verificar-recepcion').count(),0);assert.doesNotMatch(await page.locator('.doc136-recepcion').textContent(),/texto técnico/);if(kind==='historical'){assert.match(await page.locator('.doc136-recepcion').textContent(),/PROTOCOLO_NO_ACREDITADO/);assert.match(await page.locator('.doc136-recepcion').textContent(),/revisión asistida/);assert.match(await page.locator('.doc136-recepcion').textContent(),/no resuelve la incertidumbre/);await action(page,'consultar-recuperacion-recepcion').first().click();assert.match(await page.locator('.doc136-recepcion').textContent(),/PROTOCOLO_NO_ACREDITADO/);}assert.deepEqual(await mutations(page),[]);
},beforeLoad));
test('DOC136 browser: verificar PDF completo no reenvía ni almacena',()=>fixture(async page=>{
 await setup(page,'complete');await inspect(page);await action(page,'verificar-recepcion').click();await page.waitForFunction(()=>receipt.state==='RECIBIDO');await page.waitForFunction(()=>!document.querySelector('[data-doc111-action="verificar-recepcion"]'));
 assert.deepEqual((await mutations(page)).map(x=>x.operation),['RecuperarRecepcion']);assert.equal((await mutations(page))[0].request.accion,'VERIFICAR');
},beforeLoad));
test('DOC136 browser: cerrar conserva envío separado y reselección exige nombre, tamaño y fecha',()=>fixture(async page=>{
 await setup(page);await inspect(page);await page.evaluate(()=>window.confirm=()=>false);await action(page,'cerrar-recepcion').click();assert.deepEqual(await mutations(page),[]);
 await page.evaluate(()=>window.confirm=()=>true);await action(page,'cerrar-recepcion').click();await action(page,'reseleccionar').waitFor();assert.equal((await mutations(page)).length,1);
 const chooserPromise=page.waitForEvent('filechooser');await action(page,'reseleccionar').click();const chooser=await chooserPromise;await chooser.setFiles({name:'10.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-x')});
 // Playwright assigns a new lastModified; a mismatching original is rejected without upload.
 assert.equal((await mutations(page)).length,1);assert.match(await page.locator('.doc111-notice').textContent(),/coincide|RESELECCION/);
 await action(page,'reseleccionar').click();
 await page.evaluate(()=>{const input=document.querySelector('input[aria-label="Reseleccionar archivo pendiente"]'),data=new DataTransfer();data.items.add(new File(['%PDF-x'],'10.pdf',{type:'application/pdf',lastModified:0}));input.files=data.files;input.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForFunction(()=>document.querySelector('.doc111-notice')?.textContent.includes('La selección no lo envía'));assert.equal((await mutations(page)).length,1);assert.equal(await action(page,'enviar').isEnabled(),true);
 await action(page,'enviar').click();await page.waitForFunction(()=>receipt.state==='RECIBIDO');assert.deepEqual((await mutations(page)).map(c=>c.operation),['RecuperarRecepcion','RECEPCION']);const effects=await mutations(page);assert.notEqual(effects[1].request.claveIntento,effects[0].request.claveOperacion);
},beforeLoad));
for(const outcome of ['lost','invalid-result','reject'])test('DOC136 browser: '+outcome+' conserva referencia y consulta antes de repetir',()=>fixture(async page=>{
 await setup(page,'partial',outcome);await inspect(page);await action(page,'cerrar-recepcion').click();await action(page,'consultar-resultado-recepcion').waitFor();assert.equal((await mutations(page)).length,1);
 assert.equal(await page.evaluate(key=>JSON.parse(receiptStorage.get(key)).archivoId,storageKey),'78');
 if(outcome==='reject'){
  await action(page,'consultar-resultado-recepcion').click();assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarResultadoRecuperacionRecepcion').length),0);
  await page.evaluate(()=>{document.getElementById('doc111-importacion').doc111Instancia.destruir();ImportacionCarpetas.inicializar();});await page.locator('[data-doc111-resume]').click();
 }else{await action(page,'consultar-resultado-recepcion').click();}
 await page.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarResultadoRecuperacionRecepcion'));await page.waitForTimeout(100);assert.equal((await mutations(page)).length,1);
 if(outcome==='reject'){assert.equal(await action(page,'consultar-resultado-recepcion').count(),1);}else{assert.equal(await action(page,'consultar-resultado-recepcion').count(),0);assert.equal(await page.evaluate(key=>receiptStorage.has(key),storageKey),false);}
},beforeLoad));
test('DOC136 browser: doble clic no duplica el cierre y remontar sólo consulta la referencia',()=>fixture(async page=>{
 await setup(page,'partial','hold');await inspect(page);await action(page,'cerrar-recepcion').click();await page.waitForFunction(()=>typeof releaseReceipt==='function');
 assert.equal(await action(page,'cerrar-recepcion').count(),0);assert.equal((await mutations(page)).length,1);await page.evaluate(()=>releaseReceipt());await action(page,'reseleccionar').waitFor();assert.equal((await mutations(page)).length,1);
 await page.evaluate(key=>{sessionStorage.setItem(key,JSON.stringify({loteId:'76',archivoId:'78',claveOperacion:receipt.record.claveOperacion}));const host=document.getElementById('doc111-importacion');host.doc111Instancia.destruir();ImportacionCarpetas.inicializar();},storageKey);
 await page.locator('[data-doc111-resume]').click();await page.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarResultadoRecuperacionRecepcion'));assert.equal((await mutations(page)).length,1);
},beforeLoad));
for(const width of [390,1280])test('DOC136 browser: teclado y panel accesible a '+width+'px',()=>fixture(async page=>{
 await page.setViewportSize({width,height:900});await setup(page);await inspect(page);await page.waitForFunction(()=>document.activeElement?.classList.contains('doc136-recepcion'));
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('data-doc111-action')),'cerrar-recepcion');
 const out=path.join(__dirname,'../.tmp/doc136-ui');fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,'recepcion-'+width+'.png')});
 const box=await page.locator('.doc136-recepcion[tabindex]').boundingBox();assert.ok(box.width>150&&box.x>=0&&box.x+box.width<=width+1);
 await page.keyboard.press('Enter');await action(page,'reseleccionar').waitFor();assert.equal((await mutations(page)).length,1);
},beforeLoad));

test('DOC136 browser: capacidad desactualizada no expone cierre',()=>fixture(async page=>{
 await setup(page,'partial','invalid-capability');await action(page,'ver-accion').last().click();await action(page,'consultar-recuperacion-recepcion').click();await page.waitForFunction(()=>document.querySelector('.doc111-notice')?.textContent.includes('respuesta'));
 assert.equal(await action(page,'cerrar-recepcion').count(),0);assert.deepEqual(await mutations(page),[]);
},beforeLoad));
test('DOC136 browser: referencia pendiente sobre servidor anterior conserva diagnóstico sin RPC nuevo',()=>fixture(async page=>{
 await setup(page,'partial','success',false);await page.evaluate(key=>{sessionStorage.setItem(key,JSON.stringify({loteId:'76',archivoId:'78',claveOperacion:'a'.repeat(32)}));document.getElementById('doc111-importacion').doc111Instancia.destruir();ImportacionCarpetas.inicializar();},storageKey);
 await page.locator('[data-doc111-resume]').click();await action(page,'consultar-resultado-recepcion').waitFor();assert.equal(await action(page,'consultar-resultado-recepcion').isDisabled(),true);assert.match(await page.locator('.doc136-recepcion').textContent(),/versión actual/);assert.deepEqual(await mutations(page),[]);
},beforeLoad));

test('DOC136 UI: carpeta sólo vincula rechazos con capacidad de reenvío y coincidencia del original',()=>{
 const originals=require('../js/gestion/ImportacionCarpetas/PreparacionSegmentadaImportacion.js'),row={...resource(),estadoRecepcion:'RECHAZADO',tieneIntentoActivo:false,intentoActivoId:null,rutaRelativa:'Raiz/10.pdf'},m=model(row);
 m.recuperacionRecepcion={'78':ui.normalizarRecuperacionRecepcion({...capability(row),acciones:['REENVIAR'],motivoCodigo:'REENVIO_DISPONIBLE'},m,row)};
 const file={name:'10.pdf',size:6,lastModified:0,webkitRelativePath:'Raiz/10.pdf'},root={recursoId:'52'};
 assert.equal(Object.keys(originals.vincularOriginales(root,[row],[file]).vinculados).length,0);
 assert.equal(originals.vincularOriginales(root,[row],[file],r=>ui.reenvioRecepcionDisponible(m,r)).vinculados['78'],file);
 m.estado.revision++;assert.equal(Object.keys(originals.vincularOriginales(root,[row],[file],r=>ui.reenvioRecepcionDisponible(m,r)).vinculados).length,0);
});
