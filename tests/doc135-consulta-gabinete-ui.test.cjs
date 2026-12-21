'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const acorn=require('../tools/opsxj/node_modules/acorn');
const {JSDOM}=require('../tools/opsxj/node_modules/jsdom');
const {QueryState}=require('../js/Docuarchi/consulta-gabinete-state');
const {QueryClient,bindAutocomplete}=require('../js/Docuarchi/consulta-gabinete-client');
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const criteria=()=>({TipoConsulta:'General',Termino:'FIXTURE',TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}});
const response=(id,more=false)=>({Estado:'Ready',Filas:[{ID:id,DBT:0}],Columnas:[],TieneMas:more,CursorSiguiente:more?'cursor-'+id:null});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function readActionsBrowser() {
 const {chromium}=require('../tools/e2e/node_modules/@playwright/test');
 const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.abort());
  const parsed=new JSDOM(fs.readFileSync(path.join(__dirname,'../Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
  const detail=parsed.window.document.getElementById('doc135_detail').outerHTML;
  const viewer=parsed.window.document.getElementById('modal_visor_migracion_documento').outerHTML;parsed.window.close();
  await page.setContent('<main id="parent_workflow"><button id="fixture-detail" class="active_view_detail_row">Detalle</button><button id="fixture-view" class="active_view_document">Ver</button><button id="fixture-versions" class="active_view_version">Versiones</button>'+detail+viewer+'</main>');
  await page.addStyleTag({path:path.join(__dirname,'../bootstrap/css/bootstrap.min.css')});
  for(const file of ['js/ui/jquery-3.4.1.min.js','bootstrap/js/bootstrap.min.js','js/Docuarchi/consulta-gabinete-state.js','js/Docuarchi/consulta-gabinete-detail.js'])await page.addScriptTag({path:path.join(__dirname,'..',file)});
  await page.evaluate(()=>{
   const state=new window.DocuArchiGabinete.QueryState();state.open({id:37,name:'A'});
   window.__actions={calls:[],versions:[],messages:[],deferViewer:false};
   window.DocuArchiGabineteApp={state,table:{updateControls(){},message(value){window.__actions.messages.push(value);}}};
  });
  const source=fs.readFileSync(path.join(__dirname,'../js/Docuarchi/WebFormDaPrincipal.js'),'utf8');
  const names=['Doc135CurrentDocument','Doc135CloseRelatedViews','Doc135EnsureApp','EventActivaVisualizaDocumento','EvenActivaVersionadoDocumento','EventExtenOperateEvent'];
  const declarations=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(node=>(node.type==='FunctionDeclaration'&&names.includes(node.id.name))||(node.type==='VariableDeclaration'&&node.declarations.some(value=>names.includes(value.id.name)))||(node.type==='ExpressionStatement'&&node.expression.type==='AssignmentExpression'&&node.expression.left.object?.name==='window'&&node.expression.left.property?.name==='operateEvents'));
  await page.addScriptTag({content:`let IdGabineteConsulta=999;let NombreGabineteConsulta='OTRO';
   const asmxClient={use(){return this;},call(method,payload){window.__actions.calls.push({method,payload});const result={error:false,message:'YES',data:[{url_iframe:'about:blank#documento-'+payload.Parameter[0].IdImagen}]};return window.__actions.deferViewer?new Promise(resolve=>window.__actions.resolveViewer=()=>resolve(result)):Promise.resolve(result);}};
   const ShowListVersionDocumento=async options=>{window.__actions.versions.push(options);return window.__actions.versionResult;};
   ${declarations.map(node=>source.slice(node.start,node.end)).join('\n')}
   window.DocuArchiGabineteApp.clearRelatedViews=Doc135CloseRelatedViews;
   window.__setReadPage=async(id,name='A')=>{const app=window.DocuArchiGabineteApp;if(app.state.cabinet.name!==name)app.state.open({id:name==='A'?37:38,name});await app.state.query({query:async()=>({Estado:'Ready',Filas:[{ID:id,DBT:0,ESTADO_FIRMA_DIGITAL:1,NOMBRE:'<img src=x onerror="window.__injected=true">',INTERNO:'privado'}],Columnas:[{field:'NOMBRE',title:'Nombre',visible:true,viisble_sql:1},{field:'INTERNO',visible:false,viisble_sql:1}],TieneMas:false})},{TipoConsulta:'General',Termino:'fixture',TamanoPagina:50,Orden:{Campo:'ID',Direccion:'DESC'}});const row=app.state.rows[0];window.__row=row;for(const [id,action] of [['fixture-detail','active_view_detail_row'],['fixture-view','active_view_document'],['fixture-versions','active_view_version']])document.getElementById(id).onclick=e=>window.operateEvents['click .'+action](e,null,row,0);};
   window.__retainedRead=()=>{const row=window.__row;return()=>window.operateEvents['click .active_view_document']({preventDefault(){}},null,row,0);};`});
  return {browser,page,errors};
 } catch(error){await browser.close();throw error;}
}

test('Chromium: las dependencias jQuery UI del ASPX eliminan una vez y conservan sus widgets',async()=>{
 const root=path.resolve(__dirname,'..'),markup=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
 const scripts=Array.from(markup.window.document.querySelectorAll('script[src]'),node=>node.getAttribute('src')).filter(src=>/jquery-3\.4\.1|jquery-ui.*\.js|jquery\.ui\.core\.js/.test(src));markup.window.close();
 const {chromium}=require('../tools/e2e/node_modules/@playwright/test');const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',route=>route.abort());
  await page.setContent('<div id="fixture-remove"></div><div id="fixture-dialog"><input id="fixture-focus"></div><input id="fixture-auto"><input id="fixture-date"><div id="fixture-drag" style="position:absolute;left:20px;top:250px;width:100px;height:40px;background:gray">Mover</div>');
  await page.addStyleTag({path:path.join(root,'js/jquery-ui-1.12.1.custom/jquery-ui.min.css')});
  for(const src of scripts)await page.addScriptTag({path:path.resolve(root,'Docuarchi',src.split('?')[0])});
  assert.equal(await page.evaluate(()=>jQuery.ui.version),'1.12.1');
  const removed=await page.evaluate(()=>{let count=0;jQuery('#fixture-remove').on('remove',()=>count++).remove();return count;});
  assert.equal(removed,1,'removing a node must emit one remove event rather than two cleanData wrappers');
  await page.evaluate(()=>jQuery('#fixture-dialog').dialog({autoOpen:true,modal:false}));
  assert.equal(await page.evaluate(()=>jQuery('#fixture-dialog').dialog('isOpen')),true);await page.locator('#fixture-focus').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.activeElement.id==='fixture-focus');
  await page.evaluate(()=>jQuery('#fixture-dialog').dialog('close'));assert.equal(await page.evaluate(()=>jQuery('#fixture-dialog').dialog('isOpen')),false);
  await page.evaluate(()=>jQuery('#fixture-auto').autocomplete({source:['MERCANTIL','ESAL'],minLength:1}).val('MER').autocomplete('search','MER'));
  assert.match(await page.locator('.ui-autocomplete').textContent(),/MERCANTIL/);await page.evaluate(()=>jQuery('#fixture-auto').autocomplete('destroy'));
  assert.equal(await page.evaluate(()=>{jQuery('#fixture-date').datepicker({dateFormat:'yy-mm-dd'}).datepicker('setDate',new Date(2026,11,16));return jQuery('#fixture-date').val();}),'2026-12-16');
  await page.evaluate(()=>jQuery('#fixture-drag').draggable({containment:'window'}));const before=await page.locator('#fixture-drag').boundingBox();
  await page.mouse.move(before.x+20,before.y+20);await page.mouse.down();await page.mouse.move(before.x+100,before.y+55,{steps:5});await page.mouse.up();
  const after=await page.locator('#fixture-drag').boundingBox();assert.ok(Math.abs(after.x-before.x-80)<=1&&Math.abs(after.y-before.y-35)<=1,'real mouse gesture moves the draggable');
  assert.deepEqual(errors,[]);
 } finally {await browser.close();}
});

test('Chromium: general_code_java registra una sola respuesta por Escape y clic en Gabinetes',async()=>{
 const root=path.resolve(__dirname,'..'),markup=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
 const scripts=Array.from(markup.window.document.querySelectorAll('script[src]'),node=>node.getAttribute('src')).filter(src=>/jquery-3\.4\.1|general_code_java\.js/.test(src));markup.window.close();
 const {chromium}=require('../tools/e2e/node_modules/@playwright/test');const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',route=>route.abort());
  await page.setContent('<input id="fixture-input"><div id="myDropdown" class="show_filter"></div><button type="button" id="fixture-outside">Fuera</button>');
  await page.evaluate(()=>{window.__removeCount=0;const remove=DOMTokenList.prototype.remove;DOMTokenList.prototype.remove=function(...values){if(this===document.getElementById('myDropdown').classList&&values.includes('show_filter'))window.__removeCount++;return remove.apply(this,values);};});
  for(const src of scripts)await page.addScriptTag({path:path.resolve(root,'Docuarchi',src.split('?')[0])});
  await page.locator('#fixture-input').focus();await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.__removeCount),1,'one document keydown listener');
  await page.evaluate(()=>{window.__removeCount=0;document.getElementById('myDropdown').classList.add('show_filter');});
  await page.locator('#fixture-outside').click();assert.equal(await page.evaluate(()=>window.__removeCount),1,'one document click listener');assert.deepEqual(errors,[]);
 } finally {await browser.close();}
});

