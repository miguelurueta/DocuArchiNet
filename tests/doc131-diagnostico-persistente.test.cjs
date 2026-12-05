'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const api=require('../js/gestion/ImportacionCarpetas/ImportacionCarpetasApi.js')({});
test('DOC131: verificación de pertenencia usa SELECT con FROM DUAL compatible con MySQL5.1',()=>{
 const source=fs.readFileSync('Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas/MySqlImportacionCarpetasRepository.Diagnostico.vb','utf8');
 assert.match(source,/"SELECT 1 AS autorizado FROM DUAL WHERE "/);
 assert.doesNotMatch(source,/"SELECT 1 AS autorizado WHERE "/);
});
const row=(id='9',extra={})=>({diagnosticoId:id,operacionId:'a'.repeat(32),ocurridoUtc:'2026-12-01T12:00:00.000Z',fase:'ALMACENAMIENTO',codigo:'NOMBRE_ARCHIVO_INVALIDO',clasificacion:'RECHAZO_CONOCIDO',certezaObservada:'NO_INICIADO',loteId:'20',archivoId:'30',raizId:'40',intentoId:null,planId:null,incidencias:[],...extra});
const page=(rows=[row()])=>({disponible:true,hastaId:'9',siguienteCursor:null,elementos:rows});
const request={nivelRef:'3',loteId:'20',tamanoPagina:20};

