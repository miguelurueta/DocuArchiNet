'use strict';
// Caracterización técnica de capacidad; no es verificación del producto ni
// permiso de reparación. Reutiliza la lectura por identidades de DOC133.
const crypto=require('node:crypto'),{isDeepStrictEqual:equal}=require('node:util');
const {inspect:inspectRelations}=require('./doc133-known-effect-inspection.cjs');
const check=(v,c)=>{if(!v)throw Error('DOC133_RECOVERY_SCHEMA_'+c);};
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function inspect({query,scope,now=Date.now}){
 let used=0;const deadline=now()+600000;
 async function scan(){
  const records=[];
  const read=async(origin,sql,args)=>{
   check(now()<deadline&&used<64&&['RA','DA'].includes(origin)&&/^SELECT\b/.test(sql)&&!/;|--|\/\*|\b(?:FOR UPDATE|INTO OUTFILE|INTO DUMPFILE)\b/i.test(sql),'SELECT_OR_BUDGET_REQUIRED');
   used++;const rows=await query(origin,sql,args);check(Array.isArray(rows)&&rows.length<=17&&rows.every(r=>r&&Object.values(r).every(v=>typeof v!=='string'||v.length<=131072)),'ROWS_LIMIT');records.push({origin,sql,args,rows});return rows;
  };
  const relations=await inspectRelations({query:read,scope});check(relations.status==='READ_COMPLETE_RELATIONS_MATCH','REFERENCES_CHANGED');
  const cabinet=records.find(r=>r.sql.startsWith('SELECT NOMBRE FROM system1'))?.rows[0]?.NOMBRE;check(typeof cabinet==='string'&&/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(cabinet),'CABINET_INVALID');
  const origins=[];for(const origin of ['RA','DA']){const rows=await read(origin,'SELECT DATABASE() AS db,@@hostname AS host,@@port AS port,@@server_id AS instance LIMIT 2',[]);check(rows.length===1&&['db','host','port','instance'].every(k=>rows[0][k]!=null&&String(rows[0][k]).length>0),'ORIGIN_INVALID');origins.push(rows[0]);}
  const sameOrigin=equal(origins[0],origins[1]);
  const tables=[];for(const name of ['ra_integracion_lote','ra_integracion_raiz','ra_integracion_archivo','ra_integracion_intento','ra_integracion_evento','registro_producion_documental','ra_cert_indice_expediente',cabinet]){
   const rows=await read('RA','SELECT ENGINE,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? LIMIT 2',[name]);check(rows.length<=1,'AMBIGUOUS_TABLE');
   tables.push({role:name===cabinet?'gabinete':name,present:rows.length===1,transactional:rows.length===1&&rows[0].ENGINE==='InnoDB'&&rows[0].TABLE_TYPE==='BASE TABLE'});
  }
  const columns=[];for(const[role,table,column]of [['nombre_indice','ra_cert_indice_expediente','segundo_nombre'],['nombre_listado','registro_producion_documental','SEGUNDO_NOMBRE_DOCUMENTO'],['nombre_tecnico',cabinet,'NOMBRE']]){
   const rows=await read('RA','SELECT DATA_TYPE,CHARACTER_MAXIMUM_LENGTH,CHARACTER_SET_NAME,IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 2',[table,column]);check(rows.length<=1,'AMBIGUOUS_COLUMN');
   const r=rows[0];if(r)check(['char','varchar','text','tinytext','mediumtext','longtext'].includes(r.DATA_TYPE)&&Number.isSafeInteger(Number(r.CHARACTER_MAXIMUM_LENGTH))&&Number(r.CHARACTER_MAXIMUM_LENGTH)>0&&/^[a-z0-9_]{1,32}$/.test(r.CHARACTER_SET_NAME||'')&&['YES','NO'].includes(r.IS_NULLABLE),'COLUMN_NOT_TEXTUAL');
   columns.push({role,present:!!r,...r?{type:r.DATA_TYPE,maximumCharacters:Number(r.CHARACTER_MAXIMUM_LENGTH),charset:r.CHARACTER_SET_NAME,nullable:r.IS_NULLABLE==='YES'}:{}});
  }
  return{sameOrigin,tables,columns,observationHash:sha(records)};
 }
 const before=await scan(),after=await scan();check(equal(before,after),'STATE_CHANGED');
 return{status:'READ_COMPLETE_RECOVERY_SCHEMA',references:{...scope},...after,stableBeforeAfter:true,transactionalTablesVerified:after.sameOrigin&&after.tables.every(t=>t.transactional),fullCatalogVerification:false,pdfBytesVerified:false,causalAttributionVerified:false,reconciliationAuthorized:false,repairAuthorized:false,select:used,http:0,applicationSessions:0,mutations:0};
}
module.exports={inspect};
