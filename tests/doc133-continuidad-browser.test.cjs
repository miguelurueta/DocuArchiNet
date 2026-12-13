'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const control=(p,a)=>p.locator('[data-doc111-action="'+a+'"]').filter({visible:true}).first();
async function setup(page,outcome='success',longList=false){
 await page.evaluate(({outcome,longList})=>{
  window.continuityRevision=10;window.continuityPaused=true;window.continuityStored=false;window.continuityHistory=null;window.continuityOutcome=outcome;
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const r=JSON.parse(body).solicitud,op=this.operation;
   if(['ConsultarContinuidadSegura','ContinuarPendientesSeguros','ConsultarResultadoContinuidad','AvanzarLote'].includes(op)){
    calls.push({operation:op,request:r});let d;
    if(op==='ConsultarContinuidadSegura')d={loteId:'76',revisionLote:continuityRevision,estado:'PENDIENTE_VERIFICACION',detencionSolicitada:continuityPaused,pagina:r.pagina,tamanoPagina:r.tamanoPagina,hayMas:false,puedeContinuar:continuityPaused,motivo:continuityPaused?null:'LOTE_SIN_PAUSA',excluidos:['9678'],recursos:[{archivoId:r.archivoId||'10213',raizId:'99',revisionArchivo:6,revisionRaiz:3,elegible:true,motivo:null}],observacion:'synthetic-continuity-observation',caducaUtc:new Date(Date.now()+300000).toISOString()};
    if(op==='ContinuarPendientesSeguros'){
     continuityPaused=false;continuityRevision++;d=continuityHistory={loteId:'76',claveOperacion:r.claveOperacion,revisionLote:continuityRevision,estado:'PENDIENTE_VERIFICACION',detencionSolicitada:false,repeticion:false};
    }
    if(op==='ConsultarResultadoContinuidad')d=continuityHistory?{...continuityHistory,repeticion:true}:null;
    if(op==='AvanzarLote'){
     if(continuityPaused||r.recursoId!=='10213'||r.fase!=='ALMACENAR'||continuityStored)throw Error('Unsafe or repeated storage');
     continuityStored=true;continuityRevision++;d={loteId:'76',archivoId:'10213',raizId:'99',fase:'ALMACENAR',estado:'CONFIRMADO',codigo:'DOCUMENTO_CONFIRMADO',documentoId:'12900',inventarioId:'30000',gabineteId:'10'};
    }
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:d});
    queueMicrotask(()=>{if(op==='ContinuarPendientesSeguros'&&continuityOutcome==='lost')this.onerror();else if(op==='ContinuarPendientesSeguros'&&continuityOutcome==='hold')window.releaseContinuity=()=>this.onload();else this.onload();});return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const callback=this.onload;this.onload=()=>{
     const envelope=JSON.parse(this.responseText),d=envelope.datos;
     if(op==='ConsultarLote')Object.assign(d,{estado:'PENDIENTE_VERIFICACION',revision:continuityRevision,totalRaices:1,totalArchivos:3,hayIntentosActivos:true,hayIncertidumbre:true,procesamientoIndependiente:true,escritorVivo:false,detencionSolicitada:continuityPaused,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','CONSULTAR_CONTINUIDAD_SEGURA','EXPORTAR_PAGINA',...(!continuityPaused&&continuityOutcome!=='no-storage'?['SOLICITAR_AVANCE']:[])]});
     else{
      d.revisionLectura=continuityRevision;
      if(r.tipo==='RAICES')d.elementos=[{recursoId:'99',nombre:'AGOSTO',estado:'INCIERTO',expedienteId:'60',relacionNivelId:'70',tieneIntentoActivo:false,revision:3}];
      else d.elementos=[{recursoId:'10213',raizId:'99',idCliente:'a1',nombre:'pendiente.pdf',estadoRecepcion:'RECIBIDO',estado:continuityStored?'COMPLETADO':'NO_INICIADO',revision:6,valoresEfectivosFijados:true,tieneIntentoActivo:false,documentoId:continuityStored?'12900':null},{recursoId:'9678',raizId:'99',idCliente:'a2',nombre:'incierto.pdf',estadoRecepcion:'RECIBIDO',estado:'INCIERTO',revision:9,tieneIntentoActivo:true,intentoActivoId:'19093',documentoId:'11455',valoresEfectivosFijados:true},{recursoId:'10212',raizId:'99',idCliente:'a3',nombre:'confirmado.pdf',estadoRecepcion:'RECIBIDO',estado:'COMPLETADO',revision:4,tieneIntentoActivo:false,documentoId:'11989',valoresEfectivosFijados:true}];
      d.totalOriginal=d.totalFiltrado=d.elementos.length;
     }
     if(longList){if(op==='ConsultarLote'){d.totalArchivos=994;}else if(r.tipo==='ARCHIVOS'){const [pending,uncertain,confirmed]=d.elementos;d.elementos=Array.from({length:25},(_,i)=>i===10?pending:i===11?uncertain:{...confirmed,recursoId:i===12?'10212':String(11000+i)});d.totalOriginal=d.totalFiltrado=994;d.puedeHaberMas=true;}}
     this.responseText=JSON.stringify(envelope);callback();
    };
   }
   send.call(this,body);
  };
 },{outcome,longList});
 await consult(page,'76');
}
const mutations=p=>p.evaluate(()=>calls.filter(c=>['ContinuarPendientesSeguros','AvanzarLote','ReanudarLote','RecuperarDocumentoV2'].includes(c.operation)));
async function feedback(p,text){await p.waitForFunction(t=>document.querySelector('.doc111-dialog')?.textContent.includes(t),text);}
async function review(p){await control(p,'revisar-continuidad').click();await control(p,'continuar-pendientes-seguros').waitFor();}
async function remount(p,installStorage=false){await p.evaluate(install=>{
 const old=document.getElementById('doc111-importacion');old.doc111Instancia.destruir();
 if(install){window.continuityStorage=new Map();Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem:k=>continuityStorage.get(k)||null,setItem:(k,v)=>continuityStorage.set(k,v),removeItem:k=>continuityStorage.delete(k)}});}
 const host=document.createElement('div');for(const a of old.attributes)host.setAttribute(a.name,a.value);host.setAttribute('data-recuperacion','e'.repeat(32));host.innerHTML='<button data-doc111-open>Importar carpetas</button><button data-doc111-resume>Consultar último lote</button><span data-doc111-status></span>';old.replaceWith(host);ImportacionCarpetas.montar(host);
 },installStorage);await p.locator('[data-doc111-open]').click();await p.getByLabel('Perfil publicado').waitFor();}