test('Chromium: Microsoft Ajax real no multiplica endRequest tras 1, 3 o 10 cargas y admite postback sin elemento',async()=>{
 const root=path.resolve(__dirname,'..'),markup=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
 const inline=Array.from(markup.window.document.querySelectorAll('script:not([src])'),node=>node.textContent).find(code=>code.includes('ApplicationLoadHandler'));markup.window.close();assert.ok(inline);
 const extract="Add-Type -AssemblyName System.Web.Extensions; $assemblyDoc135=[System.Web.UI.ScriptManager].Assembly; $itemsDoc135=@(); foreach($nameDoc135 in @('MicrosoftAjax.js','MicrosoftAjaxWebForms.js')){$readerDoc135=New-Object IO.StreamReader($assemblyDoc135.GetManifestResourceStream($nameDoc135));try{$itemsDoc135+=@{name=$nameDoc135;code=$readerDoc135.ReadToEnd()}}finally{$readerDoc135.Dispose()}}; @{assembly=$assemblyDoc135.Location;scripts=$itemsDoc135}|ConvertTo-Json -Depth 4 -Compress";
 const runtime=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command',extract],{encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024}));
 const {chromium}=require('../tools/e2e/node_modules/@playwright/test');const browser=await chromium.launch({headless:true});
 try {
  for(const loads of [1,3,10]) {
   const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',route=>route.abort());
   await page.setContent('<form id="form1"><input id="fixture-focus"><button type="button" id="ButtonConsultar">Prueba</button><div id="progres_bar" style="display:none"></div></form>');
   for(const script of runtime.scripts)await page.addScriptTag({content:script.code});
   await page.evaluate(()=>{
    window.__lifecycle={resize:0,popup:0,shown:0,hidden:0,alerts:[]};window.alert=value=>window.__lifecycle.alerts.push(value);
    window.auto_zise_docuarchi=()=>window.__lifecycle.resize++;window.auto_zise_popup_consulta=()=>window.__lifecycle.popup++;
    window.posicion_update_pogres=()=>{window.__lifecycle.shown++;document.getElementById('progres_bar').style.display='block';};
    window.progres_hiden=()=>{window.__lifecycle.hidden++;document.getElementById('progres_bar').style.display='none';};
    Sys.WebForms.PageRequestManager._initialize('ScriptManager1','form1',[],[],[],90,'');
   });
   await page.addScriptTag({content:inline});
   await page.evaluate(count=>{for(let i=0;i<count;i++)Sys.Application.raiseLoad();},loads);await page.locator('#fixture-focus').focus();
   await page.evaluate(()=>{
    const manager=Sys.WebForms.PageRequestManager.getInstance(),handler=manager._get_eventHandlerList().getHandler('initializeRequest');
    handler(manager,new Sys.WebForms.InitializeRequestEventArgs(new Sys.Net.WebRequest(),document.getElementById('ButtonConsultar'),null));
    manager._endPostBack(null,new Sys.Net.XMLHttpExecutor(),null);
   });
   assert.deepEqual(await page.evaluate(()=>({resize:__lifecycle.resize,popup:__lifecycle.popup,hidden:__lifecycle.hidden,alerts:__lifecycle.alerts})),{resize:1,popup:1,hidden:1,alerts:[]},'one endRequest callback after '+loads+' loads');
   assert.equal(await page.locator('#progres_bar').evaluate(node=>node.style.display),'none');assert.equal(await page.evaluate(()=>document.activeElement.id),'fixture-focus');
   await page.evaluate(()=>Sys.WebForms.PageRequestManager.getInstance()._endPostBack(null,new Sys.Net.XMLHttpExecutor(),null));
   assert.equal(await page.evaluate(()=>__lifecycle.popup),1,'completion without a new initialization cannot reuse the previous element');
   await page.evaluate(()=>{
    const manager=Sys.WebForms.PageRequestManager.getInstance();manager._get_eventHandlerList().getHandler('initializeRequest')(manager,new Sys.WebForms.InitializeRequestEventArgs(new Sys.Net.WebRequest(),null,null));manager._endPostBack(null,new Sys.Net.XMLHttpExecutor(),null);
   });
   assert.deepEqual(await page.evaluate(()=>__lifecycle.alerts),[],'programmatic postback without an element is valid');assert.deepEqual(errors,[]);await page.close();
  }
  const evidence=path.join(root,'.tmp','doc135-implementation','webforms-runtime-evidence.json');
  fs.mkdirSync(path.dirname(evidence),{recursive:true});
  fs.writeFileSync(evidence,JSON.stringify({level:'framework_browser_component',assemblySha256:crypto.createHash('sha256').update(fs.readFileSync(runtime.assembly)).digest('hex'),resources:runtime.scripts.map(script=>({name:script.name,sha256:crypto.createHash('sha256').update(script.code).digest('hex')})),loads:[1,3,10],limitations:['Eventos de framework con transporte controlado; no hay peticion ni HTML generado por IIS.']},null,2));
 } finally {await browser.close();}
});

test('Chromium: detalle y visor usan el documento vigente al paginar y cambiar gabinete',async()=>{
 const h=await readActionsBrowser();try {
  await h.page.evaluate(()=>window.__setReadPage(1));await h.page.locator('#fixture-detail').click();
  await h.page.locator('#doc135_detail.show').waitFor();
  assert.match(await h.page.locator('[data-doc135-detail-title]').textContent(),/A — documento 1/);
  assert.equal(await h.page.locator('#doc135_detail tbody tr').count(),1);assert.equal(await h.page.locator('#doc135_detail img').count(),0);
  assert.equal(await h.page.evaluate(()=>window.__injected),undefined);
  await h.page.locator('#doc135_detail [data-dismiss]').first().click();await h.page.locator('#doc135_detail.show').waitFor({state:'hidden'});
  await h.page.evaluate(()=>window.__setReadPage(2));await h.page.locator('#fixture-view').click();
  await h.page.locator('#modal_visor_migracion_documento.show').waitFor();
  assert.match(await h.page.locator('#h_title_gabinete_image_migracion').innerText(),/DOCUMENTO\s*: 2\s+GABINETE : A/);
  assert.deepEqual(await h.page.evaluate(()=>window.__actions.calls[0].payload.Parameter[0]),{IdGabinete:37,NombreGabinete:'A',IdImagen:2});
  assert.equal(await h.page.locator('#Iframe_visor_migracion_documento').getAttribute('src'),'about:blank#documento-2');
  await h.page.evaluate(()=>{window.DocuArchiGabineteApp.clearRelatedViews();window.__oldRead=window.__retainedRead();});
  await h.page.evaluate(()=>window.__setReadPage(3,'B'));await h.page.evaluate(()=>window.__oldRead());
  assert.equal(await h.page.evaluate(()=>window.__actions.calls.length),1);
  await h.page.evaluate(()=>{window.__finalShown=new Promise(resolve=>window.jQuery('#modal_visor_migracion_documento').one('shown.bs.modal.fixture',()=>resolve(true)));});
  await h.page.locator('#fixture-view').click();await h.page.evaluate(()=>window.__finalShown);
  assert.equal(await h.page.locator('#modal_visor_migracion_documento').evaluate(node=>node.classList.contains('show')),true);
  assert.deepEqual(await h.page.evaluate(()=>window.__actions.calls[1].payload.Parameter[0]),{IdGabinete:38,NombreGabinete:'B',IdImagen:3});
  assert.deepEqual(h.errors,[]);
 } finally {await h.browser.close();}
});

test('Chromium: visor tardio y versiones conservan contexto sin cargar Migracion',async()=>{
 const h=await readActionsBrowser();try {
  await h.page.evaluate(()=>window.__setReadPage(1));await h.page.evaluate(()=>{window.__actions.deferViewer=true;});
  await h.page.locator('#fixture-view').click();await h.page.waitForFunction(()=>typeof window.__actions.resolveViewer==='function');
  await h.page.evaluate(()=>window.__setReadPage(2));await h.page.evaluate(()=>window.__actions.resolveViewer());
  assert.equal(await h.page.locator('#modal_visor_migracion_documento').evaluate(node=>node.classList.contains('show')),false);
  assert.notEqual(await h.page.locator('#Iframe_visor_migracion_documento').getAttribute('src'),'about:blank#documento-1');
  await h.page.locator('#fixture-versions').click();await h.page.waitForFunction(()=>window.__actions.versions.length===1);
  assert.deepEqual(await h.page.evaluate(()=>({id:window.__actions.versions[0].IdImagen,cabinet:window.__actions.versions[0].Gabinete,current:window.__actions.versions[0].ContextIsCurrent()})),{id:2,cabinet:'A',current:true});
  assert.deepEqual(await h.page.evaluate(()=>window.__actions.messages),[]);
  await h.page.evaluate(()=>window.__setReadPage(3,'B'));
  assert.equal(await h.page.evaluate(()=>window.__actions.versions[0].ContextIsCurrent()),false);
  assert.equal(await h.page.evaluate(()=>typeof window.JSPopupBusquedaMigracion),'undefined');assert.deepEqual(h.errors,[]);
 } finally {await h.browser.close();}
});

test('biblioteca de tabla ausente deja error visible, sin filas operables ni mensaje tecnico',async()=>{
 const h=tableHarness({query:async()=>response(1)});
 try {
  delete h.tablePlugin.bootstrapTable;
  const result=await h.table.run(criteria());
  assert.equal(h.state.phase,'error');assert.equal(h.state.rows.length,0);
  assert.match(result,/No fue posible cargar la tabla de resultados.*Recargue/);
  assert.match(h.dom.window.document.getElementById('doc135_status').textContent,/Recargue/);
  assert.equal(h.dom.window.document.getElementById('doc135_status').classList.contains('text-danger'),true);
  assert.equal(h.dom.window.document.getElementById('table_consulta_gabinete').getAttribute('aria-busy'),'false');
 } finally {h.table.dispose();h.dom.window.close();}
});

test('una consulta nueva cierra vistas relacionadas solo de la instancia vigente',async()=>{
 const h=tableHarness({query:async()=>response(1)});let closed=0;
 h.dom.window.DocuArchiGabineteApp={state:h.state,clearRelatedViews(){closed++;}};
 await h.table.run(criteria());assert.equal(closed,1);
 h.dom.window.DocuArchiGabineteApp={state:new QueryState(),clearRelatedViews(){closed++;}};
 await h.table.run(criteria());assert.equal(closed,1);h.table.dispose();h.dom.window.close();
});

