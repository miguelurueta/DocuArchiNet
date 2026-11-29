'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createPlanControls,runPlanSession,assertOperationalPlanContext}=require('./support/doc114-plan-importacion.cjs');
const profile=require('../profiles/doc111-importacion-carpetas.profile.example.json');
test('calificacion HTTP conserva contexto operativo coincidente sin normalizar o mutar',()=>{
 const opening={nivelRef:'7',rutaCanonica:'Destino operativo',selloDestino:'a'.repeat(64)},identity={userRef:'141',ambitoRef:'2'};
 const context={UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7',PuedeImportar:true,RutaCanonica:opening.rutaCanonica,SelloDestino:opening.selloDestino};
 const before=structuredClone({context,opening,identity});
 assert.deepEqual(assertOperationalPlanContext(context,opening,identity,'7'),{openingValid:true,identityMatches:true,levelMatches:true,importAllowed:true,routeMatches:true,stampMatches:true});
 assert.deepEqual({context,opening,identity},before);
});
for(const [label,change]of Object.entries({synthetic:{RutaCanonica:'DOC-120 / E2E existente / nivel 7',SelloDestino:'b'.repeat(64)},owner:{UsuarioRef:'142'},company:{AmbitoRef:'3'},level:{NivelRef:'8'},permission:{PuedeImportar:false},routeWhitespace:{RutaCanonica:'Destino operativo '},stampCase:{SelloDestino:'A'.repeat(64)}}))test('calificacion HTTP rechaza '+label+' antes del transporte sin filtrar contexto',async()=>{
 const opening={nivelRef:'7',rutaCanonica:'Destino operativo',selloDestino:'a'.repeat(64)},identity={userRef:'141',ambitoRef:'2'};
 const context={UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7',PuedeImportar:true,RutaCanonica:opening.rutaCanonica,SelloDestino:opening.selloDestino,...change};
 let posts=0;
 await assert.rejects(async()=>{assertOperationalPlanContext(context,opening,identity,'7');posts++;},error=>{
  assert.equal(error.message,'DOC114_PLAN_CONTEXT_NOT_OPERATIONAL');
  assert.equal(Object.keys(error.contextObservation).length,6);assert.ok(Object.values(error.contextObservation).every(v=>typeof v==='boolean'));
  assert.equal(Object.values(error.contextObservation).every(Boolean),false);
  assert.doesNotMatch(JSON.stringify(error),/Destino|DOC-120|141|142|[ab]{64}/);return true;
 });assert.equal(posts,0);
});
test('calificacion HTTP rechaza apertura o identidad ausente/invalida sin TypeError',()=>{
 const opening={nivelRef:'7',rutaCanonica:'Destino operativo',selloDestino:'a'.repeat(64)},identity={userRef:'141',ambitoRef:'2'};
 const context={UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7',PuedeImportar:true,RutaCanonica:opening.rutaCanonica,SelloDestino:opening.selloDestino};
 for(const invalid of [null,[],{}, {...opening,nivelRef:'8'},{...opening,rutaCanonica:' '},{...opening,selloDestino:'invalid'}])assert.throws(()=>assertOperationalPlanContext(context,invalid,identity,'7'),/DOC114_PLAN_CONTEXT_NOT_OPERATIONAL/);
 for(const invalid of [null,[],{}, {...identity,userRef:'0'}])assert.throws(()=>assertOperationalPlanContext(context,opening,invalid,'7'),/DOC114_PLAN_CONTEXT_NOT_OPERATIONAL/);
 for(const invalid of [null,[],{}])assert.throws(()=>assertOperationalPlanContext(invalid,opening,identity,'7'),/DOC114_PLAN_CONTEXT_NOT_OPERATIONAL/);
});
test('control documental aplica empresa del inventario y vincula documento, inventario, expediente y gabinete',async()=>{
 const controls=createPlanControls(async(origin,sql,args)=>{
  assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/;|FOR UPDATE/);
  if(sql.includes('SELECT gabinete_id'))return [{gabinete_id:'10'}];
  if(sql.includes('FROM system1'))return [{NOMBRE:'fixture_cabinet'}];
  if(origin==='DA'){
   assert.match(sql,/r\.ID_EMPRESA_DOCUMENTO=\?/);assert.doesNotMatch(sql,/g\.ID_EMPRESA_DOCUMENTO/);
   assert.match(sql,/r\.ID_REGISTRO_PRODUCION_DOCUMENTAL=g\.ID_INVENTARIO_DOCUMENTAL/);
   assert.match(sql,/r\.ID_DOCUMENTO_DOCUARCHI_ALMACEN=g\.ID/);
   assert.match(sql,/r\.EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE=g\.ID_EXPEDIENTE/);
   assert.deepEqual(args,['1','2','fixture_cabinet']);
  }
  return [{total:'0'}];
 },profile,{userRef:'1',ambitoRef:'2'});
 const s=await controls.snapshot();assert.equal(s.documents,'0');assert.equal(controls.unchanged(s,{...s,plans:'1'},1),true);
 await assert.rejects(async()=>controls.unchanged(s,{...s,documents:'1'},0),/DOCUMENT_EFFECT_FOUND/);
});
test('fallo de control inicial registra fase anterior al HTTP sin preparar',async()=>{
 const session=structuredClone(require('../profiles/doc114-plan-session.profile.example.json')),progress=[];
 let posts=0;const auth={context:{request:{post:async()=>posts++}}};
 await assert.rejects(runPlanSession(auth,session,{},async()=>{throw Error('DOC111_SELECT_COLUMN_UNAVAILABLE');},()=>{throw Error('unexpected reference');},{onProgress:p=>progress.push(p)}),/^Error: DOC114_CONTROL_VERSION_COLUMN_UNAVAILABLE$/);
 assert.equal(posts,0);assert.deepEqual(progress,[{caseKey:session.cases[0].key,versionId:session.profiles[0].versionId,phase:'CONTROL_BEFORE'}]);
});
test('error SELECT conserva solo etiqueta y codigo seguro',async()=>{
 const controls=createPlanControls(async(origin,sql)=>{
  if(sql.includes('SELECT gabinete_id'))return [{gabinete_id:'10'}];
  if(sql.includes('FROM system1'))return [{NOMBRE:'fixture_cabinet'}];
  if(origin==='DA')throw Error('DOC111_SELECT_COLUMN_UNAVAILABLE');
  return [{total:'0'}];
 },profile,{userRef:'1',ambitoRef:'2'});
 await assert.rejects(controls.snapshot(),/^Error: DOC114_CONTROL_DOCUMENTS_COLUMN_UNAVAILABLE$/);
 const privateError=createPlanControls(async()=>{throw Error('private credentials and response');},profile,{userRef:'1',ambitoRef:'2'});
 await assert.rejects(privateError.snapshot(),/^Error: DOC114_CONTROL_VERSION_FAILED$/);
});

function historicalPlan(schema){
 const hash='a'.repeat(64),identity={userRef:'1',ambitoRef:'2'},queries=[];
 const manifest={Raices:[{SeleccionId:'s1',IdCliente:'r1',Nombre:'HISTORICO'}],Archivos:[{IdCliente:'a1',RaizIdCliente:'r1',Nombre:'doc.pdf',RutaRelativa:'HISTORICO/doc.pdf',Bytes:'7',UltimaModificacionLocal:'0'}]};
 const result={PuedeConfirmar:true,UnidadesElegibles:['r1'],Elementos:[{Ambito:'RAIZ',RaizIdCliente:'r1',Valores:[]}],Incidencias:[]};
 const reference={Esquema:2,PreparacionId:'77',Huella:hash,Cantidad:2};
 const row={esquema_doc:schema,estado:'CONFIRMADO',revision:3,huella:hash.toUpperCase(),contexto_doc:JSON.stringify({UsuarioRef:'1',AmbitoRef:'2',NivelRef:profile.nivelRef}),config_doc:JSON.stringify({VersionId:profile.versionId,Reglas:[]}),
  manifiesto_doc:JSON.stringify(schema===2?reference:manifest),resultado_doc:JSON.stringify(schema===2?{...reference,Cantidad:3}:result),creado_utc:'2020-01-01T00:00:00Z',expira_utc:'2020-01-01T01:00:00Z'};
 const fragments=Object.entries({RAICES:manifest.Raices,ARCHIVOS:manifest.Archivos,ELEMENTOS:result.Elementos,INCIDENCIAS:[],ELEGIBLES:['r1'],CONFIRMABLE:[true]}).map(([tipo,values])=>{
  const contenido_doc=JSON.stringify(values);return {tipo,numero:1,contenido_doc,huella:require('node:crypto').createHash('sha256').update(contenido_doc).digest('hex')};
 }).sort((a,b)=>a.tipo<b.tipo?-1:1);
 const controls=createPlanControls(async(origin,sql,args)=>{
  assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/;|FOR UPDATE|INTO OUTFILE/);
  assert.match(sql,/usuario_ref=\? AND (?:p\.)?ambito_ref=\? AND (?:p\.)?nivel_ref=\? AND (?:p\.)?version_id=\?/);
  const segmented=sql.includes('SELECT f.tipo');
  assert.deepEqual(args,segmented?['77','12','1','2',profile.nivelRef,profile.versionId]:['12','1','2',profile.nivelRef,profile.versionId]);
  queries.push({sql,args});return structuredClone(segmented?fragments:[row]);
 },profile,identity);
 return {controls,row,fragments,queries,hash,manifest,result};
}

for(const schema of [1,2])test('histórico esquema'+schema+': lectura expirada reconstruye sin escribir y conserva documentos originales',async()=>{
 const f=historicalPlan(schema),before=structuredClone({row:f.row,fragments:f.fragments});
 const stored=await f.controls.readStored('12',f.hash),response=await f.controls.readExisting('12',f.hash);
 assert.equal(stored.schema,schema);assert.deepEqual(stored.manifest,f.manifest);assert.deepEqual(response.resultado,f.result);
 assert.equal(response.expiraUtc,'2020-01-01T01:00:00Z');assert.equal(response.revision,3);
 assert.deepEqual({row:f.row,fragments:f.fragments},before);assert.equal(Object.hasOwn(stored.manifest.Raices[0],'FechaInicialImportacion'),false);
 assert.equal(f.queries.length,schema===2?4:2);
});

test('histórico: identidad, versión, esquema, hash y JSON inválidos detienen con código cerrado',async()=>{
 for(const [mutate,code]of [
  [f=>f.row.huella='b'.repeat(64),'RESUME_PLAN_HASH_CHANGED'],
  [f=>f.row.contexto_doc='{"UsuarioRef":"9","AmbitoRef":"2","NivelRef":"7"}','STORED_CONTEXT_INVALID'],
  [f=>f.row.config_doc='{"VersionId":"999"}','STORED_VERSION_CHANGED'],
  [f=>f.row.esquema_doc=3,'STORED_SCHEMA_INVALID'],
  [f=>f.row.resultado_doc='PRIVATE_INVALID_DOCUMENT','STORED_JSON_INVALID']
 ]){
  const f=historicalPlan(1);mutate(f);await assert.rejects(f.controls.readStored('12',f.hash),new RegExp('^Error: DOC114_'+code+'$'));
 }
});

test('histórico segmentado: hash, numeración, grupo faltante, conteo y referencia alterados se rechazan',async()=>{
 for(const [mutate,code]of [
  [f=>f.fragments[0].contenido_doc='[]','STORED_FRAGMENT_INVALID'],
  [f=>f.fragments[0].numero=2,'STORED_FRAGMENT_INVALID'],
  [f=>f.fragments.push(structuredClone(f.fragments[0])),'STORED_FRAGMENT_INVALID'],
  [f=>f.fragments.splice(0,1),'STORED_FRAGMENT_COUNT_INVALID'],
  [f=>{const r=JSON.parse(f.row.manifiesto_doc);r.Cantidad++;f.row.manifiesto_doc=JSON.stringify(r);},'STORED_SEGMENT_COUNT_CHANGED'],
  [f=>{const r=JSON.parse(f.row.resultado_doc);r.PreparacionId='78';f.row.resultado_doc=JSON.stringify(r);},'STORED_SEGMENT_REFERENCE_INVALID']
 ]){
  const f=historicalPlan(2);mutate(f);await assert.rejects(f.controls.readExisting('12',f.hash),new RegExp('^Error: DOC114_'+code+'$'));
 }
});

test('histórico: referencia inválida se detiene antes de SELECT',async()=>{
 const f=historicalPlan(1);await assert.rejects(f.controls.readExisting('12','private-hash'),/RESUME_REFERENCE_INVALID/);assert.equal(f.queries.length,0);
});

test('lector HTTP: recursos y revisiones quedan fijados; mutaciones y referencias ajenas no salen al transporte',async()=>{
 const {createPreparationClient}=require('./support/doc114-plan-importacion.cjs'),calls=[];
 const resources={plans:[{planId:'95',revision:1}],preparations:['13','14']};
 const p={...profile},scope={environment:true,account:true,effects:false,discardable:false,maximumReadCalls:3},options={readOnly:true,review:resources};
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{calls.push({url,options});return {status:()=>200,json:async()=>({ok:true,datos:{planId:'95'}})};}}}};
 const client=createPreparationClient(auth,p,scope,()=>assert.fail('unexpected mutation'),options);
 await client.refreshToken();resources.plans[0].planId='96';resources.preparations.push('15');scope.maximumReadCalls=64;options.readOnly=false;p.baseUrl='https://outside.invalid/';
 const request={planId:'95',revision:1,tipo:'RESUMEN',pagina:1};
 for(const [op,payload]of [['PrepararPlan',{}],['IniciarPreparacionPlan',{}],['RegistrarPartePreparacion',{}],['ValidarPartePreparacion',{}],['SellarPreparacionPlan',{}],['ConfirmarPlan',{}],['AvanzarLote',{}],['ConsultarRevisionPlan',{...request,planId:'96'}],['ConsultarRevisionPlan',{...request,revision:2}],['ConsultarRevisionPlan',{...request,usuarioRef:'9'}],['ConsultarRevisionPlan',{...request,pagina:5}],['ConsultarPreparacionPlan',{preparacionId:'15',tipo:'RESUMEN',pagina:1}]])await assert.rejects(client.request(op,payload),/^Error: DOC114_/);
 assert.equal(calls.length,0);
 await client.request('ConsultarRevisionPlan',request);
 await client.request('ConsultarPreparacionPlan',{preparacionId:'13',tipo:'RESUMEN',pagina:1});
 await client.request('ConsultarPreparacionPlan',{preparacionId:'14',tipo:'RESUMEN',pagina:1});
 await assert.rejects(client.request('ConsultarRevisionPlan',request),/READ_REQUEST_BUDGET/);
 assert.equal(calls.length,3);assert.equal(client.attempts,0);assert.equal(client.calls,3);
 for(const c of calls){assert.ok(c.url.startsWith(profile.baseUrl));assert.equal(c.options.maxRetries,0);assert.equal(c.options.maxRedirects,0);assert.equal(c.options.timeout,30000);}
});

