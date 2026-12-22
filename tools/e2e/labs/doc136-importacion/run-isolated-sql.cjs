'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../../../..');
const index=process.argv.indexOf('--manifest');if(index<0||!process.argv[index+1]){console.error('DOC136_ISOLATED_LAB_MANIFEST_REQUIRED');process.exit(1);}
const file=path.resolve(process.argv[index+1]),scope=JSON.parse(fs.readFileSync(file,'utf8'));
if(scope.host!=='127.0.0.1'||!/^[a-f0-9]{32}$/.test(scope.owner||'')||scope.container!=='doc136-lab-'+scope.owner.slice(0,12)||scope.database!=='doc136_lab_'+scope.owner.slice(0,12)){console.error('DOC136_LAB_SCOPE_INVALID');process.exit(1);}
const docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe',probe=cp.spawnSync(docker,['inspect',scope.container,'--format','{{.Config.Image}} {{index .Config.Labels "doc136.owner"}}'],{timeout:10000,encoding:'utf8',windowsHide:true});
if(probe.status!==0||probe.stdout.trim()!=='mysql:5.7 '+scope.owner){console.error('DOC136_LAB_OWNER_CHANGED');process.exit(1);}
const valuesOnly=process.argv.includes('--values'),folder=path.dirname(file),native=path.join(folder,valuesOnly?'native-values':'native');fs.mkdirSync(native,{recursive:true});
const {compileBehaviorHarness}=require(path.join(root,'tests/doc110-perfil-importacion-behavior.test.cjs'));
try{const built=compileBehaviorHarness(native),result=cp.spawnSync(built.exe,[valuesOnly?'--doc136-isolated-sql-values':'--doc136-isolated-sql'],{input:JSON.stringify(scope),encoding:'utf8',timeout:120000,windowsHide:true});const report=(result.stdout||'')+(result.stderr||'');fs.writeFileSync(path.join(folder,valuesOnly?'sql-values-result.log':'sql-result.log'),report);console.log(report.trim());if(result.status!==0||!report.replaceAll(String.fromCharCode(13),'').split(String.fromCharCode(10)).includes(valuesOnly?'DOC136_SQL_VALUES_CASES=6':'DOC136_SQL_CASES=15'))process.exitCode=1;}catch(_){console.error('DOC136_SQL_BUILD_OR_EXECUTION_FAILED');process.exitCode=1;}
