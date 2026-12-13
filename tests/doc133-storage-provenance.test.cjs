'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{verify}=require('../tools/diagnostico/verify-doc133-storage-provenance.cjs');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
test('DOC133 provenance identifies only the seven historical observer lines and keeps both policy gates closed',()=>{
 const r=verify(root,{acceptance:null});assert.equal(r.status,'PREEXISTING_DOC132_EXCEPTION_NOT_ACCEPTED');assert.equal(r.exactSevenLineOrigin,true);assert.equal(r.sameWriterSinceDoc132,true);assert.equal(r.otherFrozenTargetsPass,true);assert.equal(r.frozenGuardPass,false);assert.equal(r.exceptionAccepted,false);assert.equal(r.deploymentAllowed,false);
});
test('DOC133 exact user acceptance records a known FAIL disposition without authorizing deployment or changing the baseline',()=>{
 const baseline=read('Doc/Diagnostico/radicacion-interna/almacenamiento-intocable-baseline.json'),writer=read('workflow/ClassAlmacenamiento.vb'),r=verify(root);
 assert.equal(r.status,'PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED');assert.equal(r.frozenGuardPass,false);assert.equal(r.freezeFailures.length,2);assert.equal(r.exceptionAccepted,true);assert.equal(r.dispositionAccepted,true);assert.equal(r.deploymentAllowed,false);assert.equal(read('Doc/Diagnostico/radicacion-interna/almacenamiento-intocable-baseline.json'),baseline);assert.equal(read('workflow/ClassAlmacenamiento.vb'),writer);
});
test('DOC133 acceptance refuses widened scope, altered hashes, missing attribution or hidden original failure',()=>{
 const accepted=JSON.parse(read('Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/16-ExcepcionHistoricaAceptada.json'));
 for(const patch of [{allowsDeployment:true},{allowsBusinessEffects:true},{permittedAddedLines:8},{writerCommit:'0'.repeat(40)},{baselineNormalizedSha256:'0'.repeat(64)},{acceptedBy:'automation'},{originalFailureMustRemainVisible:false},{extra:true}]){const r=verify(root,{acceptance:{...accepted,...patch}});assert.equal(r.exceptionAccepted,false);assert.equal(r.dispositionAccepted,false);assert.equal(r.deploymentAllowed,false);}
});
test('DOC133 provenance rejects any additional writer change and any other protected function change',()=>{
 for(const target of ['workflow/ClassAlmacenamiento.vb','Gestion/ClassGaProducionDocumental.vb']){
  const r=verify(root,{readCurrent:file=>{const text=read(file);if(file!==target)return text;return file===target&&target.startsWith('workflow/')?text+"\n' unexpected change\n":text.replace(/(Function Retorna_parametros_almacenamiento_documento_radicado_interno[^\r\n]*)/i,"$1 ' changed");}});
  assert.equal(r.status,'UNRECOGNIZED_PROTECTED_CHANGE');assert.equal(r.deploymentAllowed,false);
 }
});
test('DOC133 accepted exception does not authorize removing the historical observer to make the original guard pass',()=>{
 const frozen=require('node:child_process').execFileSync('git',['show','95d7c8d377a960e551b62757c21c50d441e205d5:workflow/ClassAlmacenamiento.vb'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
 const r=verify(root,{readCurrent:file=>file==='workflow/ClassAlmacenamiento.vb'?frozen:read(file)});assert.equal(r.frozenGuardPass,true);assert.equal(r.status,'ACCEPTED_SOURCE_CHANGED');assert.equal(r.dispositionAccepted,false);assert.equal(r.deploymentAllowed,false);
});
