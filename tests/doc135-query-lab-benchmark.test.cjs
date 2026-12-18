'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {bind,median}=require('../tools/e2e/labs/doc135-query/benchmark.cjs');
test('lab parameter binding preserves order, repetition and literal values as data',()=>{
 const adversarial="O'HARA %_! @q1";
 const result=bind({sql:'SELECT @q1,@q0,@q1',parameters:[{name:'@q0',value:12},{name:'@q1',value:adversarial}]});
 assert.equal(result.sql,'SELECT ?,?,?');
 assert.deepEqual(result.values,[adversarial,12,adversarial]);
 assert.ok(!result.sql.includes(adversarial));
});
test('lab rejects mutation and multiple-statement plans before execution',()=>{
 for(const sql of ['DELETE FROM mercantil','UPDATE mercantil SET DBT=0','SELECT 1; DELETE FROM mercantil'])
  assert.throws(()=>bind({sql,parameters:[]}),{code:'SELECT_PLAN_REQUIRED'});
});
test('lab rejects unbound placeholders instead of silently querying NULL',()=>{
 assert.throws(()=>bind({sql:'SELECT @q9',parameters:[]}),{code:'PARAMETER_MISSING'});
});
test('lab median handles successful sample counts and never turns empty samples into zero',()=>{
 assert.equal(median([]),null);
 assert.equal(median([9,1,3]),3);
 assert.equal(median([1,5]),3);
 assert.equal(median([7]),7);
});
