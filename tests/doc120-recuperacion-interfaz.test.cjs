'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const core=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetas.js');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const out=path.resolve(__dirname,'../.tmp/importacion-recuperacion-ui');fs.mkdirSync(out,{recursive:true});

function recoveryModel(){return {loteId:'62',estado:{loteId:'62',estado:'EN_CURSO',revision:8,hayIntentosActivos:true,hayIncertidumbre:false,detencionSolicitada:false,accionesPermitidas:['SOLICITAR_CIERRE_SIN_INICIO']},raices:{loteId:'62',tipo:'RAICES',revisionLectura:8,elementos:[{recursoId:'52',estado:'EXPEDIENTE_CONFIRMADO',expedienteId:'704',relacionNivelId:'1128',tieneIntentoActivo:false}]},resultados:{loteId:'62',tipo:'ARCHIVOS',revisionLectura:8,elementos:[{recursoId:'3113',raizId:'52',revision:5,estado:'EN_CURSO',estadoRecepcion:'RECIBIDO',valoresEfectivosFijados:true,tieneIntentoActivo:true,intentoActivoId:'6161'}]}};}
test('Recuperación exige permiso, lecturas coherentes y archivo recibido sin documento confirmado',()=>{
 const initial=recoveryModel();assert.deepEqual(core.accionesRecurso(initial,initial.resultados.elementos[0],false),['CERRAR_RESERVA']);assert.equal(core.bloqueoFlujo(initial).recuperable,true);
 const changes=[m=>m.estado.accionesPermitidas=[],m=>m.estado.loteId='61',m=>m.estado.estado='DETENIDO',m=>m.estado.detencionSolicitada=true,m=>m.estado.hayIncertidumbre=true,m=>m.estado.revision=0,m=>m.resultados.revisionLectura=7,m=>m.raices.revisionLectura=7,m=>m.mutacionIncierta=true,m=>m.busy=true,m=>m.resultados.elementos[0].estado='COMPLETADO',m=>m.resultados.elementos[0].estadoRecepcion='PENDIENTE',m=>m.resultados.elementos[0].valoresEfectivosFijados=false,m=>m.resultados.elementos[0].tieneIntentoActivo=false,m=>m.resultados.elementos[0].documentoId='5003',m=>m.resultados.elementos[0].intentoActivoId='4294967296',m=>m.resultados.elementos[0].intentoActivoId='06161',m=>m.raices.elementos[0].tieneIntentoActivo=true,m=>m.raices.elementos[0].estado='CREANDO',m=>m.raices.elementos[0].expedienteId=null];
 for(const change of changes){const m=recoveryModel();change(m);assert.deepEqual(core.accionesRecurso(m,m.resultados.elementos[0],false),[]);}
});