test('DOC133 continuity UI: read/cancel preserve pause and all three documents',()=>fixture(async p=>{
 await setup(p);await review(p);assert.equal((await mutations(p)).length,0);assert.match(await p.locator('.doc133-continuity').textContent(),/10213/);
 await p.evaluate(()=>window.confirm=()=>false);await control(p,'continuar-pendientes-seguros').click();assert.equal((await mutations(p)).length,0);assert.equal(await p.evaluate(()=>continuityPaused),true);
}));
test('DOC133 continuity UI: lifting pause retains uncertainty; only explicit pending storage is invoked once',()=>fixture(async p=>{
 await setup(p);await review(p);await control(p,'continuar-pendientes-seguros').click();await feedback(p,'Pausa levantada');
 assert.deepEqual((await mutations(p)).map(c=>c.operation),['ContinuarPendientesSeguros']);assert.equal(await p.evaluate(()=>continuityStored),false);
 await p.getByLabel('Ver acciones de archivo 10213',{exact:true}).filter({visible:true}).first().click();
 const store=p.locator('[data-doc111-action="fase"]').filter({visible:true});await store.filter({hasText:'Almacenar'}).first().click();await p.waitForFunction(()=>continuityStored);
 assert.deepEqual((await mutations(p)).map(c=>[c.operation,c.request.recursoId||null]),[['ContinuarPendientesSeguros',null],['AvanzarLote','10213']]);
 assert.match(await p.locator('.doc111-dialog').textContent(),/PENDIENTE_VERIFICACION/);
}));
test('DOC133 continuity UI: double click during acknowledgement cannot repeat control or store',()=>fixture(async p=>{
 await setup(p,'hold');await review(p);await control(p,'continuar-pendientes-seguros').click();await p.waitForFunction(()=>typeof releaseContinuity==='function');
 await p.evaluate(()=>document.querySelector('[data-doc111-action="continuar-pendientes-seguros"]')?.click());assert.equal((await mutations(p)).length,1);
 await p.evaluate(()=>releaseContinuity());await feedback(p,'Pausa levantada');assert.equal((await mutations(p)).length,1);
}));
test('DOC133 continuity UI: lost acknowledgement is queried; a new pause is never lifted by lookup',()=>fixture(async p=>{
 await setup(p,'lost');await review(p);await control(p,'continuar-pendientes-seguros').click();await control(p,'consultar-resultado-continuidad').waitFor();
 await p.evaluate(()=>{continuityPaused=true;continuityRevision++;});await control(p,'consultar-resultado-continuidad').click();await feedback(p,'Resultado de continuidad recuperado');
 assert.equal(await p.evaluate(()=>continuityPaused),true);assert.equal((await mutations(p)).length,1);assert.equal(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarResultadoContinuidad').length),1);
}));
test('DOC133 continuity UI: remount restores only opaque operation reference and never resubmits control',()=>fixture(async p=>{
 await remount(p,true);await setup(p,'lost');await review(p);await control(p,'continuar-pendientes-seguros').click();await control(p,'consultar-resultado-continuidad').waitFor();
 const stored=await p.evaluate(()=>JSON.parse(continuityStorage.get('DOC133_CONT_'+'e'.repeat(32))));assert.deepEqual(Object.keys(stored).sort(),['claveOperacion','loteId']);assert.match(stored.claveOperacion,/^[a-f0-9]{32}$/);assert.equal(stored.loteId,'76');
 await remount(p);await consult(p,'76');await control(p,'consultar-resultado-continuidad').waitFor();assert.equal((await mutations(p)).length,1);
 await control(p,'consultar-resultado-continuidad').click();await feedback(p,'Resultado de continuidad recuperado');assert.equal((await mutations(p)).length,1);assert.equal(await p.evaluate(()=>continuityStorage.has('DOC133_CONT_'+'e'.repeat(32))),false);
}));
test('DOC133 continuity UI: reopened pending requires its own fresh capability before offering storage',()=>fixture(async p=>{
 await setup(p);await p.evaluate(()=>{continuityPaused=false;continuityRevision++;});await consult(p,'76');await p.getByLabel('Ver acciones de archivo 10213',{exact:true}).filter({visible:true}).first().click();
 assert.equal(await p.locator('[data-doc111-action="fase"]').filter({visible:true}).count(),0);await control(p,'revisar-continuidad').click();await p.locator('.doc133-continuity').waitFor();
 assert.equal(await p.locator('.doc133-continuity [data-doc111-action="fase"]').filter({hasText:'Almacenar'}).count(),1);assert.equal((await mutations(p)).length,0);
}));

test('DOC133 continuity UI: the selected panel cannot offer storage without the current server action',()=>fixture(async p=>{
 await setup(p,'no-storage');await p.evaluate(()=>{continuityPaused=false;continuityRevision++;});await consult(p,'76');
 await p.locator('[data-doc111-action="revisar-continuidad"]').filter({visible:true}).filter({hasText:'10213'}).first().click();await p.locator('.doc133-continuity').waitFor();
 assert.equal(await p.locator('.doc133-continuity [data-doc111-action="fase"]').count(),0);assert.deepEqual(await mutations(p),[]);
}));

test('DOC133 continuity UI: selected result stays visible above long lists and storage remains explicit',()=>fixture(async p=>{
 await p.setViewportSize({width:1106,height:842});await setup(p,'success',true);
 await p.getByLabel('Ver acciones de archivo 10213',{exact:true}).filter({visible:true}).first().scrollIntoViewIfNeeded();
 const selected=p.locator('[data-doc111-action="revisar-continuidad"]').filter({visible:true}).filter({hasText:'10213'}).first();await selected.click();
 const panel=p.locator('.doc133-continuity');await panel.waitFor();
 const placement=()=>p.evaluate(()=>{const panel=document.querySelector('.doc133-continuity'),heading=panel.querySelector('h4'),action=panel.querySelector('button:not(:disabled)'),viewport=document.querySelector('.doc111-scroll').getBoundingClientRect(),h=heading.getBoundingClientRect(),a=action.getBoundingClientRect();return {focused:document.activeElement===heading,headingVisible:h.top>=viewport.top&&h.bottom<=viewport.bottom,actionVisible:a.top>=viewport.top&&a.bottom<=viewport.bottom,beforeLists:!!(panel.compareDocumentPosition(document.querySelector('.resource-section'))&Node.DOCUMENT_POSITION_FOLLOWING)};});
 assert.deepEqual(await placement(),{focused:true,headingVisible:true,actionVisible:true,beforeLists:true});assert.match(await panel.textContent(),/10213/);
 const query=await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarContinuidadSegura').at(-1).request);assert.equal(query.archivoId,'10213');assert.equal(query.pagina,1);assert.deepEqual(await mutations(p),[]);
 await panel.locator('[data-doc111-action="continuar-pendientes-seguros"]').click();await feedback(p,'Pausa levantada');
 assert.deepEqual(await placement(),{focused:true,headingVisible:true,actionVisible:true,beforeLists:true});assert.equal(await p.evaluate(()=>continuityStored),false);
 const store=panel.locator('[data-doc111-action="fase"]');await store.waitFor();await store.click();await p.waitForFunction(()=>continuityStored);
 assert.deepEqual((await mutations(p)).map(c=>[c.operation,c.request.recursoId||null]),[['ContinuarPendientesSeguros',null],['AvanzarLote','10213']]);
 assert.equal(await panel.count(),0);assert.match(await p.locator('.doc111-dialog').textContent(),/PENDIENTE_VERIFICACION/);
}));
