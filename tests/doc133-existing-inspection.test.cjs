'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{inspect,identifyContext}=require('../tools/e2e/tests/support/doc133-existing-inspection.cjs');
const scope={loteId:'76',raizId:'99',archivoId:'10213',actorRef:'141',ambitoRef:'2',nivelRef:'7'};
function fixture({owner='141',many=false,gate=false,causal=false}={}){
 const seen=[],identity={ExpedienteId:'717',RelacionNivelId:'1141'},query=async(origin,sql,args)=>{
  assert.equal(origin,'RA');assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/FOR UPDATE|;|\b(?:UPDATE|INSERT|DELETE|CALL)\b/);seen.push({sql,args});
  if(sql.startsWith('SELECT lote_id'))return[{solicitante_ref:owner,ambito_ref:'2',nivel_ref:'7',contexto_doc:JSON.stringify({UsuarioRef:owner,AmbitoRef:'2',NivelRef:'7'}),estado:'EN_CURSO',revision:8,detencion_solicitada:1}];
  if(sql.startsWith('SELECT raiz_id,lote_id'))return[{raiz_id:'99',estado:'INCIERTO',revision:4,identidad_expediente_doc:JSON.stringify(identity)}];
  if(sql.startsWith('SELECT archivo_id,raiz_id'))return[{archivo_id:'10213',estado_recepcion:'RECIBIDO',estado_efecto:'EN_CURSO',revision:4,intento_activo_id:'20163'}];
  if(sql.startsWith('SELECT intento_id,raiz_id,archivo_id,fase,estado,evidencia_doc'))return[{intento_id:'20163',estado:'EN_CURSO',evidencia_doc:JSON.stringify({Fase:gate?'AUTORIZADO':'PREPARADO',Private:'PRIVATE_SECRET'}),fin_utc:null}];
  if(sql.startsWith('SELECT evento_id,intento_id,accion,codigo,detalle_doc'))return[{evento_id:'100',accion:'ALMACENAMIENTO_PREPARADO_V2',codigo:'ALMACENAMIENTO_PREPARADO_V2',detalle_doc:'PRIVATE_SECRET'},...(gate?[{evento_id:'101',accion:'AUTORIZAR_INVOCACION_DOCUMENTAL_V2',codigo:'INVOCACION_DOCUMENTAL_AUTORIZADA'}]:[])];
  if(sql.includes('ORDER BY evento_id DESC LIMIT 1'))return[{evento_id:'90',accion:causal?'CONSOLIDAR_CAUSAS_V1':'CONSOLIDAR_ESTADO',detalle_doc:causal?JSON.stringify({Causas:[{IntentoId:'20160'}]}):'PRIVATE_SECRET'}];
  if(sql.includes("codigo='RAIZ_INCIERTO'"))return[{evento_id:'90'}];
  if(sql.startsWith('SELECT intento_id,raiz_id,archivo_id,fase,estado FROM'))return Array.from({length:many?129:1},(_,i)=>({intento_id:String(20163+i),archivo_id:'10213',fase:'ALMACENAR',estado:'EN_CURSO'}));
  if(sql.startsWith('SELECT archivo_id,estado_recepcion'))return[{archivo_id:'10213',estado_recepcion:'RECIBIDO',estado_efecto:'EN_CURSO',intento_activo_id:'20163'}];
  if(sql.startsWith('SELECT raiz_id,estado'))return[{raiz_id:'99',estado:'INCIERTO'}];
  if(sql.startsWith('SELECT intento_id,evidencia_doc'))return[{intento_id:'20150',fin_utc:'date',evidencia_doc:JSON.stringify({Codigo:'EXPEDIENTE_CONFIRMADO',Expediente:identity})}];
  assert.fail('Unexpected query');
 };return{query,seen};
}
test('DOC133 SQL-only inventory preserves the earlier unknown root cause and never grants closure from PREPARADO',async()=>{
 const f=fixture(),r=await inspect({query:f.query,scope});assert.equal(r.status,'READ_COMPLETE_ELIGIBILITY_PENDING');assert.equal(r.attempt.observedPhase,'PREPARADO');assert.equal(r.creation.confirmed,true);assert.equal(r.rootCause.status,'UNKNOWN_LEGACY_OR_MISSING');assert.equal(r.rootCause.predatesCurrentJournal,true);assert.equal(r.closureAuthorized,false);assert.equal(r.mutations,0);assert.ok(!JSON.stringify(r).includes('PRIVATE_SECRET'));assert.equal(f.seen.length,11);
});
test('DOC133 inspection stops on owner mismatch and reports lookahead overflow without expanding reads',async()=>{
 const mismatch=fixture({owner:'142'});await assert.rejects(inspect({query:mismatch.query,scope}),/OWNER_CHANGED/);assert.equal(mismatch.seen.length,1);
 const f=fixture({many:true}),r=await inspect({query:f.query,scope});assert.equal(r.status,'READ_LIMIT_REACHED');assert.equal(r.boundedInventoryComplete,false);assert.equal(r.unresolvedAttempts.length,128);assert.equal(f.seen.length,11);
});
test('DOC133 inspection preserves authorization evidence and does not certify causal JSON by structure alone',async()=>{
 const r=await inspect({query:fixture({gate:true,causal:true}).query,scope});assert.equal(r.attempt.observedPhase,'AUTORIZADO');assert.equal(r.rootCause.status,'STRUCTURE_READ_NOT_REVALIDATED');assert.deepEqual(r.rootCause.referencedAttemptIds,['20160']);assert.equal(r.closureEligibility,'UNPROVEN_RUNTIME_GUARDS_REQUIRED');
});
test('DOC133 context discovery uses one metadata SELECT and does not inherit scope or expose private context fields',async()=>{
 let reads=0;const r=await identifyContext({loteId:'76',query:async(origin,sql,args)=>{reads++;assert.equal(origin,'RA');assert.match(sql,/^SELECT lote_id,solicitante_ref,ambito_ref,nivel_ref,contexto_doc /);assert.deepEqual(args,['76']);return[{lote_id:'76',solicitante_ref:'142',ambito_ref:'2',nivel_ref:'8',contexto_doc:JSON.stringify({UsuarioRef:'142',AmbitoRef:'2',NivelRef:'8',Private:'PRIVATE_SECRET'})}];}});
 assert.equal(reads,1);assert.equal(r.status,'CONTEXT_IDENTIFIED');assert.equal(r.columnReferences.nivelRef,'8');assert.equal(r.scopeAuthorized,false);assert.equal(r.closureAuthorized,false);assert.ok(!JSON.stringify(r).includes('PRIVATE_SECRET'));
});
test('DOC133 context discovery retains a discrepancy between stored columns and context instead of choosing an authority',async()=>{
 const r=await identifyContext({loteId:'76',query:async()=>[{lote_id:76,solicitante_ref:141,ambito_ref:2,nivel_ref:7,contexto_doc:JSON.stringify({UsuarioRef:'142',AmbitoRef:'2',NivelRef:'8'})}]});assert.equal(r.status,'CONTEXT_INCONSISTENT');assert.deepEqual(r.mismatches,['actorRef','nivelRef']);assert.equal(r.scopeAuthorized,false);
});
