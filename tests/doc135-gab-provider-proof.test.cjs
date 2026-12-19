'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validateProof}=require('../tools/e2e/labs/doc135-query/validate-diagnostics.cjs');
function fixture(){
 const error={Type:'System.TimeoutException',HResult:0,Message:'TIMEOUT',Methods:['Fixture.Read']},cases=[];
 for(const operation of ['Query','Suggestions']){
  for(const [mode,stage,code]of [['timeout','EXECUTE','GAB_QUERY_TIMEOUT'],['unknown','EXECUTE','GAB_QUERY_UNAVAILABLE'],['connection','CONNECTION','GAB_QUERY_UNAVAILABLE'],['read','READ','GAB_QUERY_INVALID_RESPONSE'],['dispose','DISPOSE','GAB_QUERY_UNAVAILABLE']])cases.push({mode,proof:{operation,stage,code,referenceMatches:true,exceptions:mode==='unknown'?[{...error,Type:'MySql.Data.MySqlClient.MySqlException',Message:'MYSQL_1146',MySqlNumber:1146}]:[{...error}]},recovery:true,connections:2,disposed:2,durationMs:1200});
  for(const [stage,code]of [['AUTHORIZE','GAB_QUERY_FORBIDDEN'],['METADATA','GAB_QUERY_UNAVAILABLE']])cases.push({operation,stage,code,referenceMatches:true,exceptions:[{...error}]});
 }
 for(const item of cases){const event=item.proof||item;event.messageComplete=true;event.retryable=['GAB_QUERY_TIMEOUT','GAB_QUERY_UNAVAILABLE'].includes(event.code);}
 return {version:1,status:'PASS',assertions:130,cases,sinkFailures:2,mutations:0,connections:24,disposed:24,fixturePlans:24,preflightSelects:1};
}
test('la aceptacion del proveedor exige ambos recorridos completos y referencias coincidentes',()=>{
 assert.equal(validateProof(fixture()).cases,14);
 for(const mutate of [p=>p.cases.pop(),p=>p.cases[0].proof.referenceMatches=false,p=>p.cases[0].proof.messageComplete=false,p=>p.cases[0].proof.retryable=false,p=>p.cases[0].proof.stage='READ',p=>p.cases[0].proof.code='GAB_QUERY_UNAVAILABLE',p=>p.cases[0].recovery=false,p=>p.disposed--,p=>p.sinkFailures=0,p=>p.cases[0].proof.operation='Suggestions']){const p=fixture();mutate(p);assert.throws(()=>validateProof(p),{code:'DOC135_PROVIDER_PROOF_INVALID'});}
});
test('un PASS vacio o con mensaje arbitrario no se convierte en aceptacion de errores reales',()=>{
 for(const p of [{status:'PASS'}, {...fixture(),cases:[]}])assert.throws(()=>validateProof(p),{code:'DOC135_PROVIDER_PROOF_INVALID'});
 for(const mutate of [p=>p.cases[0].proof.exceptions=[],p=>p.cases[0].proof.exceptions[0].Type='System.Exception',p=>p.cases[1].proof.exceptions[0].MySqlNumber=9999,p=>p.cases[0].proof.exceptions[0].Message='SELECT PRIVATE_SENTINEL',p=>p.cases[0].proof.exceptions[0].Sql='PRIVATE_SENTINEL']){const p=fixture();mutate(p);assert.throws(()=>validateProof(p),{code:'DOC135_PROVIDER_PROOF_INVALID'});}
});
