'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {compileBehaviorHarness}=require('./doc110-perfil-importacion-behavior.test.cjs');
const api=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js')({});
test('DOC136: fallos reales del staging sintético y registro privado acotado',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'doc136-diagnostics-'));try{
  const {exe}=compileBehaviorHarness(folder);const result=execFileSync(exe,['--doc136-diagnostics-only'],{encoding:'utf8',timeout:120000});
  assert.match(result,/DOC136 diagnostics native cases: 14/);console.log(result.trim());
 }finally{assert.ok(path.dirname(folder)===path.resolve(os.tmpdir())&&path.basename(folder).startsWith('doc136-diagnostics-'));fs.rmSync(folder,{recursive:true,force:true});}
});
test('DOC136: el cliente reconoce los puntos de recepción sin publicar texto arbitrario',()=>{
 const points=['RECEPCION_DIRECTORIO','RECEPCION_EXCLUSION','RECEPCION_CAPACIDAD','RECEPCION_APERTURA','RECEPCION_ESCRITURA','RECEPCION_VALIDACION','RECEPCION_RENOMBRADO','RECEPCION_RECLAMACION'];
 for(const point of points){
  const row={diagnosticoId:'9',operacionId:'a'.repeat(32),ocurridoUtc:'2026-12-01T12:00:00.000Z',fase:'RECEPCION',codigo:'CAPACIDAD_NO_DISPONIBLE',clasificacion:'FALLO_TECNICO',certezaObservada:'INCIERTO',loteId:'20',archivoId:'30',raizId:'40',intentoId:null,planId:null,incidencias:[{Codigo:'FALLO_ENTRADA_SALIDA',Mensaje:'PRIVATE_PASSWORD_PATH'}],puntos:[point,'PRIVATE_PASSWORD_PATH']};
  const result=api.normalizarDiagnosticos({disponible:true,hastaId:'9',siguienteCursor:null,elementos:[row]},{nivelRef:'3',loteId:'20',tamanoPagina:20}).elementos[0];
  assert.equal(result.puntos.length,1);assert.equal(result.puntos[0].codigo,point);assert.doesNotMatch(JSON.stringify(result),/PRIVATE_/);
 }
});
