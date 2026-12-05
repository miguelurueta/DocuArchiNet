'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const listing=require('../tools/e2e/tests/support/doc132-nombre-listado.cjs'),runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const window=()=>({version:1,issueKey:'DOC-132',windowId:'a'.repeat(32),actorRef:'141',ambitoRef:'2',dllSha256:'d'.repeat(64),sourceProfileId:'26',sourceVersionId:'40',originalName:'001-79-2026-CLIENTE.pdf',correctedName:'001-79-2026-CORREGIDO.pdf',listingName:'79-CLIENTE',motivo:'Prueba autorizada'});
const profile=()=>({baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',module:'GESTOR',ignoreHttpsErrors:true,timeoutMilliseconds:300000,odbcDsn:'synthetic',docuarchiOdbcDsn:'synthetic',nivelRef:'7',versionId:'40',mode:'EXPEDIENTE',pdfFixture:'doc111-carga-individual.pdf',rootNames:['DOC132'+ 'a'.repeat(12)+'-20261202','UNUSED-NOT-SENT'],expectations:[0,1].map(()=>({codigo:'DOC132'+ 'a'.repeat(12),nombre:'DOC132'+ 'a'.repeat(12)+'-20261202',tipologiaId:'79',indices:[{referencia:'14',tipo:'TEXTO',valor:'CONFIRMED_EXPEDIENTE_ID'}]}))});
const grant=()=>({environment:true,account:true,effects:true,discardable:true,select:true,tls:true,listingWindow:'a'.repeat(32)});

const indicesProtocol=require('../tools/e2e/tests/support/doc132-correccion-indices.cjs');
const indicesCommand=()=>({loteId:'70',archivoId:'4200',revisionArchivoEsperada:2,revisionLoteEsperada:3,versionIndicesEsperada:0,versionNombreEsperada:0,claveOperacion:'indices-window-1',motivo:'Corregir modelo de prueba',cambios:[{destinoRef:'551',capacidadEsperada:'c'.repeat(64),valorAnteriorEsperado:"MODELO'",valorPropuesto:'MODELO'}],nombrePropuesto:'225-correcto.pdf'});
const indicesGrant=command=>({...grant(),indicesWindow:'e'.repeat(32),indicesCorrection:{issueKey:'DOC-132',windowId:'e'.repeat(32),loteId:command.loteId,archivoId:command.archivoId,write:true,requestSha256:indicesProtocol.digest(command)}});

const indicesWindow=require('../tools/e2e/tests/support/doc132-indices-window.cjs');
const indicesManifest=()=>({...window(),version:5,sourceProfileId:'29',sourceVersionId:'54',originalName:indicesWindow.ORIGINAL,correctedName:indicesWindow.CORRECTED,listingName:'7000000000'});
const indicesProfile=()=>({...profile(),versionId:'54',fechaInicialImportacion:'2026-12-03',rootNames:['DOC132I'+'a'.repeat(12),'UNUSED-NOT-SENT'],expectations:[0,1].map(()=>({codigo:'DOC132I'+'a'.repeat(12),nombre:'DOC132I'+'a'.repeat(12),tipologiaId:'225',indices:[{referencia:'547',tipo:'TEXTO',valor:'7000000000'},{referencia:'551',tipo:'TEXTO',valor:'MODELOPRUEBA'}]}))});
function existingIndices(){const m={...indicesManifest(),version:6,windowId:'b'.repeat(32),existing:{producerWindowId:'1ff025d7f36241bd6c0aeddc54cbbfe2',perfilId:'35',versionId:'56',planId:'124',loteId:'70',archivoId:'5156',raizId:'93'}},p=indicesProfile(),root='DOC132I1ff025d7f362';p.versionId='56';p.rootNames[0]=root;for(const e of p.expectations)e.codigo=e.nombre=root;return {m,p};}
function indicesSource(){
 const rule=(DestinoTipo,DestinoRef,FuenteTipo,extra={})=>({ReglaId:DestinoRef,DestinoTipo,DestinoRef,FuenteTipo,Extraccion:'COMPLETO',TipoValor:'TEXTO',EtapaResolucion:'PREFLIGHT',Proveedor:null,...extra});
 return {PerfilId:'29',AmbitoRef:'2',Activo:true,Version:{PerfilId:'29',VersionId:'54',Estado:'PUBLICADA',Configuracion:{GabineteId:43,ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE',NombreListadoDocumental:{Modo:'SEGMENTOS',Posiciones:[2],QuitarExtension:true,Separador:'-'}},Reglas:[rule('CAMPO_EXPEDIENTE','CODIGO','CARPETA'),rule('CAMPO_EXPEDIENTE','NOMBRE','CARPETA'),rule('CAMPO_EXPEDIENTE','FECHA_INICIAL','IMPORTACION'),rule('TIPOLOGIA','TIPO_DOCUMENTAL','ARCHIVO',{Extraccion:'SEGMENTO',Separador:'-',Posicion:0}),...['547','551'].map(ref=>rule('INDICE_GABINETE',ref,'ARCHIVO',{Extraccion:'SEGMENTO',Separador:'-',Posicion:ref==='547'?2:3,QuitarExtension:ref==='551'})),...['545','546','548','549','550','552'].map(ref=>rule('INDICE_GABINETE',ref,'PROVEEDOR',{Proveedor:{ProveedorId:'15'}}))]}};
}

test('DOC132 indices: selector completo separa escenario nuevo y conserva fuente con proveedores',()=>{
 const m=indicesManifest(),p=indicesProfile(),s=indicesSource(),before=JSON.stringify(s);
 assert.equal(listing.validateWindow(m,p),m);const derived=indicesWindow.derive(s,m);
 assert.equal(derived.rules.length,6);assert.ok(derived.rules.every(r=>r.ReglaId===null&&r.Proveedor==null&&r.FuenteTipo!=='PROVEEDOR'));assert.equal(JSON.stringify(s),before);
 for(const changed of [{...m,sourceVersionId:'40'},{...m,originalName:'otro.pdf'},{...m,extra:true}])assert.throws(()=>listing.validateWindow(changed,p),/DOC111_INDICES_/);
 assert.throws(()=>listing.validateWindow(m,{...p,expectations:profile().expectations}),/EXPECTATION_CHANGED/);
 assert.throws(()=>indicesWindow.derive({...s,Activo:false},m),/SOURCE_CHANGED/);
});

test('DOC132 indices: preflight SELECT exige cuenta, origen y columnas opcionales antes de efectos',async()=>{
 let required=false;const calls=[];
 const query=async(origin,sql,args)=>{calls.push(sql);assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/FOR UPDATE|INSERT|UPDATE |DELETE/);
  if(sql.includes('Login_Usuario'))return [{actor:141,company:2,active:1,allowed:1}];
  if(sql.includes('DATABASE() AS db'))return [{db:'synthetic',host:'synthetic',port:'3306',instance:'1'}];
  if(sql.includes('information_schema.COLUMNS'))return [...[['547','NUMEROORDEN',40],['551','MODELO',60]].map(([ref,name,length])=>({id_detalle_gabinete:ref,CAMPO:name,DATA_TYPE:'varchar',CHARACTER_MAXIMUM_LENGTH:length,CHARACTER_SET_NAME:'latin1',IS_REQUIRED_BACKEND:'0',IS_NULLABLE:'YES',COLUMN_DEFAULT:null})),{id_detalle_gabinete:'545',CAMPO:'CLIENTE',IS_REQUIRED_BACKEND:required?'1':'0',IS_NULLABLE:'YES',COLUMN_DEFAULT:null}];
  assert.deepEqual(args,[indicesProfile().rootNames[0],'141','2']);return [{total:'0'}];
 };
 await indicesWindow.qualify(query,indicesManifest(),indicesProfile(),'synthetic');assert.equal(calls.length,5);
 required=true;calls.length=0;await assert.rejects(indicesWindow.qualify(query,indicesManifest(),indicesProfile(),'synthetic'),/OMITTED_FIELD_REQUIRED/);assert.equal(calls.length,4);
});

async function completeIndicesFixture(failAt){
 const m=indicesManifest(),p=indicesProfile(),bytes=Buffer.from('%PDF-discardable'),actions=[],adminOps=[],controlsEvents=[],source=indicesSource(),sourceBefore=JSON.stringify(source),history=require('../tools/e2e/tests/support/doc131-diagnostico.cjs');
 const counts={plans:'0',lots:'0',roots:'0',documents:'0'};let published,correction,received=false;
 const retained={original:{bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length),contenido_hash:require('node:crypto').createHash('sha256').update(bytes).digest('hex'),plan_valores_doc:JSON.stringify({MODELO:"MODELO'PRUEBA"}),nombre:m.originalName},detencion:0,correcciones:[],intentos:[],indicesCorrecciones:[],indicesVinculos:[]};
 const view={lot:{revision:7},roots:[{raiz_id:'91'}],attempts:[]};
 const controls={snapshotNombre:async()=>structuredClone({original:retained.original,detencion:retained.detencion,correcciones:retained.correcciones,intentos:retained.intentos}),snapshotIndices:async()=>structuredClone(retained),snapshot:async()=>structuredClone(view),verifyKnownDocument:async(v,r,ids,expected,technical,listingName)=>{actions.push('PHYSICAL_SELECT');assert.equal(r,'91');assert.equal(ids.DocumentoId,'20001');assert.equal(ids.InventarioId,'30001');assert.deepEqual(expected,p.expectations[0]);assert.equal(technical,m.correctedName);assert.equal(listingName,m.listingName);return {knownIdsVerified:true};}};
 const admin={call:async(op,r)=>{adminOps.push(op);if(op==='ObtenerPerfil')return structuredClone(source);if(op==='ListarPerfiles')return {Total:0,Elementos:[]};if(op==='CrearPerfil')published={PerfilId:'35',AmbitoRef:'2',Revision:1,Activo:false,Version:{PerfilId:'35',VersionId:'57',Revision:1,Estado:'BORRADOR'}};
  if(op==='GuardarBorrador'){published.Version.Configuracion=r.configuracion;published.Version.Reglas=r.reglas;published.Version.Revision++;}
  if(op==='PublicarVersion')published.Version.Estado='PUBLICADA';if(op==='CambiarDisponibilidad')published.Activo=true;return structuredClone(published);
 }};
 const createDriver=(auth,live,scope,options={})=>({refreshToken:async()=>{},reopen:async()=>actions.push('REOPEN'),receive:async()=>{actions.push('RECEIVE');received=true;},pages:async(lot,type)=>type==='RAICES'?[{idCliente:'r1',recursoId:'91',revision:2}]:[{idCliente:'a1',recursoId:'4201',revision:5}],request:async(op,r)=>{
  actions.push(op+(op==='AvanzarLote'?':'+r.fase:''));if(op===failAt||op==='AvanzarLote'&&r.fase===failAt)throw Error('DOC111_PLANNED_TEST_FAILURE');
  options.onObservation?.({operation:op,httpStatus:200,ok:true,persistence:'REGISTRADO',operationId:op==='CorregirIndicesArchivo'?'1'.repeat(32):op==='AvanzarLote'&&r.fase==='ALMACENAR'?'2'.repeat(32):'3'.repeat(32)});
  if(op==='AbrirImportacion')return {nivelRef:live.nivelRef};
  if(op==='PrepararPlan'){counts.plans='1';assert.equal(r.archivos[0].nombre,m.originalName);return {planId:'122',revision:1,planHash:'b'.repeat(64),snapshot:{PerfilId:published.PerfilId,VersionId:live.versionId,Configuracion:published.Version.Configuracion,Reglas:published.Version.Reglas},resultado:{PuedeConfirmar:true,UnidadesElegibles:['r1'],Elementos:[{Ambito:'ARCHIVO',ArchivoIdCliente:'a1',NombreListadoDocumental:m.listingName}]}};}
  if(op==='ConfirmarPlan'){counts.lots='1';return {loteId:'72'};}
  if(op==='AvanzarLote'&&r.fase==='CREAR_EXPEDIENTE'){assert.ok(received);counts.roots='1';return {estado:'CONFIRMADO',expedienteId:'710',relacionNivelId:'810'};}
  if(op==='AvanzarLote'&&r.fase==='MATERIALIZAR_VALORES')return {estado:'CONFIRMADO'};
  if(op==='ConsultarCorreccionIndices'){indicesProtocol.assertScope(scope,r);return {loteId:'72',archivoId:'4201',nombreOriginal:m.originalName,nombreEfectivo:correction?m.correctedName:m.originalName,revisionArchivo:correction?6:5,revisionLote:correction?8:7,versionIndices:correction?1:0,versionNombre:correction?1:0,elegible:true,campos:[{destinoRef:'551',tipo:'TEXTO',valorHistorico:"MODELO'PRUEBA",valorEfectivo:correction?'MODELOPRUEBA':"MODELO'PRUEBA",longitudMaxima:60,capacidadHash:'c'.repeat(64)}],resultadoOperacion:correction};}
  if(op==='CorregirIndicesArchivo'){
   indicesProtocol.assertScope(scope,r,true);assert.equal(r.nombrePropuesto,m.correctedName);assert.equal(r.cambios[0].valorAnteriorEsperado,"MODELO'PRUEBA");
   const name={LoteId:'72',ArchivoId:'4201',UsuarioRef:'141',AmbitoRef:'2',ClaveOperacion:'INDICES_'+'f'.repeat(56),Nombre:{Nombre:m.correctedName,Version:1,CamposNombre:[]}};
   const overlay={Version:1,Valores:[{DestinoRef:'551',Valor:'MODELOPRUEBA',CapacidadHash:'c'.repeat(64)}]};
   retained.correcciones.push({datos_doc:JSON.stringify(name)});retained.indicesCorrecciones.push({datos_doc:JSON.stringify({ClaveOperacion:r.claveOperacion,SolicitudHash:'f'.repeat(64),Indices:overlay,Nombre:name})});
   correction={claveOperacion:r.claveOperacion,archivoId:'4201',versionIndices:1,versionNombre:1,revisionArchivo:6,revisionLote:8};return correction;
  }
  if(op==='AvanzarLote'&&r.fase==='ALMACENAR'){
   assert.ok(correction);counts.documents='1';const attempt={intento_id:'180',archivo_id:'4201',fase:'ALMACENAR',estado:'CONFIRMADO'};view.attempts.push(attempt);retained.intentos.push(attempt);
   retained.indicesVinculos.push({intento_id:'180',version:1,datos_doc:JSON.stringify({Indices:{Valores:[{DestinoRef:'551',Valor:'MODELOPRUEBA'}]}})});
   return {loteId:'72',archivoId:'4201',estado:'CONFIRMADO',documentoId:'20001',inventarioId:'30001'};
  }
  if(op==='ConsultarDiagnosticosImportacion'){
   history.assertScope(scope,r);if(r.antesDeId)return {disponible:true,elementos:[],siguienteCursor:null};
   return {disponible:true,elementos:[{operacionId:r.operacionId,loteId:'72',archivoId:'4201',diagnosticoId:r.operacionId==='1'.repeat(32)?'901':'902',fase:r.operacionId==='1'.repeat(32)?'OPERATIVA':'ALMACENAMIENTO',certezaObservada:'CONFIRMADO'}],siguienteCursor:null,hastaId:'902'};
  }
  assert.fail('Unexpected operation '+op);
 }});
 const query=async(origin,sql,args)=>{assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.deepEqual(args,['72']);return sql.includes('FROM ra_integracion_lote ')?[{solicitante_ref:'141',ambito_ref:'2',nivel_ref:'7'}]:[];};
 const authorization={...grant(),indicesWindow:m.windowId};
 const execute=()=>listing.runWindow({auth:{},profile:p,bytes,manifest:m,authorization,query,onControl:c=>controlsEvents.push(c),factories:{admin,createDriver,createSelectControls:()=>controls,createPlanControls:()=>({snapshot:async()=>({...counts}),verifyPlan:async(plan,request)=>{assert.equal(request.archivos.length,1);assert.equal(plan.snapshot.Reglas.length,6);assert.equal(plan.resultado.Elementos[0].NombreListadoDocumental,m.listingName);}})}});
 let result,error;try{result=await execute();}catch(e){error=e;}assert.equal(JSON.stringify(source),sourceBefore);
 return {result,error,actions,adminOps,controlsEvents,retained};
}

test('DOC132 indices: recorrido completo reutiliza recepción, corrección conjunta, guardado, historia y control físico',async()=>{
 const f=await completeIndicesFixture();assert.ifError(f.error);const r=f.result;
 for(const k of ['indicesCorrected','jointCorrection','singleWriter','historyRead','cursorVerified','reopenUnchanged','businessUnchanged','storageByIds','originalPreserved','sourceProfilePreserved'])assert.equal(r[k],true,k);
 assert.equal(f.actions.filter(x=>x==='RECEIVE').length,1);assert.equal(f.actions.filter(x=>x==='CorregirIndicesArchivo').length,1);assert.equal(f.actions.filter(x=>x==='AvanzarLote:ALMACENAR').length,1);assert.equal(f.actions.filter(x=>x==='PHYSICAL_SELECT').length,1);assert.equal(f.actions.filter(x=>x==='ConsultarDiagnosticosImportacion').length,4);assert.equal(f.actions.includes('CorregirNombreArchivo'),false);assert.equal(f.actions.includes('ReconciliarRecurso'),false);
 assert.deepEqual(f.controlsEvents.filter(c=>c.kind.endsWith('POSTFLIGHT')).map(c=>c.status),['COMPLETE','COMPLETE']);
 const line=extra=>'DOC111_LISTING_RESULT='+JSON.stringify({...r,head:'e'.repeat(40),driverSha256:'c'.repeat(64),codeSha256:'b'.repeat(64),dllSha256:indicesManifest().dllSha256,budget:{http:200,select:130,sessions:1,stopped:false},...extra});assert.ok(listing.safeResult(line({}),indicesManifest()));for(const extra of [{indicesCorrected:false},{documents:2},{historyRead:false},{dllSha256:'0'.repeat(64)},{budget:null},{budget:{http:601,select:130,sessions:1,stopped:false}}])assert.equal(listing.safeResult(line(extra),indicesManifest()),null);
});

for(const step of ['CorregirIndicesArchivo','ALMACENAR'])test('DOC132 indices: primer fallo en '+step+' detiene sin retry ni historia',async()=>{
 const f=await completeIndicesFixture(step);assert.equal(f.error?.message,'DOC111_PLANNED_TEST_FAILURE');assert.equal(f.result,undefined);assert.equal(f.actions.filter(x=>x===(step==='ALMACENAR'?'AvanzarLote:ALMACENAR':step)).length,1);assert.equal(f.actions.includes('ConsultarDiagnosticosImportacion'),false);assert.equal(f.actions.includes('ReconciliarRecurso'),false);if(step==='CorregirIndicesArchivo')assert.equal(f.actions.includes('AvanzarLote:ALMACENAR'),false);
});

test('DOC132 indices: falta de autorización exacta detiene antes de crear un perfil',async()=>{
 await assert.rejects(listing.runWindow({auth:{},profile:indicesProfile(),bytes:Buffer.from('fixture'),manifest:indicesManifest(),authorization:grant(),query:()=>assert.fail('Unexpected SQL'),factories:{admin:{call:()=>assert.fail('Unexpected administration')}}}),/INDICES_AUTHORIZATION_REQUIRED/);
});

test('DOC132 indices: upload real admite comilla sólo en archivo, ventana y bytes autorizados',async()=>{
 const requests=[],bytes=Buffer.from('%PDF-synthetic'),m=indicesManifest(),authorization={...grant(),indicesWindow:m.windowId,indicesUpload:{windowId:m.windowId,loteId:'72',archivoId:'4201',nombre:m.originalName,sha256:require('node:crypto').createHash('sha256').update(bytes).digest('hex')}};
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic'})},context:{request:{post:async(url,r)=>{requests.push(r);return {status:()=>200,json:async()=>({ok:true,datos:{loteId:'72',archivoId:'4201',estadoRecepcion:'RECIBIDO'}})};}}}};
 const d=shared.createDriver(auth,indicesProfile(),authorization);await d.refreshToken();await d.receive('72',{recursoId:'4201'},bytes,m.originalName);assert.equal(requests.length,1);assert.equal(requests[0].multipart.file.name,m.originalName);assert.equal(requests[0].maxRetries,0);
 for(const [lot,file,body] of [['73','4201',bytes],['72','4202',bytes],['72','4201',Buffer.from('OTHER')]])await assert.rejects(d.receive(lot,{recursoId:file},body,m.originalName),/UPLOAD_NAME_INVALID/);
 delete authorization.indicesWindow;await assert.rejects(d.receive('72',{recursoId:'4201'},bytes,m.originalName),/UPLOAD_NAME_INVALID/);assert.equal(requests.length,1);
});

test('DOC132 indices: CLI existente valida sin consola y transmite permisos exactos al único hijo',async()=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc132-indices-cli-'));
 try{
  const m=indicesManifest(),p=indicesProfile(),mFile=path.join(folder,'window.json'),pFile=path.join(folder,'profile.json');fs.writeFileSync(mFile,JSON.stringify(m));fs.writeFileSync(pFile,JSON.stringify(p));
  const args=['--profile',pFile,'--scenario','EXPEDIENTE','--listing-profile',mFile];
  await runner.main(['--check',...args],{requireInteractiveConsole:()=>assert.fail('Unexpected console')});
  const fixture=await completeIndicesFixture();assert.ifError(fixture.error);let calls=0,childEnvironment,secretBag;
  await runner.main(args,{requireInteractiveConsole:()=>{},collectConfirmation:async(bag,k,label)=>{bag[k]='true';if(k==='effects')assert.match(label,/corrección conjunta MODELO\/nombre/);},collectValue:async(bag,k)=>{secretBag=bag;bag[k]='SYNTHETIC_PRIVATE_SENTINEL';},runChild:async(exe,childArgs,cwd,env,options)=>{
   calls++;childEnvironment=env;assert.equal(env.DOC111_AUTH_INDICES,'true');assert.equal(env.DOC111_AUTH_LISTING,'true');assert.equal(JSON.parse(env.DOC111_E2E_LISTING_PROFILE).version,5);assert.ok(childArgs.includes('--max-failures=1'));assert.ok(childArgs.includes('--retries=0'));
   const result={...fixture.result,head:'f'.repeat(40),driverSha256:'e'.repeat(64),codeSha256:'c'.repeat(64),dllSha256:m.dllSha256,budget:{http:200,select:130,sessions:1,stopped:false}};
   const output=options.redactOutput(['DOC111_LISTING_RESULT='+JSON.stringify(result),...['POSTFLIGHT','SOURCE_POSTFLIGHT'].map(kind=>'DOC111_LISTING_CONTROL='+JSON.stringify({windowId:m.windowId,kind,status:'COMPLETE'})),'SYNTHETIC_PRIVATE_SENTINEL'].join('\n'));assert.doesNotMatch(output,/SYNTHETIC_PRIVATE_SENTINEL/);return {code:0};
  }});
  assert.equal(calls,1);assert.equal(Object.keys(secretBag).length,0);assert.equal(Object.keys(childEnvironment).some(k=>k.startsWith('DOC111_')),false);
 }finally{const resolved=path.resolve(folder);assert.equal(path.dirname(resolved).toLowerCase(),path.resolve(os.tmpdir()).toLowerCase());assert.ok(path.basename(resolved).startsWith('doc132-indices-cli-'));fs.rmSync(resolved,{recursive:true,force:true});}
});

test('DOC132 indices: consulta lenta usa90s sólo con ventana y recurso autorizados',async()=>{
 const m=indicesManifest(),command=indicesCommand(),authorization={...grant(),indicesWindow:m.windowId,indicesCorrection:{issueKey:'DOC-132',windowId:m.windowId,loteId:command.loteId,archivoId:command.archivoId,write:true,requestSha256:indicesProtocol.digest(command)}},requests=[];
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic'})},context:{request:{post:async(url,r)=>{requests.push(r);const data=url.endsWith('/CorregirIndicesArchivo')?{claveOperacion:command.claveOperacion,archivoId:command.archivoId,versionIndices:1,versionNombre:1,revisionArchivo:3,revisionLote:4}:{loteId:command.loteId,archivoId:command.archivoId,elegible:true,campos:[],versionIndices:0,versionNombre:0,revisionArchivo:2,revisionLote:3};return {status:()=>200,json:async()=>({ok:true,datos:data})};}}}};
 const driver=shared.createDriver(auth,indicesProfile(),authorization);await driver.refreshToken();await driver.request('ConsultarCorreccionIndices',{loteId:command.loteId,archivoId:command.archivoId});await driver.request('CorregirIndicesArchivo',command);
 assert.equal(requests.length,2);for(const r of requests){assert.equal(r.timeout,90000);assert.equal(r.maxRetries,0);assert.equal(r.maxRedirects,0);}
 await assert.rejects(driver.request('ConsultarCorreccionIndices',{loteId:'999',archivoId:command.archivoId}),/AUTHORIZATION_REQUIRED/);assert.equal(requests.length,2);
 assert.equal(listing.failureCode(Error('DOC110_TRANSPORT_FAILED: ConsultarCorreccionIndices; resultado no confirmado. Sin reintento automático.')),'DOC111_INDICES_TRANSPORT_LOOKUP');
 assert.equal(listing.failureCode(Error('DOC132_INDICES_RESPONSE_INVALID')),'DOC111_INDICES_RESPONSE_INVALID');
});

async function existingIndicesFixture({attempt=false,corrected=false,failAt}={}){
 const {m,p}=existingIndices(),e=m.existing,source=indicesSource(),derived=indicesWindow.derive(source,m),bytes=Buffer.from('%PDF-existing'),actions=[],adminCalls=[],controlEvents=[],history=require('../tools/e2e/tests/support/doc131-diagnostico.cjs');let documents=0,operation;
 const published={PerfilId:e.perfilId,AmbitoRef:'2',Activo:true,Version:{VersionId:e.versionId,Estado:'PUBLICADA',Configuracion:derived.configuration,Reglas:derived.rules}};
 const retained={original:{contenido_hash:require('node:crypto').createHash('sha256').update(bytes).digest('hex'),bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length),original:m.originalName},detencion:0,correcciones:corrected?[{}]:[],indicesCorrecciones:[],indicesVinculos:[],intentos:[]};
 const effective=[{DestinoTipo:'TIPOLOGIA',Valor:'225',Diferido:false},...p.expectations[0].indices.map(i=>({DestinoTipo:'INDICE_GABINETE',DestinoRef:i.referencia,TipoValor:i.tipo,Valor:i.referencia==='551'?"MODELO'PRUEBA":i.valor,Diferido:false}))];
 const view={lot:{plan_id:e.planId,estado:'EN_CURSO',detencion_solicitada:0,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'}),config_doc:JSON.stringify({PerfilId:e.perfilId,VersionId:e.versionId,Configuracion:derived.configuration,Reglas:derived.rules})},roots:[{raiz_id:e.raizId,estado:'EXPEDIENTE_CONFIRMADO',intento_activo_id:null,identidad_expediente_doc:JSON.stringify({ExpedienteId:'710',RelacionNivelId:'810',NivelRef:'7',OrigenLogico:'RA'})}],files:[{archivo_id:e.archivoId,raiz_id:e.raizId,estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null,valores_efectivos_doc:JSON.stringify(effective)}],attempts:attempt?[{fase:'ALMACENAR',estado:'INCIERTO'}]:[]};
 const controls={snapshot:async()=>structuredClone(view),snapshotIndices:async()=>structuredClone(retained),assertNoDocuments:async()=>{actions.push('ABSENCE_SELECT');assert.equal(documents,0);},verifyKnownDocument:async(v,r,ids,expected,technical,name)=>{actions.push('PHYSICAL_SELECT');assert.equal(r,e.raizId);assert.equal(technical,m.correctedName);assert.equal(name,m.listingName);assert.deepEqual(expected,p.expectations[0]);}};
 const admin={call:async(op,r)=>{adminCalls.push({op,...r});assert.equal(op,'ObtenerPerfil');return structuredClone(r.perfilId==='29'?source:published);}};
 const query=async(origin,sql,args)=>{assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.deepEqual(args,[e.loteId]);return sql.includes('FROM ra_integracion_lote ')?[{solicitante_ref:'141',ambito_ref:'2',nivel_ref:'7'}]:[];};
 const createDriver=(auth,live,grant,options={})=>({refreshToken:async()=>{},reopen:async()=>actions.push('REOPEN'),pages:async(lot,kind)=>{assert.equal(lot,e.loteId);assert.equal(kind,'ARCHIVOS');return [{recursoId:e.archivoId,revision:8}];},request:async(op,r)=>{
  actions.push(op);if(op===failAt)throw Error('DOC111_PLANNED_TEST_FAILURE');options.onObservation?.({operation:op,httpStatus:200,ok:true,persistence:'REGISTRADO',operationId:op==='CorregirIndicesArchivo'?'1'.repeat(32):'2'.repeat(32)});
  if(op==='ConsultarCorreccionIndices'){indicesProtocol.assertScope(grant,r);return {loteId:e.loteId,archivoId:e.archivoId,elegible:true,campos:[{destinoRef:'551',tipo:'TEXTO',valorHistorico:"MODELO'PRUEBA",valorEfectivo:operation?'MODELOPRUEBA':"MODELO'PRUEBA",longitudMaxima:60,capacidadHash:'c'.repeat(64)}],versionIndices:operation?1:0,versionNombre:operation?1:0,revisionArchivo:operation?8:7,revisionLote:operation?10:9,nombreOriginal:m.originalName,nombreEfectivo:operation?m.correctedName:m.originalName,resultadoOperacion:operation};}
  if(op==='CorregirIndicesArchivo'){indicesProtocol.assertScope(grant,r,true);const name={ClaveOperacion:'INDICES_'+'f'.repeat(56),Nombre:{Nombre:m.correctedName}},indices={Version:1,Valores:[{DestinoRef:'551',Valor:'MODELOPRUEBA',CapacidadHash:'c'.repeat(64)}]};retained.correcciones.push({datos_doc:JSON.stringify(name)});retained.indicesCorrecciones.push({datos_doc:JSON.stringify({ClaveOperacion:r.claveOperacion,SolicitudHash:'f'.repeat(64),Nombre:name,Indices:indices})});operation={claveOperacion:r.claveOperacion,archivoId:e.archivoId,versionIndices:1,versionNombre:1,revisionArchivo:8,revisionLote:10};return operation;}
  if(op==='AvanzarLote'){assert.equal(r.loteId,e.loteId);assert.equal(r.recursoId,e.archivoId);assert.equal(r.fase,'ALMACENAR');assert.equal(r.revisionEsperada,8);assert.equal(documents++,0);view.attempts.push({intento_id:'180',archivo_id:e.archivoId,fase:'ALMACENAR',estado:'CONFIRMADO'});retained.indicesVinculos.push({intento_id:'180',version:1,datos_doc:JSON.stringify({Indices:{Valores:[{DestinoRef:'551',Valor:'MODELOPRUEBA'}]}})});return {loteId:e.loteId,archivoId:e.archivoId,estado:'CONFIRMADO',documentoId:'20001',inventarioId:'30001'};}
  if(op==='ConsultarDiagnosticosImportacion'){history.assertScope(grant,r);if(r.antesDeId)return {disponible:true,elementos:[],siguienteCursor:null};return {disponible:true,elementos:[{operacionId:r.operacionId,loteId:e.loteId,archivoId:e.archivoId,diagnosticoId:r.operacionId==='1'.repeat(32)?'901':'902',fase:r.operacionId==='1'.repeat(32)?'OPERATIVA':'ALMACENAMIENTO',certezaObservada:'CONFIRMADO'}],hastaId:'902',siguienteCursor:null};}
  assert.fail('Unexpected operation '+op);
 }});
 let result,error;try{result=await listing.runWindow({auth:{},profile:p,bytes,manifest:m,authorization:{...grant(),listingWindow:m.windowId,indicesWindow:m.windowId,indicesExistingWindow:m.windowId},query,onControl:c=>controlEvents.push(c),factories:{admin,createDriver,createSelectControls:()=>controls,createPlanControls:()=>({snapshot:async()=>({plans:'1',lots:'1',roots:'44',documents:String(917+documents)})})}});}catch(e){error=e;}
 return {result,error,actions,adminCalls,controlEvents,m,p};
}

test('DOC132 indices: continuación usa70/5156 sin crear recursos ni repetir recepción',async()=>{
 const f=await existingIndicesFixture();assert.ifError(f.error);const r=f.result;for(const k of ['plans','lots','roots','receipts','newProfiles','newPlans'])assert.equal(r[k],0,k);assert.equal(r.documents,1);assert.equal(r.corrections,1);assert.equal(r.continuation,true);
 assert.equal(f.actions.filter(o=>o==='AvanzarLote').length,1);assert.equal(f.actions.filter(o=>o==='CorregirIndicesArchivo').length,1);assert.ok(f.adminCalls.every(o=>o.op==='ObtenerPerfil'));assert.equal(f.actions.filter(o=>o==='ConsultarDiagnosticosImportacion').length,4);assert.ok(f.controlEvents.filter(c=>c.kind.endsWith('POSTFLIGHT')).every(c=>c.status==='COMPLETE'));
 const line=extra=>'DOC111_LISTING_RESULT='+JSON.stringify({...r,head:'e'.repeat(40),driverSha256:'c'.repeat(64),codeSha256:'d'.repeat(64),dllSha256:f.m.dllSha256,budget:{http:260,select:100,sessions:1,stopped:false},...extra});assert.ok(listing.safeResult(line({}),f.m));for(const extra of [{archivoId:'5157'},{receipts:1},{newProfiles:1}])assert.equal(listing.safeResult(line(extra),f.m),null);
});

for(const scenario of [{attempt:true},{corrected:true},{failAt:'CorregirIndicesArchivo'},{failAt:'AvanzarLote'}])test('DOC132 indices: continuación detiene estado incompatible o fallo '+JSON.stringify(scenario),async()=>{
 const f=await existingIndicesFixture(scenario);assert.ok(f.error);assert.equal(f.result,undefined);assert.equal(f.actions.includes('ConsultarDiagnosticosImportacion'),false);if(scenario.attempt||scenario.corrected)assert.equal(f.actions.includes('CorregirIndicesArchivo'),false);if(scenario.failAt==='CorregirIndicesArchivo')assert.equal(f.actions.includes('AvanzarLote'),false);assert.ok(f.actions.filter(o=>o==='CorregirIndicesArchivo').length<=1);assert.ok(f.actions.filter(o=>o==='AvanzarLote').length<=1);
});

test('DOC132 indices: continuación exige autorización propia e IDs exactos antes de administrar',async()=>{
 const {m,p}=existingIndices();assert.equal(listing.validateWindow(m,p),m);assert.throws(()=>listing.validateWindow({...m,existing:{...m.existing,archivoId:'5157'}},p),/EXISTING_SCOPE_CHANGED/);
 await assert.rejects(listing.runWindow({manifest:m,profile:p,authorization:{...grant(),listingWindow:m.windowId,indicesWindow:m.windowId},factories:{admin:{call:()=>assert.fail('Unexpected administration')}}}),/EXISTING_AUTHORIZATION_REQUIRED/);
});

test('DOC132 indices: preflight de continuación requiere estado recibido y cero intentos de guardar',async()=>{
 const {m,p}=existingIndices();let stored=false,reads=0;
 const query=async(origin,sql,args)=>{reads++;assert.match(sql,/^SELECT /);if(sql.includes('Login_Usuario'))return [{actor:141,company:2,active:1,allowed:1}];if(sql.includes('DATABASE() AS db'))return [{db:'synthetic',host:'synthetic',port:'3306',instance:'1'}];if(sql.includes('information_schema.COLUMNS'))return [['547','NUMEROORDEN',40],['551','MODELO',60]].map(([ref,name,length])=>({id_detalle_gabinete:ref,CAMPO:name,DATA_TYPE:'varchar',CHARACTER_MAXIMUM_LENGTH:length,CHARACTER_SET_NAME:'latin1',IS_REQUIRED_BACKEND:'0',IS_NULLABLE:'YES',COLUMN_DEFAULT:null}));if(sql.includes('FROM expediente_archivo'))return [{total:1}];if(sql.includes('ra_integracion_lote l'))return [{estado:'EN_CURSO',plan_id:124,version_id:56,detencion_solicitada:0,raiz_estado:'EXPEDIENTE_CONFIRMADO',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null}];assert.deepEqual(args,['70']);return [{total:stored?1:0}];};
 await indicesWindow.qualify(query,m,p,'synthetic');assert.equal(reads,7);stored=true;reads=0;await assert.rejects(indicesWindow.qualify(query,m,p,'synthetic'),/EXISTING_ATTEMPT_REQUIRES_REVIEW/);assert.equal(reads,7);
});

test('DOC132 indices: CLI de continuación transmite concesión adicional sin producir recursos',async()=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc132-indices-cli-'));
 try{
  const f=await existingIndicesFixture();assert.ifError(f.error);const mFile=path.join(folder,'window.json'),pFile=path.join(folder,'profile.json');fs.writeFileSync(mFile,JSON.stringify(f.m));fs.writeFileSync(pFile,JSON.stringify(f.p));const args=['--profile',pFile,'--scenario','EXPEDIENTE','--listing-profile',mFile];await runner.main(['--check',...args],{requireInteractiveConsole:()=>assert.fail('Unexpected console')});let calls=0;
  await runner.main(args,{requireInteractiveConsole:()=>{},collectConfirmation:async(bag,k,label)=>{bag[k]='true';if(k==='effects')assert.match(label,/Cero perfiles\/publicaciones\/planes\/lotes\/expedientes\/PDF\/recepciones nuevos/);},collectValue:async(bag,k)=>{bag[k]='SYNTHETIC_SENTINEL';},runChild:async(exe,childArgs,cwd,env,options)=>{
   calls++;assert.equal(env.DOC111_AUTH_INDICES,'true');assert.equal(env.DOC111_AUTH_INDICES_EXISTING,'true');assert.equal(JSON.parse(env.DOC111_E2E_LISTING_PROFILE).existing.archivoId,'5156');const result={...f.result,head:'e'.repeat(40),driverSha256:'b'.repeat(64),codeSha256:'c'.repeat(64),dllSha256:f.m.dllSha256,budget:{http:260,select:100,sessions:1,stopped:false}};const output=options.redactOutput(['DOC111_LISTING_RESULT='+JSON.stringify(result),...['POSTFLIGHT','SOURCE_POSTFLIGHT'].map(kind=>'DOC111_LISTING_CONTROL='+JSON.stringify({windowId:f.m.windowId,kind,status:'COMPLETE'}))].join('\n'));assert.match(output,/DOC111_LISTING_RESULT/);return {code:0};
  }});assert.equal(calls,1);
 }finally{const resolved=path.resolve(folder);assert.equal(path.dirname(resolved).toLowerCase(),path.resolve(os.tmpdir()).toLowerCase());assert.ok(path.basename(resolved).startsWith('doc132-indices-cli-'));fs.rmSync(resolved,{recursive:true,force:true});}
});

async function storedSelectFixture({unconfirmed=false,badOriginal=false,missingHistory=false,businessChanged=false,writeGrant=false,badCheckpoint=false}={}){
 const {m,p}=existingIndices(),e=m.existing,source=indicesSource(),wanted=indicesWindow.derive(source,m),bytes=Buffer.from('%PDF-select-only'),actions=[];
 const stored={Estado:'CONFIRMADO',DocumentoId:'20001',InventarioId:'30001'},indices={Version:1,Valores:[{DestinoRef:'551',Valor:'MODELOPRUEBA',CapacidadHash:'c'.repeat(64)}]},name={ClaveOperacion:'INDICES_'+'f'.repeat(56),NombreOriginal:m.originalName,Nombre:{Version:1,Nombre:m.correctedName}};
 const correction={LoteId:e.loteId,ArchivoId:e.archivoId,RaizId:e.raizId,PlanId:e.planId,Contexto:{UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'},Indices:indices,VersionNombre:1,Nombre:name,SolicitudHash:'f'.repeat(64),Cambios:[{destinoRef:'551',valorAnteriorEsperado:"MODELO'PRUEBA",valorPropuesto:'MODELOPRUEBA'}]};
 const retained={original:{contenido_hash:require('node:crypto').createHash('sha256').update(bytes).digest('hex'),bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length)},correcciones:[{datos_doc:JSON.stringify(name)}],indicesCorrecciones:[{datos_doc:JSON.stringify(correction)}],indicesVinculos:[{intento_id:'180',version:1,datos_doc:JSON.stringify({Indices:indices})}]};if(badOriginal)retained.original.contenido_hash='0'.repeat(64);
 const view={lot:{plan_id:e.planId,estado:unconfirmed?'EN_CURSO':'COMPLETADO',detencion_solicitada:0,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'}),config_doc:JSON.stringify({PerfilId:e.perfilId,VersionId:e.versionId,Configuracion:wanted.configuration,Reglas:wanted.rules})},roots:[{raiz_id:e.raizId,intento_activo_id:null,identidad_expediente_doc:JSON.stringify({ExpedienteId:'710'})}],files:[{archivo_id:e.archivoId,raiz_id:e.raizId,estado_recepcion:'RECIBIDO',estado_efecto:'COMPLETADO',intento_activo_id:null,resultado_doc:JSON.stringify(stored)}],attempts:[{intento_id:'180',archivo_id:e.archivoId,fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'2026-12-04T11:55:33Z',evidencia_doc:JSON.stringify(stored)}]};let snapshots=0;
 const controls={snapshot:async()=>{actions.push('SNAPSHOT');const value=structuredClone(view);if(businessChanged&&snapshots++)value.lot.detencion_solicitada=1;return value;},snapshotIndices:async()=>{actions.push('INDICES');return structuredClone(retained);},verifyKnownDocument:async(v,root,ids,expected,technical,listingName)=>{actions.push('PHYSICAL_SELECT');assert.equal(root,e.raizId);assert.equal(ids.DocumentoId,'20001');assert.deepEqual(expected,p.expectations[0]);assert.equal(technical,m.correctedName);assert.equal(listingName,m.listingName);return {knownIdsVerified:true};}};
 const query=async(origin,sql,args)=>{actions.push('SELECT');assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/INSERT|DELETE|UPDATE|FOR UPDATE|;/);
  if(sql.includes('ra_integracion_diagnostico')){assert.deepEqual(args,['70','5156','141','2','7']);return missingHistory?[]:[{operacion_ref:'1'.repeat(32),fase:'OPERATIVA',certeza:'NO_INICIADO'},{operacion_ref:'2'.repeat(32),fase:'ALMACENAMIENTO',certeza:'CONFIRMADO'}];}
  const original=args[0]==='54',versionId=original?'54':'56',perfilId=original?'29':'35',configuration=original?source.Version.Configuracion:wanted.configuration,rules=original?source.Version.Reglas:wanted.rules;
  if(sql.includes('ra_integracion_perfil_version')){assert.deepEqual(args,[versionId,perfilId]);return [{version_id:versionId,perfil_id:perfilId,estado:'PUBLICADA',configuracion_doc:JSON.stringify(configuration)}];}
  assert.match(sql,/ra_integracion_perfil_regla/);assert.deepEqual(args,[versionId]);return rules.map(r=>({regla_doc:JSON.stringify(r)}));
 };
 let result,error;try{result=await indicesWindow.verifyStoredSelect({manifest:m,profile:p,bytes,sourceBlueprint:source,authorization:{environment:true,account:true,select:true,effects:writeGrant,discardable:false,indicesReadWindow:m.windowId,indicesReadResource:{loteId:e.loteId,archivoId:e.archivoId},indicesReadCheckpoint:{documentoId:badCheckpoint?'999':'20001',inventarioId:'30001',intentoId:'180'}},query,factories:{createSelectControls:()=>controls}});}catch(e){error=e;}return {result,error,actions};
}

test('DOC132 indices: verificación SELECT reutiliza control físico e identifica el documento sin sesión ni efectos',async()=>{
 const f=await storedSelectFixture();assert.ifError(f.error);assert.equal(f.result.newEffects,0);assert.equal(f.result.documentoId,'20001');assert.equal(f.result.inventarioId,'30001');for(const flag of ['checkpointVerified','singleWriter','jointCorrection','physicalIndicesVerified','originalMetadataPreserved','historyPersisted','publicationsVerified','businessUnchanged'])assert.equal(f.result[flag],true,flag);assert.equal(f.result.applicationSession,false);assert.equal(f.result.apiHistoryRead,false);assert.equal(f.result.reopen,false);assert.equal(f.actions.filter(a=>a==='PHYSICAL_SELECT').length,1);
});
test('DOC132 rendimiento: consulta existente reutiliza driver, conserva capacidad/historia y mide sólo una solicitud',async()=>{
 const {m,p}=existingIndices(),calls=[],authorization={...grant(),effects:false,discardable:false,listingWindow:m.windowId,indicesWindow:m.windowId,indicesCorrection:{issueKey:'DOC-132',windowId:m.windowId,loteId:'70',archivoId:'5156',write:false}};
 const state={original:{hash:'a'.repeat(64)},indicesCorrecciones:[{datos_doc:JSON.stringify({Indices:{Valores:[{DestinoRef:'551',CapacidadHash:'c'.repeat(64)}]}})}]},controls={snapshotIndices:async()=>{calls.push('SELECT');return structuredClone(state);}},response={loteId:'70',archivoId:'5156',elegible:false,versionIndices:1,versionNombre:1,revisionArchivo:10,revisionLote:12,nombreOriginal:m.originalName,nombreEfectivo:m.correctedName,campos:[{destinoRef:'551',tipo:'TEXTO',valorHistorico:"MODELO'PRUEBA",valorEfectivo:'MODELOPRUEBA',capacidadHash:'c'.repeat(64)}]};
 const driver={request:async(op,r)=>{calls.push(op);assert.equal(r.loteId,'70');assert.equal(r.archivoId,'5156');return structuredClone(response);}};let time=0;
 const result=await indicesWindow.measureStoredIndicesRead({manifest:m,profile:p,authorization,controls,driver,now:()=>time++*250});assert.equal(result.milliseconds,250);assert.equal(result.newEffects,0);assert.deepEqual(calls,['SELECT','ConsultarCorreccionIndices','SELECT']);
 calls.length=0;await assert.rejects(indicesWindow.measureStoredIndicesRead({manifest:m,profile:p,authorization:{...authorization,effects:true},controls,driver}),/READ_AUTHORIZATION_REQUIRED/);assert.equal(calls.length,0);
 calls.length=0;await assert.rejects(indicesWindow.measureStoredIndicesRead({manifest:m,profile:p,authorization,controls,driver:{request:async()=>{calls.push('REQUEST');throw Error('DOC111_PLANNED_TEST_FAILURE');}}}),/PLANNED_TEST_FAILURE/);assert.deepEqual(calls,['SELECT','REQUEST']);
 response.campos[0].capacidadHash='d'.repeat(64);await assert.rejects(indicesWindow.measureStoredIndicesRead({manifest:m,profile:p,authorization,controls,driver}),/CAPACITY_CHANGED/);
});
for(const scenario of [{unconfirmed:true},{badOriginal:true},{missingHistory:true},{businessChanged:true},{writeGrant:true},{badCheckpoint:true}])test('DOC132 indices: verificación SELECT rechaza '+JSON.stringify(scenario),async()=>{
 const f=await storedSelectFixture(scenario);assert.ok(f.error);assert.equal(f.result,undefined);if(scenario.writeGrant)assert.deepEqual(f.actions,[]);if(scenario.unconfirmed||scenario.badOriginal)assert.equal(f.actions.includes('PHYSICAL_SELECT'),false);
});

test('DOC132 índices E2E: permiso exacto de ventana y solicitud antes de HTTP/SELECT',async()=>{
 const request=indicesCommand(),authorization=indicesGrant(request);let reads=0;
 indicesProtocol.assertScope(authorization,request,true);
 for(const changed of [{...authorization,indicesWindow:'f'.repeat(32)},{...authorization,effects:false},{...authorization,indicesCorrection:{...authorization.indicesCorrection,archivoId:'999'}}]){
  await assert.rejects(listing.runIndicesCorrection({driver:{request:()=>assert.fail('unexpected HTTP')},controls:{snapshotIndices:()=>{reads++;}},request,authorization:changed}),/AUTHORIZATION_REQUIRED/);
 }
 assert.equal(reads,0);assert.throws(()=>indicesProtocol.assertScope(authorization,{...request,motivo:'Otra propuesta'},true),/WRITE_AUTHORIZATION_REQUIRED/);
 const driver=shared.createDriver({},profile(),grant());await assert.rejects(driver.request('CorregirIndicesArchivo',request),/INDICES_AUTHORIZATION_REQUIRED/);
});

test('DOC132 índices E2E: subrecorrido reutiliza driver y control SELECT sin almacenar',async()=>{
 const request=indicesCommand(),authorization=indicesGrant(request),calls=[];
 const result={claveOperacion:request.claveOperacion,archivoId:request.archivoId,versionIndices:1,versionNombre:1,revisionArchivo:3,revisionLote:4};
 let snapshot={original:{hash:'a'.repeat(64),bytes:'100',nombre:"225-original'.pdf"},detencion:false,correcciones:[],intentos:[],indicesCorrecciones:[],indicesVinculos:[]};
 const driver={request:async(op,payload)=>{calls.push(op);if(op==='CorregirIndicesArchivo'){snapshot.correcciones.push({version:1});snapshot.indicesCorrecciones.push({datos_doc:JSON.stringify({ClaveOperacion:request.claveOperacion,Indices:{Version:1,Valores:[{DestinoRef:'551',Valor:'MODELO',CapacidadHash:'c'.repeat(64)}]}})});return result;}assert.equal(op,'ConsultarCorreccionIndices');return {loteId:request.loteId,archivoId:request.archivoId,elegible:true,campos:[],versionIndices:1,versionNombre:1,revisionArchivo:3,revisionLote:4,resultadoOperacion:result};}};
 const controls={snapshotIndices:async(l,a)=>{calls.push('SELECT');assert.equal(l,request.loteId);assert.equal(a,request.archivoId);return structuredClone(snapshot);}};
 assert.deepEqual(await listing.runIndicesCorrection({driver,controls,request,authorization}),{status:'PASS',corrections:1,documentWrites:0,resumeRequests:0});
 assert.deepEqual(calls,['SELECT','CorregirIndicesArchivo','ConsultarCorreccionIndices','SELECT']);
});

test('DOC132 índices E2E: primer fallo de corrección detiene sin retry ni almacenamiento',async()=>{
 const request=indicesCommand(),calls=[];
 await assert.rejects(listing.runIndicesCorrection({request,authorization:indicesGrant(request),driver:{request:async op=>{calls.push(op);throw Error('EXPECTED_FAULT');}},controls:{snapshotIndices:async()=>{calls.push('SELECT');return {};}}}),/EXPECTED_FAULT/);
 assert.deepEqual(calls,['SELECT','CorregirIndicesArchivo']);
});

test('DOC132 índices E2E: driver real conserva transporte previo y maxRetries cero',async()=>{
 const command=indicesCommand(),authorization=indicesGrant(command),calls=[];
 const result={claveOperacion:command.claveOperacion,archivoId:command.archivoId,versionIndices:1,versionNombre:1,revisionArchivo:3,revisionLote:4};
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-csrf'})},context:{request:{post:async(url,request)=>{calls.push({url,request});return {status:()=>200,json:async()=>({ok:true,codigo:'OK',datos:result})};}}}};
 const driver=shared.createDriver(auth,{baseUrl:'https://test.invalid/app/'},authorization);await driver.refreshToken();
 assert.deepEqual(await driver.request('CorregirIndicesArchivo',command),result);assert.equal(calls.length,1);assert.equal(calls[0].request.maxRetries,0);assert.equal(calls[0].request.maxRedirects,0);assert.deepEqual(calls[0].request.data.solicitud,command);
});
test('DOC132 selector diagnostico exige productor nuevo y permiso exacto antes de efectos',async()=>{
 assert.equal(runner.parseArgs(['--profile','fixture','--scenario','EXPEDIENTE','--listing-profile','window','--listing-diagnostic'])['listing-diagnostic'],true);
 assert.throws(()=>runner.parseArgs(['--profile','fixture','--scenario','EXPEDIENTE','--listing-diagnostic']));
 await assert.rejects(listing.runDiagnosticWindow({profile:profile(),manifest:window(),authorization:grant(),factories:{runListingWindow:()=>assert.fail('unauthorized effects')}}),/AUTHORIZATION_REQUIRED/);
});
test('DOC132 composicion diagnostica une rechazo, almacenamiento e historia en solo lectura',async()=>{
 const events=[],observations=[],m=window(),p=profile(),authorization={...grant(),diagnosticFaultWindow:m.windowId};
 const result=await listing.runDiagnosticWindow({auth:{},profile:p,bytes:Buffer.from('fixture'),manifest:m,authorization,query:()=>{},factories:{
  createDriver:(a,profile,grant,options)=>{events.push(options.readOnly?'reader':'writer');assert.equal(grant.effects,!options.readOnly);return {refreshToken:async()=>{},request:async()=>{options.onObservation({operation:'AvanzarLote',ok:true,persistence:'REGISTRADO',operationId:'c'.repeat(32)});}};},
  proveExpectedStaleCorrection:async args=>{observations.push(args.observations);return {operationId:'b'.repeat(32),loteId:'69',archivoId:'4135'};},
  runListingWindow:async args=>{events.push('produce');await args.factories.beforeCorrection({driver:{},controls:{},correction:{},grant:authorization});await args.factories.createDriver({},p,authorization).request();return {loteId:'69',archivoId:'4135',versionId:'55',status:'PASS'};},
  runReadWindow:async args=>{events.push('read');assert.equal(args.manifest.rechazoOperacionId,'b'.repeat(32));assert.equal(args.manifest.confirmacionOperacionId,'c'.repeat(32));assert.equal(args.manifest.expectedCause,'CONFLICTO_REVISION');assert.equal(args.manifest.producerWindowId,m.windowId);assert.notEqual(args.manifest.windowId,m.windowId);assert.equal(args.profile.versionId,'55');return {historyRead:true,reopenUnchanged:true,cursorVerified:true,businessUnchanged:true,expectedCauseVerified:true};}
 }});
 assert.deepEqual(events,['produce','writer','reader','read']);assert.equal(observations.length,1);assert.equal(result.diagnosticRejected,true);assert.equal(result.expectedCauseVerified,true);
});
test('DOC132 composicion diagnostica detiene primer fallo sin lector ni retry',async()=>{
 let calls=0;await assert.rejects(listing.runDiagnosticWindow({profile:profile(),manifest:window(),authorization:{...grant(),diagnosticFaultWindow:window().windowId},factories:{runListingWindow:async()=>{calls++;throw Error('DOC111_EXPECTED_STOP');},createDriver:()=>assert.fail('unexpected reader')}}),/DOC111_EXPECTED_STOP/);assert.equal(calls,1);
});
test('DOC132 presupuesto diagnostico se limita a160 SELECT y rechaza ampliacion',async()=>{
 const {createBudget}=require('../tools/e2e/tests/support/doc131-egresos.cjs');let calls=0;
 const b=createBudget({},async()=>{calls++;return [];},{maximumSessions:1,maximumSelect:160});
 try{for(let i=0;i<160;i++)await b.query('RA','SELECT 1',[]);await assert.rejects(b.query('RA','SELECT 1',[]),/LIMIT_SELECT/);assert.equal(calls,160);assert.equal(b.snapshot().stopped,true);}finally{b.dispose();}
 assert.throws(()=>createBudget({},()=>{}, {maximumSelect:181}),/SELECT_LIMIT_INVALID/);
});
function storageContinuation(){const {m,p,a}=continuation();m.version=3;Object.assign(m.existing,{planId:'120',loteId:'67',archivoId:'4133',raizId:'90'});return {m,p,a};}
function storageQuery(attempt=false){const base=continuationQuery();return async(origin,sql,args)=>{
 if(sql.includes('FROM expediente_archivo'))return [{total:'1'}];
 if(sql.includes('FROM ra_integracion_lote'))return [{estado:'EN_CURSO',plan_id:'120',version_id:'53',raiz_estado:'EXPEDIENTE_CONFIRMADO',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null}];
 if(sql.includes('FROM ra_integracion_intento'))return [{total:attempt?'1':'0'}];
 if(sql.includes('FROM ra_integracion_evento'))return [{detalle_doc:JSON.stringify({PlanId:'120',LoteId:'67',RaizId:'90',ArchivoId:'4133',Valor:'79-CLIENTE'})}];
 return base(origin,sql,args);
};}
function storageFixture(){
 const {m,p,a}=storageContinuation(),bytes=Buffer.from('fixture'),events=[],ops=[],adminOps=[];let stored=false,storageError=false;
 const expected=p.expectations[0],view={lot:{plan_id:'120',estado:'EN_CURSO',revision:7,detencion_solicitada:0,contexto_doc:{UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'},config_doc:{PerfilId:'33',VersionId:'53',Configuracion:{NombreListadoDocumental:listing.NAME,ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE'}}},roots:[{raiz_id:'90',estado:'EXPEDIENTE_CONFIRMADO',intento_activo_id:null,identidad_expediente_doc:{ExpedienteId:'706',RelacionNivelId:'810',NivelRef:'7',OrigenLogico:'RA'}}],files:[{archivo_id:'4133',raiz_id:'90',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null,revision:4,valores_efectivos_doc:[{DestinoTipo:'TIPOLOGIA',Valor:expected.tipologiaId,Diferido:false},{DestinoTipo:'INDICE_GABINETE',DestinoRef:'14',TipoValor:'TEXTO',Valor:'706',Diferido:false}]}],attempts:[]};
 const retained={original:{contenido_hash:require('node:crypto').createHash('sha256').update(bytes).digest('hex'),bytes_previstos:bytes.length,bytes_recibidos:bytes.length},detencion:0,correcciones:[{datos_doc:{LoteId:'67',RaizId:'90',ArchivoId:'4133',UsuarioRef:'141',AmbitoRef:'2',NombreOriginal:m.originalName,Nombre:{Version:1,Nombre:m.correctedName,CamposNombre:[]}}}]};
 const snapshot=()=>{const v=structuredClone(view);if(stored){v.lot.revision++;v.attempts.push({fase:'ALMACENAR',archivo_id:'4133',intento_id:'151',estado:'CONFIRMADO'});}return v;};
 const controls={snapshot:async()=>snapshot(),snapshotNombre:async()=>structuredClone(retained),assertNoDocuments:async()=>assert.equal(stored,false),verifyKnownDocument:async(v,root,result,wanted,technical,title)=>{assert.equal(root,'90');assert.equal(result.DocumentoId,'19273');assert.equal(wanted.indices[0].valor,'706');assert.equal(technical,m.correctedName);assert.equal(title,m.listingName);}};
 const driver={refreshToken:async()=>{},reopen:async lot=>{assert.equal(lot,'67');ops.push('reopen');},request:async(op,r)=>{ops.push(op);if(op==='ConsultarCorreccionNombre')return {elegible:true,nombreOriginal:m.originalName,nombreEfectivo:m.correctedName,versionCorreccion:1,revisionArchivo:4,revisionLote:7};if(op==='AvanzarLote'){assert.equal(r.loteId,'67');assert.equal(r.recursoId,'4133');assert.equal(r.fase,'ALMACENAR');if(storageError)throw Error('DOC111_OPERATION_NOT_CONFIRMED');stored=true;return {loteId:'67',archivoId:'4133',estado:'CONFIRMADO',documentoId:'19273',inventarioId:'26403'};}if(op==='ReconciliarRecurso')return {resuelta:true,repeticion:true,estado:'CONFIRMADO',documentoId:'19273',inventarioId:'26403'};if(op==='ConsultarLote')return {};assert.fail('unexpected mutation');}};
 const args={auth:{},profile:p,bytes,manifest:m,authorization:a,query:storageQuery(),onControl:c=>events.push(c),factories:{admin:{call:async op=>{adminOps.push(op);assert.equal(op,'ObtenerPerfil');return source();}},createSelectControls:()=>controls,createPlanControls:()=>({snapshot:async()=>({plans:'3',lots:'1',roots:'42',documents:stored?'3226':'3225'})}),createDriver:()=>driver}};
 return {m,p,args,view,ops,events,adminOps,setStorageError:()=>{storageError=true;}};
}
test('DOC132 archivo existente exige IDs y cero intentos previos antes del login',async()=>{
 const {m,p}=storageContinuation();assert.equal(listing.validateWindow(m,p).version,3);await listing.qualify(storageQuery(),m,p,'synthetic');await assert.rejects(listing.qualify(storageQuery(true),m,p,'synthetic'),/EXISTING_ATTEMPT_REQUIRES_REVIEW/);
 await assert.rejects(listing.runWindow({...storageFixture().args,manifest:m}),/CONTINUATION_PREFLIGHT_REQUIRED/);
 for(const change of [v=>delete v.existing.archivoId,v=>v.existing.raizId='0',v=>v.existing.extra=true]){const bad=structuredClone(m);change(bad);assert.throws(()=>listing.validateWindow(bad,p));}
});
test('DOC132 snapshot SQL compartido proyecta el plan que valida la continuación',async()=>{
 const lot={lote_id:'67',plan_id:'120',config_doc:'{}',contexto_doc:'{}',estado:'EN_CURSO',revision:7,detencion_solicitada:0,total_raices:1,total_archivos:1,total_bytes:677};
 const controls=shared.createSelectControls(async(origin,sql,args)=>{
  assert.match(sql,/^SELECT /);assert.deepEqual(args,['67']);
  if(sql.includes('FROM ra_integracion_lote')){const columns=sql.match(/^SELECT (.+) FROM /)[1].split(',');return [Object.fromEntries(columns.map(k=>{assert.ok(Object.hasOwn(lot,k),'fixture has no column '+k);return [k,lot[k]];}))];}
  return [];
 });
 const view=await controls.snapshot('67');assert.equal(view.lot.plan_id,'120');
});
test('DOC132 almacena archivo existente una vez, recupera acuse y conserva recursos/corrección',async()=>{
 const f=storageFixture();await listing.qualify(f.args.query,f.m,f.p,'synthetic');const result=await listing.runWindow(f.args);
 assert.deepEqual(f.ops,['ConsultarCorreccionNombre','AvanzarLote','ReconciliarRecurso','reopen','ConsultarLote']);assert.equal(f.adminOps.length,2);assert.equal(result.documents,1);for(const k of ['plans','lots','roots','receipts','corrections','newProfiles','newPlans'])assert.equal(result[k],0);
 assert.equal(result.singleWriter,true);assert.equal(result.recovery,true);assert.deepEqual(f.events.filter(c=>c.kind.endsWith('POSTFLIGHT')).map(c=>c.status),['COMPLETE','COMPLETE']);
 const line=v=>'DOC111_LISTING_RESULT='+JSON.stringify({...result,head:'e'.repeat(40),codeSha256:'c'.repeat(64),driverSha256:'f'.repeat(64),dllSha256:f.m.dllSha256,...v});
 assert.equal(listing.safeResult(line({}),f.m).archivoId,'4133');for(const delta of [{documents:2},{corrections:1},{loteId:'65'},{recovery:false}])assert.equal(listing.safeResult(line(delta),f.m),null);
 await assert.rejects(listing.runWindow(f.args),/CONTINUATION_PREFLIGHT_REQUIRED/);
});
test('DOC132 carrera posterior al preflight rechaza un intento existente sin almacenar',async()=>{
 const f=storageFixture();await listing.qualify(f.args.query,f.m,f.p,'synthetic');f.view.attempts.push({fase:'ALMACENAR',estado:'RECHAZADO'});
 await assert.rejects(listing.runWindow(f.args),/EXISTING_ATTEMPT_REQUIRES_REVIEW/);assert.equal(f.ops.length,0);
});
test('DOC132 fallo del almacenamiento existente detiene sin retry ni reconciliación automática',async()=>{
 const f=storageFixture();f.setStorageError();await listing.qualify(f.args.query,f.m,f.p,'synthetic');await assert.rejects(listing.runWindow(f.args),/DOC111_OPERATION_NOT_CONFIRMED/);
 assert.deepEqual(f.ops,['ConsultarCorreccionNombre','AvanzarLote']);assert.deepEqual(f.events.filter(c=>c.kind.endsWith('POSTFLIGHT')).map(c=>c.status),['COMPLETE','COMPLETE']);
});
function storedReadFixture(){
 const f=storageFixture();f.m.version=4;f.view.lot.estado='COMPLETADO';f.view.roots[0].estado='COMPLETADO';
 const result={Estado:'CONFIRMADO',DocumentoId:'19273',InventarioId:'26403'};f.view.files[0].estado_efecto='COMPLETADO';f.view.files[0].resultado_doc=result;f.view.attempts.push({fase:'ALMACENAR',archivo_id:'4133',intento_id:'151',estado:'CONFIRMADO',evidencia_doc:result});
 const base=f.args.query;f.args.query=async(origin,sql,args)=>{
  if(sql.includes('FROM ra_integracion_lote'))return [{estado:'COMPLETADO',plan_id:'120',version_id:'53',raiz_estado:'COMPLETADO',estado_recepcion:'RECIBIDO',estado_efecto:'COMPLETADO',intento_activo_id:null}];
  if(sql.includes("fase='ALMACENAR' AND estado='CONFIRMADO'"))return [{total:'1'}];return base(origin,sql,args);
 };
 const create=f.args.factories.createDriver;f.args.factories.createDriver=(auth,p,authorization,options)=>{assert.equal(authorization.effects,false);assert.equal(authorization.discardable,false);assert.equal(options.readOnly,true);return create();};return f;
}
test('DOC132 lectura de documento almacenado usa modo readOnly y no almacena ni reconcilia',async()=>{
 const f=storedReadFixture();assert.equal(listing.validateWindow(f.m,f.p).version,4);await listing.qualify(f.args.query,f.m,f.p,'synthetic');const result=await listing.runWindow(f.args);
 assert.deepEqual(f.ops,['reopen','ConsultarLote']);assert.equal(result.documents,0);assert.equal(result.verifiedDocuments,1);assert.equal(result.readOnly,true);assert.equal(result.recovery,false);assert.equal(result.lostAck,false);assert.equal(result.documentoId,'19273');
 const line=v=>'DOC111_LISTING_RESULT='+JSON.stringify({...result,head:'e'.repeat(40),codeSha256:'c'.repeat(64),driverSha256:'f'.repeat(64),dllSha256:f.m.dllSha256,...v});assert.ok(listing.safeResult(line({}),f.m));for(const v of [{documents:1},{readOnly:false},{recovery:true},{verifiedDocuments:0}])assert.equal(listing.safeResult(line(v),f.m),null);
});
test('DOC132 lectura rechaza checkpoint ajeno sin comandos de negocio',async()=>{
 const f=storedReadFixture();await listing.qualify(f.args.query,f.m,f.p,'synthetic');f.view.files[0].resultado_doc={Estado:'CONFIRMADO',DocumentoId:'999',InventarioId:'26403'};await assert.rejects(listing.runWindow(f.args),/CHECKPOINT_NOT_CONFIRMED/);assert.deepEqual(f.ops,[]);
});
function continuation(){const m={...window(),version:2,windowId:'b'.repeat(32),existing:{producerWindowId:'a'.repeat(32),perfilId:'33',versionId:'53',planId:'118'}},p={...profile(),versionId:'53'},a={...grant(),listingWindow:m.windowId,nameWindow:m.windowId};return {m,p,a};}
function continuationQuery(expired=false,lot=false){return async(origin,sql,args)=>{assert.match(sql,/^SELECT /);if(sql.includes('Login_Usuario'))return [{actor:'141',company:'2',active:'1',allowed:'1'}];if(sql.includes('DATABASE() AS db'))return [{db:'synthetic',host:'synthetic',port:'3306',instance:'1'}];if(sql.includes('information_schema'))return [{ENGINE:'InnoDB',TABLE_TYPE:'BASE TABLE',DATA_TYPE:'varchar',CHARACTER_MAXIMUM_LENGTH:160,CHARACTER_SET_NAME:'utf8'}];if(sql.includes('HEX(plan_hash)')){assert.deepEqual(args,['118','141','2','7','53']);return [{estado:'REVISABLE',plan_hash:'c'.repeat(64),expira_utc:expired?'2000-01-01T00:00:00Z':'2099-01-01T00:00:00Z'}];}if(sql.includes('FROM ra_integracion_lote'))return [{total:lot?'1':'0'}];if(sql.includes('FROM expediente_archivo'))return [{total:'0'}];assert.fail('unexpected SELECT');};}
function source(){return {PerfilId:'26',AmbitoRef:'2',Activo:true,Version:{VersionId:'40',Estado:'PUBLICADA',Configuracion:{GabineteId:10,ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE',NombreListadoDocumental:null},Reglas:[
 {DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'CODIGO',FuenteTipo:'CARPETA',Extraccion:'SEGMENTO',Separador:'-',Posicion:0},
 {DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'NOMBRE',FuenteTipo:'CARPETA',Extraccion:'COMPLETO'},
 {DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'FECHA_INICIAL',FuenteTipo:'CARPETA',Extraccion:'SEGMENTO',Separador:'-',Posicion:1,FormatoFecha:'yyyyMMdd'},
 {DestinoTipo:'TIPOLOGIA',DestinoRef:'TIPO_DOCUMENTAL',FuenteTipo:'ARCHIVO',Extraccion:'SEGMENTO',Separador:'-',Posicion:1,QuitarExtension:true},
 {DestinoTipo:'INDICE_GABINETE',DestinoRef:'14',FuenteTipo:'EXPEDIENTE',PropiedadExpediente:'ID',EtapaResolucion:'TRAS_EXPEDIENTE'}]}};}
test('DOC132 selector valida ventana propia y no mezcla modos/ventanas previas',()=>{
 assert.equal(listing.validateWindow(window(),profile()).issueKey,'DOC-132');assert.ok(runner.parseArgs(['--profile','p.json','--scenario','EXPEDIENTE','--listing-profile','w.json'])['listing-profile']);
 for(const flag of ['--name-profile','--egresos-profile','--diagnostic-profile','--partial-profile','--resume-lot'])assert.throws(()=>runner.parseArgs(['--profile','p.json','--scenario','EXPEDIENTE','--listing-profile','w.json',flag,'other']),/DOC111_/);
 for(const change of [m=>m.actorRef='1',m=>m.issueKey='DOC-131',m=>m.listingName='OTHER',m=>m.extra=true,m=>m.sourceVersionId='45']){const m=window();change(m);assert.throws(()=>listing.validateWindow(m,profile()),/DOC111_LISTING_/);}
});
test('DOC132 fuente y reglas deben coincidir antes de crear perfil',()=>{assert.equal(listing.validateSource(source(),window()).PerfilId,'26');for(const change of [s=>s.Version.Configuracion.GabineteId=11,s=>s.Version.Reglas[3].Posicion=0,s=>s.Version.Reglas.pop()]){const s=source();change(s);assert.throws(()=>listing.validateSource(s,window()));}});
test('DOC132 continuación exige IDs vinculados y ausencia de cualquier lote del perfil',async()=>{
 const {m,p}=continuation();assert.equal(listing.validateWindow(m,p).version,2);await listing.qualify(continuationQuery(),m,p,'synthetic');await assert.rejects(listing.qualify(continuationQuery(false,true),m,p,'synthetic'),/EXISTING_LOT_REQUIRES_REVIEW/);
 await assert.rejects(listing.runWindow({auth:{},profile:p,bytes:Buffer.from('fixture'),manifest:m,authorization:{...grant(),listingWindow:m.windowId},query:continuationQuery(),factories:{admin:{call:async op=>{assert.equal(op,'ObtenerPerfil');return source();}}}}),/CONTINUATION_PREFLIGHT_REQUIRED/);
 for(const change of [v=>v.existing.perfilId='26',v=>v.existing.versionId='40',v=>v.existing.producerWindowId=v.windowId,v=>v.existing.extra=true]){const bad=structuredClone(m);change(bad);assert.throws(()=>listing.validateWindow(bad,p));}
});
test('DOC132 versión2 reutiliza orquestador individual sin activar carrera DOC130',async()=>{
 const {m,p,a}=continuation();await assert.rejects(require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs').runSingleFileWindow({auth:{},profile:p,bytes:Buffer.from('fixture'),manifest:m,authorization:a,query:async()=>{},factories:{createSelectControls:()=>({}),createPlanControls:()=>({snapshot:async()=>{throw Error('STOP_AT_BASELINE');}}),createDriver:()=>({refreshToken:async()=>{}})}}),/STOP_AT_BASELINE/);
});
for(const expired of [false,true])test('DOC132 continuación '+(expired?'renueva solo plan vencido':'reutiliza plan vigente')+' sin crear/publicar otro perfil',async()=>{
 const {m,p,a}=continuation(),adminOps=[],httpOps=[];await listing.qualify(continuationQuery(expired),m,p,'synthetic');
 const original=source(),configuration={...original.Version.Configuracion,NombreVisible:'DOC132 listado aaaaaaaaaaaa',NombreListadoDocumental:listing.NAME};
 const published={PerfilId:'33',AmbitoRef:'2',Activo:true,Revision:3,Version:{PerfilId:'33',VersionId:'53',Revision:3,Estado:'PUBLICADA',Configuracion:configuration,Reglas:original.Version.Reglas.map(r=>({...r,ReglaId:null}))}};
 const plan={planId:'118',revision:1,planHash:'c'.repeat(64),expiraUtc:'2099-01-01T00:00:00Z',snapshot:{PerfilId:'33',VersionId:'53',Configuracion:configuration,Reglas:[...published.Version.Reglas].reverse()},resultado:{Elementos:[{Ambito:'ARCHIVO',ArchivoIdCliente:'a1',NombreListadoDocumental:m.listingName}]}};
 const view={lot:{revision:5},roots:[{raiz_id:'89',identidad_expediente_doc:JSON.stringify({ExpedienteId:'705'})}],attempts:[{archivo_id:'4132',intento_id:'150',fase:'ALMACENAR',estado:'CONFIRMADO'}]};
 const admin={call:async(op,r)=>{adminOps.push(op);assert.equal(op,'ObtenerPerfil');return structuredClone(r.perfilId==='26'?original:published);}};
 const d=()=>({refreshToken:async()=>{},reopen:async()=>{},request:async(op,r)=>{httpOps.push(op);if(op==='PrepararPlan')return {...structuredClone(plan),planId:'119'};if(op==='AvanzarLote')return {estado:'CONFIRMADO'};if(op==='ReconciliarRecurso')return {resuelta:true,repeticion:true,estado:'CONFIRMADO',documentoId:'19272',inventarioId:'26402'};return {};}});
 const r=await listing.runWindow({auth:{},profile:p,bytes:Buffer.from('fixture'),manifest:m,authorization:a,query:continuationQuery(expired),factories:{admin,createDriver:d,createSelectControls:()=>({snapshot:async()=>structuredClone(view)}),createPlanControls:()=>({readExisting:async(id,hash)=>{assert.equal(id,'118');assert.equal(hash,'c'.repeat(64));return structuredClone(plan);},verifyPlan:async()=>({verified:true})}),runSingleFileWindow:async args=>{const driver=args.factories.createDriver({},args.profile,args.authorization),result=await driver.request('PrepararPlan',{});assert.equal(result.planId,expired?'119':'118');assert.equal(args.factories.expectedNewPlans(),expired?1:0);await driver.request('AvanzarLote',{loteId:'66',recursoId:'4132',fase:'ALMACENAR'});return {status:'PASS',windowId:m.windowId,loteId:'66',archivoId:'4132',roots:1,documents:1,corrections:1,storageByIds:true,originalPreserved:true};}}});
 assert.equal(r.newProfiles,0);assert.equal(r.existingProfileReused,true);assert.equal(r.existingPlanUsed,!expired);assert.equal(r.newPlans,expired?1:0);assert.equal(httpOps.filter(o=>o==='PrepararPlan').length,expired?1:0);assert.equal(httpOps.filter(o=>o==='AvanzarLote').length,1);assert.deepEqual(adminOps,['ObtenerPerfil','ObtenerPerfil','ObtenerPerfil']);
});
test('DOC132 preflight usa SELECT y rechaza capacidad incompatible sin mutaciones',async()=>{
 let reads=0,broken=false;const query=async(o,sql,args)=>{reads++;assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/FOR UPDATE|INSERT|UPDATE |DELETE/);if(sql.includes('Login_Usuario'))return[{actor:141,company:2,active:1,allowed:1}];if(sql.includes('DATABASE() AS db'))return broken?[{}]:[{db:'synthetic',host:'synthetic',port:'3306',instance:'1'}];if(sql.includes('information_schema'))return[{ENGINE:'MyISAM',TABLE_TYPE:'BASE TABLE',DATA_TYPE:'varchar',CHARACTER_MAXIMUM_LENGTH:160,CHARACTER_SET_NAME:'utf8'}];assert.fail('unexpected query');};
 await assert.rejects(listing.qualify(query,window(),profile(),'synthetic'),/CAPACITY_NOT_AVAILABLE/);assert.equal(reads,4);
 broken=true;reads=0;await assert.rejects(listing.qualify(query,window(),profile(),'synthetic'),/ORIGIN_NOT_PROVEN/);assert.equal(reads,3);
});
test('DOC132 controles de salida descartan datos privados y nunca convierten resultado parcial en PASS',()=>{
 const marker=listing.safeMarker('DOC111_LISTING_REFERENCE='+JSON.stringify({windowId:window().windowId,loteId:'66',password:'PRIVATE'}),window());assert.deepEqual(marker.value,{windowId:window().windowId,loteId:'66'});assert.doesNotMatch(JSON.stringify(marker),/PRIVATE|password/);
 assert.equal(listing.safeResult('DOC111_LISTING_RESULT='+JSON.stringify({status:'PASS',windowId:window().windowId}),window()),null);
 assert.equal(listing.safeMarker('DOC111_LISTING_BUDGET='+JSON.stringify({windowId:window().windowId,http:601,select:1,sessions:1,stopped:true}),window()),null);
 assert.equal(listing.failureCode(Error('DOC114_STORED_RESULT_CHANGED')),'DOC111_LISTING_STORED_RESULT_CHANGED');
 assert.equal(listing.failureCode(Error('PRIVATE_SENTINEL')),'DOC111_LISTING_UNEXPECTED_ERROR');
 const counts={plans:'1',lots:'0',roots:'0',documents:'0',private:'PRIVATE_SENTINEL'};const safe=listing.safeMarker('DOC111_LISTING_COUNTS='+JSON.stringify({windowId:window().windowId,baseline:counts,after:counts}),window());assert.equal(safe.value.after.plans,'1');assert.doesNotMatch(JSON.stringify(safe),/PRIVATE_SENTINEL/);
});
test('DOC132 concede correccion solo a su ventana y reutiliza transporte sin retry',async()=>{
 const requests=[],auth={page:{locator:()=>({getAttribute:async()=>'synthetic'})},context:{request:{post:async(url,r)=>{requests.push(r);return {status:()=>200,json:async()=>({ok:true,datos:{claveOperacion:'correction',nombre:'corrected.pdf',versionCorreccion:1,revisionArchivo:2,revisionLote:2}})};}}}};
 const a=grant();a.nameCorrection={issueKey:'DOC-132',windowId:window().windowId,loteId:'66',archivoId:'4132',write:true,names:['corrected.pdf']};const d=shared.createDriver(auth,profile(),a);await d.refreshToken();
 const input={loteId:'66',archivoId:'4132',revisionArchivoEsperada:1,revisionLoteEsperada:1,versionCorreccionEsperada:0,claveOperacion:'correction',nombrePropuesto:'corrected.pdf',motivo:'fixture'};await d.request('CorregirNombreArchivo',input);assert.equal(requests.length,1);assert.equal(requests[0].maxRetries,0);assert.equal(requests[0].timeout,90000);
 a.listingWindow='b'.repeat(32);await assert.rejects(d.request('CorregirNombreArchivo',input),/NAME_AUTHORIZATION_REQUIRED/);assert.equal(requests.length,1);
});
test('DOC132 orquesta una publicación, retiene acuse, reconcilia y reabre sin segundo almacenamiento',async()=>{
 for(const withDiagnostic of [false,true]){
 let hookCalls=0;const diagnosticHook=withDiagnostic?async()=>{hookCalls++;}:undefined,authorization={...grant(),...(withDiagnostic?{diagnosticFaultWindow:window().windowId}:{})};
 const actions=[],adminCalls=[],original=source(),controlsEvents=[],view={lot:{revision:8},roots:[{raiz_id:'89',identidad_expediente_doc:JSON.stringify({ExpedienteId:'705'})}],attempts:[{archivo_id:'4132',intento_id:'150',fase:'ALMACENAR',estado:'CONFIRMADO'}]};let p,storage=0,physical=0;
 const admin={call:async(op,r)=>{adminCalls.push(op);if(op==='ObtenerPerfil')return structuredClone(original);if(op==='ListarPerfiles')return {Total:0,Elementos:[]};if(op==='CrearPerfil'){p={PerfilId:'33',AmbitoRef:'2',Activo:false,Revision:1,Version:{PerfilId:'33',VersionId:'50',Revision:1,Estado:'BORRADOR'}};return structuredClone(p);}if(op==='GuardarBorrador'){p.Version.Configuracion=r.configuracion;p.Version.Reglas=r.reglas;p.Version.Revision++;}if(op==='PublicarVersion'){p.Version.Estado='PUBLICADA';p.Revision++;}if(op==='CambiarDisponibilidad'){p.Activo=true;p.Revision++;}return structuredClone(p);}};
 const baseControls={snapshot:async()=>structuredClone(view),verifyKnownDocument:async(v,r,s,e,t,n)=>{physical++;assert.equal(e.indices[0].valor,'705');assert.equal(t,window().correctedName);assert.equal(n,window().listingName);return {knownIdsVerified:true};}};
 const createDriver=()=>({refreshToken:async()=>{},reopen:async()=>actions.push('reopen'),request:async(op,r)=>{actions.push(op);if(op==='AvanzarLote'){storage++;return {estado:'CONFIRMADO'};}if(op==='ReconciliarRecurso')return {resuelta:true,repeticion:true,estado:'CONFIRMADO',documentoId:'19272',inventarioId:'26402'};return {};}});
 const result=await listing.runWindow({auth:{},profile:profile(),bytes:Buffer.from('%PDF-fixture'),manifest:window(),authorization,query:async()=>assert.fail('unexpected SQL'),onControl:c=>controlsEvents.push(c),factories:{admin,createDriver,beforeCorrection:diagnosticHook,createSelectControls:()=>baseControls,createPlanControls:()=>({verifyPlan:async()=>({verified:true})}),runSingleFileWindow:async args=>{
  if(withDiagnostic){assert.equal(args.beforeCorrection,diagnosticHook);await args.beforeCorrection();}
  assert.equal(args.profile.versionId,'50');const pc=args.factories.createPlanControls();await pc.verifyPlan({resultado:{Elementos:[{Ambito:'ARCHIVO',ArchivoIdCliente:'a1',NombreListadoDocumental:window().listingName}]},snapshot:{Configuracion:{NombreListadoDocumental:listing.NAME}}},{});
  const d=args.factories.createDriver({},args.profile,args.authorization);await d.request('AvanzarLote',{loteId:'66',recursoId:'4132',fase:'ALMACENAR'});
  await args.factories.createSelectControls().verifyKnownDocument(view,'89',{},args.profile.expectations[0],window().correctedName,window().listingName);args.onControl({kind:'POSTFLIGHT',status:'COMPLETE'});
  return {status:'PASS',windowId:window().windowId,loteId:'66',archivoId:'4132',roots:1,documents:1,corrections:1,storageByIds:true,originalPreserved:true};
 }}});
 assert.equal(storage,1);assert.equal(physical,1);assert.equal(result.recovery,true);assert.equal(result.lostAck,true);assert.equal(result.sourceProfilePreserved,true);assert.deepEqual(actions,['AvanzarLote','ReconciliarRecurso','reopen','ConsultarLote']);assert.equal(adminCalls.filter(o=>o==='CrearPerfil').length,1);assert.deepEqual(controlsEvents.map(c=>c.status),['COMPLETE','COMPLETE']);
 assert.equal(hookCalls,withDiagnostic?1:0);
 }
});
