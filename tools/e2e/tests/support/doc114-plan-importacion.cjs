'use strict';
const crypto=require('node:crypto');
const {validateProfile}=require('./doc111-importacion-carpetas.cjs');
const {safePost}=require('./doc110-safe-request.cjs');
const SCENARIOS=Object.freeze(['PLAN-01','PLAN-02','PLAN-03','PLAN-FI','PLAN-FI-NEG']);
const DATE_NEGATIVES=Object.freeze({
  'missing-date':undefined,'null-date':null,'empty-date':'','leading-space':' 2024-02-29','trailing-space':'2024-02-29 ',
  'impossible-date':'2023-02-29','below-range':'0999-12-31','above-range':'10000-01-01',
  'date-with-time':'2024-02-29T00:00:00','date-with-zone':'2024-02-29T00:00:00Z',
  'numeric-date':20240229,'boolean-date':true,'object-date':{value:'2024-02-29'},'array-date':['2024-02-29']
});
const DATE_NEGATIVE_KEYS=Object.freeze([...Object.keys(DATE_NEGATIVES),'mixed-partial','mixed-partial-segmented','unexpected-legacy-date']);
const check=(ok,code)=>{if(!ok)throw Error('DOC114_'+code);};
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function safePlanObservation(value){
  if(!object(value)||!['PrepararPlan','RegistrarPartePreparacion','ConsultarRevisionPlan','ConsultarPreparacionPlan'].includes(value.operation)||!Number.isInteger(value.httpStatus)||value.httpStatus<100||value.httpStatus>599||typeof value.domainEnvelope!=='boolean'||typeof value.hasData!=='boolean')return null;
  const codes=['OK','SOLICITUD_INVALIDA','ACCESO_DENEGADO','CONFIGURACION_INVALIDA','CONFLICTO_REVISION','LIMITE_EXCEDIDO','CAPACIDAD_NO_DISPONIBLE','SESION_REQUERIDA','SOLICITUD_NO_VERIFICADA','ERROR_INTERNO','ORIGEN_CAMBIADO','ORIGEN_NO_DISPONIBLE','ESQUEMA_FUENTES_INCOMPLETO'];
  return {operation:value.operation,httpStatus:value.httpStatus,code:codes.includes(value.code)?value.code:null,domainEnvelope:value.domainEnvelope,hasData:value.hasData,...(/^[a-f0-9]{32}$/.test(value.operationId||'')?{operationId:value.operationId}:{})};
}
function planResponseError(code,operation,response,body){
  const error=Error('DOC114_'+code);
  const observation=safePlanObservation({operation,httpStatus:response?.status?.(),code:body?.codigo,domainEnvelope:typeof body?.ok==='boolean'&&typeof body?.codigo==='string',hasData:body?.datos!=null,operationId:body?.operacionId});
  if(observation)error.observation=observation;
  if(body?.ok===false&&body.datos==null)error.domainRejected=true;
  return error;
}
const stable=v=>JSON.stringify(canonical(v));
function canonical(v){
  if(Array.isArray(v))return v.map(canonical);
  if(!object(v))return v;
  return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));
}
function comparePreparationDocuments(storedSnapshot,responseSnapshot,storedResult,responseResult){
  const snapshot=value=>{
    const copy=structuredClone(value);
    if(copy?.Configuracion?.NombreListadoDocumental===null)delete copy.Configuracion.NombreListadoDocumental;
    if(Array.isArray(copy?.Reglas))for(const rule of copy.Reglas)if(rule?.Proveedor===null)delete rule.Proveedor;
    return copy;
  };
  const result=value=>{
    const copy=structuredClone(value);
    if(Array.isArray(copy?.Elementos))for(const element of copy.Elementos){
      if(element?.NombreListadoDocumental===null)delete element.NombreListadoDocumental;
      if(Array.isArray(element?.Valores))for(const item of element.Valores)if(item?.Procedencia===null)delete item.Procedencia;
    }
    return copy;
  };
  // Sólo atributos opcionales con NullValueHandling.Ignore en estas fronteras.
  // No eliminar IDs ni otros campos nulos/ausentes, ni procedencias configuradas.
  return {snapshotEqual:stable(snapshot(storedSnapshot))===stable(snapshot(responseSnapshot)),resultEqual:stable(result(storedResult))===stable(result(responseResult))};
}
function comparePublishedSnapshot(stored,published){
  const normalized=value=>{
    if(!object(value)||!Array.isArray(value.Reglas)||value.Reglas.some(r=>!object(r)||typeof r.DestinoTipo!=='string'||typeof r.DestinoRef!=='string'))return null;
    const copy=structuredClone(value),keys=copy.Reglas.map(r=>r.DestinoTipo+':'+r.DestinoRef);
    if(new Set(keys).size!==keys.length)return null;
    const compare=(a,b)=>a<b?-1:a>b?1:0;
    // La publicación se lee por Orden; PrepararPersistencia fija orden ordinal
    // DestinoTipo/DestinoRef. Se conserva el campo Orden y cada identidad/valor.
    copy.Reglas.sort((a,b)=>compare(a.DestinoTipo,b.DestinoTipo)||compare(a.DestinoRef,b.DestinoRef));
    return copy;
  };
  const a=normalized(stored),b=normalized(published);
  return a!==null&&b!==null&&comparePreparationDocuments(a,b,null,null).snapshotEqual;
}
function authorize(profile,scope){
  validateProfile(profile);
  check(object(scope)&&[...SCENARIOS,'RECIB-01','RECIB-02','RECIB-03'].includes(scope.scenario),'SCENARIO_INVALID');
  check(['environment','account','select','effects','discardable'].every(k=>scope[k]===true),'AUTHORIZATION_REQUIRED');
  check(!profile.ignoreHttpsErrors||scope.tls===true,'TLS_AUTHORIZATION_REQUIRED');
  check(Number.isInteger(scope.maximumPreparations)&&scope.maximumPreparations>=1&&scope.maximumPreparations<=64,'PREPARATION_BUDGET_REQUIRED');
  if(scope.foreignLevel!==undefined)check(id(scope.foreignLevel)&&scope.foreignLevel!==profile.nivelRef,'FOREIGN_LEVEL_INVALID');
  if(scope.invalidVersion!==undefined)check(id(scope.invalidVersion)&&scope.invalidVersion!==profile.versionId,'INVALID_VERSION_INVALID');
}
function validateReviewResources(resources){
  check(object(resources)&&Object.keys(resources).every(k=>['plans','preparations'].includes(k))&&Array.isArray(resources.plans)&&Array.isArray(resources.preparations),'REVIEW_RESOURCES_REQUIRED');
  check(resources.plans.length<=4&&resources.preparations.length<=2&&resources.plans.length+resources.preparations.length>0,'REVIEW_RESOURCE_BUDGET');
  check(resources.plans.every(p=>object(p)&&Object.keys(p).length===2&&id(p.planId)&&Number.isInteger(p.revision)&&p.revision>0&&p.revision<=4294967295)&&new Set(resources.plans.map(p=>p.planId)).size===resources.plans.length,'REVIEW_PLAN_INVALID');
  check(resources.preparations.every(id)&&new Set(resources.preparations).size===resources.preparations.length,'REVIEW_PREPARATION_INVALID');
  return structuredClone(resources);
}
function validateReviewRequest(operation,payload,resources){
  check(object(payload),'REVIEW_REQUEST_INVALID');
  if(operation==='ConsultarRevisionPlan'){
    check(Object.keys(payload).every(k=>['planId','revision','tipo','pagina','ambito'].includes(k))&&resources.plans.some(p=>p.planId===payload.planId&&p.revision===payload.revision),'REVIEW_PLAN_NOT_AUTHORIZED');
    check(['RESUMEN','VALORES','INCIDENCIAS'].includes(payload.tipo)&&Number.isInteger(payload.pagina)&&payload.pagina>=1&&payload.pagina<=4&&(payload.ambito===undefined||['RAIZ','ARCHIVO'].includes(payload.ambito)),'REVIEW_PAGE_INVALID');
  }else{
    check(operation==='ConsultarPreparacionPlan'&&Object.keys(payload).length===3&&Object.keys(payload).every(k=>['preparacionId','tipo','pagina'].includes(k))&&resources.preparations.includes(payload.preparacionId)&&payload.tipo==='RESUMEN'&&payload.pagina===1,'REVIEW_PREPARATION_NOT_AUTHORIZED');
  }
}
function createPreparationClient(auth,profile,scope,onReference=()=>{},options={}){
  check(object(options)&&Object.keys(options).every(k=>['readOnly','segmented','review'].includes(k))&&['readOnly','segmented'].every(k=>options[k]===undefined||typeof options[k]==='boolean')&&!(options.readOnly&&options.segmented)&&(options.review===undefined||options.readOnly===true),'CLIENT_OPTIONS_INVALID');
  options={...options};scope=object(scope)?{...scope}:scope;profile=object(profile)?{...profile}:profile;
  if(options.readOnly){validateProfile(profile);check(scope?.environment===true&&scope.account===true&&scope.effects!==true&&scope.discardable!==true&&(!profile.ignoreHttpsErrors||scope.tls===true),'READ_AUTHORIZATION_REQUIRED');}
  else authorize(profile,scope);
  if(options.segmented)check(['PLAN-FI','PLAN-FI-NEG'].includes(scope.scenario),'SEGMENTED_SCENARIO_REQUIRED');
  const review=options.review===undefined?null:validateReviewResources(options.review);
  if(review)check(Number.isInteger(scope.maximumReadCalls)&&scope.maximumReadCalls>=1&&scope.maximumReadCalls<=64&&(scope.securityProbes===undefined||typeof scope.securityProbes==='boolean'),'READ_BUDGET_REQUIRED');
  let token,attempts=0,uncertain=false,preparationId,planId,calls=0,lastObservation=null;
  async function refreshToken(){token=await auth.page.locator('#doc111-importacion').getAttribute('data-token');check(typeof token==='string'&&token.length>0,'TOKEN_UNAVAILABLE');}
  async function request(operation,payload,expectedCodes=[],probe){
    check(!uncertain,'UNCERTAIN_OPERATION_REQUIRES_REVIEW');
    const segmented=['IniciarPreparacionPlan','RegistrarPartePreparacion','ValidarPartePreparacion','SellarPreparacionPlan','ConsultarPreparacionPlan','ConsultarRevisionPlan'];
    check((options.segmented?segmented:['AbrirImportacion','ListarPerfilesImportacion','PrepararPlan',...(review?['ConsultarPreparacionPlan','ConsultarRevisionPlan']:[])]).includes(operation),'OPERATION_NOT_ALLOWED');
    if(options.readOnly)check(operation!=='PrepararPlan','READONLY_OPERATION_REQUIRED');
    check(object(payload)&&Array.isArray(expectedCodes)&&expectedCodes.every(c=>['SOLICITUD_INVALIDA','ACCESO_DENEGADO','CONFIGURACION_INVALIDA','CONFLICTO_REVISION','LIMITE_EXCEDIDO','CAPACIDAD_NO_DISPONIBLE',...(review&&scope.securityProbes?['SOLICITUD_NO_VERIFICADA']:[])].includes(c)),'REQUEST_INVALID');
    check(probe===undefined||review&&scope.securityProbes===true&&['MISSING_CSRF','BAD_CSRF','FOREIGN_ORIGIN','UNKNOWN_JSON'].includes(probe)&&expectedCodes.length===1&&expectedCodes[0]===(probe==='UNKNOWN_JSON'?'CONFIGURACION_INVALIDA':'SOLICITUD_NO_VERIFICADA'),'READ_PROBE_NOT_AUTHORIZED');
    if(review){
      check(calls<scope.maximumReadCalls&&JSON.stringify({solicitud:payload}).length<=65536,'READ_REQUEST_BUDGET');
      if(['ConsultarPreparacionPlan','ConsultarRevisionPlan'].includes(operation))validateReviewRequest(operation,payload,review);
      else check(probe===undefined,'READ_PROBE_NOT_AUTHORIZED');
    }
    const initial=['PrepararPlan','IniciarPreparacionPlan','AbrirImportacion','ListarPerfilesImportacion'].includes(operation);
    if(initial)check(payload.nivelRef===profile.nivelRef||expectedCodes.length>0&&payload.nivelRef===scope.foreignLevel,'LEVEL_NOT_AUTHORIZED');
    if(options.segmented){
      check(calls<64,'SEGMENTED_REQUEST_BUDGET_EXHAUSTED');
      check(JSON.stringify({solicitud:payload}).length<=65536,'SEGMENTED_REQUEST_TOO_LARGE');
      if(operation==='IniciarPreparacionPlan')check(preparationId===undefined,'PREPARATION_ALREADY_STARTED');
      else if(operation==='ConsultarRevisionPlan')check(id(planId)&&payload.planId===planId,'PLAN_NOT_AUTHORIZED');
      else check(id(preparationId)&&payload.preparacionId===preparationId,'PREPARATION_NOT_AUTHORIZED');
    }
    const mutation=['PrepararPlan','IniciarPreparacionPlan','RegistrarPartePreparacion','ValidarPartePreparacion','SellarPreparacionPlan'].includes(operation);
    if(operation==='PrepararPlan'||operation==='IniciarPreparacionPlan'){
      check(attempts<scope.maximumPreparations,'PREPARATION_BUDGET_EXHAUSTED');
      check(payload.versionId===profile.versionId||expectedCodes.length>0&&payload.versionId===scope.invalidVersion,'VERSION_NOT_AUTHORIZED');
      attempts++;
    }
    check(typeof token==='string'&&token.length>0,'TOKEN_UNAVAILABLE');
    const headers={'X-Importacion-Carpetas-CSRF':token,Origin:new URL(profile.baseUrl).origin};
    if(probe==='MISSING_CSRF')delete headers['X-Importacion-Carpetas-CSRF'];
    if(probe==='BAD_CSRF')headers['X-Importacion-Carpetas-CSRF']='doc128-invalid-token';
    if(probe==='FOREIGN_ORIGIN')headers.Origin='https://doc128-origin.invalid';
    const wirePayload=probe==='UNKNOWN_JSON'?{...payload,usuarioRef:'0'}:payload;
    let response,body;calls++;
    try{
      response=await safePost(auth.context.request,new URL('webservice/WebServiceImportacionCarpetas.asmx/'+operation,profile.baseUrl).href,{maxRedirects:0,headers,data:{solicitud:wirePayload}},operation);
      const raw=await response.json();body=raw?.d??raw;
    }catch{
      if(mutation||review)uncertain=true;
      const error=planResponseError('RESULT_NOT_CONFIRMED',operation,response,body);lastObservation=error.observation||null;throw error;
    }
    lastObservation=safePlanObservation({operation,httpStatus:response.status(),code:body?.codigo,domainEnvelope:typeof body?.ok==='boolean'&&typeof body?.codigo==='string',hasData:body?.datos!=null,operationId:body?.operacionId});
    // Conservar referencia antes de comprobar los demás datos de la respuesta.
    if(operation==='PrepararPlan'&&id(body?.datos?.planId))onReference({planId:body.datos.planId});
    if(operation==='IniciarPreparacionPlan'&&id(body?.datos?.preparacionId)){preparationId=body.datos.preparacionId;onReference({preparacionId:preparationId});}
    if(operation==='SellarPreparacionPlan'&&id(body?.datos?.planId)){planId=body.datos.planId;onReference({planId,preparacionId:preparationId});}
    if(expectedCodes.length){
      const rejected=(probe?response.status()===(probe==='UNKNOWN_JSON'?400:403):[400,401,403,409,413,503].includes(response.status()))&&body?.ok===false&&body.datos==null&&expectedCodes.includes(body.codigo);
      if(!rejected&&(mutation||review))uncertain=true;
      if(!rejected)throw planResponseError('EXPECTED_REJECTION_NOT_VERIFIED',operation,response,body);
      return {status:response.status(),code:body.codigo,rejected:true};
    }
    if(response.status()!==200||body?.ok!==true||!object(body.datos)){if(mutation||review)uncertain=true;throw planResponseError('RESULT_NOT_CONFIRMED',operation,response,body);}
    return body.datos;
  }
  return {refreshToken,request,get attempts(){return attempts;},get calls(){return calls;},get uncertain(){return uncertain;},get observation(){return lastObservation?{...lastObservation}:null;}};
}
function assertPreparation(data,request,expected){
  check(object(data)&&id(data.planId)&&Number.isInteger(data.revision)&&data.revision>0&&/^[a-f0-9]{64}$/.test(data.planHash)&&data.nivelRef===request.nivelRef,'PLAN_INVALID');
  check(typeof data.expiraUtc==='string'&&Number.isFinite(Date.parse(data.expiraUtc)),'PLAN_EXPIRY_INVALID');
  check(object(data.snapshot)&&String(data.snapshot.VersionId)===request.versionId&&object(data.resultado),'PLAN_CONTEXT_INVALID');
  const result=data.resultado;
  check(typeof result.PuedeConfirmar==='boolean'&&Array.isArray(result.UnidadesElegibles)&&Array.isArray(result.Incidencias)&&Array.isArray(result.Elementos),'RESULT_INVALID');
  check(result.Incidencias.every(object),'INCIDENCE_INVALID');
  const roots=new Set(request.raices.map(r=>r.idCliente)),files=new Set(request.archivos.map(a=>a.raizIdCliente+':'+a.idCliente));
  const importDates=request.raices.filter(r=>r.fechaInicialImportacion!==undefined).map(r=>r.fechaInicialImportacion);
  if(importDates.length){
    check(importDates.length===request.raices.length&&importDates.every(d=>d===importDates[0])&&data.fechaInicialImportacion===importDates[0],'IMPORT_DATE_CHANGED');
    for(const root of request.raices){const values=result.Elementos.find(e=>e.Ambito==='RAIZ'&&e.RaizIdCliente===root.idCliente)?.Valores;check(Array.isArray(values)&&values.some(v=>v.DestinoTipo==='CAMPO_EXPEDIENTE'&&v.DestinoRef==='FECHA_INICIAL'&&v.FuenteTipo==='IMPORTACION'&&v.TipoValor==='FECHA'&&v.Valor===root.fechaInicialImportacion),'IMPORT_DATE_NOT_RESOLVED');}
  }else{
    check(!Object.hasOwn(data,'fechaInicialImportacion'),'UNEXPECTED_IMPORT_DATE');
  }
  check(result.UnidadesElegibles.every(r=>roots.has(r))&&new Set(result.UnidadesElegibles).size===result.UnidadesElegibles.length,'ELIGIBILITY_INVALID');
  check(result.Elementos.length===roots.size+files.size&&result.Elementos.every(e=>object(e)&&Array.isArray(e.Valores)&&e.Valores.every(object)&&(e.Ambito==='RAIZ'?roots.has(e.RaizIdCliente):e.Ambito==='ARCHIVO'&&files.has(e.RaizIdCliente+':'+e.ArchivoIdCliente))),'INVENTORY_RESULT_INVALID');
  check(new Set(result.Elementos.map(e=>e.Ambito+':'+e.RaizIdCliente+':'+(e.ArchivoIdCliente||''))).size===result.Elementos.length,'DUPLICATE_RESULT');
  if(expected.confirmable!==undefined)check(result.PuedeConfirmar===expected.confirmable,'POLICY_RESULT_INVALID');
  if(expected.eligible)check(stable([...result.UnidadesElegibles].sort())===stable([...expected.eligible].sort()),'POLICY_RESULT_INVALID');
  for(const issue of expected.incidences||[])check(result.Incidencias.some(i=>object(i)&&i.Codigo===issue.code&&(issue.root===undefined||i.RaizIdCliente===issue.root)&&(issue.file===undefined||i.ArchivoIdCliente===issue.file)),'INCIDENCE_NOT_FOUND');
  for(const value of expected.values||[]){
    const element=result.Elementos.find(e=>e.RaizIdCliente===value.root&&(value.file===undefined?e.Ambito==='RAIZ':e.ArchivoIdCliente===value.file));
    const found=element?.Valores.find(v=>v.DestinoTipo===value.type&&v.DestinoRef===value.ref);
    check(object(found)&&found.Valor===value.value&&found.Diferido===value.deferred,'VALUE_NOT_VERIFIED');
    if(value.deferred)check(found.Valor===null&&typeof found.PropiedadPendiente==='string'&&found.PropiedadPendiente.length>0,'DEFERRED_SOURCE_INVALID');
  }
  return crypto.createHash('sha256').update(stable({snapshot:data.snapshot,resultado:data.resultado})).digest('hex');
}
async function prepareSegmented(client,c,onReference=()=>{}){
  const request=c.request,key=crypto.randomBytes(16).toString('hex');
  // Una entrada por parte: fuerza múltiples partes sin aumentar el corpus o los límites.
  check(request.raices.length>=2&&request.raices.length<=8&&request.archivos.length>=2&&request.archivos.length<=8,'SEGMENTED_FIXTURE_LIMIT');
  const parts=['RAICES','ARCHIVOS'].flatMap(tipo=>(tipo==='RAICES'?request.raices:request.archivos).map((row,i)=>({tipo,numero:i+1,raices:tipo==='RAICES'?[row]:[],archivos:tipo==='ARCHIVOS'?[row]:[]})));
  let state=await client.request('IniciarPreparacionPlan',{nivelRef:request.nivelRef,versionId:request.versionId,clavePreparacion:key,totalRaices:request.raices.length,totalArchivos:request.archivos.length,totalBytes:request.archivos.reduce((sum,a)=>(BigInt(sum)+BigInt(a.bytes)).toString(),'0'),partesRaices:request.raices.length,partesArchivos:request.archivos.length});
  check(id(state.preparacionId)&&!Object.hasOwn(state,'fechaInicialImportacion'),'EMPTY_PREPARATION_HAS_DATE');
  const initial=await client.request('ConsultarPreparacionPlan',{preparacionId:state.preparacionId,tipo:'RESUMEN',pagina:1});
  check(initial.revision===state.revision&&!Object.hasOwn(initial,'fechaInicialImportacion'),'EMPTY_PREPARATION_HAS_DATE');
  for(const part of parts){
    const expected=c.rejectCodes&&part.tipo==='RAICES'&&part.numero===c.rejectPart?c.rejectCodes:[];
    const before={preparacionId:state.preparacionId,revision:state.revision};
    state=await client.request('RegistrarPartePreparacion',{preparacionId:state.preparacionId,revisionEsperada:state.revision,...part},expected);
    if(expected.length){check(state.rejected,'SEGMENTED_REJECTION_REQUIRED');return {...state,...before};}
  }
  check(!c.rejectCodes,'SEGMENTED_REJECTION_REQUIRED');
  const recovered=await client.request('ConsultarPreparacionPlan',{preparacionId:state.preparacionId,tipo:'RESUMEN',pagina:1});
  check(recovered.revision===state.revision&&recovered.fechaInicialImportacion===request.raices[0].fechaInicialImportacion,'RECOVERED_IMPORT_DATE_CHANGED');
  for(const part of parts)state=await client.request('ValidarPartePreparacion',{preparacionId:state.preparacionId,revisionEsperada:state.revision,tipo:part.tipo,numero:part.numero});
  const summary=await client.request('SellarPreparacionPlan',{preparacionId:state.preparacionId,revisionEsperada:state.revision,claveCierre:key});
  onReference({planId:summary.planId,preparacionId:state.preparacionId});
  const readSummary=await client.request('ConsultarRevisionPlan',{planId:summary.planId,revision:summary.revision,tipo:'RESUMEN',pagina:1});
  check(stable(readSummary)===stable(summary),'SEGMENTED_SUMMARY_CHANGED');
  const values=[],eligible=[],incidences=[];
  for(const tipo of ['VALORES','INCIDENCIAS']){
    for(let pagina=1;pagina<=4;pagina++){
      const page=await client.request('ConsultarRevisionPlan',{planId:summary.planId,revision:summary.revision,tipo,pagina});
      check(page.planId===summary.planId&&page.planHash===summary.planHash&&page.revision===summary.revision&&page.fechaInicialImportacion===summary.fechaInicialImportacion&&page.tipo===tipo&&page.pagina===pagina,'SEGMENTED_PAGE_CHANGED');
      const rows=tipo==='VALORES'?page.valores:page.incidencias;check(Array.isArray(rows)&&rows.length<=25&&typeof page.puedeHaberMas==='boolean','SEGMENTED_PAGE_INVALID');
      (tipo==='VALORES'?values:incidences).push(...rows);if(tipo==='VALORES')eligible.push(...page.unidadesElegiblesPagina);
      if(!page.puedeHaberMas)break;check(rows.length>0&&pagina<4,'SEGMENTED_PAGE_BUDGET');
    }
  }
  check(values.length===request.raices.length+request.archivos.length&&incidences.length===summary.totalIncidencias&&new Set(eligible).size===summary.unidadesElegibles,'SEGMENTED_TOTAL_CHANGED');
  return {planId:summary.planId,revision:summary.revision,planHash:summary.planHash,nivelRef:summary.nivelRef,expiraUtc:summary.expiraUtc,fechaInicialImportacion:summary.fechaInicialImportacion,resultado:{PuedeConfirmar:summary.puedeConfirmar,UnidadesElegibles:[...new Set(eligible)],Incidencias:incidences,Elementos:values}};
}
function createPlanControls(query,profile,identity){
  validateProfile(profile);check(object(identity)&&id(identity.userRef)&&id(identity.ambitoRef),'CONTROL_IDENTITY_REQUIRED');
  const parameters=[identity.userRef,identity.ambitoRef,profile.nivelRef,profile.versionId];
  const one=rows=>{check(Array.isArray(rows)&&rows.length===1,'CONTROL_ROW_NOT_UNIQUE');return rows[0];};
  async function read(label,origin,sql,args){
    try{return await query(origin,sql,args);}catch(error){
      const suffix=/^DOC111_SELECT_([A-Z_]{3,35})$/.exec(error?.message)?.[1];
      const allowed=['AUTHENTICATION_FAILED','DSN_UNAVAILABLE','DRIVER_UNAVAILABLE','DATABASE_ACCESS_DENIED','DATABASE_UNAVAILABLE','CONNECTION_UNAVAILABLE','OPEN_FAILED','QUERY_FAILED','COLUMN_UNAVAILABLE','TABLE_UNAVAILABLE','QUERY_UNSUPPORTED','RESULT_FAILED','INPUT_FAILED','FAILED'];
      throw Error('DOC114_CONTROL_'+label+'_'+(allowed.includes(suffix)?suffix:'FAILED'));
    }
  }
  async function count(label,origin,sql,args){const r=one(await read(label,origin,sql,args));check(/^\d+$/.test(String(r.total)),'CONTROL_COUNT_INVALID');return BigInt(r.total).toString();}
  async function snapshot(){
    const version=one(await read('VERSION','RA','SELECT gabinete_id FROM ra_integracion_perfil_version WHERE version_id=?',[profile.versionId]));
    check(id(String(version.gabinete_id)),'CONTROL_CABINET_INVALID');
    const cabinet=one(await read('CABINET','DA','SELECT NOMBRE FROM system1 WHERE id_gabinete=?',[String(version.gabinete_id)]));
    check(typeof cabinet.NOMBRE==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(cabinet.NOMBRE),'CONTROL_IDENTIFIER_INVALID');
    return {
      plans:await count('PLANS','RA','SELECT COUNT(*) AS total FROM ra_integracion_plan WHERE usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=?',parameters),
      lots:await count('LOTS','RA','SELECT COUNT(*) AS total FROM ra_integracion_lote WHERE solicitante_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=?',parameters),
      roots:await count('ROOTS','RA','SELECT COUNT(*) AS total FROM expediente_archivo e INNER JOIN ra_pro_niveles_has_expediente_archivo r ON r.expediente_archivo_ID_EXPEDIENTE=e.ID_EXPEDIENTE WHERE e.ID_USUARIO_GESTION=? AND e.ID_EMPRESA_EXPEDIENTE=? AND r.ra_pro_niveles_id_nivel=?',parameters.slice(0,3)),
      documents:await count('DOCUMENTS','DA','SELECT COUNT(*) AS total FROM `'+cabinet.NOMBRE+'` g INNER JOIN registro_producion_documental r ON r.ID_REGISTRO_PRODUCION_DOCUMENTAL=g.ID_INVENTARIO_DOCUMENTAL AND r.ID_DOCUMENTO_DOCUARCHI_ALMACEN=g.ID AND r.EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=g.ID_EXPEDIENTE WHERE g.ID_USUARIO_GESTION=? AND r.ID_EMPRESA_DOCUMENTO=? AND r.NOMBRE_GABINETE=?',[...parameters.slice(0,2),cabinet.NOMBRE])
    };
  }
  async function readStored(planId,expectedHash){
    check(id(planId)&&/^[a-f0-9]{64}$/.test(expectedHash),'RESUME_REFERENCE_INVALID');
    const row=one(await read('STORED_PLAN','RA',"SELECT esquema_doc,estado,revision,HEX(plan_hash) AS huella,contexto_doc,config_doc,manifiesto_doc,resultado_doc,DATE_FORMAT(creado_utc,'%Y-%m-%dT%H:%i:%sZ') AS creado_utc,DATE_FORMAT(expira_utc,'%Y-%m-%dT%H:%i:%sZ') AS expira_utc FROM ra_integracion_plan WHERE plan_id=? AND usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=?",[planId,...parameters]));
    check(String(row.huella).toLowerCase()===expectedHash,'RESUME_PLAN_HASH_CHANGED');
    check(Number.isSafeInteger(Number(row.revision))&&Number(row.revision)>0&&typeof row.estado==='string','STORED_PLAN_INVALID');
    let context,snapshot,manifest,result;try{context=JSON.parse(row.contexto_doc);snapshot=JSON.parse(row.config_doc);manifest=JSON.parse(row.manifiesto_doc);result=JSON.parse(row.resultado_doc);}catch{throw Error('DOC114_STORED_JSON_INVALID');}
    check([context,snapshot,manifest,result].every(object),'STORED_JSON_INVALID');
    const schema=Number(row.esquema_doc);
    check([1,2].includes(schema)&&(schema===2)===(manifest.Esquema===2)&&(schema===2)===(result.Esquema===2),'STORED_SCHEMA_INVALID');
    const fragments=[];
    if(schema===2){
      check(id(manifest.PreparacionId)&&result.PreparacionId===manifest.PreparacionId&&manifest.Huella===expectedHash&&result.Huella===expectedHash,'STORED_SEGMENT_REFERENCE_INVALID');
      fragments.push(...await read('FRAGMENTS','RA',"SELECT f.tipo,f.numero,f.contenido_doc,HEX(f.contenido_hash) AS huella FROM ra_integracion_preparacion_resultado f INNER JOIN ra_integracion_preparacion p ON p.preparacion_id=f.preparacion_id WHERE p.preparacion_id=? AND p.plan_id=? AND p.usuario_ref=? AND p.ambito_ref=? AND p.nivel_ref=? AND p.version_id=? AND f.tipo IN ('RAICES','ARCHIVOS','ELEMENTOS','INCIDENCIAS','ELEGIBLES','CONFIRMABLE') ORDER BY f.tipo,f.numero LIMIT 33",[manifest.PreparacionId,planId,...parameters]));
      const groups=Object.fromEntries(['RAICES','ARCHIVOS','ELEMENTOS','INCIDENCIAS','ELEGIBLES','CONFIRMABLE'].map(k=>[k,[]]));
      check(fragments.length>=6&&fragments.length<=32,'STORED_FRAGMENT_COUNT_INVALID');
      for(const f of fragments){
        check(Object.hasOwn(groups,f.tipo)&&Number(f.numero)===groups[f.tipo].length+1&&typeof f.contenido_doc==='string'&&crypto.createHash('sha256').update(f.contenido_doc).digest('hex')===String(f.huella).toLowerCase(),'STORED_FRAGMENT_INVALID');
        let values;try{values=JSON.parse(f.contenido_doc);}catch{throw Error('DOC114_STORED_FRAGMENT_INVALID');}
        check(f.contenido_doc.length<=262144&&Array.isArray(values)&&values.length<=100,'STORED_FRAGMENT_INVALID');groups[f.tipo].push(values);
      }
      check(Object.values(groups).every(g=>g.length>0)&&groups.CONFIRMABLE.length===1&&groups.CONFIRMABLE[0].length===1,'STORED_FRAGMENT_MISSING');
      const reconstructed={Raices:groups.RAICES.flat(),Archivos:groups.ARCHIVOS.flat()},evaluation={PuedeConfirmar:groups.CONFIRMABLE[0][0],UnidadesElegibles:groups.ELEGIBLES.flat(),Elementos:groups.ELEMENTOS.flat(),Incidencias:groups.INCIDENCIAS.flat()};
      check(manifest.Cantidad===reconstructed.Raices.length+reconstructed.Archivos.length&&result.Cantidad===evaluation.Elementos.length+evaluation.Incidencias.length+evaluation.UnidadesElegibles.length+1,'STORED_SEGMENT_COUNT_CHANGED');
      manifest=reconstructed;result=evaluation;
    }
    check(context.UsuarioRef===identity.userRef&&context.AmbitoRef===identity.ambitoRef&&context.NivelRef===profile.nivelRef,'STORED_CONTEXT_INVALID');
    check(snapshot.VersionId===profile.versionId,'STORED_VERSION_CHANGED');
    check(Array.isArray(manifest.Raices)&&Array.isArray(manifest.Archivos)&&typeof result.PuedeConfirmar==='boolean'&&['Elementos','Incidencias','UnidadesElegibles'].every(k=>Array.isArray(result[k])),'STORED_RESULT_INVALID');
    check(Number.isFinite(Date.parse(row.creado_utc))&&Date.parse(row.expira_utc)>Date.parse(row.creado_utc),'STORED_EXPIRY_INVALID');
    return {planId,expectedHash,identity:{...identity},profile:{nivelRef:profile.nivelRef,versionId:profile.versionId},row,fragments,schema,context,snapshot,manifest,result};
  }
  async function verifyPlan(data,request){
    const {row,snapshot,manifest,result}=await readStored(data.planId,data.planHash);
    check(['REVISABLE','BLOQUEADO'].includes(row.estado)&&Number(row.revision)===data.revision,'STORED_PLAN_INVALID');
    const comparison=comparePreparationDocuments(snapshot,data.snapshot,result,data.resultado);
    check(comparison.snapshotEqual&&comparison.resultEqual,'STORED_RESULT_CHANGED');
    check(row.expira_utc===data.expiraUtc,'STORED_EXPIRY_INVALID');
    const compare=(a,b)=>a<b?-1:a>b?1:0;
    const expected={Raices:request.raices.map(r=>({SeleccionId:r.seleccionId,IdCliente:r.idCliente,Nombre:r.nombre,...(r.fechaInicialImportacion!==undefined?{FechaInicialImportacion:r.fechaInicialImportacion}:{})})).sort((a,b)=>compare(a.IdCliente,b.IdCliente)),
      Archivos:request.archivos.map(a=>({IdCliente:a.idCliente,RaizIdCliente:a.raizIdCliente,Nombre:a.nombre,RutaRelativa:a.rutaRelativa,Bytes:a.bytes,UltimaModificacionLocal:a.ultimaModificacionLocal})).sort((a,b)=>compare(a.RaizIdCliente,b.RaizIdCliente)||compare(a.IdCliente,b.IdCliente))};
    check(stable(manifest)===stable(expected),'STORED_MANIFEST_CHANGED');
    return {verified:true};
  }
  async function readExisting(planId,expectedHash){
    const {row,snapshot,result}=await readStored(planId,expectedHash);
    return {planId,revision:Number(row.revision),planHash:expectedHash,nivelRef:profile.nivelRef,expiraUtc:row.expira_utc,snapshot,resultado:result};
  }
  function unchanged(before,after,preparations){
    check(Number.isInteger(preparations)&&preparations>=0&&BigInt(after.plans)-BigInt(before.plans)===BigInt(preparations),'PLAN_COUNT_CHANGED');
    check(['lots','roots','documents'].every(k=>after[k]===before[k]),'DOCUMENT_EFFECT_FOUND');return true;
  }
  async function readSnapshot(planId){
    check(id(planId),'PLAN_INVALID');
    const row=one(await read('SNAPSHOT','RA','SELECT config_doc FROM ra_integracion_plan WHERE plan_id=? AND usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=?',[planId,...parameters]));
    return JSON.parse(row.config_doc);
  }
  async function publication(){
    const version=one(await read('PUBLICATION','RA','SELECT version_id,estado,revision,configuracion_doc,HEX(config_hash) AS huella FROM ra_integracion_perfil_version WHERE version_id=?',[profile.versionId]));
    const rules=await read('PUBLICATION_RULES','RA','SELECT destino_tipo,destino_ref,regla_doc FROM ra_integracion_perfil_regla WHERE version_id=? ORDER BY destino_tipo,destino_ref',[profile.versionId]);
    check(version.estado==='PUBLICADA'&&rules.length>0,'PUBLICATION_REQUIRED');return stable({version,rules});
  }
  async function verifyRejectedPreparation(response,c){
    check(id(response.preparacionId),'PREPARATION_INVALID');
    const args=[response.preparacionId,...parameters];
    const header=one(await read('REJECTED_PREPARATION','RA','SELECT revision,estado,plan_id FROM ra_integracion_preparacion WHERE preparacion_id=? AND usuario_ref=? AND ambito_ref=? AND nivel_ref=? AND version_id=?',args));
    check(Number(header.revision)===response.revision&&header.estado==='BORRADOR'&&header.plan_id==null,'REJECTED_PREPARATION_CHANGED');
    const parts=await read('REJECTED_PARTS','RA','SELECT f.tipo,f.numero,f.contenido_doc FROM ra_integracion_preparacion_parte f INNER JOIN ra_integracion_preparacion p ON p.preparacion_id=f.preparacion_id WHERE p.preparacion_id=? AND p.usuario_ref=? AND p.ambito_ref=? AND p.nivel_ref=? AND p.version_id=? ORDER BY f.tipo,f.numero',args);
    check(parts.length===c.rejectPart-1,'REJECTED_PART_PERSISTED');
    for(const [i,part]of parts.entries()){
      const r=c.request.raices[i];
      check(part.tipo==='RAICES'&&Number(part.numero)===i+1&&stable(JSON.parse(part.contenido_doc))===stable([{SeleccionId:r.seleccionId,IdCliente:r.idCliente,Nombre:r.nombre,FechaInicialImportacion:r.fechaInicialImportacion}]),'REJECTED_PART_CHANGED');
    }
  }
  return {snapshot,verifyPlan,unchanged,readStored,readExisting,readSnapshot,publication,verifyRejectedPreparation};
}
function validateResumePlan(session,resume){
  if(resume===undefined)return null;
  check(object(resume)&&Object.keys(resume).length===3&&((session.scenario==='PLAN-01'&&resume.caseKey==='valid-format-a')||(session.scenario==='PLAN-03'&&resume.caseKey==='baseline'))&&id(resume.planId)&&/^[a-f0-9]{64}$/.test(resume.planHash)&&session.cases[0].key===resume.caseKey&&!session.cases[0].rejectCodes,'RESUME_SCOPE_INVALID');
  return resume;
}
function validateDateNegatives(session){
  check(session.profiles.length===3&&new Set(session.profiles.map(p=>p.versionId)).size===3&&session.profiles.every(p=>p.nivelRef===session.profiles[0].nivelRef),'DATE_NEGATIVE_PROFILES_REQUIRED');
  check(session.profiles[0].mode==='EXPEDIENTE'&&session.profiles[1].mode==='PARCIAL'&&['EXPEDIENTE','LOTE'].includes(session.profiles[2].mode),'DATE_NEGATIVE_POLICY_REQUIRED');
  check(session.cases.length===DATE_NEGATIVE_KEYS.length&&DATE_NEGATIVE_KEYS.every(k=>session.cases.some(c=>c.key===k)),'DATE_NEGATIVE_COVERAGE_REQUIRED');
  for(const c of session.cases){
    const partial=c.key.startsWith('mixed-partial'),legacy=c.key==='unexpected-legacy-date',segmented=c.key==='mixed-partial-segmented';
    check(c.profile===(partial?1:legacy?2:0)&&c.transport===(segmented?'SEGMENTADO':'CLASICO'),'DATE_NEGATIVE_CASE_SCOPE_INVALID');
    check(c.request.raices.length===(segmented?3:2)&&c.request.archivos.length===c.request.raices.length,'DATE_NEGATIVE_MANIFEST_REQUIRED');
    const wrongType=['numeric-date','boolean-date','object-date','array-date'].includes(c.key);
    check(stable(c.rejectCodes)===stable([wrongType?'CONFIGURACION_INVALIDA':'SOLICITUD_INVALIDA'])&&c.expected===undefined,'DATE_NEGATIVE_REJECTION_REQUIRED');
    if(partial){
      check(segmented?c.rejectPart===3:c.rejectPart===undefined,'DATE_REJECT_PART_REQUIRED');
      const dates=c.request.raices.map(r=>r.fechaInicialImportacion);
      check(dates.slice(0,-1).every(d=>d==='2024-02-29')&&dates.at(-1)==='2025-04-01','DISTANT_DATE_PART_REQUIRED');
    }else{
      check(c.rejectPart===undefined,'DATE_NEGATIVE_CASE_SCOPE_INVALID');
      const expected=legacy?'2024-02-29':DATE_NEGATIVES[c.key];
      check(c.request.raices.every(r=>expected===undefined?!Object.hasOwn(r,'fechaInicialImportacion'):Object.hasOwn(r,'fechaInicialImportacion')&&stable(r.fechaInicialImportacion)===stable(expected)),'DATE_NEGATIVE_VALUE_REQUIRED');
    }
    // Bind every file to one complete root; an unrelated inventory error must
    // not satisfy a date rejection before the date contract is reached.
    check(new Set(c.request.raices.map(r=>r.idCliente)).size===c.request.raices.length&&new Set(c.request.archivos.map(a=>a.idCliente)).size===c.request.archivos.length,'DATE_NEGATIVE_MANIFEST_REQUIRED');
    for(const [i,r]of c.request.raices.entries()){
      const f=c.request.archivos[i];
      check(r.idCliente==='r'+(i+1)&&r.seleccionId==='s'+(i+1)&&typeof r.nombre==='string'&&/^[A-Za-z0-9_-]{1,45}$/.test(r.nombre)&&f.idCliente==='a'+(i+1)&&f.raizIdCliente===r.idCliente&&f.nombre==='evidencia.pdf'&&f.rutaRelativa===r.nombre+'/evidencia.pdf'&&f.bytes==='677'&&f.ultimaModificacionLocal==='0','DATE_NEGATIVE_MANIFEST_REQUIRED');
      check(Object.keys(r).every(k=>['idCliente','seleccionId','nombre','fechaInicialImportacion'].includes(k))&&Object.keys(f).length===6,'DATE_NEGATIVE_MANIFEST_REQUIRED');
    }
    check(Object.keys(c.request).length===4,'DATE_NEGATIVE_MANIFEST_REQUIRED');
  }
}
function assertDateNegativePublication(serialized,profile,index){
  let publication,configuration,rules;
  try{publication=JSON.parse(serialized);configuration=JSON.parse(publication.version.configuracion_doc);rules=publication.rules.map(r=>JSON.parse(r.regla_doc));}catch{throw Error('DOC114_DATE_PUBLICATION_INVALID');}
  const initial=rules.filter(r=>r?.DestinoTipo==='CAMPO_EXPEDIENTE'&&r.DestinoRef==='FECHA_INICIAL');
  check(String(publication.version.version_id)===profile.versionId&&initial.length===1,'DATE_PUBLICATION_INVALID');
  check(configuration.ModoIntegridad===(index===1?'PARCIAL_PERMITIDO':'COMPLETO_OBLIGATORIO')&&configuration.AmbitoIntegridad===(index===1?'NO_APLICA':profile.mode),'DATE_PUBLICATION_POLICY_CHANGED');
  check(index===2?['CONSTANTE','CARPETA'].includes(initial[0].FuenteTipo)&&!rules.some(r=>r.FuenteTipo==='IMPORTACION'):initial[0].FuenteTipo==='IMPORTACION'&&initial[0].TipoValor==='FECHA'&&initial[0].EtapaResolucion==='PREFLIGHT','DATE_PUBLICATION_SOURCE_CHANGED');
}
function validateSession(session){
  const closed=(v,keys)=>check(object(v)&&Object.keys(v).every(k=>keys.includes(k)),'SESSION_CONTRACT_INVALID');
  closed(session,['version','scenario','identity','profiles','cases','foreignLevel','invalidVersion','runtimeRoot']);
  check(Buffer.byteLength(JSON.stringify(session),'utf8')<=28000,'SESSION_TRANSPORT_BUDGET_EXCEEDED');
  check(session.version===1&&SCENARIOS.includes(session.scenario),'SESSION_INVALID');
  check(typeof session.runtimeRoot==='string'&&require('node:path').isAbsolute(session.runtimeRoot),'RUNTIME_ROOT_REQUIRED');
  closed(session.identity,['userRef','ambitoRef']);check(id(session.identity.userRef)&&id(session.identity.ambitoRef),'CONTROL_IDENTITY_REQUIRED');
  check(Array.isArray(session.profiles)&&session.profiles.length>=1&&session.profiles.length<=8,'PROFILES_REQUIRED');
  session.profiles.forEach(validateProfile);
  const first=session.profiles[0];
  check(session.profiles.every(p=>['baseUrl','module','odbcDsn','docuarchiOdbcDsn','ignoreHttpsErrors'].every(k=>p[k]===first[k])),'ENVIRONMENT_CHANGED');
  if(session.foreignLevel!==undefined)check(id(session.foreignLevel)&&session.profiles.every(p=>p.nivelRef!==session.foreignLevel),'FOREIGN_LEVEL_INVALID');
  if(session.invalidVersion!==undefined)check(id(session.invalidVersion)&&session.profiles.every(p=>p.versionId!==session.invalidVersion),'INVALID_VERSION_INVALID');
  check(Array.isArray(session.cases)&&session.cases.length>=1&&session.cases.length<=64,'CASES_REQUIRED');
  check(session.cases.every(object),'CASE_INVALID');
  check(new Set(session.cases.map(c=>c.key)).size===session.cases.length,'DUPLICATE_CASE');
  for(const c of session.cases){
    closed(c,['key','profile','request','expected','rejectCodes',...(['PLAN-FI','PLAN-FI-NEG'].includes(session.scenario)?['transport','rejectPart']:[])]);
    if(['PLAN-FI','PLAN-FI-NEG'].includes(session.scenario))check(['CLASICO','SEGMENTADO'].includes(c.transport),'DATE_TRANSPORT_REQUIRED');
    check(typeof c.key==='string'&&/^[a-z][a-z0-9-]{1,63}$/.test(c.key)&&Number.isInteger(c.profile)&&c.profile>=0&&c.profile<session.profiles.length,'CASE_INVALID');
    const p=session.profiles[c.profile],reject=Array.isArray(c.rejectCodes)&&c.rejectCodes.length>0;
    check(c.rejectCodes===undefined||reject&&c.rejectCodes.every(k=>['SOLICITUD_INVALIDA','ACCESO_DENEGADO','CONFIGURACION_INVALIDA','CONFLICTO_REVISION','LIMITE_EXCEDIDO','CAPACIDAD_NO_DISPONIBLE'].includes(k)),'REJECTION_CODES_INVALID');
    closed(c.request,['nivelRef','versionId','raices','archivos',...(reject?['resultado','snapshot']:[])]);
    check(c.request.nivelRef===p.nivelRef||reject&&c.request.nivelRef===session.foreignLevel,'LEVEL_NOT_AUTHORIZED');
    check(c.request.versionId===p.versionId||reject&&c.request.versionId===session.invalidVersion,'VERSION_NOT_AUTHORIZED');
    check(Array.isArray(c.request.raices)&&Array.isArray(c.request.archivos)&&Buffer.byteLength(JSON.stringify(c.request),'utf8')<=1024*1024,'CASE_MANIFEST_INVALID');
    if(!reject){
      closed(c.expected,['confirmable','eligible','incidences','values']);
      check(typeof c.expected.confirmable==='boolean'&&Array.isArray(c.expected.eligible)&&Array.isArray(c.expected.incidences)&&Array.isArray(c.expected.values),'EXPECTED_RESULT_REQUIRED');
      for(const i of c.expected.incidences){closed(i,['code','root','file']);check(typeof i.code==='string'&&/^[A-Z][A-Z0-9_]{1,79}$/.test(i.code),'EXPECTED_INCIDENCE_INVALID');}
      for(const v of c.expected.values){closed(v,['root','file','type','ref','value','deferred']);check(typeof v.root==='string'&&typeof v.type==='string'&&typeof v.ref==='string'&&(v.value===null||typeof v.value==='string')&&typeof v.deferred==='boolean','EXPECTED_VALUE_INVALID');}
    }else check(c.expected===undefined,'REJECTED_CASE_HAS_RESULT');
  }
  const keys=new Set(session.cases.map(c=>c.key)),find=k=>session.cases.find(c=>c.key===k);
  const fixtures=require('../../fixtures/doc114-plan-cases.json');
  const required=session.scenario==='PLAN-FI-NEG'?DATE_NEGATIVE_KEYS:session.scenario==='PLAN-FI'?['date-a-classic','date-b-classic','date-a-segmented','date-b-segmented','missing-date','invalid-date','typed-date','mixed-date','mixed-segmented']:session.scenario==='PLAN-01'?fixtures.plan01.map(c=>c.key):session.scenario==='PLAN-02'?fixtures.plan02.map(c=>c.key):fixtures.plan03.map(c=>c.key);
  check(required.every(k=>keys.has(k)),'SCENARIO_COVERAGE_INCOMPLETE');
  if(session.scenario==='PLAN-FI-NEG')validateDateNegatives(session);
  if(session.scenario==='PLAN-FI'){
    const a=find('date-a-classic'),b=find('date-b-classic');
    check(a.profile===b.profile&&a.transport==='CLASICO'&&b.transport==='CLASICO'&&!a.rejectCodes&&!b.rejectCodes,'DATE_PAIR_REQUIRED');
    const date=r=>r.fechaInicialImportacion;
    for(const c of session.cases){
      check(c.request.raices.length>=2&&c.request.raices.length<=8&&c.request.archivos.length>=2&&c.request.archivos.length<=8,'DATE_MANIFEST_REQUIRED');
      if(c.rejectCodes){
        check(c.rejectCodes.length===1&&c.rejectCodes[0]===(c.key==='typed-date'?'CONFIGURACION_INVALIDA':'SOLICITUD_INVALIDA'),'DATE_REJECTION_REQUIRED');
        if(c.transport==='SEGMENTADO')check(Number.isInteger(c.rejectPart)&&c.rejectPart>=1&&c.rejectPart<=c.request.raices.length,'DATE_REJECT_PART_REQUIRED');
      }else{
        const dates=c.request.raices.map(date);validateProfile({...session.profiles[c.profile],fechaInicialImportacion:dates[0]});
        check(dates.every(d=>d===dates[0])&&c.expected.confirmable&&c.expected.eligible.length===c.request.raices.length,'DATE_ASSERTION_REQUIRED');
      }
    }
    check(date(a.request.raices[0])!==date(b.request.raices[0]),'TWO_IMPORT_DATES_REQUIRED');
    for(const prefix of ['date-a','date-b']){const classic=find(prefix+'-classic'),segmented=find(prefix+'-segmented');check(segmented.transport==='SEGMENTADO'&&!segmented.rejectCodes&&segmented.profile===classic.profile&&stable(segmented.request)===stable(classic.request)&&session.cases.indexOf(classic)<session.cases.indexOf(segmented),'DATE_TRANSPORT_PAIR_REQUIRED');}
    const missing=find('missing-date'),invalid=find('invalid-date'),typed=find('typed-date'),mixed=find('mixed-date'),seg=find('mixed-segmented');
    check([missing,invalid,typed,mixed,seg].every(c=>c.rejectCodes?.length)&&missing.request.raices.some(r=>!Object.hasOwn(r,'fechaInicialImportacion'))&&invalid.request.raices.some(r=>r.fechaInicialImportacion==='2023-02-29')&&typed.request.raices.some(r=>typeof r.fechaInicialImportacion==='number')&&new Set(mixed.request.raices.map(date)).size>1,'DATE_NEGATIVES_REQUIRED');
    check(seg.transport==='SEGMENTADO'&&seg.rejectPart>=3&&seg.request.raices.slice(0,seg.rejectPart-1).every(r=>date(r)===date(seg.request.raices[0]))&&date(seg.request.raices[seg.rejectPart-1])!==date(seg.request.raices[0]),'DISTANT_DATE_PART_REQUIRED');
    for(const c of [mixed,seg])for(const r of c.request.raices)validateProfile({...session.profiles[c.profile],fechaInicialImportacion:date(r)});
  }
  if(session.scenario==='PLAN-01'){
    const a=find('valid-format-a'),b=find('valid-format-b');
    check(session.profiles[a.profile].versionId!==session.profiles[b.profile].versionId,'TWO_PUBLISHED_FORMATS_REQUIRED');
    for(const [index,c]of [a,b].entries()){
      const format=fixtures.formats[index];
      check(c.request.raices.some(r=>r?.nombre===format.root)&&!c.rejectCodes&&c.expected.values.some(v=>v.deferred&&v.value===null)&&c.expected.values.some(v=>!v.deferred&&v.value===format.expectedCode)&&c.expected.values.some(v=>!v.deferred&&v.value===format.expectedDate),'FORMAT_VALUE_ASSERTIONS_REQUIRED');
    }
    for(const c of fixtures.plan01.filter(c=>c.incidence))check(find(c.key)?.expected?.incidences.some(i=>i.code===c.incidence),'ERROR_ASSERTION_REQUIRED');
  }
  if(session.scenario==='PLAN-02'){
    for(const [key,mode,confirmable]of [['complete-expediente','EXPEDIENTE',true],['complete-lote','LOTE',false],['partial','PARCIAL',true]]){
      const c=find(key);check(session.profiles[c.profile].mode===mode&&c.expected?.confirmable===confirmable&&c.request.raices.length===2,'POLICY_MATRIX_INVALID');
      check(stable([...c.expected.eligible].sort())===stable(mode==='LOTE'?[]:['r1'])&&c.expected.incidences.some(i=>i.root==='r2'),'POLICY_ASSERTIONS_REQUIRED');
    }
    const mixed=find('mixed-partial-root');check(session.profiles[mixed.profile].mode==='PARCIAL'&&mixed.expected?.confirmable===true&&stable([...mixed.expected.eligible].sort())===stable(['r1','r2'])&&mixed.request.archivos.filter(a=>a.raizIdCliente==='r2').length>=2&&mixed.expected.incidences.some(i=>i.root==='r2'&&i.file),'PARTIAL_MIX_ASSERTIONS_REQUIRED');
    const global=find('global-error');check(global.rejectCodes?.length>0||global.expected?.confirmable===false&&global.expected.eligible.length===0,'GLOBAL_ASSERTION_REQUIRED');
    check(find('foreign-level').request.nivelRef===session.foreignLevel&&stable(find('foreign-level').rejectCodes)===stable(['ACCESO_DENEGADO'])&&stable(find('inconsistent-manifest').rejectCodes)===stable(['SOLICITUD_INVALIDA']),'GLOBAL_NEGATIVES_REQUIRED');
  }
  if(session.scenario==='PLAN-03'){
    check(first.baseUrl==='https://localhost/GestionDocumental-Docuarchi.net/','REVOCATION_ENVIRONMENT_NOT_SUPPORTED');
    check(typeof session.runtimeRoot==='string'&&require('node:path').isAbsolute(session.runtimeRoot),'REVOCATION_RUNTIME_ROOT_REQUIRED');
    for(const key of ['injected-result','injected-snapshot','foreign-level','incompatible-version','revoked-permission'])check(find(key)?.rejectCodes?.length>0,'NEGATIVE_ASSERTION_REQUIRED');
    check(Object.prototype.hasOwnProperty.call(find('injected-result').request,'resultado')&&Object.prototype.hasOwnProperty.call(find('injected-snapshot').request,'snapshot'),'INJECTION_CASE_REQUIRED');
    check(['injected-result','injected-snapshot'].every(k=>stable(find(k).rejectCodes)===stable(['CONFIGURACION_INVALIDA']))&&stable(find('foreign-level').rejectCodes)===stable(['ACCESO_DENEGADO'])&&find('incompatible-version').rejectCodes.every(k=>['ACCESO_DENEGADO','CONFIGURACION_INVALIDA','SOLICITUD_INVALIDA','CONFLICTO_REVISION'].includes(k)),'NEGATIVE_CODES_NOT_SPECIFIC');
    check(find('foreign-level').request.nivelRef===session.foreignLevel&&find('incompatible-version').request.versionId===session.invalidVersion,'NEGATIVE_REFERENCE_REQUIRED');
    const compatible=find('compatible-version-control');check(!compatible.rejectCodes&&keys.has('baseline')&&session.profiles[compatible.profile].versionId!==session.profiles[find('baseline').profile].versionId,'COMPATIBLE_CONTROL_REQUIRED');
    const revoked=find('revoked-permission');check(revoked.request.nivelRef===session.profiles[revoked.profile].nivelRef&&revoked.request.versionId===session.profiles[revoked.profile].versionId&&stable(revoked.rejectCodes)===stable(['ACCESO_DENEGADO']),'REVOCATION_CASE_INVALID');
    check(find('baseline').profile===revoked.profile&&stable(find('baseline').request)===stable(revoked.request)&&session.cases.indexOf(find('baseline'))<session.cases.indexOf(revoked),'REVOCATION_BASELINE_REQUIRED');
  }
  return session;
}
async function runPlanSession(auth,session,authorization,query,onReference=()=>{},options={}){
  validateSession(session);
  const resume=validateResumePlan(session,options.resumePlan);
  if(session.scenario==='PLAN-03')check(authorization.revocation===true,'REVOCATION_AUTHORIZATION_REQUIRED');
  let attempts=0,preparations=0,rejections=0,resumedPlans=0,restored=false;const saved=[],publications=new Map();
  if(['PLAN-FI','PLAN-FI-NEG'].includes(session.scenario))for(const [index,p]of session.profiles.entries()){
    const controls=createPlanControls(query,p,session.identity),before=await controls.publication();
    if(session.scenario==='PLAN-FI-NEG')assertDateNegativePublication(before,p,index);
    publications.set(p.versionId,{controls,before});
  }
  for(const c of session.cases){
    const progress=phase=>options.onProgress?.({caseKey:c.key,versionId:session.profiles[c.profile].versionId,phase});
    progress('CONTROL_BEFORE');
    const p=session.profiles[c.profile],scope={...authorization,scenario:session.scenario,maximumPreparations:1,foreignLevel:session.foreignLevel,invalidVersion:session.invalidVersion};
    const controls=createPlanControls(query,p,session.identity),before=await controls.snapshot();
    const client=createPreparationClient(auth,p,scope,onReference,{segmented:c.transport==='SEGMENTADO'});await client.refreshToken();
    let response;
    const reused=resume?.caseKey===c.key;
    progress(reused?'READ_EXISTING_PLAN':'PREPARATION');
    if(reused){response=await controls.readExisting(resume.planId,resume.planHash);onReference({planId:response.planId});resumedPlans++;}
    else if(c.key==='revoked-permission'){
      check(session.scenario==='PLAN-03'&&saved.length>0,'REVOCATION_BASELINE_REQUIRED');
      const baseline=saved.find(s=>s.profile===c.profile&&stable(s.request)===stable(c.request));check(baseline,'REVOCATION_BASELINE_REQUIRED');
      const start=options.startBridge||(()=>require('./doc110-permission-revocation.cjs').startDatabaseBridge('doc110-permission-db.ps1',{operationalImport:true,runtimeRoot:session.runtimeRoot,planId:baseline.data.planId,planHash:baseline.data.planHash}));
      const bridge=start();let changed=false;
      try{
        const ready=await bridge.ready();check(ready.ok&&ready.stage==='READY'&&ready.originalGranted&&ready.permissionColumn==='IMPORTAR_CARPETAS'&&ready.userRef===session.identity.userRef&&ready.companyRef===session.identity.ambitoRef,'REVOCATION_TARGET_MISMATCH');
        progress('PERMISSION_READY');changed=true;progress('PERMISSION_REVOKING');const revoked=await bridge.send('REVOKE');check(revoked.ok&&revoked.stage==='REVOKED'&&revoked.otherFieldsUnchanged,'REVOCATION_NOT_CONFIRMED');progress('PERMISSION_REVOKED');
        response=await client.request('PrepararPlan',c.request,c.rejectCodes);
      }finally{
        try{if(changed){progress('PERMISSION_RESTORING');const result=await bridge.send('RESTORE');check(result.ok&&result.stage==='RESTORED'&&result.otherFieldsUnchanged,'RESTORATION_NOT_CONFIRMED');restored=true;progress('PERMISSION_RESTORED');}}
        finally{await bridge.close();}
      }
      await client.request('AbrirImportacion',{nivelRef:p.nivelRef});
    }else if(c.transport==='SEGMENTADO'){
      response=await prepareSegmented(client,c,onReference);
      if(!c.rejectCodes)response.snapshot=await controls.readSnapshot(response.planId);
    }else response=await client.request('PrepararPlan',c.request,c.rejectCodes||[]);
    attempts+=client.attempts;
    if(c.rejectCodes){if(c.transport==='SEGMENTADO')await controls.verifyRejectedPreparation(response,c);rejections++;}
    else{
      progress('VERIFY_PLAN');
      const fingerprint=assertPreparation(response,c.request,c.expected),configuration=response.snapshot.Configuracion;
      const policy=p.mode==='PARCIAL'?['PARCIAL_PERMITIDO','NO_APLICA']:['COMPLETO_OBLIGATORIO',p.mode];
      check(configuration?.ModoIntegridad===policy[0]&&configuration?.AmbitoIntegridad===policy[1],'PUBLISHED_POLICY_CHANGED');
      await controls.verifyPlan(response,c.request);if(!reused)preparations++;
      if(session.scenario==='PLAN-FI')for(const previous of saved.filter(s=>s.profile===c.profile))check(comparePublishedSnapshot(previous.data.snapshot,response.snapshot),'DATE_PUBLICATION_SNAPSHOT_CHANGED');
      if(session.scenario==='PLAN-FI'&&c.transport==='SEGMENTADO'){
        const classic=saved.find(s=>s.request&&stable(s.request)===stable(c.request)&&s.transport!=='SEGMENTADO');
        check(classic&&comparePreparationDocuments(classic.data.snapshot,response.snapshot,classic.data.resultado,response.resultado).resultEqual,'DATE_TRANSPORT_VALUES_CHANGED');
      }
      options.onPlanVerified?.({caseKey:c.key,planId:response.planId,planHash:response.planHash});
      if(c.key==='determinism-control'){
        const previous=saved.find(x=>x.profile===c.profile&&stable(x.request)===stable(c.request));check(previous&&previous.fingerprint===fingerprint,'DETERMINISM_NOT_VERIFIED');
      }
      saved.push({data:response,request:c.request,controls,fingerprint,profile:c.profile,transport:c.transport});
    }
    progress('CONTROL_AFTER');controls.unchanged(before,await controls.snapshot(),reused||c.rejectCodes?0:1);
  }
  for(const item of saved)await item.controls.verifyPlan(item.data,item.request);
  for(const {controls,before}of publications.values())check(await controls.publication()===before,'DATE_PUBLICATION_CHANGED');
  check(session.scenario!=='PLAN-03'||restored,'RESTORATION_NOT_CONFIRMED');
  return {scenario:session.scenario,status:'PASS',attempts,preparations,rejections,...(resume?{resumedPlans}:{}),...(session.scenario==='PLAN-FI'?{importDateVerified:true,segmentedDateVerified:true,publicationUnchanged:true}:{}),...(session.scenario==='PLAN-FI-NEG'?{dateContractRejected:true,partialDateRejected:true,legacyDateRejected:true,publicationUnchanged:true}:{}),confirmations:0,noDocumentEffects:true,readOnlyControls:true,restorationVerified:session.scenario==='PLAN-03'?restored:null};
}
function assertOperationalPlanContext(context,opening,identity,nivelRef){
  // Test resource qualification only; the server still authorizes every read.
  const openingValid=object(opening)&&id(nivelRef)&&opening.nivelRef===nivelRef&&typeof opening.rutaCanonica==='string'&&opening.rutaCanonica.trim().length>0&&typeof opening.selloDestino==='string'&&/^[a-f0-9]{64}$/.test(opening.selloDestino);
  const observation={
    openingValid,
    identityMatches:object(context)&&object(identity)&&id(identity.userRef)&&id(identity.ambitoRef)&&context.UsuarioRef===identity.userRef&&context.AmbitoRef===identity.ambitoRef,
    levelMatches:object(context)&&id(nivelRef)&&context.NivelRef===nivelRef,
    importAllowed:object(context)&&context.PuedeImportar===true,
    routeMatches:openingValid&&object(context)&&context.RutaCanonica===opening.rutaCanonica,
    stampMatches:openingValid&&object(context)&&context.SelloDestino===opening.selloDestino
  };
  if(!Object.values(observation).every(v=>v===true)){
    const error=Error('DOC114_PLAN_CONTEXT_NOT_OPERATIONAL');error.contextObservation=observation;throw error;
  }
  return observation;
}
function assertAuthorityReadDenial(value,rejected){
  const observation=safePlanObservation(value);
  if(rejected!==true||!observation||!['ConsultarRevisionPlan','ConsultarPreparacionPlan'].includes(observation.operation)||observation.httpStatus!==403||observation.code!=='ACCESO_DENEGADO'||!observation.domainEnvelope||observation.hasData){
    const error=Error('DOC114_AUTHORITY_READ_DENIAL_NOT_VERIFIED');if(observation)error.observation=observation;throw error;
  }
  return observation;
}
async function registerDatePartsConcurrently(clients,requests){
  check(Array.isArray(clients)&&clients.length===2&&clients[0]!==clients[1]&&clients.every(c=>typeof c?.request==='function'),'DATE_RACE_CLIENTS_INVALID');
  check(Array.isArray(requests)&&requests.length===2,'DATE_RACE_REQUESTS_INVALID');
  const payloads=structuredClone(requests);
  check(payloads.every(p=>object(p)&&Object.keys(p).length===6&&Object.keys(p).every(k=>['preparacionId','revisionEsperada','tipo','numero','raices','archivos'].includes(k))&&id(p.preparacionId)&&Number.isInteger(p.revisionEsperada)&&p.revisionEsperada>0&&p.revisionEsperada<4294967295&&p.tipo==='RAICES'&&Number.isInteger(p.numero)&&p.numero>0&&Array.isArray(p.raices)&&p.raices.length===1&&Array.isArray(p.archivos)&&p.archivos.length===0&&['2024-02-29','2025-04-01'].includes(p.raices[0]?.fechaInicialImportacion)),'DATE_RACE_REQUESTS_INVALID');
  check(payloads[0].preparacionId===payloads[1].preparacionId&&payloads[0].revisionEsperada===payloads[1].revisionEsperada&&Math.abs(payloads[0].numero-payloads[1].numero)>1&&payloads[0].raices[0].fechaInicialImportacion!==payloads[1].raices[0].fechaInicialImportacion,'DATE_RACE_REQUESTS_INVALID');
  let release,inFlight=0,peakInFlight=0;const gate=new Promise(resolve=>{release=resolve;});
  const pending=clients.map((client,i)=>(async()=>{
    await gate;inFlight++;peakInFlight=Math.max(peakInFlight,inFlight);
    try{return await client.request('RegistrarPartePreparacion',payloads[i]);}finally{inFlight--;}
  })());
  release();const outcomes=await Promise.allSettled(pending),accepted=outcomes.map((x,i)=>x.status==='fulfilled'?i:-1).filter(i=>i>=0);
  check(accepted.length===1&&peakInFlight===2,'DATE_RACE_NOT_SERIALIZED');
  const winnerIndex=accepted[0],loserIndex=1-winnerIndex,failed=outcomes[loserIndex];
  const observation=safePlanObservation(failed.reason?.observation);
  if(failed.status!=='rejected'||failed.reason?.domainRejected!==true||observation?.operation!=='RegistrarPartePreparacion'||observation.httpStatus!==409||observation.code!=='CONFLICTO_REVISION'||!observation.domainEnvelope||observation.hasData){
    const error=Error('DOC114_DATE_RACE_CONFLICT_NOT_VERIFIED');if(observation)error.observation=observation;throw error;
  }
  const state=outcomes[winnerIndex].value,expected=payloads[winnerIndex];
  check(state?.preparacionId===expected.preparacionId&&state.revision===expected.revisionEsperada+1&&state.estado==='BORRADOR'&&state.partesRecibidas===1&&state.fechaInicialImportacion===expected.raices[0].fechaInicialImportacion,'DATE_RACE_STATE_INVALID');
  return {preparacionId:state.preparacionId,revision:state.revision,fechaInicialImportacion:state.fechaInicialImportacion,winnerIndex,acceptedPart:expected.numero,rejectedPart:payloads[loserIndex].numero,peakInFlight,conflict:observation};
}
module.exports={SCENARIOS,authorize,createPreparationClient,assertPreparation,createPlanControls,validateSession,runPlanSession,prepareSegmented,comparePreparationDocuments,comparePublishedSnapshot,validateResumePlan,safePlanObservation,assertOperationalPlanContext,assertAuthorityReadDenial,registerDatePartsConcurrently};
