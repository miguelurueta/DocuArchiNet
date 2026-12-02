'use strict';
// Segmento de lectura del ejecutor DOC111. No produce fallos, efectos ni DDL.
const crypto=require('node:crypto');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_HISTORY_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
function validateWindow(m,profile){
 const fields=['version','issueKey','windowId','actorRef','ambitoRef','dllSha256','loteId','archivoId','rechazoOperacionId','confirmacionOperacionId'];
 if(m?.version===2)fields.push('rechazoCerteza','rechazoCodigo');
 check(m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===fields.length&&Object.keys(m).every(k=>fields.includes(k)),'WINDOW_INVALID');
 check([1,2].includes(m.version)&&(m.version===1||m.rechazoCerteza==='INCIERTO'&&m.rechazoCodigo==='CONFLICTO_REVISION')&&m.issueKey==='DOC-131'&&['windowId','rechazoOperacionId','confirmacionOperacionId'].every(k=>/^[a-f0-9]{32}$/.test(m[k]||''))&&m.rechazoOperacionId!==m.confirmacionOperacionId&&/^[a-f0-9]{64}$/.test(m.dllSha256||''),'WINDOW_INVALID');
 check(['actorRef','ambitoRef','loteId','archivoId'].every(k=>id(m[k]))&&['LOTE','EXPEDIENTE'].includes(profile.mode),'WINDOW_INVALID');
 check(profile.rootNames[0].startsWith('DOC131-'+m.windowId.slice(0,12)+'-'),'FIXTURE_SCOPE_INVALID');
 // Ventanas consumidas de DOC130 no son fixtures DOC131.
 check(!['63','64'].includes(m.loteId),'HISTORICAL_RESOURCE_FORBIDDEN');return m;
}
function assertScope(grant,request){
 const m=grant?.diagnosticWindow;
 check(grant?.environment===true&&grant.account===true&&grant.select===true&&grant.effects!==true&&grant.discardable!==true&&m?.issueKey==='DOC-131'&&/^[a-f0-9]{32}$/.test(m.windowId||''),'AUTHORIZATION_REQUIRED');
 check(request&&Object.keys(request).every(k=>['nivelRef','loteId','tipoRecurso','recursoId','operacionId','antesDeId','hastaId','tamanoPagina'].includes(k))&&request.nivelRef===m.nivelRef&&request.loteId===m.loteId&&request.tipoRecurso==='ARCHIVO'&&request.recursoId===m.archivoId&&[m.rechazoOperacionId,m.confirmacionOperacionId].includes(request.operacionId)&&request.tamanoPagina===1,'SCOPE_REQUIRED');
 for(const key of ['antesDeId','hastaId'])if(request[key]!==undefined)check(id(request[key]),'CURSOR_INVALID');
 if(request.antesDeId!==undefined)check(request.hastaId!==undefined&&BigInt(request.antesDeId)<=BigInt(request.hastaId),'CURSOR_INVALID');
}
async function runReadWindow({driver,query,manifest,profile,verifyReopen=true}){
 check(typeof verifyReopen==='boolean','REOPEN_OPTION_INVALID');
 const shape={nivelRef:profile.nivelRef,loteId:manifest.loteId,tipoRecurso:'ARCHIVO',recursoId:manifest.archivoId,tamanoPagina:1};
 const snapshot=async()=>{
  const out=[];
  for(const table of ['lote','raiz','archivo','intento','evento']){
   const key={lote:'lote_id',raiz:'raiz_id',archivo:'archivo_id',intento:'intento_id',evento:'evento_id'}[table];
   const sql=table==='archivo'?'SELECT a.* FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=? ORDER BY a.archivo_id LIMIT 1001':'SELECT * FROM ra_integracion_'+table+' WHERE lote_id=? ORDER BY '+key+' LIMIT 1001';
   const rows=await query('RA',sql,[manifest.loteId]);
   check(Array.isArray(rows)&&rows.length<=1000,'SELECT_LIMIT');
   if(table==='lote')check(rows.length===1&&String(rows[0].solicitante_ref)===manifest.actorRef&&String(rows[0].ambito_ref)===manifest.ambitoRef&&String(rows[0].nivel_ref)===profile.nivelRef,'OWNER_MISMATCH');
   out.push(rows);
  }
  return crypto.createHash('sha256').update(JSON.stringify(out)).digest('hex');
 };
 const before=await snapshot();
 const read=async operation=>{
  const page=await driver.request('ConsultarDiagnosticosImportacion',{...shape,operacionId:operation});
  check(page?.disponible===true&&Array.isArray(page.elementos)&&page.elementos.length===1&&page.siguienteCursor===null,'OBSERVATION_REQUIRED');
  const row=page.elementos[0];
  check(row.operacionId===operation&&row.loteId===manifest.loteId&&row.archivoId===manifest.archivoId&&id(row.diagnosticoId),'CORRELATION_INVALID');return {page,row};
 };
 const rejected=await read(manifest.rechazoOperacionId);
 check(rejected.row.clasificacion==='RECHAZO_CONOCIDO'&&rejected.row.certezaObservada===(manifest.version===2?manifest.rechazoCerteza:'NO_INICIADO')&&(manifest.version!==2||rejected.row.codigo===manifest.rechazoCodigo),'REJECTION_NOT_PROVEN');
 if(verifyReopen){await driver.reopen(manifest.loteId);
 const reopened=await read(manifest.rechazoOperacionId);
 check(JSON.stringify(rejected)===JSON.stringify(reopened),'REOPEN_CHANGED');}
 const confirmed=await read(manifest.confirmacionOperacionId);
 check(confirmed.row.fase==='ALMACENAMIENTO'&&confirmed.row.certezaObservada==='CONFIRMADO','CONFIRMATION_NOT_PROVEN');
 const tail=await driver.request('ConsultarDiagnosticosImportacion',{...shape,operacionId:manifest.confirmacionOperacionId,hastaId:confirmed.page.hastaId,antesDeId:confirmed.row.diagnosticoId});
 check(tail?.disponible===true&&tail.elementos?.length===0&&tail.siguienteCursor===null,'CURSOR_INVALID');
 check(before===await snapshot(),'BUSINESS_STATE_CHANGED');
 return {status:'PASS',windowId:manifest.windowId,loteId:manifest.loteId,archivoId:manifest.archivoId,historyRead:true,reopenUnchanged:verifyReopen,cursorVerified:true,businessUnchanged:true,newEffects:0};
}
function safeResult(line,manifest){
 const prefix='DOC111_HISTORY_RESULT=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!manifest||!line.startsWith(prefix))return null;
 let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
 if(r?.status!=='PASS'||r.windowId!==manifest.windowId||r.loteId!==manifest.loteId||r.archivoId!==manifest.archivoId||r.newEffects!==0||!['historyRead','reopenUnchanged','cursorVerified','businessUnchanged'].every(k=>r[k]===true))return null;
 return {status:'PASS',windowId:r.windowId,loteId:r.loteId,archivoId:r.archivoId,newEffects:0,historyRead:true,reopenUnchanged:true,cursorVerified:true,businessUnchanged:true};
}
module.exports={validateWindow,assertScope,runReadWindow,safeResult};
