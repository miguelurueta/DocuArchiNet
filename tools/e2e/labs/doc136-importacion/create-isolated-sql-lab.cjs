'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const root=path.resolve(__dirname,'../../../..'),docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe';
const owner=crypto.randomBytes(16).toString('hex'),name='doc136-lab-'+owner.slice(0,12),database='doc136_lab_'+owner.slice(0,12),folder=path.join(root,'.tmp',name),password=crypto.randomBytes(24).toString('hex');
fs.mkdirSync(folder,{recursive:true});
function run(args,input,timeout=15000){const r=cp.spawnSync(docker,args,{input,timeout,encoding:'utf8',windowsHide:true,env:{...process.env,MYSQL_ROOT_PASSWORD:password,MYSQL_PWD:password}});if(r.error||r.status!==0)throw Error('DOC136_DOCKER_'+args[0].toUpperCase()+'_FAILED');return r.stdout.trim();}
async function main(){
 run(['image','inspect','mysql:5.7','--format','{{.Id}}']);
 run(['run','--detach','--name',name,'--label','doc136.owner='+owner,'--env','MYSQL_ROOT_PASSWORD','--env','MYSQL_DATABASE='+database,'--publish','127.0.0.1::3306','mysql:5.7','--sql-mode=NO_ENGINE_SUBSTITUTION']);
 const binding=run(['port',name,'3306/tcp']);if(!/^127\.0\.0\.1:[0-9]{4,5}$/.test(binding))throw Error('DOC136_LOOPBACK_REQUIRED');const port=Number(binding.split(':')[1]);
 let ready=false;for(let i=0;i<40;i++){try{run(['exec','--env','MYSQL_PWD',name,'mysql','-uroot','--batch','--skip-column-names','-e','SELECT 1'],undefined,3000);ready=true;break;}catch(_){await new Promise(r=>setTimeout(r,750));}}
 if(!ready)throw Error('DOC136_LAB_START_TIMEOUT');
 const earlyScope={owner,container:name,database,host:'127.0.0.1',port,password,createdUtc:new Date().toISOString()};fs.writeFileSync(path.join(folder,'private.json'),JSON.stringify(earlyScope));
 const sqlDir=path.join(root,'Doc/Actualizacion/ProduccionDcoumental/ImportacionCarpetas/Sql');
 const files=['01-perfil-importacion-mysql51.sql','02-carga-carpetas-mysql51.sql','04-proveedores-indices-mysql51.sql','07-fuentes-autorizadas-mysql51.sql','08-preparacion-segmentada-mysql51.sql','10-instalar-correccion-nombre-mysql51.sql','11-correccion-indices-mysql51.sql','11-diagnostico-persistente-mysql51.sql'];
 const tables=new Map();for(const file of files){const sql=fs.readFileSync(path.join(sqlDir,file),'utf8');for(const m of sql.matchAll(/CREATE TABLE(?: IF NOT EXISTS)?\s+(ra_integracion_[a-z_]+)\s*\([\s\S]*?\)\s*ENGINE\s*=\s*InnoDB[^;]*;/gi)){if(!tables.has(m[1]))tables.set(m[1],m[0]);}}
 const schema=[...tables.values()].join('\n')+"\nCREATE TABLE remit_dest_interno_perfil_produccion (IMPORTAR_CARPETAS TINYINT UNSIGNED NOT NULL DEFAULT 0) ENGINE=InnoDB;\nCREATE TABLE doc136_lab_owner (owner CHAR(32) NOT NULL PRIMARY KEY);\nINSERT INTO doc136_lab_owner VALUES ('"+owner+"');\n";
 run(['exec','-i','--env','MYSQL_PWD',name,'mysql','-uroot',database],schema,20000);
 const manifest={owner,container:name,database,host:'127.0.0.1',port,password,createdUtc:new Date().toISOString(),schemaTables:tables.size};
 fs.writeFileSync(path.join(folder,'private.json'),JSON.stringify(manifest));
 fs.writeFileSync(path.join(root,'.tmp/doc136-isolated-sql-latest.json'),JSON.stringify({owner,container:name,database,host:'127.0.0.1',port,folder,manifest:path.join(folder,'private.json')}));
 console.log(JSON.stringify({status:'ISOLATED_LAB_READY',container:name,database,host:'127.0.0.1',port,schemaTables:tables.size}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
