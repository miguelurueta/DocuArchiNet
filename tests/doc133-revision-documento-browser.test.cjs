'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const control=(page,action)=>page.locator('[data-doc111-action="'+action+'"]').filter({visible:true}).first();
async function setup(page,longList=false){
 await page.evaluate(longList=>{
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){
   const r=JSON.parse(body).solicitud,op=this.operation;
   if(op==='ConsultarRevisionDocumento'){
    calls.push({operation:op,request:r});queueMicrotask(()=>{
     this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:{loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',revisionLote:10,revisionRaiz:4,revisionArchivo:6,completa:true,coincide:false,codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',capacidadMetadatos:true,motivoCapacidad:'CAPACIDAD_DOCUMENTAL_VERIFICADA',diferencias:[{clave:'nombre_indice',campo:'DOCUMENTO:INCORPORACION',actual:'aâb.pdf',esperado:'a—b.pdf'},{clave:'segundo_nombre',campo:'DOCUMENTO:NOMBRE_LISTADO',actual:'<img src=x onerror="window.reviewXss=true">',esperado:'a  b'},{clave:'nombre',campo:'DOCUMENTO:NOMBRE_TECNICO',actual:null,esperado:'a.pdf'}],observacion:'opaque-observation',caducaUtc:'2026-12-09T20:05:00.0000000Z'}});this.onload();
    });return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const callback=this.onload;this.onload=()=>{
     const e=JSON.parse(this.responseText),d=e.datos;
     if(op==='ConsultarLote'){Object.assign(d,{estado:'PENDIENTE_VERIFICACION',revision:10,detencionSolicitada:true,hayIncertidumbre:true,hayIntentosActivos:true});d.accionesPermitidas=['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA','SOLICITAR_VERIFICACION','CONSULTAR_REVISION_DOCUMENTAL'];}
     else{d.revisionLectura=10;d.elementos=r.tipo==='RAICES'?[{recursoId:'99',nombre:'folder',estado:'INCIERTO',expedienteId:'60',relacionNivelId:'70',tieneIntentoActivo:false,revision:4}]:[{recursoId:'9678',raizId:'99',nombre:'a—b.pdf',rutaRelativa:'folder/a—b.pdf',estadoRecepcion:'RECIBIDO',estado:'INCIERTO',revision:6,tieneIntentoActivo:true,intentoActivoId:'19093',documentoId:'90',valoresEfectivosFijados:true}];d.totalOriginal=d.totalFiltrado=d.elementos.length;}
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
test('DOC133 review: a long list reveals and focuses the result at the recorded viewport',()=>fixture(async page=>{
 await page.setViewportSize({width:1112,height:848});await setup(page,true);
 await control(page,'revisar-documento').click();await page.locator('.doc133-document-review').waitFor();
 const result=await page.evaluate(()=>{const panel=document.querySelector('.doc133-document-review'),heading=panel.querySelector('h4'),button=panel.querySelector('[data-doc111-action="revisar-restauracion"]'),viewport=document.querySelector('.doc111-scroll').getBoundingClientRect(),h=heading.getBoundingClientRect(),b=button.getBoundingClientRect();return {focused:document.activeElement===heading,headingVisible:h.top>=viewport.top&&h.bottom<=viewport.bottom,buttonVisible:b.top>=viewport.top&&b.bottom<=viewport.bottom,beforeLists:!!(panel.compareDocumentPosition(document.querySelector('.resource-section'))&Node.DOCUMENT_POSITION_FOLLOWING)};});
 assert.deepEqual(result,{focused:true,headingVisible:true,buttonVisible:true,beforeLists:true});
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-doc111-action')),'revisar-restauracion');
 assert.equal((await page.evaluate(()=>calls.filter(c=>c.operation==='ConsultarRevisionDocumento'))).length,1);
}));
