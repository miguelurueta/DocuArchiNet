'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {ROOT,sha,generate,validateScope}=require('./support/doc133-restoration-fixture-candidate.cjs');
const {collectSourceInputs}=require('./support/doc133-source-inputs.cjs');
function main(args=process.argv.slice(2)){
 if(args.length!==2)throw Error('DOC133_FIXTURE_SCOPE_AND_OUTPUT_REQUIRED');
 const scope=validateScope(JSON.parse(fs.readFileSync(path.resolve(args[0]),'utf8'))),inputs=collectSourceInputs(ROOT),active=path.join(ROOT,'bin/GestionDocumental-Docuarchi.net.dll'),activeHash=sha(fs.readFileSync(active));
 const generated=generate(args[1],scope);let exitCode=0,output='';
 try{output=cp.execFileSync('C:/Program Files/Microsoft Visual Studio/18/Enterprise/MSBuild/Current/Bin/MSBuild.exe',[path.join(ROOT,'GestionDocumental-Docuarchi.net.vbproj'),'/t:Build','/nologo','/v:minimal','/m:1','/p:Configuration=Debug','/p:UseSharedCompilation=false','/p:OutputPath='+path.join(generated.dir,'bin')+'\\','/p:IntermediateOutputPath='+path.join(generated.dir,'obj')+'\\','/p:CustomAfterMicrosoftCommonTargets='+generated.targetsPath],{cwd:ROOT,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,timeout:180000});}catch(error){exitCode=Number.isInteger(error.status)?error.status:1;output=String(error.stdout||'')+'\n'+String(error.stderr||'');}
 fs.writeFileSync(path.join(generated.dir,'build.log'),output,{flag:'wx'});
 if(activeHash!==sha(fs.readFileSync(active))||Object.entries(inputs).some(([file,hash])=>sha(fs.readFileSync(path.join(ROOT,file)))!==hash))throw Error('DOC133_FIXTURE_PROTECTED_INPUT_CHANGED');
 const candidate=path.join(generated.dir,'bin/GestionDocumental-Docuarchi.net.dll'),report={version:1,issueKey:'DOC-133',kind:'RESTORATION_FIXTURE',status:exitCode===0?'COMPILED_NOT_INSTALLED':'BUILD_FAILED',exitCode,...generated,candidatePath:candidate,candidateSha256:exitCode===0?sha(fs.readFileSync(candidate)):null,originalSha256:activeHash,errors:[...new Set([...output.matchAll(/\berror (?:BC|MSB)\d+/g)].map(match=>match[0]))],deployed:false,executionAuthorized:false};
 fs.writeFileSync(path.join(generated.dir,'source-inputs.json'),JSON.stringify(inputs,null,2));fs.writeFileSync(path.join(generated.dir,'build-result.json'),JSON.stringify(report,null,2));return report;
}
if(require.main===module)try{const result=main();console.log(JSON.stringify({status:result.status,exitCode:result.exitCode,candidateSha256:result.candidateSha256,errors:result.errors}));process.exitCode=result.exitCode;}catch(error){console.error(/^DOC133_FIXTURE_[A-Z_]+$/.test(error.message)?error.message:'DOC133_FIXTURE_BUILD_STOPPED');process.exitCode=2;}
module.exports={main};
