'use strict';
// Composición sobre sesiones, driver y SELECT de DOC111. No crea recursos.
const shared=require('./doc111-importacion-carpetas.cjs');
const check=(ok,code)=>{if(!ok)throw Error('DOC111_NAME_'+code);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function unchanged(before,after,added){
 check(same(before.original,after.original)&&same(before.intentos,after.intentos)&&before.detencion===after.detencion,'ORIGINAL_OR_EFFECT_CHANGED');
 check(after.correcciones.length===before.correcciones.length+added&&same(before.correcciones,after.correcciones.slice(0,before.correcciones.length)),'HISTORY_CHANGED');
}
function persisted(before,after,request){
 unchanged(before,after,1);
 const record=JSON.parse(after.correcciones.at(-1).datos_doc);
 check(record.LoteId===request.loteId&&record.ArchivoId===request.archivoId&&record.ClaveOperacion===request.claveOperacion&&record.Nombre?.Nombre===request.nombrePropuesto&&record.Nombre.Version===request.versionCorreccionEsperada+1,'CORRECTION_BINDING_INVALID');
}
async function runNameCorrectionRace({driver,peer,controls,requests,authorization}){
 check(driver&&peer&&driver!==peer&&requests?.length===2,'RACE_SCOPE_INVALID');
 for(const request of requests){shared.nameCorrectionRequest(request,true);shared.assertNameCorrectionAuthorization(authorization,request,true);}
 const [a,b]=requests;
 check(['loteId','archivoId','revisionArchivoEsperada','revisionLoteEsperada','versionCorreccionEsperada'].every(k=>a[k]===b[k])&&a.claveOperacion!==b.claveOperacion&&a.nombrePropuesto!==b.nombrePropuesto,'RACE_SCOPE_INVALID');
 const before=await controls.snapshotNombre(a.loteId,a.archivoId);
 // Las dos solicitudes se despachan antes de observar sus respuestas. Se espera
 // su cierre aun ante fallo: no se inicia una tercera operación para repararlas.
 const outcomes=await Promise.allSettled([driver.request('CorregirNombreArchivo',a),peer.request('CorregirNombreArchivo',b)]);
 const winners=outcomes.map((o,i)=>o.status==='fulfilled'?i:-1).filter(i=>i>=0);
 check(winners.length===1,'RACE_WINNER_NOT_UNIQUE');
 const winner=winners[0],loser=1-winner,error=outcomes[loser].reason;
 check(error?.message==='DOC111_OPERATION_NOT_CONFIRMED'&&error.httpStatus===409&&error.serverCode==='CONFLICTO_REVISION','RACE_UNEXPECTED_FAILURE');
 shared.nameCorrectionResponse(outcomes[winner].value,requests[winner],true);
 const after=await controls.snapshotNombre(a.loteId,a.archivoId);persisted(before,after,requests[winner]);
 for(const index of [winner,loser]){
  const request=requests[index],read=await driver.request('ConsultarCorreccionNombre',{loteId:a.loteId,archivoId:a.archivoId,claveOperacion:request.claveOperacion});
  check(read.nombreEfectivo===requests[winner].nombrePropuesto&&read.versionCorreccion===a.versionCorreccionEsperada+1,'RACE_LOOKUP_INVALID');
  check(index===winner?same(read.resultadoOperacion,outcomes[winner].value):read.resultadoOperacion===null,'RACE_LOOKUP_INVALID');
 }
 unchanged(after,await controls.snapshotNombre(a.loteId,a.archivoId),0);
 return {winner,version:a.versionCorreccionEsperada+1,correctionPosts:2,confirmedCorrections:1,documentWrites:0};
}
function suppressCorrectionResponse({auth,profile,request,checkpoint}){
 shared.nameCorrectionRequest(request,true);check(typeof checkpoint==='function','LOSS_SCOPE_INVALID');
 const target=new URL('webservice/WebServiceImportacionCarpetas.asmx/CorregirNombreArchivo',profile.baseUrl).href;
 const pin=JSON.stringify(request);let attempted=false,dropped=false;
 const session={...auth,context:{request:{post:async(url,options)=>{
  if(url!==target||JSON.stringify(options.data?.solicitud)!==pin)return auth.context.request.post(url,options);
  check(!attempted,'LOSS_ALREADY_CONSUMED');attempted=true;
  const response=await auth.context.request.post(url,options);
  try{check(response.status()===200,'LOSS_OUTCOME_UNCONFIRMED');await checkpoint();}
  finally{await response.dispose?.();}
  dropped=true;
  // Frontera de entrega al cliente, como DOC118: el transporte recibió el
  // HTTP; el driver no recibe el cuerpo. No simula un corte de red/servidor.
  throw Error('DOC111_NAME_RESPONSE_DELIVERY_SUPPRESSED');
 }}}};
 return {session,wasDropped:()=>dropped};
}
async function runNameCorrectionLostAck({driver,createLostDriver,controls,request,authorization}){
 shared.nameCorrectionRequest(request,true);shared.assertNameCorrectionAuthorization(authorization,request,true);
 const before=await controls.snapshotNombre(request.loteId,request.archivoId);
 let checkpointConfirmed=false;
 const lost=createLostDriver(async()=>{persisted(before,await controls.snapshotNombre(request.loteId,request.archivoId),request);checkpointConfirmed=true;});
 check(lost?.driver&&lost.driver!==driver&&typeof lost.wasDropped==='function','LOSS_SCOPE_INVALID');
 let failed=false;
 try{await lost.driver.request('CorregirNombreArchivo',request);}catch{failed=true;}
 check(failed&&checkpointConfirmed&&lost.wasDropped(),'LOSS_OUTCOME_UNCONFIRMED');
 // Consulta con la misma clave; jamás se reenvía CorregirNombreArchivo.
 const read=await driver.request('ConsultarCorreccionNombre',{loteId:request.loteId,archivoId:request.archivoId,claveOperacion:request.claveOperacion});
 shared.nameCorrectionResponse(read.resultadoOperacion,request,true);
 check(read.nombreEfectivo===request.nombrePropuesto&&read.versionCorreccion===request.versionCorreccionEsperada+1,'LOSS_LOOKUP_INVALID');
 const after=await controls.snapshotNombre(request.loteId,request.archivoId);persisted(before,after,request);
 return {version:read.versionCorreccion,correctionPosts:1,lookupOnly:true,documentWrites:0};
}
module.exports={runNameCorrectionRace,runNameCorrectionLostAck,suppressCorrectionResponse};
