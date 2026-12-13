'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),protocol=require('../tools/e2e/tests/support/doc133-restoration-fixture-inspection.cjs'),reader=require('../tools/e2e/scripts/inspect-doc133-restoration-fixture.cjs');
const {FILE_NAME}=require('../tools/e2e/tests/support/doc111-importacion-carpetas.cjs');
function fixture(s=reader.SCOPE){
 const stored={Estado:'CONFIRMADO',DocumentoId:'12001',InventarioId:'33401'},sibling={Estado:'CONFIRMADO',DocumentoId:'12002',InventarioId:'33402'};
 const data=[
  [{lote_id:s.loteId,plan_id:s.planId,raiz_id:s.raizId,total_raices:'1',total_archivos:'2',contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7',RutaCanonica:'PRIVATE'}),config_doc:JSON.stringify({PerfilId:'24',VersionId:'38',Configuracion:{GabineteId:10}}),datos_doc:JSON.stringify({NombreOriginal:'DOC120-'+s.fixtureRunId+'-RES'}),cliente_raiz_id:'r1',identidad_expediente_doc:JSON.stringify({OrigenLogico:'RA',NivelRef:'7',ExpedienteId:'722'}),estado:'COMPLETADO',revision:20,detencion_solicitada:'0'}],
  [{archivo_id:s.archivoId,raiz_id:s.raizId,cliente_archivo_id:'a1',estado_recepcion:'RECIBIDO',estado_efecto:'COMPLETADO',intento_activo_id:null,revision:5,resultado_doc:JSON.stringify(stored)},{archivo_id:s.hermanoId,raiz_id:s.raizId,cliente_archivo_id:'a2',estado_recepcion:'RECIBIDO',estado_efecto:'COMPLETADO',resultado_doc:JSON.stringify(sibling)}],
  [{intento_id:s.intentoId,lote_id:s.loteId,raiz_id:s.raizId,archivo_id:s.archivoId,fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'2026-12-12',evidencia_doc:JSON.stringify(stored)}],
  [{evento_id:'200',accion:'RETORNO_OBSERVADO',codigo:'DOCUMENTO_CONFIRMADO'}],
  [{gabineteId:'10',nombreColumnCount:'0'}],
  [{inventarioId:'33401',documentoId:'12001',listado:FILE_NAME,indice:FILE_NAME}]
 ];let calls=0;const statements=[];
 const query=async(sql,params)=>{assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/;|\b(?:UPDATE|INSERT|DELETE|INTO|FOR UPDATE)\b/i);assert.ok(params.length>0);statements.push(sql);return JSON.parse(JSON.stringify(data[calls++%6]));};
 return{data,query,statements,calls:()=>calls};
}
test('DOC133 fixture read admits only the two exact preserved parent scopes and can report uncertainty without mutation',async()=>{
 const scope=protocol.SCOPES[1],f=fixture(scope),stored=JSON.parse(f.data[1][0].resultado_doc);stored.Estado='INCIERTO';
 f.data[1][0].estado_efecto='INCIERTO';f.data[1][0].intento_activo_id=scope.intentoId;f.data[1][0].resultado_doc=JSON.stringify(stored);
 f.data[2][0].estado='INCIERTO';f.data[2][0].fin_utc=null;f.data[2][0].evidencia_doc=JSON.stringify(stored);f.data[5][0].indice='different';
 const result=await protocol.inspect({scope,query:f.query});assert.equal(result.loteId,'83');assert.equal(result.resultadoEstado,'INCIERTO');assert.equal(result.indiceCoincideConOriginal,false);assert.equal(f.calls(),12);
 for(const change of [{loteId:'82'},{intentoId:'27361'},{parentWindowId:reader.SCOPE.parentWindowId},{extra:'PRIVATE'}])assert.throws(()=>protocol.validateScope({...scope,...change}),/SCOPE_INVALID/);
 const m={windowId:'a'.repeat(32),kind:'SQL_READ_ONLY_RESTORATION_FIXTURE',scope,maximum:protocol.MAXIMUM},hash='b'.repeat(64),a={version:1,authorized:true,windowId:m.windowId,kind:m.kind,environment:'LOCAL',manifestSha256:hash,scope,maximum:protocol.MAXIMUM};reader.authorize(m,a,hash);assert.throws(()=>reader.authorize(m,{...a,scope:reader.SCOPE},hash),/AUTHORIZATION_REQUIRED/);
});

test('DOC133 three-file inspection observes canonical return state and pending sibling without exporting its journal',async()=>{
 for(const returnState of ['INCIERTO','CONFIRMADO']){
  const scope=protocol.SCOPES[2],f=fixture(scope),stored={Estado:'INCIERTO',DocumentoId:scope.documentoId,InventarioId:scope.inventarioId};f.data[0][0].total_archivos='3';f.data[0][0].identidad_expediente_doc=JSON.stringify({OrigenLogico:'RA',NivelRef:'7',ExpedienteId:scope.expedienteId});
  Object.assign(f.data[1][0],{estado_efecto:'INCIERTO',intento_activo_id:scope.intentoId,resultado_doc:JSON.stringify(stored)});f.data[1].push({archivo_id:scope.terceroId,raiz_id:scope.raizId,cliente_archivo_id:'a3',estado_recepcion:'RECIBIDO',estado_efecto:'NO_INICIADO',intento_activo_id:null,resultado_doc:null});
  Object.assign(f.data[2][0],{estado:'INCIERTO',fin_utc:null,evidencia_doc:JSON.stringify(stored)});f.data[3]=[{evento_id:'200',accion:'OBSERVAR_RETORNO_DOCUMENTAL',codigo:'RETORNO_DOCUMENTAL_OBSERVADO',detalle_doc:JSON.stringify({Version:2,Fase:'RETORNO_OBSERVADO',Retorno:{Estado:returnState,DocumentoId:scope.documentoId,InventarioId:scope.inventarioId},PRIVATE:'PRIVATE'})}];f.data[5][0].documentoId=scope.documentoId;f.data[5][0].inventarioId=scope.inventarioId;
  const result=await protocol.inspect({scope,query:f.query});assert.equal(result.retornoObservadoEstado,returnState);assert.equal(result.retornoIdsCoinciden,true);assert.equal(result.terceroEstado,'NO_INICIADO');assert.equal(f.calls(),12);assert.doesNotMatch(JSON.stringify(result),/PRIVATE|detalle_doc/);
  f.data[1][2].estado_efecto='COMPLETADO';await assert.rejects(protocol.inspect({scope,query:f.query}),/PENDING_CHANGED/);
 }
});

test('DOC133 fixture read compares two bounded SELECT passes and keeps names and context private',async()=>{
 const f=fixture(),result=await protocol.inspect({scope:reader.SCOPE,query:f.query});assert.equal(f.calls(),12);assert.equal(result.status,'READ_COMPLETE_RESTORATION_FIXTURE');assert.equal(result.intentoEstado,'CONFIRMADO');assert.equal(result.gabineteTieneNombre,false);assert.equal(result.indiceCoincideConOriginal,true);assert.equal(result.listadoCoincideConOriginal,true);assert.equal(result.reparacionEjecutada,false);assert.equal(result.pdfBytesVerified,false);assert.doesNotMatch(JSON.stringify(result),/PRIVATE|Órdenes/);assert.ok(f.statements[5].includes('CONVERT('));
});
test('DOC133 fixture read rejects another owner, attempt or duplicate identity before reporting a result',async()=>{
 for(const change of [f=>{const c=JSON.parse(f.data[0][0].contexto_doc);c.UsuarioRef='142';f.data[0][0].contexto_doc=JSON.stringify(c);},f=>{f.data[2][0].archivo_id='14966';},f=>{f.data[1][1].resultado_doc=f.data[1][0].resultado_doc;}]){const f=fixture();change(f);await assert.rejects(protocol.inspect({scope:reader.SCOPE,query:f.query}),/DOC133_FIXTURE_READ_/);}
});
test('DOC133 fixture read rejects data changed between passes and preserves true text differences',async()=>{
 const f=fixture(),query=f.query;let calls=0;
 await assert.rejects(protocol.inspect({scope:reader.SCOPE,query:async(...args)=>{if(calls++===6)f.data[0][0].revision++;return query(...args);}}),/VIEW_CHANGED/);
 const g=fixture();g.data[5][0].indice='different-private-name.pdf';const result=await protocol.inspect({scope:reader.SCOPE,query:g.query});assert.equal(result.indiceCoincideConOriginal,false);assert.doesNotMatch(JSON.stringify(result),/different-private-name/);
});
test('DOC133 fixture read authorization binds the exact new window, source manifest and zero mutation budget',()=>{
 const m={windowId:'a'.repeat(32),kind:'SQL_READ_ONLY_RESTORATION_FIXTURE',scope:reader.SCOPE,maximum:protocol.MAXIMUM},hash='b'.repeat(64),a={version:1,authorized:true,windowId:m.windowId,kind:m.kind,environment:'LOCAL',manifestSha256:hash,scope:reader.SCOPE,maximum:protocol.MAXIMUM};reader.authorize(m,a,hash);
 for(const change of [{authorized:false},{windowId:'c'.repeat(32)},{maximum:{...protocol.MAXIMUM,mutations:1}},{scope:{...reader.SCOPE,loteId:'76'}},{manifestSha256:'d'.repeat(64)}])assert.throws(()=>reader.authorize(m,{...a,...change},hash),/AUTHORIZATION_REQUIRED/);
});
test('DOC133 fixture reader uses a valid shared ODBC prefix and every query passes its actual transport guards',async()=>{
 const f=fixture(),odbc=require('../tools/e2e/scripts/support/doc32-e2e-odbc.cjs'),environment=reader.queryEnvironment({user:'synthetic-test-user',password:'synthetic-test-value'});assert.equal(odbc.assertDsn(environment,reader.QUERY_PREFIX),'MembershipUsers');
 const result=await protocol.inspect({scope:reader.SCOPE,query:(sql,params)=>odbc.queryRows(sql,params,environment,reader.QUERY_PREFIX,{execute:async(command,args,options)=>{assert.equal(command,'powershell.exe');assert.ok(options.env[reader.QUERY_PREFIX+'_SELECT_PARAMETERS']);return{stdout:JSON.stringify(await f.query(sql,params))};}})});
 assert.equal(result.passes,2);assert.equal(f.calls(),12);
});