async function installRecovery(page,outcome='success'){
 await page.evaluate(outcome=>{
  window.recoveryState='active';window.recoveryOutcome=outcome;window.twoFiles=true;window.failRecoveryRead=outcome==='readfail';
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const request=JSON.parse(body).solicitud,op=this.operation;
   if(op==='CerrarReservaSinInicio'||op==='AvanzarLote'){
    calls.push({operation:op,request});
    if(op==='CerrarReservaSinInicio'&&window.recoveryOutcome==='reject'){
     this.status=409;this.responseText=JSON.stringify({ok:false,codigo:'RESERVA_NO_DISPONIBLE',mensaje:'PRIVATE_SERVER_MESSAGE',incidencias:[],operacionId:'c'.repeat(32),datos:{intentoId:'6161'}});queueMicrotask(()=>this.onload());return;
    }
    window.recoveryState=op==='CerrarReservaSinInicio'?'ready':'done';
    if(op==='CerrarReservaSinInicio'&&window.recoveryOutcome==='lost'){queueMicrotask(()=>this.onerror());return;}
    const result=op==='CerrarReservaSinInicio'?{loteId:'62',intentoId:'6161',raizId:'52',archivoId:'3113',fase:'ALMACENAR',codigo:'RESERVA_CERRADA_SIN_INICIO',estado:'CONFIRMADO',resuelta:true}:{loteId:'62',archivoId:'3113',raizId:'52',fase:'ALMACENAR',estado:'CONFIRMADO',documentoId:'5003',inventarioId:'26401'};
    if(op==='CerrarReservaSinInicio'&&window.recoveryOutcome==='malformed')result.archivoId='3114';
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Sintético',incidencias:[],datos:result});queueMicrotask(()=>this.onload());return;
   }
   if(op==='ConsultarLote'&&window.recoveryState==='ready'&&window.failRecoveryRead){
    window.failRecoveryRead=false;calls.push({operation:op,request});this.status=503;this.responseText='unavailable';queueMicrotask(()=>this.onload());return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const callback=this.onload;this.onload=()=>{
     const envelope=JSON.parse(this.responseText),data=envelope.datos,state=window.recoveryState,revision=state==='active'?8:state==='ready'?9:10;
     if(op==='ConsultarLote')Object.assign(data,{estado:'EN_CURSO',revision,hayIntentosActivos:state==='active',hayIncertidumbre:false,detencionSolicitada:false,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA',state==='active'?'SOLICITAR_CIERRE_SIN_INICIO':'SOLICITAR_AVANCE']});
     else{
      data.revisionLectura=revision;
      if(request.tipo==='RAICES')data.elementos.forEach(r=>Object.assign(r,{estado:'EXPEDIENTE_CONFIRMADO',expedienteId:'704',relacionNivelId:'1128',revision:3}));
      else data.elementos.forEach((f,i)=>Object.assign(f,i===0?{recursoId:'3113',revision:revision-3,estado:state==='active'?'EN_CURSO':state==='ready'?'NO_INICIADO':'COMPLETADO',estadoRecepcion:'RECIBIDO',valoresEfectivosFijados:true,tieneIntentoActivo:state==='active',intentoActivoId:state==='active'?'6161':null,documentoId:state==='done'?'5003':null}:{recursoId:'3114',estado:'NO_INICIADO',estadoRecepcion:'PENDIENTE',valoresEfectivosFijados:false}));
     }
     this.responseText=JSON.stringify(envelope);callback();
    };
   }
   send.call(this,body);
  };
 },outcome);
 await consult(page,'62');
}
const mutations=page=>page.evaluate(()=>calls.filter(c=>['CerrarReservaSinInicio','AvanzarLote'].includes(c.operation)));
const recover=page=>page.getByRole('button',{name:'Recuperar archivo 3113',exact:true});
const retry=page=>page.getByRole('button',{name:'Reintentar guardado 3113',exact:true});
const idle=page=>page.waitForFunction(()=>!document.querySelector('[data-doc111-action="consultar"]').disabled);

test('Recuperar y reintentar son dos decisiones; solo se guarda el archivo elegido',()=>fixture(async page=>{
 await installRecovery(page);await recover(page).waitFor();assert.equal((await mutations(page)).length,0);
 await page.screenshot({path:path.join(out,'recuperar-1280.png')});
 await recover(page).click();await retry(page).waitFor();await idle(page);
 assert.deepEqual(await mutations(page),[{operation:'CerrarReservaSinInicio',request:{loteId:'62',revisionEsperada:8,intentoId:'6161'}}]);
 assert.match(await page.locator('.doc111-next').textContent(),/Reserva liberada; puedes volver a guardar/);
 assert.match(await page.locator('.doc111-next').textContent(),/todavía no se ha almacenado/);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:path.join(out,'reintentar-390.png')});
 await retry(page).click();await page.getByRole('heading',{name:'El documento está guardado',exact:true}).waitFor();
 const effects=await mutations(page);assert.equal(effects.length,2);assert.equal(effects[1].request.recursoId,'3113');assert.equal(effects[1].request.fase,'ALMACENAR');assert.equal(effects[1].request.revisionEsperada,6);
 assert.equal(await page.locator('[data-doc111-action="cerrar-reserva"]').count(),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='AvanzarLote'&&c.request.recursoId==='3114').length),0);
}));
test('Cancelar la recuperación conserva el bloqueo y no envía una operación',()=>fixture(async page=>{
 await installRecovery(page);await page.evaluate(()=>window.confirm=()=>false);await recover(page).click();assert.equal((await mutations(page)).length,0);await recover(page).waitFor();
}));
test('Rechazo 409 muestra el resultado público y se detiene sin retry ni guardado',()=>fixture(async page=>{
 await installRecovery(page,'reject');await recover(page).click();await idle(page);
 await page.getByRole('button',{name:'Revisar bloqueo',exact:true}).click();const diagnostic=page.locator('.doc120-block-diagnostic');
 assert.match(await diagnostic.textContent(),/RESERVA_NO_DISPONIBLE/);assert.match(await diagnostic.textContent(),/Respuesta HTTP: 409/);assert.match(await diagnostic.textContent(),/Recuperación del archivo/);assert.doesNotMatch(await page.locator('body').textContent(),/PRIVATE_SERVER_MESSAGE/);
 assert.equal((await mutations(page)).length,1);assert.equal(await retry(page).count(),0);
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();await recover(page).waitFor();assert.equal((await mutations(page)).length,1);
}));
for(const outcome of ['lost','malformed'])test(`Respuesta ${outcome}: exige consultar y no reenvía el cierre ni almacena`,()=>fixture(async page=>{
 await installRecovery(page,outcome);await recover(page).click();await idle(page);
 assert.equal((await mutations(page)).length,1);assert.equal(await retry(page).count(),0);assert.equal(await page.locator('[data-doc111-action="fase"]').count(),0);
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();await page.getByRole('button',{name:'Almacenar archivo 3113',exact:true}).waitFor();
 assert.equal((await mutations(page)).length,1);
}));
test('Cierre confirmado y consulta fallida: conserva confirmación y espera otra consulta antes del guardado',()=>fixture(async page=>{
 await installRecovery(page,'readfail');await recover(page).click();await idle(page);
 assert.equal((await mutations(page)).length,1);assert.equal(await retry(page).count(),0);assert.equal(await page.locator('[data-doc111-action="fase"]').count(),0);
 await page.getByRole('button',{name:'Actualizar estado',exact:true}).click();await retry(page).waitFor();assert.equal((await mutations(page)).length,1);
}));
