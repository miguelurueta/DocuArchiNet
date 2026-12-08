'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{verify}=require('../tools/diagnostico/verify-doc133-storage-provenance.cjs');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
test('DOC133 provenance identifies only the seven historical observer lines and keeps both policy gates closed',()=>{
 const r=verify(root);assert.equal(r.status,'PREEXISTING_DOC132_EXCEPTION_NOT_ACCEPTED');assert.equal(r.exactSevenLineOrigin,true);assert.equal(r.sameWriterSinceDoc132,true);assert.equal(r.otherFrozenTargetsPass,true);assert.equal(r.frozenGuardPass,false);assert.equal(r.exceptionAccepted,false);assert.equal(r.deploymentAllowed,false);
});
test('DOC133 provenance rejects any additional writer change and any other protected function change',()=>{
 for(const target of ['workflow/ClassAlmacenamiento.vb','Gestion/ClassGaProducionDocumental.vb']){
  const r=verify(root,{readCurrent:file=>{const text=read(file);if(file!==target)return text;return file===target&&target.startsWith('workflow/')?text+"\n' unexpected change\n":text.replace(/(Function Retorna_parametros_almacenamiento_documento_radicado_interno[^\r\n]*)/i,"$1 ' changed");}});
  assert.equal(r.status,'UNRECOGNIZED_PROTECTED_CHANGE');assert.equal(r.deploymentAllowed,false);
 }
});
