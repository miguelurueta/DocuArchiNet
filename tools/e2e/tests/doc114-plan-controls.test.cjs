'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createPlanControls,runPlanSession}=require('./support/doc114-plan-importacion.cjs');
const profile=require('../profiles/doc111-importacion-carpetas.profile.example.json');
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
