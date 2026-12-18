const fs=require('fs'),p=require('path');const root=p.resolve(__dirname,'../../../..');
const raw=fs.readFileSync(p.join(root,'Docuarchi/ClassDaGabinete.vb'));const text=raw[0]===255&&raw[1]===254?raw.toString('utf16le'):raw.toString('utf8');
const structure=text.split('Public Structure stru_permiso_gabinete')[1].split('End Structure')[0];const fields=[...structure.matchAll(/\bDim\s+([A-Z_]+)/g)].map(m=>m[1]);if(fields.length!==27)throw Error('Permission schema changed');
const list=[];
list.push("CREATE TABLE IF NOT EXISTS doc135_ro_fixture (id INT PRIMARY KEY, owner VARCHAR(40) NOT NULL) ENGINE=MyISAM; INSERT IGNORE INTO doc135_ro_fixture VALUES(1,'SQL-READONLY-01-v1');");
list.push('CREATE TABLE IF NOT EXISTS system1(id_gabinete INT PRIMARY KEY,NOMBRE VARCHAR(64) NOT NULL) ENGINE=MyISAM DEFAULT CHARSET=utf8;');
for(const kind of ['grupos','usuarios']){
 const id=kind==='grupos'?'GRUPOS_DA_Clave_Grupo':'USUARIOS_DA_Clave_Usuario';
 list.push('CREATE TABLE IF NOT EXISTS permisos_'+kind+'_gabinetes ('+id+' INT NOT NULL,NOMBRE_GABINETE VARCHAR(64) NOT NULL,'+fields.map(n=>n+' INT NOT NULL DEFAULT 0').join(',')+',PRIMARY KEY('+id+',NOMBRE_GABINETE)) ENGINE=MyISAM DEFAULT CHARSET=utf8;');
}
list.push('CREATE TABLE IF NOT EXISTS DETALLE_GABIENETE(IDENTI INT PRIMARY KEY,id_gabinete INT NOT NULL,TIPO VARCHAR(40) NOT NULL,CAMPO VARCHAR(64) NOT NULL,VISIBLE INT NOT NULL,SISTEMA INT NOT NULL,ESTADO INT NOT NULL,INFOCAMPO VARCHAR(40) NOT NULL,CAMPO_PUBLICO INT NOT NULL,CAMPO_UNICO INT NOT NULL,CAMPO_RADICADO INT NOT NULL,ALEAS_CAMPO VARCHAR(64) NOT NULL,CAMPO_ENABLE_DISABLE INT NOT NULL) ENGINE=MyISAM DEFAULT CHARSET=utf8;');
list.push("CREATE TABLE IF NOT EXISTS doc135_ro_cabinet_b LIKE mercantil; INSERT IGNORE INTO doc135_ro_cabinet_b (ID,DBT,DATE1,MATRICULA,RAZONSOCIAL) VALUES (1,0,'2026-12-18',777001,'DOC135 SESSION FIXTURE'),(2,2,'2026-12-18',777001,'DOC135 INACTIVE'),(3,1,'2026-12-18',777001,'DOC135 SESSION FIXTURE'),(4,NULL,'2026-12-18',777001,'DOC135 NULL STATE');");
list.push("INSERT IGNORE INTO system1 VALUES(1,'mercantil'),(2,'doc135_ro_cabinet_b');");
list.push("INSERT IGNORE INTO permisos_grupos_gabinetes(GRUPOS_DA_Clave_Grupo,NOMBRE_GABINETE,CONSULTA_IMAGEN) VALUES (9100135,'mercantil',1),(9100136,'doc135_ro_cabinet_b',1);");
list.push("INSERT IGNORE INTO permisos_usuarios_gabinetes(USUARIOS_DA_Clave_Usuario,NOMBRE_GABINETE,CONSULTA_IMAGEN) VALUES (9100135,'mercantil',1),(9100135,'doc135_ro_cabinet_b',0),(9100137,'mercantil',1),(9100138,'mercantil',1);");
let id=0;for(const cabinet of [1,2])for(const [name,type]of [['MATRICULA','INT'],['RAZONSOCIAL','VARCHAR'],['NITCEDULA','VARCHAR'],['RECIBOCAJA','VARCHAR'],['DATE1','DATE']])list.push(`INSERT IGNORE INTO DETALLE_GABIENETE VALUES(${++id},${cabinet},'${type}','${name}',1,0,0,'',0,0,0,'${name}',1);`);
const fixtureSql='SET NAMES utf8;\n'+list.join('\n')+'\n';

const {spawnSync}=require('child_process');
const docker=argv=>spawnSync('docker',argv,{encoding:'utf8',windowsHide:true,timeout:30000});
const identity=docker(['inspect','--format','{{index .Config.Labels "com.docuarchi.lab"}}','doc135-query-lab-mysql-1']);if(identity.status!==0||identity.stdout.trim()!=='doc135')throw Error('LOCAL_LAB_REQUIRED');
function sql(input){const r=spawnSync('docker',['exec','-i','doc135-query-lab-mysql-1','sh','/opt/doc135/mysql-client.sh','--batch','--skip-column-names','doc135_lab'],{input,encoding:'utf8',windowsHide:true,timeout:30000});if(r.status!==0)throw Error('FIXTURE_SQL_FAILED');return r.stdout.trim();}
const marker=Number(sql("SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='doc135_lab' AND TABLE_NAME='doc135_ro_fixture';"));
if(marker===0){const count=Number(sql("SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='doc135_lab' AND TABLE_NAME IN ('system1','permisos_grupos_gabinetes','permisos_usuarios_gabinetes','DETALLE_GABIENETE','doc135_ro_cabinet_b');"));if(count!==0)throw Error('UNOWNED_AUTH_TABLES_EXIST');}
else if(sql('SELECT owner FROM doc135_ro_fixture WHERE id=1;')!=='SQL-READONLY-01-v1')throw Error('FIXTURE_OWNER_MISMATCH');
sql(fixtureSql);console.log('OWNED_AUTH_METADATA_FIXTURE_READY');
