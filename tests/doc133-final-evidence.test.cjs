'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {inspect,SCOPE,MAXIMUM}=require('../tools/e2e/tests/support/doc133-final-case-inspection.cjs');
function fixture(){
 const context={UsuarioRef:'141',AmbitoRef:'2',NivelRef:'223',RutaCanonica:'PRIVATE_BUSINESS',SelloDestino:'a'.repeat(64),PuedeImportar:true},identity={OrigenLogico:'RA',ExpedienteId:'717',RelacionNivelId:'1141',NivelRef:'223'},snapshot={Huella:'b'.repeat(64),Configuracion:{OrigenGabinete:'DA',GabineteId:7}};
 const result=(document,inventory)=>({Estado:'CONFIRMADO',Codigo:'DOCUMENTO_CONFIRMADO',DocumentoId:document,InventarioId:inventory,Expediente:identity,OrigenGabinete:'DA',GabineteId:'7'});
 const files=[['9678','19093','11455','32858'],['10213','20164','12500','33000']].map(([file,attempt,document,inventory])=>({archivo_id:file,raiz_id:'99',estado_recepcion:'RECIBIDO',estado_efecto:'COMPLETADO',revision:'8',intento_activo_id:null,resultado_doc:JSON.stringify(result(document,inventory)),staging_ref:'private-reference-'+file,bytes_recibidos:'677',contenido_hash:'c'.repeat(64)}));
 const attempts=files.map((file,index)=>({intento_id:index===0?'19093':'20164',lote_id:'76',raiz_id:'99',archivo_id:file.archivo_id,fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'2026-12-10 22:00:00',solicitud_hash:'d'.repeat(64),evidencia_doc:file.resultado_doc}));
 attempts.push({intento_id:'20163',lote_id:'76',raiz_id:'99',archivo_id:'10213',fase:'ALMACENAR',estado:'RECHAZADO',fin_utc:'2026-12-09 13:19:00',solicitud_hash:'e'.repeat(64),evidencia_doc:JSON.stringify({Codigo:'EJECUCION_CERRADA_SIN_INVOCACION'})});
 const actions=['RESERVAR_INTENTO','INICIAR_ALMACENAMIENTO_V2','AUTORIZAR_INVOCACION_DOCUMENTAL','OBSERVAR_RETORNO_DOCUMENTAL','RESULTADO_ALMACENAMIENTO_V2'];
 const events=attempts.filter(attempt=>attempt.estado==='CONFIRMADO').flatMap((attempt,index)=>actions.map((accion,position)=>({evento_id:String(100+index*10+position),lote_id:'76',intento_id:attempt.intento_id,recurso_tipo:'ARCHIVO',recurso_id:attempt.archivo_id,accion,codigo:position===0?'INTENTO_RESERVADO':'SYNTHETIC',actor_ref:'141',detalle_doc:'{}'})));
 const data={origins:[{db:'synthetic',host:'synthetic',port:'3306',instance:'1'}],lot:[{lote_id:'76',plan_id:'5',solicitante_ref:'141',ambito_ref:'2',nivel_ref:'223',contexto_doc:JSON.stringify(context),config_doc:JSON.stringify(snapshot),estado:'COMPLETADO',revision:'9000',detencion_solicitada:'0',total_raices:'1',total_archivos:'994'}],root:[{raiz_id:'99',lote_id:'76',estado:'COMPLETADA',revision:'5',intento_activo_id:null,identidad_expediente_doc:JSON.stringify(identity)}],counts:[{total:'994',completed:'994',active:'0',uncertain:'0',pending:'0'}],files,attempts,events,closure:[{evento_id:'140000',lote_id:'76',intento_id:null,recurso_tipo:'LOTE',recurso_id:'76',accion:'CERRAR_LOTE_VERIFICADO_V1',codigo:'LOTE_CERRADO_VERIFICADO',actor_ref:'141',detalle_doc:JSON.stringify({Raices:[{RaizId:'99',EventoId:'123447'}]})}],marker:[{evento_id:'123447',lote_id:'76',recurso_tipo:'RAIZ',recurso_id:'99',accion:'CONSOLIDAR_ESTADO',codigo:'RAIZ_INCIERTO'}],cabinet:[{NOMBRE:'fixture_cabinet'}],relation:[{ID_EXPEDIENTE:'717',ID_USUARIO_GESTION:'141',ID_EMPRESA_EXPEDIENTE:'2',id_registro:'1141',nivel:'223'}],inventory:files.map(file=>{const r=JSON.parse(file.resultado_doc);return{ID_REGISTRO_PRODUCION_DOCUMENTAL:r.InventarioId,ID_DOCUMENTO_DOCUARCHI_ALMACEN:r.DocumentoId,EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE:'717',NOMBRE_GABINETE:'fixture_cabinet',ID_EMPRESA_DOCUMENTO:'2',ID_USUARIO_GESTION:'141'};}),documents:files.map(file=>{const r=JSON.parse(file.resultado_doc);return{ID:r.DocumentoId,ID_INVENTARIO_DOCUMENTAL:r.InventarioId,ID_EXPEDIENTE:'717',ID_USUARIO_GESTION:'141'};}),indices:files.map(file=>({inventario:JSON.parse(file.resultado_doc).InventarioId,expediente:'717'}))};
 let calls=0;const query=async(origin,sql,args)=>{
  calls++;assert.match(sql,/^SELECT /);assert.equal((sql.match(/\?/g)||[]).length,args.length);
  const key=sql.startsWith('SELECT DATABASE')?'origins':sql.startsWith('SELECT lote_id')?'lot':sql.startsWith('SELECT raiz_id')?'root':sql.startsWith('SELECT COUNT')?'counts':sql.startsWith('SELECT archivo_id')?'files':sql.startsWith('SELECT intento_id')?'attempts':sql.startsWith('SELECT evento_id,lote_id,intento_id')?(sql.includes("accion='CERRAR_LOTE_VERIFICADO_V1'")?'closure':'events'):sql.startsWith('SELECT evento_id')?'marker':sql.startsWith('SELECT NOMBRE')?'cabinet':sql.startsWith('SELECT e.ID')?'relation':sql.startsWith('SELECT ID_REGISTRO')?'inventory':sql.startsWith('SELECT ID,')?'documents':sql.startsWith('SELECT registro_')?'indices':null;
  assert.ok(key,'Unexpected query');return structuredClone(data[key]);
 };
 const decode=async packet=>({status:'NATIVE_FINAL_EVIDENCE_VERIFIED',closureEventId:packet.Closure.evento_id,closureCodecVerified:true,protocols:packet.Protocols.map(p=>({archivoId:p.File.ArchivoId,intentoId:p.Attempt.IntentoId,documentoId:p.File.Resultado.DocumentoId,inventarioId:p.File.Resultado.InventarioId,nativeJournalVerified:true}))});
 const priorClosure={status:'PASS',loteId:'76',archivoId:'10213',intentoId:'20163',closures:1,newDocuments:0,newReceipts:0,serverClosureAcknowledged:true};
 return{data,query,decode,priorClosure,calls:()=>calls};
}
test('DOC133 final read double-scans exact identities with 30 SELECTs and emits no private rows',async()=>{
 const f=fixture(),report=await inspect({query:f.query,decode:f.decode,priorClosure:f.priorClosure,scope:SCOPE});
 assert.equal(report.status,'READ_COMPLETE_FINAL_CASE');assert.equal(report.select,30);assert.equal(f.calls(),30);assert.equal(report.http,0);assert.equal(report.mutations,0);assert.equal(report.pdfBytesVerified,false);assert.equal(report.authenticatedE2eVerified,false);assert.equal(JSON.stringify(report).includes('PRIVATE_BUSINESS'),false);assert.equal(report.selected.find(file=>file.archivoId==='10213').documentoId,'12500');
});
for(const kind of ['owner','second_storage','prepared_gate','existing_identity','missing_journal','inventory_owner','closure_marker'])test('DOC133 final inspection rejects '+kind+' without mutations',async()=>{
 const f=fixture();
 if(kind==='owner')f.data.lot[0].solicitante_ref='142';
 if(kind==='second_storage')f.data.attempts.push({...f.data.attempts[1],intento_id:'20165'});
 if(kind==='prepared_gate')f.data.events.push({...f.data.events[0],intento_id:'20163',accion:'AUTORIZAR_INVOCACION_DOCUMENTAL'});
 if(kind==='existing_identity'){const r=JSON.parse(f.data.files[0].resultado_doc);r.DocumentoId='9999';f.data.files[0].resultado_doc=JSON.stringify(r);f.data.attempts[0].evidencia_doc=f.data.files[0].resultado_doc;}
 if(kind==='missing_journal')f.data.events.pop();
 if(kind==='inventory_owner')f.data.inventory[0].ID_USUARIO_GESTION='142';
 if(kind==='closure_marker')f.data.closure[0].detalle_doc=JSON.stringify({Raices:[{RaizId:'99',EventoId:'123448'}]});
 await assert.rejects(inspect({query:f.query,decode:f.decode,priorClosure:f.priorClosure,scope:SCOPE}),/DOC133_FINAL_/);assert.ok(f.calls()<=15);
});
test('DOC133 final inspection stops on differing scans, native rejection and expired budget',async()=>{
 const f=fixture();let scans=0;const query=async(origin,sql,args)=>{const rows=await f.query(origin,sql,args);if(sql.startsWith('SELECT lote_id')&&++scans===2)rows[0].revision='9001';return rows;};
 await assert.rejects(inspect({query,decode:f.decode,priorClosure:f.priorClosure,scope:SCOPE}),/EVIDENCE_CHANGED/);
 const g=fixture();await assert.rejects(inspect({query:g.query,decode:async()=>{throw Error('DOC133_FINAL_NATIVE_REJECTED');},priorClosure:g.priorClosure,scope:SCOPE}),/NATIVE_REJECTED/);assert.equal(g.calls(),15);
 const h=fixture();let time=0;await assert.rejects(inspect({query:h.query,decode:h.decode,priorClosure:h.priorClosure,scope:SCOPE,now:()=>time+=100000}),/SELECT_OR_BUDGET/);assert.ok(h.calls()<15);
});
test('DOC133 final window binds authorization to exact scope, sources and read-only budget',()=>{
 const runner=require('../tools/e2e/scripts/inspect-doc133-final-case.cjs'),m={version:1,issueKey:'DOC-133',kind:'SQL_READ_ONLY_FINAL_CASE',status:'PREPARED_NOT_AUTHORIZED',windowId:'a'.repeat(32),environment:'LOCAL',scope:SCOPE,maximum:MAXIMUM,targetSha256:runner.TARGET,profileSha256:'b'.repeat(64),sources:Object.fromEntries(runner.SOURCES.map(file=>[file,'c'.repeat(64)])),native:{exeSha256:'d'.repeat(64),librarySha256:'e'.repeat(64)}};
 assert.equal(runner.validate(m),m);const grant={version:1,authorized:true,windowId:m.windowId,kind:m.kind,environment:'LOCAL',manifestSha256:'f'.repeat(64),scope:SCOPE,maximum:MAXIMUM};runner.assertAuthorization(m,grant,'f'.repeat(64));
 for(const changed of [{...grant,authorized:false},{...grant,scope:{...SCOPE,nivelRef:'7'}},{...grant,maximum:{...MAXIMUM,http:1}},{...grant,manifestSha256:'0'.repeat(64)}])assert.throws(()=>runner.assertAuthorization(m,changed,'f'.repeat(64)),/AUTHORIZATION_REQUIRED/);
 assert.throws(()=>runner.validate({...m,scope:{...SCOPE,selectedArchivoId:'10214'}}),/MANIFEST_INVALID/);
});
test('DOC133 final evidence uses native closure and V2 journal codecs with UTF8 memory-only IPC',async()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-final-codecs-'));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 const log=cp.execFileSync(exe,['--doc133-final-evidence-tests'],{cwd:root,encoding:'utf8',windowsHide:true});
 fs.writeFileSync(path.join(dir,'native-tests.log'),log);assert.match(log,/DOC133 final evidence codecs: 8 passed; SQL=0 HTTP=0/);
 const packet=JSON.parse(cp.execFileSync(exe,['--doc133-final-evidence-fixture'],{cwd:root,encoding:'utf8',windowsHide:true}));
 const runner=require('../tools/e2e/scripts/inspect-doc133-final-case.cjs');const report=await runner.decode(exe,packet);assert.equal(report.status,'NATIVE_FINAL_EVIDENCE_VERIFIED');
 packet.Closure.codigo='OTHER';await assert.rejects(runner.decode(exe,packet),/NATIVE_REJECTED/);
});
