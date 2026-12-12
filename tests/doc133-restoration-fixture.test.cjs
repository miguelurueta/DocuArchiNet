'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const candidate=require('../tools/e2e/scripts/support/doc133-restoration-fixture-candidate.cjs');
const scope=()=>({version:1,issueKey:'DOC-133',kind:'RESTORATION_FIXTURE',windowId:crypto.randomBytes(16).toString('hex'),fixtureRunId:crypto.randomBytes(16).toString('hex'),expiresUtc:new Date(Date.now()+3600000).toISOString().replace('Z','0000Z')});
test('DOC133 restoration overlay wraps only the laboratory writer call and rejects source drift',()=>{
 const original=fs.readFileSync(path.join(candidate.ROOT,candidate.BINDING),'utf8'),changed=candidate.overlay(original);
 assert.equal(changed.replace(candidate.fixtureCall,candidate.originalCall),original);
 assert.throws(()=>candidate.overlay(original+original),/BINDING_CHANGED/);assert.throws(()=>candidate.overlay('missing call'),/BINDING_CHANGED/);
});
test('DOC133 restoration fixture generation keeps the main sources and rejects outside paths, reuse and links',()=>{
 const s=scope(),directory=fs.mkdtempSync(path.join(candidate.ROOT,'.tmp/doc133-fixture-generator-')),before=fs.readFileSync(path.join(candidate.ROOT,candidate.BINDING));
 assert.throws(()=>candidate.generate(path.join(candidate.ROOT,'outside'),s),/FRESH_DIRECTORY_REQUIRED/);
 const generated=candidate.generate(path.join(directory,'overlay'),s);assert.ok(fs.existsSync(generated.targetsPath));assert.equal(fs.readFileSync(path.join(candidate.ROOT,candidate.BINDING)).equals(before),true);
 assert.throws(()=>candidate.generate(generated.dir,s),/FRESH_DIRECTORY_REQUIRED/);
 const linked=path.join(directory,'linked');fs.symlinkSync(generated.dir,linked,'junction');assert.throws(()=>candidate.generate(path.join(linked,'nested'),s),/REPARSE_PATH/);
 for(const change of [{windowId:s.fixtureRunId},{kind:'PREPARED_RECOVERY'},{expiresUtc:'invalid'},{runtimeRoot:candidate.ROOT}])assert.throws(()=>candidate.validateScope({...s,...change}),/INVALID/);
});
for(const legacyDeletes of [false,true])test('DOC133 native fixture lease verifies bytes, legacy name/copy, guards, one winner and cleanup; legacyDeletes='+legacyDeletes,()=>{
 const s=scope(),directory=fs.mkdtempSync(path.join(candidate.ROOT,'.tmp/doc133-fixture-native-')),generated=candidate.generate(path.join(directory,'overlay'),s);
 const runtime=generated.runtimeRoot,work=path.join(runtime,'App_Data','ICWork',crypto.randomBytes(16).toString('hex'));
 fs.mkdirSync(work,{recursive:true});const originalCopy=path.join(work,'DOC111 Órdenes 0007.pdf');
 fs.copyFileSync(path.join(candidate.ROOT,'tools/e2e/fixtures/doc111-carga-individual.pdf'),originalCopy);
 const writer=fs.readFileSync(path.join(candidate.ROOT,'workflow/ClassAlmacenamiento.vb'),'utf8');
 const expressions=[...writer.matchAll(/Dim NombreArchivo As String = (File\.Name\.Replace\([^\r\n]+)/g)];assert.equal(expressions.length,1);
 const writerProbe=path.join(directory,'WriterNameProbe.vb');
 fs.writeFileSync(writerProbe,'Public Class Doc133WriterNameProbe\nPublic Shared Function Nombre(ruta As String) As String\nDim File As New System.IO.FileInfo(ruta)\nReturn '+expressions[0][1]+'\nEnd Function\nEnd Class\n');
 const literal=value=>'"'+value.replaceAll('\\','\\\\').replaceAll('"','\\"')+'"',probe=path.join(directory,'FixtureProbe.cs');
 fs.writeFileSync(probe,`using System;using System.IO;using System.Linq;using System.Reflection;using Newtonsoft.Json.Linq;
public static class Doc133FixtureProbe {public static int Main(){try{ImportacionCarpetasBehaviorTests.RunDoc133FixtureProbe();return 0;}catch(Exception){Console.Error.WriteLine("DOC133_FIXTURE_PROBE_FAILED");return 1;}}}
public static partial class ImportacionCarpetasBehaviorTests {
 public static void RunDoc133FixtureProbe(){using(var f=new DocumentAdapterFixture()){
  var c=f.Prepare();Action<string,object> patch=(key,value)=>typeof(ComandoAlmacenamientoCarpetas).GetField(key,BindingFlags.Instance|BindingFlags.NonPublic).SetValue(c,PerfilImportacionJson.Escribir(value));
  var context=c.Contexto;context.UsuarioRef="141";context.AmbitoRef="2";context.NivelRef="7";context.PuedeImportar=true;patch("_contexto",context);
  var root=c.Raiz;root.NombreOriginal=${literal('DOC120-'+s.fixtureRunId+'-RES')};root.ClienteRaizId="r1";patch("_raiz",root);
  var file=c.Archivo;file.NombreOriginal="DOC111 Órdenes 0007.pdf";file.ClienteArchivoId="a1";file.ContenidoHash=${literal(candidate.contentSha256)};file.BytesPrevistos="677";file.BytesRecibidos="677";patch("_archivo",file);
  var snapshot=c.Snapshot;snapshot.PerfilId="24";snapshot.VersionId="38";patch("_snapshot",snapshot);
  var type=typeof(PerfilImportacionJson).Assembly.GetType("Doc133RestorationFixtureBinding",true);var method=type.GetMethod("Seleccionar",BindingFlags.Static|BindingFlags.NonPublic);
  string copy=${literal(originalCopy)};var expected=File.ReadAllBytes(copy);
  Func<string,string,DateTime,IDisposable> select=(source,runtime,instant)=>{try{return (IDisposable)method.Invoke(null,new object[]{c,source,runtime,instant});}catch(TargetInvocationException error){throw error.InnerException;}};
  Func<IDisposable,string> selected=lease=>(string)type.GetProperty("Ruta",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(lease,null);
  Action<string,Action> denied=(code,action)=>{bool blocked=false;try{action();}catch(InvalidOperationException error){blocked=error.Message==code;}Check(blocked,"DOC133 fixture guard not reached");};
  var now=DateTime.UtcNow;string runtimeRoot=${literal(runtime)};
  denied("DOC133_FIXTURE_RUNTIME_CHANGED",()=>select(copy,${literal(candidate.ROOT)},now));
  denied("DOC133_FIXTURE_EXPIRED",()=>select(copy,runtimeRoot,now.AddDays(2)));
  context.UsuarioRef="142";patch("_contexto",context);denied("DOC133_FIXTURE_SCOPE_CHANGED",()=>select(copy,runtimeRoot,now));context.UsuarioRef="141";patch("_contexto",context);
  file.ContenidoHash=new string('f',64);patch("_archivo",file);denied("DOC133_FIXTURE_SCOPE_CHANGED",()=>select(copy,runtimeRoot,now));file.ContenidoHash=${literal(candidate.contentSha256)};patch("_archivo",file);
  denied("DOC133_FIXTURE_COPY_CHANGED",()=>select(Path.Combine(runtimeRoot,"foreign.pdf"),runtimeRoot,now));
  denied("DOC133_FIXTURE_COPY_CHANGED",()=>select(Path.Combine(runtimeRoot,file.NombreOriginal),runtimeRoot,now));
  File.WriteAllBytes(copy,new byte[677]);denied("DOC133_FIXTURE_COPY_CHANGED",()=>select(copy,runtimeRoot,now));File.WriteAllBytes(copy,expected);
  file.NombreOriginal="DOC111 Ordenes 0008.pdf";patch("_archivo",file);using(var sibling=select(copy,runtimeRoot,now)){Check(selected(sibling)==copy,"DOC133 fixture changed sibling");}Check(File.Exists(copy),"sibling deleted canonical copy");file.NombreOriginal="DOC111 Órdenes 0007.pdf";patch("_archivo",file);
  Check(!File.Exists(Path.Combine(runtimeRoot,"App_Data","DOC133RestorationFixture","fault.claim.json")),"DOC133 fixture denied scope consumed marker");
  var before=PerfilImportacionJson.Escribir(new{c.Contexto,c.Raiz,c.Archivo,c.Snapshot,c.Intento});
  Func<IDisposable> compete=()=>{try{return select(copy,runtimeRoot,now);}catch(IOException){return null;}};
  var results=Doc115Pair(compete,compete);Check(results.Count(item=>item!=null)==1,"DOC133 fixture selected twice");
  var winner=results.Single(value=>value!=null);string payload=selected(winner),folder=Path.GetDirectoryName(payload);
  Check(File.ReadAllBytes(payload).SequenceEqual(expected)&&File.ReadAllBytes(copy).SequenceEqual(expected),"DOC133 clone changed bytes");
  Check(Doc133WriterNameProbe.Nombre(payload)=="DOC133 Diferencia controlada.pdf"&&Doc133WriterNameProbe.Nombre(copy)==file.NombreOriginal,"DOC133 frozen writer name unchanged");
  var confirm=typeof(AdaptadorDocumentoImportacion).GetMethod("RetornoDocumentalConfirmable",BindingFlags.Static|BindingFlags.NonPublic);
  var data=new DatosAlmacenamientoImportacion{GabineteNombre="fixture"};var output=new SalidaAlmacenamientoLegacy{Respuesta="YES",DocumentoId=1,InventarioId=2,GabineteNombre="fixture",NombreArchivo=Doc133WriterNameProbe.Nombre(payload)};
  Check(!(bool)confirm.Invoke(null,new object[]{c,data,output,true}),"DOC133 clone return would confirm");output.NombreArchivo=file.NombreOriginal;Check((bool)confirm.Invoke(null,new object[]{c,data,output,true}),"DOC133 canonical return no longer confirms");
  bool writeBlocked=false;try{using(var edit=new FileStream(payload,FileMode.Open,FileAccess.Write,FileShare.ReadWrite|FileShare.Delete)){} }catch(IOException){writeBlocked=true;}Check(writeBlocked,"DOC133 clone permits writes");
  string destination=Path.Combine(runtimeRoot,"legacy-copy.pdf");File.Copy(payload,destination);Check(File.ReadAllBytes(destination).SequenceEqual(expected),"DOC133 clone cannot be copied by legacy");File.Delete(destination);
  // Cover both cleanup after a failed writer and the frozen writer's successful delete.
  if(${legacyDeletes?'true':'false'})File.Delete(payload);
  winner.Dispose();winner.Dispose();Check(!File.Exists(payload)&&!Directory.Exists(folder)&&File.ReadAllBytes(copy).SequenceEqual(expected),"DOC133 lease cleanup touched canonical copy");
  Check(before==PerfilImportacionJson.Escribir(new{c.Contexto,c.Raiz,c.Archivo,c.Snapshot,c.Intento}),"DOC133 fixture altered command");
  var marker=JObject.Parse(File.ReadAllText(Path.Combine(runtimeRoot,"App_Data","DOC133RestorationFixture","fault.claim.json")));
  Check((string)marker["windowId"]==${literal(s.windowId)}&&(string)marker["intentoId"]==c.Intento.IntentoId&&(bool)marker["writerCompleted"]==false&&(string)marker["argumentType"]=="RutaArchivoAlmacenar"&&(string)marker["copySha256"]==${literal(candidate.contentSha256)},"DOC133 fixture marker invents result");
  Console.WriteLine("DOC133 restoration fixture binding: PASS; one selection; writerCalls=0; SQL=0");
 }}
}`,'utf8');
 const native=path.join(directory,'native');fs.mkdirSync(native);const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(native,{librarySources:[generated.helperPath,writerProbe],testSources:[probe],mainType:'Doc133FixtureProbe'});
 const output=cp.execFileSync(exe,[],{cwd:candidate.ROOT,encoding:'utf8',windowsHide:true});assert.match(output,/binding: PASS; one selection; writerCalls=0; SQL=0/);
 fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify({status:'PASS_LOCAL_BINDING',connections:0,writerCalls:0,oneArgumentSelection:true}));
});

