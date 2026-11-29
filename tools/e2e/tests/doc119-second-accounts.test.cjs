'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {BASE_URL}=require('./support/doc119-seguimiento.cjs');
const {sourceLot,findSecondAccounts,selectSecondAccount,validateAuthorityReadAccount,readAuthorityReadAccount,readAuthorityReadAccountById}=require('./support/doc119-second-accounts.cjs');
const {parseArgs}=require('../scripts/inspect-doc119-second-accounts.cjs');
const runId='a'.repeat(32);
test('DOC119 inventario vincula lote a la corrida sin aceptar rutas o destino ajenos',()=>{
  assert.deepEqual(parseArgs(['--run',runId,'--source-run','b'.repeat(32)]),{runId,sourceRunId:'b'.repeat(32)});
  assert.throws(()=>parseArgs(['--run','../private','--source-run',runId]),/ARGUMENT_INVALID/);
  const source={runId,baseUrl:BASE_URL,authorizedPlan:true,authorizationRevision:'20261112-http600',resources:{lotId:'5'}};
  assert.equal(sourceLot(source,runId),'5');
  for(const patch of [{authorizedPlan:false},{baseUrl:'https://elsewhere.invalid/'},{resources:{lotId:'0'}}])assert.throws(()=>sourceLot({...source,...patch},runId),/SOURCE_INVALID/);
});
test('DOC119 inventario limita SELECT a empresa del lote, excluye propietario y no proyecta secretos',async()=>{
  const calls=[];
  const result=await findSecondAccounts(async(sql,args)=>{calls.push({sql,args});return calls.length===1?[{owner_ref:'141',company_ref:'2'}]:[{user_ref:'142',login:'OTRA.PRUEBA',company_ref:'2',active:1,can_import:1,password:'synthetic-never-projected'}];},'5');
  assert.equal(calls.length,2);assert.deepEqual(calls[0].args,['5']);assert.deepEqual(calls[1].args,['2','141']);
  assert.match(calls[1].sql,/u\.Estado_Usuario=1 AND p\.IMPORTAR_CARPETAS=1/);assert.match(calls[1].sql,/LIMIT 30$/);
  for(const call of calls){assert.match(call.sql,/^SELECT /);assert.doesNotMatch(call.sql,/\b(?:UPDATE|INSERT|DELETE|CALL|SET|DROP)\b/i);assert.doesNotMatch(call.sql,/\b(?:PASW|password|PASW_DBMS_MODULO)\b/i);}
  assert.deepEqual(result,{lotId:'5',ownerRef:'141',companyRef:'2',candidates:[{userRef:'142',login:'OTRA.PRUEBA'}]});
});
test('DOC119 inventario informa cero candidatas y rechaza identidad/permiso discordantes',async()=>{
  const scope=[{owner_ref:'141',company_ref:'2'}];
  assert.deepEqual((await findSecondAccounts(async sql=>sql.includes('FROM ra_integracion_lote')?scope:[],'5')).candidates,[]);
  for(const patch of [{user_ref:'141'},{company_ref:'3'},{can_import:0},{active:0},{login:'CONSULTAPUBLICO'},{login:'bad\u001blogin'}]){
    const row={user_ref:'142',login:'OTRA.PRUEBA',company_ref:'2',active:1,can_import:1,...patch};
    await assert.rejects(()=>findSecondAccounts(async sql=>sql.includes('FROM ra_integracion_lote')?scope:[row],'5'),/RESULT_INVALID/);
  }
  let calls=0;await assert.rejects(()=>findSecondAccounts(async()=>{calls++;return [];},'5'),/SCOPE_INVALID/);assert.equal(calls,1);
});

test('DOC119 login usa nombre canonico de la unica candidata sin volver a solicitar usuario',async()=>{
  let calls=0;
  const candidate=await selectSecondAccount(async()=>++calls===1?[{owner_ref:'141',company_ref:'2'}]:[{user_ref:'136',login:' CAROLINA.CRUZ ',company_ref:'2',active:1,can_import:1}],'5',async()=>assert.fail('single candidate must not ask for an account name'));
  assert.deepEqual(candidate,{userRef:'136',login:'CAROLINA.CRUZ',companyRef:'2'});assert.equal(calls,2);
});