test('lector HTTP: CSRF/origen/JSON alterados son probes explícitos con rechazo exacto y datos nulos',async()=>{
 const {createPreparationClient}=require('./support/doc114-plan-importacion.cjs'),calls=[];
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{
  calls.push({url,options});const unknown=Object.hasOwn(options.data.solicitud,'usuarioRef');
  return {status:()=>unknown?400:403,json:async()=>({d:{ok:false,codigo:unknown?'CONFIGURACION_INVALIDA':'SOLICITUD_NO_VERIFICADA',datos:null}})};
 }}}};
 const scope={environment:true,account:true,maximumReadCalls:8,securityProbes:true},review={plans:[{planId:'95',revision:1}],preparations:['13']};
 const client=createPreparationClient(auth,profile,scope,()=>{},{readOnly:true,review});await client.refreshToken();
 for(const [op,payload]of [['ConsultarRevisionPlan',{planId:'95',revision:1,tipo:'RESUMEN',pagina:1}],['ConsultarPreparacionPlan',{preparacionId:'13',tipo:'RESUMEN',pagina:1}]]){
  for(const probe of ['MISSING_CSRF','BAD_CSRF','FOREIGN_ORIGIN','UNKNOWN_JSON']){
   const expected=probe==='UNKNOWN_JSON'?'CONFIGURACION_INVALIDA':'SOLICITUD_NO_VERIFICADA';
   const r=await client.request(op,payload,[expected],probe);assert.equal(r.rejected,true);assert.equal(r.status,probe==='UNKNOWN_JSON'?400:403);
   const options=calls.at(-1).options;
   assert.equal(Object.hasOwn(options.headers,'X-Importacion-Carpetas-CSRF'),probe!=='MISSING_CSRF');
   if(probe==='BAD_CSRF')assert.notEqual(options.headers['X-Importacion-Carpetas-CSRF'],'synthetic-token');
   assert.equal(options.headers.Origin,probe==='FOREIGN_ORIGIN'?'https://doc128-origin.invalid':new URL(profile.baseUrl).origin);
   assert.equal(Object.hasOwn(options.data.solicitud,'usuarioRef'),probe==='UNKNOWN_JSON');assert.equal(Object.hasOwn(payload,'usuarioRef'),false);
  }
 }
 assert.equal(calls.length,8);assert.equal(client.uncertain,false);
});

