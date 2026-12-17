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
  await page.setContent('<div id="parent_workflow">'+markup+'</div>');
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
  assert.deepEqual(await page.evaluate(()=>window.__requests.map(request=>request.CampoTexto)),['MATRICULA','NITCEDULA']);assert.deepEqual(errors,[]);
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
