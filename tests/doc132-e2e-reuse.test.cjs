'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const listing=require('../tools/e2e/tests/support/doc132-nombre-listado.cjs'),runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
const window=()=>({version:1,issueKey:'DOC-132',windowId:'a'.repeat(32),actorRef:'141',ambitoRef:'2',dllSha256:'d'.repeat(64),sourceProfileId:'26',sourceVersionId:'40',originalName:'001-79-2026-CLIENTE.pdf',correctedName:'001-79-2026-CORREGIDO.pdf',listingName:'79-CLIENTE',motivo:'Prueba autorizada'});
const profile=()=>({baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/',module:'GESTOR',ignoreHttpsErrors:true,timeoutMilliseconds:300000,odbcDsn:'synthetic',docuarchiOdbcDsn:'synthetic',nivelRef:'7',versionId:'40',mode:'EXPEDIENTE',pdfFixture:'doc111-carga-individual.pdf',rootNames:['DOC132'+ 'a'.repeat(12)+'-20261202','UNUSED-NOT-SENT'],expectations:[0,1].map(()=>({codigo:'DOC132'+ 'a'.repeat(12),nombre:'DOC132'+ 'a'.repeat(12)+'-20261202',tipologiaId:'79',indices:[{referencia:'14',tipo:'TEXTO',valor:'CONFIRMED_EXPEDIENTE_ID'}]}))});
const grant=()=>({environment:true,account:true,effects:true,discardable:true,select:true,tls:true,listingWindow:'a'.repeat(32)});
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
 const actions=[],adminCalls=[],original=source(),controlsEvents=[],view={lot:{revision:8},roots:[{raiz_id:'89',identidad_expediente_doc:JSON.stringify({ExpedienteId:'705'})}],attempts:[{archivo_id:'4132',intento_id:'150',fase:'ALMACENAR',estado:'CONFIRMADO'}]};let p,storage=0,physical=0;
 const admin={call:async(op,r)=>{adminCalls.push(op);if(op==='ObtenerPerfil')return structuredClone(original);if(op==='ListarPerfiles')return {Total:0,Elementos:[]};if(op==='CrearPerfil'){p={PerfilId:'33',AmbitoRef:'2',Activo:false,Revision:1,Version:{PerfilId:'33',VersionId:'50',Revision:1,Estado:'BORRADOR'}};return structuredClone(p);}if(op==='GuardarBorrador'){p.Version.Configuracion=r.configuracion;p.Version.Reglas=r.reglas;p.Version.Revision++;}if(op==='PublicarVersion'){p.Version.Estado='PUBLICADA';p.Revision++;}if(op==='CambiarDisponibilidad'){p.Activo=true;p.Revision++;}return structuredClone(p);}};
 const baseControls={snapshot:async()=>structuredClone(view),verifyKnownDocument:async(v,r,s,e,t,n)=>{physical++;assert.equal(e.indices[0].valor,'705');assert.equal(t,window().correctedName);assert.equal(n,window().listingName);return {knownIdsVerified:true};}};
 const createDriver=()=>({refreshToken:async()=>{},reopen:async()=>actions.push('reopen'),request:async(op,r)=>{actions.push(op);if(op==='AvanzarLote'){storage++;return {estado:'CONFIRMADO'};}if(op==='ReconciliarRecurso')return {resuelta:true,repeticion:true,estado:'CONFIRMADO',documentoId:'19272',inventarioId:'26402'};return {};}});
 const result=await listing.runWindow({auth:{},profile:profile(),bytes:Buffer.from('%PDF-fixture'),manifest:window(),authorization:grant(),query:async()=>assert.fail('unexpected SQL'),onControl:c=>controlsEvents.push(c),factories:{admin,createDriver,createSelectControls:()=>baseControls,createPlanControls:()=>({verifyPlan:async()=>({verified:true})}),runSingleFileWindow:async args=>{
  assert.equal(args.profile.versionId,'50');const pc=args.factories.createPlanControls();await pc.verifyPlan({resultado:{Elementos:[{Ambito:'ARCHIVO',ArchivoIdCliente:'a1',NombreListadoDocumental:window().listingName}]},snapshot:{Configuracion:{NombreListadoDocumental:listing.NAME}}},{});
  const d=args.factories.createDriver({},args.profile,args.authorization);await d.request('AvanzarLote',{loteId:'66',recursoId:'4132',fase:'ALMACENAR'});
  await args.factories.createSelectControls().verifyKnownDocument(view,'89',{},args.profile.expectations[0],window().correctedName,window().listingName);args.onControl({kind:'POSTFLIGHT',status:'COMPLETE'});
  return {status:'PASS',windowId:window().windowId,loteId:'66',archivoId:'4132',roots:1,documents:1,corrections:1,storageByIds:true,originalPreserved:true};
 }}});
 assert.equal(storage,1);assert.equal(physical,1);assert.equal(result.recovery,true);assert.equal(result.lostAck,true);assert.equal(result.sourceProfilePreserved,true);assert.deepEqual(actions,['AvanzarLote','ReconciliarRecurso','reopen','ConsultarLote']);assert.equal(adminCalls.filter(o=>o==='CrearPerfil').length,1);assert.deepEqual(controlsEvents.map(c=>c.status),['COMPLETE','COMPLETE']);
});
