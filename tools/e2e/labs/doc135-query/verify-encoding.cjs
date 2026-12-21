'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
async function run(){const [base,out,root]=process.argv.slice(2),url=new URL(base);if(url.hostname!=='127.0.0.1'||url.protocol!=='http:')throw Error('ENCODING_LOOPBACK_REQUIRED');
 const {chromium}=require(path.join(root,'tools/e2e/node_modules/@playwright/test'));
 const proof={status:'RUNNING',scope:'real ASP.NET page/parser/HTTP in own IIS with inherited windows-1252; JavaScript disabled, no authentication or data requests',checks:[],pages:[],fixture:out};const save=()=>fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(proof,null,2)),check=(ok,name)=>{if(!ok)throw Error(name);proof.checks.push(name);save();};
 const browser=await chromium.launch({channel:'chrome',headless:true});proof.browserVersion=browser.version();const page=await browser.newPage({javaScriptEnabled:false});
 const selectors=['#b_opcion_busqueda','#doc135_advanced_title','#doc135_export_page','#Button_active_update_index_bacth','#doc135_query_hint'];
 try{
  await page.route('**/*',route=>{const r=route.request(),u=new URL(r.url());return r.method()==='GET'&&u.origin===url.origin&&/^\/(baseline|header-only|candidate)\.aspx$/.test(u.pathname)?route.continue():route.abort();});
  for(const role of ['baseline','header-only','candidate']){
   const response=await page.goto(new URL(role+'.aspx',base).href,{waitUntil:'domcontentloaded'});check(response?.status()===200,'ENCODING_HTTP_200_'+role);
   const actual=await page.evaluate(selectors=>({charset:document.characterSet,labels:selectors.map(s=>document.querySelector(s)?.textContent.trim()),close:document.querySelector('#consulta_gabinete .doc135-close-query')?.textContent.trim(),toggle:document.getElementById('doc135_toggle_search')?.getAttribute('aria-label')}),selectors);
   const type=response.headers()['content-type'];proof.pages.push({role,http:response.status(),contentType:type,...actual});save();
   if(role!=='candidate'){check(actual.labels[0].includes('BÃºsqueda'),'ENCODING_REPRODUCED_'+role);continue;}
   check(/charset=utf-8/i.test(type)&&actual.charset==='UTF-8','ENCODING_UTF8_HEADER_AND_DOM');
   check(actual.labels[0]==='Búsqueda avanzada'&&actual.labels[1]==='Búsqueda avanzada','ENCODING_SEARCH_LABELS');
   check(actual.labels[2]==='Página actual'&&actual.labels[3]==='Índice','ENCODING_EXPORT_INDEX_LABELS');
   check(actual.labels[4].includes('«Todos los campos»')&&actual.labels[4].includes('amplía')&&!/[ÃÂ�]/.test(actual.labels.join('')),'ENCODING_HINT');
   check(actual.close==='×'&&actual.toggle==='Ocultar búsqueda','ENCODING_CLOSE_ACCESSIBLE_LABEL');
  }
  const bytes=fs.readFileSync(path.join(root,'Docuarchi/WebFormDaPrincipal.aspx'));proof.sourceSha256=crypto.createHash('sha256').update(bytes).digest('hex');proof.assemblySha256=crypto.createHash('sha256').update(fs.readFileSync(path.join(out,'site/bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex');proof.status='PASS';save();console.log(JSON.stringify({status:proof.status,checks:proof.checks.length,fixture:out}));
 }catch(e){proof.status='FAIL';proof.code=e.message;save();throw e;}finally{await browser.close();}
}
run().catch(e=>{console.error(/^ENCODING_/.test(e.message)?e.message:'ENCODING_PROBE_FAILED');process.exitCode=1;});