test('lector HTTP: presupuesto y probes requieren contrato cerrado antes del transporte',async()=>{
 const {createPreparationClient}=require('./support/doc114-plan-importacion.cjs');let posts=0;
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async()=>posts++}}};
 const scope={environment:true,account:true,maximumReadCalls:8},review={plans:[{planId:'95',revision:1}],preparations:[]};
 for(const bad of [{...review,extra:true},{plans:[{planId:'95',revision:0}],preparations:[]},{plans:[],preparations:['13','13']},{plans:[],preparations:[]}])assert.throws(()=>createPreparationClient(auth,profile,scope,()=>{},{readOnly:true,review:bad}),/^Error: DOC114_/);
 for(const n of [undefined,0,65])assert.throws(()=>createPreparationClient(auth,profile,{...scope,maximumReadCalls:n},()=>{},{readOnly:true,review}),/READ_BUDGET_REQUIRED/);
 const reader=createPreparationClient(auth,profile,scope,()=>{},{readOnly:true,review});await reader.refreshToken();
 await assert.rejects(reader.request('ConsultarRevisionPlan',{planId:'95',revision:1,tipo:'RESUMEN',pagina:1},['CONFIGURACION_INVALIDA'],'UNKNOWN_JSON'),/READ_PROBE_NOT_AUTHORIZED/);
 assert.equal(posts,0);
});

