'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../../../..'),BINDING='Infrastructure/ProduccionDocumental/ImportacionCarpetas/AdaptadorDocumentoImportacion.Legacy.vb',TEMPLATE='tools/e2e/fixtures/Doc133RestorationFixtureBinding.vb';
const sha=value=>crypto.createHash('sha256').update(value).digest('hex'),check=(value,code)=>{if(!value)throw Error('DOC133_FIXTURE_'+code);};
const contentSha256='a5f1924afbae4bd631de893c49a56d9f09219075113e6da2ec983602cff84c6c';
function validateScope(scope){
 check(scope&&Object.keys(scope).sort().join(',')==='expiresUtc,fixtureRunId,issueKey,kind,version,windowId'&&scope.version===1&&scope.issueKey==='DOC-133'&&scope.kind==='RESTORATION_FIXTURE'&&/^[a-f0-9]{32}$/.test(scope.windowId||'')&&/^[a-f0-9]{32}$/.test(scope.fixtureRunId||'')&&scope.windowId!==scope.fixtureRunId,'SCOPE_INVALID');
 check(typeof scope.expiresUtc==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{7}Z$/.test(scope.expiresUtc)&&Number.isFinite(Date.parse(scope.expiresUtc)),'EXPIRY_INVALID');return scope;
}
const once=(source,before,after)=>{check(source.split(before).length===2,'BINDING_CHANGED');return source.replace(before,()=>after);};
const originalCall='InvocarAlmacenamiento(comando, datos, copia, salida)';
const fixtureCall='Using doc133Fixture = Doc133RestorationFixtureBinding.Abrir(comando, copia)\r\n                                   InvocarAlmacenamiento(comando, datos, doc133Fixture.Ruta, salida)\r\n                               End Using';
function overlay(source){return once(source,originalCall,fixtureCall);}
function render(scope){
 validateScope(scope);let text=fs.readFileSync(path.join(ROOT,TEMPLATE),'utf8');
 const values={WINDOW:scope.windowId,ROOT:'DOC120-'+scope.fixtureRunId+'-RES',RUNTIME:path.join(ROOT,'.tmp','doc133-lab-'+scope.windowId,'site'),EXPIRY:scope.expiresUtc};
 for(const [key,value]of Object.entries(values))text=once(text,'__'+key+'__',value.replaceAll('"','""'));return text;
}
function generate(directory,scope){
 validateScope(scope);const dir=path.resolve(directory),relative=path.relative(path.join(ROOT,'.tmp'),dir);
 check(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative)&&!fs.existsSync(dir),'FRESH_DIRECTORY_REQUIRED');
 for(let current=path.dirname(dir);current!==ROOT;current=path.dirname(current))check(!fs.existsSync(current)||!fs.lstatSync(current).isSymbolicLink(),'REPARSE_PATH');
 const original=fs.readFileSync(path.join(ROOT,BINDING),'utf8'),changed=overlay(original),helper=render(scope);fs.mkdirSync(dir,{recursive:true});
 const bindingPath=path.join(dir,'AdaptadorDocumentoImportacion.Legacy.Laboratory.vb'),helperPath=path.join(dir,'Doc133RestorationFixtureBinding.vb'),targetsPath=path.join(dir,'laboratory-only.targets');
 fs.writeFileSync(bindingPath,changed,{flag:'wx'});fs.writeFileSync(helperPath,helper,{flag:'wx'});
 const xml=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
 fs.writeFileSync(targetsPath,'<Project xmlns="http://schemas.microsoft.com/developer/msbuild/2003"><Target Name="Doc133RestorationFixtureOverlay" BeforeTargets="CoreCompile"><ItemGroup><Compile Remove="'+BINDING.replaceAll('/','\\')+'" /><Compile Include="'+xml(bindingPath)+'" /><Compile Include="'+xml(helperPath)+'" /></ItemGroup></Target></Project>',{flag:'wx'});
 return{dir,targetsPath,helperPath,bindingPath,scopeSha256:sha(JSON.stringify(scope)),sourceBindingSha256:sha(original),bindingSha256:sha(changed),helperSha256:sha(helper),runtimeRoot:path.join(ROOT,'.tmp','doc133-lab-'+scope.windowId,'site')};
}
module.exports={ROOT,BINDING,TEMPLATE,contentSha256,sha,validateScope,overlay,render,generate,originalCall,fixtureCall};
