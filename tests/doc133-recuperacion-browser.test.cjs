'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const {locateUiControl,assertSelectedPending}=require('../tools/e2e/tests/support/doc133-laboratory-host.cjs');
const control=(page,action)=>page.locator('[data-doc111-action="'+action+'"]').filter({visible:true}).first();
async function setup(page,outcome='success'){
 await page.evaluate(outcome=>{
  window.preparedState='active';window.preparedOutcome=outcome;window.preparedRevision=10;window.twoFiles=true;
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const r=JSON.parse(body).solicitud,op=this.operation;
   if(['ConsultarRecuperacionDocumentoV2','RecuperarDocumentoV2','ReanudarLote','AvanzarLote'].includes(op)){
    calls.push({operation:op,request:r});let d,code='OK',status=200;
    if(op==='ConsultarRecuperacionDocumentoV2')d={loteId:'76',raizId:'99',archivoId:'10213',intentoId:'20163',revisionLote:preparedRevision,revisionArchivo:preparedState==='active'?5:6,faseObservada:preparedState==='active'?'PREPARADO':'RESULTADO',creacionConfirmada:true,cierreDisponible:preparedState==='active',motivo:preparedState==='active'?'PREPARADO_CANDIDATO':'INTENTO_CERRADO'};
    if(op==='RecuperarDocumentoV2'){
     if(preparedOutcome==='reject'){status=409;code='CONFLICTO_REVISION';d=null;}
     else{preparedState='closed';preparedRevision++;code='EJECUCION_CERRADA_SIN_INVOCACION';d={loteId:'76',intentoId:'20163',fase:'ALMACENAR',estado:'RECHAZADO',codigo:code,resuelta:true,repeticion:false,cierreSinInvocacion:true,documentoConfirmado:false,expedienteId:'60',relacionNivelId:'70',gabineteId:'10',documentoId:null,inventarioId:null};}
    }
    if(op==='ReanudarLote'){preparedState='resumed';preparedRevision++;d={loteId:'76',revision:preparedRevision,detencionSolicitada:false,estado:'EN_CURSO'};}
    if(op==='AvanzarLote'){
     if(r.recursoId!=='10213'||r.fase!=='ALMACENAR')throw Error('Unexpected sibling or phase');
     preparedState='stored';preparedRevision++;d={loteId:'76',archivoId:'10213',raizId:'99',fase:'ALMACENAR',estado:'CONFIRMADO',codigo:'DOCUMENTO_CONFIRMADO',documentoId:'12900',inventarioId:'30000',gabineteId:'10'};
    }
    this.status=status;this.responseText=JSON.stringify({ok:status===200,codigo:code,mensaje:'Synthetic',incidencias:[],datos:d});
    queueMicrotask(()=>{if(op==='RecuperarDocumentoV2'&&preparedOutcome==='lost')this.onerror();else if(op==='RecuperarDocumentoV2'&&preparedOutcome==='hold')window.releasePrepared=()=>{if(this.onload)this.onload();};else if(this.onload)this.onload();});return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const callback=this.onload;this.onload=()=>{
     const envelope=JSON.parse(this.responseText),d=envelope.datos,active=preparedState==='active';
     if(op==='ConsultarLote')Object.assign(d,{estado:active?'EN_CURSO':preparedState==='closed'?'DETENIDO':preparedState==='stored'?'COMPLETADO':'EN_CURSO',revision:preparedRevision,totalRaices:1,totalArchivos:2,hayIntentosActivos:active,hayIncertidumbre:active,procesamientoIndependiente:true,escritorVivo:active,detencionSolicitada:['active','closed'].includes(preparedState),accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA',...(active?['CONSULTAR_RECUPERACION_DOCUMENTAL']:preparedState==='closed'?['REANUDAR_LOTE']:preparedState==='resumed'?['SOLICITAR_AVANCE']:[])]});
     else{
      d.revisionLectura=preparedRevision;
      if(r.tipo==='RAICES')d.elementos=[{recursoId:'99',nombre:'AGOSTO 2025',estado:active?'INCIERTO':'EXPEDIENTE_CONFIRMADO',expedienteId:'60',relacionNivelId:'70',tieneIntentoActivo:false,revision:3}];
      else d.elementos=[{recursoId:'10213',raizId:'99',idCliente:'a1',nombre:'225-documento.pdf',rutaRelativa:'AGOSTO 2025/225-documento.pdf',estadoRecepcion:'RECIBIDO',bytesPrevistos:'44886',bytesRecibidos:'44886',revision:active?5:6,estado:active?'EN_CURSO':preparedState==='stored'?'COMPLETADO':'NO_INICIADO',tieneIntentoActivo:active,intentoActivoId:active?'20163':null,valoresEfectivosFijados:true,documentoId:preparedState==='stored'?'12900':null},{recursoId:'10212',raizId:'99',idCliente:'a2',nombre:'anterior.pdf',estadoRecepcion:'RECIBIDO',estado:'COMPLETADO',revision:4,tieneIntentoActivo:false,documentoId:'11989',valoresEfectivosFijados:true}];
      d.totalOriginal=d.totalFiltrado=d.elementos.length;if(r.tipo==='ARCHIVOS')window.preparedListedFiles=structuredClone(d.elementos);
     }
     this.responseText=JSON.stringify(envelope);callback();
    };
   }
   send.call(this,body);
  };
 },outcome);
 await consult(page,'76');
}
const mutations=page=>page.evaluate(()=>calls.filter(c=>['RecuperarDocumentoV2','ReanudarLote','AvanzarLote','ConfirmarPlan','RECEPCION'].includes(c.operation)));
async function inspect(page){await control(page,'consultar-cierre-preparado').click();await control(page,'cerrar-preparado').waitFor();}
test('DOC133 UI: muestra guardado, consulta no muta y cancelar conserva intento',()=>fixture(async page=>{
 await setup(page);await page.locator('.doc120-block-diagnostic summary').click();
 assert.match(await page.locator('.doc120-block-diagnostic').textContent(),/Guardado del documento/);
 await inspect(page);assert.equal((await mutations(page)).length,0);
 await page.evaluate(()=>window.confirm=()=>false);await control(page,'cerrar-preparado').click();assert.equal((await mutations(page)).length,0);
}));
test('DOC133 UI: cerrar, reanudar y guardar sólo10213 son tres decisiones',()=>fixture(async page=>{
 await setup(page);await inspect(page);await control(page,'cerrar-preparado').click();await control(page,'reanudar-seleccion').waitFor();
 assert.deepEqual((await mutations(page)).map(c=>c.operation),['RecuperarDocumentoV2']);
 await control(page,'reanudar-seleccion').click();await control(page,'guardar-seleccion').waitFor();
 assert.deepEqual((await mutations(page)).map(c=>c.operation),['RecuperarDocumentoV2','ReanudarLote']);
 const rows=await page.evaluate(()=>preparedListedFiles),target={ArchivoId:'10213',RaizId:'99'};
 assert.equal(assertSelectedPending(rows,target).recursoId,'10213');
 for(const update of [{estado:'COMPLETADO'},{tieneIntentoActivo:true},{intentoActivoId:'20164'},{documentoId:'12900'},{raizId:'100'},{estado:undefined,estadoEfecto:'NO_INICIADO'}])assert.throws(()=>assertSelectedPending(rows.map(r=>r.recursoId==='10213'?{...r,...update}:r),target));
 await control(page,'guardar-seleccion').click();await page.waitForFunction(()=>preparedState==='stored');
 const effect=await mutations(page);assert.equal(effect.length,3);assert.equal(effect[2].operation,'AvanzarLote');assert.equal(effect[2].request.recursoId,'10213');
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='AvanzarLote'&&c.request.recursoId!=='10213').length),0);
}));
for(const outcome of ['reject','lost'])test('DOC133 UI: '+outcome+' detiene sin retry ni almacenamiento',()=>fixture(async page=>{
 await setup(page,outcome);await inspect(page);await control(page,'cerrar-preparado').click();await page.waitForFunction(()=>document.querySelector('.doc111-feedback')?.textContent.length>0);
 await page.waitForTimeout(100);const effects=await mutations(page);assert.equal(effects.length,1);assert.equal(effects[0].operation,'RecuperarDocumentoV2');
}));
test('DOC133 UI: respuesta pendiente bloquea un segundo cierre y no guarda',()=>fixture(async page=>{
 await setup(page,'hold');await inspect(page);await control(page,'cerrar-preparado').click();await page.waitForFunction(()=>typeof releasePrepared==='function');
 await page.evaluate(()=>document.querySelector('[data-doc111-action="cerrar-preparado"]')?.click());assert.equal((await mutations(page)).length,1);
 await page.evaluate(()=>releasePrepared());await control(page,'reanudar-seleccion').waitFor();assert.equal((await mutations(page)).length,1);
}));
test('DOC133 UI: consulta un cierre con respuesta perdida sin reenviar la recuperación',()=>fixture(async page=>{
 await setup(page,'lost');await inspect(page);await control(page,'cerrar-preparado').click();await page.waitForFunction(()=>document.querySelector('.doc111-feedback')?.textContent.length>0);
 await page.locator('.doc120-block-diagnostic summary').click();await control(page,'consultar-cierre-preparado').click();await control(page,'reanudar-seleccion').waitFor();
 assert.deepEqual((await mutations(page)).map(c=>c.operation),['RecuperarDocumentoV2']);
}));
test('DOC133 UI: acción de cierre por teclado y ventana móvil sin desbordamiento',()=>fixture(async page=>{
 await setup(page);await inspect(page);await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('.doc111-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
 await control(page,'cerrar-preparado').focus();await page.keyboard.press('Enter');await control(page,'reanudar-seleccion').waitFor();
 assert.equal((await mutations(page)).length,1);
}));
test('DOC133 E2E actor selects the visible action instead of the same action inside closed diagnostics',()=>fixture(async page=>{
 await setup(page);
 await control(page,'consultar-cierre-preparado').waitFor();
 const candidates=await page.locator('[data-doc111-action="consultar-cierre-preparado"]').evaluateAll(bs=>bs.map(b=>({visible:!!b.getClientRects().length,id:b.doc111Value?.id})));
 assert.ok(candidates.some(b=>!b.visible&&b.id==='10213'));assert.ok(candidates.some(b=>b.visible&&b.id==='10213'));
 const button=await locateUiControl(page,'consultar-cierre-preparado','10213');
 assert.equal(await button.isVisible(),true);
 await button.click({timeout:3000});
 await page.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarRecuperacionDocumentoV2'));
 assert.equal((await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarRecuperacionDocumentoV2'))).length,1);
}));
test('DOC133 reopened resumed lot exposes only the selected storage action without replaying closure or resume',()=>fixture(async page=>{
 await setup(page);await page.evaluate(()=>{preparedState='resumed';preparedRevision=12;});await consult(page,'76');
 const rows=await page.evaluate(()=>preparedListedFiles);assertSelectedPending(rows,{ArchivoId:'10213',RaizId:'99'});
 await (await locateUiControl(page,'ver-accion','10213')).click();
 const button=await locateUiControl(page,'fase','10213','ALMACENAR');assert.equal(await button.evaluate(b=>b.doc111Value.fase),'ALMACENAR');
 await button.click();await page.waitForFunction(()=>preparedState==='stored');
 assert.deepEqual((await mutations(page)).map(c=>[c.operation,c.request.recursoId]),[['AvanzarLote','10213']]);
}));
