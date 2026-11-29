'use strict';
const {id,check,BASE_URL}=require('./doc119-seguimiento.cjs');

function sourceLot(source,runId){
  check(/^[a-f0-9]{32}$/.test(runId)&&source?.runId===runId&&source.authorizedPlan===true&&source.authorizationRevision==='20261112-http600'&&source.baseUrl===BASE_URL&&id(source.resources?.lotId),'ACCOUNT_LOOKUP_SOURCE_INVALID');
  return source.resources.lotId;
}

async function findSecondAccounts(query,lotId){
  check(id(lotId),'ACCOUNT_LOOKUP_LOT_INVALID');
  const lots=await query('SELECT solicitante_ref AS owner_ref,ambito_ref AS company_ref FROM ra_integracion_lote WHERE lote_id=? LIMIT 2',[lotId]);
  check(lots.length===1&&id(String(lots[0].owner_ref))&&id(String(lots[0].company_ref)),'ACCOUNT_LOOKUP_SCOPE_INVALID');
  const ownerRef=String(lots[0].owner_ref),companyRef=String(lots[0].company_ref);
  // Same base authority as ImportacionCarpetasContextAdapter. Duplicate
  // identities/profile rows are excluded rather than treated as usable logins.
  const rows=await query("SELECT u.id_Remit_Dest_Int AS user_ref,u.Login_Usuario AS login,u.Empresa_Gestion_Documental_id_empresa AS company_ref,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS can_import FROM remit_dest_interno u INNER JOIN empresa_gestion_documental e ON e.ID_EMPRESA=u.Empresa_Gestion_Documental_id_empresa INNER JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.Empresa_Gestion_Documental_id_empresa=? AND u.id_Remit_Dest_Int<>? AND u.Estado_Usuario=1 AND p.IMPORTAR_CARPETAS=1 AND TRIM(u.Login_Usuario)<>'' AND UPPER(TRIM(u.Login_Usuario))<>'CONSULTAPUBLICO' AND (SELECT COUNT(*) FROM remit_dest_interno_perfil_produccion p2 WHERE p2.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int)=1 AND (SELECT COUNT(*) FROM remit_dest_interno u2 WHERE u2.Login_Usuario=u.Login_Usuario)=1 ORDER BY u.Login_Usuario,u.id_Remit_Dest_Int LIMIT 30",[companyRef,ownerRef]);
  check(rows.length<=30,'ACCOUNT_LOOKUP_RESULT_INVALID');
  const seen=new Set();
  const candidates=rows.map(row=>{
    const userRef=String(row.user_ref),login=typeof row.login==='string'?row.login.trim():'';
    check(id(userRef)&&userRef!==ownerRef&&String(row.company_ref)===companyRef&&String(row.active)==='1'&&String(row.can_import)==='1'&&login.length>0&&login.length<=128&&!/[\u0000-\u001f\u007f-\u009f]/.test(login)&&login.toUpperCase()!=='CONSULTAPUBLICO'&&!seen.has(login.toUpperCase()),'ACCOUNT_LOOKUP_RESULT_INVALID');
    seen.add(login.toUpperCase());return {userRef,login};
  });
  return {lotId,ownerRef,companyRef,candidates};
}
async function selectSecondAccount(query,lotId,choose){
  const catalog=await findSecondAccounts(query,lotId);
  check(catalog.candidates.length>0,'SECOND_ACCOUNT_UNAVAILABLE');
  const selected=catalog.candidates.length===1?catalog.candidates[0]:await choose(catalog.candidates);
  check(catalog.candidates.includes(selected),'SECOND_ACCOUNT_SELECTION_INVALID');
  return {userRef:selected.userRef,login:selected.login,companyRef:catalog.companyRef};
}
function validateAuthorityReadAccount(row,role,owner){
  check(['OTHER_OWNER','NO_IMPORT_PERMISSION'].includes(role)&&id(owner?.userRef)&&id(owner?.ambitoRef),'AUTHORITY_ROLE_INVALID');
  check(row&&id(String(row.user_ref))&&id(String(row.company_ref))&&String(row.active)==='1'&&String(row.profile_count)==='1'&&String(row.login_count)==='1'&&['0','1'].includes(String(row.can_import)),'AUTHORITY_ACCOUNT_INVALID');
  const userRef=String(row.user_ref),companyRef=String(row.company_ref),canImport=String(row.can_import)==='1';
  check(userRef!==owner.userRef,'AUTHORITY_OWNER_NOT_DISTINCT');
  check(companyRef===owner.ambitoRef,'AUTHORITY_COMPANY_MISMATCH');
  check(canImport===(role!=='NO_IMPORT_PERMISSION'),'AUTHORITY_PERMISSION_MISMATCH');
  return {role,userRef,companyRef,active:true,canImport};
}
async function readAuthorityReadAccount(query,login,role,owner){
  check(typeof query==='function'&&typeof login==='string'&&login.trim().length>0&&login.trim().length<=128&&!/[\u0000-\u001f\u007f-\u009f]/.test(login)&&login.trim().toUpperCase()!=='CONSULTAPUBLICO','AUTHORITY_LOGIN_INVALID');
  check(['OTHER_OWNER','NO_IMPORT_PERMISSION'].includes(role)&&id(owner?.userRef)&&id(owner?.ambitoRef),'AUTHORITY_ROLE_INVALID');
  let rows;
  try{rows=await query('SELECT u.id_Remit_Dest_Int AS user_ref,u.Empresa_Gestion_Documental_id_empresa AS company_ref,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS can_import,(SELECT COUNT(*) FROM remit_dest_interno_perfil_produccion p2 WHERE p2.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int) AS profile_count,(SELECT COUNT(*) FROM remit_dest_interno u2 WHERE TRIM(u2.Login_Usuario)=TRIM(u.Login_Usuario)) AS login_count FROM remit_dest_interno u INNER JOIN empresa_gestion_documental e ON e.ID_EMPRESA=u.Empresa_Gestion_Documental_id_empresa INNER JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.Empresa_Gestion_Documental_id_empresa=? AND TRIM(u.Login_Usuario)=? LIMIT 2',[owner.ambitoRef,login.trim()]);}
  catch{throw Error('DOC119_AUTHORITY_ACCOUNT_LOOKUP_FAILED');}
  check(Array.isArray(rows)&&rows.length===1,'AUTHORITY_ACCOUNT_NOT_UNIQUE');
  return validateAuthorityReadAccount(rows[0],role,owner);
}
async function readAuthorityReadAccountById(query,userRef,role,owner){
  check(typeof query==='function'&&id(userRef)&&['OTHER_OWNER','NO_IMPORT_PERMISSION'].includes(role)&&id(owner?.userRef)&&id(owner?.ambitoRef),'AUTHORITY_REFERENCE_INVALID');
  let rows;
  try{rows=await query('SELECT u.id_Remit_Dest_Int AS user_ref,u.Login_Usuario AS login,u.Empresa_Gestion_Documental_id_empresa AS company_ref,u.Estado_Usuario AS active,p.IMPORTAR_CARPETAS AS can_import,(SELECT COUNT(*) FROM remit_dest_interno_perfil_produccion p2 WHERE p2.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int) AS profile_count,(SELECT COUNT(*) FROM remit_dest_interno u2 WHERE TRIM(u2.Login_Usuario)=TRIM(u.Login_Usuario)) AS login_count FROM remit_dest_interno u INNER JOIN empresa_gestion_documental e ON e.ID_EMPRESA=u.Empresa_Gestion_Documental_id_empresa INNER JOIN remit_dest_interno_perfil_produccion p ON p.remit_dest_interno_idremit_dest_interno=u.id_Remit_Dest_Int WHERE u.Empresa_Gestion_Documental_id_empresa=? AND u.id_Remit_Dest_Int=? LIMIT 2',[owner.ambitoRef,userRef]);}
  catch{throw Error('DOC119_AUTHORITY_ACCOUNT_LOOKUP_FAILED');}
  check(Array.isArray(rows)&&rows.length===1,'AUTHORITY_ACCOUNT_NOT_UNIQUE');
  const account=validateAuthorityReadAccount(rows[0],role,owner),login=typeof rows[0].login==='string'?rows[0].login.trim():'';
  check(account.userRef===userRef,'AUTHORITY_REFERENCE_CHANGED');
  check(login.length>0&&login.length<=128&&!/[\u0000-\u001f\u007f-\u009f]/.test(login)&&login.toUpperCase()!=='CONSULTAPUBLICO','AUTHORITY_LOGIN_INVALID');
  // The login is ephemeral session input; persist only the separate proof.
  return {account,login};
}
module.exports={sourceLot,findSecondAccounts,selectSecondAccount,validateAuthorityReadAccount,readAuthorityReadAccount,readAuthorityReadAccountById};
