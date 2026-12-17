'use strict';
// Offline UI review only. No login, HTTP, SQL or application mutations.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const args=process.argv.slice(2),arg=name=>args[args.indexOf(name)+1];
const root=args.includes('--repo')?path.resolve(arg('--repo')):path.resolve(__dirname,'../../../../..');
if(!args.includes('--out'))throw new Error('Indica --out con una carpeta de evidencia local excluida de Git.');
const out=path.resolve(arg('--out'));fs.mkdirSync(out,{recursive:true});
const {chromium}=require(path.join(root,'tools/e2e/node_modules/@playwright/test'));
const {JSDOM}=require(path.join(root,'tools/opsxj/node_modules/jsdom'));
const file=path.join(__dirname,'consulta-documentos-responsive.html');
const checks=[],errors=[],network=[];
const check=(name,value)=>{assert.ok(value,name);checks.push(name);};
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function original(browser){
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 try{
 await page.route('**/*',route=>route.abort());
 const dom=new JSDOM(fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'),'utf8'));
 await page.setContent(['consulta_gabinete','doc135_detail'].map(id=>dom.window.document.getElementById(id).outerHTML).join(''));
 for(const link of dom.window.document.querySelectorAll('link[rel="stylesheet"]')){const href=link.getAttribute('href');if(href&&!/^https?:/.test(href))await page.addStyleTag({path:path.resolve(root,'Docuarchi',href)});}
 for(const style of dom.window.document.querySelectorAll('style'))await page.addStyleTag({content:style.textContent});dom.window.close();
 for(const file of ['js/ui/jquery-3.4.1.min.js','bootstrap/js/bootstrap.min.js','js/Docuarchi/consulta-gabinete-detail.js'])await page.addScriptTag({path:path.join(root,file)});
 await page.evaluate(()=>{document.getElementById('gabinet_title').textContent='MERCANTIL';$('#consulta_gabinete').modal('show');});await page.waitForTimeout(350);
 await page.evaluate(()=>{const row={ID:101,MATRICULA:'00012345',RAZONSOCIAL:'EMPRESA DE EJEMPLO S.A.S.'};DocuArchiGabinete.showDetail({owns:()=>true,cabinet:{name:'MERCANTIL'},columns:Object.keys(row).map(field=>({field,title:field,visible:true,viisble_sql:1}))},row);});await page.waitForTimeout(350);
 const report=await page.evaluate(()=>{const el=document.querySelector('#doc135_detail button'),box=el.getBoundingClientRect(),hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);return {detailOpen:document.getElementById('doc135_detail').classList.contains('show'),closeHit:hit?.className,closeClickable:hit===el||el.contains(hit),modalZ:getComputedStyle(document.getElementById('doc135_detail')).zIndex,backdropZ:getComputedStyle(document.querySelector('.modal-backdrop')).zIndex};});
 await page.screenshot({path:path.join(out,'actual-bloqueo-detalle.png')});
 // Diagnostic programmatic hide, not a claim that the blocked user close works.
 await page.evaluate(()=>$('#doc135_detail').modal('hide'));await page.waitForTimeout(350);
 report.afterProgrammaticHide=await page.evaluate(()=>({parentOpen:document.getElementById('consulta_gabinete').classList.contains('show'),bodyModalOpen:document.body.classList.contains('modal-open')}));return report;
 }finally{await page.close();}
}
async function waitReady(page){await page.waitForFunction(()=>state.phase==='ready');}
async function noOverflow(page,label){check(label,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
async function hit(page,selector,label){check(label,await page.locator(selector).first().evaluate(el=>{const b=el.getBoundingClientRect(),p=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return p===el||el.contains(p);}));}
async function main(){
 const html=fs.readFileSync(file,'utf8');for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
 const browser=await chromium.launch({headless:true});const report={scope:'offline mockup, synthetic data, no real backend; original diagnostic uses actual markup, styles, Bootstrap and showDetail',status:'RUNNING',checks,sources:{html:hash(file),aspx:hash(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx')),detail:hash(path.join(root,'js/Docuarchi/consulta-gabinete-detail.js')),styles:hash(path.join(root,'Styles/Aplicaction.css'))}};
 try{
 report.original=await original(browser);
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:/,r=>{network.push(r.request().method());r.abort();});
 await page.goto(pathToFileURL(file).href);
 check('six initial desktop documents',await page.locator('#document-rows tr').count()===6);
 check('six mobile documents backed by same state',await page.locator('#document-cards article').count()===6);
 check('no selection enables mutations',await page.locator('#Button_activa_elimina_registro_documento').isDisabled());
 await noOverflow(page,'desktop no root horizontal overflow');
 await page.screenshot({path:path.join(out,'maqueta-escritorio.png'),fullPage:true});
 const detail=page.locator('#doc135_detail'),opener=page.locator('#document-rows [data-action=detail]').first();
 for(let i=0;i<10;i++){
  await opener.click();check('detail opens '+(i+1),await detail.evaluate(el=>el.open));
  await hit(page,'#doc135_detail [data-close]','detail close receives pointer '+(i+1));
  if(i===0){await page.screenshot({path:path.join(out,'maqueta-detalle-escritorio.png')});for(let j=0;j<9;j++)await page.keyboard.press('Tab');check('native dialog keeps keyboard inside',await page.evaluate(()=>document.getElementById('doc135_detail').contains(document.activeElement)));}
  if(i%3===0)await detail.locator('button[data-close]').first().click();else if(i%3===1)await detail.locator('button[data-close]').last().click();else await page.keyboard.press('Escape');
  check('detail closes '+(i+1),!await detail.evaluate(el=>el.open));
  check('focus returns to row '+(i+1),await opener.evaluate(el=>el===document.activeElement));
 }
 await opener.click();await page.locator('#detail-view').click();check('viewer action has one dialog',await page.locator('dialog[open]').count()===1);await page.locator('#demo-message [data-close]').first().click();check('nested action restores row focus',await opener.evaluate(el=>el===document.activeElement));
 await page.locator('#select-page').check();check('selection counts visible page only',await page.locator('#selection-count').textContent()==='6 seleccionados');await page.locator('#Button_activa_elimina_registro_documento').click();await page.keyboard.press('Escape');check('delete demonstration preserves all rows',await page.locator('#document-rows tr').count()===6);
 await page.locator('[data-sort=MATRICULA]').click();check('sorting clears selection',await page.locator('#selection-bar').isHidden());
 await page.locator('#btn_dow_load_gabonete').click();check('both export scopes present',await page.locator('#export-menu button').count()===2);await page.keyboard.press('Escape');check('menu escape returns focus',await page.locator('#btn_dow_load_gabonete').evaluate(el=>el===document.activeElement));
 await page.locator('#b_opcion_busqueda').click();const advanced=page.locator('#modal_option_search_gabinete');
 await page.locator('#advanced-MATRICULA').fill('000');await page.waitForTimeout(330);check('three characters no suggestions',await page.locator('#advanced-MATRICULA-options').isHidden());
 await page.locator('#advanced-MATRICULA').fill('0005');await page.locator('#advanced-MATRICULA-options [role=option]').first().waitFor();check('four characters show suggestions',await page.locator('#advanced-MATRICULA-options [role=option]').count()===6);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');check('selection preserves leading zeros',await page.locator('#advanced-MATRICULA').inputValue()==='00051001');check('suggestion does not submit advanced',await advanced.evaluate(el=>el.open));check('draft invalidates old result',await page.locator('#document-rows tr').count()===0);
 await page.locator('#Button_restore_gabinete').click();await page.locator('#advanced-RAZONSOCIAL-operator').selectOption('Contiene');await page.locator('#advanced-RAZONSOCIAL').fill('ORIENTE');await page.waitForTimeout(340);await page.screenshot({path:path.join(out,'maqueta-avanzada-escritorio.png')});await page.locator('#Button_search_gabinete').click();await waitReady(page);check('advanced contains returns matching rows',await page.locator('#document-rows tr').count()===6);check('advanced closes after submit',!await advanced.evaluate(el=>el.open));
 await page.locator('#b_opcion_busqueda').click();await page.locator('#Button_restore_gabinete').click();await page.locator('#advanced-MATRICULA-operator').selectOption('Rango');await page.locator('#advanced-MATRICULA-to').fill('00051002');await page.locator('#Button_search_gabinete').click();await waitReady(page);check('upper-only range respected',await page.locator('#document-rows tr').count()===2);
 await page.locator('#b_opcion_busqueda').click();await page.locator('#advanced-MATRICULA-operator').selectOption('Igual');check('leaving range clears and disables upper',await page.locator('#advanced-MATRICULA-to').inputValue()===''&&await page.locator('#advanced-MATRICULA-to').isDisabled());await page.locator('#Button_restore_gabinete').click();await page.locator('#Button_search_gabinete').click();check('empty advanced prevents submit',await page.locator('#advanced-error').isVisible());await page.keyboard.press('Escape');check('advanced closes via escape',!await advanced.evaluate(el=>el.open));
 await page.locator('.demo-guide summary').click();await page.locator('#demo-all').click();await waitReady(page);check('first page uses configured 50',await page.locator('#document-rows tr').count()===50);await page.locator('#select-page').check();await page.locator('#doc135_next').click();check('second page has remaining 14',await page.locator('#document-rows tr').count()===14);check('pagination clears selection',await page.locator('#selection-bar').isHidden());await page.locator('#doc135_page_size').selectOption('100');check('size change resets to first page',await page.locator('#document-rows tr').count()===64&&await page.locator('#page-label').textContent()==='Página 1');
 await page.locator('#demo-empty').click();await waitReady(page);check('empty clears stale rows and disables export',await page.locator('#document-rows tr').count()===0&&await page.locator('#btn_dow_load_gabonete').isDisabled());await page.locator('#demo-error').click();check('error clears rows and retains visible message',await page.locator('#empty-title').textContent()==='No fue posible completar la consulta'&&await page.locator('#doc135_status').textContent().then(x=>x.includes('DEMO-001')));await page.locator('#empty-action').click();await waitReady(page);check('error retry reuses search',await page.locator('#document-rows tr').count()===64);
 await page.locator('#doc135_page_size').selectOption('50');await page.locator('#demo-reset').click();await waitReady(page);
 await page.locator('#textBox_buequeda_general_gabinete').fill('123');await page.locator('#textBox_buequeda_general_gabinete').press('Enter');check('general rejects fewer than four characters',await page.locator('#doc135_status').textContent().then(text=>text.includes('4 caracteres')));await page.locator('#doc135_search_field').selectOption('NITCEDULA');await page.locator('#doc135_search_mode').selectOption('Exacto');await page.locator('#textBox_buequeda_general_gabinete').fill('900400123');await page.locator('#textBox_buequeda_general_gabinete').press('Enter');await waitReady(page);check('general Enter submits exact NIT query',await page.locator('#document-rows tr').count()===5);await page.locator('#doc135_search_field').selectOption('MATRICULA');await page.locator('#textBox_buequeda_general_gabinete').fill('00051001');await page.locator('#BtnsearchgabineteGeneral').click();await waitReady(page);check('general search preserves zero-padded identifier',await page.locator('#document-rows tr').count()===1&&await page.locator('#textBox_buequeda_general_gabinete').inputValue()==='00051001');await page.locator('#demo-reset').click();await waitReady(page);
 report.layouts=[];
 for(const width of [1440,1280,1024,800,768,680,600,390,360,320]){await page.setViewportSize({width,height:900});await noOverflow(page,'root fits '+width);check('search visible '+width,await page.locator('#BtnsearchgabineteGeneral').isVisible());check('close query remains accessible '+width,await page.locator('#close-query').isVisible());report.layouts.push({width,cards:await page.locator('#mobile-cards').isVisible(),table:await page.locator('#table-viewport').isVisible()});}
 await page.setViewportSize({width:390,height:844});await page.locator('#mobile-order').selectOption('MATRICULA');check('mobile ordering remains available',await page.locator('#document-cards article').first().textContent().then(text=>text.includes('00051001')));await page.locator('#mobile-direction').click();check('mobile direction uses same result state',await page.locator('#document-cards article').first().textContent().then(text=>text.includes('00051006')));await page.locator('#mobile-direction').click();await page.locator('.demo-guide summary').click();await page.screenshot({path:path.join(out,'maqueta-movil.png'),fullPage:true});
 check('mobile card preserves all table data',await page.evaluate(()=>{const card=document.querySelector('#document-cards article'),row=visibleRows()[0];return [row.ID,row._titulo,row.MATRICULA,row.NITCEDULA||'Sin dato',row.RAZONSOCIAL,row.FECHA].every(value=>card.textContent.includes(String(value)));}));
 const mobileDetail=page.locator('#document-cards [data-action=detail]').first();await mobileDetail.click();await hit(page,'#doc135_detail [data-close]','mobile detail close hit');await noOverflow(page,'mobile detail no page overflow');check('all authorized mock fields in detail',await page.locator('#detail-values>div').count()===6);await page.screenshot({path:path.join(out,'maqueta-detalle-movil.png')});await page.keyboard.press('Escape');check('mobile detail restores exact action',await mobileDetail.evaluate(el=>el===document.activeElement));
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1280,900]]){await page.setViewportSize({width,height});await page.locator('#b_opcion_busqueda').click();await hit(page,'#modal_option_search_gabinete [data-close]','advanced close hit '+width);await hit(page,'#Button_search_gabinete','advanced search hit '+width);check('advanced bounded '+width,await advanced.evaluate(el=>{const b=el.getBoundingClientRect();return b.x>=0&&b.right<=innerWidth+1&&b.y>=0&&b.bottom<=innerHeight+1;}));await noOverflow(page,'advanced page fits '+width);if(width===390)await page.screenshot({path:path.join(out,'maqueta-avanzada-movil.png')});await page.keyboard.press('Escape');}
 await page.setViewportSize({width:1280,height:900});await opener.click();await page.evaluate(()=>{document.getElementById('DropDownList_gabinetes').value='esal';document.getElementById('DropDownList_gabinetes').dispatchEvent(new Event('change'));});check('cabinet change invalidates related modal and rows',await page.locator('dialog[open]').count()===0&&await page.locator('#document-rows tr').count()===0);check('no stale cabinet detail data rendered',await page.locator('#selection-bar').isHidden());
 check('zero external HTTP requests',network.length===0);check('zero JavaScript errors',errors.length===0);report.status='PASS';report.externalRequests=network.length;report.pageErrors=errors;report.checkCount=checks.length;
 }catch(error){report.status='FAIL';report.error=error.message;throw error;}finally{fs.writeFileSync(path.join(out,'revision-uix-result.json'),JSON.stringify(report,null,2));await browser.close();}
 console.log(JSON.stringify({status:report.status,checks:checks.length,original:report.original,network:network.length,pageErrors:errors.length,out}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
