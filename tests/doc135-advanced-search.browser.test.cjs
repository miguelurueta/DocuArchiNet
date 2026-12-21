'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.env.DOC135_REPO_ROOT||path.resolve(__dirname,'..');
const {chromium}=require(path.join(root,'tools/e2e/node_modules/@playwright/test'));
const {JSDOM}=require(path.join(root,'tools/opsxj/node_modules/jsdom'));
const acorn=require(path.join(root,'tools/opsxj/node_modules/acorn'));
async function fixture(){
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});const errors=[];page.on('pageerror',error=>errors.push(error.name));
  await page.route('**/*',route=>route.abort());
  const parsed=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
  const markup=['consulta_gabinete','modal_option_search_gabinete'].map(id=>parsed.window.document.getElementById(id).outerHTML).join('');
  const styles=Array.from(parsed.window.document.querySelectorAll('link[rel="stylesheet"]')).map(node=>node.getAttribute('href')).filter(href=>href&&!/^https?:/.test(href)).map(href=>path.resolve(root,'Docuarchi',href));
  const inlineStyles=Array.from(parsed.window.document.querySelectorAll('style')).map(node=>node.textContent);parsed.window.close();
  await page.setContent('<div id="parent_workflow"></div>'+markup);
  for(const file of styles)await page.addStyleTag({path:file});for(const content of inlineStyles)await page.addStyleTag({content});
  for(const file of ['js/ui/jquery-3.4.1.min.js','bootstrap/js/bootstrap.min.js','js/java_general/general_control_java.js','js/Docuarchi/consulta-gabinete-state.js','js/Docuarchi/consulta-gabinete-client.js','js/Docuarchi/consulta-gabinete-table.js'])await page.addScriptTag({path:path.join(root,file)});
  const source=fs.readFileSync(path.join(root,'js/Docuarchi/WebFormDaPrincipal.js'),'utf8');
  const names=['Doc135EnsureApp','Doc135CloseRelatedViews','EventRestoreControlOptionConsulta'];
  const declarations=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(node=>node.type==='FunctionDeclaration'?names.includes(node.id.name):node.type==='VariableDeclaration'&&node.declarations.some(item=>names.includes(item.id.name)));
  await page.addScriptTag({content:'const AsmxServicesConfig={Docuarchi:"/asmx/"};\n'+declarations.map(node=>source.slice(node.start,node.end)).join('\n')});
  await page.evaluate(()=>{const app=Doc135EnsureApp();app.state.open({id:37,name:'MERCANTIL'});$('#consulta_gabinete').modal('show');});
  return {browser,page,errors};
 }catch(error){await browser.close();throw error;}
}
test('Chromium: invalidar el borrador delegado permite pintar las sugerencias del evento actual',async()=>{
 const {browser,page,errors}=await fixture();try{
  await page.evaluate(()=>{
   const input=document.createElement('input');input.id='fixture-matricula';document.getElementById('div_consulta_gabinetes_migracion').appendChild(input);
   window.__suggestionCalls=0;const app=Doc135EnsureApp();
   app.suggestionCleanups.push(DocuArchiGabinete.bindAutocomplete(input,{suggestions:async()=>{window.__suggestionCalls++;return {Estado:'Ready',Sugerencias:['125454']};}},app.state,null,{field:'MATRICULA'}));
   $('#modal_option_search_gabinete').modal('show');
  });
  await page.locator('#fixture-matricula').fill('1254');await page.waitForTimeout(500);
  assert.equal(await page.evaluate(()=>window.__suggestionCalls),1);
  assert.equal(await page.locator('#fixture-matricula_doc135_suggestions option').count(),1,'current response must survive modal draft invalidation');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
module.exports={fixture};

async function modern(page, suggestionMode='normal'){
 await page.addScriptTag({content:'class SpinnerManager {}\nclass ASMXClient {}'});
 await page.addScriptTag({path:path.join(root,'js/Docuarchi/JSOptionConsultaGabinete.js')});
 await page.evaluate(async mode=>{
  window.__requests=[];window.__queries=[];window.__pending=[];window.__mode=mode;
  const app=Doc135EnsureApp();
  document.getElementById('gabinet_title').textContent='MERCANTIL';
  app.client.suggestions=async request=>{window.__requests.push(request);if(window.__mode==='deferred')return new Promise(resolve=>window.__pending.push(resolve));if(window.__mode==='empty')return {Estado:'Empty',Sugerencias:[]};if(window.__mode==='error')return {Estado:'Error',Sugerencias:[]};return {Estado:'Ready',Sugerencias:request.CampoTexto==='MATRICULA'?['125454','125499']:request.CampoTexto==='NITCEDULA'?['900499171','900499172']:['CELESTE EXPEDITIONS','CELESTE <img src=x>']};};
  // The query transport and table plugin are explicit boundaries in these UI component tests.
  $.fn.bootstrapTable=function(){return this;};
  app.client.query=async request=>{window.__queries.push(request);return {Estado:'Empty',Filas:[],Columnas:[],TieneMas:false};};
  const popup=new JSPopupBusquedaGabinete({NameControlPadre:'div_consulta_gabinetes_migracion',NameClassControlGroup:'advanced'});window._JSPopupBusquedaGabinete=popup;
  const field=(name,type,alias)=>({name_campo:name,tipo_campo:type,aleas_campo:alias,campo_tip:'1',disable_campo:1,Tom_alow:null,obligatorio_campo:0,alow_null:1,max_leng_campo:100,control_tip_correo:0,name_campo_id:name});
  popup.ArregloEstructuraControles=[field('MATRICULA','INT','MATRICULA'),field('NITCEDULA','VARCHAR','NITCEDULA'),field('RAZONSOCIAL','VARCHAR','RAZONSOCIAL'),field('DESCRIPCION','VARCHAR','DESCRIPCION'),field('LIBRO','INT','LIBRO'),field('FECHA','DATE','Fecha')];
  window.__buildResult=await popup._AddCotntrolSearch();
  document.getElementById('Button_restore_gabinete').onclick=()=>EventRestoreControlOptionConsulta();
  document.getElementById('Button_search_gabinete').onclick=()=>popup._ConsultaOpcionesGabinete();
  $('#modal_option_search_gabinete').modal('show');
 },suggestionMode);
 assert.equal(await page.evaluate(()=>window.__buildResult),'YES');
 await page.waitForTimeout(350);
}

test('Chromium: Matrícula y NIT sugieren con teclado/raton sin postback ni busqueda automatica',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);
  const number=page.locator('#MATRICULA_advanced');assert.equal(await number.getAttribute('type'),'text');assert.equal(await number.getAttribute('inputmode'),'numeric');
  await number.fill('1254');await page.waitForFunction(()=>document.querySelectorAll('#MATRICULA_advanced_doc135_suggestions [role=option]').length===2);
  await number.press('ArrowDown');await number.press('Enter');assert.equal(await number.inputValue(),'125454');
  assert.equal(await number.getAttribute('aria-expanded'),'false');
  const nit=page.locator('#NITCEDULA_advanced');await nit.fill('9004');await page.locator('#NITCEDULA_advanced_doc135_suggestions [role=option]').first().waitFor({state:'visible'});
  await page.locator('#NITCEDULA_advanced_doc135_suggestions [role=option]').first().click();assert.equal(await nit.inputValue(),'900499171');
  assert.equal(await page.evaluate(()=>window.__queries.length),0);
  assert.deepEqual(await page.evaluate(()=>window.__requests.map(request=>request.CampoTexto)),['MATRICULA','NITCEDULA']);assert.equal(await page.evaluate(()=>__requests.every(request=>request.ModoTexto==='Prefijo')),true);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: operadores, extremos aislados y limpiar producen el payload vigente',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);const number=page.locator('#MATRICULA_advanced'),upper=page.locator('#MATRICULA_advanced_par');
  assert.equal(await upper.isVisible(),false);await page.locator('#MATRICULA_advanced_operator').selectOption('Rango');assert.equal(await upper.isVisible(),true);
  await upper.fill('1254');await page.locator('#MATRICULA_advanced_par_doc135_suggestions [role=option]').first().waitFor({state:'visible'});
  await upper.press('ArrowDown');await upper.press('Enter');
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>window.__queries.length===1);
  assert.deepEqual(await page.evaluate(()=>window.__queries[0].Filtros),[{Campo:'MATRICULA',Operador:'Rango',Desde:'',Hasta:'125454'}]);
  await page.locator('#MATRICULA_advanced_operator').selectOption('Igual');assert.equal(await upper.inputValue(),'');assert.equal(await upper.isVisible(),false);
  await number.fill('001254');await page.locator('#RAZONSOCIAL_advanced_operator').selectOption('Contiene');await page.locator('#RAZONSOCIAL_advanced').fill("CELESTE O'BRIEN%_");
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>window.__queries.length===2);
  assert.deepEqual(await page.evaluate(()=>window.__queries[1].Filtros),[{Campo:'MATRICULA',Operador:'Igual',Desde:'001254',Hasta:''},{Campo:'RAZONSOCIAL',Operador:'Contiene',Desde:"CELESTE O'BRIEN%_",Hasta:''}]);
  await page.locator('#Button_restore_gabinete').click();await page.waitForTimeout(50);
  assert.equal(await number.inputValue(),'');assert.equal(await page.locator('#RAZONSOCIAL_advanced_operator').inputValue(),'Igual');assert.equal(await upper.isVisible(),false);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: estados de sugerencias y respuesta antigua no muestran opciones ajenas',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page,'empty');const nit=page.locator('#NITCEDULA_advanced');
  await nit.fill('900');assert.match(await page.locator('#NITCEDULA_advanced_doc135_hint').textContent(),/4 caracteres/);assert.equal(await page.evaluate(()=>window.__requests.length),0);
  await nit.fill('9004');await page.waitForFunction(()=>document.getElementById('NITCEDULA_advanced_doc135_hint').textContent.includes('Sin coincidencias'));
  await page.evaluate(()=>window.__mode='error');await nit.fill('90049');await page.waitForFunction(()=>document.getElementById('NITCEDULA_advanced_doc135_hint').textContent.includes('No fue posible'));
  await page.evaluate(()=>window.__mode='deferred');await nit.fill('900499');await page.waitForFunction(()=>window.__pending.length===1);
  await nit.fill('');await page.evaluate(()=>window.__pending[0]({Estado:'Ready',Sugerencias:['AJENA']}));await page.waitForTimeout(80);
  assert.equal(await page.locator('#NITCEDULA_advanced_doc135_suggestions [role=option]').count(),0);assert.equal(await nit.getAttribute('aria-expanded'),'false');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: avanzada adaptable muestra dos columnas y una en pantalla estrecha',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);assert.equal(await page.locator('#modal_option_search_gabinete label').filter({hasText:'Razón social'}).count(),1);
  const columns=()=>page.locator('.doc135-advanced-grid').evaluate(element=>getComputedStyle(element).gridTemplateColumns.split(' ').length);
  assert.equal(await columns(),2);
  const output=process.env.DOC135_UI_EVIDENCE_DIR;
  if(output){fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,'busqueda-avanzada-1280.png')});await page.locator('#NITCEDULA_advanced').fill('9004');await page.locator('#NITCEDULA_advanced_doc135_suggestions [role=option]').first().waitFor({state:'visible'});await page.screenshot({path:path.join(output,'busqueda-avanzada-sugerencias.png')});}
  await page.setViewportSize({width:600,height:800});assert.equal(await columns(),1);
  for(const input of ['#MATRICULA_advanced','#NITCEDULA_advanced','#RAZONSOCIAL_advanced']){
   const box=await page.locator(input).boundingBox();assert.ok(box.width>0&&box.x>=0&&box.x+box.width<=600);
  }
  if(output)await page.screenshot({path:path.join(output,'busqueda-avanzada-600.png')});assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: los rangos DATETIME conservan horas y serializan segundos para el servidor',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);
  await page.evaluate(async()=>{const popup=window._JSPopupBusquedaGabinete;Doc135EnsureApp().disposeSuggestions();popup.ArregloEstructuraControles.push({...popup.ArregloEstructuraControles.at(-1),name_campo:'ACTUALIZADO',tipo_campo:'DATETIME',aleas_campo:'Actualizado'});await popup._AddCotntrolSearch();});
  await page.locator('#ACTUALIZADO_advanced_operator').selectOption('Rango');await page.locator('#ACTUALIZADO_advanced').fill('2026-07-23T12:30');await page.locator('#ACTUALIZADO_advanced_par').fill('2026-07-24T15:45');
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>window.__queries.length===1);
  assert.deepEqual(await page.evaluate(()=>window.__queries[0].Filtros),[{Campo:'ACTUALIZADO',Operador:'Rango',Desde:'2026-07-23T12:30:00',Hasta:'2026-07-24T15:45:00'}]);assert.deepEqual(errors,[]);
  await page.locator('#ACTUALIZADO_advanced').fill('2026-07-23T12:30:17');await page.locator('#ACTUALIZADO_advanced_par').fill('2026-07-24T15:45:59');
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===2);
  assert.deepEqual(await page.evaluate(()=>__queries[1].Filtros),[{Campo:'ACTUALIZADO',Operador:'Rango',Desde:'2026-07-23T12:30:17',Hasta:'2026-07-24T15:45:59'}]);
  await page.locator('#ACTUALIZADO_advanced').fill('');await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===3);
  assert.deepEqual(await page.evaluate(()=>__queries[2].Filtros),[{Campo:'ACTUALIZADO',Operador:'Rango',Desde:'',Hasta:'2026-07-24T15:45:59'}]);
  await page.locator('#ACTUALIZADO_advanced').fill('2026-07-25T12:30:17');await page.locator('#ACTUALIZADO_advanced_par').fill('2026-07-24T15:45:59');
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===4);
  assert.deepEqual(await page.evaluate(()=>__queries[3].Filtros),[{Campo:'ACTUALIZADO',Operador:'Rango',Desde:'2026-07-25T12:30:17',Hasta:'2026-07-24T15:45:59'}],'inverted bounds reach server validation unchanged; compiled backend tests reject them');
  assert.deepEqual(errors,[]);

 }finally{await browser.close();}
});