function tableHarness(client) {
 const dom=new JSDOM('<div id="doc135_status"></div><button id="doc135_next"></button><button id="doc135_previous"></button><button id="doc135_first"></button><select id="doc135_page_size"><option value="50">50</option><option value="100">100</option></select><table id="table_consulta_gabinete"></table><div id="contenido_table_boot_migracion"></div>');
 const tablePlugin={options:null,destroyed:0,on(){return this;},off(){return this;},data(){return this.options;},empty(){return this;},bootstrapTable(argument){if(argument==='destroy'){this.options=null;this.destroyed++;}else if(typeof argument==='object')this.options=argument;return this;}};
 const state=new QueryState();state.open({id:37,name:'FIXTURE'});
 const scope={window:dom.window,AbortController,setTimeout:()=>0,clearTimeout,console};
 dom.window.jQuery=()=>tablePlugin;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/Docuarchi/consulta-gabinete-state.js'),'utf8'),scope);
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/Docuarchi/consulta-gabinete-client.js'),'utf8'),scope);
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/Docuarchi/consulta-gabinete-table.js'),'utf8'),scope);
 const table=new dom.window.DocuArchiGabinete.QueryTable(state,client);
 return {dom,state,table,tablePlugin};
}

async function indexHarness({selectedIds=[1],initialId=1,moduleName='DOCUARCHI',confirmation=null,call=null}={}) {
 const dom=new JSDOM('<button id="btn_indice_Batch_gabinete_001"></button><table id="table_consulta_gabinete" data-unique-id="ID"></table>');
 const state=new QueryState();state.open({id:37,name:'FIXTURE'});
 await state.query({query:async()=>({...response(1),Filas:[1,2,3].map(ID=>({ID,NOMBRE:'ANTES'})),Columnas:[{field:'ID',viisble_sql:1},{field:'NOMBRE',viisble_sql:1,visible:true}]})},criteria());
 const rows=state.rows.map(row=>({...row})),record={calls:[],alerts:[],confirmations:0,updates:0,selected:rows.filter(row=>selectedIds.includes(row.ID))};
 const plugin={attr:()=> 'ID',bootstrapTable(method,value){
  if(method==='getSelections')return record.selected;
  if(method==='getRowByUniqueId')return rows.find(row=>row.ID===value);
  if(method==='updateByUniqueId'){record.updates++;Object.assign(rows.find(row=>row.ID===value.id),value.row);}
  if(method==='uncheckBy')record.selected=record.selected.filter(row=>!value.values.includes(row[value.field]));
  return this;
 }};
 const jquery=()=>plugin;jquery.extend=(_,defaults,options)=>({...defaults,...options});
 const app={state,table:{updateControls(){}}};dom.window.DocuArchiGabineteApp=app;
 const scope={window:dom.window,document:dom.window.document,$:jquery,console,Event:dom.window.Event,AsmxServicesConfig:{},delete_alert_boot(){},alert_bot:(message,kind,container)=>{record.alerts.push(message);(record.alertTargets||=[]).push(container);},SpinnerManager:class{mostrarProgresBar(){}showOnButton(){}hideOnButton(){}ocultarProgresBar(){}},
  ASMXClient:class{use(){return this;}async call(method,payload){record.calls.push(payload.Parameter[0]);return call?call(method,payload):{error:false,message:'YES',data:[{CamposUpdateIndiceBach:[{VombreCampo:'NOMBRE',TipoCampo:'VARCHAR',ValorCampo:'DESPUES'}]}]};}},
  JSPopupConfirmInit:async()=>{record.confirmations++;return confirmation?confirmation():{ReSulTPopup:'YES'};},
  JSProgresBarBoot:async options=>{for(const item of options.OptionItemSelect){const result=await options.ObjectComponente._ActualizaIndiceBatch(item);if(result!=='YES')return result;}return 'YES';}
 };
 const helper=fs.readFileSync(path.join(__dirname,'../js/table_boo/table_boot_config.js'),'utf8');
 const declarations=acorn.parse(helper,{ecmaVersion:'latest'}).body.filter(node=>(node.type==='FunctionDeclaration'&&node.id.name==='buildFieldsToUpdate')||(node.type==='VariableDeclaration'&&node.declarations.some(value=>value.id.name==='updateRecordById')));
 vm.runInNewContext(declarations.map(node=>helper.slice(node.start,node.end)).join('\n')+'\n'+fs.readFileSync(path.join(__dirname,'../js/Docuarchi/JSIndiceGabinete.js'),'utf8')+'\nglobalThis.IndexComponent=JSindiceGabinete;',scope);
 const component=new scope.IndexComponent({NameModulo:moduleName,NameTable:'table_consulta_gabinete',IdGabineteConsulta:37,NombreGabineteConsulta:'FIXTURE',IdmagenGabinete:initialId,NameAsmxUpdaTeIndice:'ServiceActualizaIndiceBatchGabinete'});
 const collect=component._SolicitaDatosControlIndiceBatch.bind(component);
 component._SolicitaDatosControlIndiceBatch=async()=> 'YES';component._ToggleModal=async()=> 'YES';
 const click=()=>component._EventElementClickPromiseIndex({currentTarget:dom.window.document.getElementById('btn_indice_Batch_gabinete_001')});
 return {dom,state,component,record,rows,click,collect};
}

test('colector de indices DOCUARCHI conserva apostrofes sin cambiar el contrato de otros modulos',async()=>{
 for(const moduleName of ['DOCUARCHI','WORKFLOW']) {
  const h=await indexHarness({moduleName});
  try {
   const input=h.dom.window.document.createElement('input');input.id='fixture-index';input.className=h.component.settings.NameEspaceControl;input.value="O'BRIEN CONSTITUCIÓN %_";
   const attrs={atrib_aleas_c:'Nombre',atrib_campo_o:'0',atrib_campo_n:'NOMBRE',atrib_campo_v:'',atrib_campo_nl:'1',atrib_campo_tip:'',atrib_campo_id:'0',atrib_campo_t:'VARCHAR',atrib_campo_tbl:'',atrib_control_tip_correo:'0',atrib_name_campo_id:'',atrib_drow_name_control_id:'',atrib_tom_alow:'null'};
   for(const [name,value] of Object.entries(attrs))input.setAttribute(name,value);
   const check=h.dom.window.document.createElement('input');check.type='checkbox';check.id='chek_item_'+input.id;check.checked=true;
   h.dom.window.document.body.append(input,check);h.component._ElementDangerAlertClearClass=async()=>{};
   assert.equal(await h.collect(),'YES');
   const value=moduleName==='DOCUARCHI'?input.value:input.value.replace("'",'');
   assert.equal(h.component.ArregloEstructuraControlesAsignados[0].value_campo,value);
   assert.equal(h.component.ArregloEstructuraControlesAsignados[0].texto_campo,value);
  } finally {h.dom.window.close();}
 }
});

test('apertura de indice individual y batch usa gabinete vigente y rechaza filas retenidas',async()=>{
 const state=new QueryState();state.open({id:37,name:'ACTUAL'});await state.query({query:async()=>response(1)},criteria());
 const opened=[],record={selected:[state.rows[0]]};
 const source=fs.readFileSync(path.join(__dirname,'../js/Docuarchi/WebFormDaPrincipal.js'),'utf8');
 const names=['Doc135CurrentDocument','Doc135EnsureApp','EventActivaIdiceBatch','EventActivaMultplexIndexBatch'];
 const declarations=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(node=>(node.type==='FunctionDeclaration'&&names.includes(node.id.name))||(node.type==='VariableDeclaration'&&node.declarations.some(value=>names.includes(value.id.name))));
 const scope={window:{DocuArchiGabineteApp:{state}},ID_GABINETE_CONSULTA:999,NOMBRE_GABINETE_CONSULTA:'OTRO',
  $:()=>({bootstrapTable:()=>record.selected}),JSindiceGabinete:class{constructor(options){opened.push(options);}async _LoadIndexGabinete(){return 'YES';}}
 };
 vm.runInNewContext(declarations.map(node=>source.slice(node.start,node.end)).join('\n')+'\nglobalThis.sut={one:EventActivaIdiceBatch,many:EventActivaMultplexIndexBatch};',scope);
 assert.equal(await scope.sut.one(1),'YES');assert.equal(await scope.sut.many(),'YES');
 for(const options of opened){assert.equal(options.IdGabineteConsulta,37);assert.equal(options.NombreGabineteConsulta,'ACTUAL');assert.equal(options.IdmagenGabinete,1);}
 await state.query({query:async()=>response(2)},criteria());
 assert.match(await scope.sut.one(1),/página vigente/);assert.match(await scope.sut.many(),/página vigente/);assert.equal(opened.length,2);
 record.selected=[state.rows[0]];assert.equal(await scope.sut.many(),'YES');
 state.open({id:38,name:'NUEVO'});assert.match(await scope.sut.many(),/página vigente/);assert.equal(opened.length,3);
 record.selected=[];assert.match(await scope.sut.many(),/seleccionar/);assert.equal(opened.length,3);
});

test('indexacion batch con una fila usa el ID seleccionado al confirmar',async()=>{
 const harness=await indexHarness({selectedIds:[2],initialId:1});await harness.click();
 assert.equal(harness.record.calls.length,1);assert.equal(harness.record.calls[0].IdImagen,2);assert.equal(harness.record.confirmations,1);
 assert.equal(harness.state.actionInFlight,false);harness.dom.window.close();
});

test('indexacion confirmada sincroniza estado, detalle y exportacion con la fila actualizada',async()=>{
 const harness=await indexHarness();await harness.click();
 assert.equal(harness.record.updates,1);assert.equal(harness.state.rows[0].NOMBRE,'DESPUES');assert.equal(harness.state.rows[0].ID,1);
 assert.equal(harness.state.owns(harness.state.rows[0]),true);assert.equal(harness.record.selected.length,0);harness.dom.window.close();
});

test('cancelar indexacion no muta y doble clic no duplica la confirmacion ni la solicitud',async()=>{
 for(const accepted of [false,true]){
  const decision=deferred(),harness=await indexHarness({confirmation:()=>decision.promise});
  const first=harness.click();await sleep(0);await harness.click();
  assert.equal(harness.record.confirmations,1);assert.equal(harness.record.calls.length,0);
  decision.resolve({ReSulTPopup:accepted?'YES':'NO'});await first;
  assert.equal(harness.record.calls.length,accepted?1:0);assert.equal(harness.state.actionInFlight,false);harness.dom.window.close();
 }
});

test('la seleccion capturada no cambia mientras el usuario confirma indexacion',async()=>{
 const decision=deferred(),harness=await indexHarness({confirmation:()=>decision.promise});
 const first=harness.click();await sleep(0);harness.record.selected=[harness.rows[1]];
 decision.resolve({ReSulTPopup:'YES'});await first;
 assert.equal(harness.record.calls.length,1);assert.equal(harness.record.calls[0].IdImagen,1);harness.dom.window.close();
});

