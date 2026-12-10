'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const control=(page,action)=>page.locator('[data-doc111-action="'+action+'"]').filter({visible:true}).first();
async function setup(page,longList=false){
 await page.evaluate(longList=>{
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const r=JSON.parse(body).solicitud,op=this.operation;
   if(op==='ReconciliarRecurso'){
    calls.push({operation:op,request:r});window.releaseReviewVerification=()=>{window.doc133Verified=!!window.doc133VerifyResolve;this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:{loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',documentoId:'90',inventarioId:'100',fase:'ALMACENAR',resuelta:window.doc133Verified,estado:window.doc133Verified?'CONFIRMADO':'INCIERTO'}});this.onload();};return;
   }
   if(op==='ConsultarRevisionDocumento'){
    calls.push({operation:op,request:r});queueMicrotask(()=>{
     this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:{loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',revisionLote:10,revisionRaiz:4,revisionArchivo:6,completa:true,coincide:!!window.doc133ReviewMatch,codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',capacidadMetadatos:true,motivoCapacidad:'CAPACIDAD_DOCUMENTAL_VERIFICADA',diferencias:window.doc133ReviewMatch?[]:[{clave:'nombre_indice',campo:'DOCUMENTO:INCORPORACION',actual:'aâb.pdf',esperado:'a—b.pdf'},{clave:'segundo_nombre',campo:'DOCUMENTO:NOMBRE_LISTADO',actual:'<img src=x onerror="window.reviewXss=true">',esperado:'a  b'},{clave:'nombre',campo:'DOCUMENTO:NOMBRE_TECNICO',actual:null,esperado:'a.pdf'}],observacion:'opaque-observation',caducaUtc:'2026-12-09T20:05:00.0000000Z'}});this.onload();
    });return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const callback=this.onload;this.onload=()=>{
     const e=JSON.parse(this.responseText),d=e.datos;
     if(op==='ConsultarLote'){Object.assign(d,{estado:'PENDIENTE_VERIFICACION',revision:10,detencionSolicitada:true,hayIncertidumbre:true,hayIntentosActivos:true});d.accionesPermitidas=['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA','SOLICITAR_VERIFICACION','CONSULTAR_REVISION_DOCUMENTAL'];}
     if(op==='ConsultarLote'&&window.doc133DenyVerification)d.accionesPermitidas=d.accionesPermitidas.filter(a=>a!=='SOLICITAR_VERIFICACION');
     else{d.revisionLectura=10;d.elementos=r.tipo==='RAICES'?[{recursoId:'99',nombre:'folder',estado:'INCIERTO',expedienteId:'60',relacionNivelId:'70',tieneIntentoActivo:false,revision:4}]:[{recursoId:'9678',raizId:'99',nombre:'a—b.pdf',rutaRelativa:'folder/a—b.pdf',estadoRecepcion:'RECIBIDO',estado:'INCIERTO',revision:6,tieneIntentoActivo:true,intentoActivoId:'19093',documentoId:'90',valoresEfectivosFijados:true}];d.totalOriginal=d.totalFiltrado=d.elementos.length;}
     if(window.doc133Verified){if(op==='ConsultarLote'){d.revision=11;d.hayIntentosActivos=false;}else{d.revisionLectura=11;if(r.tipo==='ARCHIVOS')Object.assign(d.elementos[0],{estado:'COMPLETADO',revision:7,tieneIntentoActivo:false,intentoActivoId:null});}}
     if(longList&&op==='ConsultarRecursosLote'&&r.tipo==='ARCHIVOS'){const target=d.elementos[0];d.elementos=Array.from({length:25},(_,i)=>i===10?target:{...target,recursoId:String(9700+i),nombre:'Documento completado '+i+'.pdf',estado:'COMPLETADO',tieneIntentoActivo:false,intentoActivoId:null});d.totalOriginal=d.totalFiltrado=994;}
     this.responseText=JSON.stringify(e);callback();
    };
   }
   send.call(this,body);
  };
 },longList);
 await consult(page,'76');
}
test('DOC133 browser: review preserves exact fields, escapes text and never mutates or enables repair',()=>fixture(async page=>{
 await setup(page);await control(page,'revisar-documento').click();const panel=page.locator('.doc133-document-review');await panel.waitFor();
 assert.equal(await panel.locator('tbody tr').count(),3);
 const text=await panel.textContent();assert.ok(text.includes('aâb.pdf')&&text.includes('a—b.pdf')&&text.includes('a  b')&&text.includes('NULL'));
 assert.ok(text.includes('Nombre del listado documental')&&text.includes('Nombre del archivo en el índice del expediente'));assert.equal(text.includes('nombre_indice'),false);
 assert.equal(await panel.locator('img').count(),0);assert.equal(await page.evaluate(()=>!!window.reviewXss),false);
 assert.deepEqual((await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarRevisionDocumento'))).map(c=>c.request),[{loteId:'76',intentoId:'19093',revisionEsperada:10}]);
 assert.equal(await panel.getByRole('button',{name:/Restaurar|Guardar/}).count(),0);
 await control(page,'cerrar-revision-documento').click();assert.equal(await panel.count(),0);
 assert.deepEqual(await page.evaluate(()=>calls.filter(c=>!['AbrirImportacion','ConsultarLote','ConsultarRecursosLote','ConsultarRevisionDocumento'].includes(c.operation))),[]);
}));

for(const resolve of [false,true])test('DOC133 matching review: visible verification sends one scoped request and observes '+(resolve?'confirmation':'uncertainty'),()=>fixture(async page=>{
 await page.setViewportSize({width:1108,height:844});await page.evaluate(resolve=>{window.doc133ReviewMatch=true;window.doc133VerifyResolve=resolve;},resolve);await setup(page,true);await control(page,'revisar-documento').click();
 const panel=page.locator('.doc133-document-review'),verify=panel.locator('[data-doc111-action="reconciliar"]');await verify.waitFor();
 assert.match(await panel.textContent(),/coinciden/);assert.equal(await panel.locator('[data-doc111-action="revisar-restauracion"]').count(),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ReconciliarRecurso').length),0);
 const visible=await verify.evaluate(b=>{const r=b.getBoundingClientRect(),v=document.querySelector('.doc111-scroll').getBoundingClientRect();return r.top>=v.top&&r.bottom<=v.bottom;});assert.equal(visible,true);
 await verify.click();await page.waitForFunction(()=>typeof releaseReviewVerification==='function');await page.evaluate(()=>document.querySelector('.doc133-document-review [data-doc111-action="reconciliar"]')?.click());
 const requests=await page.evaluate(()=>calls.filter(c=>c.operation==='ReconciliarRecurso'));assert.deepEqual(requests.map(c=>c.request),[{loteId:'76',revisionEsperada:10,intentoId:'19093'}]);
 assert.deepEqual(await page.evaluate(()=>calls.filter(c=>['AvanzarLote','RestaurarMetadatosDocumento','ReanudarLote'].includes(c.operation))),[]);
 await page.evaluate(()=>releaseReviewVerification());await page.waitForFunction(resolve=>document.querySelector('.doc111-dialog').textContent.includes(resolve?'Operación confirmada':'La verificación no pudo confirmar'),resolve);
 assert.equal(await page.locator('.doc133-document-review').count(),0);assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ReconciliarRecurso').length),1);
}));

test('DOC133 matching review: server permission remains required for the direct verification',()=>fixture(async page=>{
 await page.evaluate(()=>{window.doc133ReviewMatch=true;window.doc133DenyVerification=true;});await setup(page);await control(page,'revisar-documento').click();
 await page.locator('.doc133-document-review').waitFor();assert.equal(await page.locator('.doc133-document-review [data-doc111-action="reconciliar"]').count(),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ReconciliarRecurso').length),0);
}));
test('DOC133 review: a long list reveals and focuses the result at the recorded viewport',()=>fixture(async page=>{
 await page.setViewportSize({width:1112,height:848});await setup(page,true);
 await control(page,'revisar-documento').click();await page.locator('.doc133-document-review').waitFor();
 const result=await page.evaluate(()=>{const panel=document.querySelector('.doc133-document-review'),heading=panel.querySelector('h4'),button=panel.querySelector('[data-doc111-action="revisar-restauracion"]'),viewport=document.querySelector('.doc111-scroll').getBoundingClientRect(),h=heading.getBoundingClientRect(),b=button.getBoundingClientRect();return {focused:document.activeElement===heading,headingVisible:h.top>=viewport.top&&h.bottom<=viewport.bottom,buttonVisible:b.top>=viewport.top&&b.bottom<=viewport.bottom,beforeLists:!!(panel.compareDocumentPosition(document.querySelector('.resource-section'))&Node.DOCUMENT_POSITION_FOLLOWING)};});
 assert.deepEqual(result,{focused:true,headingVisible:true,buttonVisible:true,beforeLists:true});
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-doc111-action')),'revisar-restauracion');
 assert.equal((await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarRevisionDocumento'))).length,1);
}));