test('Chromium: metadatos sin longitud y tipos numericos solo ofrecen operadores compatibles',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);
  const result=await page.evaluate(async()=>{
   const popup=window._JSPopupBusquedaGabinete;Doc135EnsureApp().disposeSuggestions();const original=popup.ArregloEstructuraControles[0];
   popup.ArregloEstructuraControles=[{...original,name_campo:'CODIGO',tipo_campo:'VARCHAR',max_leng_campo:-1},{...original,name_campo:'CONSECUTIVO',tipo_campo:'MEDIUMINT'},{...original,name_campo:'ACTIVO',tipo_campo:'BIT'}];
   await popup._AddCotntrolSearch();return {length:document.getElementById('CODIGO_advanced').maxLength,numberOptions:Array.from(document.getElementById('CONSECUTIVO_advanced_operator').options,option=>option.value),bitOptions:Array.from(document.getElementById('ACTIVO_advanced_operator').options,option=>option.value)};
  });
  assert.deepEqual(result,{length:256,numberOptions:['Igual','Rango'],bitOptions:['Igual']});assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: el menu que se abre al pasar el puntero no se cierra con un clic adicional',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const context=await browser.newContext();
  await context.route('**/*',route=>route.fulfill({contentType:'text/html',body:route.request().url().includes('WebFormInicioDocuarchiGestion.aspx')?'<style>li{list-style:none}a{display:block;padding:10px}#submenu{visibility:hidden}</style><li id="WF-WF-01"><a href="#">Workflow</a><ul id="submenu"><li id="WF-CD-05"><a href="#" onclick="window.open(\'/GestionDocumental-Docuarchi.net/Docuarchi/WebFormDaPrincipal.aspx\');return false">Consulta de documentos</a></li></ul></li><script>const menu=document.getElementById("submenu"),group=document.getElementById("WF-WF-01");group.onmouseenter=()=>menu.style.visibility="visible";group.querySelector(":scope > a").onclick=()=>{menu.style.visibility=menu.style.visibility==="visible"?"hidden":"visible";return false;};</script>':'<main>Gabinete de prueba</main>'}));
  const home=await context.newPage();await home.goto('https://doc135.test/GestionDocumental-Docuarchi.net/Defaul/WebFormInicioDocuarchiGestion.aspx');
  const {openCabinetFromMenu}=require(path.join(root,'tools/e2e/scripts/run-doc135-consulta-gabinete.cjs'));
  const frame=await openCabinetFromMenu(context,10000);assert.match(new URL(frame.url()).pathname,/Docuarchi\/WebFormDaPrincipal\.aspx$/);
 }finally{await browser.close();}
});

