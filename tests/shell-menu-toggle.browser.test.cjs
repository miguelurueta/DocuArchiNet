"use strict";
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const {JSDOM}=require(path.join(root,'tools/opsxj/node_modules/jsdom'));
const acorn=require(path.join(root,'tools/opsxj/node_modules/acorn'));
const {chromium}=require(path.join(root,'tools/e2e/node_modules/@playwright/test'));

async function fixture(viewport){
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport,hasTouch:viewport.width<600,isMobile:viewport.width<600});
  page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><body></body></html>'}));
  await page.goto('http://doc135.test/');
  const parsed=new JSDOM(fs.readFileSync(path.join(root,'Defaul/WebFormInicioDocuarchiGestion.aspx'),'utf8'));
  const header=parsed.window.document.getElementById('header_coop').outerHTML;
  const close=parsed.window.document.querySelectorAll('.sidebar_toggle')[1].outerHTML;
  const styles=[...parsed.window.document.querySelectorAll('link[rel="stylesheet"],style')].map(node=>node.tagName==='STYLE'?{content:node.textContent}:{href:node.getAttribute('href')}).filter(style=>style.content||(style.href&&!/^https?:/.test(style.href)));
  parsed.window.close();
  await page.setContent('<!doctype html><html><head><meta id="workflowCentroTrabajoModernShellViewport" name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="scoop" class="scoop"><div class="scoop-overlay-box"></div><div class="scoop-container">'+header+'<div class="scoop-main-container"><div class="scoop-wrapper"><nav id="nav_scooper" class="scoop-navbar">'+close+'<div id="nav_menu" class="scoop-inner-navbar"></div></nav><div class="scoop-content" id="coop_content"><div id="content_iframe_ds"><div><iframe id="ContentPlacenter_ifrm_ds_" src="/Workflow/Webworkflow.aspx"></iframe></div></div></div></div></div></div></div><div id="outside" class="sidebar_toggle"><a href="#outside">Otro control</a></div></body></html>');
  for(const style of styles){if(style.content)await page.addStyleTag({content:style.content});else{const file=path.resolve(root,'Defaul',style.href.split('?')[0]);if(fs.existsSync(file))await page.addStyleTag({path:file});}}
  await page.addStyleTag({content:'#header_coop{opacity:1!important} html,body{height:100%;margin:0} #outside{position:fixed;bottom:0;right:0;z-index:3000}'});
  for(const file of ['menu_scoope/assets/js/jquery.1.11.3.min.js','menu_scoope/assets/js/lib/jquery.mousewheel.min.js','menu_scoope/assets/js/lib/jquery.mCustomScrollbar.concat.min.js','menu_scoope/assets/js/scoop.min.js'])await page.addScriptTag({path:path.join(root,file)});
  const source=fs.readFileSync(path.join(root,'js/inicio/WebFormInicioDocuarchiGestion.js'),'utf8');
  const scrope=acorn.parse(source,{ecmaVersion:'latest'}).body.find(node=>node.type==='FunctionDeclaration'&&node.id.name==='scrope');
  const setup=scrope.body.body[0].expression.arguments[0].body.body[0];
  await page.addScriptTag({content:source.slice(setup.start,setup.end)});
  await page.addScriptTag({path:path.join(root,'js/inicio/menu-vertical-responsivo.js')});
  await page.waitForFunction(()=>document.getElementById('scoop').hasAttribute('data-da-menu-estado'));
  await page.waitForTimeout(300);
  await page.evaluate(()=>{
   document.getElementById('id_selecion_opcion_trea').textContent='FLUJOS Y TAREAS';
   window.__menuChanges=0;window.__frameLoads=0;
   const frame=document.getElementById('ContentPlacenter_ifrm_ds_');
   frame.contentDocument.body.textContent='CONTENIDO VIGENTE';window.__originalFrame=frame;window.__originalFrameDocument=frame.contentDocument;
   frame.addEventListener('load',()=>__frameLoads++);
   new MutationObserver(records=>{__menuChanges+=records.filter(record=>record.attributeName==='data-da-menu-estado').length;}).observe(document.getElementById('scoop'),{attributes:true});
  });
  return{browser,page,errors};
 }catch(error){await browser.close();throw error;}
}
async function snapshot(page){return page.evaluate(()=>({state:document.getElementById('scoop').getAttribute('data-da-menu-estado'),changes:__menuChanges,legacy:document.getElementById('scoop').getAttribute('vertical-nav-type')}));}
async function changedOnce(page,before){
 await page.waitForTimeout(30);
 const after=await snapshot(page);
 assert.equal(after.changes,before.changes+1,'una activacion debe generar exactamente un cambio');
 assert.notEqual(after.state,before.state,'el menu debe alternar');
 assert.equal(after.legacy,before.legacy,'el manejador local no debe ejecutar tambien la alternancia heredada');
 const expanded=after.state==='abierto';
 assert.equal(await page.locator('.scoop-right-header > .sidebar_toggle a').getAttribute('aria-expanded'),String(expanded));
 assert.equal(await page.locator('.scoop-right-header > .sidebar_toggle a').getAttribute('aria-controls'),'nav_menu');
 assert.equal(await page.evaluate(()=>__frameLoads===0&&document.getElementById('ContentPlacenter_ifrm_ds_')===__originalFrame&&__originalFrame.contentDocument===__originalFrameDocument&&__originalFrame.contentDocument.body.textContent==='CONTENIDO VIGENTE'),true,'el iframe conserva documento y contenido');
}