test('lector HTTP: fallo, aceptación inesperada o filtración de datos detiene sin retry',async()=>{
 const {createPreparationClient}=require('./support/doc114-plan-importacion.cjs');
 for(const outcome of ['transport','500','accepted','wrong-status','leaked-data']){
  let posts=0;const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async()=>{
   posts++;if(outcome==='transport')throw Error('PRIVATE_COOKIE');
   return {status:()=>outcome==='500'?500:outcome==='accepted'?200:outcome==='wrong-status'?400:403,json:async()=>({ok:outcome==='accepted',codigo:'SOLICITUD_NO_VERIFICADA',datos:outcome==='leaked-data'?{private:'MUST_NOT_ESCAPE'}:null})};
  }}}};
  const reader=createPreparationClient(auth,profile,{environment:true,account:true,maximumReadCalls:3,securityProbes:true},()=>{},{readOnly:true,review:{plans:[{planId:'95',revision:1}],preparations:[]}});await reader.refreshToken();
  const payload={planId:'95',revision:1,tipo:'RESUMEN',pagina:1};
  await assert.rejects(reader.request('ConsultarRevisionPlan',payload,['SOLICITUD_NO_VERIFICADA'],'MISSING_CSRF'),e=>{assert.doesNotMatch(String(e),/PRIVATE_COOKIE|MUST_NOT_ESCAPE/);return true;});
  await assert.rejects(reader.request('ConsultarRevisionPlan',payload),/UNCERTAIN_OPERATION_REQUIRES_REVIEW/);assert.equal(posts,1);
 }
});

