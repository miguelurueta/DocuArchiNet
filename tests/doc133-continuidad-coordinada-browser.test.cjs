'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,click}=require('./support/doc120-coordinacion-browser.cjs');
const {consult}=require('./support/doc120-importacion-browser.cjs');
async function install(page,mode='normal',large=false){
 await page.evaluate(({mode,large})=>{
  document.getElementById('doc111-importacion').setAttribute('data-consulta-focal','2');
  window.globalContinuityMode=mode;window.rev=10;
  window.roots=[{recursoId:'99',idCliente:'r1',nombre:'AGOSTO',estado:'INCIERTO',revision:4,expedienteId:'717',relacionNivelId:'1141',tieneIntentoActivo:false,recepcionListaParaCrear:true}];
  const row=(id,state,documentId)=>({recursoId:id,idCliente:'a'+id,raizId:'99',nombre:id+'.pdf',rutaRelativa:'AGOSTO/'+id+'.pdf',estadoRecepcion:'RECIBIDO',bytesPrevistos:'5',bytesRecibidos:'5',ultimaModificacionLocal:'0',estado:state,revision:6,valoresEfectivosFijados:true,tieneIntentoActivo:state==='INCIERTO',intentoActivoId:state==='INCIERTO'?'19093':null,documentoId:documentId,gabineteId:documentId?'10':null});
  window.files=large?Array.from({length:994},(_,i)=>row(String(9594+i),i<619?'COMPLETADO':'NO_INICIADO',i<619?String(11000+i):null)):[row('10212','COMPLETADO','11989'),row('9678','INCIERTO','11455'),row('10213','NO_INICIADO',null),row('10214','NO_INICIADO',null)];
  if(mode==='closure-pending')files.forEach((f,i)=>Object.assign(f,{estado:'COMPLETADO',documentoId:String(11000+i),gabineteId:'10',tieneIntentoActivo:false,intentoActivoId:null}));
  const state=()=>({loteId:'76',nivelRef:'7',rutaCanonica:'PRUEBA-IMPORT',perfilId:'28',versionId:'43',estado:'PENDIENTE_VERIFICACION',revision:rev,totalRaices:1,totalArchivos:files.length,totalBytes:String(files.length*5),maximoTamanoPagina:25,procesamientoIndependiente:true,escritorVivo:false,modoIntegridad:'COMPLETO_OBLIGATORIO',ambitoIntegridad:'EXPEDIENTE',detencionSolicitada:false,hayIntentosActivos:files.some(f=>f.tieneIntentoActivo),hayIncertidumbre:true,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA','SOLICITAR_AVANCE','CONSULTAR_CONTINUIDAD_SEGURA']});
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){const request=JSON.parse(body).solicitud,op=this.operation;
   if(op==='AvanzarLote'&&globalContinuityMode==='unavailable'&&request.recursoId==='10213'){
    calls.push({operation:op,request});rev++;files.find(f=>f.recursoId==='10213').revision++;
    this.status=409;this.responseText=JSON.stringify({ok:false,codigo:'ARCHIVO_NO_DISPONIBLE',mensaje:'Synthetic',incidencias:[],datos:{loteId:'76',archivoId:'10213',raizId:'99',fase:'ALMACENAR',causa:'ORIGINAL_AUSENTE',certeza:'NO_INICIADO'}});queueMicrotask(()=>this.onload());return;
   }
   if(op==='ConsultarContinuidadSegura'||op==='ConsultarRecursoLote'){
    calls.push({operation:op,request});let data;const f=files.find(f=>f.recursoId===(request.archivoId||request.recursoId));
    if(op==='ConsultarContinuidadSegura'){
     const eligible=!(globalContinuityMode==='denied-first'&&f.recursoId==='10213');
     data={loteId:'76',revisionLote:rev,estado:'PENDIENTE_VERIFICACION',detencionSolicitada:false,pagina:1,tamanoPagina:25,hayMas:false,puedeContinuar:false,motivo:'LOTE_NO_PAUSADO',excluidos:files.filter(f=>f.estado==='INCIERTO').map(f=>f.recursoId),recursos:[{archivoId:f.recursoId,raizId:'99',revisionArchivo:f.revision+(globalContinuityMode==='stale'?1:0),revisionRaiz:roots[0].revision,elegible:eligible,motivo:eligible?null:'PROCEDENCIA_NO_ACREDITADA'}],observacion:'synthetic-only',caducaUtc:new Date(globalContinuityMode==='expired'?0:Date.now()+300000).toISOString()};
    }else data={loteId:'76',tipo:'ARCHIVOS',recurso:{...f},padre:{...roots[0]},estado:state(),versionLectura:2,huellaRecursos:null,progreso:null};
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:data});queueMicrotask(()=>this.onload());return;
   }
   if(op==='ConsultarLote'){const load=this.onload;this.onload=()=>{const r=JSON.parse(this.responseText);r.datos=state();this.responseText=JSON.stringify(r);load();};}
   send.call(this,body);
  };
 },{mode,large});await consult(page,'76');
}
const writes=p=>p.evaluate(()=>calls.filter(c=>c.operation==='AvanzarLote'));
test('DOC133 closure: 994 confirmed files and legacy uncertainty offer consultation without repeating storage or declaring completion',()=>fixture(async p=>{
 await install(p,'closure-pending',true);await click(p,'continuar-importacion');
 await p.getByRole('heading',{name:'Documentos guardados; cierre pendiente',exact:true}).waitFor();
 assert.match(await p.locator('.doc111-next').textContent(),/994 de 994 documentos guardados; cero archivos pendientes/);
 assert.equal(await p.locator('[data-doc111-action="continuar-importacion"]').filter({visible:true}).count(),0);
 assert.equal(await p.getByRole('heading',{name:'Importación completada',exact:true}).count(),0);
 assert.deepEqual(await writes(p),[]);
 await click(p,'consultar');
 assert.deepEqual(await writes(p),[]);
 assert.equal(await p.evaluate(()=>calls.some(c=>['ContinuarPendientesSeguros','ReconciliarIntento','CerrarLote'].includes(c.operation))),false);
 assert.deepEqual(await p.evaluate(()=>[roots[0].estado,rev,files.length]),['INCIERTO',10,994]);
}, {segmented:true}));
test('DOC133 global continuity: new capability precedes each phase and uncertain/confirmed siblings survive',()=>fixture(async p=>{
 await install(p);await click(p,'continuar-importacion');await p.waitForFunction(()=>files.filter(f=>f.estado==='COMPLETADO').length===3);await p.waitForFunction(()=>document.querySelector('.doc111-dialog').textContent.includes('Quedan archivos por revisar'));
 assert.deepEqual((await writes(p)).map(c=>[c.request.recursoId,c.request.fase]),[['10213','ALMACENAR'],['10214','ALMACENAR']]);
 const observed=await p.evaluate(()=>calls.filter(c=>['ConsultarContinuidadSegura','AvanzarLote'].includes(c.operation)).map(c=>[c.operation,c.request.archivoId||c.request.recursoId,c.request.revisionEsperada]));
 assert.deepEqual(observed,[['ConsultarContinuidadSegura','10213',10],['AvanzarLote','10213',6],['ConsultarContinuidadSegura','10214',11],['AvanzarLote','10214',6]]);
 assert.deepEqual(await p.evaluate(()=>files.slice(0,2).map(f=>[f.estado,f.documentoId,f.intentoActivoId])),[['COMPLETADO','11989',null],['INCIERTO','11455','19093']]);
}, {segmented:true}));
test('DOC133 global continuity: preparing indices invalidates the capability before storage of the same file',()=>fixture(async p=>{
 await install(p);await p.evaluate(()=>files.find(f=>f.recursoId==='10213').valoresEfectivosFijados=false);await click(p,'continuar-importacion');await p.waitForFunction(()=>files.filter(f=>f.estado==='COMPLETADO').length===3);await p.waitForFunction(()=>document.querySelector('.doc111-dialog').textContent.includes('Quedan archivos por revisar'));
 assert.deepEqual((await writes(p)).map(c=>[c.request.recursoId,c.request.fase,c.request.revisionEsperada]),[['10213','MATERIALIZAR_VALORES',6],['10213','ALMACENAR',7],['10214','ALMACENAR',6]]);
 assert.deepEqual(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarContinuidadSegura').map(c=>[c.request.archivoId,c.request.revisionEsperada])),[['10213',10],['10213',11],['10214',12]]);
}, {segmented:true}));
for(const mode of ['stale','expired'])test('DOC133 global continuity: '+mode+' capability stops before any effect',()=>fixture(async p=>{
 await install(p,mode);await click(p,'continuar-importacion');await p.waitForFunction(()=>calls.some(c=>c.operation==='ConsultarContinuidadSegura'));await p.waitForFunction(()=>!document.querySelector('.doc111-dialog').textContent.includes('Consultando las condiciones del lote'));
 assert.deepEqual(await writes(p),[]);assert.equal(await p.evaluate(()=>files.find(f=>f.recursoId==='10213').estado),'NO_INICIADO');
}, {segmented:true}));
test('DOC133 global continuity: an excluded candidate does not acquire the next file capability',()=>fixture(async p=>{
 await install(p,'denied-first');await click(p,'continuar-importacion');await p.waitForFunction(()=>files.find(f=>f.recursoId==='10214').estado==='COMPLETADO');await p.waitForFunction(()=>document.querySelector('.doc111-dialog').textContent.includes('Quedan archivos por revisar'));
 assert.deepEqual((await writes(p)).map(c=>c.request.recursoId),['10214']);assert.equal(await p.evaluate(()=>files.find(f=>f.recursoId==='10213').estado),'NO_INICIADO');
}, {segmented:true}));
test('DOC133 global continuity: lost storage acknowledgement reads the result without starting the next file',()=>fixture(async p=>{
 await install(p);await p.evaluate(()=>lostPhase='ALMACENAR');await click(p,'continuar-importacion');await p.waitForFunction(()=>{const effect=calls.findIndex(c=>c.operation==='AvanzarLote');return effect>=0&&calls.some((c,i)=>i>effect&&['ConsultarLote','ConsultarRecursoLote'].includes(c.operation));});
 await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,0)));
 assert.deepEqual((await writes(p)).map(c=>c.request.recursoId),['10213']);assert.equal(await p.evaluate(()=>files.find(f=>f.recursoId==='10214').estado),'NO_INICIADO');
}, {segmented:true}));
test('DOC133 global continuity: choosing other files after unavailable original requests the next independent capability',()=>fixture(async p=>{
 await install(p,'unavailable');await click(p,'continuar-importacion');await p.locator('[data-doc111-action="continuar-demas"]').waitFor();assert.deepEqual((await writes(p)).map(c=>c.request.recursoId),['10213']);
 await p.locator('[data-doc111-action="continuar-demas"]').click();await p.waitForFunction(()=>files.find(f=>f.recursoId==='10214').estado==='COMPLETADO');await p.waitForFunction(()=>document.querySelector('.doc111-dialog').textContent.includes('Importación en pausa'));
 assert.deepEqual((await writes(p)).map(c=>c.request.recursoId),['10213','10214']);assert.equal(await p.evaluate(()=>files.find(f=>f.recursoId==='10213').estado),'NO_INICIADO');
 assert.deepEqual(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarContinuidadSegura').map(c=>[c.request.archivoId,c.request.revisionEsperada])),[['10213',10],['10214',11]]);
}, {segmented:true}));
test('DOC133 global continuity: 994 received/619 completed finds 10213 beyond the visible page and pause preserves the acknowledgement',()=>fixture(async p=>{
 await install(p,'normal',true);await p.evaluate(()=>holdPhase='ALMACENAR');await click(p,'continuar-importacion');await p.waitForFunction(()=>typeof held==='function');
 assert.deepEqual((await writes(p)).map(c=>[c.request.recursoId,c.request.fase]),[['10213','ALMACENAR']]);await click(p,'pausar-importacion');await p.evaluate(()=>{held();held=null;});await p.waitForFunction(()=>document.querySelector('.doc111-dialog').textContent.includes('Importación en pausa'));
 assert.deepEqual(await p.evaluate(()=>[files.filter(f=>f.estado==='COMPLETADO').length,files.filter(f=>f.estado==='NO_INICIADO').length]),[620,374]);assert.equal((await writes(p)).length,1);
 assert.equal(await p.evaluate(()=>calls.some(c=>c.operation==='ConsultarRecursosLote'&&c.request.tipo==='ARCHIVOS'&&c.request.pagina===40)),true);
}, {segmented:true}));
