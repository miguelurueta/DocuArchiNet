"use strict";
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const [base,output,repository]=process.argv.slice(2);
const url=new URL(base);assert.equal(url.hostname,'127.0.0.1');assert.equal(url.protocol,'http:');
const table='doc135_acceptance_cabinet',cabinet=13503,marker='DOC135_FUNCTIONAL_V1';
const cases=[];let checks=0;
const check=(v,n)=>{checks++;assert(v,n)};
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function sql(text){
 const r=spawnSync('docker',['exec','-i','doc135-query-lab-mysql-1','sh','/opt/doc135/mysql-client.sh','--batch','--skip-column-names','doc135_lab'],{input:'SET NAMES utf8;\n'+text+';\n',encoding:'utf8',windowsHide:true,timeout:15000});
 if(r.status!==0)throw Error('OWNED_FIXTURE_SQL_FAILED');return r.stdout.trim();
}
function prepare(){
 const r=spawnSync('docker',['inspect','--format','{{index .Config.Labels "com.docuarchi.lab"}}','doc135-query-lab-mysql-1'],{encoding:'utf8',windowsHide:true,timeout:10000});check(r.status===0&&r.stdout.trim()==='doc135','owned-container');
 check(sql('SELECT owner FROM doc135_ro_fixture WHERE id=1')==='SQL-READONLY-01-v1','owned-auth-fixture');
 const existing=sql("SELECT NOMBRE FROM system1 WHERE id_gabinete=13503");check(!existing||existing===table,'cabinet-id-owned');
 const comment=sql("SELECT TABLE_COMMENT FROM information_schema.TABLES WHERE TABLE_SCHEMA='doc135_lab' AND TABLE_NAME='"+table+"'");check(!comment||comment===marker,'table-owned');
 if(!comment){sql('CREATE TABLE '+table+' LIKE mercantil');sql("ALTER TABLE "+table+" COMMENT='"+marker+"'");}
 sql("INSERT IGNORE INTO system1 VALUES(13503,'"+table+"')");
 sql("INSERT IGNORE INTO permisos_grupos_gabinetes(GRUPOS_DA_Clave_Grupo,NOMBRE_GABINETE,CONSULTA_IMAGEN) VALUES(9100135,'"+table+"',1)");
 sql("INSERT IGNORE INTO permisos_usuarios_gabinetes(USUARIOS_DA_Clave_Usuario,NOMBRE_GABINETE,CONSULTA_IMAGEN) VALUES(9100138,'"+table+"',1)");
 [['MATRICULA','INT'],['RAZONSOCIAL','VARCHAR'],['NITCEDULA','VARCHAR'],['DATE1','DATE']].forEach(([name,type],i)=>{
  const id=135030+i,old=sql('SELECT CONCAT(id_gabinete,\':\',CAMPO) FROM DETALLE_GABIENETE WHERE IDENTI='+id);check(!old||old===cabinet+':'+name,'owned-metadata-'+name);
  sql("INSERT IGNORE INTO DETALLE_GABIENETE VALUES("+id+",13503,'"+type+"','"+name+"',1,0,0,'',0,0,0,'"+name+"',1)");
 });
 for(let start=1;start<=5003;start+=500){const rows=[];for(let i=start;i<Math.min(start+500,5004);i++)rows.push('('+i+','+(i===5002?'2':i===5003?'NULL':i%2)+','+(100000+i)+','+(i%10===0?'NULL':"'GRUPO "+(i%17)+"'")+",'000"+(i%100)+"','2026-12-21')");sql('INSERT IGNORE INTO '+table+'(ID,DBT,MATRICULA,RAZONSOCIAL,NITCEDULA,DATE1) VALUES'+rows.join(','));}
 check(sql('SELECT COUNT(*) FROM '+table+' WHERE DBT<=1')==='5001','independent-eligible-count');
}
async function call(route,body,cookie){const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});const raw=await r.json();return {http:r.status,d:typeof raw.d==='string'?JSON.parse(raw.d):raw.d,cookie:r.headers.get('set-cookie')?.split(';')[0]};}
const query=(n=5001,order='ID',direction='ASC')=>({IdGabinete:cabinet,TipoConsulta:'Avanzada',Filtros:[{Campo:'MATRICULA',Operador:'Rango',Desde:n?'100001':'99999',Hasta:String(100000+n)}],Orden:{Campo:order,Direccion:direction},TamanoPagina:100});
const modern=(q,cookie)=>call('/Read.ashx?operation=query',{request:q},cookie);
const asmx=(q,cookie)=>call('/Legacy.asmx/ServiceConsultaGabinetePaginada',{request:q},cookie);
function expected(n,order,direction){const result=sql('SELECT ID FROM '+table+' WHERE DBT<=1 AND MATRICULA>='+ (n?100001:99999)+' AND MATRICULA<='+(100000+n)+' ORDER BY `'+order+'` '+direction+(order==='ID'?'':',ID '+direction));return result?result.split(/\r?\n/).map(Number):[];}
async function walk(n,order,direction,cookie,route=modern){let q=query(n,order,direction),ids=[],pages=0,first;
 for(;;){const r=await route(q,cookie);check(r.http===200,'functional-http');check(r.d.Estado===(n?'Ready':'Empty'),'functional-state');check(Array.isArray(r.d.Filas)&&r.d.Filas.length<=100,'typed-array-bounded');if(!first)first=r.d;ids.push(...r.d.Filas.map(x=>Number(x.ID)));pages++;check(pages<=110,'finite-pages');if(!r.d.TieneMas)break;check(!!r.d.CursorSiguiente,'next-cursor');q={...q,Cursor:r.d.CursorSiguiente};}
 const oracle=expected(n,order,direction);check(JSON.stringify(ids)===JSON.stringify(oracle),'sql-oracle-order-set');check(ids.length===n&&new Set(ids).size===n,'no-loss-or-duplicate');cases.push({case:'pages-'+n+'-'+order+'-'+direction,route:route===modern?'ASHX':'ASMX',count:ids.length,pages,digest:digest(ids)});return first;
}
(async()=>{let failure;try{
 prepare();const a=await call('/Fixture.asmx/Init',{profile:'A'}),d=await call('/Fixture.asmx/Init',{profile:'D'});check(a.d.Ready&&d.d.Ready,'session-init');
 for(const n of [0,1,50,51,5000,5001])await walk(n,'ID','ASC',a.cookie);
 for(const [field,direction]of [['ID','DESC'],['RAZONSOCIAL','ASC'],['RAZONSOCIAL','DESC']])await walk(5001,field,direction,a.cookie);
 const first=await walk(5001,'ID','ASC',a.cookie,asmx);
 const error=async(name,q,cookie,code)=>{const r=await modern(q,cookie);const old=await asmx(q,cookie);check(old.http===200&&old.d.Estado==='Error'&&old.d.Error?.Codigo===code,name+'-asmx');check(r.d.Estado==='Error'&&r.d.Error?.Codigo===code&&r.d.Filas.length===0,name);check(!!r.d.Correlacion&&!!r.d.Error.MensajeVisible,name+'-complete-public');cases.push({case:name,http:r.http,code,reference:digest(r.d.Correlacion)});return r.d;};
 await error('anonymous',query(),null,'GAB_QUERY_SESSION_EXPIRED');await error('foreign-identity',{...query(),Cursor:first.CursorSiguiente},d.cookie,'GAB_QUERY_CURSOR_EXPIRED');
 await error('changed-page-size',{...query(),Cursor:first.CursorSiguiente,TamanoPagina:50},a.cookie,'GAB_QUERY_CURSOR_EXPIRED');
 await error('changed-filter',{...query(5000),Cursor:first.CursorSiguiente},a.cookie,'GAB_QUERY_CURSOR_EXPIRED');
 await error('invalid-page-size',{...query(),TamanoPagina:101},a.cookie,'GAB_QUERY_INVALID');
 await error('forbidden-cabinet',{...query(),IdGabinete:2},a.cookie,'GAB_QUERY_FORBIDDEN');
 const expired=await call('/Legacy.asmx/ExpiredCursor',{request:query()},a.cookie);await error('expired-cursor',{...query(),Cursor:expired.d.Cursor},a.cookie,'GAB_QUERY_CURSOR_EXPIRED');
 for(const [fault,code]of [['timeout','GAB_QUERY_TIMEOUT'],['missing-table','GAB_QUERY_UNAVAILABLE']]){const r=await call('/Legacy.asmx/FaultQuery',{request:query(),fault},a.cookie);check(r.http===200&&r.d.Estado==='Error'&&r.d.Error.Codigo===code,'fixed-fault-'+fault);check(!!r.d.Correlacion&&!!r.d.Error.MensajeVisible&&r.d.Filas.length===0,'fixed-fault-contract');cases.push({case:'fixed-fault-'+fault,http:r.http,code});}
 const invalid=await error('invalid-order',{...query(),Orden:{Campo:'NOT_ALLOWED',Direccion:'ASC'}},a.cookie,'GAB_QUERY_INVALID');
 const logDir=path.join(path.dirname(output),'www','App_Data','GabineteQueryDiagnostics');const logFiles=fs.existsSync(logDir)?fs.readdirSync(logDir).filter(n=>n.endsWith('.jsonl')):[];
 const events=logFiles.flatMap(n=>fs.readFileSync(path.join(logDir,n),'utf8').trim().split(/\r?\n/).filter(Boolean).map(l=>JSON.parse(l)));
 const matched=events.filter(e=>JSON.stringify(e).includes(invalid.Correlacion));check(matched.length>0,'private-event-corresponds-public-reference');cases.push({case:'private-diagnostic',matchingEvents:matched.length});
 const parameter=[{IdGabinete:String(cabinet),TipoConsulta:1,ValorConsulta:'',ClassConfigGeneralService:[{name_campo:'MATRICULA',tipo_campo:'INT',value_campo:'100001',value_campo_beetwen:'105001'}]}];
 const legacy=await call('/Legacy.asmx/OldList',{Parameter:parameter},a.cookie);cases.push({case:'legacy-response-shape',http:legacy.http,kind:Array.isArray(legacy.d)?'array':typeof legacy.d,count:Array.isArray(legacy.d)?legacy.d.length:null});check(legacy.http===200&&Array.isArray(legacy.d)&&legacy.d.length===1,'legacy-envelope');const row=legacy.d[0];check(row.Error_result==='YES','legacy-success');const rows=JSON.parse(row.Obj_ilist_row_generic);check(rows.length===5000&&Array.isArray(row.Obj_ilist_fileds_generic),'legacy-5000-policy-and-columns');cases.push({case:'legacy-compatibility',count:rows.length});
 for(const [label,cookie]of [['A',a.cookie],['D',d.cookie]]){const audit=await call('/Fixture.asmx/Audit',{},cookie);check(audit.d.Unchanged,'session-unchanged-'+label);}
 }catch(e){failure=String(e.message).slice(0,180);}finally{fs.writeFileSync(output,JSON.stringify({scope:'LOCAL isolated IIS Express / real ASMX, ASHX, Service, Resolve and MySQL; synthetic identities and 5003 fixture rows; no product configuration/storage changes',assertions:checks,cases,error:failure||null},null,2));}
 if(failure)throw Error(failure);console.log('DOC135_FUNCTIONAL_PASS assertions='+checks+' cases='+cases.length);
})().catch(e=>{console.error('DOC135_FUNCTIONAL_FAILED',e.message);process.exitCode=1;});
