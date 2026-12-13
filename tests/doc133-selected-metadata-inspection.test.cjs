'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{inspect}=require('../tools/e2e/tests/support/doc133-selected-metadata-inspection.cjs');
const scope={loteId:'76',raizId:'99',archivoId:'9678',intentoId:'19093',actorRef:'141',ambitoRef:'2',nivelRef:'223',documentoId:'11455',inventarioId:'32858',expedienteId:'717',relacionId:'1141',revisionLote:5491,revisionArchivo:6};
function fixture(patch={}){
 const state={listing:true,indices:1,owner:'141',overlay:0,metadataName:'PRIVATE-FILE.pdf',...patch},seen=[];
 const identity={OrigenLogico:'RA',NivelRef:'223',ExpedienteId:'717',RelacionNivelId:'1141'};
 const values=()=>[{DestinoTipo:'TIPOLOGIA',Valor:'79'},...Array.from({length:state.indices},(_,i)=>({DestinoTipo:'INDICE_GABINETE',DestinoRef:String(14+i),TipoValor:'TEXTO',Valor:'PRIVATE-VALUE'}))];
 const result=()=>({Estado:'INCIERTO',DocumentoId:'11455',InventarioId:'32858',OrigenGabinete:'DA',GabineteId:'10',Expediente:identity,ValoresEfectivos:values()});
 const config={OrigenGabinete:'DA',GabineteId:'10',...(state.listing?{NombreListadoDocumental:{Modo:'COMPLETO'}}:{})};let scans=0;
 async function query(origin,sql,args){
  seen.push({origin,sql,args});assert.match(sql,/^SELECT /);assert.match(sql,/LIMIT (?:1|2|17|1025)$/);assert.doesNotMatch(sql,/;|FOR UPDATE|\b(?:INSERT|UPDATE|DELETE|CALL)\b/);
  if(sql.startsWith('SELECT solicitante_ref')){scans++;return[{solicitante_ref:state.owner,ambito_ref:2,nivel_ref:223,contexto_doc:JSON.stringify({UsuarioRef:state.owner,AmbitoRef:'2',NivelRef:'223'}),config_doc:JSON.stringify({Configuracion:config}),estado:'PENDIENTE_VERIFICACION',revision:5491,detencion_solicitada:1}];}
  if(sql.startsWith('SELECT identidad_expediente_doc'))return[{identidad_expediente_doc:JSON.stringify(identity),estado:'INCIERTO',revision:4}];
  if(sql.startsWith('SELECT estado_recepcion'))return[{estado_recepcion:'RECIBIDO',estado_efecto:'INCIERTO',revision:6,intento_activo_id:'19093',resultado_doc:JSON.stringify(result()),valores_efectivos_doc:JSON.stringify(values())}];
  if(sql.startsWith('SELECT estado,evidencia_doc'))return[{estado:'INCIERTO',evidencia_doc:JSON.stringify(result()),fin_utc:null}];
  if(sql.startsWith('SELECT NOMBRE'))return[{NOMBRE:'synthetic_cabinet'}];
  if(sql.startsWith('SELECT e.ID_EXPEDIENTE'))return[{ID_EXPEDIENTE:717,ID_USUARIO_GESTION:141,ID_EMPRESA_EXPEDIENTE:2,id_registro:1141,nivel:223}];
  if(sql.startsWith('SELECT ID,ID_INVENTARIO_DOCUMENTAL'))return[{ID:11455,ID_INVENTARIO_DOCUMENTAL:32858,ID_EXPEDIENTE:717,ID_USUARIO_GESTION:141}];
  if(sql.startsWith('SELECT ID_REGISTRO_PRODUCION_DOCUMENTAL'))return[{ID_REGISTRO_PRODUCION_DOCUMENTAL:32858,ID_DOCUMENTO_DOCUARCHI_ALMACEN:11455,EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE:717,NOMBRE_GABINETE:'synthetic_cabinet',ID_EMPRESA_DOCUMENTO:2,ID_USUARIO_GESTION:141}];
  if(sql.startsWith('SELECT registro_producion_documental_'))return[{inventario:32858,expediente:717}];
  if(sql.startsWith('SELECT evidencia_doc,fin_utc'))return[{evidencia_doc:JSON.stringify({Codigo:'EXPEDIENTE_CONFIRMADO',Creacion:{CicloArchivoId:'1'},Expediente:identity}),fin_utc:'synthetic-date'}];
  if(sql.startsWith('SELECT evento_id,accion,codigo'))return[{accion:'AUTORIZAR_INVOCACION_DOCUMENTAL'},{accion:'OBSERVAR_RETORNO_DOCUMENTAL'}];
  if(sql.startsWith('SELECT evento_id,accion'))return[{evento_id:123447,accion:'CONSOLIDAR_ESTADO'}];
  if(sql.startsWith('SELECT DATABASE()'))return[{db:state.crossOrigin&&origin==='DA'?'another':'synthetic',host:'local',port:3306,instance:1}];
  if(sql.startsWith('SELECT datos_doc'))return[{datos_doc:JSON.stringify({Esquema:1,ValoresPlan:[{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'CODIGO',Valor:'PRIVATE-CODE'},{DestinoTipo:'CAMPO_EXPEDIENTE',DestinoRef:'NOMBRE',Valor:'PRIVATE-ROOT'}]})}];
  if(sql.startsWith('SELECT origen_doc'))return[{origen_doc:JSON.stringify({Nombre:'PRIVATE-FILE.pdf'})}];
  if(sql.startsWith('SELECT (SELECT COUNT(*)'))return[{names:state.overlay,indices:0}];
  if(sql.startsWith('SELECT detalle_doc'))return[{detalle_doc:JSON.stringify({Version:1,LoteId:'76',RaizId:'99',ArchivoId:state.crossListing?'9679':'9678',Valor:'PRIVATE-LISTING'})}];
  if(sql.includes('Nombre_Tipo_ciclo_archivo'))return[{id:'1',nombre:'Archivo Gestión'}];
  if(sql.startsWith('SELECT e.*'))return[{nivel:'223',ID_USUARIO_GESTION:'141',ID_EMPRESA_EXPEDIENTE:'2',CODIGO_UNICO:'PRIVATE-CODE',ALEAS_EXPEDIENTE:'PRIVATE-CODE',TEMA_EXPEDIENTE:'PRIVATE-ROOT',Id_tipos_ciclo_archivo:1,NOMBRE_CICLO_ARCHIVO:'Archivo Gestión',extra:state.drift&&scans===2?'changed':'stable'}];
  if(sql.includes('FROM ra_tipo_documento'))return[{id:'3'}];if(sql.includes('FROM DA_EXTENSION'))return[{id:'4'}];
  if(sql.includes('information_schema.COLUMNS')){
   const tables={synthetic_cabinet:['ID','ID_EXPEDIENTE','ID_USUARIO_GESTION','ID_INVENTARIO_DOCUMENTAL','DBT','NOMBRE',...Array.from({length:state.indices},(_,i)=>'field_'+i)],registro_producion_documental:['ID_REGISTRO_PRODUCION_DOCUMENTAL','ID_DOCUMENTO_DOCUARCHI_ALMACEN','EXPEDIENTE_ARCHIVO_ID_EXPEDIENTE','NOMBRE_GABINETE','ID_CLASE_DOCUMENTO','ID_TIPO_DOCUMENTO','ID_EMPRESA_DOCUMENTO','ID_USUARIO_GESTION','SEGUNDO_NOMBRE_DOCUMENTO','FORMATO'],ra_cert_indice_expediente:['registro_producion_documental_ID_REGISTRO_PRODUCION_DOCUMENTAL','segundo_nombre','formato','expediente_archivo_ID_EXPEDIENTE']};
   return Object.entries(tables).flatMap(([TABLE_NAME,columns])=>columns.filter(c=>c!==state.omitColumn).map(COLUMN_NAME=>({TABLE_NAME,COLUMN_NAME})));
  }
  if(sql.startsWith('SELECT VISIBLE'))return[{VISIBLE:1}];
  if(sql.startsWith('SELECT CAMPO'))return[{CAMPO:'field_'+(Number(args[1])-14)}];
  if(sql.startsWith('SELECT g.ID'))return[{ID:11455,ID_EXPEDIENTE:717,ID_USUARIO_GESTION:141,NOMBRE:state.metadataName,DBT:4,ID_CLASE_DOCUMENTO:3,ID_TIPO_DOCUMENTO:state.wrongTypology?'80':'79',ID_EMPRESA_DOCUMENTO:2,inventory_user:141,SEGUNDO_NOMBRE_DOCUMENTO:state.listing?'PRIVATE-LISTING':'PRIVATE-FILE.pdf',inventory_format:'.PDF',segundo_nombre:'PRIVATE-FILE.pdf',index_format:'.PDF',indexed_expedition:'717',...Object.fromEntries(Array.from({length:state.indices},(_,i)=>['value_'+i,state.badIndex?'OTHER':'PRIVATE-VALUE']))}];
  if(sql.startsWith('SELECT SEGUNDO_NOMBRE_DOCUMENTO'))return[{SEGUNDO_NOMBRE_DOCUMENTO:'PRIVATE-LISTING'}];
  assert.fail('Unexpected SELECT: '+sql);
 }
 return{query,seen,state};
}
test('selected metadata reuses exact-ID physical control twice, sanitizes output and leaves causal/PDF/native checks unproven',async()=>{
 const f=fixture(),r=await inspect({query:f.query,scope});assert.equal(r.status,'READ_COMPLETE_SELECTED_METADATA_MATCH');assert.equal(r.select,56);assert.equal(r.selectedPhysicalMetadataVerified,true);assert.equal(r.stableBeforeAfter,true);assert.equal(r.latestRootMarker,'123447');
 for(const k of ['fullCatalogVerification','pdfBytesVerified','causalAttributionVerified','reconciliationAuthorized'])assert.equal(r[k],false);
 assert.equal(JSON.stringify(r).includes('PRIVATE'),false);assert.equal(f.seen.some(q=>q.sql.includes('COUNT(*) AS total FROM')),false);assert.equal(r.mutations,0);
});
test('selected metadata accepts 32 frozen indices within 128 SELECT and refuses 33 without querying physical fields',async()=>{
 const f=fixture({indices:32}),r=await inspect({query:f.query,scope});assert.equal(r.select,118);assert.equal(r.indexCount,32);
 const tooMany=fixture({indices:33});await assert.rejects(inspect({query:tooMany.query,scope}),/INDICES_LIMIT_OR_INVALID/);assert.equal(tooMany.seen.some(q=>q.sql.startsWith('SELECT CAMPO')),false);
});
test('selected metadata detects before/after drift without marking a changing snapshot verified',async()=>{const f=fixture({drift:true});await assert.rejects(inspect({query:f.query,scope}),/STATE_CHANGED/);});
test('selected metadata rejects corrected overlays requiring native projection, crossed listing and RA/DA origins',async()=>{
 for(const [patch,code]of [[{overlay:1},/CORRECTION_REQUIRES_NATIVE/],[{crossListing:true},/LISTING_TARGET_INVALID/],[{crossOrigin:true},/ORIGINS_NOT_PROVEN/]]){const f=fixture(patch);await assert.rejects(inspect({query:f.query,scope}),code);assert.equal(f.seen.some(q=>q.sql.startsWith('SELECT g.ID')),false);}
});
test('selected metadata keeps legacy filename semantics when listing configuration is absent',async()=>{const f=fixture({listing:false}),r=await inspect({query:f.query,scope});assert.equal(r.listingChecked,false);assert.equal(r.select,52);});
for(const patch of [{metadataName:'OTHER.pdf'},{wrongTypology:true},{badIndex:true},{omitColumn:'DBT'}])test('selected metadata rejects physical mismatch '+JSON.stringify(patch),async()=>{const f=fixture(patch);await assert.rejects(inspect({query:f.query,scope}),/^Error: DOC111_/);});
test('selected metadata reports the failed physical field through a boolean-only observer before stopping, without a second scan',async()=>{
 for(const [patch,key]of [[{metadataName:'PRIVATE-OTHER.pdf'},'cabinetName'],[{wrongTypology:true},'typology']]){
  const f=fixture(patch);let comparison;
  await assert.rejects(inspect({query:f.query,scope,onDocumentComparison:value=>{comparison=value;}}),/DOCUMENT_VALUES_INVALID/);
  assert.equal(comparison[key],false);assert.equal(Object.keys(comparison).length,13);assert.ok(Object.values(comparison).every(v=>typeof v==='boolean'));assert.equal(JSON.stringify(comparison).includes('PRIVATE'),false);assert.equal(f.seen.filter(q=>q.sql.startsWith('SELECT solicitante_ref')).length,1);
 }
});
test('selected metadata denies invalid scope, changed owner and expired read deadline before proceeding',async()=>{
 let reads=0;await assert.rejects(inspect({query:()=>{reads++;},scope:{...scope,archivoId:'09678'}}),/SCOPE_INVALID/);assert.equal(reads,0);
 const f=fixture({owner:'142'});await assert.rejects(inspect({query:f.query,scope}),/OWNER_CHANGED/);assert.equal(f.seen.length,1);
 let ticks=0;await assert.rejects(inspect({query:()=>{reads++;},scope,now:()=>ticks++?600001:0}),/BUDGET_OR_SELECT_REQUIRED/);assert.equal(reads,0);
});
