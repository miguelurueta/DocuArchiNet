'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,consult}=require('./support/doc120-importacion-browser.cjs');
const control=(p,a)=>p.locator('[data-doc111-action="'+a+'"]').filter({visible:true}).first();
const effects=p=>p.evaluate(()=>calls.filter(c=>['RestaurarMetadatosDocumento','AvanzarLote','ReanudarLote','ReconciliarRecurso'].includes(c.operation)));
async function setup(p,outcome='success',longList=false){
 await p.evaluate(({outcome,longList})=>{
  window.restorationMode=outcome;window.restorationStored=false;window.restorationRevision=10;window.restorationHistory=null;
  const send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(body){const r=JSON.parse(body).solicitud,op=this.operation;
   if(['ConsultarRevisionDocumento','ConsultarRestauracionDocumento','RestaurarMetadatosDocumento','ConsultarResultadoRestauracion'].includes(op)){
    calls.push({operation:op,request:r});let d;const diff=[{clave:'nombre_indice',campo:'DOCUMENTO:INCORPORACION',actual:'<img src=x onerror="window.restorationXss=true">â.pdf',esperado:'a—b.pdf'}];
    if(op==='ConsultarRestauracionDocumento'&&['conflict','diary'].includes(restorationMode)){this.status=409;this.responseText=JSON.stringify({ok:false,codigo:restorationMode==='conflict'?'CONFLICTO_REVISION':'RETORNO_DIARIO_NO_ACREDITADO',mensaje:'Raw server message must not be rendered',incidencias:[],datos:null});queueMicrotask(()=>this.onload());return;}
    if(op==='ConsultarRevisionDocumento')d={loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',revisionLote:restorationRevision,revisionRaiz:4,revisionArchivo:6,completa:true,coincide:false,codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',capacidadMetadatos:true,motivoCapacidad:'CAPACIDAD_DOCUMENTAL_VERIFICADA',diferencias:diff,observacion:'opaque-review',caducaUtc:new Date(Date.now()+300000).toISOString()};
    if(op==='ConsultarRestauracionDocumento')d={loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',documentoId:'90',inventarioId:'100',revisionLote:restorationRevision,revisionArchivo:6,puedeRestaurar:restorationMode!=='unavailable',motivo:restorationMode==='unavailable'?'ORIGINAL_DOCUMENTAL_NO_ACREDITADO':null,diferencias:diff,observacion:restorationMode==='unavailable'?null:'opaque-restoration',caducaUtc:restorationMode==='unavailable'?null:new Date(restorationMode==='expired'?0:Date.now()+300000).toISOString()};
    if(op==='RestaurarMetadatosDocumento'){
     if(restorationStored)throw Error('Repeated restoration');restorationStored=true;restorationRevision++;
     d=restorationHistory={loteId:'76',archivoId:'9678',intentoId:'19093',documentoId:'90',inventarioId:'100',revisionLote:restorationRevision,revisionArchivo:7,claveOperacion:r.claveOperacion,repeticion:false,verificado:true};
    }
    if(op==='ConsultarResultadoRestauracion')d=restorationHistory?{...restorationHistory,repeticion:true}:null;
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'Synthetic',incidencias:[],datos:d});
    queueMicrotask(()=>{if(op==='RestaurarMetadatosDocumento'&&restorationMode==='lost')this.onerror();else if(op==='RestaurarMetadatosDocumento'&&restorationMode==='hold')window.releaseRestoration=()=>this.onload();else this.onload();});return;
   }
   if(op==='ConsultarLote'||op==='ConsultarRecursosLote'){
    const callback=this.onload;this.onload=()=>{const e=JSON.parse(this.responseText),d=e.datos;
     if(op==='ConsultarLote')Object.assign(d,{estado:'PENDIENTE_VERIFICACION',revision:restorationRevision,totalRaices:1,totalArchivos:2,detencionSolicitada:true,hayIncertidumbre:true,hayIntentosActivos:!restorationStored,procesamientoIndependiente:true,escritorVivo:false,accionesPermitidas:['CONSULTAR','CONSULTAR_RAICES','EXPORTAR_PAGINA','CONSULTAR_REVISION_DOCUMENTAL']});
     else{d.revisionLectura=restorationRevision;d.elementos=r.tipo==='RAICES'?[{recursoId:'99',nombre:'folder',estado:'INCIERTO',expedienteId:'60',relacionNivelId:'70',tieneIntentoActivo:false,revision:4}]:[{recursoId:'9678',raizId:'99',nombre:'a—b.pdf',estadoRecepcion:'RECIBIDO',estado:restorationStored?'COMPLETADO':'INCIERTO',revision:restorationStored?7:6,tieneIntentoActivo:!restorationStored,intentoActivoId:restorationStored?null:'19093',documentoId:'90',inventarioId:'100',valoresEfectivosFijados:true},{recursoId:'10212',raizId:'99',nombre:'confirmed.pdf',estadoRecepcion:'RECIBIDO',estado:'COMPLETADO',revision:3,tieneIntentoActivo:false,documentoId:'89',inventarioId:'99',valoresEfectivosFijados:true}];d.totalOriginal=d.totalFiltrado=d.elementos.length;}
     if(longList&&op==='ConsultarRecursosLote'&&r.tipo==='ARCHIVOS'){const target=d.elementos[0],completed=d.elementos[1];d.elementos=Array.from({length:25},(_,i)=>i===10?target:{...completed,recursoId:String(9700+i)});d.totalOriginal=d.totalFiltrado=994;}
     this.responseText=JSON.stringify(e);callback();
    };
   }send.call(this,body);
  };
 },{outcome,longList});await consult(p,'76');await control(p,'revisar-documento').click();await control(p,'revisar-restauracion').waitFor();await control(p,'revisar-restauracion').click();if(['conflict','diary'].includes(outcome)){await message(p,'La comprobación fue rechazada.');return;}try{await p.locator('.doc133-document-restoration').waitFor();}catch(e){throw Error(JSON.stringify(await p.evaluate(()=>({calls,text:document.querySelector('.doc111-dialog').textContent}))));}
}
async function message(p,text){await p.waitForFunction(t=>document.querySelector('.doc111-dialog')?.textContent.includes(t),text);}
test('DOC133 restoration UI: exact escaped differences and cancelling never writes',()=>fixture(async p=>{
 await setup(p);const panel=p.locator('.doc133-document-restoration');assert.match(await panel.textContent(),/â\.pdf/);assert.match(await panel.textContent(),/a—b\.pdf/);assert.equal(await panel.locator('img').count(),0);assert.equal(await p.evaluate(()=>!!window.restorationXss),false);
 await p.evaluate(()=>window.confirm=()=>false);await control(p,'restaurar-documento').click();assert.equal((await effects(p)).length,0);
}));
test('DOC133 restoration UI: one explicit repair preserves identity and unknown lot without storage/resume',()=>fixture(async p=>{
 await setup(p);await control(p,'restaurar-documento').click();await message(p,'Metadatos restaurados y documento verificado');const rows=await effects(p);assert.equal(rows.length,1);assert.equal(rows[0].operation,'RestaurarMetadatosDocumento');assert.deepEqual(Object.keys(rows[0].request).sort(),['claveOperacion','intentoId','loteId','observacion','revisionEsperada']);
 assert.match(await p.locator('.doc111-dialog').textContent(),/PENDIENTE_VERIFICACION/);assert.equal(await p.evaluate(()=>restorationStored),true);
}));
test('DOC133 restoration UI: double click while acknowledgement is pending cannot duplicate repair',()=>fixture(async p=>{
 await setup(p,'hold');await control(p,'restaurar-documento').click();await p.waitForFunction(()=>typeof releaseRestoration==='function');await p.evaluate(()=>document.querySelector('[data-doc111-action="restaurar-documento"]')?.click());assert.equal((await effects(p)).length,1);await p.evaluate(()=>releaseRestoration());await message(p,'Metadatos restaurados y documento verificado');assert.equal((await effects(p)).length,1);
}));
test('DOC133 restoration UI: lost acknowledgement uses durable lookup with no repeated repair',()=>fixture(async p=>{
 await setup(p,'lost');await control(p,'restaurar-documento').click();await control(p,'consultar-resultado-restauracion').waitFor();await control(p,'consultar-resultado-restauracion').click();await message(p,'Resultado de restauración recuperado');assert.equal((await effects(p)).length,1);assert.equal(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarResultadoRestauracion').length),1);
}));
for(const mode of ['unavailable','expired'])test('DOC133 restoration UI: '+mode+' cannot invoke repair',()=>fixture(async p=>{
 await setup(p,mode);const button=p.locator('[data-doc111-action="restaurar-documento"]');if(mode==='unavailable')assert.equal(await button.count(),0);else assert.equal(await button.isDisabled(),true);assert.equal((await effects(p)).length,0);
}));
test('DOC133 restoration UI: the confirmation stays visible above long lists and closing returns focus to review',()=>fixture(async p=>{
 await p.setViewportSize({width:1112,height:848});await setup(p,'success',true);
 const placement=await p.evaluate(()=>{const panel=document.querySelector('.doc133-document-restoration'),heading=panel.querySelector('h4'),button=panel.querySelector('[data-doc111-action="restaurar-documento"]'),viewport=document.querySelector('.doc111-scroll').getBoundingClientRect(),h=heading.getBoundingClientRect(),b=button.getBoundingClientRect();return {focused:document.activeElement===heading,headingVisible:h.top>=viewport.top&&h.bottom<=viewport.bottom,buttonVisible:b.top>=viewport.top&&b.bottom<=viewport.bottom,beforeReview:!!(panel.compareDocumentPosition(document.querySelector('.doc133-document-review'))&Node.DOCUMENT_POSITION_FOLLOWING)};});
 assert.deepEqual(placement,{focused:true,headingVisible:true,buttonVisible:true,beforeReview:true});
 await control(p,'cerrar-restauracion').click();assert.equal(await p.locator('.doc133-document-restoration').count(),0);assert.equal(await p.evaluate(()=>document.activeElement===document.querySelector('.doc133-document-review h4')),true);assert.deepEqual(await effects(p),[]);
}));
for(const mode of ['conflict','diary'])test('DOC133 restoration UI: '+mode+' explains rejection and prevents repeating an invalid capability',()=>fixture(async p=>{
 await setup(p,mode);const text=await p.locator('.doc111-dialog').textContent();assert.equal(text.includes('Raw server message'),false);
 assert.match(text,mode==='conflict'?/La revisión o el estado consultado cambió/:/El diario no acredita una única secuencia V2 completa/);
 assert.equal(await control(p,'revisar-restauracion').isDisabled(),true);assert.equal(await p.locator('.doc133-document-restoration').count(),0);
 await p.evaluate(()=>document.querySelector('[data-doc111-action="revisar-restauracion"]').click());assert.equal(await p.evaluate(()=>calls.filter(c=>c.operation==='ConsultarRestauracionDocumento').length),1);assert.deepEqual(await effects(p),[]);
 await control(p,'consultar').click();await control(p,'revisar-documento').waitFor();await control(p,'revisar-documento').click();await control(p,'revisar-restauracion').waitFor();assert.equal(await control(p,'revisar-restauracion').isEnabled(),true);assert.deepEqual(await effects(p),[]);
}));
