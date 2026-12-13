'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,scope}=require('./doc133-known-effect-inspection.test.cjs');
const {inspect}=require('../tools/e2e/tests/support/doc133-recovery-schema-inspection.cjs');
function schemaFixture(patch={}){
 const base=fixture(),state={engine:'InnoDB',type:'BASE TABLE',column:true,charset:'latin1',drift:false,crossOrigin:false,...patch};let reads=0;
 const query=async(origin,sql,args)=>{
  reads++;assert.match(sql,/^SELECT /);assert.doesNotMatch(sql,/;|FOR UPDATE|\b(?:INSERT|UPDATE|DELETE|CALL)\b/);
  if(sql.startsWith('SELECT DATABASE()'))return[{db:state.crossOrigin&&origin==='DA'?'other':'fixture',host:'local',port:3306,instance:1}];
  if(sql.startsWith('SELECT ENGINE'))return[{ENGINE:state.engine,TABLE_TYPE:state.type}];
  if(sql.startsWith('SELECT DATA_TYPE'))return state.column?[{DATA_TYPE:'varchar',CHARACTER_MAXIMUM_LENGTH:state.drift&&reads>25?'256':'255',CHARACTER_SET_NAME:state.charset,IS_NULLABLE:'NO'}]:[];
  return base.query(origin,sql,args);
 };return{query,state,base,count:()=>reads};
}
test('recovery schema: two stable scans reuse exact known IDs, eight engines and three columns without private values',async()=>{
 const f=schemaFixture(),r=await inspect({query:f.query,scope});assert.equal(r.select,50);assert.equal(f.count(),50);assert.equal(r.tables.length,8);assert.equal(r.columns.length,3);assert.equal(r.transactionalTablesVerified,true);assert.equal(r.status,'READ_COMPLETE_RECOVERY_SCHEMA');
 for(const key of ['repairAuthorized','reconciliationAuthorized','fullCatalogVerification','pdfBytesVerified','causalAttributionVerified'])assert.equal(r[key],false);
 assert.doesNotMatch(JSON.stringify(r),/SYNTHETIC_PRIVATE|synthetic_cabinet|SELECT |contexto_doc/);
});
test('recovery schema: nontransactional or distinct origin is observed without granting repair; drift and wrong owner stop',async()=>{
 for(const patch of [{engine:'MyISAM'},{type:'VIEW'},{crossOrigin:true}]){const f=schemaFixture(patch),r=await inspect({query:f.query,scope});assert.equal(r.transactionalTablesVerified,false);assert.equal(r.repairAuthorized,false);}
 const drift=schemaFixture({drift:true});await assert.rejects(inspect({query:drift.query,scope}),/STATE_CHANGED/);
 const foreign=schemaFixture();foreign.base.state.owner='142';await assert.rejects(inspect({query:foreign.query,scope}),/OWNER_CHANGED/);assert.equal(foreign.count(),1);
});
test('recovery schema: optional missing columns stay explicit and malformed metadata never becomes capacity',async()=>{
 const missing=schemaFixture({column:false}),r=await inspect({query:missing.query,scope});assert.ok(r.columns.every(c=>!c.present));assert.equal(r.repairAuthorized,false);
 const malformed=schemaFixture({charset:'invalid charset'});await assert.rejects(inspect({query:malformed.query,scope}),/COLUMN_NOT_TEXTUAL/);
});