test('lector HTTP: rechazo de revisión conserva HTTP/código/ID diagnóstico sin cuerpo o credenciales',async()=>{
 const {createPreparationClient,safePlanObservation}=require('./support/doc114-plan-importacion.cjs');
 for(const operation of ['ConsultarRevisionPlan','ConsultarPreparacionPlan']){
  let posts=0;const auth={page:{locator:()=>({getAttribute:async()=>'PRIVATE_TOKEN'})},context:{request:{post:async()=>{
   posts++;return {status:()=>503,json:async()=>({d:{ok:false,codigo:'CAPACIDAD_NO_DISPONIBLE',operacionId:'a'.repeat(32),datos:null,mensaje:'PRIVATE_CONNECTION',incidencias:[{private:'PRIVATE_DATA'}]}})};
  }}}};
  const client=createPreparationClient(auth,profile,{environment:true,account:true,maximumReadCalls:3},()=>{},{readOnly:true,review:{plans:[{planId:'95',revision:1}],preparations:['13']}});await client.refreshToken();
  const payload=operation==='ConsultarRevisionPlan'?{planId:'95',revision:1,tipo:'RESUMEN',pagina:1}:{preparacionId:'13',tipo:'RESUMEN',pagina:1};
  const expected={operation,httpStatus:503,code:'CAPACIDAD_NO_DISPONIBLE',domainEnvelope:true,hasData:false,operationId:'a'.repeat(32)};
  await assert.rejects(client.request(operation,payload),e=>{assert.deepEqual(e.observation,expected);assert.doesNotMatch(JSON.stringify(e),/PRIVATE/);assert.equal(e.cause,undefined);return true;});
  assert.deepEqual(client.observation,expected);client.observation.code='PRIVATE';assert.deepEqual(client.observation,expected);
  await assert.rejects(client.request(operation,payload),/UNCERTAIN_OPERATION_REQUIRES_REVIEW/);assert.equal(posts,1);
 }
 assert.equal(safePlanObservation({operation:'ForeignMethod',httpStatus:500,domainEnvelope:false,hasData:false}),null);
});

