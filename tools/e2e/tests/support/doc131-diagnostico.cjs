'use strict';
// Segmento de lectura del ejecutor DOC111. No produce fallos, efectos ni DDL.
const crypto=require('node:crypto');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_HISTORY_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
function validateWindow(m,profile){
 const fields=['version','issueKey','windowId','actorRef','ambitoRef','dllSha256','loteId','archivoId','rechazoOperacionId','confirmacionOperacionId'];
 if(m?.version===2)fields.push('rechazoCerteza','rechazoCodigo');
 if(m?.version===3)fields.push('rechazoCerteza','rechazoCodigo','expectedCause','producerWindowId');
 check(m&&typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).length===fields.length&&Object.keys(m).every(k=>fields.includes(k)),'WINDOW_INVALID');
 check([1,2,3].includes(m.version)&&(m.version===1||m.rechazoCerteza==='INCIERTO'&&m.rechazoCodigo==='CONFLICTO_REVISION')&&m.issueKey===(m.version===3?'DOC-132':'DOC-131')&&['windowId','rechazoOperacionId','confirmacionOperacionId'].every(k=>/^[a-f0-9]{32}$/.test(m[k]||''))&&m.rechazoOperacionId!==m.confirmacionOperacionId&&/^[a-f0-9]{64}$/.test(m.dllSha256||''),'WINDOW_INVALID');
 check(['actorRef','ambitoRef','loteId','archivoId'].every(k=>id(m[k]))&&['LOTE','EXPEDIENTE'].includes(profile.mode),'WINDOW_INVALID');
 if(m.version===3){const catalog=require('../../../../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js')({}).diagnosticos;check(/^[a-f0-9]{32}$/.test(m.producerWindowId||'')&&m.producerWindowId!==m.windowId&&Object.hasOwn(catalog,m.expectedCause),'WINDOW_INVALID');check(profile.rootNames[0]==='DOC132'+m.producerWindowId.slice(0,12)+'-20261202','FIXTURE_SCOPE_INVALID');}
 else check(profile.rootNames[0].startsWith('DOC131-'+m.windowId.slice(0,12)+'-'),'FIXTURE_SCOPE_INVALID');
 // Ventanas consumidas de DOC130 no son fixtures DOC131.
 check(!['63','64'].includes(m.loteId),'HISTORICAL_RESOURCE_FORBIDDEN');return m;
}
function assertScope(grant,request){
 const m=grant?.diagnosticWindow;
 const issueAuthorized=m?.issueKey==='DOC-131'||m?.issueKey==='DOC-132'&&[3,4].includes(m.version)&&grant.listingWindow===m.windowId;
 check(grant?.environment===true&&grant.account===true&&grant.select===true&&grant.effects!==true&&grant.discardable!==true&&issueAuthorized&&/^[a-f0-9]{32}$/.test(m.windowId||''),'AUTHORIZATION_REQUIRED');
 const operations=[m.version===4?m.correccionOperacionId:m.rechazoOperacionId,m.confirmacionOperacionId];
 if(m.version===4)check(operations.every(v=>/^[a-f0-9]{32}$/.test(v||''))&&operations[0]!==operations[1],'SCOPE_REQUIRED');
 check(request&&Object.keys(request).every(k=>['nivelRef','loteId','tipoRecurso','recursoId','operacionId','antesDeId','hastaId','tamanoPagina'].includes(k))&&request.nivelRef===m.nivelRef&&request.loteId===m.loteId&&request.tipoRecurso==='ARCHIVO'&&request.recursoId===m.archivoId&&operations.includes(request.operacionId)&&request.tamanoPagina===1,'SCOPE_REQUIRED');
 for(const key of ['antesDeId','hastaId'])if(request[key]!==undefined)check(id(request[key]),'CURSOR_INVALID');
 if(request.antesDeId!==undefined)check(request.hastaId!==undefined&&BigInt(request.antesDeId)<=BigInt(request.hastaId),'CURSOR_INVALID');
}
// Reutiliza el rechazo planificado de DOC131; una solicitud, cero efectos esperados.
async function proveExpectedStaleCorrection({driver,controls,correction,grant,observations}){
 const scope=grant?.nameCorrection,window=grant?.diagnosticFaultWindow;
 check(['environment','account','select','effects','discardable'].every(k=>grant?.[k]===true)&&scope?.issueKey==='DOC-132'&&/^[a-f0-9]{32}$/.test(window||'')&&window===scope.windowId&&grant.listingWindow===window&&scope.loteId===correction.loteId&&scope.archivoId===correction.archivoId,'AUTHORIZATION_REQUIRED');
 check(Number.isInteger(correction.revisionArchivoEsperada)&&correction.revisionArchivoEsperada>0&&correction.revisionArchivoEsperada<4294967293&&Array.isArray(observations),'SCOPE_REQUIRED');
 const before=await controls.snapshotNombre(correction.loteId,correction.archivoId),business=await controls.snapshot(correction.loteId),seen=observations.length;
 const stale={...correction,claveOperacion:crypto.randomBytes(16).toString('hex'),revisionArchivoEsperada:correction.revisionArchivoEsperada+1};
 let rejected=false;try{await driver.request('CorregirNombreArchivo',stale);}catch(e){check(e.message==='DOC111_OPERATION_NOT_CONFIRMED'&&e.operation==='CorregirNombreArchivo'&&e.httpStatus===409&&e.serverCode==='CONFLICTO_REVISION','UNEXPECTED_REJECTION');rejected=true;}
 check(rejected&&observations.length===seen+1,'STALE_REVISION_ACCEPTED');const observation=observations.at(-1);
 check(observation?.operation==='CorregirNombreArchivo'&&observation.ok===false&&observation.httpStatus===409&&observation.persistence==='REGISTRADO'&&/^[a-f0-9]{32}$/.test(observation.operationId||''),'DIAGNOSTIC_NOT_ACKNOWLEDGED');
 check(JSON.stringify(before)===JSON.stringify(await controls.snapshotNombre(correction.loteId,correction.archivoId))&&JSON.stringify(business)===JSON.stringify(await controls.snapshot(correction.loteId)),'REJECTION_CHANGED_BUSINESS');
 return {operationId:observation.operationId,loteId:correction.loteId,archivoId:correction.archivoId,newEffects:0};
}
async function runReadWindow({driver,query,manifest,profile,verifyReopen=true}){
 check(typeof verifyReopen==='boolean','REOPEN_OPTION_INVALID');
 if(manifest.version===3)validateWindow(manifest,profile);
 if(manifest.version===4)check(manifest.issueKey==='DOC-132'&&/^[a-f0-9]{32}$/.test(manifest.windowId||'')&&(manifest.producerWindowId===undefined||/^[a-f0-9]{32}$/.test(manifest.producerWindowId)&&manifest.producerWindowId!==manifest.windowId)&&profile.rootNames[0]==='DOC132I'+(manifest.producerWindowId||manifest.windowId).slice(0,12)&&['actorRef','ambitoRef','loteId','archivoId'].every(k=>id(manifest[k])),'FIXTURE_SCOPE_INVALID');
 const shape={nivelRef:profile.nivelRef,loteId:manifest.loteId,tipoRecurso:'ARCHIVO',recursoId:manifest.archivoId,tamanoPagina:1};
 const snapshot=async()=>{
  const out=[];
  for(const table of ['lote','raiz','archivo','intento','evento']){
   const key={lote:'lote_id',raiz:'raiz_id',archivo:'archivo_id',intento:'intento_id',evento:'evento_id'}[table];
   const sql=table==='archivo'?'SELECT a.* FROM ra_integracion_archivo a INNER JOIN ra_integracion_raiz r ON r.raiz_id=a.raiz_id WHERE r.lote_id=? ORDER BY a.archivo_id LIMIT 1001':'SELECT * FROM ra_integracion_'+table+' WHERE lote_id=? ORDER BY '+key+' LIMIT 1001';
   const rows=await query('RA',sql,[manifest.loteId]);
   check(Array.isArray(rows)&&rows.length<=1000,'SELECT_LIMIT');
   if(table==='lote')check(rows.length===1&&String(rows[0].solicitante_ref)===manifest.actorRef&&String(rows[0].ambito_ref)===manifest.ambitoRef&&String(rows[0].nivel_ref)===profile.nivelRef,'OWNER_MISMATCH');
   if(manifest.version===3&&table==='raiz'){let data;try{data=JSON.parse(rows[0]?.datos_doc);}catch{}check(rows.length===1&&data?.NombreOriginal===profile.rootNames[0],'FIXTURE_SCOPE_INVALID');}
   if(manifest.version===3&&table==='intento'){const storage=rows.filter(r=>r.fase==='ALMACENAR');check(storage.length===1&&storage[0].estado==='CONFIRMADO','SINGLE_ATTEMPT_NOT_PROVEN');}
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
 const firstOperation=manifest.version===4?manifest.correccionOperacionId:manifest.rechazoOperacionId;
 const rejected=await read(firstOperation);
 if(manifest.version===4)check(rejected.row.fase==='OPERATIVA','CORRECTION_NOT_PROVEN');
 else check(rejected.row.clasificacion==='RECHAZO_CONOCIDO'&&rejected.row.certezaObservada===(manifest.version>=2?manifest.rechazoCerteza:'NO_INICIADO')&&(manifest.version<2||rejected.row.codigo===manifest.rechazoCodigo),'REJECTION_NOT_PROVEN');
 if(manifest.version===3)check(rejected.row.codigo===manifest.expectedCause||rejected.row.incidencias?.some(i=>i.Codigo===manifest.expectedCause),'EXPECTED_CAUSE_NOT_PROVEN');
 if(verifyReopen){await driver.reopen(manifest.loteId);
 const reopened=await read(firstOperation);
 check(JSON.stringify(rejected)===JSON.stringify(reopened),'REOPEN_CHANGED');}
 const confirmed=await read(manifest.confirmacionOperacionId);
 check(confirmed.row.fase==='ALMACENAMIENTO'&&confirmed.row.certezaObservada==='CONFIRMADO','CONFIRMATION_NOT_PROVEN');
 const tail=await driver.request('ConsultarDiagnosticosImportacion',{...shape,operacionId:manifest.confirmacionOperacionId,hastaId:confirmed.page.hastaId,antesDeId:confirmed.row.diagnosticoId});
 check(tail?.disponible===true&&tail.elementos?.length===0&&tail.siguienteCursor===null,'CURSOR_INVALID');
 check(before===await snapshot(),'BUSINESS_STATE_CHANGED');
 return {status:'PASS',windowId:manifest.windowId,loteId:manifest.loteId,archivoId:manifest.archivoId,historyRead:true,reopenUnchanged:verifyReopen,cursorVerified:true,businessUnchanged:true,newEffects:0,...(manifest.version===3?{expectedCauseVerified:true}:{} )};
}
function safeResult(line,manifest){
 const prefix='DOC111_HISTORY_RESULT=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!manifest||!line.startsWith(prefix))return null;
 let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
 if(r?.status!=='PASS'||r.windowId!==manifest.windowId||r.loteId!==manifest.loteId||r.archivoId!==manifest.archivoId||r.newEffects!==0||!['historyRead','reopenUnchanged','cursorVerified','businessUnchanged'].every(k=>r[k]===true))return null;
 if(manifest.version===3&&r.expectedCauseVerified!==true)return null;
 return {status:'PASS',windowId:r.windowId,loteId:r.loteId,archivoId:r.archivoId,newEffects:0,historyRead:true,reopenUnchanged:true,cursorVerified:true,businessUnchanged:true,...(manifest.version===3?{expectedCauseVerified:true}:{})};
}
module.exports={validateWindow,assertScope,runReadWindow,safeResult,proveExpectedStaleCorrection};