test('respuesta tardia de indexacion no escribe una tabla invalidada ni exige repetir la mutacion',async()=>{
 const pending=deferred(),harness=await indexHarness({call:()=>pending.promise});
 const first=harness.click();await sleep(0);assert.equal(harness.record.calls.length,1);harness.state.invalidate();
 pending.resolve({error:false,message:'YES',data:[{CamposUpdateIndiceBach:[{VombreCampo:'NOMBRE',ValorCampo:'TARDIO'}]}]});await first;
 assert.equal(harness.record.updates,0);assert.equal(harness.record.calls.length,1);assert.equal(harness.state.rows.length,0);harness.dom.window.close();
});

test('indexacion parcial desmarca exitos y el reintento solo envia los pendientes',async()=>{
 let failed=true;const harness=await indexHarness({selectedIds:[1,2,3],call:async(_,payload)=>payload.Parameter[0].IdImagen===2&&failed?{error:false,message:'Fallo controlado'}:{error:false,message:'YES',data:[{CamposUpdateIndiceBach:[{VombreCampo:'NOMBRE',ValorCampo:'DESPUES'}]}]}});
 await harness.click();assert.deepEqual(harness.record.calls.map(value=>value.IdImagen),[1,2]);
 assert.ok(harness.record.alerts.some(message=>message.includes('2')));
 assert.deepEqual(harness.record.selected.map(row=>row.ID),[2,3]);failed=false;
 await harness.click();assert.deepEqual(harness.record.calls.map(value=>value.IdImagen),[1,2,2,3]);harness.dom.window.close();
});

test('consumidor de indice ajeno a DOCUARCHI conserva su contrato sin confirmacion nueva',async()=>{
 const harness=await indexHarness({moduleName:'WORKFLOW'});await harness.click();
 assert.equal(harness.record.calls.length,1);assert.equal(harness.record.confirmations,0);assert.equal(harness.record.updates,0);harness.dom.window.close();
});

test('lease terminada deja de autorizar acciones aunque la pagina conserve la generacion',async()=>{
 const state=new QueryState();state.open({id:1,name:'A'});await state.query({query:async()=>response(1)},criteria());
 const old=state.startAction(state.rows);state.finishAction(old);assert.equal(state.actionCurrent(old),false);
 const current=state.startAction(state.rows);state.finishAction(old);assert.equal(state.actionCurrent(current),true);assert.equal(state.actionInFlight,true);
 assert.throws(()=>current.ids.push(7),TypeError);state.finishAction(current);
});

test('tabla pagina, ordena y cambia tamano en servidor; callback de tabla antigua no inicia consultas',async()=>{
 const requests=[];
 const client={query:async request=>{requests.push(request);return {...response(requests.length,true),Columnas:[{field:'ID',viisble_sql:1,sortable:true}]};}};
 const {dom,state,table,tablePlugin}=tableHarness(client);await table.run(criteria());
 assert.equal(tablePlugin.options.pagination,false);assert.equal(tablePlugin.options.uniqueId,'ID');assert.equal(tablePlugin.options.sidePagination,'server');
 const first=state.rows[0],oldSort=tablePlugin.options.onSort;
 dom.window.document.getElementById('doc135_next').click();await sleep(0);assert.equal(requests[1].Cursor,'cursor-1');assert.equal(state.owns(first),false);
 oldSort('ID','desc');await sleep(0);assert.equal(requests.length,2);
 tablePlugin.options.onSort('ID','desc');await sleep(0);assert.equal(requests[2].Orden.Direccion,'DESC');assert.equal(requests[2].Cursor,null);
 const size=dom.window.document.getElementById('doc135_page_size');size.value='100';size.dispatchEvent(new dom.window.Event('change'));await sleep(0);
 assert.equal(requests[3].TamanoPagina,100);assert.equal(requests[3].Cursor,null);assert.ok(tablePlugin.destroyed>=3);table.dispose();dom.window.close();
});

test('adaptador de tabla recorre 5001 filas del servicio sin truncar ni conservar todas las paginas',async()=>{
 const fixture=Array.from({length:5001},(_,index)=>({ID:index+1,NOMBRE:'FIXTURE'}));let calls=0;
 const client={query:async request=>{
  calls++;const start=request.Cursor?Number(request.Cursor):0,end=Math.min(start+request.TamanoPagina,fixture.length);
  return {Estado:start<end?'Ready':'Empty',Filas:fixture.slice(start,end),Columnas:[{field:'ID',viisble_sql:1}],TieneMas:end<fixture.length,CursorSiguiente:end<fixture.length?String(end):null};
 }};
 const {dom,state,table}=tableHarness(client),ids=[];
 await table.run(criteria());
 do{
  ids.push(...state.rows.map(row=>row.ID));assert.ok(state.rows.length<=50);assert.ok(state.history.size<=130);
  if(!state.nextCursor)break;
  await state.next(client,table.hooks);
 }while(true);
 assert.equal(calls,101);assert.equal(ids.length,5001);assert.equal(new Set(ids).size,5001);assert.equal(ids.at(-1),5001);assert.equal(state.rows.length,1);
 assert.match(dom.window.document.getElementById('doc135_status').textContent,/Fin de los resultados/);table.dispose();dom.window.close();
});

test('exportar filtrados captura gabinete vigente y criterio completo sin reutilizar cursor',async()=>{
 let exported,download;
 const client={query:async()=>response(1),prepareExport:async request=>{exported=request;return {Estado:'Ready',ExportId:'a'.repeat(32),Filas:1};},fetch:async(url,options)=>{download={url,options};return {ok:true,redirected:false};}};
 const {dom,state,table}=tableHarness(client);
 const request={...criteria(),Termino:"O'BRIEN",Cursor:'cursor-ajeno'};
 await state.query(client,request);
 await table.exportFiltered();
 assert.equal(exported.IdGabinete,37);
 assert.equal(exported.Termino,"O'BRIEN");
 assert.equal(exported.Cursor,null);
 assert.equal(state.criteria.IdGabinete,undefined);
 assert.equal(state.criteria.Cursor,'cursor-ajeno');
 assert.equal(download.options.method,'HEAD');
 assert.match(dom.window.document.querySelector('iframe').src,/GabineteQueryExport\.ashx\?id=a{32}$/);
 table.dispose();dom.window.close();
});

test('error de preparacion no inicia descarga y error tardio no reemplaza un contexto nuevo',async()=>{
 const pending=deferred();let downloads=0;
 const client={query:async()=>response(1),prepareExport:()=>pending.promise,fetch:async()=>{downloads++;return {ok:true};}};
 const {dom,state,table}=tableHarness(client);await state.query(client,criteria());
 const first=table.exportFiltered();state.open({id:38,name:'B'});table.message('Contexto B');
 pending.resolve({Estado:'Error',Error:{MensajeVisible:'Error de A'}});await first;
 assert.equal(dom.window.document.getElementById('doc135_status').textContent,'Contexto B');assert.equal(downloads,0);
 await state.query(client,criteria());client.prepareExport=async()=>({Estado:'Error',Error:{MensajeVisible:'No tiene permiso de exportacion.'}});
 await table.exportFiltered();assert.equal(downloads,0);assert.match(dom.window.document.getElementById('doc135_status').textContent,/No tiene permiso/);
 table.dispose();dom.window.close();
});

test('exportar pagina usa solo columnas visibles autorizadas y conserva texto literal',async()=>{
 const client={query:async()=>({...response(1),Filas:[{ID:1,NOMBRE:'=1+1',CODIGO:'000123',INTERNO:'privado'}],Columnas:[{field:'state',visible:true,viisble_sql:0},{field:'operate',visible:true,viisble_sql:0},{field:'NOMBRE',title:'Nombre',visible:true,viisble_sql:1},{field:'CODIGO',title:'Código',visible:true,viisble_sql:1},{field:'INTERNO',visible:false,viisble_sql:1}]})};
 const {dom,state,table}=tableHarness(client);let values,filename;
 dom.window.XLSX={utils:{book_new:()=>({}),aoa_to_sheet:rows=>{values=rows;return {};},book_append_sheet(){}},writeFile:(_,name)=>{filename=name;}};
 await state.query(client,criteria());table.exportPage();
 assert.equal(JSON.stringify(values),JSON.stringify([['Nombre','Código'],['=1+1','000123']]));
 assert.equal(filename,'Gabinete-pagina-1.xlsx');
 state.invalidate();values=null;table.exportPage();assert.equal(values,null);table.dispose();dom.window.close();
});

