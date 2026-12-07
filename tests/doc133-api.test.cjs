'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const factory=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js');
const request=()=>({loteId:'76',intentoId:'20163',revisionLoteEsperada:10,revisionArchivoEsperada:5});
const query=()=>({loteId:'76',raizId:'99',archivoId:'10213',intentoId:'20163',revisionLote:10,revisionArchivo:5,faseObservada:'PREPARADO',creacionConfirmada:true,cierreDisponible:true,motivo:'PREPARADO_CANDIDATO'});
const result=()=>({loteId:'76',intentoId:'20163',fase:'ALMACENAR',estado:'RECHAZADO',codigo:'EJECUCION_CERRADA_SIN_INVOCACION',resuelta:true,repeticion:false,cierreSinInvocacion:true,documentoConfirmado:false,expedienteId:'60',relacionNivelId:'70',gabineteId:'10',documentoId:null,inventarioId:null});
function fixture(data,options={}){
 const calls=[];
 class XHR{constructor(){this.upload={};this.headers={};}open(method,url){this.method=method;this.url=url;}setRequestHeader(k,v){this.headers[k]=v;}abort(){if(this.onabort)this.onabort();}send(body){calls.push({body:JSON.parse(body),headers:this.headers,url:this.url,method:this.method});queueMicrotask(()=>{if(options.lost){this.status=0;this.onerror();return;}this.status=200;this.responseText=JSON.stringify({ok:true,codigo:options.code||data.codigo||'OK',mensaje:'Synthetic',incidencias:[],datos:data});this.onload();});}}
 return {calls,client:factory({XMLHttpRequest:XHR}).crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic-test-only'})};
}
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
