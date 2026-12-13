'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,click}=require('./support/doc120-coordinacion-browser.cjs');
const {consult}=require('./support/doc120-importacion-browser.cjs');
async function install(p,mode='success'){
 await p.evaluate(mode=>{
  window.closureMode=mode;window.rev=10;window.closureConfirmed=false;window.closureHistory=null;window.confirmations=[];
  window.confirm=text=>{confirmations.push(text);return closureMode!=='cancel';};
  window.roots=[{recursoId:'99',idCliente:'r1',nombre:'AGOSTO',estado:'INCIERTO',revision:4,expedienteId:'717',relacionNivelId:'1141',tieneIntentoActivo:false,recepcionListaParaCrear:true}];
  window.files=Array.from({length:994},(_,i)=>({recursoId:String(9594+i),idCliente:'a'+i,raizId:'99',nombre:i+'.pdf',rutaRelativa:'AGOSTO/'+i+'.pdf',estadoRecepcion:'RECIBIDO',bytesPrevistos:'5',bytesRecibidos:'5',ultimaModificacionLocal:'0',estado:'COMPLETADO',revision:6,valoresEfectivosFijados:true,tieneIntentoActivo:false,intentoActivoId:null,documentoId:String(11000+i),gabineteId:'10'}));
  window.doc120ExtraReply=(op,r)=>{
   if(op==='ConsultarLote'){if(window.closureFailRead){window.closureFailRead=false;return Promise.reject({status:503,codigo:'CAPACIDAD_NO_DISPONIBLE'});}const s=doc120State(r.loteId);return {...s,estado:closureConfirmed?'COMPLETADO':'PENDIENTE_VERIFICACION',revision:rev,hayIncertidumbre:!closureConfirmed,accionesPermitidas:closureConfirmed?s.accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA',...(closureMode==='no-permission'?[]:['VERIFICAR_CERRAR_LOTE'])]};}
   if(op==='ConsultarResultadoCierreLote')return closureHistory?{...closureHistory,repeticion:true}:null;
   if(op==='VerificarCerrarLote'){
    const finish=()=>{
     if(closureMode==='timeout')return {loteId:'76',claveOperacion:r.claveOperacion,revisionLote:rev,estado:'PENDIENTE_VERIFICACION',cerrado:false,repeticion:false,archivosVerificados:305,totalArchivos:994,codigo:'CIERRE_TIEMPO_AGOTADO',raizId:'99',archivoId:'9900'};
     if(closureMode==='denied')return {loteId:'76',claveOperacion:r.claveOperacion,revisionLote:rev,estado:'PENDIENTE_VERIFICACION',cerrado:false,repeticion:false,archivosVerificados:619,totalArchivos:994,codigo:'ORIGINAL_DOCUMENTAL_NO_COINCIDE',raizId:'99',archivoId:'10213'};
     closureConfirmed=true;rev++;roots[0].estado='COMPLETADA';roots[0].revision++;
     if(closureMode==='read-after')window.closureFailRead=true;
     closureHistory={loteId:'76',claveOperacion:r.claveOperacion,revisionLote:rev,estado:'COMPLETADO',cerrado:true,repeticion:false,archivosVerificados:994,totalArchivos:994,codigo:'LOTE_CERRADO_VERIFICADO',raizId:null,archivoId:null};
     return closureMode==='malformed'?{...closureHistory,totalArchivos:993}:closureHistory;
    };
    return closureMode==='hold'?new Promise(resolve=>window.releaseClosure=()=>resolve(finish())):finish();
   }
  };
  if(mode==='lost'){
   const send=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(body){if(this.operation==='VerificarCerrarLote'){this.onload=()=>this.onerror();}return send.call(this,body);};
  }
 },mode);await consult(p,'76');
}
const effects=p=>p.evaluate(()=>calls.filter(c=>['VerificarCerrarLote','AvanzarLote','RECEPCION'].includes(c.operation)));
test('DOC133 lot closure: explicit confirmation closes 994 files only from the server acknowledgement',()=>fixture(async p=>{
 await install(p);await click(p,'verificar-cerrar-lote');await p.getByRole('heading',{name:'Importación completada',exact:true}).waitFor();
 assert.deepEqual((await effects(p)).map(c=>c.operation),['VerificarCerrarLote']);
 assert.deepEqual(await p.evaluate(()=>[closureConfirmed,rev,roots[0].estado,files.filter(f=>f.estado==='COMPLETADO').length]),[true,11,'COMPLETADA',994]);
 assert.match(await p.evaluate(()=>confirmations[0]),/994 documentos.*lote 76/);
 assert.equal(await p.evaluate(()=>document.getElementById('doc111-importacion').doc133CierrePendiente),null);
}, {segmented:true}));
test('DOC133 lot closure: a failed PDF identifies its file and leaves the lot pending',()=>fixture(async p=>{
 await install(p,'denied');await click(p,'verificar-cerrar-lote');await p.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('archivo 10213'));
 assert.match(await p.locator('.doc111-notice').textContent(),/ORIGINAL_DOCUMENTAL_NO_COINCIDE.*619 de 994/);
 assert.deepEqual(await p.evaluate(()=>[closureConfirmed,rev,roots[0].estado]),[false,10,'INCIERTO']);assert.equal((await effects(p)).length,1);
}, {segmented:true}));
test('DOC133 lot closure: lost acknowledgement requires a result query and never repeats the closure',()=>fixture(async p=>{
 await install(p,'lost');await click(p,'verificar-cerrar-lote');await p.locator('[data-doc111-action="consultar-resultado-cierre-lote"]').filter({visible:true}).first().waitFor();
 assert.equal(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarResultadoCierreLote').length),0);
 await click(p,'consultar-resultado-cierre-lote');await p.getByRole('heading',{name:'Importación completada',exact:true}).waitFor();assert.equal((await effects(p)).length,1);
 assert.equal(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarResultadoCierreLote').length),1);
}, {segmented:true}));
test('DOC133 lot closure: an in-flight request disables another close and does not report completion early',()=>fixture(async p=>{
 await install(p,'hold');await click(p,'verificar-cerrar-lote');await p.waitForFunction(()=>typeof releaseClosure==='function');
 assert.equal(await p.getByRole('heading',{name:'Importación completada',exact:true}).count(),0);
 assert.equal(await p.locator('[data-doc111-action="verificar-cerrar-lote"]').filter({visible:true}).first().isEnabled(),false);
 await p.evaluate(()=>releaseClosure());await p.getByRole('heading',{name:'Importación completada',exact:true}).waitFor();assert.equal((await effects(p)).length,1);
}, {segmented:true}));
test('DOC133 lot closure: cancelling confirmation sends no command',()=>fixture(async p=>{
 await install(p,'cancel');await click(p,'verificar-cerrar-lote');assert.deepEqual(await effects(p),[]);
}, {segmented:true}));
test('DOC133 lot closure: contradictory counts are an uncertain response, never an accepted closure',()=>fixture(async p=>{
 await install(p,'malformed');await click(p,'verificar-cerrar-lote');await p.locator('[data-doc111-action="consultar-resultado-cierre-lote"]').filter({visible:true}).first().waitFor();
 assert.equal(await p.getByRole('heading',{name:'Importación completada',exact:true}).count(),0);assert.equal((await effects(p)).length,1);
 await click(p,'consultar-resultado-cierre-lote');await p.getByRole('heading',{name:'Importación completada',exact:true}).waitFor();assert.equal((await effects(p)).length,1);
}, {segmented:true}));
test('DOC133 lot closure: no action is offered without the server capability',()=>fixture(async p=>{
 await install(p,'no-permission');assert.equal(await p.locator('[data-doc111-action="verificar-cerrar-lote"]').count(),0);assert.deepEqual(await effects(p),[]);
}, {segmented:true}));
test('DOC133 lot closure: timeout after 305 checks is a global limit and preserves completed documents',()=>fixture(async p=>{
 await install(p,'timeout');await click(p,'verificar-cerrar-lote');await p.waitForFunction(()=>document.querySelector('.doc111-notice').textContent.includes('tiempo máximo'));
 assert.match(await p.locator('.doc111-notice').textContent(),/305 de 994.*Última referencia en revisión: carpeta 99 · archivo 9900/);
 assert.equal((await p.locator('.doc111-notice').textContent()).includes('Revisa el recurso indicado'),false);assert.equal((await effects(p)).length,1);
 assert.deepEqual(await p.evaluate(()=>[closureConfirmed,rev,files.filter(f=>f.estado==='COMPLETADO').length]),[false,10,994]);
}, {segmented:true}));
test('DOC133 lot closure: failed consultation after a positive acknowledgement preserves its result reference',()=>fixture(async p=>{
 await install(p,'read-after');await click(p,'verificar-cerrar-lote');await p.locator('[data-doc111-action="consultar-resultado-cierre-lote"]').filter({visible:true}).first().waitFor();
 const saved=await p.evaluate(()=>{const key=Object.keys(sessionStorage).find(k=>k.startsWith('DOC133_CIERRE_'));return key&&JSON.parse(sessionStorage.getItem(key));});assert.deepEqual(Object.keys(saved).sort(),['claveOperacion','loteId']);assert.equal(saved.loteId,'76');
 await click(p,'consultar-resultado-cierre-lote');await p.getByRole('heading',{name:'Importación completada',exact:true}).waitFor();assert.equal((await effects(p)).length,1);
}, {segmented:true}));