for(const viewport of [{width:1280,height:900},{width:390,height:844}])test('Chromium: toda la superficie del boton lateral alterna una sola vez '+viewport.width,async()=>{
 const h=await fixture(viewport);
 try{
  const wrapper=h.page.locator('.scoop-right-header > .sidebar_toggle');
  if(viewport.width>=1000){
   const branding=await h.page.evaluate(()=>{const brand=document.querySelector('.da-menu-brand strong'),left=document.querySelector('.scoop-left-header'),a=brand.getBoundingClientRect(),b=left.getBoundingClientRect();return{visible:getComputedStyle(brand).visibility,intersectionWidth:Math.min(a.right,b.right)-Math.max(a.left,b.left),intersectionHeight:Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)};});
   assert.equal(branding.visible,'visible');assert.ok(branding.intersectionWidth>0&&branding.intersectionHeight>0,'la marca conserva un area visible dentro de su cabecera');
  }
  if(process.env.DOC135_SHELL_EVIDENCE_DIR){fs.mkdirSync(process.env.DOC135_SHELL_EVIDENCE_DIR,{recursive:true});await h.page.screenshot({path:path.join(process.env.DOC135_SHELL_EVIDENCE_DIR,'shell-'+viewport.width+'-initial.png')});}
  for(const [horizontal,vertical] of [[.5,.5],[0,.5],[1,.5],[.5,0],[.5,1],[0,0],[1,0],[0,1],[1,1]]){
   const bounds=await wrapper.boundingBox();assert.ok(bounds.width>=44&&bounds.height>=44,'superficie minima tactil');
   const before=await snapshot(h.page),point={x:bounds.x+.5+(bounds.width-1)*horizontal,y:bounds.y+.5+(bounds.height-1)*vertical};
   const hit=await h.page.evaluate(p=>{const target=document.elementFromPoint(p.x,p.y);return{point:p,target:target?.outerHTML.slice(0,220),link:(()=>{const r=document.querySelector('.scoop-right-header > .sidebar_toggle a').getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};})()};},point);
   if(viewport.width<600)await h.page.touchscreen.tap(point.x,point.y);else await h.page.mouse.click(point.x,point.y);
   try{await changedOnce(h.page,before);}catch(error){console.error('HIT_TEST',JSON.stringify(hit));throw error;}
  }
  assert.deepEqual(h.errors,[]);
  if(process.env.DOC135_SHELL_EVIDENCE_DIR){fs.mkdirSync(process.env.DOC135_SHELL_EVIDENCE_DIR,{recursive:true});await h.page.screenshot({path:path.join(process.env.DOC135_SHELL_EVIDENCE_DIR,'shell-'+viewport.width+'.png')});}
 }finally{await h.browser.close();}
});