test('Chromium: descarga XLSX real de la pagina vigente y lector independiente verifica contenido y tipos',async()=>{
 const root=path.resolve(__dirname,'..'),cache=path.join(root,'.tmp','doc135-dependencies','xlsx-0.17.1.js');
 const expected='bacc2b047d45357186d226972092616d2b75c99ba1e0d0c7f56b3b6f941c94b7';
 const libraryUrl='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.17.1/xlsx.full.min.js';
 assert.ok(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8').includes('src="'+libraryUrl+'"'),'test uses the library already referenced by the page');
 if(!fs.existsSync(cache)) {
  const asset=await fetch(libraryUrl,{redirect:'error',signal:AbortSignal.timeout(20000)});
  assert.equal(asset.status,200);const bytes=Buffer.from(await asset.arrayBuffer());
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected,'CDN fixture integrity');
  fs.mkdirSync(path.dirname(cache),{recursive:true});fs.writeFileSync(cache,bytes);
 }
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(cache)).digest('hex'),expected,'cached library integrity');
 const directory=fs.mkdtempSync(path.join(root,'.tmp','doc135-page-export-'));
 const compiler=execFileSync('powershell.exe',['-NoProfile','-Command','(Get-Command csc.exe -ErrorAction Stop).Source'],{encoding:'utf8',windowsHide:true}).trim();
 const exe=path.join(directory,'PageWorkbookTests.exe');
 const reader=path.join(root,'bin','ExcelDataReader.dll');fs.copyFileSync(reader,path.join(directory,'ExcelDataReader.dll'));
 execFileSync(compiler,['/nologo','/target:exe','/out:'+exe,...['System.dll','System.Core.dll','System.Data.dll','System.Xml.dll','System.Xml.Linq.dll','System.IO.Compression.dll',reader].map(file=>'/reference:'+file),path.join(__dirname,'Doc135PageExportWorkbookTests.cs')],{windowsHide:true});
 const {chromium}=require('../tools/e2e/node_modules/@playwright/test');const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage(),errors=[],downloads=[];page.on('pageerror',error=>errors.push(error.message));page.on('download',download=>downloads.push(download));
  await page.route('**/*',route=>route.abort());
  const markup=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
  const ids=['doc135_export_page','doc135_next','doc135_previous','doc135_first','doc135_page_size','doc135_status','table_consulta_gabinete'];
  await page.setContent(ids.map(id=>markup.window.document.getElementById(id).outerHTML).join('')+'<div id="contenido_table_boot_migracion"></div>');markup.window.close();
  for(const file of ['js/ui/jquery-3.4.1.min.js','js/Docuarchi/consulta-gabinete-state.js','js/Docuarchi/consulta-gabinete-table.js'])await page.addScriptTag({path:path.join(root,file)});
  await page.addScriptTag({path:cache});
  await page.evaluate(async()=>{
   // Only the table plug-in/ASMX data are boundaries; XLSX and its writeFile are real.
   jQuery.fn.bootstrapTable=function(argument){if(argument==='destroy')this.removeData('bootstrap.table');else if(typeof argument==='object')this.data('bootstrap.table',argument);return this;};
   const state=new DocuArchiGabinete.QueryState();state.open({id:37,name:'FIXTURE'});
   const columns=[{field:'state',visible:true,viisble_sql:0},{field:'operate',visible:true,viisble_sql:0},{field:'ID',visible:false,viisble_sql:1},{field:'NOMBRE',title:'Nombre',visible:true,viisble_sql:1},{field:'CODIGO',title:'Código',visible:true,viisble_sql:1},{field:'MONTO',title:'Monto',visible:true,viisble_sql:1},{field:'FECHA',title:'Fecha',visible:true,viisble_sql:1},{field:'ACTIVO',title:'Activo',visible:true,viisble_sql:1},{field:'VACIO',title:'Vacío',visible:true,viisble_sql:1},{field:'INTERNO',visible:false,viisble_sql:1}];
   const first=[{ID:1,NOMBRE:'=1+1',CODIGO:'000123',MONTO:123.5,FECHA:'2026-12-16',ACTIVO:true,VACIO:null,INTERNO:'privado'},{ID:2,NOMBRE:"O'BRIEN CONSTITUCIÓN 🙂",CODIGO:'001234',MONTO:0,FECHA:'2026-12-17',ACTIVO:false,INTERNO:'privado'}];
   const second=[{ID:3,NOMBRE:'=HYPERLINK("https://example.invalid","x")',CODIGO:'000003',MONTO:3,FECHA:'2026-12-18',ACTIVO:false,INTERNO:'privado'}];
   const client={query:async request=>({Estado:'Ready',Filas:request.Cursor?second:first,Columnas:columns,TieneMas:!request.Cursor,CursorSiguiente:request.Cursor?null:'fixture-page-2'})};
   const table=new DocuArchiGabinete.QueryTable(state,client);window.__export={state,table,columns};
   await state.query(client,{TipoConsulta:'General',Termino:'FIXTURE',TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'}},table.hooks);
  });
  assert.equal(await page.evaluate(()=>XLSX.version),'0.17.1');
  const files=[];
  for(let number=1;number<=2;number++) {
   if(number===2){await page.locator('#doc135_next').click();await page.waitForFunction(()=>window.__export.state.page===1&&window.__export.state.phase==='ready');}
   const waiting=page.waitForEvent('download');await page.locator('#doc135_export_page').click();const download=await waiting;
   assert.equal(download.suggestedFilename(),'Gabinete-pagina-'+number+'.xlsx');assert.equal(await download.failure(),null);
   const file=path.join(directory,'pagina-'+number+'.xlsx');await download.saveAs(file);files.push(file);
  }
  const result=execFileSync(exe,files,{encoding:'utf8',windowsHide:true});assert.match(result,/DOC135_PAGE_XLSX_PASS assertions=\d+/);
  process.stdout.write(result);
  await page.evaluate(()=>{const h=window.__export;h.state.startAction(h.state.rows);h.table.updateControls();h.table.exportPage();});
  assert.equal(await page.locator('#doc135_export_page').isDisabled(),true);await page.waitForTimeout(100);assert.equal(downloads.length,2,'direct export cannot bypass an active mutation');
  await page.evaluate(()=>{const h=window.__export;h.state.finishAction();h.state.columns=[];h.table.updateControls();h.table.exportPage();});
  await page.waitForTimeout(100);assert.equal(downloads.length,2,'no empty workbook without visible authorized columns');
  assert.match(await page.locator('#doc135_status').textContent(),/columnas visibles/);
  await page.evaluate(()=>{const h=window.__export;h.state.columns=h.columns;window.XLSX=undefined;h.table.exportPage();});
  assert.match(await page.locator('#doc135_status').textContent(),/Recargue/);
  await page.evaluate(()=>{const h=window.__export;h.state.invalidate();h.table.updateControls();h.table.exportPage();});
  assert.equal(await page.locator('#doc135_export_page').isDisabled(),true);await page.waitForTimeout(100);assert.equal(downloads.length,2);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(directory,'evidence.json'),JSON.stringify({level:'browser_component_real_download',library:{url:libraryUrl,sha256:expected},readerSha256:crypto.createHash('sha256').update(fs.readFileSync(reader)).digest('hex'),downloads:files.map(file=>({name:path.basename(file),sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')})),result,limitations:['Datos ASMX y plugin de tabla controlados; sin IIS/login/MySQL reales.']},null,2));
 } finally {await browser.close();}
});

test('detalle muestra valores como texto y rechaza una fila de una generacion anterior',async()=>{
 const dom=new JSDOM('<div id="doc135_detail"><h5 data-doc135-detail-title></h5><table><tbody></tbody></table></div>');
 const state=new QueryState();state.open({id:1,name:'A'});let shown=0;
 dom.window.jQuery=()=>({on(){return this;},off(){return this;},modal(){shown++;}});
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/Docuarchi/consulta-gabinete-detail.js'),'utf8'),{window:dom.window});
 await state.query({query:async()=>({...response(1),Filas:[{ID:1,NOMBRE:'<img src=x onerror=alert(1)>',INTERNO:'privado'}],Columnas:[{field:'NOMBRE',title:'Nombre',visible:true,viisble_sql:1},{field:'INTERNO',visible:false,viisble_sql:1},{field:'operate',visible:true,viisble_sql:0}]})},criteria());
 const row=state.rows[0];dom.window.DocuArchiGabinete.showDetail(state,row);
 assert.equal(shown,1);assert.equal(dom.window.document.querySelectorAll('tbody tr').length,1);assert.equal(dom.window.document.querySelectorAll('img').length,0);
 assert.match(dom.window.document.querySelector('td').textContent,/<img/);
 state.open({id:2,name:'B'});dom.window.DocuArchiGabinete.showDetail(state,row);assert.equal(shown,1);dom.window.close();
});

test('inicializar diez veces conserva un solo Enter y evita el postback del formulario',async()=>{
 const dom=new JSDOM('<form><button id="doc135_toggle_search" type="button"></button><div id="doc135_search_controls"></div><input id="textBox_buequeda_general_gabinete"><select id="doc135_search_mode"><option value="Contiene">Contiene</option></select><select id="doc135_search_field"><option value="">Todos</option></select><select id="doc135_page_size"><option value="50">50</option></select></form>');
 let calls=0;
 const jquery=()=>({off(){return this;},on(){return this;},modal(){return this;}});
 const api={QueryState,QueryClient:class{},QueryTable:class{constructor(state){this.state=state;}clear(){}message(){}updateControls(){}async run(){calls++;return 'YES';}}};
 dom.window.DocuArchiGabinete=api;
 const source=fs.readFileSync(path.join(__dirname,'../js/Docuarchi/WebFormDaPrincipal.js'),'utf8');
 const functions=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(node=>(node.type==='FunctionDeclaration'&&['Doc135EnsureApp','Doc135CloseRelatedViews'].includes(node.id.name))||(node.type==='VariableDeclaration'&&node.declarations.some(value=>value.id.name==='EventSolicitaConsultaGeneralGabinete')));
 const scope={window:dom.window,document:dom.window.document,$:jquery,AsmxServicesConfig:{Docuarchi:'/asmx/'}};
 vm.runInNewContext(functions.map(node=>source.slice(node.start,node.end)).join('\n')+'\nglobalThis.ensure=Doc135EnsureApp;',scope);
 for(let i=0;i<10;i++)scope.ensure();
 scope.ensure().state.open({id:1,name:'A'});
 const input=dom.window.document.getElementById('textBox_buequeda_general_gabinete');input.value='FIXTURE';
 const enter=new dom.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});input.dispatchEvent(enter);await sleep(0);
 assert.equal(enter.defaultPrevented,true);assert.equal(calls,1);dom.window.close();
});

test('acciones de eliminacion respetan cancelar, doble clic, contexto y fallos parciales sin repetir exitos',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/Docuarchi/WebFormDaPrincipal.js'),'utf8');
 const action=acorn.parse(source,{ecmaVersion:'latest'}).body.find(node=>node.type==='VariableDeclaration'&&node.declarations.some(value=>value.id.name==='EventActivaEliminarMultiplexRegistros'));
 for(const scenario of ['cancel','stale','partial','double']){
  const state=new QueryState();state.open({id:1,name:'A'});
  await state.query({query:async()=>({...response(1),Filas:[{ID:1},{ID:2},{ID:3}]})},criteria());
  const selected=state.rows.slice(),calls=[],confirmation=deferred();
  const scope={Doc135EnsureApp:()=>({state,table:{updateControls(){}}}),$:()=>({bootstrapTable:()=>selected}),JSPopupConfirmInit:()=>confirmation.promise,ElimnaRegistroDcoumento:async parameters=>{calls.push(parameters[0]);return scenario==='partial'&&parameters[0].IdImagen===2?'Fallo controlado':'YES';}};
  vm.runInNewContext(source.slice(action.start,action.end)+'\nglobalThis.run=EventActivaEliminarMultiplexRegistros;',scope);
  const first=scope.run();
  if(scenario==='double'){assert.match(await scope.run(),/operación en curso/);assert.equal(calls.length,0);}
  if(scenario==='stale')state.close();
  confirmation.resolve({ReSulTPopup:scenario==='cancel'?'NO':'YES'});
  const result=await first;assert.equal(state.actionInFlight,false);
  if(scenario==='cancel'||scenario==='stale')assert.equal(calls.length,0);
  else {
   assert.deepEqual(calls.map(value=>value.IdImagen),[1,2,3]);
   assert.ok(calls.every(value=>value.IdGabinete===1&&value.NombreGabinete==='A'));
   if(scenario==='partial'){assert.match(result,/2/);assert.deepEqual(state.rows.map(row=>row.ID),[2]);}
  }
 }
});

test('respuesta de A y finally antiguos no alteran B',async()=>{
 const state=new QueryState();const a=deferred(),b=deferred();const seen=[],finished=[];
 const hooks={render:()=>seen.push(state.rows[0].ID),finished:()=>finished.push(state.cabinet.id)};
 state.open({id:1,name:'A'});const first=state.query({query:()=>a.promise},criteria(),hooks);
 state.open({id:2,name:'B'});const second=state.query({query:()=>b.promise},criteria(),hooks);
 a.resolve(response(101));assert.equal((await first).stale,true);assert.equal(state.phase,'loading');assert.deepEqual(seen,[]);assert.deepEqual(finished,[]);
 b.resolve(response(202));await second;assert.deepEqual(seen,[202]);assert.deepEqual(finished,[2]);
});
test('la consulta nueva gana al exito o error tardio de la antigua',async()=>{
 for(const fail of [false,true]){
  const state=new QueryState();state.open({id:1,name:'A'});const old=deferred(),fresh=deferred();let errorCalls=0;
  const first=state.query({query:()=>old.promise},criteria(),{error:()=>errorCalls++});
  const second=state.query({query:()=>fresh.promise},criteria());fresh.resolve(response(202));await second;
  if(fail)old.reject(new Error('old failure'));else old.resolve(response(101));await first;
  assert.equal(state.rows[0].ID,202);assert.equal(errorCalls,0);
 }
});
test('cerrar y reabrir el mismo gabinete invalida respuestas y handlers conservados',async()=>{
 const state=new QueryState();state.open({id:1,name:'A'});const old=deferred();const first=state.query({query:()=>old.promise},criteria());
 state.close();state.open({id:1,name:'A'});await state.query({query:async()=>response(2)},criteria());const current=state.rows[0];
 old.resolve(response(1));await first;assert.equal(state.rows[0].ID,2);assert.equal(state.owns(current),true);
 state.invalidate();assert.equal(state.owns(current),false);assert.equal(state.startAction([current]),null);
});
test('una accion vigente bloquea doble envio y consulta; cancelar lease no muta datos',async()=>{
 const state=new QueryState();state.open({id:1,name:'A'});await state.query({query:async()=>response(7)},criteria());
 const row=state.rows[0],lease=state.startAction([row]);assert.ok(lease);assert.equal(state.startAction([row]),null);assert.ok(state.actionCurrent(lease));
 let requests=0;assert.match((await state.query({query:async()=>{requests++;return response(8);}},criteria())).message,/termine/);assert.equal(requests,0);
 state.finishAction();assert.equal(state.rows[0].ID,7);state.open({id:2,name:'B'});assert.equal(state.actionCurrent(lease),false);
});
test('paginacion conserva solo tokens acotados, reinicia orden y limpia seleccion antigua',async()=>{
 const state=new QueryState();state.open({id:1,name:'A'});let id=0;const requests=[];
 const client={query:async request=>{requests.push(request);return response(++id,true);}};
 await state.query(client,criteria());const firstRow=state.rows[0];await state.next(client);assert.equal(requests[1].Cursor,'cursor-1');assert.equal(state.owns(firstRow),false);
 await state.previous(client);assert.equal(requests[2].Cursor,null);assert.equal(state.page,0);
 for(let i=0;i<200;i++)await state.next(client);
 assert.ok(state.history.size<=130);assert.equal(state.rows.length,1);
 await state.query(client,{...criteria(),Orden:{Campo:'RAZONSOCIAL',Direccion:'DESC'}});assert.equal(state.page,0);assert.equal(requests.at(-1).Cursor,null);
});
test('contrato invalido o filas sobre el maximo no quedan operables',async()=>{
 const state=new QueryState();state.open({id:1,name:'A'});
 let result=await state.query({query:async()=>({...response(1),Filas:Array.from({length:51},(_,i)=>({ID:i+1}))})},criteria());
 assert.ok(result.message);assert.equal(state.rows.length,0);assert.equal(state.phase,'error');
 result=await state.query({query:async()=>({...response(1),TieneMas:true,CursorSiguiente:null})},criteria());assert.ok(result.message);assert.equal(state.rows.length,0);
});
test('cliente envia objeto tipado con credenciales de mismo origen y distingue errores seguros',async()=>{
 let request;const client=new QueryClient('/asmx/',async(url,options)=>{request={url,options};return {ok:true,status:200,redirected:false,json:async()=>({d:response(1)})};});
 await client.query(criteria());assert.equal(request.url,'/asmx/ServiceConsultaGabinetePaginada');assert.equal(request.options.credentials,'same-origin');assert.equal(JSON.parse(request.options.body).request.Termino,'FIXTURE');
 for(const fixture of [{status:401,code:'GAB_QUERY_SESSION_EXPIRED'},{status:403,code:'GAB_QUERY_FORBIDDEN'},{status:500,code:'GAB_QUERY_UNAVAILABLE'}]){
  const bad=new QueryClient('/',async()=>({status:fixture.status,ok:false,redirected:false}));await assert.rejects(bad.query(criteria()),error=>error.code===fixture.code);
 }
 const invalid=new QueryClient('/',async()=>({status:200,ok:true,json:async()=>({d:[response(1)]})}));await assert.rejects(invalid.query(criteria()),error=>error.code==='GAB_QUERY_INVALID_RESPONSE');
});
test('cancelar un transporte no cancela otra solicitud ni modifica el cliente global',async()=>{
 const pending=[],firstController=new AbortController();
 const client=new QueryClient('/asmx/',(_,options)=>new Promise((resolve,reject)=>{
  pending.push({options,resolve});
  options.signal.addEventListener('abort',()=>reject(Object.assign(new Error('Cancelada'),{name:'AbortError'})),{once:true});
 }));
 const first=client.query(criteria(),firstController.signal),firstRejection=assert.rejects(first,error=>error.name==='AbortError');
 const second=client.query(criteria());firstController.abort();await firstRejection;
 assert.equal(pending[0].options.signal.aborted,true);assert.equal(pending[1].options.signal.aborted,false);
 pending[1].resolve({ok:true,status:200,redirected:false,json:async()=>({d:response(2)})});
 assert.equal((await second).Filas[0].ID,2);
});
test('autocomplete tras 1/3/10 inicializaciones emite una sola solicitud y limpia DOM/listeners',async()=>{
 for(const count of [1,3,10]){
  const dom=new JSDOM('<input id="term">');const input=dom.window.document.getElementById('term');const state=new QueryState();state.open({id:1,name:'A'});let calls=0,dispose;
  const client={suggestions:async request=>{calls++;assert.equal(request.Termino,'FIXTURE');return {Estado:'Ready',Sugerencias:['FIXTURE']};}};
  for(let i=0;i<count;i++)dispose=bindAutocomplete(input,client,state,null);
  for(const term of ['FI','FIXT','FIXTU','FIXTURE']){input.value=term;input.dispatchEvent(new dom.window.Event('input'));}await sleep(340);
  assert.equal(calls,1);assert.equal(dom.window.document.querySelectorAll('datalist').length,1);assert.equal(dom.window.document.querySelectorAll('option').length,1);
  dispose();assert.equal(dom.window.document.querySelectorAll('datalist').length,0);input.dispatchEvent(new dom.window.Event('input'));await sleep(320);assert.equal(calls,1);dom.window.close();
 }
});
test('autocomplete general transporta el campo vigente y cancela respuestas de campo anterior',async()=>{
 const dom=new JSDOM('<input id="term"><select id="field"><option value="MATRICULA">Matricula</option><option value="RAZONSOCIAL">Nombre</option></select><select id="mode"><option value="Contiene">Contiene</option><option value="Prefijo">Prefijo</option></select>');
 const input=dom.window.document.getElementById('term'),field=dom.window.document.getElementById('field'),mode=dom.window.document.getElementById('mode'),state=new QueryState();
 state.open({id:1,name:'A'});const pending=[];
 const client=new QueryClient('/asmx/',async(url,options)=>{const next=deferred();pending.push({url,options,body:JSON.parse(options.body),...next});return next.promise;});
 const dispose=bindAutocomplete(input,client,state,null,{getField:()=>field.value,scopeElements:[field,mode]});
 input.value='9913';input.dispatchEvent(new dom.window.Event('input'));await sleep(340);
 assert.equal(pending.length,1);assert.equal(pending[0].body.request.CampoTexto,'MATRICULA');
 assert.match(pending[0].url,/ServiceAutoCompleteGabinetePaginado$/);
 field.value='RAZONSOCIAL';field.dispatchEvent(new dom.window.Event('change'));await sleep(340);
 assert.equal(pending[0].options.signal.aborted,true);assert.equal(pending[1].body.request.CampoTexto,'RAZONSOCIAL');
 pending[0].resolve({ok:true,status:200,redirected:false,json:async()=>({d:{Estado:'Ready',Sugerencias:['OLD_FIELD']}})});
 pending[1].resolve({ok:true,status:200,redirected:false,json:async()=>({d:{Estado:'Ready',Sugerencias:['CURRENT_FIELD']}})});await sleep(0);
 assert.deepEqual([...dom.window.document.querySelectorAll('option')].filter(x=>x.parentElement.tagName==='DATALIST').map(x=>x.value),['CURRENT_FIELD']);
 mode.value='Prefijo';mode.dispatchEvent(new dom.window.Event('change'));await sleep(340);assert.equal(pending.length,3);
 assert.equal(pending[2].body.request.CampoTexto,'RAZONSOCIAL');
 dispose();pending[2].resolve({ok:true,status:200,redirected:false,json:async()=>({d:{Estado:'Ready',Sugerencias:['DISPOSED']}})});await sleep(0);
 field.dispatchEvent(new dom.window.Event('change'));input.dispatchEvent(new dom.window.Event('input'));await sleep(330);
 assert.equal(pending.length,3);assert.equal(dom.window.document.querySelectorAll('datalist').length,0);dom.window.close();
});

test('sugerencia antigua no se pinta al cambiar gabinete o borrar termino',async()=>{
 const dom=new JSDOM('<input id="term">');const input=dom.window.document.getElementById('term'),state=new QueryState(),pending=deferred();state.open({id:1,name:'A'});
 const dispose=bindAutocomplete(input,{suggestions:()=>pending.promise},state,null);
 input.value='FIXTURE';input.dispatchEvent(new dom.window.Event('input'));await sleep(330);state.open({id:2,name:'B'});
 pending.resolve({Estado:'Ready',Sugerencias:['OLD']});await sleep(0);assert.equal(dom.window.document.querySelectorAll('option').length,0);
 input.value='';input.dispatchEvent(new dom.window.Event('input'));assert.equal(dom.window.document.querySelectorAll('option').length,0);dispose();dom.window.close();
});
test('colector avanzado productivo conserva comillas, extremo superior y evita arrastre entre campos',async()=>{
 const dom=new JSDOM('<div id="controls"></div>');const document=dom.window.document;
 function field(id,name,value,type='VARCHAR',paired=false){
  const input=document.createElement('input');input.id=id;input.value=value;input.className='criteria';
  const attributes={atrib_aleas_c:name,atrib_campo_o:'0',atrib_campo_n:name,atrib_campo_v:'',atrib_campo_nl:'',atrib_campo_tip:'0',atrib_campo_id:id,atrib_campo_t:type,atrib_campo_tbl:'fixture',atrib_control_tip_correo:'0',atrib_name_campo_id:id,atrib_drow_name_control_id:'',atrib_Tom_alow:'null'};
  Object.entries(attributes).forEach(([key,val])=>input.setAttribute(key,val));if(paired)input.setAttribute('atrib_campo_beetwen','1');document.getElementById('controls').appendChild(input);return input;
 }
 field('number','MATRICULA','','INT');field('number_par','MATRICULA','20','INT',true);field('name','RAZONSOCIAL',"O'BRIEN");
 const jquery=()=>({});jquery.extend=(_,defaults,options)=>({...defaults,...options});
 const scope={window:dom.window,document,$:jquery,SpinnerManager:class{},ASMXClient:class{},AsmxServicesConfig:{},console,_ValidateNumeroFormControl:()=> 'YES',_ValidateFechaFocusFormControl:()=> 'YES'};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/Docuarchi/JSOptionConsultaGabinete.js'),'utf8')+'\nglobalThis.Sut=JSPopupBusquedaGabinete;',scope);
 const popup=new scope.Sut({NameClassControlGroup:'criteria'});popup._ElementDangerAlertClearClass=async()=> 'YES';
 assert.equal(await popup._SolicitaDatosConsulta(),'YES');assert.equal(popup.ArregloEstructuraControlesAsignados.length,2);
 const [number,name]=popup.ArregloEstructuraControlesAsignados;assert.equal(number.value_campo,'');assert.equal(number.value_campo_beetwen,'20');assert.equal(name.value_campo,"O'BRIEN");assert.equal(name.value_campo_beetwen,'');
 assert.equal(await popup._ElementTextClear(),'YES');assert.ok(Array.from(document.querySelectorAll('input')).every(input=>input.value===''));
 assert.equal(await popup._SolicitaDatosConsulta(),'YES');assert.ok(popup.ArregloEstructuraControlesAsignados.every(field=>field.value_campo===''&&field.value_campo_beetwen===''));dom.window.close();
});

test('versiones conserva el contrato anterior y descarta callbacks de otro contexto antes de tocar DOM/globales',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/versiondocumento/gestion_version_documento.js'),'utf8');
 const declarations=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(node=>node.type==='VariableDeclaration'&&node.declarations.some(value=>['Service_REST_listar_versiones_documentos','Service_REST_solicita_estructura_configuracion_gabinete'].includes(value.id.name)));
 const frame={src:'original'},title={innerText:''},pending=[];let rendered=0,modals=0;
 const jquery=()=>({modal(){modals++;}});jquery.ajax=(url,options)=>pending.push({url,options});
 const scope={document:{getElementById:id=>id==='Iframe_document_visor_version'?frame:title},$:jquery,init_row_constant_table_boostrap_table:()=>rendered++,auto_zise_version_document(){},ID_GABINETE_VERSION_DOCUMENTO:99};
 vm.runInNewContext(declarations.map(node=>source.slice(node.start,node.end)).join('\n')+'\nglobalThis.sut={list:Service_REST_listar_versiones_documentos,metadata:Service_REST_solicita_estructura_configuracion_gabinete};',scope);
 assert.equal(await scope.sut.list(1,1,()=>false),'YES');assert.equal(pending.length,0);assert.equal(frame.src,'original');
 let current=true;const stale=scope.sut.list(1,1,()=>current);current=false;
 pending.shift().options.success({d:[{Error_result:'YES',ILIST_lista_detalle_version_document:[],Gabinete:'OLD'}]});await stale;assert.equal(rendered,0);assert.equal(modals,0);assert.equal(title.innerText,'');
 const compatible=scope.sut.list(2,2);pending.shift().options.success({d:[{Error_result:'YES',ILIST_lista_detalle_version_document:[],Gabinete:'NEW'}]});assert.equal(await compatible,'YES');assert.equal(rendered,1);assert.equal(modals,1);
 current=true;const meta=scope.sut.metadata('OLD',()=>current);current=false;pending.shift().options.success({d:[{Error_result:'YES',id_gabinete:1}]});await meta;assert.equal(scope.ID_GABINETE_VERSION_DOCUMENTO,99);
});


