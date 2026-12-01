'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {runExistingFileWindow,validateExistingWindow}=require('../tools/e2e/tests/support/doc130-name-continuation.cjs');
const {validateWindow}=require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs');
const shared=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs'),runner=require('../tools/e2e/scripts/run-doc111-importacion-carpetas.cjs');
function fixture(){
 const bytes=Buffer.from('%PDF-synthetic'),windowId='a'.repeat(32),profile={...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../tools/e2e/profiles/doc111-importacion-carpetas.profile.example.json'),'utf8')),mode:'EXPEDIENTE'};
 const manifest={version:3,issueKey:'DOC-130',windowId,actorRef:'141',ambitoRef:'2',originalName:'original.pdf',correctedName:'final.pdf',motivo:'Continuar casos pendientes',dllSha256:'b'.repeat(64),existing:{loteId:'64',archivoId:'4130',raizId:'87',expedienteId:'706',relacionNivelId:'1130',versionCorreccion:2,historyNames:['inicial.pdf','carrera.pdf'],originalSha256:crypto.createHash('sha256').update(bytes).digest('hex')}};
 const authorization={environment:true,account:true,select:true,effects:true,discardable:true,nameWindow:windowId,nameExtendedWindow:windowId,nameExistingWindow:windowId};
 const calls=[],reports=[],history=['inicial.pdf','carrera.pdf'].map((name,index)=>({datos_doc:JSON.stringify({LoteId:'64',ArchivoId:'4130',UsuarioRef:'141',AmbitoRef:'2',NombreOriginal:'original.pdf',Nombre:{Version:index+1,Nombre:name,CamposNombre:[]}})}));
 let saved=false,failCorrection=false,failStorage=false,version=2,operationResult=null;
 const original={contenido_hash:manifest.existing.originalSha256,bytes_previstos:String(bytes.length),bytes_recibidos:String(bytes.length)};
 const view={lot:{estado:'EN_CURSO',detencion_solicitada:0,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:profile.nivelRef}),config_doc:JSON.stringify({VersionId:profile.versionId,Configuracion:{ModoIntegridad:'COMPLETO_OBLIGATORIO',AmbitoIntegridad:'EXPEDIENTE'}})},roots:[{raiz_id:'87',estado:'EXPEDIENTE_CONFIRMADO',intento_activo_id:null,identidad_expediente_doc:JSON.stringify({ExpedienteId:'706',RelacionNivelId:'1130'})}],files:[{archivo_id:'4130',raiz_id:'87',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null}],attempts:[]};
 const controls={snapshot:async()=>({...structuredClone(view),attempts:saved?[{intento_id:'8000',fase:'ALMACENAR',archivo_id:'4130',estado:'CONFIRMADO'}]:structuredClone(view.attempts)}),snapshotNombre:async()=>({original:structuredClone(original),detencion:0,correcciones:structuredClone(history),intentos:[]}),verifyKnownDocument:async(_view,root,ids,_expected,name)=>{calls.push('VERIFY_IDS');assert.equal(root,'87');assert.equal(name,'final.pdf');assert.deepEqual(ids,{DocumentoId:'72',InventarioId:'82'});}};
 view.files[0].valores_efectivos_doc=JSON.stringify([{DestinoTipo:'TIPOLOGIA',Valor:profile.expectations[0].tipologiaId,Diferido:false},...profile.expectations[0].indices.map(i=>({DestinoTipo:'INDICE_GABINETE',DestinoRef:i.referencia,TipoValor:i.tipo,Valor:i.valor,Diferido:false}))]);
 const auth={page:{locator:()=>({getAttribute:async()=>'synthetic-token'})},context:{request:{post:async(url,options)=>{
  const p=options.data.solicitud;
  assert.equal(p.loteId,'64');assert.equal(options.maxRetries,0);assert.equal(options.maxRedirects,0);
  if(url.endsWith('/CorregirNombreArchivo')){
   calls.push('CORRECT');assert.equal(options.timeout,90000);assert.equal(p.versionCorreccionEsperada,2);if(failCorrection)throw Error('PRIVATE_TRANSPORT');
   version=3;operationResult={claveOperacion:p.claveOperacion,nombre:p.nombrePropuesto,versionCorreccion:3,revisionArchivo:6,revisionLote:10};
   history.push({datos_doc:JSON.stringify({LoteId:'64',ArchivoId:'4130',UsuarioRef:'141',AmbitoRef:'2',NombreOriginal:'original.pdf',ClaveOperacion:p.claveOperacion,Nombre:{Version:3,Nombre:p.nombrePropuesto,CamposNombre:[]}})});
   return {status:()=>200,json:async()=>{throw Error('RESPONSE_BODY_MUST_BE_DROPPED');},dispose:async()=>{}};
  }
  if(url.endsWith('/ConsultarCorreccionNombre')){
   calls.push('READ_NAME');return {status:()=>200,json:async()=>({ok:true,datos:{loteId:'64',archivoId:'4130',elegible:true,nombreOriginal:'original.pdf',nombreEfectivo:version===2?'carrera.pdf':'final.pdf',versionCorreccion:version,revisionArchivo:version===2?5:6,revisionLote:version===2?9:10,resultadoOperacion:p.claveOperacion?operationResult:null}})};
  }
  assert.ok(url.endsWith('/AvanzarLote'));assert.equal(options.timeout,180000);assert.equal(p.fase,'ALMACENAR');assert.equal(p.recursoId,'4130');assert.equal(p.revisionEsperada,6);calls.push('STORE');if(failStorage)throw Error('PRIVATE_STORAGE');saved=true;
  return {status:()=>200,json:async()=>({ok:true,datos:{loteId:'64',archivoId:'4130',estado:'CONFIRMADO',documentoId:'72',inventarioId:'82'}})};
 }}}};
 const plans={snapshot:async()=>({plans:'12',lots:'2',roots:'2',documents:saved?'2':'1'})};
 const query=async(origin,sql,args)=>{calls.push('BINDING');assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.deepEqual(args,['64','4130']);return [{intento_id:'8000',version:3,datos_doc:JSON.stringify({Nombre:{Nombre:'final.pdf'}})}];};
 const options={auth,profile,bytes,manifest,authorization,query,onControl:r=>reports.push(r),factories:{createSelectControls:()=>controls,createPlanControls:()=>plans}};
 return {options,view,history,original,calls,reports,plans,failCorrection:()=>{failCorrection=true;},failStorage:()=>{failStorage=true;},run:()=>runExistingFileWindow(options)};
}
test('DOC130 continuación: valida contrato cerrado existente sin exigir otra raíz nueva',()=>{
 const f=fixture();assert.equal(validateWindow(f.options.manifest,f.options.profile).version,3);
 for(const change of [m=>m.existing.versionCorreccion=1,m=>m.existing.historyNames.pop(),m=>m.existing.loteId='0',m=>m.existing.extra=true,m=>m.correctedName=m.existing.historyNames[1],m=>m.extra=true]){const m=structuredClone(f.options.manifest);change(m);assert.throws(()=>validateExistingWindow(m,f.options.profile),/DOC111_/);}
});
test('DOC130 continuación: un POST de corrección/consulta y un almacenamiento, sin plan/recepción/creación/carrera',async()=>{
 const f=fixture(),result=await f.run();assert.equal(result.continuation,true);assert.equal(result.roots,0);assert.equal(result.corrections,1);assert.equal(result.totalCorrections,3);assert.equal(result.lostAck,true);assert.equal(result.concurrency,false);
 assert.deepEqual(f.calls,['READ_NAME','CORRECT','READ_NAME','READ_NAME','STORE','VERIFY_IDS','BINDING']);assert.equal(f.reports.at(-1).status,'COMPLETE');assert.equal(f.history.length,3);
});
test('DOC130 continuación: detención, otro archivo, escritor, recepción o identidad discordante cortan antes de HTTP',async()=>{
 for(const change of [v=>v.lot.detencion_solicitada=1,v=>v.files[0].archivo_id='4131',v=>v.attempts.push({fase:'ALMACENAR',estado:'CONFIRMADO'}),v=>v.files[0].estado_recepcion='INCIERTO',v=>v.roots[0].identidad_expediente_doc=JSON.stringify({ExpedienteId:'707',RelacionNivelId:'1130'}),v=>v.lot.contexto_doc=JSON.stringify({UsuarioRef:'142',AmbitoRef:'2'})]){const f=fixture();change(f.view);await assert.rejects(f.run(),/EXISTING_/);assert.equal(f.calls.length,0);assert.equal(f.reports.at(-1).status,'COMPLETE');}
});
test('DOC130 continuación: bytes, hash o historial distintos no se corrigen ni almacenan',async()=>{
 for(const change of [f=>f.original.bytes_recibidos='1',f=>f.original.contenido_hash='0'.repeat(64),f=>f.history.pop(),f=>{const r=JSON.parse(f.history[1].datos_doc);r.Nombre.Nombre='other.pdf';f.history[1].datos_doc=JSON.stringify(r);}]){const f=fixture();change(f);await assert.rejects(f.run(),/EXISTING_ORIGINAL_OR_HISTORY_CHANGED/);assert.equal(f.calls.length,0);}
});
test('DOC130 continuación: ventana no autorizada falla antes de lecturas o efectos',async()=>{
 for(const key of ['nameWindow','nameExtendedWindow','nameExistingWindow']){const f=fixture();delete f.options.authorization[key];await assert.rejects(f.run(),/EXISTING_AUTHORIZATION_REQUIRED/);assert.equal(f.calls.length,0);assert.equal(f.reports.length,0);}
});
test('DOC130 continuación: expectativas tipológicas o de índices ajenas al archivo cortan antes de HTTP',async()=>{
 const f=fixture();f.options.profile.expectations[0].tipologiaId='999';await assert.rejects(f.run(),/EFFECTIVE_VALUES_INVALID/);assert.equal(f.calls.length,0);
 const g=fixture();g.options.profile.expectations[0].indices[0].valor='other';await assert.rejects(g.run(),/EFFECTIVE_VALUES_INVALID/);assert.equal(g.calls.length,0);
});
test('DOC130 continuación: fallo de corrección o almacenamiento corta sin retry y conserva el primer fallo',async()=>{
 for(const stage of ['CORRECT','STORE']){const f=fixture();if(stage==='CORRECT')f.failCorrection();else f.failStorage();await assert.rejects(f.run(),stage==='CORRECT'?/LOSS_OUTCOME_UNCONFIRMED/:/Sin reintento/);assert.equal(f.calls.filter(c=>c===stage).length,1);assert.equal(f.calls.includes('VERIFY_IDS'),false);if(stage==='CORRECT')assert.equal(f.calls.includes('STORE'),false);assert.equal(f.reports.at(-1).status,'COMPLETE');}
});
test('DOC130 continuación: un plan nuevo o vínculo de intento discordante nunca permite PASS',async()=>{
 const f=fixture();let reads=0;f.plans.snapshot=async()=>({plans:++reads>1?'13':'12',lots:'2',roots:'2',documents:reads>1?'2':'1'});await assert.rejects(f.run(),/EFFECT_BUDGET_EXCEEDED/);assert.equal(f.reports.at(-1).status,'FAILED');
 const g=fixture();g.options.query=async()=>[{intento_id:'8000',version:2,datos_doc:'{}'}];await assert.rejects(g.run(),/STORAGE_BINDING_INVALID/);
});
test('DOC130 continuación: un transporte fallido conserva fase y operación sin secretos',async()=>{
 const f=fixture();f.failStorage();const {safeNameFailureCode}=require('../tools/e2e/tests/support/doc130-correccion-nombre.cjs');
 await assert.rejects(f.run(),error=>{assert.equal(error.namePhase,'STORAGE_COMMAND');assert.equal(safeNameFailureCode(error),'DOC111_NAME_TRANSPORT_ADVANCE');assert.doesNotMatch(error.message,/PRIVATE/);return true;});assert.equal(f.calls.filter(c=>c==='STORE').length,1);
});
test('DOC130 continuación: CLI sanea referencias existentes y cobertura parcial, sin atribuir carrera',async()=>{
 const f=fixture(),result={...await f.run(),head:'a'.repeat(40),codeSha256:'b'.repeat(64),driverSha256:'c'.repeat(64),password:'PRIVATE'};
 const line=v=>'DOC111_NAME_RESULT='+JSON.stringify(v),m=f.options.manifest;
 assert.equal(runner.safeNameResult(line(result),'EXPEDIENTE',m).totalCorrections,3);assert.doesNotMatch(JSON.stringify(runner.safeNameResult(line(result),'EXPEDIENTE',m)),/PRIVATE/);
 for(const change of [{roots:1},{concurrency:true},{roundTrip:true},{loteId:'65'},{corrections:3},{totalCorrections:4}])assert.equal(runner.safeNameResult(line({...result,...change}),'EXPEDIENTE',m),null);
 assert.deepEqual(runner.safeNameReference('DOC111_NAME_REFERENCE='+JSON.stringify({windowId:m.windowId,loteId:'64',archivoId:'4130',raizId:'87',password:'PRIVATE'}),'EXPEDIENTE',m),{windowId:m.windowId,loteId:'64',archivoId:'4130',raizId:'87'});
 assert.equal(runner.safeNameReference('DOC111_NAME_REFERENCE='+JSON.stringify({windowId:m.windowId,planId:'117'}),'EXPEDIENTE',m),null);
});
test('DOC130 continuación: CLI transmite autorización de existente y presupuesto sin crear otro lote',async()=>{
 const os=require('node:os'),folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc130-continuation-')),f=fixture(),labels=[];
 try{
  fs.writeFileSync(path.join(folder,'profile.json'),JSON.stringify(f.options.profile));fs.writeFileSync(path.join(folder,'window.json'),JSON.stringify(f.options.manifest));
  await assert.rejects(runner.main(['--profile',path.join(folder,'profile.json'),'--scenario','EXPEDIENTE','--name-profile',path.join(folder,'window.json')],{requireInteractiveConsole(){},collectConfirmation:async(target,key,label)=>{labels.push(label);target[key]='true';},collectValue:async(target,key)=>target[key]='PRIVATE',runChild:async(_exe,args,_cwd,env)=>{assert.equal(env.DOC111_AUTH_NAME_EXISTING,'true');assert.equal(env.DOC111_AUTH_NAME_EXTENDED,'true');assert.ok(args.includes('--max-failures=1'));assert.ok(args.includes('--retries=0'));return {code:2};}}),/DOC111_REC_FAILED/);
  assert.ok(labels.some(label=>label.includes('lote 64/archivo 4130')&&label.includes('cero nuevos planes')));assert.ok(labels.some(label=>label.includes('Conserv')||label.includes('conservar el lote existente')));
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