test('DOC131: proyección de historial excluye texto arbitrario y conserva recurso/certeza',()=>{
 const result=api.normalizarDiagnosticos(page([row('9',{mensaje:'PRIVATE_SQL_PATH_PASSWORD',incidencias:[{Codigo:'NOMBRE_ARCHIVO_INVALIDO',Mensaje:'PRIVATE_SQL_PATH_PASSWORD'},{Codigo:'PRIVATE_CODE',Mensaje:'PRIVATE_SQL_PATH_PASSWORD'}]})]),request);
 assert.equal(result.elementos[0].archivoId,'30');assert.equal(result.elementos[0].certezaObservada,'NO_INICIADO');assert.match(result.elementos[0].causa,/nombre del archivo/i);assert.doesNotMatch(JSON.stringify(result),/PRIVATE_/);
});
test('DOC131: confirmación observada no se presenta como un error interno',()=>{
 const result=api.normalizarDiagnosticos(page([row('9',{codigo:'OK',clasificacion:'RESULTADO_OBSERVADO',certezaObservada:'CONFIRMADO'})]),request);
 assert.equal(result.elementos[0].codigo,'OK');assert.match(result.elementos[0].causa,/fase observada quedó confirmada/);
});
test('DOC131: muestra la comprobación fallida y el punto sin publicar texto técnico arbitrario',()=>{
 const result=api.normalizarDiagnosticos(page([row('9',{codigo:'CONFLICTO_REVISION',certezaObservada:'INCIERTO',puntos:['VERIFICACION_DOCUMENTO','PRIVATE_SQL_PASSWORD','VERIFICACION_DOCUMENTO'],incidencias:[{Codigo:'NOMBRE_LISTADO_NO_CONFIRMADO',Campo:'almacenamiento',Mensaje:'PRIVATE_SQL_PASSWORD'}]})]),request).elementos[0];
 assert.deepEqual(result.puntos,[{codigo:'VERIFICACION_DOCUMENTO',descripcion:'Comprobación final del documento'}]);assert.match(result.incidencias[0].Mensaje,/nombre del listado/);assert.doesNotMatch(JSON.stringify(result),/PRIVATE_/);
});
test('DOC132: campo documental y archivo autorizado se muestran sin valores ni referencias inválidas',()=>{
 const result=api.normalizarDiagnosticos(page([row('9',{puntos:['VERIFICACION_ORIGINAL'],incidencias:[{Codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',Campo:'DOCUMENTO:NOMBRE_LISTADO',Mensaje:'PRIVATE_VALUE'},{Codigo:'ORIGINAL_COMPROBACION_FALLIDA',Campo:'ARCHIVO:31',Mensaje:'PRIVATE_PATH'},{Codigo:'ORIGINAL_COMPROBACION_FALLIDA',Campo:'ARCHIVO:4294967296',Mensaje:'PRIVATE_PATH'},{Codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',Campo:'PRIVATE_COLUMN',Mensaje:'PRIVATE_VALUE'}]})]),request).elementos[0];
 assert.match(result.incidencias[0].Mensaje,/Campo: Nombre del listado documental/);assert.equal(result.incidencias[0].Campo,'DOCUMENTO:NOMBRE_LISTADO');assert.match(result.incidencias[1].Mensaje,/Archivo 31/);assert.equal(result.incidencias[2].Campo,undefined);assert.equal(result.incidencias[3].Campo,undefined);assert.doesNotMatch(JSON.stringify(result),/PRIVATE_|4294967296/);assert.equal(result.puntos[0].descripcion,'Comprobación del original');
});
test('DOC132: el aviso inmediato conserva campo legible y acción sin necesitar abrir la historia',()=>{
 const error={codigo:'RESULTADO_INCIERTO',resultadoIncierto:true,incidencias:[{Codigo:'VALOR_DOCUMENTAL_NO_COINCIDE',Campo:'DOCUMENTO:NOMBRE_LISTADO',Mensaje:'PRIVATE_VALUE'}]};
 const text=api.describirError(error,{fase:'ALMACENAR',loteId:'20'}),detail=api.detalleOperacion(error,{fase:'ALMACENAR',tipo:'ARCHIVO',recursoId:'30',nombre:'archivo.pdf'});
 assert.match(text,/Campo: Nombre del listado documental/);assert.match(text,/sin volver a almacenar/);assert.equal(detail.incidencias[0].campo,'DOCUMENTO:NOMBRE_LISTADO');assert.doesNotMatch(JSON.stringify({text,detail}),/PRIVATE_/);
});
test('DOC131: rechaza historia cruzada, desordenada, duplicada y cursores incompatibles',()=>{
 for(const data of [page([row('9',{loteId:'21'})]),page([row('9'),row('9')]),page([row('8'),row('9')]),page([row('10')]),{...page(),siguienteCursor:'8'},{...page(),disponible:false}])assert.throws(()=>api.normalizarDiagnosticos(data,request));
 assert.throws(()=>api.normalizarDiagnosticos(page(),{...request,tipoRecurso:'ARCHIVO',recursoId:'31'}));
 assert.throws(()=>api.normalizarDiagnosticos(page(),{...request,antesDeId:'9',hastaId:'9'}));
});
test('DOC131: historial vacío no equivale a capacidad ausente',()=>{
 assert.deepEqual(api.normalizarDiagnosticos({disponible:true,elementos:[],hastaId:null,siguienteCursor:null},request),{disponible:true,elementos:[],hastaId:null,siguienteCursor:null});
 assert.equal(api.normalizarDiagnosticos({disponible:false,elementos:[],hastaId:null,siguienteCursor:null},request).disponible,false);
});
test('DOC131: consulta usa el transporte existente y un timeout no repite ni clasifica mutación',async()=>{
 let xhr,sends=0;const client=api.crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic',xhrFactory:()=>xhr={open(){},setRequestHeader(){},send(){sends++;}}});
 const promise=client.invocar('ConsultarDiagnosticosImportacion',request);const rejected=assert.rejects(promise,error=>error.codigo==='TIEMPO_AGOTADO'&&error.resultadoIncierto===false);xhr.ontimeout();await rejected;assert.equal(sends,1);
});
test('DOC131: fallo de persistencia aditivo conserva el dato de negocio de una respuesta anterior',async()=>{
 let xhr;const client=api.crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic',xhrFactory:()=>xhr={open(){},setRequestHeader(){},send(){}}});
 const pending=client.invocar('ConsultarLote',{loteId:'20'});xhr.status=200;xhr.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'PRIVATE_MESSAGE',datos:{loteId:'20',estado:'COMPLETADO'},incidencias:[],diagnostico:{operacionId:'a'.repeat(32),estadoPersistencia:'NO_CONFIRMADO'}});xhr.onload();
 assert.deepEqual(await pending,{loteId:'20',estado:'COMPLETADO'});assert.deepEqual(client.ultimoDiagnostico(),{operacionId:'a'.repeat(32),estadoPersistencia:'NO_CONFIRMADO'});
});
test('DOC131: fixture previo conserva plan y evidencia sintéticos de DOC130',()=>{
 const before=JSON.parse(fs.readFileSync('tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc130-compatibilidad.json','utf8'));
 const baseline=JSON.parse(fs.readFileSync('tests/Fixtures/ProduccionDocumental/ImportacionCarpetas/doc131-compatibilidad.json','utf8'));
 assert.deepEqual(baseline.Plan,before.Plan);assert.ok(before.V2);assert.deepEqual(baseline.V2,before.V2);assert.equal(baseline.envelope.ok,true);
});
test('DOC131: instalador tiene un CREATE y no modifica las tablas de control',()=>{
 const sql=fs.readFileSync('Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql/11-diagnostico-persistente-mysql51.sql','utf8');
 assert.equal((sql.match(/CREATE TABLE/gi)||[]).length,1);assert.doesNotMatch(sql,/FOREIGN KEY|\b(?:INSERT|UPDATE|DELETE|DROP|ALTER)\b/i);assert.match(sql,/ENGINE=InnoDB/);
});

