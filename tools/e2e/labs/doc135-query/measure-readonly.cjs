const fs=require('fs'),p=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process');
const [base,output,repository]=process.argv.slice(2);if(new URL(base).hostname!=='127.0.0.1')throw Error('LOOPBACK_REQUIRED');
const cases=[],pairs=[];let assertions=0;
const check=(v,name)=>{assertions++;if(!v)throw Error(name);};
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const clean=v=>Array.isArray(v)?v.map(clean):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>k!=='__type').map(([k,x])=>[k,clean(x)])):v;
async function call(path,body,cookie,options={}){
 const t=performance.now();const r=await fetch(base+path,{method:options.method||'POST',headers:{'Content-Type':options.contentType||'application/json; charset=utf-8',...(cookie?{Cookie:cookie}:{})},body:options.method==='GET'?undefined:options.raw??JSON.stringify(body),signal:AbortSignal.timeout(40000)});
 const raw=await r.text();let d;try{d=JSON.parse(raw).d;}catch{throw Error('NON_JSON_HTTP_'+r.status);}
 return {d:clean(d),status:r.status,clientMs:performance.now()-t,start:Number(r.headers.get('x-lab-start')),end:Number(r.headers.get('x-lab-end')),readOnly:r.headers.get('x-lab-readonly'),cache:r.headers.get('cache-control'),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
const query=(id=1,term='5103',field='MATRICULA',mode='Contiene')=>({IdGabinete:id,Termino:term,CampoTexto:field,ModoTexto:mode,TamanoPagina:50,Orden:{Campo:'ID',Direccion:'ASC'},Filtros:[]});
const modern=(request,cookie,op='query')=>call('/Read.ashx?operation='+op,{request},cookie);
const legacy=(request,cookie,op='query')=>call('/Legacy.asmx/'+(op==='query'?'ServiceConsultaGabinetePaginada':'ServiceAutoCompleteGabinetePaginado'),{request},cookie);
function record(name,r){cases.push({name,http:r.status,readOnly:r.readOnly,elapsedMs:r.clientMs,state:r.d.Estado,error:r.d.Error?.Codigo||null,count:r.d.Filas?.length??r.d.Sugerencias?.length,digest:digest(r.d.Filas??r.d.Sugerencias??r.d)});}
function admin(operation){
 const sql={revoke:"UPDATE permisos_grupos_gabinetes SET CONSULTA_IMAGEN=0 WHERE GRUPOS_DA_Clave_Grupo=9100135 AND NOMBRE_GABINETE='mercantil'",remove:"DELETE FROM permisos_grupos_gabinetes WHERE GRUPOS_DA_Clave_Grupo=9100135 AND NOMBRE_GABINETE='mercantil'",restore:"INSERT INTO permisos_grupos_gabinetes(GRUPOS_DA_Clave_Grupo,NOMBRE_GABINETE,CONSULTA_IMAGEN) VALUES(9100135,'mercantil',1) ON DUPLICATE KEY UPDATE CONSULTA_IMAGEN=1"}[operation];
 const tag=spawnSync('docker',['inspect','--format','{{index .Config.Labels "com.docuarchi.lab"}}','doc135-query-lab-mysql-1'],{encoding:'utf8',windowsHide:true});
 if(tag.status!==0||tag.stdout.trim()!=='doc135')throw Error('LAB_OWNER');
 const run=input=>spawnSync('docker',['exec','-i','doc135-query-lab-mysql-1','sh','/opt/doc135/mysql-client.sh','--batch','--skip-column-names','doc135_lab'],{input,encoding:'utf8',windowsHide:true,timeout:10000});
 const owner=run('SELECT owner FROM doc135_ro_fixture WHERE id=1;\n');if(owner.status!==0||owner.stdout.trim()!=='SQL-READONLY-01-v1')throw Error('AUTH_FIXTURE_OWNER');
 const r=run(sql+';\n');if(r.status!==0)throw Error('AUTH_FIXTURE_WRITE_FAILED');
}
async function error(name,request,cookie,code,operation='query',options){const r=options?await call('/Read.ashx?operation='+operation,{request},cookie,options):await modern(request,cookie,operation);record(name,r);check(r.d.Estado==='Error'&&r.d.Error?.Codigo===code,name);check((r.d.Filas||r.d.Sugerencias||[]).length===0,name+'-no-data');return r;}
async function pair(label,fnA,fnB){const timer=performance.now();const values=await Promise.all([fnA(),fnB()]);const overlap=Math.max(0,Math.min(...values.map(x=>x.end))-Math.max(...values.map(x=>x.start)))/10000;const result={label,wallMs:performance.now()-timer,overlapMs:overlap,values:values.map(x=>({http:x.status,clientMs:x.clientMs,handlerMs:(x.end-x.start)/10000,readOnly:x.readOnly,state:x.d.Estado,error:x.d.Error?.Codigo||null}))};pairs.push(result);console.log(JSON.stringify(result));return values;}
(async()=>{
 let failed;try{
  const cookies={};for(const profile of ['A','B','C','D']){const init=await call('/Fixture.asmx/Init',{profile});check(init.d.Ready&&init.cookie,'init-'+profile);cookies[profile]=init.cookie;}
  const q=query();const old=await legacy(q,cookies.A),now=await modern(q,cookies.A);record('old-page1',old);record('new-page1',now);
  check(now.d.Estado==='Ready'&&now.d.Filas.length===50&&now.d.TieneMas,'page1');check(now.readOnly==='True'&&old.readOnly==='False','provider-mode');check(now.cache.includes('no-store'),'no-store');
  check(digest(old.d.Filas)===digest(now.d.Filas)&&digest(old.d.Columnas)===digest(now.d.Columnas),'same-page-and-columns');
  check(now.d.Filas.some(x=>typeof x.DATE1==='string'&&/^\/Date\(/.test(x.DATE1)),'microsoft-date-format');
  const next={...q,Cursor:old.d.CursorSiguiente};const old2=await legacy(next,cookies.A),now2=await modern(next,cookies.A);record('old-page2',old2);record('new-page2',now2);
  check(now2.d.Estado==='Ready'&&digest(old2.d.Filas)===digest(now2.d.Filas),'cross-route-cursor');check(new Set([...now.d.Filas,...now2.d.Filas].map(x=>x.ID)).size===100,'cursor-no-duplicates');
  const s=query(1,'9913');const os=await legacy(s,cookies.A,'suggestions'),ns=await modern(s,cookies.A,'suggestions');record('old-suggestions',os);record('new-suggestions',ns);check(ns.d.Estado==='Ready'&&digest(os.d.Sugerencias)===digest(ns.d.Sugerencias)&&ns.readOnly==='True','suggestions-equal');
  await error('anonymous',q,null,'GAB_QUERY_SESSION_EXPIRED');await error('foreign-user-cabinet1',q,cookies.B,'GAB_QUERY_FORBIDDEN');
  await error('denied-cabinet2',query(2,'777001','MATRICULA','Exacto'),cookies.A,'GAB_QUERY_FORBIDDEN');
  await error('forged-user-in-body',{...query(2,'777001','MATRICULA','Exacto'),UserId:9100136,GroupId:9100136},cookies.A,'GAB_QUERY_FORBIDDEN');
  const b=await modern(query(2,'777001','MATRICULA','Exacto'),cookies.B);record('allowed-cabinet2',b);check(b.d.Estado==='Ready'&&digest(b.d.Filas.map(x=>x.ID))===digest([1,3]),'cabinet2-dbt');
  for(const profile of ['C','D']){const r=await modern(q,cookies[profile]);record('user-fallback-'+profile,r);check(r.d.Estado==='Ready','user-fallback-'+profile);}
  await error('cursor-other-identity',next,cookies.D,'GAB_QUERY_CURSOR_EXPIRED');await error('hidden-field',query(1,'9913','DBT'),cookies.A,'GAB_QUERY_INVALID');
  await error('mutation-operation',q,cookies.A,'GAB_QUERY_INVALID','delete');await error('malformed-json',q,cookies.A,'GAB_QUERY_INVALID','query',{raw:'{broken'});
  const get=await error('method-get',q,cookies.A,'GAB_QUERY_INVALID','query',{method:'GET'});check(get.status===405,'method-405');
  const media=await error('content-type',q,cookies.A,'GAB_QUERY_INVALID','query',{contentType:'text/plain'});check(media.status===415,'media-415');
  admin('revoke');const revoked=await modern(q,cookies.A);record('revoked-group-with-user-grant',revoked);check(revoked.d.Error?.Codigo==='GAB_QUERY_FORBIDDEN','group-precedence-and-revocation');
  admin('remove');const fallback=await modern(q,cookies.A);record('group-removed-user-fallback',fallback);check(fallback.d.Estado==='Ready','fallback-without-group-record');admin('restore');
  const all=query(1,'9913',null);await pair('legacy-same-session',()=>legacy(all,cookies.A),()=>legacy(s,cookies.A,'suggestions'));
  const concurrent=await pair('readonly-same-session',()=>modern(all,cookies.A),()=>modern(s,cookies.A,'suggestions'));
  check(concurrent.every(x=>x.readOnly==='True'),'read-only-provider-both');check(pairs[1].overlapMs>0&&pairs[0].overlapMs===0,'read-only-overlap');
  const fast=await pair('readonly-two-fast-reads',()=>modern(q,cookies.A),()=>modern(q,cookies.A));check(fast.every(x=>x.d.Estado==='Ready')&&pairs[2].overlapMs>0,'fast-reads-parallel');
  const two=await pair('readonly-different-identities',()=>modern(q,cookies.A),()=>modern(q,cookies.C));check(two.every(x=>x.d.Estado==='Ready'&&x.readOnly==='True'),'independent-identities');
  const writerStarted=performance.now();const held=call('/Fixture.asmx/Hold',{},cookies.A);const marker=p.join(p.dirname(output),'writer-entered');
  while(!fs.existsSync(marker)){if(performance.now()-writerStarted>10000)throw Error('WRITER_DID_NOT_ENTER');await new Promise(r=>setTimeout(r,25));}
  const reading=modern(q,cookies.A);const [w,r]=await Promise.all([held,reading]);
  const mix={label:'exclusive-writer-before-readonly',wallMs:performance.now()-writerStarted,overlapMs:Math.max(0,Math.min(w.end,r.end)-Math.max(w.start,r.start))/10000,values:[w,r].map(x=>({http:x.status,clientMs:x.clientMs,handlerMs:(x.end-x.start)/10000,readOnly:x.readOnly,state:x.d.Estado||null}))};pairs.push(mix);console.log(JSON.stringify(mix));
  check(w.d.Done&&w.readOnly==='False'&&r.d.Estado==='Ready'&&r.readOnly==='True'&&r.start>=w.end,'read-only-respects-active-writer');
  const {QueryClient}=require(p.join(repository,'js/Docuarchi/consulta-gabinete-client.js'));let transported=0;
  const client=new QueryClient(base+'/Legacy.asmx/',async(url,options)=>{transported++;return fetch(url,{...options,headers:{...options.headers,Cookie:cookies.A}});},base+'/Read.ashx');
  const dto=await client.suggestions(s);check(dto.Estado==='Ready'&&digest(dto.Sugerencias)===digest(ns.d.Sugerencias)&&transported===1,'productive-query-client-through-iis');
  for(const profile of ['A','B','C','D']){const audit=await call('/Fixture.asmx/Audit',{},cookies[profile]);check(audit.d.Unchanged,'unchanged-session-'+profile);}
  await call('/Fixture.asmx/Expire',{},cookies.D);await error('expired-session',q,cookies.D,'GAB_QUERY_SESSION_EXPIRED');
 }catch(e){failed=e.message;}finally{admin('restore');}
 fs.writeFileSync(output,JSON.stringify({scope:'Isolated IIS, real production handler/service/authorization/helpers, synthetic DA/RA metadata and identities only; no real login or production acceptance',assertions,cases,pairs,error:failed||null},null,2));
 if(failed)throw Error(failed);console.log('READONLY_IIS_PASS assertions='+assertions+' cases='+cases.length+' pairs='+pairs.length);
})().catch(e=>{console.error('READONLY_IIS_FAILED',e.message);process.exitCode=1;});
