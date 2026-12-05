'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {ROOT,sha,generate,validateScope}=require('./support/doc132-reception-candidate.cjs');
function main(args=process.argv.slice(2)){
 if(args.length!==2)throw Error('DOC132_RECEPTION_SCOPE_AND_FRESH_OUTPUT_REQUIRED');
 const scope=validateScope(JSON.parse(fs.readFileSync(path.resolve(args[0]),'utf8').replace(/^\uFEFF/,''))),project='GestionDocumental-Docuarchi.net.vbproj',active=path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'),activeHash=sha(fs.readFileSync(active));
 const inputFiles=[project,...[...fs.readFileSync(path.join(ROOT,project),'utf8').matchAll(/<(?:Compile|EmbeddedResource) Include="([^"]+)"/g)].map(x=>x[1].replaceAll('\\',path.sep))];
 const inputs=Object.fromEntries([...new Set(inputFiles)].map(f=>{if(f.includes('$(')||path.isAbsolute(f)||path.relative(ROOT,path.resolve(ROOT,f)).startsWith('..'))throw Error('DOC132_RECEPTION_INPUT_INVALID');return[f,sha(fs.readFileSync(path.join(ROOT,f)))];}));
 const generated=generate(args[1],scope),{dir,targetsPath}=generated;let exitCode=0,output='';
 try{output=cp.execFileSync('C:/Program Files/Microsoft Visual Studio/18/Enterprise/MSBuild/Current/Bin/MSBuild.exe',[path.join(ROOT,project),'/t:Build','/nologo','/v:minimal','/m:1','/p:Configuration=Debug','/p:UseSharedCompilation=false','/p:OutputPath='+path.join(dir,'bin')+'\\','/p:IntermediateOutputPath='+path.join(dir,'obj')+'\\','/p:CustomAfterMicrosoftCommonTargets='+targetsPath],{cwd:ROOT,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,timeout:180000});}catch(e){exitCode=Number.isInteger(e.status)?e.status:1;output=String(e.stdout||'')+'\n'+String(e.stderr||'');}
 fs.writeFileSync(path.join(dir,'build.log'),output,{flag:'wx'});
 if(activeHash!==sha(fs.readFileSync(active))||Object.entries(inputs).some(([f,h])=>sha(fs.readFileSync(path.join(ROOT,f)))!==h))throw Error('DOC132_RECEPTION_PROTECTED_INPUT_CHANGED');
 const candidate=path.join(dir,'bin/GestionDocumental-Docuarchi.net.dll'),report={issueKey:'DOC-132',scenario:'RECEPTION-INDEPENDENT',status:exitCode===0?'COMPILED_NOT_INSTALLED':'BUILD_FAILED',exitCode,errors:[...new Set([...output.matchAll(/\berror (?:BC|MSB)\d+/g)].map(x=>x[0]))],...generated,candidatePath:candidate,candidateSha256:exitCode===0?sha(fs.readFileSync(candidate)):null,originalSha256:activeHash,writerSha256:sha(fs.readFileSync(path.join(ROOT,'workflow/ClassAlmacenamiento.vb'))),deployed:false,executionAuthorized:false};
 fs.writeFileSync(path.join(dir,'source-inputs.json'),JSON.stringify(inputs,null,2));fs.writeFileSync(path.join(dir,'build-result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,exitCode,candidateSha256:report.candidateSha256,errors:report.errors}));process.exitCode=exitCode;return report;
}
if(require.main===module)try{main();}catch(e){console.error(e.message);process.exitCode=2;}
module.exports={main};
