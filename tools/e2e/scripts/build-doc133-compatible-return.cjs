'use strict';
// Variante de retorno en .tmp: conserva lectores; omite la composición del cierre especializado.
// Reutiliza MSBuild/overlay del laboratorio existente. No instala ni activa archivos.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {sha}=require('./support/laboratory-runtime-lease.cjs');
const {collectSourceInputs}=require('./support/doc133-source-inputs.cjs');
const ROOT=path.resolve(__dirname,'../../..'),PROJECT='GestionDocumental-Docuarchi.net.vbproj';
const BINDING='Infrastructure/ProduccionDocumental/ImportacionCarpetas/ComposicionReconciliacionImportacion.vb';
const check=(v,c)=>{if(!v)throw Error('DOC133_RETURN_'+c);};
function generate(directory){
 const dir=path.resolve(directory),relative=path.relative(path.join(ROOT,'.tmp'),dir);check(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative)&&!fs.existsSync(dir),'FRESH_DIRECTORY_REQUIRED');
 let parent=path.dirname(dir);while(parent!==ROOT){check(!fs.existsSync(parent)||!fs.lstatSync(parent).isSymbolicLink(),'PATH_INVALID');parent=path.dirname(parent);}
 const source=fs.readFileSync(path.join(ROOT,BINDING),'utf8'),pattern=/^\s*puerto\.Preparado = repositorio\.CrearRecuperacionPreparado\([^\r\n]*\)\r?$/gm;
 check([...source.matchAll(pattern)].length===1,'BINDING_CHANGED');
 const changed=source.replace(pattern,'        \' DOC133: lector compatible; sin composición del cierre especializado.');
 const closureFile='webservice/WebServiceImportacionCarpetas.asmx.vb',closureSource=fs.readFileSync(path.join(ROOT,closureFile),'utf8');
 const closurePattern=/^    Public Function VerificarCerrarLote\(solicitud As VerificarCerrarLoteSolicitud\) As RespuestaPerfilImportacion\r?\n[\s\S]*?^    End Function/gm;
 check([...closureSource.matchAll(closurePattern)].length===1,'LOT_CLOSURE_BINDING_CHANGED');
 const closureReturn=closureSource.replace(closurePattern,'    Public Function VerificarCerrarLote(solicitud As VerificarCerrarLoteSolicitud) As RespuestaPerfilImportacion\n        Return EjecutarEntradaOperativaNucleo(solicitud, Function(http, limites, r) As Object\n                                                           Throw CierreLoteImportacion.Fallo("CIERRE_NO_DISPONIBLE")\n                                                       End Function, False)\n    End Function');
 fs.mkdirSync(dir,{recursive:true});const binding=path.join(dir,'ComposicionReconciliacionImportacion.Return.vb'),targets=path.join(dir,'compatible-return.targets');
 fs.writeFileSync(binding,changed,{flag:'wx'});const xml=v=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
 const closureBinding=path.join(dir,'WebServiceImportacionCarpetas.Return.vb');fs.writeFileSync(closureBinding,closureReturn,{flag:'wx'});
 fs.writeFileSync(targets,'<Project xmlns="http://schemas.microsoft.com/developer/msbuild/2003"><Target Name="Doc133CompatibleReturn" BeforeTargets="CoreCompile"><ItemGroup><Compile Remove="'+BINDING.replaceAll('/','\\')+'" /><Compile Include="'+xml(binding)+'" /><Compile Remove="'+closureFile.replaceAll('/','\\')+'" /><Compile Include="'+xml(closureBinding)+'" /></ItemGroup></Target></Project>',{flag:'wx'});
 return {dir,targets,sourceBindingSha256:sha(source),returnBindingSha256:sha(changed)};
}
function build(directory){
 const live=path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'),originalSha256=sha(fs.readFileSync(live));
 const inputs=collectSourceInputs(ROOT);
 const generated=generate(directory);let status=0,log='';
 try{log=cp.execFileSync('C:/Program Files/Microsoft Visual Studio/18/Enterprise/MSBuild/Current/Bin/MSBuild.exe',[path.join(ROOT,PROJECT),'/t:Build','/nologo','/v:minimal','/m:1','/p:Configuration=Debug','/p:UseSharedCompilation=false','/p:OutputPath='+path.join(generated.dir,'bin')+'\\','/p:IntermediateOutputPath='+path.join(generated.dir,'obj')+'\\','/p:CustomAfterMicrosoftCommonTargets='+generated.targets],{cwd:ROOT,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,timeout:180000});}catch(e){status=Number.isInteger(e.status)?e.status:1;log=String(e.stdout||'')+'\n'+String(e.stderr||'');}
 fs.writeFileSync(path.join(generated.dir,'build.log'),log,{flag:'wx'});
 check(originalSha256===sha(fs.readFileSync(live))&&Object.entries(inputs).every(([file,h])=>sha(fs.readFileSync(path.join(ROOT,file)))===h),'PROTECTED_INPUT_CHANGED');
 const dll=path.join(generated.dir,'bin/GestionDocumental-Docuarchi.net.dll'),report={version:1,issueKey:'DOC-133',status:status===0?'COMPILED_COMPATIBLE_RETURN_NOT_CERTIFIED':'BUILD_FAILED',exitCode:status,...generated,originalSha256,candidatePath:dll,candidateSha256:status===0?sha(fs.readFileSync(dll)):null,readersCertified:false,specializedClosureComposed:false,deployed:false,executionAuthorized:false};
 fs.writeFileSync(path.join(generated.dir,'source-inputs.json'),JSON.stringify(inputs,null,2));fs.writeFileSync(path.join(generated.dir,'build-result.json'),JSON.stringify(report,null,2));check(status===0,'BUILD_FAILED');return report;
}
if(require.main===module)try{check(process.argv.length===3,'OUTPUT_REQUIRED');const r=build(process.argv[2]);console.log(JSON.stringify({status:r.status,candidateSha256:r.candidateSha256,deployed:false,readersCertified:false}));}catch(e){console.error(/^DOC133_RETURN_[A-Z_]+$/.test(e.message)?e.message:'DOC133_RETURN_FAILED');process.exitCode=2;}
module.exports={ROOT,BINDING,generate,build};