test('DOC119 seleccion multiple solo acepta una cuenta del inventario vigente y cero candidatas no inicia login',async()=>{
  const users=[{user_ref:'136',login:'CAROLINA.CRUZ',company_ref:'2',active:1,can_import:1},{user_ref:'142',login:'OTRA.PRUEBA',company_ref:'2',active:1,can_import:1}];
  const query=async sql=>sql.includes('FROM ra_integracion_lote')?[{owner_ref:'141',company_ref:'2'}]:users;
  assert.equal((await selectSecondAccount(query,'5',async items=>items[1])).login,'OTRA.PRUEBA');
  await assert.rejects(()=>selectSecondAccount(query,'5',async()=>({userRef:'999',login:'FUERA'})),/SELECTION_INVALID/);
  await assert.rejects(()=>selectSecondAccount(async sql=>sql.includes('FROM ra_integracion_lote')?[{owner_ref:'141',company_ref:'2'}]:[],'5',async()=>assert.fail('no candidates must stop')),/SECOND_ACCOUNT_UNAVAILABLE/);
});

for(const [role,patch]of [['OTHER_OWNER',{}],['NO_IMPORT_PERMISSION',{can_import:0}]])test('FI13 califica cuenta existente '+role+' sin retornar login o datos privados',()=>{
 const row={user_ref:'142',company_ref:'2',active:1,can_import:1,profile_count:1,login_count:1,login:'PRIVATE_LOGIN',password:'PRIVATE_PASSWORD',...patch},before=structuredClone(row);
 assert.deepEqual(validateAuthorityReadAccount(row,role,{userRef:'141',ambitoRef:'2'}),{role,userRef:'142',companyRef:patch.company_ref||'2',active:true,canImport:role!=='NO_IMPORT_PERMISSION'});assert.deepEqual(row,before);
});
for(const [label,patch]of Object.entries({owner:{user_ref:'141'},company:{company_ref:'3'},inactive:{active:0},permission:{can_import:0},missingPermission:{can_import:null},duplicateProfile:{profile_count:2},duplicateLogin:{login_count:2},invalidId:{user_ref:'0'}}))test('FI13 cuenta rechaza '+label,()=>{
 assert.throws(()=>validateAuthorityReadAccount({user_ref:'142',company_ref:'2',active:1,can_import:1,profile_count:1,login_count:1,...patch},'OTHER_OWNER',{userRef:'141',ambitoRef:'2'}),/^Error: DOC119_AUTHORITY_[A-Z_]+$/);
});
test('FI13 cuenta exige una sola empresa y falta de permiso real segun el rol',()=>{
 const row={user_ref:'142',company_ref:'2',active:1,can_import:1,profile_count:1,login_count:1},owner={userRef:'141',ambitoRef:'2'};
 assert.throws(()=>validateAuthorityReadAccount(row,'OTHER_COMPANY',owner),/ROLE_INVALID/);
 assert.throws(()=>validateAuthorityReadAccount(row,'NO_IMPORT_PERMISSION',owner),/PERMISSION_MISMATCH/);
 assert.throws(()=>validateAuthorityReadAccount(row,'UNKNOWN',owner),/ROLE_INVALID/);
 assert.throws(()=>validateAuthorityReadAccount(row,'OTHER_OWNER',null),/ROLE_INVALID/);
});
test('FI13 SELECT parametrizado consulta solo login introducido, sin catalogo ni columnas secretas',async()=>{
 let calls=0;const login=" PRIVATE' OR 1=1 -- ";
 const result=await readAuthorityReadAccount(async(sql,args)=>{
  calls++;assert.match(sql,/^SELECT /);assert.match(sql,/WHERE u\.Empresa_Gestion_Documental_id_empresa=\? AND TRIM\(u\.Login_Usuario\)=\? LIMIT 2$/);assert.doesNotMatch(sql,/PRIVATE|\b(?:password|PASW|INSERT|UPDATE|DELETE|CALL|SET)\b/i);assert.deepEqual(args,['2',login.trim()]);
  return [{user_ref:'142',company_ref:'2',active:1,can_import:1,profile_count:1,login_count:1}];
 },login,'OTHER_OWNER',{userRef:'141',ambitoRef:'2'});
 assert.equal(calls,1);assert.equal(result.userRef,'142');assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
});
test('FI13 SELECT ambiguo o fallido detiene sin filtrar ni repetir consulta',async()=>{
 const owner={userRef:'141',ambitoRef:'2'},row={user_ref:'142',company_ref:'2',active:1,can_import:1,profile_count:1,login_count:1};
 for(const rows of [[],[row,row],null]){let calls=0;await assert.rejects(readAuthorityReadAccount(async()=>{calls++;return rows;},'PRIVATE_LOGIN','OTHER_OWNER',owner),/ACCOUNT_NOT_UNIQUE/);assert.equal(calls,1);}
 let calls=0;await assert.rejects(readAuthorityReadAccount(async()=>{calls++;throw Error('PRIVATE_PASSWORD connection string');},'PRIVATE_LOGIN','OTHER_OWNER',owner),e=>{assert.equal(e.message,'DOC119_AUTHORITY_ACCOUNT_LOOKUP_FAILED');assert.doesNotMatch(JSON.stringify(e),/PRIVATE/);return true;});assert.equal(calls,1);
});
test('FI13 entrada invalida detiene antes del SELECT',async()=>{
 let calls=0;const query=async()=>{calls++;return [];},owner={userRef:'141',ambitoRef:'2'};
 for(const login of ['',null,'CONSULTAPUBLICO','bad\u001blogin','a'.repeat(129)])await assert.rejects(readAuthorityReadAccount(query,login,'OTHER_OWNER',owner),/LOGIN_INVALID/);
 await assert.rejects(readAuthorityReadAccount(query,'PRIVATE','UNKNOWN',owner),/ROLE_INVALID/);assert.equal(calls,0);
 await assert.rejects(readAuthorityReadAccount(query,'PRIVATE','OTHER_COMPANY',owner),/ROLE_INVALID/);assert.equal(calls,0);
});

