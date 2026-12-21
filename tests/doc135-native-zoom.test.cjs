'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process');
const root=process.env.DOC135_REPO_ROOT||path.resolve(__dirname,'..');
const {nativeMetrics,declarations}=require('../tools/e2e/scripts/run-doc135-native-regressions.cjs');
const sample=(zoom=1,width=1280,scale=1)=>({cssVisualViewport:{zoom,scale},cssLayoutViewport:{clientWidth:width}});
test('el zoom nativo exige factor 2 real y rechaza pinch CSS o metrica ausente',()=>{
 assert.equal(nativeMetrics(sample(),sample(2,640)).after.zoom,2);
 for(const value of [sample(1,640,2),sample(1,640),sample(2,1280),sample(2,640,2),sample(NaN,640),{cssVisualViewport:{},cssLayoutViewport:{clientWidth:640}},null])assert.throws(()=>nativeMetrics(sample(),value),{code:'DOC135_NATIVE_ZOOM_NOT_VERIFIED'});
});
test('el cargador reutiliza solo fixtures nombradas y no ejecuta pruebas o codigo de modulo',()=>{
 const acorn=require(path.join(root,'tools/opsxj/node_modules/acorn'));
 const result=declarations('async function fixture(){return 7;} test("UNRELATED",()=>{}); globalThis.sideEffect=true;',['fixture'],acorn);
 assert.match(result,/function fixture/);assert.doesNotMatch(result,/UNRELATED|sideEffect/);
 assert.throws(()=>declarations('function other(){}',['fixture'],acorn),/DOC135_FIXTURE_DECLARATIONS_CHANGED/);
 for(const [file,names]of [['doc135-advanced-search.browser.test.cjs',['fixture','modern']],['doc135-gabinete-lifecycle.browser.test.cjs',['responsiveCabinetFixture','versionPanelFixture']]])assert.ok(declarations(fs.readFileSync(path.join(root,'tests',file),'utf8'),names,acorn).length>0);
});
test('el inyector Windows rechaza titulo ajeno y PID no Chrome antes de enviar teclas',{skip:process.platform!=='win32'},()=>{
 const script=path.join(__dirname,'../tools/e2e/scripts/support/doc135-native-zoom.ps1');
 for(const [title,expected]of [['USER-WINDOW','DOC135_ZOOM_TITLE_SCOPE'],['DOC135-NATIVE-'+'a'.repeat(32),'DOC135_ZOOM_PROCESS_SCOPE']]){
  const child=cp.spawnSync('powershell.exe',['-NoProfile','-File',script,'-BrowserPid',String(process.pid),'-Title',title],{encoding:'utf8',windowsHide:true,timeout:5000});
  assert.notEqual(child.status,0);assert.match((child.stderr||'')+(child.stdout||''),new RegExp(expected));
 }
});
