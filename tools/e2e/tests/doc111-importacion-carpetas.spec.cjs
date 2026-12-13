'use strict';
const {test} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {MODES,validateProfile,readFixture,assertAuthorizations,loginObservation,openSession,createDriver,createSelectControls,runRec,runResume,runReconciliationResume,runCompletedVerification} = require('./support/doc111-importacion-carpetas.cjs');
const {captureCodeEvidence} = require('./support/doc110-code-evidence.cjs');
const {queryRows} = require('../scripts/support/doc32-e2e-odbc.cjs');

function scopeSha() {
  const root=path.resolve(__dirname,'../../..');
  const dirs=['Modelo/ProduccionDocumental/ImportacionCarpetas','DTOs/ProduccionDocumental/ImportacionCarpetas','Services/ProduccionDocumental/ImportacionCarpetas','Infrastructure/ProduccionDocumental/ImportacionCarpetas','Infrastructure/Repositories/ProduccionDocumental/ImportacionCarpetas','js/gestion/ImportacionCarpetas'];
  const files=dirs.flatMap(d=>fs.readdirSync(path.join(root,d)).filter(n=>/\.(vb|js|css)$/.test(n)).map(n=>d+'/'+n));
  files.push('tools/e2e/tests/support/doc111-degradation.cjs','tools/e2e/tests/support/doc110-missing-schema.cjs','tools/e2e/tests/support/doc110-permission-revocation.cjs','tools/e2e/tests/support/doc110-admin-navigation.cjs','tools/e2e/scripts/support/doc110-profile-schema-db.ps1','tools/e2e/scripts/run-workflow-e2e-platform.cjs');
  files.push('js/gestion/WebFormProducionDocumental.js','webservice/WebServiceImportacionCarpetas.asmx.vb','webservice/WebServiceImportacionCarpetas.Composicion.vb','generic_control/ImportacionCarpetasUpload.ashx.vb','tools/e2e/tests/support/doc111-partial-profile.cjs','tools/e2e/tests/support/doc111-importacion-carpetas.cjs','tools/e2e/tests/doc111-importacion-carpetas.spec.cjs','tools/e2e/scripts/run-doc111-importacion-carpetas.cjs','tools/e2e/scripts/support/doc32-e2e-odbc.cjs','tools/e2e/scripts/query-doc32-odbc-fingerprint.ps1');
  files.push('tools/e2e/tests/support/doc131-diagnostico.cjs','tools/e2e/tests/support/doc131-egresos.cjs','tools/e2e/tests/support/doc131-egresos-continuation.cjs');
  files.push('tools/e2e/tests/support/doc132-nombre-listado.cjs');
  files.push('tools/e2e/tests/support/doc132-correccion-indices.cjs','tools/e2e/tests/support/doc132-indices-window.cjs');
  files.push('tools/e2e/tests/support/doc130-correccion-nombre.cjs','tools/e2e/tests/support/doc130-name-continuation.cjs','tools/e2e/tests/support/doc130-name-race.cjs','tools/e2e/tests/support/doc110-safe-request.cjs','tools/e2e/tests/support/doc117-almacenamiento.cjs','tools/e2e/tests/support/doc114-plan-importacion.cjs','tools/e2e/scripts/support/e2e-test-resource-lifecycle.cjs');
  return crypto.createHash('sha256').update(JSON.stringify(files.sort().map(file=>({file,sha:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')})))).digest('hex');
}

// Configuracion/runner existentes. Ninguna repeticion automatica de mutaciones.
test.use({screenshot:'off',trace:'off',video:'off'});
test.describe.configure({mode:'serial',retries:0,timeout:900000});
for (const mode of MODES) test('DOC-111 REC-01/02 ' + mode, async ({browser}) => {
  test.skip(process.env.DOC111_E2E_AUTHORIZED !== 'true' || process.env.DOC111_E2E_SCENARIO !== mode,
    'NO_EJECUTADO: requiere autorizacion DOC-111 especifica de ambiente, cuenta, efectos, descartables y SELECT.');
  if(process.env.DOC133_LAB_MANIFEST){
    if(mode!=='EXPEDIENTE'||process.env.DOC111_E2E_PREPARED_WINDOW||process.env.DOC132_RECEPTION_MANIFEST||['LISTING_PROFILE','EGRESOS_PROFILE','NAME_PROFILE','HISTORY_PROFILE','RESUME_LOT','VERIFY_LOT','PARTIAL_PROPOSAL','DEGRADATION_PROFILE'].some(k=>process.env['DOC111_E2E_'+k]))throw Error('DOC133_LAB_AMBIGUOUS_WINDOW');
    const purpose=JSON.parse(fs.readFileSync(process.env.DOC133_LAB_MANIFEST,'utf8')).purpose;
    await require(purpose==='RECOVERY_THREE_FILE_EXISTING_E2E'?'./support/doc133-three-file-continuation.cjs':purpose==='RECOVERY_THREE_FILE_E2E'?'./support/doc133-three-file-e2e.cjs':purpose==='RESTORATION_INTEGRATION'?'./support/doc133-restoration-laboratory.cjs':'./support/doc133-laboratory-host.cjs').runConfigured({browser});return;
  }
  if(process.env.DOC111_E2E_PREPARED_WINDOW){
    if(process.env.DOC132_RECEPTION_MANIFEST||['LISTING_PROFILE','EGRESOS_PROFILE','NAME_PROFILE','HISTORY_PROFILE','RESUME_LOT','VERIFY_LOT','PARTIAL_PROPOSAL','DEGRADATION_PROFILE'].some(k=>process.env['DOC111_E2E_'+k]))throw Error('DOC111_PREPARED_AMBIGUOUS_WINDOW');
    await require('./support/doc133-preparado-host.cjs').runConfigured({browser});return;
  }
  if(process.env.DOC132_RECEPTION_MANIFEST){
    if(mode!=='EXPEDIENTE')throw Error('DOC132_RECEPTION_MODE_INVALID');
    await require('./support/doc132-reception-host.cjs').runConfigured({browser});return;
  }
  const authorization = Object.fromEntries(['environment','account','effects','discardable','select'].map(k => [k,process.env['DOC111_AUTH_' + k.toUpperCase()] === 'true']));
  let auth,peerAuth,stage='PRECHECK',nameProfile,budget,listingProfile;
  const historyText=process.env.DOC111_E2E_HISTORY_PROFILE;
  try {
    let profile = validateProfile(JSON.parse(process.env.DOC111_E2E_PROFILE));
    listingProfile=process.env.DOC111_E2E_LISTING_PROFILE?require('./support/doc132-nombre-listado.cjs').validateWindow(JSON.parse(process.env.DOC111_E2E_LISTING_PROFILE),profile):null;
    const diagnosticWindow=process.env.DOC111_LISTING_DIAGNOSTIC_WINDOW;
    if(diagnosticWindow){if(listingProfile?.version!==1||diagnosticWindow!==listingProfile.windowId)throw Error('DOC111_LISTING_SCOPE_INVALID');authorization.diagnosticFaultWindow=diagnosticWindow;}
    if(listingProfile){
      if(mode!=='EXPEDIENTE'||process.env.DOC111_AUTH_LISTING!=='true'||['DIAGNOSE','VERIFY_LOT','RESUME_LOT','PARTIAL_PROPOSAL','DEGRADATION_PROFILE','NAME_PROFILE','HISTORY_PROFILE','EGRESOS_PROFILE'].some(k=>process.env['DOC111_E2E_'+k]&&process.env['DOC111_E2E_'+k]!=='false'))throw Error('DOC111_LISTING_SCOPE_INVALID');
      assertAuthorizations(authorization);
      if(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex')!==listingProfile.dllSha256)throw Error('DOC111_LISTING_RUNTIME_NOT_ACTIVATED');
      if([5,6].includes(listingProfile.version)){if(process.env.DOC111_AUTH_INDICES!=='true')throw Error('DOC111_INDICES_AUTHORIZATION_REQUIRED');authorization.indicesWindow=listingProfile.windowId;}
      if(listingProfile.version===6){if(process.env.DOC111_AUTH_INDICES_EXISTING!=='true')throw Error('DOC111_INDICES_EXISTING_AUTHORIZATION_REQUIRED');authorization.indicesExistingWindow=listingProfile.windowId;}
      const store=require('../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore();const lease=await store.acquire({contractId:'doc132-listing-window',scope:'local',role:'single-file',resourceKey:listingProfile.windowId,generation:listingProfile.windowId});await store.consume(lease,listingProfile.windowId);authorization.listingWindow=listingProfile.windowId;
    }
    const egresosText=process.env.DOC111_E2E_EGRESOS_PROFILE;
    const egresosProfile=egresosText?require('./support/doc131-egresos.cjs').validateWindow(JSON.parse(egresosText),profile):null;
    const historyProfile=historyText?require('./support/doc131-diagnostico.cjs').validateWindow(JSON.parse(historyText),profile):null;
    const diagnosticOnly=process.env.DOC111_E2E_DIAGNOSE==='true';
    const verifyLot=process.env.DOC111_E2E_VERIFY_LOT;
    nameProfile=process.env.DOC111_E2E_NAME_PROFILE?require('./support/doc130-correccion-nombre.cjs').validateWindow(JSON.parse(process.env.DOC111_E2E_NAME_PROFILE),profile):null;
    if(egresosProfile){
      if(mode!=='EXPEDIENTE'||diagnosticOnly||verifyLot||historyProfile||nameProfile||process.env.DOC111_E2E_RESUME_LOT||process.env.DOC111_E2E_PARTIAL_PROPOSAL||process.env.DOC111_E2E_DEGRADATION_PROFILE)throw Error('DOC111_EGRESOS_SCOPE_INVALID');
      assertAuthorizations(authorization);
      if(process.env.DOC111_AUTH_EGRESOS!=='true')throw Error('DOC111_EGRESOS_AUTHORIZATION_REQUIRED');
      if(egresosProfile.version===2&&process.env.DOC111_AUTH_EGRESOS_EXISTING!=='true')throw Error('DOC111_EGRESOS_EXISTING_AUTHORIZATION_REQUIRED');
      if(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex')!==egresosProfile.dllSha256)throw Error('DOC111_EGRESOS_RUNTIME_NOT_ACTIVATED');
      const store=require('../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore();
      const lease=await store.acquire({contractId:'doc131-egresos-window',scope:'local',role:'single-file',resourceKey:egresosProfile.windowId,generation:egresosProfile.windowId});
      await store.consume(lease,egresosProfile.windowId);authorization.egresosWindow=egresosProfile.windowId;
      if(egresosProfile.version===2)authorization.egresosExistingWindow=egresosProfile.windowId;
    }
    if(nameProfile){
      if(!['LOTE','EXPEDIENTE'].includes(mode)||diagnosticOnly||verifyLot||process.env.DOC111_E2E_RESUME_LOT||process.env.DOC111_E2E_PARTIAL_PROPOSAL||process.env.DOC111_E2E_DEGRADATION_PROFILE)throw Error('DOC111_NAME_SCOPE_INVALID');
      assertAuthorizations(authorization);
      if([2,3].includes(nameProfile.version)&&process.env.DOC111_AUTH_NAME_EXTENDED!=='true')throw Error('DOC111_NAME_EXTENDED_AUTHORIZATION_REQUIRED');
      if(nameProfile.version===3&&process.env.DOC111_AUTH_NAME_EXISTING!=='true')throw Error('DOC111_NAME_EXISTING_AUTHORIZATION_REQUIRED');
      if(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex')!==nameProfile.dllSha256)throw Error('DOC111_NAME_RUNTIME_NOT_ACTIVATED');
      const store=require('../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore();
      const lease=await store.acquire({contractId:'doc130-name-window',scope:'local',role:'single-file',resourceKey:nameProfile.windowId,generation:nameProfile.windowId});
      await store.consume(lease,nameProfile.windowId); // Consumida incluso si el primer SELECT falla.
      authorization.nameWindow=nameProfile.windowId;
      if([2,3].includes(nameProfile.version))authorization.nameExtendedWindow=nameProfile.windowId;
      if(nameProfile.version===3)authorization.nameExistingWindow=nameProfile.windowId;
    }
    if(historyProfile){
      if(diagnosticOnly||verifyLot||nameProfile||process.env.DOC111_E2E_RESUME_LOT||process.env.DOC111_E2E_PARTIAL_PROPOSAL||process.env.DOC111_E2E_DEGRADATION_PROFILE)throw Error('DOC111_HISTORY_SCOPE_INVALID');
      if(!authorization.environment||!authorization.account||!authorization.select||authorization.effects||authorization.discardable)throw Error('DOC111_HISTORY_AUTHORIZATION_REQUIRED');
      if(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex')!==historyProfile.dllSha256)throw Error('DOC111_HISTORY_RUNTIME_NOT_ACTIVATED');
      const store=require('../scripts/support/e2e-test-resource-lifecycle.cjs').createLocalLeaseStore();
      const lease=await store.acquire({contractId:'doc131-history-window',scope:'local',role:'single-file',resourceKey:historyProfile.windowId,generation:historyProfile.windowId});
      await store.consume(lease,historyProfile.windowId);
      authorization.diagnosticWindow={...historyProfile,nivelRef:profile.nivelRef};
      if(historyProfile.version===3)authorization.listingWindow=historyProfile.windowId;
    }
    if(diagnosticOnly){if(!authorization.environment||!authorization.account)throw new Error('DOC111_AUTHORIZATION_REQUIRED');}
    else if(verifyLot||historyProfile){if(!authorization.environment||!authorization.account||!authorization.select||authorization.effects||authorization.discardable)throw new Error('DOC111_AUTHORIZATION_REQUIRED');}
    else assertAuthorizations(authorization);
    if(profile.ignoreHttpsErrors && process.env.DOC111_AUTH_TLS!=='true')throw new Error('DOC111_AUTHORIZATION_REQUIRED');
    if(profile.mode!==mode)throw new Error('DOC111_MODE_MISMATCH');
    const bytes = egresosProfile?require('./support/doc131-egresos.cjs').readMaterial(egresosProfile,profile):readFixture(profile), code = captureCodeEvidence();
    const driverSha256 = scopeSha();
    // Reuse the registered DSNs and SELECT bridge; never request connection URLs.
    let query=(origin,sql,args)=>queryRows(sql,args,process.env,origin==='RA'?'DOC111_E2E':'DOC111_DA_E2E');
    if(egresosProfile){const started=Number(process.env.DOC111_EGRESOS_STARTED);if(!Number.isSafeInteger(started)||started>Date.now()||Date.now()-started>=900000)throw Error('DOC111_EGRESOS_TIME_LIMIT');budget=require('./support/doc131-egresos.cjs').createBudget(browser,query,{started,maximumSessions:egresosProfile.version===2?1:2});query=budget.query;}
    if(listingProfile){const started=Number(process.env.DOC111_LISTING_STARTED);if(!Number.isSafeInteger(started)||started>Date.now()||Date.now()-started>=900000)throw Error('DOC111_LISTING_TIME_LIMIT');budget=require('./support/doc131-egresos.cjs').createBudget(browser,query,{started,maximumSessions:1,maximumSelect:diagnosticWindow?160:180});query=budget.query;}
    for(const origin of diagnosticOnly?[]:['RA','DA']){
      stage='READONLY_'+origin;
      await query(origin,origin==='RA'?'SELECT COUNT(*) AS total FROM ra_integracion_plan WHERE plan_id=?':'SELECT COUNT(*) AS total FROM system1 WHERE id_gabinete=?',[0]);
    }
    if(egresosProfile){stage='READONLY_RA';profile=await require('./support/doc131-egresos.cjs').qualify(query,egresosProfile,profile,process.env.DOC111_E2E_USER);}
    if(listingProfile){stage='READONLY_RA';await require('./support/doc132-nombre-listado.cjs').qualify(query,listingProfile,profile,process.env.DOC111_E2E_USER);}
    stage='LOGIN';
    auth = await openSession(budget?budget.browser:browser,profile,process.env,authorization);
    if(listingProfile){
      const listing=require('./support/doc132-nombre-listado.cjs');
      if([5,6].includes(listingProfile.version)&&await auth.page.locator('#doc111-importacion').getAttribute('data-correccion-indices')!=='1')throw Error('DOC111_INDICES_RUNTIME_NOT_ACTIVATED');
      stage='REC';const result=await (diagnosticWindow?listing.runDiagnosticWindow:listing.runWindow)({auth,profile,bytes,manifest:listingProfile,authorization,query,onReference:r=>console.log('DOC111_LISTING_REFERENCE='+JSON.stringify({windowId:listingProfile.windowId,...r})),onControl:c=>{if(c.kind==='COUNTS')console.log('DOC111_LISTING_COUNTS='+JSON.stringify({windowId:listingProfile.windowId,baseline:c.baseline,after:c.after}));if(['POSTFLIGHT','SOURCE_POSTFLIGHT'].includes(c.kind))console.log('DOC111_LISTING_CONTROL='+JSON.stringify({windowId:listingProfile.windowId,...c}));}});
      budget.assertActive();if(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex')!==listingProfile.dllSha256)throw Error('DOC111_LISTING_RUNTIME_CHANGED');
      if(captureCodeEvidence().scopeSha256!==code.scopeSha256||scopeSha()!==driverSha256)throw Error('DOC111_CODE_CHANGED');
      console.log('DOC111_LISTING_RESULT='+JSON.stringify({...result,budget:budget.snapshot(),head:code.head,codeSha256:code.scopeSha256,driverSha256,dllSha256:listingProfile.dllSha256}));return;
    }
    if(egresosProfile){
      for(const capability of ['data-diagnostico-persistente','data-correccion-nombre'])if(await auth.page.locator('#doc111-importacion').getAttribute(capability)!=='1')throw Error('DOC111_EGRESOS_RUNTIME_NOT_ACTIVATED');
      const runWindow=egresosProfile.version===2?require('./support/doc131-egresos-continuation.cjs').runExistingWindow:require('./support/doc131-egresos.cjs').runProducerWindow;
      stage='REC';const result=await runWindow({auth,profile,bytes,manifest:egresosProfile,authorization,query,
        openReader:async()=>{stage='LOGIN_PEER';peerAuth=await openSession(budget.browser,profile,process.env,authorization);stage='REC';return peerAuth;},
        onReference:r=>console.log('DOC111_EGRESOS_REFERENCE='+JSON.stringify({windowId:egresosProfile.windowId,...r})),
        onControl:c=>{if(c.kind==='POSTFLIGHT')console.log('DOC111_EGRESOS_CONTROL='+JSON.stringify({windowId:egresosProfile.windowId,status:c.status,...(egresosProfile.version===2?{phase:c.phase}:{})}));}});
      budget.assertActive();
      if(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../bin/GestionDocumental-Docuarchi.net.dll'))).digest('hex')!==egresosProfile.dllSha256)throw Error('DOC111_EGRESOS_RUNTIME_CHANGED');
      if(captureCodeEvidence().scopeSha256!==code.scopeSha256||scopeSha()!==driverSha256)throw Error('DOC111_CODE_CHANGED');
      console.log('DOC111_EGRESOS_RESULT='+JSON.stringify({...result,budget:budget.snapshot(),head:code.head,codeSha256:code.scopeSha256,driverSha256,dllSha256:egresosProfile.dllSha256}));return;
    }
    if(historyProfile){
      stage='HISTORY';
      if(await auth.page.locator('#doc111-importacion').getAttribute('data-diagnostico-persistente')!=='1')throw Error('DOC111_HISTORY_RUNTIME_NOT_ACTIVATED');
      const driver=createDriver(auth,profile,authorization,{readOnly:true});await driver.refreshToken();
      const result=await require('./support/doc131-diagnostico.cjs').runReadWindow({driver,query,manifest:historyProfile,profile});
      if(captureCodeEvidence().scopeSha256!==code.scopeSha256||scopeSha()!==driverSha256)throw Error('DOC111_CODE_CHANGED');
      console.log('DOC111_HISTORY_RESULT='+JSON.stringify(result));return;
    }
    if(nameProfile){
      if(await auth.page.locator('#doc111-importacion').getAttribute('data-correccion-nombre')!=='1')throw Error('DOC111_NAME_RUNTIME_NOT_ACTIVATED');
      if(nameProfile.version===2){
        stage='LOGIN_PEER';peerAuth=await openSession(browser,profile,process.env,authorization);
        if(await peerAuth.page.locator('#doc111-importacion').getAttribute('data-correccion-nombre')!=='1')throw Error('DOC111_NAME_RUNTIME_NOT_ACTIVATED');
      }
      stage='REC';
      const runNameWindow=nameProfile.version===3?require('./support/doc130-name-continuation.cjs').runExistingFileWindow:require('./support/doc130-correccion-nombre.cjs').runSingleFileWindow;
      const result=await runNameWindow({auth,peerAuth,profile,bytes,manifest:nameProfile,authorization,query,onReference:reference=>console.log('DOC111_NAME_REFERENCE='+JSON.stringify({windowId:nameProfile.windowId,...reference})),onControl:control=>{if(control.kind==='POSTFLIGHT')console.log('DOC111_NAME_CONTROL='+JSON.stringify({windowId:nameProfile.windowId,status:control.status}));}});
      if(captureCodeEvidence().scopeSha256!==code.scopeSha256||scopeSha()!==driverSha256)throw Error('DOC111_CODE_CHANGED');
      console.log('DOC111_NAME_RESULT='+JSON.stringify({...result,head:code.head,codeSha256:code.scopeSha256,driverSha256}));return;
    }
    if(diagnosticOnly){console.log('DOC111_DIAGNOSTIC_RESULT='+JSON.stringify({status:'PASS',mode,pageReady:true,loginObservation:auth.loginObservation}));return;}
    if(process.env.DOC111_E2E_DEGRADATION_PROFILE){
      stage='SCHEMA';
      if(mode!=='LOTE'||verifyLot||process.env.DOC111_E2E_RESUME_LOT||process.env.DOC111_E2E_PARTIAL_PROPOSAL)throw new Error('DOC111_DEGRADATION_SCOPE_INVALID');
      const result=await require('./support/doc111-degradation.cjs').runDegradation(auth,profile,JSON.parse(process.env.DOC111_E2E_DEGRADATION_PROFILE),authorization,query);
      if(captureCodeEvidence().scopeSha256!==code.scopeSha256||scopeSha()!==driverSha256)throw new Error('DOC111_CODE_CHANGED');
      console.log('DOC111_DEGRADATION_RESULT='+JSON.stringify({status:'PASS',...result,head:code.head,codeSha256:code.scopeSha256,driverSha256}));return;
    }
    if(process.env.DOC111_E2E_PARTIAL_PROPOSAL){
      stage='PROFILE';
      if(mode!=='PARCIAL'||verifyLot||process.env.DOC111_E2E_RESUME_LOT)throw new Error('DOC111_PARTIAL_PROPOSAL_INVALID');
      profile=await require('./support/doc111-partial-profile.cjs').preparePartialProfile(auth,profile,JSON.parse(process.env.DOC111_E2E_PARTIAL_PROPOSAL),authorization,reference=>console.log('DOC111_PROFILE_REFERENCE='+JSON.stringify({mode,...reference})));
    }
    const controls = createSelectControls(query);
    // El perfil autorizado puede declarar la fecha DOC128. El driver comprueba
    // entrada, ValoresPlan, fecha física y replay usando las mismas guardas.
    stage=verifyLot?'VERIFY':'REC';
    const resumeLot=process.env.DOC111_E2E_RESUME_LOT;
    const driver=createDriver(auth,profile,authorization,{readOnly:Boolean(verifyLot)});
    const reconcileAttempt=process.env.DOC111_E2E_RECONCILE_ATTEMPT;
    const result = verifyLot?await runCompletedVerification(driver,controls,profile,bytes,verifyLot):reconcileAttempt?await runReconciliationResume(driver,controls,profile,bytes,resumeLot,reconcileAttempt):resumeLot?await runResume(driver,controls,profile,bytes,resumeLot,process.env.DOC111_E2E_CLOSE_ATTEMPT):await runRec(driver,controls,profile,bytes,reference=>console.log('DOC111_REC_REFERENCE='+JSON.stringify({mode,...reference})));
    if(profile.fechaInicialImportacion!==undefined&&!resumeLot&&!result.importDateVerified)throw new Error('DOC111_IMPORT_DATE_EVIDENCE_REQUIRED');
    if(captureCodeEvidence().scopeSha256!==code.scopeSha256||scopeSha()!==driverSha256)throw new Error('DOC111_CODE_CHANGED');
    console.log((verifyLot?'DOC111_COMPLETED_VERIFICATION_RESULT=':reconcileAttempt?'DOC111_RECONCILE_RESUME_RESULT=':resumeLot?'DOC111_RESUME_RESULT=':'DOC111_REC_RESULT=') + JSON.stringify({status:'PASS',...result,head:code.head,codeSha256:code.scopeSha256,driverSha256}));
  }catch(error){
    budget?.stop('UNEXPECTED_FAILURE');
    const code = listingProfile?require('./support/doc132-nombre-listado.cjs').failureCode(error):nameProfile?require('./support/doc130-correccion-nombre.cjs').safeNameFailureCode(error):/^DOC111_[A-Z_]{3,70}$/.test(error?.message||'')?error.message:'DOC111_REC_FAILED';
    const observed=loginObservation(error?.loginObservation);
    const race=nameProfile?require('./support/doc130-name-race.cjs').safeRaceDiagnostics(error?.raceDiagnostics):null;
    const namePhase=nameProfile?require('./support/doc130-name-continuation.cjs').safeNamePhase(error?.namePhase):null;
    console.error('DOC111_REC_FAILURE='+JSON.stringify({mode,stage,code,...(['LOGIN','LOGIN_PEER'].includes(stage)&&observed?{loginObservation:observed}:{}),...(race?{race}:{}),...(namePhase?{namePhase}:{}),...(code==='DOC111_OPERATION_NOT_CONFIRMED'?{operation:error.operation,httpStatus:error.httpStatus,serverCode:error.serverCode}:{})}));
    throw new Error(code); // Sin causa/stack de HTTP, SQL, login o payloads privados.
  }finally{
    budget?.dispose();
    if(budget)console.log((listingProfile?'DOC111_LISTING_BUDGET=':'DOC111_EGRESOS_BUDGET=')+JSON.stringify({windowId:listingProfile?authorization.listingWindow:authorization.egresosWindow,...budget.snapshot()}));
    if(peerAuth)await peerAuth.context.close().catch(()=>{});
    if(auth)await auth.context.close().catch(()=>{});
  }
});