test('lector HTTP: respuesta no JSON y código desconocido conservan únicamente la observación segura',async()=>{
 const {createPreparationClient}=require('./support/doc114-plan-importacion.cjs');
 for(const malformed of [true,false]){
  const auth={page:{locator:()=>({getAttribute:async()=>'PRIVATE_TOKEN'})},context:{request:{post:async()=>({status:()=>502,json:async()=>{if(malformed)throw Error('PRIVATE_COOKIE');return {ok:false,codigo:'PRIVATE_CODE',operacionId:'PRIVATE_ID',datos:{inventory:'PRIVATE_DATA'}};}})}}};
  const client=createPreparationClient(auth,profile,{environment:true,account:true,maximumReadCalls:1},()=>{},{readOnly:true,review:{plans:[{planId:'95',revision:1}],preparations:[]}});await client.refreshToken();
  await assert.rejects(client.request('ConsultarRevisionPlan',{planId:'95',revision:1,tipo:'RESUMEN',pagina:1}),e=>{
   assert.deepEqual(e.observation,{operation:'ConsultarRevisionPlan',httpStatus:502,code:null,domainEnvelope:!malformed,hasData:!malformed});assert.doesNotMatch(JSON.stringify(e),/PRIVATE/);return true;
  });
 }
});

test('lector HTTP: éxito también deja observación de contrato para diagnosticar una aserción posterior',async()=>{
 const {createPreparationClient}=require('./support/doc114-plan-importacion.cjs');
 const auth={page:{locator:()=>({getAttribute:async()=>'PRIVATE_TOKEN'})},context:{request:{post:async()=>({status:()=>200,json:async()=>({ok:true,codigo:'OK',operacionId:'b'.repeat(32),datos:{planId:'95'},mensaje:'PRIVATE_MESSAGE'})})}}};
 const client=createPreparationClient(auth,profile,{environment:true,account:true,maximumReadCalls:1},()=>{},{readOnly:true,review:{plans:[{planId:'95',revision:1}],preparations:[]}});await client.refreshToken();
 assert.deepEqual(await client.request('ConsultarRevisionPlan',{planId:'95',revision:1,tipo:'RESUMEN',pagina:1}),{planId:'95'});
 assert.deepEqual(client.observation,{operation:'ConsultarRevisionPlan',httpStatus:200,code:'OK',domainEnvelope:true,hasData:true,operationId:'b'.repeat(32)});
 assert.doesNotMatch(JSON.stringify(client.observation),/PRIVATE/);
});

