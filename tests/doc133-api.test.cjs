'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const factory=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js');
const request=()=>({loteId:'76',intentoId:'20163',revisionLoteEsperada:10,revisionArchivoEsperada:5});
const query=()=>({loteId:'76',raizId:'99',archivoId:'10213',intentoId:'20163',revisionLote:10,revisionArchivo:5,faseObservada:'PREPARADO',creacionConfirmada:true,cierreDisponible:true,motivo:'PREPARADO_CANDIDATO'});
const result=()=>({loteId:'76',intentoId:'20163',fase:'ALMACENAR',estado:'RECHAZADO',codigo:'EJECUCION_CERRADA_SIN_INVOCACION',resuelta:true,repeticion:false,cierreSinInvocacion:true,documentoConfirmado:false,expedienteId:'60',relacionNivelId:'70',gabineteId:'10',documentoId:null,inventarioId:null});
function fixture(data,options={}){
 const calls=[];
 class XHR{constructor(){this.upload={};this.headers={};}open(method,url){this.method=method;this.url=url;}setRequestHeader(k,v){this.headers[k]=v;}abort(){if(this.onabort)this.onabort();}send(body){calls.push({body:JSON.parse(body),headers:this.headers,url:this.url,method:this.method});queueMicrotask(()=>{if(options.lost){this.status=0;this.onerror();return;}this.status=200;this.responseText=JSON.stringify({ok:true,codigo:options.code||data&&data.codigo||'OK',mensaje:'Synthetic',incidencias:[],datos:data});this.onload();});}}
 return {calls,client:factory({XMLHttpRequest:XHR}).crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic-test-only'})};
}

function documentReview(){return {loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',revisionLote:10,revisionRaiz:4,revisionArchivo:6,completa:true,coincide:false,codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',capacidadMetadatos:true,motivoCapacidad:'CAPACIDAD_DOCUMENTAL_VERIFICADA',diferencias:[{clave:'nombre_indice',campo:'DOCUMENTO:INCORPORACION',actual:'aâb.pdf',esperado:'a—b.pdf'}],observacion:'opaque-observation',caducaUtc:'2026-12-09T20:05:00.0000000Z'};}
const reviewRequest=()=>({loteId:'76',intentoId:'19093',revisionEsperada:10});
const continuityRequest=()=>({loteId:'76',revisionEsperada:10,pagina:1,tamanoPagina:25,archivoId:null});
const continuityQuery=()=>({loteId:'76',revisionLote:10,estado:'PENDIENTE_VERIFICACION',detencionSolicitada:true,pagina:1,tamanoPagina:25,hayMas:false,puedeContinuar:true,motivo:null,excluidos:['9678'],recursos:[{archivoId:'10213',raizId:'99',revisionArchivo:6,revisionRaiz:3,elegible:true,motivo:null}],observacion:'opaque-continuity',caducaUtc:'2099-01-01T00:00:00Z'});
const continuityMutation=()=>({...continuityRequest(),observacion:'opaque-continuity',claveOperacion:'b'.repeat(32)});
const continuityResult=()=>({loteId:'76',claveOperacion:'b'.repeat(32),revisionLote:11,estado:'PENDIENTE_VERIFICACION',detencionSolicitada:false,repeticion:false});
test('DOC133 continuity API: bounded closed contracts distinguish query, control and durable lookup',async()=>{
 for(const [op,r,d] of [['ConsultarContinuidadSegura',continuityRequest(),continuityQuery()],['ContinuarPendientesSeguros',continuityMutation(),continuityResult()],['ConsultarResultadoContinuidad',{loteId:'76',claveOperacion:'b'.repeat(32)},{...continuityResult(),repeticion:true}],['ConsultarResultadoContinuidad',{loteId:'76',claveOperacion:'b'.repeat(32)},null]]){
  const f=fixture(d);assert.deepEqual(await f.client.invocar(op,r),d);assert.equal(f.calls.length,1);assert.deepEqual(f.calls[0].body,{solicitud:r});
 }
});
test('DOC133 continuity API: untrusted scope, pagination and observation never reach transport',async()=>{
 for(const mutate of [r=>r.sql='forged',r=>r.archivoId='010213',r=>r.pagina=0,r=>r.tamanoPagina=26,r=>r.revisionEsperada='10',r=>r.revisionEsperada=4294967294,r=>r.observacion='',r=>r.claveOperacion='B'.repeat(32),r=>{r.archivoId='10213';r.pagina=2;}]){
  const f=fixture(continuityResult()),r=continuityMutation();mutate(r);await assert.rejects(f.client.invocar('ContinuarPendientesSeguros',r),e=>e.codigo==='SOLICITUD_INVALIDA');assert.equal(f.calls.length,0);
 }
});
test('DOC133 continuity API: contradictory capabilities cannot authorize another file',async()=>{
 for(const mutate of [d=>d.estado='UNKNOWN',d=>d.revisionLote++,d=>d.loteId='77',d=>d.caducaUtc=2026,d=>d.motivo='DENEGADO',d=>d.detencionSolicitada=false,d=>d.excluidos.push('9678'),d=>d.excluidos.push('10213'),d=>d.recursos.push(d.recursos[0]),d=>d.recursos[0].revisionRaiz=0,d=>d.recursos[0].motivo='DENEGADO',d=>d.recursos[0].sql='forged',d=>d.recursos=[]]){
  const d=continuityQuery();mutate(d);const f=fixture(d);await assert.rejects(f.client.invocar('ConsultarContinuidadSegura',continuityRequest()),e=>e.codigo==='RESPUESTA_INVALIDA'&&!e.resultadoIncierto);
 }
 const f=fixture(continuityQuery());await assert.rejects(f.client.invocar('ConsultarContinuidadSegura',{...continuityRequest(),archivoId:'10214'}),e=>e.codigo==='RESPUESTA_INVALIDA');
});
test('DOC133 continuity API: lost or contradictory acknowledgement stays uncertain without retry',async()=>{
 for(const mutate of [d=>d.revisionLote++,d=>d.detencionSolicitada=true,d=>d.estado='COMPLETADO',d=>d.claveOperacion='c'.repeat(32),d=>d.documentoId='11455']){
  const d=continuityResult();mutate(d);const f=fixture(d);await assert.rejects(f.client.invocar('ContinuarPendientesSeguros',continuityMutation()),e=>e.codigo==='RESPUESTA_INVALIDA'&&e.resultadoIncierto);assert.equal(f.calls.length,1);
 }
 for(const op of ['ConsultarContinuidadSegura','ContinuarPendientesSeguros','ConsultarResultadoContinuidad']){
  const f=fixture(null,{lost:true});await assert.rejects(f.client.invocar(op,op==='ConsultarContinuidadSegura'?continuityRequest():op==='ContinuarPendientesSeguros'?continuityMutation():{loteId:'76',claveOperacion:'b'.repeat(32)}),e=>!!e.resultadoIncierto===(op==='ContinuarPendientesSeguros'));assert.equal(f.calls.length,1);
 }
});
test('DOC133 review API: closed scoped query preserves exact private text and null without mutation retry',async()=>{
 const d=documentReview();d.diferencias.push({clave:'nombre',campo:'DOCUMENTO:NOMBRE_TECNICO',actual:null,esperado:'a  b.pdf'});
 const f=fixture(d);assert.deepEqual(await f.client.invocar('ConsultarRevisionDocumento',reviewRequest()),d);assert.equal(f.calls.length,1);assert.equal(f.calls[0].headers['X-Importacion-Carpetas-CSRF'],'synthetic-test-only');
 const lost=fixture(d,{lost:true});await assert.rejects(lost.client.invocar('ConsultarRevisionDocumento',reviewRequest()),e=>!e.resultadoIncierto);assert.equal(lost.calls.length,1);
});
test('DOC133 review API: forged input and contradictory or excessive reports are rejected',async()=>{
 for(const mutate of [r=>r.sql='forged',r=>r.expected='forged',r=>r.revisionEsperada='10',r=>r.intentoId='019093']){const f=fixture(documentReview()),r=reviewRequest();mutate(r);await assert.rejects(f.client.invocar('ConsultarRevisionDocumento',r),e=>e.codigo==='SOLICITUD_INVALIDA');assert.equal(f.calls.length,0);}
 for(const mutate of [d=>d.archivoId='0',d=>d.intentoId='19094',d=>d.revisionLote=11,d=>d.completa=false,d=>d.coincide=true,d=>d.diferencias.push(d.diferencias[0]),d=>d.diferencias[0].actual='a'.repeat(4097),d=>d.observacion='',d=>d.caducaUtc='invalid',d=>d.reparar=true]){const d=documentReview();mutate(d);const f=fixture(d);await assert.rejects(f.client.invocar('ConsultarRevisionDocumento',reviewRequest()),e=>e.codigo==='RESPUESTA_INVALIDA'&&!e.resultadoIncierto);assert.equal(f.calls.length,1);}
});
test('DOC133 API: consulta y cierre usan transporte CSRF existente con contrato cerrado',async()=>{
 for(const [op,data] of [['ConsultarRecuperacionDocumentoV2',query()],['RecuperarDocumentoV2',result()]]){
  const f=fixture(data),r=await f.client.invocar(op,request());assert.deepEqual(r,data);assert.equal(f.calls.length,1);assert.deepEqual(f.calls[0].body,{solicitud:request()});assert.equal(f.calls[0].headers['X-Importacion-Carpetas-CSRF'],'synthetic-test-only');
 }
});
test('DOC133 API: evidencia o revisiones no canónicas no alcanzan transporte',async()=>{
 const mutations=[r=>r.ruta='forged',r=>r.evidencia={},r=>r.intentoId='020163',r=>r.revisionLoteEsperada='10',r=>r.revisionArchivoEsperada=0,r=>r.loteId=76];
 for(const mutate of mutations){const f=fixture(result()),r=request();mutate(r);await assert.rejects(f.client.invocar('RecuperarDocumentoV2',r),e=>e.codigo==='SOLICITUD_INVALIDA');assert.equal(f.calls.length,0);}
});
test('DOC133 API: consulta favorable exige fase, creación y revisiones coincidentes',async()=>{
 for(const mutate of [d=>d.faseObservada='AUTORIZADO',d=>d.creacionConfirmada=false,d=>d.revisionArchivo=6,d=>d.motivo='OPERACION_ACTIVA',d=>d.Prueba='private']){
  const d=query();mutate(d);const f=fixture(d);await assert.rejects(f.client.invocar('ConsultarRecuperacionDocumentoV2',request()),e=>e.codigo==='RESPUESTA_INVALIDA'&&!e.resultadoIncierto);assert.equal(f.calls.length,1);
 }
});
test('DOC133 API: acuse contradictorio o ajeno conserva incertidumbre sin retry',async()=>{
 for(const mutate of [d=>d.intentoId='20164',d=>d.resuelta=false,d=>d.documentoConfirmado=true,d=>d.documentoId='900',d=>d.tokenReclamacion='private']){
  const d=result();mutate(d);const f=fixture(d);await assert.rejects(f.client.invocar('RecuperarDocumentoV2',request()),e=>e.codigo==='RESPUESTA_INVALIDA'&&e.resultadoIncierto);assert.equal(f.calls.length,1);
 }
});
test('DOC133 API: código exterior y respuesta perdida nunca disparan otro cierre',async()=>{
 for(const options of [{lost:true},{code:'OK'}]){const f=fixture(result(),options);await assert.rejects(f.client.invocar('RecuperarDocumentoV2',request()),e=>e.resultadoIncierto);assert.equal(f.calls.length,1);}
});
