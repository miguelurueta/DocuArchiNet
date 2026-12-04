'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const candidate=require('../tools/e2e/scripts/support/doc132-reception-candidate.cjs');
const scope=()=>({issueKey:'DOC-132',scenario:'RECEPTION-INDEPENDENT',windowId:'a'.repeat(32),rootName:'DOC132R'+'a'.repeat(12),fileNames:['225-DOC132-7000000001-MODELOPRUEBA.pdf','225-DOC132-7000000002-MODELOPRUEBA.pdf'],contentSha256:'a'.repeat(64),bytes:'677',expiresUtc:'2099-12-04T16:00:00.0000000Z'});
test('DOC132 recepción: overlay sólo sustituye el enlace V2 y reutiliza decorador DOC118',()=>{
 const source=fs.readFileSync(path.join(candidate.ROOT,candidate.BINDING),'utf8'),overlay=candidate.overlay(source);
 assert.equal(overlay.includes('doc132Fault.Decorar(_persistencia)'),true);assert.equal(overlay.includes('If doc132Fault Is Nothing Then Return _adaptador.AlmacenarV2'),true);
 assert.throws(()=>candidate.overlay(source+source),/BINDING_CHANGED/);assert.throws(()=>candidate.overlay('changed'),/BINDING_CHANGED/);
 const rendered=candidate.render(scope(),'D:\\unit\\marker');assert.equal(rendered.includes('__RUN__'),false);assert.equal(rendered.includes('New Doc118PerdidaAcuseV2("DOC118-V2-" & Run, "OBSERVAR"'),true);
 assert.throws(()=>candidate.validateScope({...scope(),fileNames:scope().fileNames.toReversed()}),/FIXTURE_INVALID/);assert.throws(()=>candidate.validateScope({...scope(),extra:true}),/SCOPE_INVALID/);assert.throws(()=>candidate.generate(path.join(candidate.ROOT,'outside-temp'),scope()),/FRESH_DIRECTORY_REQUIRED/);
});
test('DOC132 recepción: guardia y claim ejecutados en .NET con modelos reales, sin efectos externos',()=>{
 const dir=fs.mkdtempSync(path.join(candidate.ROOT,'.tmp/doc132-reception-native-')),marker=path.join(dir,'markers');fs.mkdirSync(marker);
 const source=path.join(dir,'Doc132ReceptionAckBinding.vb'),manifest=path.join(dir,'scope.json');fs.writeFileSync(source,candidate.render(scope(),marker));fs.writeFileSync(manifest,JSON.stringify(scope()));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir,{librarySources:[source],testSources:['tests/Doc132ReceptionBindingTests.cs'],mainType:'Doc132ReceptionBindingTests'});
 const output=cp.execFileSync(exe,[manifest,marker],{cwd:dir,encoding:'utf8'});fs.writeFileSync(path.join(dir,'native.log'),output);assert.match(output,/8 scope\/claim cases passed/);
});
test('DOC132 recepción: runtime exige concesión y rutas locales; ventana vencida no llega a IIS',async()=>{
 const runtime=require('../tools/e2e/scripts/support/doc132-reception-runtime.cjs'),folder=fs.mkdtempSync(path.join(candidate.ROOT,'.tmp/doc132-reception-runtime-check-')),file=path.join(folder,'runtime.json');
 const m={issueKey:'DOC-132',scope:{...scope(),expiresUtc:'2020-12-04T16:00:00.0000000Z'},authorization:true,runtimeActivationAuthorized:true,effectsAuthorized:true,maximumRuntimeSeconds:600,runtimeRoot:candidate.ROOT,originalSha256:'1ecb1c7ea8eeeb80386474c9868befd846979cefc9fa78452d317694897b7969',candidateSha256:'b'.repeat(64),head:'c'.repeat(40),candidatePath:path.join(folder,'candidate.dll'),backupPath:path.join(folder,'backup.dll'),reserveBackupPath:path.join(folder,'reserve.dll'),leaseJournal:path.join(folder,'lease.json'),buildResult:path.join(folder,'build.json'),profilePath:path.join(folder,'profile.json'),markerDirectory:path.join(candidate.ROOT,'App_Data','DOC132-RECEPTION-'+scope().windowId)};
 const save=x=>fs.writeFileSync(file,JSON.stringify(x));save(m);assert.equal(runtime.load(file).maximumRuntimeSeconds,600);await assert.rejects(runtime.start(file),/EXPIRED_OR_SHORT_WINDOW/);assert.equal(fs.existsSync(m.leaseJournal),false);
 save({...m,authorization:false});assert.throws(()=>runtime.load(file),/AUTHORIZATION_REQUIRED/);save({...m,maximumRuntimeSeconds:601});assert.throws(()=>runtime.load(file),/AUTHORIZATION_REQUIRED/);save({...m,candidatePath:path.join(candidate.ROOT,'bin','other.dll')});assert.throws(()=>runtime.load(file),/PATH_INVALID/);save({...m,head:'not-a-head'});assert.throws(()=>runtime.load(file),/SOURCE_CHANGED/);
});