function provisioningFixture(){
 const api=require('../tools/e2e/tests/support/doc133-restoration-fixture.cjs'),s=scope(),runtimeRoot=path.join(candidate.ROOT,'.tmp','doc133-lab-'+s.windowId,'site');
 const fixture={planId:'101',lotId:'501',rootId:'601',files:['701','702'],expedientId:'801',relationId:'901'};
 const result={Estado:'INCIERTO',DocumentoId:'1001',InventarioId:'1101'},claim={version:1,windowId:s.windowId,loteId:'501',raizId:'601',archivoId:'701',intentoId:'1201',status:'ARGUMENT_SELECTED',writerCompleted:false,argumentType:'RutaArchivoAlmacenar',copySha256:candidate.contentSha256};
 const view={lot:{lote_id:'501',plan_id:'101',total_raices:'1',total_archivos:'2',detencion_solicitada:'1',revision:8,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'}),config_doc:JSON.stringify({PerfilId:'24',VersionId:'38'})},roots:[{raiz_id:'601',cliente_raiz_id:'r1',datos_doc:JSON.stringify({NombreOriginal:'DOC120-'+s.fixtureRunId+'-RES'}),identidad_expediente_doc:JSON.stringify({OrigenLogico:'RA',NivelRef:'7',ExpedienteId:'801',RelacionNivelId:'901'})}],files:[{archivo_id:'701',raiz_id:'601',cliente_archivo_id:'a1',bytes_previstos:'677',estado_recepcion:'RECIBIDO',estado_efecto:'INCIERTO',intento_activo_id:'1201',revision:4,resultado_doc:JSON.stringify(result)},{archivo_id:'702',raiz_id:'601',cliente_archivo_id:'a2',estado_efecto:'COMPLETADO',intento_activo_id:null,resultado_doc:JSON.stringify({Estado:'CONFIRMADO',DocumentoId:'1002',InventarioId:'1102'})}],attempts:[{intento_id:'1201',raiz_id:'601',archivo_id:'701',fase:'ALMACENAR',estado:'INCIERTO',fin_utc:null,evidencia_doc:JSON.stringify(result)}],events:[]};
 const manifestSha256='a'.repeat(64),grant={version:1,authorized:true,windowId:s.windowId,fixtureRunId:s.fixtureRunId,environment:'LOCAL',actorRef:'141',ambitoRef:'2',nivelRef:'7',scope:'PROVISION_RESTORATION_FIXTURE',maximum:api.MAXIMUM,manifestSha256};
 const profile={baseUrl:'http://localhost:8199/GestionDocumental-Docuarchi.net/',module:'GESTOR',ignoreHttpsErrors:false,timeoutMilliseconds:30000,odbcDsn:'MembershipUsers',docuarchiOdbcDsn:'MembershipUsers',nivelRef:'7',versionId:'38',mode:'EXPEDIENTE',pdfFixture:'doc111-carga-individual.pdf',rootNames:['one','two'],expectations:[1,2].map(()=>({codigo:'fixture',nombre:'fixture',tipologiaId:'9',indices:[{referencia:'91',tipo:'TEXTO',valor:'0007'}]}))};
 const bindings={runtimeRoot,candidateDllSha256:'b'.repeat(64),environmentHash:'c'.repeat(64)},calls=[];let paused=false;
 const driver={refreshToken:async()=>{},receive:async(lot,file,bytes,name)=>{calls.push({method:'receive',id:file.recursoId,name});},pages:async(lot,kind)=>kind==='RAICES'?[{idCliente:'r1',recursoId:'601',revision:1}]:[{idCliente:'a1',recursoId:'701',revision:2},{idCliente:'a2',recursoId:'702',revision:3}],request:async(operation,payload,expectation=false)=>{
  calls.push({operation,payload,expectation});if(operation==='AbrirImportacion')return{nivelRef:'7'};
  if(operation==='PrepararPlan')return{planId:'101',revision:1,planHash:'d'.repeat(64),resultado:{PuedeConfirmar:true,UnidadesElegibles:[{}]},snapshot:{PerfilId:'24',VersionId:'38'}};
  if(operation==='ConfirmarPlan')return{loteId:'501'};
  if(operation==='SolicitarDetencion'){paused=true;return{loteId:'501'};}
  if(operation==='AvanzarLote'){if(payload.fase==='ALMACENAR')assert.equal(expectation,payload.recursoId==='701'?'DOC133_RESTORATION_UNCERTAIN':false);return payload.fase==='CREAR_EXPEDIENTE'?{estado:'CONFIRMADO',expedienteId:'801',relacionNivelId:'901'}:{estado:payload.fase==='ALMACENAR'&&payload.recursoId==='701'?'INCIERTO':'CONFIRMADO'};}
  throw Error('UNEXPECTED_TEST_OPERATION');
 }};
 const query=async(origin,sql)=>{
  assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/;|UPDATE |INSERT |DELETE /);
  if(sql.includes('COUNT(*)'))return[{total:'0'}];if(sql.includes('FROM ra_integracion_plan'))return[{usuario_ref:'141',ambito_ref:'2',nivel_ref:'7',version_id:'38',estado:'REVISABLE'}];
  if(sql.includes('FROM ra_integracion_lote'))return[{...view.lot,detencion_solicitada:paused?'1':'0'}];
  if(sql.includes('FROM ra_integracion_raiz'))return view.roots;if(sql.includes('FROM ra_integracion_archivo'))return view.files;if(sql.includes('FROM ra_integracion_intento'))return view.attempts;if(sql.includes('FROM ra_integracion_evento'))return view.events;throw Error('UNEXPECTED_TEST_SELECT');
 };
 const options={scope:s,grant,manifestSha256,profile,bytes:fs.readFileSync(path.join(candidate.ROOT,'tools/e2e/fixtures/doc111-carga-individual.pdf')),driver,query,assertReady:async()=>true,readClaim:async()=>claim,reference:()=>{},bindFixture:binding=>calls.push({method:'bindFixture',binding}),...bindings};
 return{api,scope:s,fixture,view,claim,bindings,options,calls};
}
test('DOC133 shared provisioner creates one scoped fixture, stores sibling once, then selected once and seals observed identities',async()=>{
 const f=provisioningFixture(),result=await f.api.prepare(f.options);
 assert.equal(result.status,'PROVISIONED_SCOPE_REQUIRES_NATIVE_QUALIFICATION');assert.equal(result.repairExecuted,false);assert.deepEqual(result.nativeScope,f.api.seal({scope:f.scope,fixture:f.fixture,view:f.view,claim:f.claim,...f.bindings}));
 assert.deepEqual(f.calls.filter(call=>call.operation==='AvanzarLote'&&call.payload.fase==='ALMACENAR').map(call=>call.payload.recursoId),['702','701']);
 assert.equal(f.calls.filter(call=>call.method==='receive').length,2);assert.equal(f.calls.filter(call=>call.operation==='PrepararPlan').length,1);assert.equal(f.calls.filter(call=>call.operation==='SolicitarDetencion').length,1);
 assert.equal(f.calls.some(call=>/Restaurar|Reanudar|Reconciliar/.test(call.operation||'')),false);
});
test('DOC133 fixture provisioner denies missing authority, main runtime, wrong payload and failed readiness before effects',async()=>{
 for(const change of [{grant:{}},{runtimeRoot:candidate.ROOT},{bytes:Buffer.from('invalid')},{assertReady:async()=>false}]){
  const f=provisioningFixture();await assert.rejects(f.api.prepare({...f.options,...change}),/DOC133_FIXTURE_/);assert.equal(f.calls.length,0);
 }
 const f=provisioningFixture();await assert.rejects(f.api.prepare({...f.options,profile:{...f.options.profile,baseUrl:'https://localhost/GestionDocumental-Docuarchi.net/'}}),/PROFILE_SCOPE_INVALID/);assert.equal(f.calls.length,0);
});
test('DOC133 fixture provisioner stops after an unexpected selected outcome without retry, pause or repair',async()=>{
 const f=provisioningFixture(),request=f.options.driver.request;
 f.options.driver.request=async(operation,payload,expectation)=>{const result=await request(operation,payload,expectation);return operation==='AvanzarLote'&&payload.fase==='ALMACENAR'&&payload.recursoId==='701'?{estado:'CONFIRMADO'}:result;};
 await assert.rejects(f.api.prepare(f.options),error=>{assert.match(error.message,/STORAGE_OUTCOME_UNEXPECTED/);assert.deepEqual(f.api.storageFailureDetails(error),{role:'SELECTED',archivoId:'701',expectedState:'INCIERTO',observedState:'CONFIRMADO'});return true;});
 assert.equal(f.calls.filter(call=>call.operation==='AvanzarLote'&&call.payload.fase==='ALMACENAR').length,2);assert.equal(f.calls.some(call=>call.operation==='SolicitarDetencion'),false);
});
test('DOC133 storage failure diagnostics reject arbitrary text and incompatible role or state',()=>{
 const {storageFailureDetails}=require('../tools/e2e/tests/support/doc133-restoration-fixture.cjs'),value={role:'SELECTED',archivoId:'701',expectedState:'INCIERTO',observedState:'UNKNOWN'};
 assert.deepEqual(storageFailureDetails({storageOutcome:value}),value);
 for(const change of [{observedState:'PRIVATE'},{role:'OTHER'},{expectedState:'CONFIRMADO'},{archivoId:'0'},{message:'PRIVATE'}])assert.throws(()=>storageFailureDetails({storageOutcome:{...value,...change}}),/STORAGE_DIAGNOSTIC_INVALID/);
});
test('DOC133 fixture seal rejects foreign roots, attempts, claims, repeated documents and stale revisions',()=>{
 const modifications=[f=>{f.view.roots[0].datos_doc=JSON.stringify({NombreOriginal:'existing'});},f=>{f.view.attempts[0].estado='CONFIRMADO';},f=>{f.claim.writerCompleted=true;},f=>{delete f.claim.argumentType;},f=>{f.claim.argumentType='NombreDocumento';},f=>{f.claim.copySha256='0'.repeat(64);},f=>{f.view.files[1].resultado_doc=JSON.stringify({Estado:'CONFIRMADO',DocumentoId:'1001',InventarioId:'1102'});},f=>{f.view.lot.revision=0;},f=>{f.view.lot.plan_id='102';},f=>{f.view.lot.contexto_doc='PRIVATE malformed JSON';}];
 for(const modify of modifications){const f=provisioningFixture();modify(f);assert.throws(()=>f.api.seal({scope:f.scope,fixture:f.fixture,view:f.view,claim:f.claim,...f.bindings}),/DOC133_FIXTURE_/);}
});

test('DOC133 native repair grant requires its explicit approval and binds the sealed scope and source approval',()=>{
 const host=require('../tools/e2e/tests/support/doc133-restoration-laboratory.cjs'),f=provisioningFixture(),directory=fs.mkdtempSync(path.join(candidate.ROOT,'.tmp/doc133-repair-grant-'));
 const x={m:{windowId:f.scope.windowId,fixtureRunId:f.scope.fixtureRunId,fixtureScope:f.scope,runtimeRoot:f.bindings.runtimeRoot,fixtureCandidateSha256:f.bindings.candidateDllSha256},manifestSha256:f.options.manifestSha256,directory};
 const scope=f.api.seal({scope:f.scope,fixture:f.fixture,view:f.view,claim:f.claim,...f.bindings});
 assert.throws(()=>host.authorize(x,f.options.grant),/NATIVE_AUTHORIZATION_REQUIRED/);
 const grant={...f.options.grant,nativeRepair:true,maximumNative:host.MAXIMUM_NATIVE};host.authorize(x,grant);
 assert.throws(()=>host.authorize(x,{...grant,maximumNative:{...host.MAXIMUM_NATIVE,transactions:49}}),/NATIVE_AUTHORIZATION_REQUIRED/);
 fs.writeFileSync(path.join(directory,'fixture-authorization.json'),JSON.stringify(grant));
 assert.throws(()=>host.sealRepairGrant(x,{...scope,FixtureRunId:'f'.repeat(32)},grant),/NATIVE_SCOPE_CHANGED/);
 assert.equal(fs.existsSync(path.join(directory,'native-restoration-scope.json')),false);
 host.sealRepairGrant(x,scope,grant);const authorization=JSON.parse(fs.readFileSync(path.join(directory,'restoration-authorization.json'),'utf8'));
 assert.equal(authorization.scope,'RESTORE_NATIVE_OWN_FIXTURE');assert.equal(authorization.scopeSha256,candidate.sha(fs.readFileSync(path.join(directory,'native-restoration-scope.json'))));assert.equal(authorization.manifestSha256,x.manifestSha256);
 assert.throws(()=>host.sealRepairGrant(x,scope,grant),/EEXIST/);
});

function capsuleFixture(){
 const f=provisioningFixture(),s=f.scope,directory=path.join(candidate.ROOT,'.tmp','doc133-lab-'+s.windowId),native=path.join(directory,'native'),host=require('../tools/e2e/tests/support/doc133-restoration-laboratory.cjs');
 fs.mkdirSync(native,{recursive:true});fs.mkdirSync(path.join(f.bindings.runtimeRoot,'bin'),{recursive:true});
 fs.writeFileSync(path.join(f.bindings.runtimeRoot,'bin/GestionDocumental-Docuarchi.net.dll'),'LOCAL CAPSULE FIXTURE ONLY');fs.writeFileSync(path.join(f.bindings.runtimeRoot,'Web.config'),'LOCAL CONFIG FIXTURE ONLY');
 fs.writeFileSync(path.join(native,'PerfilImportacionTests.exe'),'LOCAL PREFLIGHT FIXTURE ONLY');fs.writeFileSync(path.join(native,'harness.json'),JSON.stringify({exe:path.join(native,'PerfilImportacionTests.exe')}));
 const hash=file=>candidate.sha(fs.readFileSync(file)),sourceNames=require('../tools/e2e/scripts/run-doc133-text-matrix.cjs').sources().concat(['GestionDocumental-Docuarchi.net.vbproj']).sort();
 const m={version:1,issueKey:'DOC-133',purpose:'RESTORATION_INTEGRATION',windowId:s.windowId,fixtureRunId:s.fixtureRunId,runtimeRoot:f.bindings.runtimeRoot,siteName:'DOC133Lab-'+s.windowId,poolName:'DOC133Lab-'+s.windowId,baseUrl:f.options.profile.baseUrl,binding:'127.0.0.1:8199:localhost',actorRef:'141',ambitoRef:'2',preserveResources:true,maximumPlans:1,maximumLots:1,maximumExpedients:1,maximumDocuments:2,fixtureScope:s,fixtureCandidateSha256:hash(path.join(f.bindings.runtimeRoot,'bin/GestionDocumental-Docuarchi.net.dll')),environmentHash:f.bindings.environmentHash,fixtureConfigSha256:hash(path.join(f.bindings.runtimeRoot,'Web.config')),fixtureInputHashes:Object.fromEntries(sourceNames.map(name=>[name,hash(path.join(candidate.ROOT,name))])),fixtureNativeHashes:Object.fromEntries(fs.readdirSync(native).map(name=>[name,hash(path.join(native,name))]))};
 const file=path.join(directory,'laboratory.json');fs.writeFileSync(file,JSON.stringify(m));
 const grant={...f.options.grant,manifestSha256:hash(file),nativeRepair:true,maximumNative:host.MAXIMUM_NATIVE};
 return{directory,native,file,m,grant,host};
}
test('DOC133 native restoration capsule binds every input and refuses a foreign claim or repeated native entry',()=>{
 const f=capsuleFixture(),{directory,file,grant,host}=f;host.load(file);
 fs.writeFileSync(path.join(directory,'fixture-authorization.json'),JSON.stringify(grant));fs.writeFileSync(path.join(directory,'window.claim.json'),JSON.stringify({windowId:f.m.windowId}));
 const args=[path.join(candidate.ROOT,'tools/e2e/tests/support/doc133-restoration-laboratory.cjs'),'--check-native',file];
 assert.equal(JSON.parse(cp.execFileSync(process.execPath,args,{windowsHide:true,encoding:'utf8'})).status,'NATIVE_RESTORATION_PREFLIGHT_PASS');
 fs.writeFileSync(path.join(directory,'window.claim.json'),JSON.stringify({windowId:'f'.repeat(32)}));assert.throws(()=>cp.execFileSync(process.execPath,args,{windowsHide:true,stdio:'pipe'}));
 fs.writeFileSync(path.join(directory,'window.claim.json'),JSON.stringify({windowId:f.m.windowId}));fs.writeFileSync(path.join(directory,'native-restore.claim'),'');assert.throws(()=>cp.execFileSync(process.execPath,args,{windowsHide:true,stdio:'pipe'}));
 fs.appendFileSync(path.join(f.native,'PerfilImportacionTests.exe'),'changed');assert.throws(()=>host.load(file),/NATIVE_CHANGED/);
});
test('DOC133 restoration console rejects missing approval before private input, claims or a child process',async()=>{
 const f=capsuleFixture();let input=0,child=0;
 await assert.rejects(require('../tools/e2e/scripts/run-doc133-restoration-laboratory.cjs').main(f.file,{requireInteractiveConsole:()=>{},collectValue:async()=>{input++;},runChild:async()=>{child++;}}));
 assert.equal(input,0);assert.equal(child,0);assert.equal(fs.existsSync(path.join(f.directory,'console-state.json')),false);assert.equal(fs.existsSync(path.join(f.directory,'window.claim.json')),false);
});