test('FI13 denegacion de lectura exige403, codigo de autoridad y datos nulos sin conservar cuerpo',()=>{
 const {assertAuthorityReadDenial}=require('./support/doc114-plan-importacion.cjs');
 for(const operation of ['ConsultarRevisionPlan','ConsultarPreparacionPlan']){
  const input={operation,httpStatus:403,code:'ACCESO_DENEGADO',domainEnvelope:true,hasData:false,operationId:'a'.repeat(32),body:'PRIVATE_BODY',headers:'PRIVATE_COOKIE'};
  const result=assertAuthorityReadDenial(input,true);assert.equal(result.httpStatus,403);assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);assert.notEqual(result,input);
 }
});
test('FI13 no acepta denegacion de sesion/CSRF, otro HTTP, datos o envoltura incorrecta',()=>{
 const {assertAuthorityReadDenial}=require('./support/doc114-plan-importacion.cjs');
 const valid={operation:'ConsultarRevisionPlan',httpStatus:403,code:'ACCESO_DENEGADO',domainEnvelope:true,hasData:false};
 for(const change of [{httpStatus:200},{httpStatus:401},{httpStatus:409},{httpStatus:503},{code:'SESION_REQUERIDA'},{code:'SOLICITUD_NO_VERIFICADA'},{code:'PRIVATE_CODE'},{hasData:true},{domainEnvelope:false},{operation:'PrepararPlan'},{operation:'PRIVATE_METHOD'}]){
  assert.throws(()=>assertAuthorityReadDenial({...valid,...change,body:'PRIVATE_BODY'},true),error=>{assert.equal(error.message,'DOC114_AUTHORITY_READ_DENIAL_NOT_VERIFIED');assert.doesNotMatch(JSON.stringify(error),/PRIVATE/);return true;});
 }
 assert.throws(()=>assertAuthorityReadDenial(null),/DENIAL_NOT_VERIFIED/);
 for(const rejected of [undefined,false,1,'true'])assert.throws(()=>assertAuthorityReadDenial(valid,rejected),/DENIAL_NOT_VERIFIED/);
});