test('Chromium: avanzada mantiene sus cierres y Buscar accesibles en 320x568',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:600,height:800},{width:1280,height:900}]){
   await page.setViewportSize(viewport);
   const modal=page.locator('#modal_option_search_gabinete');
   for(const selector of ['.modal-header [data-dismiss]','#Button_search_gabinete','.modal-footer input[value="Cerrar"]']){
    const button=modal.locator(selector);await button.scrollIntoViewIfNeeded();
    assert.equal(await button.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit===el||el.contains(hit);}),true,'advanced control must be reachable at '+viewport.width);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: diez reaperturas de avanzada conservan un autocomplete y una solicitud por termino',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);const input=page.locator('#MATRICULA_advanced');
  for(let cycle=1;cycle<=10;cycle++){
   if(cycle>1){await page.evaluate(()=>jQuery('#modal_option_search_gabinete').modal('show'));await page.waitForTimeout(350);}
   const before=await page.evaluate(()=>__requests.length);
   await input.fill('125');await page.waitForTimeout(340);
   assert.equal(await page.evaluate(()=>__requests.length),before,'three characters cannot request suggestions, cycle '+cycle);
   await input.fill('1254');
   await page.locator('#MATRICULA_advanced_doc135_suggestions [role=option]').first().waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>__requests.length),before+1,'one request after debounce, cycle '+cycle);
   assert.equal(await page.locator('#MATRICULA_advanced_doc135_suggestions').count(),1);
   await input.press('ArrowDown');await input.press('Enter');
   assert.equal(await input.inputValue(),'125454');
   assert.equal(await page.evaluate(()=>__queries.length),0,'advanced selection cannot submit the query');
   await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
   await page.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
   assert.equal(await input.getAttribute('aria-expanded'),'false');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: sugerencias acotan 15 valores literales y Escape Tab blur invalidan respuestas tardias',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);
  await page.evaluate(()=>{DocuArchiGabineteApp.client.suggestions=async()=>({Estado:'Ready',Sugerencias:[...Array.from({length:25},(_,i)=>'VALOR '+i),'VALOR 0','VALOR 1','<img src=x onerror=bad()>']});});
  const input=page.locator('#RAZONSOCIAL_advanced'),options=page.locator('#RAZONSOCIAL_advanced_doc135_suggestions [role=option]');
  await input.fill('VALO');await options.first().waitFor({state:'visible'});
  const values=await options.allTextContents();assert.equal(values.length,15);assert.equal(new Set(values).size,15);
  await input.press('ArrowUp');assert.equal(await options.last().getAttribute('aria-selected'),'true');
  await input.press('Escape');assert.equal(await input.getAttribute('aria-expanded'),'false');
  assert.equal(await page.locator('#modal_option_search_gabinete').isVisible(),true,'Escape closes suggestions before the modal');
  await page.evaluate(()=>{DocuArchiGabineteApp.client.suggestions=async()=>({Estado:'Ready',Sugerencias:['<img src=x onerror=bad()>',"O'BRIEN%_",'0000']});});
  await input.fill('OTRO');await options.first().waitFor({state:'visible'});
  assert.equal(await options.locator('img').count(),0);assert.equal(await options.first().textContent(),'<img src=x onerror=bad()>');
  await input.press('Tab');assert.equal(await input.getAttribute('aria-expanded'),'false');
  for(const exit of ['Escape','Tab','blur','cabinet']){
   await page.evaluate(()=>{window.__held=[];DocuArchiGabineteApp.client.suggestions=()=>new Promise(resolve=>__held.push(resolve));});
   await input.fill('PENDIENTE');await page.waitForFunction(()=>__held.length===1);
   assert.match(await page.locator('#RAZONSOCIAL_advanced_doc135_hint').textContent(),/Buscando/);
   if(exit==='blur')await page.locator('#NITCEDULA_advanced').focus();
   else if(exit==='cabinet')await page.evaluate(()=>DocuArchiGabineteApp.state.open({id:38,name:'OTRO'}));
   else await input.press(exit);
   await page.evaluate(()=>__held.shift()({Estado:'Ready',Sugerencias:['AJENA']}));await page.waitForTimeout(40);
   assert.equal(await options.count(),0,'late options rejected after '+exit);assert.equal(await input.getAttribute('aria-expanded'),'false');
  }
  assert.equal(await page.evaluate(()=>__queries.length),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: debounce de autocomplete respeta 300 ms y conserva solo el ultimo termino',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);await page.clock.install({time:new Date('2026-12-17T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-17T12:00:01Z'));
  const input=page.locator('#NITCEDULA_advanced');
  await input.fill('9004');await page.clock.fastForward(200);
  await input.fill('90049');await page.clock.fastForward(299);
  assert.equal(await page.evaluate(()=>__requests.length),0);
  await page.clock.fastForward(1);
  await page.waitForFunction(()=>__requests.length===1);
  assert.deepEqual(await page.evaluate(()=>__requests.map(request=>request.Termino)),['90049']);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: selectores, textarea, alias y deshabilitados conservan sus metadatos y ceros',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);
  const built=await page.evaluate(async()=>{
   const popup=_JSPopupBusquedaGabinete,base=popup.ArregloEstructuraControles[1];DocuArchiGabineteApp.disposeSuggestions();
   popup.ArregloEstructuraControles=[
    {...base,name_campo:'CATEGORIA',aleas_campo:'Categoria',campo_tip:'0',ilist_row_drowlist:[{id_value:'0',value_campo:'Cero'},{id_value:'0001',value_campo:'Primera'}]},
    {...base,name_campo:'NOTAS',aleas_campo:'Notas <img src=x>',tipo_campo:'TEXT',campo_tip:'2'},
    {...base,name_campo:'BLOQUEADO',aleas_campo:'No editable',disable_campo:0}
   ];
   return popup._AddCotntrolSearch();
  });
  assert.equal(built,'YES');
  assert.equal(await page.locator('#CATEGORIA_advanced').evaluate(el=>el.tagName),'SELECT');
  assert.deepEqual(await page.locator('#CATEGORIA_advanced_operator option').evaluateAll(nodes=>nodes.map(node=>node.value)),['Igual']);
  assert.equal(await page.locator('#NOTAS_advanced').evaluate(el=>el.tagName),'TEXTAREA');
  assert.equal(await page.locator('label[for="NOTAS_advanced"] img').count(),0);
  assert.equal(await page.locator('label[for="NOTAS_advanced"]').textContent(),'Notas <img src=x>');
  assert.equal(await page.locator('#BLOQUEADO_advanced').isDisabled(),true);
  await page.locator('#CATEGORIA_advanced').selectOption('0');
  await page.locator('#NOTAS_advanced_operator').selectOption('Contiene');
  await page.locator('#NOTAS_advanced').fill("ÁRBOL O'BRIEN%_ 000");
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===1);
  assert.deepEqual(await page.evaluate(()=>__queries[0].Filtros),[{Campo:'CATEGORIA',Operador:'Igual',Desde:'0',Hasta:''},{Campo:'NOTAS',Operador:'Contiene',Desde:"ÁRBOL O'BRIEN%_ 000",Hasta:''}]);
  await page.locator('#Button_restore_gabinete').click();
  assert.equal(await page.locator('#CATEGORIA_advanced').inputValue(),'');
  assert.equal(await page.locator('#NOTAS_advanced').inputValue(),'');
  assert.equal(await page.locator('#NOTAS_advanced_operator').inputValue(),'Igual');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Chromium: seleccion general nativa conserva una entrega y elimina opciones consumidas',async()=>{
 const {browser,page,errors}=await fixture();try{
  await page.evaluate(()=>{
   window.__nativeSelections=[];const app=Doc135EnsureApp(),input=document.getElementById('textBox_buequeda_general_gabinete');
   app.suggestionCleanups.push(DocuArchiGabinete.bindAutocomplete(input,{suggestions:async()=>({Estado:'Ready',Sugerencias:['00051001','00051002']})},app.state,value=>__nativeSelections.push(value)));
  });
  await page.locator('#textBox_buequeda_general_gabinete').fill('0005');
  await page.waitForFunction(()=>document.querySelectorAll('#textBox_buequeda_general_gabinete_doc135_suggestions option').length===2);
  assert.equal(await page.locator('#textBox_buequeda_general_gabinete').getAttribute('list'),'textBox_buequeda_general_gabinete_doc135_suggestions');
  // The browser-native popup stays browser-owned; exercise its public change event contract.
  await page.evaluate(()=>{const input=document.getElementById('textBox_buequeda_general_gabinete');input.value='00051002';input.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.deepEqual(await page.evaluate(()=>__nativeSelections),['00051002']);
  assert.equal(await page.locator('#textBox_buequeda_general_gabinete_doc135_suggestions option').count(),0);
  await page.evaluate(()=>DocuArchiGabineteApp.disposeSuggestions());
  assert.equal(await page.locator('#textBox_buequeda_general_gabinete').getAttribute('list'),null);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


test('Chromium: aviso de error largo no desplaza el clic de Buscar ni Cerrar en avanzada',async()=>{
 const {browser,page,errors}=await fixture();try{
  await modern(page);const input=page.locator('#MATRICULA_advanced');
  await page.evaluate(()=>{DocuArchiGabineteApp.client.suggestions=async()=>({Estado:'Error',Correlacion:'diag-long',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'No fue posible consultar. Revise el criterio y vuelva a intentarlo. '.repeat(8)}});});
  for(const size of [{width:1280,height:900},{width:390,height:844}]){
   await page.setViewportSize(size);await page.evaluate(()=>jQuery('#modal_option_search_gabinete').modal('show'));await page.waitForTimeout(350);
   await input.fill('');await input.fill('1254');await page.waitForFunction(()=>document.getElementById('MATRICULA_advanced_doc135_hint').textContent.includes('diag-long'));
   const before=await page.evaluate(()=>__queries.length);await page.locator('#Button_search_gabinete').click();await page.waitForFunction(n=>__queries.length===n+1,before);
   await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();await page.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


test('Chromium: resumen aplicado distingue avanzada Igual Contiene Rango del Prefijo general sin aplicar',async()=>{
 const {browser,page,errors}=await fixture();try{
  await page.locator('#doc135_search_mode').selectOption('Prefijo');await page.locator('#textBox_buequeda_general_gabinete').fill('BORRADOR GENERAL');
  await modern(page);const name=page.locator('#RAZONSOCIAL_advanced');await name.fill("CELESTE O'BRIEN%_");
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===1);
  const hint=page.locator('#doc135_query_hint'),caption=page.locator('#doc135_criteria_value');
  assert.match(await hint.textContent(),/controles generales.*no se han aplicado/i);assert.match(await caption.textContent(),/^Búsqueda avanzada/);
  assert.match(await caption.textContent(),/Igual/);assert.doesNotMatch(await caption.textContent(),/Empieza por|BORRADOR GENERAL/);
  assert.equal(await page.locator('#doc135_search_mode').inputValue(),'Prefijo');assert.equal(await page.locator('#textBox_buequeda_general_gabinete').inputValue(),'BORRADOR GENERAL');
  await page.locator('#RAZONSOCIAL_advanced_operator').selectOption('Contiene');
  assert.equal(await page.locator('#doc135_criteria').getAttribute('hidden'),'');assert.equal(await page.evaluate(()=>DocuArchiGabineteApp.state.rows.length),0);
  await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();await page.locator('#modal_option_search_gabinete').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>__queries.length),1);
  await page.evaluate(()=>jQuery('#modal_option_search_gabinete').modal('show'));await page.waitForTimeout(350);assert.equal(await name.inputValue(),"CELESTE O'BRIEN%_");
  assert.match(await page.locator('.doc135-search-intro').textContent(),/solo al pulsar Buscar/);
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===2);assert.match(await caption.textContent(),/Contiene/);assert.match(await hint.textContent(),/no se han aplicado/);
  await name.fill('');await page.locator('#MATRICULA_advanced_operator').selectOption('Rango');await page.locator('#MATRICULA_advanced').fill('10');await page.locator('#MATRICULA_advanced_par').fill('20');
  await page.locator('#Button_search_gabinete').click();await page.waitForFunction(()=>__queries.length===3);assert.match(await caption.textContent(),/Entre · 10 — 20/);
  assert.deepEqual(await page.evaluate(()=>__queries.map(q=>q.Filtros.map(f=>f.Operador))),[['Igual'],['Contiene'],['Rango']]);
  assert.equal(await page.locator('#doc135_search_mode').inputValue(),'Prefijo');
  await page.locator('#Button_restore_gabinete').click();assert.equal(await page.locator('#doc135_criteria').getAttribute('hidden'),'');assert.match(await hint.textContent(),/Para acotar/);assert.equal(await page.evaluate(()=>__queries.length),3);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
