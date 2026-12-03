'use strict';
// Subrecorrido del runner DOC111/132. No crea sesión, transporte ni recursos.
const crypto=require('node:crypto');
const check=(value,code)=>{if(!value)throw Error('DOC132_INDICES_'+code);};
const id=value=>typeof value==='string'&&/^[1-9][0-9]{0,9}$/.test(value)&&BigInt(value)<=4294967295n;
const hash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const key=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(value);
const revision=value=>Number.isInteger(value)&&value>0&&value<4294967294;
const version=value=>Number.isInteger(value)&&value>=0&&value<4294967293;
function closed(value,fields){check(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>fields.includes(k)),'CONTRACT_INVALID');}
function request(value,mutation=false){
 const fields=mutation?['loteId','archivoId','revisionArchivoEsperada','revisionLoteEsperada','versionIndicesEsperada','versionNombreEsperada','claveOperacion','motivo','cambios','nombrePropuesto']:['loteId','archivoId','claveOperacion'];
 closed(value,fields);check(id(value.loteId)&&id(value.archivoId),'CONTRACT_INVALID');
 if(!mutation){check(value.claveOperacion==null||key(value.claveOperacion),'CONTRACT_INVALID');return {loteId:value.loteId,archivoId:value.archivoId,claveOperacion:value.claveOperacion??null};}
 check(['revisionArchivoEsperada','revisionLoteEsperada'].every(k=>revision(value[k]))&&['versionIndicesEsperada','versionNombreEsperada'].every(k=>version(value[k]))&&key(value.claveOperacion)&&typeof value.motivo==='string'&&value.motivo.trim().length>0&&value.motivo.length<=500&&!/[\u0000-\u001f\u007f]/.test(value.motivo),'CONTRACT_INVALID');
 check(Array.isArray(value.cambios)&&value.cambios.length>0&&value.cambios.length<=128,'CONTRACT_INVALID');
 const seen=new Set(),changes=value.cambios.map(c=>{closed(c,['destinoRef','capacidadEsperada','valorAnteriorEsperado','valorPropuesto']);check(id(c.destinoRef)&&hash(c.capacidadEsperada)&&!seen.has(c.destinoRef)&&['valorAnteriorEsperado','valorPropuesto'].every(k=>typeof c[k]==='string'&&c[k].length<=4096)&&c.valorAnteriorEsperado!==c.valorPropuesto,'CONTRACT_INVALID');seen.add(c.destinoRef);return {...c};}).sort((a,b)=>a.destinoRef<b.destinoRef?-1:a.destinoRef>b.destinoRef?1:0);
 check(value.nombrePropuesto==null||typeof value.nombrePropuesto==='string'&&value.nombrePropuesto.length<=160&&/\.pdf$/i.test(value.nombrePropuesto)&&!/[\\/<>:"|?*'\u0000-\u001f]/.test(value.nombrePropuesto),'CONTRACT_INVALID');
 return {...value,cambios:changes,nombrePropuesto:value.nombrePropuesto??null};
}
function digest(value){return crypto.createHash('sha256').update(JSON.stringify(request(value,true))).digest('hex');}
function assertScope(authorization,value,mutation=false){
 const scope=authorization?.indicesCorrection;
 check(authorization?.environment===true&&authorization.account===true&&authorization.select===true&&scope?.issueKey==='DOC-132'&&/^[a-f0-9]{32}$/.test(scope.windowId||'')&&authorization.indicesWindow===scope.windowId&&scope.loteId===value.loteId&&scope.archivoId===value.archivoId,'AUTHORIZATION_REQUIRED');
 if(mutation)check(authorization.effects===true&&authorization.discardable===true&&scope.write===true&&scope.requestSha256===digest(value),'WRITE_AUTHORIZATION_REQUIRED');
}
function response(data,value,mutation=false){
 check(data&&typeof data==='object'&&!Array.isArray(data),'RESPONSE_INVALID');
 if(mutation){check(data.claveOperacion===value.claveOperacion&&data.archivoId===value.archivoId&&data.versionIndices===value.versionIndicesEsperada+1&&data.versionNombre===value.versionNombreEsperada+(value.nombrePropuesto===null?0:1)&&data.revisionArchivo===value.revisionArchivoEsperada+1&&data.revisionLote===value.revisionLoteEsperada+1,'RESPONSE_INVALID');}
 else{check(data.loteId===value.loteId&&data.archivoId===value.archivoId&&typeof data.elegible==='boolean'&&Array.isArray(data.campos)&&data.campos.length<=128&&version(data.versionNombre)&&version(data.versionIndices)&&revision(data.revisionArchivo)&&revision(data.revisionLote),'RESPONSE_INVALID');}
 return data;
}
async function runCorrection({driver,controls,request:input,authorization}){
 const command=request(input,true);assertScope(authorization,command,true);
 const before=await controls.snapshotIndices(command.loteId,command.archivoId);
 const result=response(await driver.request('CorregirIndicesArchivo',command),command,true);
 const read=response(await driver.request('ConsultarCorreccionIndices',{loteId:command.loteId,archivoId:command.archivoId,claveOperacion:command.claveOperacion}),command,false);
 const after=await controls.snapshotIndices(command.loteId,command.archivoId);
 check(JSON.stringify(before.original)===JSON.stringify(after.original)&&JSON.stringify(before.intentos)===JSON.stringify(after.intentos)&&before.detencion===after.detencion&&JSON.stringify(before.indicesVinculos)===JSON.stringify(after.indicesVinculos),'ORIGINAL_OR_EFFECT_CHANGED');
 check(after.indicesCorrecciones.length===before.indicesCorrecciones.length+1&&after.correcciones.length===before.correcciones.length+(command.nombrePropuesto===null?0:1)&&read.resultadoOperacion?.claveOperacion===command.claveOperacion,'CORRECTION_NOT_PERSISTED');
 const record=JSON.parse(after.indicesCorrecciones.at(-1).datos_doc);
 check(record.ClaveOperacion===command.claveOperacion&&record.Indices?.Version===result.versionIndices&&command.cambios.every(c=>record.Indices.Valores.some(v=>v.DestinoRef===c.destinoRef&&v.Valor===c.valorPropuesto&&v.CapacidadHash===c.capacidadEsperada)),'VALUES_NOT_PERSISTED');
 return {status:'PASS',corrections:1,documentWrites:0,resumeRequests:0};
}
module.exports={request,digest,assertScope,response,runCorrection};
