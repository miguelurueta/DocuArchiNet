'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {performance}=require('node:perf_hooks');
const root=process.env.DOC135_SQL_LAB_ROOT||path.resolve(__dirname,'../../../..');
const dir=path.join(root,'.tmp/doc135-query-lab');
const sha=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function check(value,code){if(!value)throw Object.assign(new Error(code),{code});}
function read(file){return JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));}
function bind(plan){
 check(typeof plan.sql==='string'&&/^SELECT /i.test(plan.sql)&&!plan.sql.includes(';'),'SELECT_PLAN_REQUIRED');
 const parameters=new Map(plan.parameters.map(p=>[p.name,p.value]));
 const values=[];const sql=plan.sql.replace(/@q[0-9]+/g,name=>{check(parameters.has(name),'PARAMETER_MISSING');values.push(parameters.get(name));return '?';});
 return {sql,values};
}
function median(values){const sorted=values.slice().sort((a,b)=>a-b),middle=Math.floor(sorted.length/2);return sorted.length?(sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2):null;}
async function main(){
 const mysql=require(path.join(root,'tools/e2e/node_modules/mysql2/promise'));
 const state=read('runtime.json');check(state.seedComplete&&state.seedTarget===7100000&&state.dataSource==='synthetic-v1','SYNTHETIC_SEED_REQUIRED');
 const config=read('reader.json');check(config.host==='127.0.0.1'&&config.port===33135&&config.database==='doc135_lab'&&config.user==='doc135_reader','LOCAL_READER_REQUIRED');
 const before=read('baseline-plans.json'),after=read('candidate-plans.json');
 check(before.schemaVersion===1&&after.schemaVersion===1&&before.role==='baseline'&&after.role==='candidate','PLAN_FORMAT_INVALID');
 const c=await mysql.createConnection(config),killer=await mysql.createConnection(config);
 const output={schemaVersion:1,startedUtc:new Date().toISOString(),assemblies:{baseline:before.assemblySha256,candidate:after.assemblySha256},budgetMs:10000,roundsRequested:3,oracleCases:0,runs:[],summary:[],scope:'SQL compiled from productive builder; synthetic Docker/fixture projection; no production certification, ASP.NET/session/IIS measurement, load concurrency or OS-cache flush; MySQL profiling duration is reported, not subtracted from client wall time'};
 const save=()=>fs.writeFileSync(path.join(dir,'measurement-product.json'),JSON.stringify(output,null,2));
 try{
  const [[metadata]]=await c.query("SELECT VERSION() AS version,@@version_comment AS versionComment,@@collation_server AS collation");
  const [[table]]=await c.query("SELECT ENGINE AS engine,TABLE_ROWS AS estimatedRows FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mercantil'");
  const [[count]]=await c.query('SELECT COUNT(*) AS rows,MIN(ID) AS minId,MAX(ID) AS maxId FROM mercantil');
  const [indexes]=await c.query('SHOW INDEX FROM mercantil');
  check(count.rows===7100000&&table.engine==='MyISAM'&&new Set(indexes.map(i=>i.Key_name)).size===11,'DATASET_CHANGED');
  output.context={...metadata,...table,...count,indexes:[...new Set(indexes.map(i=>i.Key_name))]};
  await c.query('SET SESSION max_execution_time=10000');await c.query('SET SESSION query_cache_type=OFF');
  // Server SQL on inline fixtures independently checks emitted ranges against canonical decimal strings.
  for(const capture of [before,after])for(const oracle of capture.oracles){
   const bound=bind(oracle);const [rows]=await c.query(bound.sql,bound.values);
   check(JSON.stringify(rows.map(r=>r.ID))===JSON.stringify(oracle.expected),'SQL_ORACLE_MISMATCH');output.oracleCases++;
  }
  console.log(JSON.stringify({event:'sql-oracle-pass',cases:output.oracleCases}));save();
  await c.query('SET SESSION profiling=1');await c.query('SET SESSION profiling_history_size=100');
  const afterById=new Map(after.plans.map(p=>[p.id,p]));
  for(const baseline of before.plans){
   const candidate=afterById.get(baseline.id);check(candidate,'CANDIDATE_CASE_MISSING');
   const unchanged=baseline.sql===candidate.sql&&sha(baseline.parameters)===sha(candidate.parameters);
   const roles=unchanged?['unchanged']:['baseline','candidate'];const failed=new Set();
   for(let round=0;round<3;round++)for(const role of (round%2?roles.slice().reverse():roles)){
    if(failed.has(role))continue;
    const plan=role==='candidate'?candidate:baseline;const bound=bind(plan);
    const [explain]=await c.query('EXPLAIN '+bound.sql,bound.values);
    const [statusBefore]=await c.query("SHOW SESSION STATUS LIKE 'Handler_read%'");
    let deadline=false,killDone=Promise.resolve(),rows,error;
    const timer=setTimeout(()=>{deadline=true;killDone=killer.query('KILL QUERY '+Number(c.threadId)).catch(()=>{});},13000);
    const begin=performance.now();
    try{[rows]=await c.query(bound.sql,bound.values);}catch(e){error={code:e.code,errno:e.errno};}
    finally{clearTimeout(timer);await killDone;}
    const wallMs=performance.now()-begin;
    const [profiles]=await c.query('SHOW PROFILES');const profile=profiles.at(-1);
    const [statusAfter]=await c.query("SHOW SESSION STATUS LIKE 'Handler_read%'");
    const earlier=new Map(statusBefore.map(s=>[s.Variable_name,Number(s.Value)]));
    const handlers=Object.fromEntries(statusAfter.map(s=>[s.Variable_name,Number(s.Value)-(earlier.get(s.Variable_name)||0)]));
    const item={case:plan.id,role,round,wallMs:Number(wallMs.toFixed(3)),serverReportedMs:profile?Number((Number(profile.Duration)*1000).toFixed(3)):null,completed:!error,rowCount:rows?.length??null,digest:rows?sha(rows):null,error:error||null,deadline,handlers,plan:explain.map(p=>({table:p.table,type:p.type,key:p.key,estimatedRows:p.rows,extra:p.Extra}))};
    output.runs.push(item);console.log(JSON.stringify(item));save();if(error)failed.add(role);
   }
   const completed=output.runs.filter(r=>r.case===baseline.id&&r.completed);
   const baselineDigests=completed.filter(r=>r.role!=='candidate').map(r=>r.digest),candidateDigests=completed.filter(r=>r.role==='candidate').map(r=>r.digest);
   if(baselineDigests.length&&candidateDigests.length)check(new Set([...baselineDigests,...candidateDigests]).size===1,'RESULTS_CHANGED');
   for(const role of roles){
    const runs=output.runs.filter(r=>r.case===baseline.id&&r.role===role),done=runs.filter(r=>r.completed);
    output.summary.push({case:baseline.id,role,attempts:runs.length,completed:done.length,medianWallMs:median(done.map(r=>r.wallMs)),minWallMs:done.length?Math.min(...done.map(r=>r.wallMs)):null,maxWallMs:done.length?Math.max(...done.map(r=>r.wallMs)):null,timeouts:runs.filter(r=>r.error?.errno===3024||r.deadline).length,matchingCompleteResults:baselineDigests.length&&candidateDigests.length?true:null});
   }
   save();
  }
  const [[post]]=await c.query('SELECT COUNT(*) AS rows,MIN(ID) AS minId,MAX(ID) AS maxId FROM mercantil');
  check(sha(post)===sha(count),'DATASET_MUTATED');output.finishedUtc=new Date().toISOString();output.postflight=post;save();
  console.log(JSON.stringify({event:'measurement-finished',oracleCases:output.oracleCases,runs:output.runs.length,summary:output.summary}));
 }finally{await c.end();await killer.end();}
}
if(require.main===module)main().catch(e=>{console.error(JSON.stringify({error:e.code||'SQL_LAB_MEASUREMENT_FAILED'}));process.exitCode=1;});
module.exports={bind,median};