test('indice DOM: confirmacion asincrona conserva el boton aunque currentTarget se haya limpiado',async()=>{
 const confirmation=deferred(),h=await indexHarness({confirmation:()=>confirmation.promise});
 try{
  const button=h.dom.window.document.getElementById('btn_indice_Batch_gabinete_001');let pending,event;
  button.addEventListener('click',value=>{event=value;pending=h.component._EventElementClickPromiseIndex(value);});
  button.click();assert.equal(event.currentTarget,null,'native dispatch clears currentTarget before the confirmation resolves');
  assert.equal(h.state.actionInFlight,true);confirmation.resolve({ReSulTPopup:'YES'});await pending;
  assert.equal(h.record.calls.length,1);assert.deepEqual(h.record.alerts,[]);assert.equal(button.disabled,false);assert.equal(h.state.actionInFlight,false);
 }finally{h.dom.window.close();}
});

test('error del indice: excepcion usa el contenedor configurado y libera la accion',async()=>{
 const h=await indexHarness();try{
  h.component._EventActivaActualizaIndiceBatch=async()=>{throw Error('FALLO_CONTROLADO');};await h.click();
  assert.deepEqual(h.record.alerts,['FALLO_CONTROLADO']);assert.deepEqual(h.record.alertTargets,[h.component.settings.NameContendorError]);
  assert.equal(h.state.actionInFlight,false);assert.equal(h.dom.window.document.getElementById('btn_indice_Batch_gabinete_001').disabled,false);
 }finally{h.dom.window.close();}
});