for(const [userRef,role,permission]of [['136','OTHER_OWNER',1],['194','NO_IMPORT_PERMISSION',0]])test('FI13 ID fijado '+userRef+' resuelve login canónico y separa prueba persistible',async()=>{
 let calls=0;const row={user_ref:userRef,login:' PRIVATE_CANONICAL_LOGIN ',company_ref:'2',active:1,can_import:permission,profile_count:1,login_count:1,password:'PRIVATE_NEVER_SELECTED'},before=structuredClone(row);
 const result=await readAuthorityReadAccountById(async(sql,args)=>{
  calls++;assert.match(sql,/^SELECT /);assert.match(sql,/WHERE u\.Empresa_Gestion_Documental_id_empresa=\? AND u\.id_Remit_Dest_Int=\? LIMIT 2$/);assert.doesNotMatch(sql,/\b(?:PASW|password|INSERT|UPDATE|DELETE|CALL)\b/i);assert.deepEqual(args,['2',userRef]);return [row];
 },userRef,role,{userRef:'141',ambitoRef:'2'});
 assert.equal(calls,1);assert.equal(result.login,'PRIVATE_CANONICAL_LOGIN');assert.deepEqual(result.account,{role,userRef,companyRef:'2',active:true,canImport:permission===1});assert.doesNotMatch(JSON.stringify(result.account),/PRIVATE/);assert.deepEqual(row,before);
});
test('FI13 ID fijado rechaza cambio de identidad, rol o login inválido sin revelar datos',async()=>{
 const owner={userRef:'141',ambitoRef:'2'},row={user_ref:'136',login:'PRIVATE_LOGIN',company_ref:'2',active:1,can_import:1,profile_count:1,login_count:1};
 for(const patch of [{user_ref:'137'},{company_ref:'3'},{can_import:0},{active:0},{profile_count:2},{login_count:2},{login:''},{login:'CONSULTAPUBLICO'},{login:'bad\u001blogin'}]){
  await assert.rejects(readAuthorityReadAccountById(async()=>[{...row,...patch}],'136','OTHER_OWNER',owner),e=>{assert.match(e.message,/^DOC119_AUTHORITY_[A-Z_]+$/);assert.doesNotMatch(JSON.stringify(e),/PRIVATE/);return true;});
 }
 for(const rows of [[],[row,row],null])await assert.rejects(readAuthorityReadAccountById(async()=>rows,'136','OTHER_OWNER',owner),/ACCOUNT_NOT_UNIQUE/);
});
test('FI13 ID fijado inválido no consulta y fallo SELECT no se reintenta o filtra',async()=>{
 let calls=0;const owner={userRef:'141',ambitoRef:'2'},query=async()=>{calls++;throw Error('PRIVATE_DB_PASSWORD');};
 for(const ref of ['0','136 OR 1=1',null])await assert.rejects(readAuthorityReadAccountById(query,ref,'OTHER_OWNER',owner),/REFERENCE_INVALID/);
 await assert.rejects(readAuthorityReadAccountById(query,'136','OTHER_COMPANY',owner),/REFERENCE_INVALID/);assert.equal(calls,0);
 await assert.rejects(readAuthorityReadAccountById(query,'136','OTHER_OWNER',owner),e=>{assert.equal(e.message,'DOC119_AUTHORITY_ACCOUNT_LOOKUP_FAILED');assert.doesNotMatch(JSON.stringify(e),/PRIVATE/);return true;});assert.equal(calls,1);
});
