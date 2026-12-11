'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,click}=require('./support/doc120-coordinacion-browser.cjs');
const {install}=require('./support/doc120-segmentada-browser.cjs');

for(const segmented of [false,true])for(const reason of ['nombre','ruta','capacidad']){
 test('DOC133 revisión '+(segmented?'segmentada':'clásica')+': '+reason+' muestra archivo y límites sin importar',()=>fixture(async page=>{
  if(segmented)await install(page);
  await page.getByLabel('Perfil publicado').selectOption('43');
  const name=reason==='nombre'?'n'.repeat(157)+'.pdf':'FACTURA.pdf';
  await page.evaluate(({name,reason,segmented})=>{
   const transfer=new DataTransfer();
   for(let i=0;i<(segmented?127:1);i++){const current=i===0?name:i+'.pdf',file=new File(['%PDF-x'],current,{type:'application/pdf',lastModified:0});Object.defineProperty(file,'webkitRelativePath',{value:'Egresos/'+current});transfer.items.add(file);}
   const input=document.querySelector('input[webkitdirectory]');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
   const original=window.doc120ExtraReply;
   function issue(manifest){const f=manifest.archivos[0];return {Ambito:'ARCHIVO',RaizIdCliente:f.raizIdCliente,ArchivoIdCliente:f.idCliente,Campo:'nombre',Codigo:reason==='ruta'?'RUTA_TRABAJO_NO_ADMITIDA':'NOMBRE_ARCHIVO_INVALIDO',Mensaje:(reason==='ruta'?'La ubicación temporal no admite la longitud del nombre documental. Solicite revisar la ubicación de trabajo de la aplicación.':'El nombre del archivo no es compatible con el destino. Revise su nombre y extensión.')+' Longitud observada: '+name.length+'. Máximo permitido: '+(reason==='nombre'?160:reason==='ruta'?10:8)+'.',BloqueaUnidad:true};}
   window.doc120ExtraReply=(op,r)=>{
    if(!segmented&&op==='PrepararPlan')return {planId:'45',nivelRef:'7',revision:1,planHash:'a'.repeat(64),resultado:{PuedeConfirmar:false,UnidadesElegibles:[],Incidencias:[issue(r)],Elementos:[]}};
    const result=original?original(op,r):undefined;
    if(segmented&&['SellarPreparacionPlan','ConsultarRevisionPlan'].includes(op)){
     result.puedeConfirmar=false;result.unidadesElegibles=0;result.totalIncidencias=1;result.unidadesElegiblesPagina=[];
     if(op==='ConsultarRevisionPlan'&&r.tipo==='INCIDENCIAS'){result.incidencias=[issue(window.manifest)];result.puedeHaberMas=false;}
    }
    return result;
   };
  },{name,reason,segmented});
  await click(page,'preparar');await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Confirmar e importar',exact:true}).isDisabled(),true);
  const incidents=page.locator('[data-doc111-panel="incidencias"]');await incidents.waitFor();
  const text=await incidents.textContent();assert.ok(text.includes(name));assert.match(text,/Longitud observada: \d+\. Máximo permitido: \d+\./);
  assert.doesNotMatch(text,/ICWork|App_Data|C:\\/);
  assert.equal(await page.evaluate(()=>calls.filter(c=>['ConfirmarPlan','RECEPCION','AvanzarLote'].includes(c.operation)).length),0);
 },{segmented}));
}
