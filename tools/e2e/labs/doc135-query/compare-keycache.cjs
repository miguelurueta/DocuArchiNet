const fs=require('fs'),p=require('path'),{spawnSync}=require('child_process');
const root=p.resolve(__dirname,'../../../..'),privateDir=p.join(root,'.tmp/doc135-query-lab');
const identity=spawnSync('docker',['inspect','--format','{{index .Config.Labels "com.docuarchi.lab"}}','doc135-query-lab-mysql-1'],{encoding:'utf8',windowsHide:true});
if(identity.status!==0||identity.stdout.trim()!=='doc135')throw Error('LAB_IDENTITY_MISMATCH');
function sql(text){const r=spawnSync('docker',['exec','-i','doc135-query-lab-mysql-1','sh','/opt/doc135/mysql-client.sh','--batch','--skip-column-names','doc135_lab'],{input:text+';\n',encoding:'utf8',windowsHide:true,timeout:30000});if(r.status!==0)throw Error('LOCAL_CONFIG_FAILED');return r.stdout.trim();}
function current(){return Number(sql("SHOW GLOBAL VARIABLES LIKE 'key_buffer_size'").split(/\s+/).pop());}
const before=current();if(before!==268435456)throw Error('UNEXPECTED_BASELINE_CONFIG');
let record={scope:'Temporary configuration of labelled local Docker only, no application or production settings',before,experiment:805306368,runs:[]};
try{
 sql('SET GLOBAL key_buffer_size=805306368');if(current()!==805306368)throw Error('CONFIG_NOT_APPLIED');
 for(const n of [1,2]){
  const output=p.join(privateDir,'timeout-keycache-'+n+'.json');
  const r=spawnSync(p.join(privateDir,'contains-closed-bin/TimeoutSequence.exe'),[p.join(privateDir,'reader.json'),output,'status-only'],{encoding:'utf8',windowsHide:true,timeout:90000});
  if(r.status!==0)throw Error('CACHE_DIAGNOSTIC_FAILED');
  const data=JSON.parse(fs.readFileSync(output));record.runs.push({number:n,outcomes:data.outcomes});
  for(const result of data.outcomes)console.log(JSON.stringify({run:n,...result}));
 }
}finally{
 sql('SET GLOBAL key_buffer_size=268435456');record.restored=current();fs.writeFileSync(p.join(privateDir,'keycache-experiment.json'),JSON.stringify(record,null,2));
 if(record.restored!==before)throw Error('CONFIG_RESTORE_FAILED');
 console.log('ORIGINAL_KEY_BUFFER_RESTORED');
}
