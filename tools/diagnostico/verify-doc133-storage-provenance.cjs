'use strict';
// Supplemental provenance only. It cannot approve a freeze exception or deployment.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {verifyBaseline,sha256}=require('./verify-radicacion-storage-freeze.cjs');
const FILE='workflow/ClassAlmacenamiento.vb',DOC132='d6fe8b464b581f35a0d9df44d34b4408df53d99a';
const observer=[
 '            Try',
 '                If DiagnosticoOperacionImportacion.CapturaActual() IsNot Nothing Then',
 '                    DiagnosticoOperacionImportacion.Registrar(ex, "ALMACENAMIENTO", punto:="ESCRITOR_DOCUMENTO")',
 '                End If',
 '            Catch',
 "                'Un fallo del diagnostico conserva la respuesta original del escritor.",
 '            End Try',
].join('\n')+'\n';
const normalize=x=>x.replace(/\r\n/g,'\n');
function verify(root,{readCurrent=file=>fs.readFileSync(path.join(root,file),'utf8')}={}){
 const baseline=JSON.parse(fs.readFileSync(path.join(root,'Doc/Diagnostico/radicacion-interna/almacenamiento-intocable-baseline.json'),'utf8'));
 const historical=ref=>execFileSync('git',['show',ref+':'+FILE],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}),frozen=historical(baseline.baseCommit),approvedSource=historical(DOC132),current=readCurrent(FILE),frozenResult=verifyBaseline(root,baseline,readCurrent);
 const occurrences=normalize(approvedSource).split(observer).length-1;
 const exactSevenLineOrigin=occurrences===1&&normalize(approvedSource).replace(observer,'')===normalize(frozen);
 const sameWriter=normalize(current)===normalize(approvedSource);
 const remaining=verifyBaseline(root,baseline,file=>file===FILE?frozen:readCurrent(file));
 return{status:frozenResult.ok?'FROZEN_BASELINE_PASS':exactSevenLineOrigin&&sameWriter&&remaining.ok?'PREEXISTING_DOC132_EXCEPTION_NOT_ACCEPTED':'UNRECOGNIZED_PROTECTED_CHANGE',decision:'D-RI-07',frozenGuardPass:frozenResult.ok,freezeFailures:frozenResult.failures,baseCommit:baseline.baseCommit,doc132Commit:DOC132,exactSevenLineOrigin,sameWriterSinceDoc132:sameWriter,otherFrozenTargetsPass:remaining.ok,writerNormalizedSha256:sha256(current),exceptionAccepted:false,deploymentAllowed:false};
}
if(require.main===module){const result=verify(path.resolve(__dirname,'../..'));process.stdout.write(JSON.stringify(result,null,2)+'\n');if(!result.frozenGuardPass)process.exitCode=1;}
module.exports={verify};