for(const winner of [0,1])test('FI06 carrera con clientes reales de soporte conserva un ganador y un conflicto, ganador'+winner,async()=>{
 const {createPreparationClient,registerDatePartsConcurrently}=require('./support/doc114-plan-importacion.cjs');
 const scope={environment:true,account:true,select:true,effects:true,discardable:true,maximumPreparations:1,scenario:'PLAN-FI'},clients=[];let sent=0,release;
 const gate=new Promise(resolve=>{release=resolve;});
 for(let i=0;i<2;i++){
  const auth={page:{locator:()=>({getAttribute:async()=>'PRIVATE_TOKEN_'+i})},context:{request:{post:async(url,options)=>{
   assert.equal(options.maxRetries,0);assert.equal(options.maxRedirects,0);const p=options.data.solicitud;
   if(url.endsWith('/IniciarPreparacionPlan'))return {status:()=>200,json:async()=>({ok:true,datos:{preparacionId:'200',revision:1}})};
   assert.ok(url.endsWith('/RegistrarPartePreparacion'));if(++sent===2)release();await gate;
   return i===winner?{status:()=>200,json:async()=>({ok:true,datos:{preparacionId:'200',revision:2,estado:'BORRADOR',partesRecibidas:1,fechaInicialImportacion:p.raices[0].fechaInicialImportacion}})}:{status:()=>409,json:async()=>({ok:false,codigo:'CONFLICTO_REVISION',datos:null,mensaje:'PRIVATE_MESSAGE'})};
  }}}};
  const c=createPreparationClient(auth,profile,scope,()=>{},{segmented:true});await c.refreshToken();await c.request('IniciarPreparacionPlan',{nivelRef:profile.nivelRef,versionId:profile.versionId});clients.push(c);
 }
 const requests=[0,1].map(i=>({preparacionId:'200',revisionEsperada:1,tipo:'RAICES',numero:i?3:1,raices:[{idCliente:'r'+i,seleccionId:'s'+i,nombre:'ROOT'+i,fechaInicialImportacion:i?'2025-04-01':'2024-02-29'}],archivos:[]}));
 const before=structuredClone(requests),result=await registerDatePartsConcurrently(clients,requests);
 assert.equal(result.winnerIndex,winner);assert.equal(result.peakInFlight,2);assert.equal(sent,2);assert.equal(clients[winner].uncertain,false);assert.equal(clients[1-winner].uncertain,true);assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);assert.deepEqual(requests,before);
});
test('FI06 carrera rechaza payloads o clientes invalidos antes de enviar',async()=>{
 const {registerDatePartsConcurrently}=require('./support/doc114-plan-importacion.cjs');let calls=0;const a={request:async()=>calls++},b={request:async()=>calls++};
 await assert.rejects(registerDatePartsConcurrently([a,a],[]),/CLIENTS_INVALID/);await assert.rejects(registerDatePartsConcurrently([a,b],[]),/REQUESTS_INVALID/);assert.equal(calls,0);
});
test('FI06 carrera no convierte doble aceptacion o rechazo sin prueba de dominio en PASS',async()=>{
 const {registerDatePartsConcurrently}=require('./support/doc114-plan-importacion.cjs');
 const requests=[1,3].map((n,i)=>({preparacionId:'200',revisionEsperada:1,tipo:'RAICES',numero:n,raices:[{fechaInicialImportacion:i?'2025-04-01':'2024-02-29'}],archivos:[]}));
 const ok=()=>({request:async()=>({preparacionId:'200',revision:2,estado:'BORRADOR',partesRecibidas:1,fechaInicialImportacion:'2024-02-29'})});
 await assert.rejects(registerDatePartsConcurrently([ok(),ok()],requests),/NOT_SERIALIZED/);
 for(const change of [{domainRejected:false},{httpStatus:503},{code:'ACCESO_DENEGADO'},{hasData:true}]){
  const bad={request:async()=>{const error=Error('PRIVATE_BODY');error.domainRejected=change.domainRejected??true;error.observation={operation:'RegistrarPartePreparacion',httpStatus:409,code:'CONFLICTO_REVISION',domainEnvelope:true,hasData:false,...change};throw error;}};
  await assert.rejects(registerDatePartsConcurrently([ok(),bad],requests),e=>{assert.equal(e.message,'DOC114_DATE_RACE_CONFLICT_NOT_VERIFIED');assert.doesNotMatch(JSON.stringify(e),/PRIVATE/);return true;});
 }
});
