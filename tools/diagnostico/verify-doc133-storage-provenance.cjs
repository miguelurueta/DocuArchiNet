'use strict';
// Supplemental provenance only. It cannot approve a freeze exception or deployment.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {verifyBaseline,sha256}=require('./verify-radicacion-storage-freeze.cjs');
const FILE='workflow/ClassAlmacenamiento.vb',DOC132='d6fe8b464b581f35a0d9df44d34b4408df53d99a';
const BASELINE_COMMIT='95d7c8d377a960e551b62757c21c50d441e205d5',BASELINE_SHA='3002def2fad3146eadd05c646a162d72d47b2b9f918ea6aa7f896e05e54e77fd';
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
function readAcceptance(root){const file=path.join(root,'Doc/Tecnica/Opsxj/doc-133-correcion-rutas-temporales/16-ExcepcionHistoricaAceptada.json');try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return null;}}
function acceptanceMatches(record,baselineText,writerText){
 const expected={schemaVersion:1,decisionId:'D-12-EXC-DOC132-01',status:'ACCEPTED',acceptedBy:'user',authorizationText:'aceptado',acceptedOn:'2026-12-08',scope:'DOC-133_ONLY',baselineDecision:'D-RI-07',baselineBaseCommit:'95d7c8d377a960e551b62757c21c50d441e205d5',baselineNormalizedSha256:sha256(baselineText),writerFile:FILE,writerCommit:DOC132,writerNormalizedSha256:sha256(writerText),permittedAddedLines:7,baselineMustRemainUnchanged:true,originalFailureMustRemainVisible:true,allowsDeployment:false,allowsBusinessEffects:false};
 return !!record&&Object.keys(record).length===Object.keys(expected).length&&Object.entries(expected).every(([key,value])=>record[key]===value);
}
function verify(root,{readCurrent=file=>fs.readFileSync(path.join(root,file),'utf8'),acceptance=readAcceptance(root)}={}){
 const baselineText=fs.readFileSync(path.join(root,'Doc/Diagnostico/radicacion-interna/almacenamiento-intocable-baseline.json'),'utf8'),baseline=JSON.parse(baselineText);
 const historical=ref=>execFileSync('git',['show',ref+':'+FILE],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}),frozen=historical(baseline.baseCommit),approvedSource=historical(DOC132),current=readCurrent(FILE),frozenResult=verifyBaseline(root,baseline,readCurrent);
 const occurrences=normalize(approvedSource).split(observer).length-1;
 const exactSevenLineOrigin=occurrences===1&&normalize(approvedSource).replace(observer,'')===normalize(frozen);
 const sameWriter=normalize(current)===normalize(approvedSource);
 const remaining=verifyBaseline(root,baseline,file=>file===FILE?frozen:readCurrent(file));
 const baselineUntouched=baseline.baseCommit===BASELINE_COMMIT&&sha256(baselineText)===BASELINE_SHA,known=baselineUntouched&&exactSevenLineOrigin&&sameWriter&&remaining.ok,exceptionAccepted=!frozenResult.ok&&known&&acceptanceMatches(acceptance,baselineText,current),dispositionAccepted=baselineUntouched&&(acceptance?exceptionAccepted:frozenResult.ok);
 return{status:!baselineUntouched?'FROZEN_BASELINE_CHANGED':frozenResult.ok?(acceptance?'ACCEPTED_SOURCE_CHANGED':'FROZEN_BASELINE_PASS'):known?(exceptionAccepted?'PREEXISTING_DOC132_EXACT_EXCEPTION_ACCEPTED':'PREEXISTING_DOC132_EXCEPTION_NOT_ACCEPTED'):'UNRECOGNIZED_PROTECTED_CHANGE',decision:'D-RI-07',frozenGuardPass:frozenResult.ok,freezeFailures:frozenResult.failures,baseCommit:baseline.baseCommit,baselineUntouched,doc132Commit:DOC132,exactSevenLineOrigin,sameWriterSinceDoc132:sameWriter,otherFrozenTargetsPass:remaining.ok,writerNormalizedSha256:sha256(current),exceptionAccepted,dispositionAccepted,acceptanceDecisionId:exceptionAccepted?acceptance.decisionId:null,deploymentAllowed:false};
}
if(require.main===module){const result=verify(path.resolve(__dirname,'../..'));process.stdout.write(JSON.stringify(result,null,2)+'\n');if(!result.dispositionAccepted)process.exitCode=1;}
module.exports={verify};
