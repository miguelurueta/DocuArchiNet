'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{inspect}=require('../tools/e2e/tests/support/doc133-known-effect-inspection.cjs');
const scope={loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',actorRef:'141',ambitoRef:'2',nivelRef:'223',documentoId:'11455',inventarioId:'32858',expedienteId:'717',relacionId:'1141',revisionLote:5491,revisionArchivo:6};
function fixture(){
 const identity={OrigenLogico:'RA',NivelRef:'223',ExpedienteId:'717',RelacionNivelId:'1141'},values=[{DestinoTipo:'TIPOLOGIA',Valor:'79',Private:'SYNTHETIC_PRIVATE'}];
 const result={Estado:'INCIERTO',DocumentoId:'11455',InventarioId:'32858',OrigenGabinete:'DA',GabineteId:'10',Expediente:identity,ValoresEfectivos:values,Mensaje:'SYNTHETIC_PRIVATE'};
 const state={owner:'141',documentMissing:false,duplicateIndex:false,cabinet:'synthetic_cabinet',documentInventory:'32858',active:'19093'},seen=[];
 const query=async(origin,sql,args)=>{
  seen.push({origin,sql,args});assert.match(sql,/^SELECT /);assert.match(sql,/LIMIT (?:1|2|17)$/);assert.doesNotMatch(sql,/;|FOR UPDATE|\b(?:INSERT|UPDATE|DELETE|CALL)\b/);
  if(sql.startsWith('SELECT solicitante_ref'))return[{solicitante_ref:state.owner,ambito_ref:2,nivel_ref:223,contexto_doc:JSON.stringify({UsuarioRef:state.owner,AmbitoRef:'2',NivelRef:'223',Private:'SYNTHETIC_PRIVATE'}),config_doc:JSON.stringify({Configuracion:{OrigenGabinete:'DA',GabineteId:10}}),estado:'PENDIENTE_VERIFICACION',revision:5491,detencion_solicitada:1}];
  if(sql.startsWith('SELECT identidad_expediente_doc'))return[{identidad_expediente_doc:JSON.stringify(identity),estado:'INCIERTO',revision:4}];
  if(sql.startsWith('SELECT estado_recepcion'))return[{estado_recepcion:'RECIBIDO',estado_efecto:'INCIERTO',revision:6,intento_activo_id:state.active,resultado_doc:JSON.stringify(result),valores_efectivos_doc:JSON.stringify(values)}];
  if(sql.startsWith('SELECT estado,evidencia_doc')){assert.deepEqual(args,['76','99','9678','19093']);return[{estado:'INCIERTO',evidencia_doc:JSON.stringify(result),fin_utc:null}];}
  if(sql.startsWith('SELECT NOMBRE'))return[{NOMBRE:state.cabinet}];
  if(sql.startsWith('SELECT e.ID_EXPEDIENTE'))return[{ID_EXPEDIENTE:717,ID_USUARIO_GESTION:141,ID_EMPRESA_EXPEDIENTE:2,id_registro:1141,nivel:223}];
  if(sql.startsWith('SELECT ID,ID_INVENTARIO_DOCUMENTAL')){assert.deepEqual(args,['11455']);assert.equal(origin,'DA');return state.documentMissing?[]:[{ID:11455,ID_INVENTARIO_DOCUMENTAL:state.documentInventory,ID_EXPEDIENTE:717,ID_USUARIO_GESTION:141}];}
  if(sql.startsWith('SELECT ID_REGISTRO_PRODUCION_DOCUMENTAL')){assert.deepEqual(args,['32858']);return[{ID_REGISTRO_PRODUCION_DOCUMENTAL:32858,ID_DOCUMENTO_DOCUARCHI_ALMACEN:11455,EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE:717,NOMBRE_GABINETE:'synthetic_cabinet',ID_EMPRESA_DOCUMENTO:2,ID_USUARIO_GESTION:141}];}
  if(sql.startsWith('SELECT registro_producion_documental_')){assert.deepEqual(args,['32858']);return Array.from({length:state.duplicateIndex?2:1},()=>({inventario:32858,expediente:717}));}
  if(sql.startsWith('SELECT evidencia_doc,fin_utc'))return[{evidencia_doc:JSON.stringify({Codigo:'EXPEDIENTE_CONFIRMADO',Expediente:identity}),fin_utc:'synthetic-date'}];
  if(sql.startsWith('SELECT evento_id,accion,codigo'))return[{accion:'AUTORIZAR_INVOCACION_DOCUMENTAL'},{accion:'OBSERVAR_RETORNO_DOCUMENTAL'}];
  if(sql.startsWith('SELECT evento_id,accion'))return[{evento_id:123447,accion:'CONSOLIDAR_ESTADO'}];
  assert.fail('Unexpected SELECT');
 };return{query,state,seen};
}
test('known effect uses 12 bounded SELECT by IDs and reports only partial evidence without granting reconciliation',async()=>{
 const f=fixture(),r=await inspect({query:f.query,scope});assert.equal(r.status,'READ_COMPLETE_RELATIONS_MATCH');assert.equal(f.seen.length,12);assert.equal(r.select,12);assert.deepEqual(r.failedChecks,[]);
 assert.equal(r.pdfBytesVerified,false);assert.equal(r.fullCatalogVerification,false);assert.equal(r.causalAttributionVerified,false);assert.equal(r.reconciliationAuthorized,false);assert.equal(r.mutations,0);assert.equal(JSON.stringify(r).includes('SYNTHETIC_PRIVATE'),false);
});
test('missing document or crossed inventory is diagnostic evidence, never an absence certificate or a different name search',async()=>{
 for(const patch of [{documentMissing:true},{documentInventory:'32859'},{duplicateIndex:true}]){const f=fixture();Object.assign(f.state,patch);const r=await inspect({query:f.query,scope});assert.equal(r.status,'READ_COMPLETE_MISMATCH');assert.ok(r.failedChecks.length>0);assert.equal(r.reconciliationAuthorized,false);assert.equal(f.seen.length,12);}
});
test('owner or active attempt changes stop before inspecting another effect',async()=>{
 const f=fixture();f.state.owner='142';await assert.rejects(inspect({query:f.query,scope}),/OWNER_CHANGED/);assert.equal(f.seen.length,1);
 const other=fixture();other.state.active='19094';await assert.rejects(inspect({query:other.query,scope}),/FILE_CHANGED/);assert.equal(other.seen.length,3);
});
test('a cabinet identifier from metadata is validated before interpolating it into SELECT',async()=>{
 const f=fixture();f.state.cabinet='invalid;name';await assert.rejects(inspect({query:f.query,scope}),/PHYSICAL_IDENTIFIER_INVALID/);assert.equal(f.seen.length,5);
});
test('known references and revisions must be canonical before any SQL',async()=>{
 for(const patch of [{documentoId:'011455'},{revisionLote:0},{intentoId:19093}]){let reads=0;await assert.rejects(inspect({query:()=>{reads++;},scope:{...scope,...patch}}),/SCOPE_INVALID/);assert.equal(reads,0);}
});
module.exports={fixture,scope};