test('lecturas ReadOnly conservan DTO y exportacion ASMX sin reintento',async()=>{
 const calls=[];const transport=async(url,options)=>{calls.push({url,options});return {ok:true,status:200,redirected:false,json:async()=>({d:response(1)})};};
 const client=new QueryClient('/asmx/',transport,'/read.ashx');
 await client.query(criteria());await client.suggestions({IdGabinete:1,Termino:'FIXTURE',CampoTexto:'MATRICULA'});await client.prepareExport(criteria());await client.exportStatus('ticket');
 assert.deepEqual(calls.map(x=>x.url),['/read.ashx?operation=query','/read.ashx?operation=suggestions','/asmx/ServicePreparaExportacionGabinete','/asmx/ServiceEstadoExportacionGabinete']);
 assert.equal(JSON.parse(calls[0].options.body).request.Termino,'FIXTURE');assert.equal(JSON.parse(calls[1].options.body).request.CampoTexto,'MATRICULA');
 assert.equal(JSON.parse(calls[3].options.body).exportId,'ticket');
 let attempts=0;const failed=new QueryClient('/asmx/',async()=>{attempts++;throw new Error('offline');},'/read.ashx');
 await assert.rejects(failed.query(criteria()),error=>error.code==='GAB_QUERY_UNAVAILABLE');assert.equal(attempts,1);
});


test('respuesta funcional malformada conserva referencia publica y se puede consultar otra vez',async()=>{
 for(const payload of [{Estado:'Error',Error:{}},{Estado:'Desconocido',Filas:[],Columnas:[]}]){
  const state=new QueryState();state.open({id:37,name:'A'});let captured;
  await state.query({query:async()=>({...payload,Correlacion:'diag-malformed'})},criteria(),{error:(message,error)=>captured={message,code:error.code,reference:error.correlation}});
  assert.equal(captured.code,'GAB_QUERY_INVALID_RESPONSE');assert.equal(captured.reference,'diag-malformed');assert.match(captured.message,/No fue posible interpretar/);assert.equal(state.phase,'error');
  await state.query({query:async()=>response(3)},criteria());assert.equal(state.phase,'ready');assert.equal(state.rows[0].ID,3);
 }
});


