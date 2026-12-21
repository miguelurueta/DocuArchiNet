'use strict';
function validateProof(proof){
 const invalid=()=>{throw Object.assign(Error('DOC135_PROVIDER_PROOF_INVALID'),{code:'DOC135_PROVIDER_PROOF_INVALID'});};
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 if(proof?.version!==1||proof.status!=='PASS'||!integer(proof.assertions)||!proof.assertions||!Array.isArray(proof.cases)||proof.cases.length!==14||proof.sinkFailures!==2||proof.mutations!==0||!integer(proof.connections)||proof.connections!==proof.disposed||!proof.connections||!integer(proof.fixturePlans)||proof.fixturePlans<1||proof.preflightSelects!==1)invalid();
 const catalog={timeout:['EXECUTE','GAB_QUERY_TIMEOUT'],unknown:['EXECUTE','GAB_QUERY_UNAVAILABLE'],connection:['CONNECTION','GAB_QUERY_UNAVAILABLE'],read:['READ','GAB_QUERY_INVALID_RESPONSE'],dispose:['DISPOSE','GAB_QUERY_UNAVAILABLE']};
 const event=(entry,operation,stage,code)=>{
  if(entry?.operation!==operation||entry.stage!==stage||entry.code!==code||entry.referenceMatches!==true||entry.messageComplete!==true||entry.retryable!==['GAB_QUERY_TIMEOUT','GAB_QUERY_UNAVAILABLE'].includes(code)||!Array.isArray(entry.exceptions)||!entry.exceptions.length||entry.exceptions.length>8)invalid();
  for(const error of entry.exceptions){
   if(typeof error.Type!=='string'||!Array.isArray(error.Methods)||error.Methods.length>8||typeof error.Message!=='string'||!(/^(?:MYSQL_-?\d+|TIMEOUT|ACCESS_DENIED|IO_ERROR|DETAIL_REDACTED|GAB_QUERY_[A-Z_]+)$/.test(error.Message)))invalid();
   if(Object.keys(error).some(k=>!['Type','HResult','Message','Methods','MySqlNumber'].includes(k)))invalid();
  }
 };
 for(const operation of ['Query','Suggestions']){
  for(const [mode,[stage,code]]of Object.entries(catalog)){
   const matches=proof.cases.filter(c=>c.mode===mode&&c.proof?.operation===operation);if(matches.length!==1)invalid();const entry=matches[0];
   if(entry.recovery!==true||!integer(entry.connections)||entry.connections!==entry.disposed||!entry.connections||!integer(entry.durationMs))invalid();event(entry.proof,operation,stage,code);
   if(mode==='timeout'&&!entry.proof.exceptions.some(e=>e.Type==='System.TimeoutException'))invalid();
   if(mode==='unknown'&&!entry.proof.exceptions.some(e=>e.MySqlNumber===1146))invalid();
  }
  for(const [stage,code]of [['AUTHORIZE','GAB_QUERY_FORBIDDEN'],['METADATA','GAB_QUERY_UNAVAILABLE']]){const matches=proof.cases.filter(c=>!c.mode&&c.operation===operation&&c.stage===stage);if(matches.length!==1)invalid();event(matches[0],operation,stage,code);}
 }
 return {status:'PASS',assertions:proof.assertions,cases:proof.cases.length,connections:proof.connections,disposed:proof.disposed};
}
module.exports={validateProof};
if(require.main===module){try{const fs=require('node:fs');console.log(JSON.stringify(validateProof(JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'')))));}catch{console.error('DOC135_PROVIDER_PROOF_INVALID');process.exitCode=1;}}
