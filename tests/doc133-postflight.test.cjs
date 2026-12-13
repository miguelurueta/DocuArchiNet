'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{verify}=require('../tools/e2e/tests/support/doc133-postflight.cjs');
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const result=id=>({Estado:'CONFIRMADO',DocumentoId:id,InventarioId:String(Number(id)+1000)}),files=['10589','10590'].map((id,i)=>({archivo_id:id,raiz_id:'100',estado_efecto:'COMPLETADO',estado_recepcion:'RECIBIDO',intento_activo_id:null,resultado_doc:JSON.stringify(result(String(800+i)))}));
 return{lot:{estado:'COMPLETADO',detencion_solicitada:0,contexto_doc:JSON.stringify({UsuarioRef:'141',AmbitoRef:'2',NivelRef:'7'})},roots:[{raiz_id:'100',identidad_expediente_doc:JSON.stringify({ExpedienteId:'718',RelacionNivelId:'1142'})}],files,attempts:[...['20168','20169'].map(id=>({intento_id:id,archivo_id:'10589',fase:'ALMACENAR',estado:'RECHAZADO',fin_utc:'date'})),...files.map((f,i)=>({intento_id:i?'20167':'20170',archivo_id:f.archivo_id,fase:'ALMACENAR',estado:'CONFIRMADO',fin_utc:'date',evidencia_doc:f.resultado_doc}))],events:['20168','20169'].map(id=>({intento_id:id,accion:'RECUPERAR_PREPARADO_V1',codigo:'EJECUCION_CERRADA_SIN_INVOCACION'}))};
}
function run(view,physical=[]){return verify({query:()=>assert.fail('No direct SQL in fixture'),profile:{expectations:[{}]},fixtureRunId:'f'.repeat(32),controls:{snapshot:async id=>{assert.equal(id,'77');return view;},verifySelectedDocument:async(v,root,r,e,name)=>{physical.push({root,r,name});return{knownIdsVerified:true};}}});}
test('DOC133 read-only postflight certifies both physical IDs and one selected confirmed storage without replaying effects',async()=>{
 const physical=[],view=fixture(),before=clone(view),r=await run(view,physical);assert.equal(r.status,'PASS');assert.equal(r.documents[0].intentoId,'20170');assert.equal(r.documents.length,2);assert.equal(physical.length,2);assert.deepEqual(view,before);assert.equal(r.mutations,0);assert.equal(r.http,0);
});
test('DOC133 read-only postflight refuses another attempt, unconfirmed lot, missing closure or divergent result',async()=>{
 for(const alter of [v=>v.lot.estado='PARCIAL',v=>v.lot.detencion_solicitada=1,v=>v.events.pop(),v=>v.files[0].intento_activo_id='20171',v=>v.attempts.push({...v.attempts[2],intento_id:'20171'}),v=>v.attempts[2].evidencia_doc='{}',v=>v.roots[0].raiz_id='99']){const view=fixture();alter(view);await assert.rejects(run(view));}
});