test('Versiones: extension por instancia conserva el recorrido anterior y el visor por defecto',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/versiondocumento/gestion_version_documento.js'),'utf8');
 const nodes=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(node=>node.type==='ClassDeclaration'&&node.id.name==='JSVesrionDocumento'||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.name==='show_version_document_visor'));
 const calls=[];const scope={$:{extend:(_deep,defaults,options)=>({...defaults,...options})},MODULO_LISTA_VERSION:0,Service_REST_solicita_estructura_configuracion_gabinete:async()=>{calls.push('metadata');return 'YES';},Service_REST_listar_versiones_documentos:async()=>{calls.push('list');return 'YES';},ID_GABINETE_VERSION_DOCUMENTO:37,posicion_update_pogres:()=>calls.push('progress'),progres_hiden:()=>{},Service_REST_solicita_documentos_version:async id=>{calls.push('viewer-'+id);return 'YES';},alert_bot:()=>assert.fail('unexpected legacy error'),_JSVesrionDocumento:{settings:{}}};
 vm.runInNewContext(nodes.map(n=>source.slice(n.start,n.end)).join('\n')+'\nglobalThis.sut={Component:JSVesrionDocumento,view:show_version_document_visor};',scope);
 const create=options=>{const component=new scope.sut.Component(options);for(const method of ['_ModalShowJSVesrionDocumento','_ModalShowLoadVersion','_ModalShowDetailVersion'])component[method]=async()=>{calls.push(method);return 'YES';};return component;};
 await create({Gabinete:'MERCANTIL',IdImagen:101}).LoadJSVesrionDocumento();assert.deepEqual(calls,['_ModalShowJSVesrionDocumento','_ModalShowLoadVersion','_ModalShowDetailVersion','metadata','list']);
 calls.length=0;let passed;const modern=create({LoadReadPresentation:async(component,current)=>{passed=component;assert.equal(current(),true);calls.push('adapter');return 'YES';}});await modern.LoadJSVesrionDocumento();assert.equal(passed,modern);assert.deepEqual(calls,['_ModalShowJSVesrionDocumento','adapter']);
 calls.length=0;await scope.sut.view(5);assert.deepEqual(calls,['progress','viewer-5']);
 scope._JSVesrionDocumento.settings.ReadVersionPreview=async id=>calls.push('scoped-'+id);calls.length=0;await scope.sut.view(6);assert.deepEqual(calls,['scoped-6']);
});


test('fechas de presentacion validan calendario sin interpretar zona horaria ni HTML',()=>{
 const {formatDateValue}=require('../js/Docuarchi/consulta-gabinete-state');
 for(const [type,value,expected] of [['date','2024-02-29','29/02/2024'],['date','1900-02-29','Fecha no válida'],['date','0000-00-00','Fecha no válida'],['date',null,'Sin dato'],['date','','Fecha no válida'],['datetime','2026-12-18T00:15:01.123456','18/12/2026 00:15:01.123456'],['timestamp','2026-12-17T23:59:59','17/12/2026 23:59:59'],['datetime','2026-12-18T24:00:00','Fecha no válida'],['date','<img src=x>','Fecha no válida'],['varchar','2026-12-18','Fecha no válida']])assert.equal(formatDateValue({Tipo:type,Valor:value}),expected);
});

test('los datos de fecha no cambian las filas originales y se invalidan con su consulta',async()=>{
 const state=new QueryState();state.open({id:37,name:'A'});const old=deferred(),fresh=deferred();
 const first=state.query({query:()=>old.promise},criteria());const second=state.query({query:()=>fresh.promise},criteria());
 const fechas={'2':{FECHA:{Tipo:'date',Valor:'2026-12-18'}}};
 fresh.resolve({...response(2),Fechas:fechas});await second;old.resolve({...response(1),Fechas:{'1':{FECHA:{Tipo:'date',Valor:'2000-01-01'}}}});await first;
 assert.deepEqual(state.dates,fechas);assert.equal(state.rows[0].ID,2);assert.equal(Object.hasOwn(state.rows[0],'Fechas'),false);
 state.invalidate();assert.deepEqual(state.dates,{});
});


test('textos locales de Gabinetes conservan UTF-8 y caracteres visibles de busqueda pagina y cierre',()=>{
 const pageBytes=fs.readFileSync(path.join(__dirname,'../Docuarchi/WebFormDaPrincipal.aspx'));assert.equal(pageBytes.subarray(0,3).toString('hex'),'efbbbf');assert.match(pageBytes.toString('utf8'),/ResponseEncoding="utf-8"/);
 for(const file of ['Docuarchi/WebFormDaPrincipal.aspx','Docuarchi/WebFormDaPrincipal.aspx.vb','js/Docuarchi/WebFormDaPrincipal.js','js/Docuarchi/consulta-gabinete-table.js'])assert.doesNotThrow(()=>new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(path.join(__dirname,'..',file))),file);
 const dom=new JSDOM(fs.readFileSync(path.join(__dirname,'../Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
 assert.equal(dom.window.document.getElementById('doc135_advanced_title').textContent,'Búsqueda avanzada');assert.equal(dom.window.document.getElementById('doc135_export_page').textContent,'Página actual');assert.equal(dom.window.document.querySelector('#modal_option_search_gabinete .modal-header [data-dismiss]').textContent.trim(),'×');dom.window.close();
 const h=tableHarness({query:async()=>response(1)});try{h.state.rows=[{ID:1}];h.state.page=0;h.table.render=()=>{};h.table.hooks.render(h.state,{});assert.match(h.dom.window.document.getElementById('doc135_status').textContent,/Página 1/);}finally{h.table.dispose();h.dom.window.close();}
});

test('autocomplete Prefijo exige campo, conserva cliente anterior y cancela solo su estado',async()=>{
 const {cancelAutocomplete}=require('../js/Docuarchi/consulta-gabinete-client');
 assert.equal(typeof cancelAutocomplete,'function');
 const dom=new JSDOM('<input id="a"><input id="b">'),a=dom.window.document.getElementById('a'),b=dom.window.document.getElementById('b');
 const first=new QueryState(),second=new QueryState();first.open({id:1,name:'A'});second.open({id:2,name:'B'});
 let field=null;const requests=[];const client={suggestions:(request,signal)=>new Promise(resolve=>requests.push({request,signal,resolve}))};
 const da=bindAutocomplete(a,client,first,null,{mode:'Prefijo',requireField:true,getField:()=>field}),db=bindAutocomplete(b,client,second,null,{field:'RAZONSOCIAL'});
 try{
  a.value='NIÑO';a.dispatchEvent(new dom.window.Event('input'));await sleep(330);assert.equal(requests.length,0);assert.match(dom.window.document.getElementById('a_doc135_hint').textContent,/Selecciona un campo/);
  field='RAZONSOCIAL';a.dispatchEvent(new dom.window.Event('input'));b.value='OTRO';b.dispatchEvent(new dom.window.Event('input'));await sleep(330);
  assert.equal(requests.length,2);assert.equal(requests[0].request.ModoTexto,'Prefijo');assert.equal(Object.hasOwn(requests[1].request,'ModoTexto'),false);
  cancelAutocomplete(first);assert.equal(requests[0].signal.aborted,true);assert.equal(requests[1].signal.aborted,false);
  requests[0].resolve({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'tardia'},Correlacion:'late'});requests[1].resolve({Estado:'Ready',Sugerencias:['OTRO']});await sleep(0);
  assert.equal(dom.window.document.getElementById('a_doc135_hint').textContent,'');assert.equal(dom.window.document.getElementById('b_doc135_suggestions').children.length,1);
  a.value='NUEVO';a.dispatchEvent(new dom.window.Event('input'));await sleep(330);assert.equal(requests.length,3);
  requests[2].resolve({Estado:'Error',Error:{Codigo:'GAB_QUERY_TIMEOUT',MensajeVisible:'nuevo'},Correlacion:'current'});await sleep(0);assert.match(dom.window.document.getElementById('a_doc135_hint').textContent,/current/);
  cancelAutocomplete(first);assert.equal(dom.window.document.getElementById('a_doc135_hint').textContent,'');
 }finally{da();db();cancelAutocomplete(first);cancelAutocomplete(second);dom.window.close();}
});


test('autocomplete listbox reemplaza el aviso previo antes del debounce y conserva el minimo',async()=>{
 const dom=new JSDOM('<input id="term" autocomplete="off">'),input=dom.window.document.getElementById('term'),state=new QueryState();state.open({id:1,name:'A'});
 let calls=0;const dispose=bindAutocomplete(input,{suggestions:async()=>{calls++;return {Estado:'Empty',Sugerencias:[]};}},state,null,{presentation:'listbox'});
 const hint=dom.window.document.getElementById('term_doc135_hint'),list=dom.window.document.getElementById('term_doc135_suggestions');
 try{
  input.value='501';input.dispatchEvent(new dom.window.Event('input'));assert.match(hint.textContent,/4 caracteres/);await sleep(330);assert.equal(calls,0);assert.equal(list.hidden,true);
  input.value='5012';input.dispatchEvent(new dom.window.Event('input'));assert.equal(hint.textContent,'Preparando sugerencias…');assert.equal(calls,0);await sleep(330);assert.equal(calls,1);assert.match(hint.textContent,/Sin coincidencias/);
  input.value='CONTA';input.dispatchEvent(new dom.window.Event('input'));assert.equal(hint.textContent,'Preparando sugerencias…');
  input.value='';input.dispatchEvent(new dom.window.Event('input'));await sleep(330);assert.equal(calls,1);assert.equal(hint.textContent,'');assert.equal(list.hidden,true);
 }finally{dispose();assert.equal(input.getAttribute('autocomplete'),'off');dom.window.close();}
});

test('autocomplete listbox general consume Enter antes del manejador existente y permite texto libre',async()=>{
 const dom=new JSDOM('<form><input id="term"></form>'),input=dom.window.document.getElementById('term'),state=new QueryState();state.open({id:1,name:'A'});const calls=[];
 input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();calls.push('manual:'+input.value);}});
 const dispose=bindAutocomplete(input,{suggestions:async()=>({Estado:'Ready',Sugerencias:['125400','125401']})},state,value=>calls.push('select:'+value),{presentation:'listbox'});
 const key=value=>input.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true}));
 try{
  input.value='1254';input.dispatchEvent(new dom.window.Event('input'));await sleep(330);key('ArrowDown');key('ArrowDown');key('Enter');assert.deepEqual(calls,['select:125401']);assert.equal(input.value,'125401');
  key('Enter');assert.deepEqual(calls,['select:125401','manual:125401']);
  input.value='501';input.dispatchEvent(new dom.window.Event('input'));key('Enter');assert.deepEqual(calls,['select:125401','manual:125401','manual:501']);
  input.value='1254';input.dispatchEvent(new dom.window.Event('input'));await sleep(330);key('Enter');assert.equal(calls.at(-1),'manual:1254','visible unhighlighted suggestions must not replace the typed criterion');
 }finally{dispose();dom.window.close();}
});
