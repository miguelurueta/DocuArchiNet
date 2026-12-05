'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture,click,out,openFixture}=require('./support/doc120-coordinacion-browser.cjs');
const {install,selectFiles}=require('./support/doc120-segmentada-browser.cjs');

test('DOC132: revisión segmentada muestra objetivo por archivo escapado sin almacenar',()=>fixture(async page=>{
 await install(page);
 await page.evaluate(()=>{const original=window.doc120ExtraReply;window.doc120ExtraReply=(op,request)=>{const result=original(op,request);if(op==='ConsultarRevisionPlan'&&request.tipo==='VALORES'){result.valores.forEach(e=>{if(e.Ambito==='ARCHIVO')e.NombreListadoDocumental='<b>FACTURA-CLIENTE</b>';});}return result;};});
 await selectFiles(page,127);await click(page,'preparar');await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();
 await page.locator('[data-doc111-panel="valores"] > summary').click();
 assert.equal(await page.getByRole('columnheader',{name:'Nombre del listado documental',exact:true}).count(),1);
 assert.ok((await page.textContent('body')).includes('<b>FACTURA-CLIENTE</b>'));
 assert.equal(await page.getByText('FACTURA-CLIENTE',{exact:true}).count(),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ConfirmarPlan'||c.operation==='AvanzarLote').length),0);
},{segmented:true}));

test('DOC128: respuesta retenida conserva barrera de edición y cambio posterior invalida confirmación',()=>fixture(async page=>{
 const {createFixtures,createUiControls,runDateUi,inspectPendingDateUi}=require('../tools/e2e/tests/support/doc113-ventana-importacion.cjs');
 const profile={...structuredClone(require('../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json')),versionId:'43',fechaInicialImportacion:'2024-02-29'};
 const fixtures=createFixtures(out,profile),references=new Set();let proof;
 try{
  await page.getByLabel('Perfil publicado').selectOption('43');
  await page.evaluate(()=>{
   window.doc128HeldPlans=[];
   window.doc120ExtraReply=(op,request)=>{
    if(op!=='PrepararPlan')return undefined;
    const data={planId:String(45+doc128HeldPlans.length),nivelRef:'7',revision:1,planHash:'a'.repeat(64),fechaInicialImportacion:request.raices[0].fechaInicialImportacion,resultado:{PuedeConfirmar:true,UnidadesElegibles:request.raices.map(r=>r.idCliente),Incidencias:[],Elementos:request.raices.map(r=>({Ambito:'RAIZ',RaizIdCliente:r.idCliente,Valores:[{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'FECHA_INICIAL',FuenteTipo:'IMPORTACION',TipoValor:'FECHA',Valor:r.fechaInicialImportacion,Diferido:false}]}))}};
    doc128HeldPlans.push({data,row:{estado:'REVISABLE',nivel_ref:'7',version_id:'43',manifiesto_doc:JSON.stringify({Raices:request.raices.map(r=>({IdCliente:r.idCliente,FechaInicialImportacion:r.fechaInicialImportacion}))}),resultado_doc:JSON.stringify(data.resultado),config_doc:'{}'}});
    return doc128HeldPlans.length===1?new Promise(resolve=>{window.doc128Release=()=>resolve(data);}):data;
   };
  });
  const controls=createUiControls(async(_origin,sql,args)=>{assert.match(sql,/^SELECT /);return page.evaluate(id=>doc128HeldPlans.filter(p=>p.data.planId===id).map(p=>p.row),args[0]);},profile);
  const result=await runDateUi(page,profile,{alternateDate:'2025-04-01'},controls,fixtures,{calls:[]},r=>references.add(r.planId),{responseFor:async(_page,_operation,action)=>{
   const before=await page.evaluate(()=>doc128HeldPlans.length);await action();await page.waitForFunction(n=>doc128HeldPlans.length===n+1,before);
   const data=await page.evaluate(()=>doc128HeldPlans.at(-1).data),response={status:()=>200,json:async()=>({ok:true,datos:data})};
   if(before===0){const payload=await page.evaluate(()=>calls.filter(c=>c.operation==='PrepararPlan').at(-1).request);proof=await inspectPendingDateUi(page,profile,payload,response,r=>references.add(r.planId));await page.evaluate(()=>doc128Release());}
   return {status:200,body:{ok:true,datos:data}};
  }});
  assert.equal(result,2);assert.deepEqual([...references],['45','46']);
  assert.deepEqual(proof,{planId:'45',pendingDateEditBlocked:true,pendingProfileEditBlocked:true,pendingConfirmationAbsent:true});
  assert.equal(await page.evaluate(()=>calls.some(c=>['ConfirmarPlan','AvanzarLote','RECEPCION'].includes(c.operation))),false);
 }finally{fixtures.close();}
},{importDate:true}));

for(const mode of ['PASS','INVALID_PAYLOAD','OBSERVER_FAILURE'])test('DOC128: observador de respuesta valida antes del transporte y no reintenta '+mode,async()=>{
 const {guardRequests}=require('../tools/e2e/tests/support/doc113-ventana-importacion.cjs');let handler;const steps=[];
 const profile={baseUrl:'https://test.invalid/',nivelRef:'7',versionId:'47',fechaInicialImportacion:'2024-02-29'};
 const guard=await guardRequests({route:async(_pattern,h)=>{handler=h;}},{scenario:'UI-FECHA',alternateDate:'2025-04-01'},profile,{
  beforePreparationPost:async()=>steps.push('count'),observePreparationResponse:async()=>{steps.push('observe');if(mode==='OBSERVER_FAILURE')throw Error('PRIVATE_BODY');}
 });
 const payload={nivelRef:'7',versionId:'47',raices:mode==='INVALID_PAYLOAD'?[]:[{fechaInicialImportacion:'2024-02-29'},{fechaInicialImportacion:'2024-02-29'}]};
 const response={};await handler({request:()=>({url:()=> 'https://test.invalid/webservice/WebServiceImportacionCarpetas.asmx/PrepararPlan',method:()=> 'POST',postData:()=>JSON.stringify({solicitud:payload})}),fetch:async options=>{assert.deepEqual(options,{maxRetries:0,maxRedirects:0,timeout:30000});steps.push('fetch');return response;},fulfill:async options=>{assert.equal(options.response,response);steps.push('deliver');},abort:async()=>steps.push('abort')});
 assert.deepEqual(steps,mode==='PASS'?['count','fetch','observe','deliver']:mode==='INVALID_PAYLOAD'?['abort']:['count','fetch','observe','abort']);
 assert.deepEqual(guard.violations,mode==='PASS'?[]:mode==='INVALID_PAYLOAD'?['IMPORT_DATE_NOT_ALLOWED']:['PREPARATION_OBSERVATION_FAILED']);
});

test('DOC128: guard UI-HISTORICO conserva el contador de contexto y bloquea mutaciones antes del transporte',()=>fixture(async page=>{
 const {guardRequests}=require('../tools/e2e/tests/support/doc113-ventana-importacion.cjs');
 await page.unroute('https://doc120.local/**');let counted=0;
 await page.context().route('https://doc120.local/**',async route=>{counted++;await route.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"datos":{}}'});});
 const guard=await guardRequests(page,{scenario:'UI-HISTORICO'},{nivelRef:'7'});
 try{
  const request=operation=>page.evaluate(async operation=>{try{const response=await fetch('/webservice/WebServiceImportacionCarpetas.asmx/'+operation,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({solicitud:{nivelRef:'7'}})});return response.status;}catch{return 0;}},operation);
  assert.equal(await request('AbrirImportacion'),200);assert.equal(counted,1);assert.equal(guard.calls.length,1);
  assert.equal(await request('PrepararPlan'),0);assert.equal(counted,1);assert.deepEqual(guard.violations,['OPERATION_NOT_ALLOWED']);
 }finally{await guard.close();}
},{segmented:true}));

test('DOC128: UI-HISTORICO reutilizado alterna CONSTANTE/CARPETA e IMPORTACION sin preparar',()=>fixture(async page=>{
 const {runHistoricalUi}=require('../tools/e2e/tests/support/doc113-ventana-importacion.cjs');
 for(const source of ['CONSTANTE','CARPETA']){
  await page.getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.evaluate(source=>{
   const configuration={NombreVisible:'Histórico',GabineteId:10,ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE',PoliticaCoincidencias:'PERMITIR'};
   window.doc128HistoricalProfiles=[{VersionId:'42',PerfilId:'27',NumeroVersion:1,Configuracion:{...configuration},Reglas:[{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'FECHA_INICIAL',FuenteTipo:source,Obligatoria:false}]},{VersionId:'43',PerfilId:'28',NumeroVersion:1,Configuracion:{...configuration,NombreVisible:'Importación'},Reglas:[{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'FECHA_INICIAL',FuenteTipo:'IMPORTACION',Obligatoria:false}]}];
   window.doc120ExtraReply=(op)=>op==='AbrirImportacion'?{nivelRef:'7',rutaCanonica:'PRUEBA-IMPORT',perfiles:doc128HistoricalProfiles,paginaPerfiles:{puedeHaberMas:false}}:undefined;
  },source);
  const before=await page.evaluate(()=>JSON.stringify(doc128HistoricalProfiles));
  await page.locator('[data-doc111-open]').click();await page.getByLabel('Perfil publicado').waitFor();
  const result=await runHistoricalUi(page,{versionId:'42'},{alternateVersion:'43'});
  assert.deepEqual(result,{historicalCalendarAbsent:true,importCalendarIsolated:true,profileChanges:4});
  assert.equal(await page.evaluate(()=>JSON.stringify(doc128HistoricalProfiles)),before);
 }
 assert.equal(await page.evaluate(()=>calls.some(c=>c.operation!=='AbrirImportacion')),false);
},{importDate:true}));

test('DOC128: recorrido UI-FECHA reutilizado ejecuta calendario y dos revisiones contra transporte local',()=>fixture(async page=>{
 const {createFixtures,createUiControls,runDateUi}=require('../tools/e2e/tests/support/doc113-ventana-importacion.cjs');
 const profile={...structuredClone(require('../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json')),versionId:'43',fechaInicialImportacion:'2024-02-29'};
 const fixtures=createFixtures(out,profile),references=[];
 try{
  // La página legacy puede desbordar; el calendario y su diálogo deben caber.
  await page.evaluate(()=>{document.documentElement.style.minWidth='1200px';});
  await page.getByLabel('Perfil publicado').selectOption('43');
  await page.evaluate(()=>{
   window.doc128UiPlans=[];
   window.doc120ExtraReply=(op,request)=>{
    if(op!=='PrepararPlan')return undefined;
    const data={planId:String(45+doc128UiPlans.length),nivelRef:'7',revision:1,planHash:'a'.repeat(64),fechaInicialImportacion:request.raices[0].fechaInicialImportacion,resultado:{PuedeConfirmar:true,UnidadesElegibles:request.raices.map(r=>r.idCliente),Incidencias:[],Elementos:request.raices.map(r=>({Ambito:'RAIZ',RaizIdCliente:r.idCliente,Valores:[{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'FECHA_INICIAL',FuenteTipo:'IMPORTACION',TipoValor:'FECHA',Valor:r.fechaInicialImportacion,Diferido:false}]}))}};
    const manifest={Raices:request.raices.map(r=>({IdCliente:r.idCliente,FechaInicialImportacion:r.fechaInicialImportacion}))};
    doc128UiPlans.push({data,row:{estado:'REVISABLE',nivel_ref:'7',version_id:'43',manifiesto_doc:JSON.stringify(manifest),resultado_doc:JSON.stringify(data.resultado),config_doc:'{}'}});return data;
   };
  });
  const controls=createUiControls(async(_origin,sql,args)=>{
   assert.match(sql,/^SELECT /);return page.evaluate(planId=>doc128UiPlans.filter(p=>p.data.planId===planId).map(p=>p.row),args[0]);
  },profile);
  const preparations=await runDateUi(page,profile,{alternateDate:'2025-04-01'},controls,fixtures,{calls:[]},r=>references.push(r),{responseFor:async(_page,operation,action)=>{
   assert.equal(operation,'PrepararPlan');const before=await page.evaluate(()=>doc128UiPlans.length);await action();
   await page.waitForFunction(count=>doc128UiPlans.length===count+1,before);return {status:200,body:{ok:true,datos:await page.evaluate(()=>doc128UiPlans.at(-1).data)}};
  }});
  assert.equal(preparations,2);assert.deepEqual(references,[{planId:'45'},{planId:'46'}]);
  assert.equal(await page.evaluate(()=>calls.some(c=>['ConfirmarPlan','AvanzarLote','RECEPCION'].includes(c.operation))),false);
 }finally{fixtures.close();}
},{importDate:true}));

test('DOC128: calendario vacío, fecha segmentada revisada y recuperada, nueva revisión al cambiar',()=>fixture(async page=>{
 await install(page);await selectFiles(page,127);
 const date=page.getByLabel('Fecha inicial de los expedientes',{exact:true});assert.equal(await date.inputValue(),'');
 await click(page,'preparar');await page.getByText('Elige la fecha inicial de los expedientes antes de revisar.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='IniciarPreparacionPlan').length),0);
 await date.fill('2024-02-29');await date.press('Tab');await click(page,'preparar');await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();
 const registered=await page.evaluate(()=>calls.filter(c=>c.operation==='RegistrarPartePreparacion'&&c.request.tipo==='RAICES').flatMap(c=>c.request.raices));
 assert.ok(registered.length>0);assert.ok(registered.every(r=>r.fechaInicialImportacion==='2024-02-29'));
 await page.getByText('Fecha inicial de los expedientes: 2024-02-29 · guardada en el plan',{exact:true}).waitFor();
 await click(page,'consultar-preparacion');await page.getByText('Fecha inicial recuperada de la revisión consultada: 2024-02-29',{exact:true}).waitFor();
 await page.evaluate(()=>Array.from(document.querySelectorAll('[data-doc111-action="etapa"]')).find(b=>b.doc111Value===1).click());
 await date.fill('2025-04-01');await date.press('Tab');assert.equal(await page.getByRole('button',{name:'Confirmar e importar',exact:true}).count(),0);
 await page.getByText('Fecha inicial seleccionada: 2025-04-01 · sin guardar en una revisión',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ConfirmarPlan').length),0);
 await page.setViewportSize({width:390,height:844});assert.ok(await date.isVisible());const box=await date.boundingBox();assert.ok(box.width>0&&box.x+box.width<=390);
 await click(page,'preparar');await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();
 const starts=await page.evaluate(()=>calls.filter(c=>c.operation==='IniciarPreparacionPlan').map(c=>c.request.clavePreparacion));assert.equal(starts.length,2);assert.notEqual(starts[0],starts[1]);
 assert.ok(await page.evaluate(()=>doc128ArchivedPreps[0].parts.flatMap(p=>p.raices).every(r=>r.fechaInicialImportacion==='2024-02-29')));
 await page.getByText('Fecha inicial de los expedientes: 2025-04-01 · guardada en el plan',{exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>Object.values(localStorage).every(value=>!value.includes('2024-02-29')&&!value.includes('2025-04-01'))));
},{segmented:true,importDate:true}));
test('DOC120-SEGUI01: mil archivos completan con inicio único, DOM acotado y consulta focal',()=>fixture(async page=>{
 await install(page);await selectFiles(page,1000);await click(page,'preparar');await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>calls.filter(c=>['ConfirmarPlan','AvanzarLote','RECEPCION'].includes(c.operation)).length),0);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='IniciarPreparacionPlan').length),1);
 const readBefore=await page.evaluate(()=>calls.filter(c=>['ConsultarLote','ConsultarRecursosLote','ConsultarRecursoLote'].includes(c.operation)).length);
 await click(page,'confirmar-importar');await page.getByRole('heading',{name:'Importación completada',exact:true}).waitFor({timeout:180000});
 const result=await page.evaluate(()=>({files:files.filter(f=>f.documentoId).length,expeditions:roots.filter(r=>r.expedienteId).length,
  receipts:calls.filter(c=>c.operation==='RECEPCION').length,creates:calls.filter(c=>c.request.fase==='CREAR_EXPEDIENTE').length,
  reads:calls.filter(c=>['ConsultarLote','ConsultarRecursosLote','ConsultarRecursoLote'].includes(c.operation)).length,
  metrics:{renders:doc120Metrics.renders.length,p95:doc120Metrics.renders.slice().sort((a,b)=>a-b)[Math.floor(doc120Metrics.renders.length*.95)],maxDom:doc120Metrics.maxDom,heapIncrease:doc120Metrics.maxHeap-doc120Metrics.initialHeap}}));
 assert.equal(result.files,1000);assert.equal(result.expeditions,1);assert.equal(result.receipts,1000);assert.equal(result.creates,1);assert.equal(result.reads-readBefore,3047);
 assert.ok(result.metrics.maxDom<=2000);assert.ok(result.metrics.p95<=100);assert.ok(result.metrics.heapIncrease<=128*1024*1024);
 for(const width of [390,768,1280]){await page.setViewportSize({width,height:1000});await page.screenshot({path:path.join(out,'segmented-1000-'+width+'.png')});assert.ok(await page.locator('.doc111-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+2));}
 fs.writeFileSync(path.join(out,'segmented-1000-metrics.json'),JSON.stringify(result,null,2));
},{segmented:true}));
test('DOC120-SEGUI02: pausa de preparación conserva selección y solo continúa con otro clic',()=>fixture(async page=>{
 await install(page);await selectFiles(page,127);await page.evaluate(()=>holdPhase='ValidarPartePreparacion');await click(page,'preparar');await page.waitForFunction(()=>!!held);
 await page.getByRole('button',{name:'Pausar revisión',exact:true}).click();await page.evaluate(()=>{held();held=null;});await page.getByRole('button',{name:'Continuar revisión',exact:true}).waitFor();
 const before=await page.evaluate(()=>calls.length);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>calls.length),before);assert.equal(await page.evaluate(()=>transfers.length),0);
 await page.getByRole('button',{name:'Continuar revisión',exact:true}).click();await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='IniciarPreparacionPlan').length),1);
},{segmented:true}));
test('DOC120-SEGUI03: vincular carpeta después de consultar no envía y omite los recibidos',()=>fixture(async page=>{
 await install(page);await selectFiles(page,127);await click(page,'preparar');await page.getByRole('button',{name:'Confirmar e importar',exact:true}).waitFor();
 await page.evaluate(()=>holdPhase='RECEPCION');await click(page,'confirmar-importar');await page.waitForFunction(()=>!!held);await click(page,'pausar-importacion');await page.evaluate(()=>{held();held=null;});await page.getByRole('button',{name:'Continuar importación',exact:true}).waitFor();
 const seed=await page.evaluate(()=>({roots,files,manifest,rev}));assert.equal(seed.files.filter(f=>f.estadoRecepcion==='RECIBIDO').length,1);
 await page.reload();await openFixture(page,{segmented:true,seed});await install(page);
 await click(page,'consultar-ultimo');await page.getByRole('button',{name:'Vincular carpeta de originales',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.operation==='ConfirmarPlan').length),0);
 const before=await page.evaluate(()=>transfers.length);
 await page.evaluate(()=>{document.querySelector('[data-doc120-folder-reselect]').click=()=>{};});await page.getByRole('button',{name:'Vincular carpeta de originales',exact:true}).click();
 await page.evaluate(()=>{const transfer=new DataTransfer();for(let i=0;i<127;i++){const file=new File(['%PDF-x'],i+'.pdf',{type:'application/pdf',lastModified:0});Object.defineProperty(file,'webkitRelativePath',{value:'Egresos/'+i+'.pdf'});transfer.items.add(file);}const input=document.querySelector('[data-doc120-folder-reselect]');input.files=transfer.files;input.dispatchEvent(new Event('change'));});
 await page.getByText(/126 originales vinculados/).waitFor();assert.equal(await page.evaluate(()=>transfers.length),before);
 await click(page,'continuar-importacion');await page.getByRole('heading',{name:'Importación completada',exact:true}).waitFor({timeout:60000});assert.equal(await page.evaluate(()=>transfers.length),126);assert.equal(await page.evaluate(()=>calls.filter(c=>c.request.fase==='CREAR_EXPEDIENTE').length),1);
},{segmented:true}));
