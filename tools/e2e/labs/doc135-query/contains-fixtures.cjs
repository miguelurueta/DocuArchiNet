const fs=require('fs'),p=require('path');const lines=[];
for(const [table,collation]of [['doc135_contains_ci','utf8_general_ci'],['doc135_contains_bin','utf8_bin']]){
 lines.push('CREATE TABLE IF NOT EXISTS '+table+' (ID INT NOT NULL PRIMARY KEY,DBT INT NULL,MATRICULA INT NULL,RAZONSOCIAL VARCHAR(240) COLLATE '+collation+',NITCEDULA VARCHAR(20),RECIBOCAJA VARCHAR(20),DATE1 DATE,KEY mat(MATRICULA),KEY razon(RAZONSOCIAL),KEY nit(NITCEDULA),KEY recibo(RECIBOCAJA)) ENGINE=MyISAM DEFAULT CHARSET=utf8;');
 const rows=[];for(let n=1;n<=160;n++)rows.push(`(${1000000+n},${n<=40?2:0},${100000+n},'needle${String(n).padStart(5,'0')}','0000${n}','REC${n}','2026-12-18')`);
 for(const [id,dbt,mat,name]of [[201,0,-12345,"needle O'HARA %_!"],[202,0,0,'NËEDLE Mixed'],[203,'NULL','NULL','needle hidden NULL'],[204,2,12345,'needle blocked'],[205,-2,123456,'needle minus active'],[206,1,-123456,'Needle case'],[207,0,2147483647,'needle maximum'],[208,0,-2147483648,'needle minimum'],[209,0,100099,'needle duplicate'],[210,0,100100,'NEEDLE DUPLICATE']])rows.push(`(${id},${dbt},${mat},'${name.replaceAll("'","''")}','0000123','REC_SPECIAL','2026-12-18')`);
 lines.push('INSERT IGNORE INTO '+table+' (ID,DBT,MATRICULA,RAZONSOCIAL,NITCEDULA,RECIBOCAJA,DATE1) VALUES '+rows.join(',')+';');
}


const {spawnSync}=require('child_process');
const identity=spawnSync('docker',['inspect','--format','{{index .Config.Labels "com.docuarchi.lab"}}','doc135-query-lab-mysql-1'],{encoding:'utf8',windowsHide:true});
if(identity.status!==0||identity.stdout.trim()!=='doc135')throw Error('LAB_IDENTITY_MISMATCH');
const run=spawnSync('docker',['exec','-i','doc135-query-lab-mysql-1','sh','/opt/doc135/mysql-client.sh','--default-character-set=utf8','--batch','doc135_lab'],{input:'SET NAMES utf8;\n'+lines.join('\n')+'\n',encoding:'utf8',windowsHide:true,timeout:30000});
if(run.status!==0)throw Error('FIXTURE_SETUP_FAILED');
console.log('TWO_LOCAL_FIXTURES_READY_MERCANTIL_UNCHANGED');
