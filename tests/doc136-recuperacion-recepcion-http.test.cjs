'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
const api=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js')({});
test('DOC136: endpoints ASMX con HTTP sintético, sesión y CSRF',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc136-receipt-http-'));try{
  const {exe}=compileBehaviorHarness(folder);const result=execFileSync(exe,['--doc136-receipt-recovery-http-only'],{encoding:'utf8',timeout:120000});assert.match(result,/DOC136 receipt recovery HTTP native cases: 16/);console.log(result.trim());
 }finally{assert.ok(path.dirname(folder)===path.resolve(os.tmpdir())&&path.basename(folder).startsWith('doc136-receipt-http-'));fs.rmSync(folder,{recursive:true,force:true});}
});
test('DOC136: transporte no repite una recuperación sin respuesta y permite consultar su clave',async()=>{
 const calls=[];const client=api.crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic',xhrFactory:()=>({
  open(method,url){this.operation=url.split('/').pop();assert.equal(method,'POST');},setRequestHeader(){},send(body){calls.push({operation:this.operation,request:JSON.parse(body).solicitud});queueMicrotask(()=>{if(this.operation==='RecuperarRecepcion'){this.onerror();return;}this.status=200;this.responseText=JSON.stringify({d:{ok:true,codigo:'OK',mensaje:'',incidencias:[],datos:{loteId:'20',archivoId:'30',claveOperacion:'once',estado:'REGISTRADO',resultado:{estado:'CERRADA_SIN_EFECTOS'}}}});this.onload();});}
 })});
 await assert.rejects(client.invocar('RecuperarRecepcion',{loteId:'20',archivoId:'30',intentoId:'50',revisionLoteEsperada:2,revisionArchivoEsperada:2,claveOperacion:'once',accion:'CERRAR_SIN_EFECTOS'}),e=>e.resultadoIncierto===true&&e.fase==='RECEPCION');
 assert.equal(calls.length,1);const result=await client.invocar('ConsultarResultadoRecuperacionRecepcion',{loteId:'20',archivoId:'30',claveOperacion:'once'});assert.equal(result.estado,'REGISTRADO');assert.deepEqual(calls.map(c=>c.operation),['RecuperarRecepcion','ConsultarResultadoRecuperacionRecepcion']);assert.equal(calls[1].request.claveOperacion,'once');
});
test('DOC136: fallo de consulta de capacidad no se interpreta como mutación incierta',async()=>{
 const client=api.crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic',xhrFactory:()=>({open(){},setRequestHeader(){},send(){queueMicrotask(()=>this.onerror());}})});
 await assert.rejects(client.invocar('ConsultarRecuperacionRecepcion',{loteId:'20',archivoId:'30'}),e=>e.resultadoIncierto===false&&e.fase==='RECEPCION');
});