test('Chromium: Enter y Espacio conservan una activacion y no desplazan la pagina',async()=>{
 const h=await fixture({width:1280,height:900});
 try{
  const button=h.page.locator('.scoop-right-header > .sidebar_toggle a');
  assert.equal(await button.getAttribute('role'),'button');
  await button.focus();
  let before=await snapshot(h.page);await button.press('Enter');await changedOnce(h.page,before);
  before=await snapshot(h.page);await button.press('Space');await changedOnce(h.page,before);
  before=await snapshot(h.page);await h.page.keyboard.down('Space');await h.page.keyboard.down('Space');await h.page.keyboard.up('Space');await changedOnce(h.page,before);
  assert.equal(await h.page.evaluate(()=>window.scrollY),0);assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: icono SVG y cierre heredado conservan el evento sin interceptar otros controles',async()=>{
 const h=await fixture({width:390,height:844});
 try{
  await h.page.evaluate(()=>{document.querySelector('.scoop-right-header > .sidebar_toggle a').innerHTML='<svg width="18" height="18" viewBox="0 0 18 18"><path d="M0 0h18v18H0z"></path></svg>';});
  let before=await snapshot(h.page);await h.page.locator('.scoop-right-header > .sidebar_toggle svg').click();await changedOnce(h.page,before);
  before=await snapshot(h.page);await h.page.locator('#nav_scooper .sidebar_toggle a').dispatchEvent('click');await changedOnce(h.page,before);
  before=await snapshot(h.page);await h.page.locator('#id_selecion_opcion_trea').click();assert.deepEqual(await snapshot(h.page),before);
  await h.page.evaluate(()=>{window.__outsideClicks=0;document.querySelector('#outside a').addEventListener('click',()=>__outsideClicks++);});
  await h.page.locator('#outside a').click();const outside=await snapshot(h.page);
  assert.equal(outside.state,before.state);assert.equal(outside.changes,before.changes);
  assert.equal(await h.page.evaluate(()=>__outsideClicks),1,'el control externo conserva su propio click');
  assert.notEqual(outside.legacy,before.legacy,'Scoop conserva su manejador propio fuera del shell controlado');
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('Chromium: mantiene los breakpoints del centro de trabajo y de otros modulos',async()=>{
 const h=await fixture({width:1280,height:900});
 try{
  assert.equal((await snapshot(h.page)).state,'abierto');
  await h.page.setViewportSize({width:1100,height:900});await h.page.waitForFunction(()=>document.getElementById('scoop').getAttribute('data-da-menu-estado')==='cerrado');
  await h.page.evaluate(()=>document.getElementById('ContentPlacenter_ifrm_ds_').src='/Docuarchi/WebFormDaPrincipal.aspx');
  await h.page.waitForFunction(()=>document.getElementById('scoop').getAttribute('data-da-menu-estado')==='abierto');
  await h.page.setViewportSize({width:900,height:900});await h.page.waitForFunction(()=>document.getElementById('scoop').getAttribute('data-da-menu-estado')==='cerrado');
  assert.deepEqual(h.errors,[]);
 }finally{await h.browser.close();}
});

test('DOC-135: el candidato contiene el shell y sus assets versionados una sola vez',()=>{
 const packager=require('../tools/e2e/scripts/package-doc135-consulta-gabinete.cjs');
 for(const file of ['Defaul/WebFormInicioDocuarchiGestion.aspx','js/inicio/menu-vertical-responsivo.js','Styles/menu-vertical-responsivo.css'])assert.equal(packager.productAssets.filter(asset=>asset===file).length,1);
 assert.equal(packager.validateProject(root).content,packager.productAssets.length);
});