test('DOC131: acuse de guardado perdido permite consultar historia por archivo sin reenviar ni necesitar la operación perdida',async()=>{
 const calls=[];let confirmedWrites=0;
 const observation=row('9',{codigo:'OK',clasificacion:'RESULTADO_OBSERVADO',certezaObservada:'CONFIRMADO'});
 const serverPage={disponible:true,hastaId:'9',siguienteCursor:null,elementos:[observation]};
 const client=api.crear({url:'/synthetic.asmx',uploadUrl:'/synthetic.ashx',token:'synthetic',xhrFactory:()=>({
  open(_method,url){this.operation=url.split('/').pop();},setRequestHeader(){},send(body){
   const request=JSON.parse(body).solicitud;calls.push({operation:this.operation,request});
   queueMicrotask(()=>{
    if(this.operation==='AvanzarLote'){confirmedWrites++;this.onerror();return;}
    assert.equal(this.operation,'ConsultarDiagnosticosImportacion');assert.equal(request.operacionId,undefined);
    this.status=200;this.responseText=JSON.stringify({ok:true,codigo:'OK',mensaje:'',incidencias:[],datos:serverPage});this.onload();
   });
  }
 })});
 const command={loteId:'20',recursoId:'30',fase:'ALMACENAR',revisionEsperada:1,claveOperacion:'synthetic-once'};
 await assert.rejects(client.invocar('AvanzarLote',command),error=>error.resultadoIncierto===true);
 const request={nivelRef:'7',loteId:'20',tipoRecurso:'ARCHIVO',recursoId:'30',tamanoPagina:20};
 const first=api.normalizarDiagnosticos(await client.invocar('ConsultarDiagnosticosImportacion',request),request);
 const second=api.normalizarDiagnosticos(await client.invocar('ConsultarDiagnosticosImportacion',request),request);
 assert.equal(first.elementos[0].certezaObservada,'CONFIRMADO');assert.equal(first.elementos[0].operacionId,observation.operacionId);
 assert.deepEqual(first,second);assert.equal(confirmedWrites,1);assert.deepEqual(calls.map(c=>c.operation),['AvanzarLote','ConsultarDiagnosticosImportacion','ConsultarDiagnosticosImportacion']);
});
