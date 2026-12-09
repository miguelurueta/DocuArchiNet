'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {collectConfirmation,collectValue,requireInteractiveConsole,runChild} = require('./support/interactive-e2e-console.cjs');
const {MODES,validateProfile,readFixture,loginObservation} = require('../tests/support/doc111-importacion-carpetas.cjs');

function parseArgs(args) {
  const result = {check:false,diagnose:false};
  for(let i=0;i<args.length;i++){
    const arg=args[i];
    if(arg==='--check'&&!result.check){result.check=true;continue;}
    if(arg==='--diagnose'&&!result.diagnose){result.diagnose=true;continue;}
    if(arg==='--listing-diagnostic'&&!result['listing-diagnostic']){result['listing-diagnostic']=true;continue;}
    if(['--profile','--scenario','--resume-lot','--close-attempt','--reconcile-attempt','--verify-lot','--partial-profile','--degradation-profile','--name-profile','--diagnostic-profile','--egresos-profile','--listing-profile','--prepared-recovery-window'].includes(arg)&&result[arg.slice(2)]===undefined&&args[i+1]&&!args[i+1].startsWith('--')){result[arg.slice(2)]=args[++i];continue;}
    throw new Error('DOC111_ARGUMENT_INVALID');
  }
  if(!result.profile||!MODES.includes(result.scenario)||result.check&&result.diagnose)throw new Error('DOC111_PROFILE_AND_SCENARIO_REQUIRED');
  if(result['prepared-recovery-window']&&(!['LOTE','EXPEDIENTE'].includes(result.scenario)||result.diagnose||['resume-lot','close-attempt','reconcile-attempt','verify-lot','partial-profile','degradation-profile','name-profile','diagnostic-profile','egresos-profile','listing-profile','listing-diagnostic'].some(k=>result[k])))throw Error('DOC111_PREPARED_AMBIGUOUS_WINDOW');
  if(result['listing-diagnostic']&&!result['listing-profile'])throw Error('DOC111_LISTING_ARGUMENT_INVALID');
  if(result['listing-profile']&&(result.scenario!=='EXPEDIENTE'||result.diagnose||['resume-lot','close-attempt','reconcile-attempt','verify-lot','partial-profile','degradation-profile','name-profile','diagnostic-profile','egresos-profile'].some(k=>result[k])))throw Error('DOC111_LISTING_ARGUMENT_INVALID');
  if(result['egresos-profile']&&(result.scenario!=='EXPEDIENTE'||result.diagnose||['resume-lot','close-attempt','reconcile-attempt','verify-lot','partial-profile','degradation-profile','name-profile','diagnostic-profile'].some(k=>result[k])))throw Error('DOC111_EGRESOS_ARGUMENT_INVALID');
  if(result['diagnostic-profile']&&(!['LOTE','EXPEDIENTE'].includes(result.scenario)||result.diagnose||['resume-lot','close-attempt','reconcile-attempt','verify-lot','partial-profile','degradation-profile','name-profile'].some(k=>result[k])))throw Error('DOC111_HISTORY_ARGUMENT_INVALID');
  if(result['name-profile']&&(!['LOTE','EXPEDIENTE'].includes(result.scenario)||result.diagnose||['resume-lot','close-attempt','reconcile-attempt','verify-lot','partial-profile','degradation-profile'].some(k=>result[k])))throw Error('DOC111_NAME_ARGUMENT_INVALID');
  if(result['degradation-profile']&&(result.scenario!=='LOTE'||result.diagnose||result['resume-lot']||result['verify-lot']||result['partial-profile']||result['close-attempt']||result['reconcile-attempt']))throw new Error('DOC111_DEGRADATION_SCOPE_INVALID');
  if(result['partial-profile']&&(result.scenario!=='PARCIAL'||result.diagnose||result['resume-lot']||result['verify-lot']||result['close-attempt']||result['reconcile-attempt']))throw new Error('DOC111_PARTIAL_PROPOSAL_INVALID');
  if(result['verify-lot']&&(!['LOTE','EXPEDIENTE'].includes(result.scenario)||result.diagnose||result['resume-lot']||result['close-attempt']||result['reconcile-attempt']||!/^[1-9][0-9]{0,9}$/.test(result['verify-lot'])||BigInt(result['verify-lot'])>4294967295n))throw new Error('DOC111_VERIFY_ARGUMENT_INVALID');
  if(result['resume-lot']||result['close-attempt']||result['reconcile-attempt']){
    if(result.scenario!=='LOTE'||result.diagnose||Boolean(result['close-attempt'])===Boolean(result['reconcile-attempt'])||!['resume-lot',result['reconcile-attempt']?'reconcile-attempt':'close-attempt'].every(k=>/^[1-9][0-9]{0,9}$/.test(result[k]||'')&&BigInt(result[k])<=4294967295n))throw new Error('DOC111_RESUME_ARGUMENT_INVALID');
  }
  return result;
}
function safeResult(line, mode, requireImportDate=false) {
  line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();
  if(!line.startsWith('DOC111_REC_RESULT='))return null;
  let r;try{r=JSON.parse(line.slice('DOC111_REC_RESULT='.length));}catch{return null;}
  const flags=['rec01','rec02','barrierPreserved','idsAndIndicesVerified','replayAndReopenUnchanged'];
  if(requireImportDate&&r.importDateVerified!==true)return null;
  if(r.status!=='PASS'||r.mode!==mode||r.roots!==2||r.documents!==2||r.originalFiles!==(mode==='PARCIAL'?3:2)||!flags.every(k=>r[k]===true)||!(/^[a-f0-9]{40}$/.test(r.head)&&/^[a-f0-9]{64}$/.test(r.codeSha256)&&/^[a-f0-9]{64}$/.test(r.driverSha256)))return null;
  return {status:'PASS',mode,roots:2,documents:2,originalFiles:r.originalFiles,...Object.fromEntries(flags.map(k=>[k,true])),...(r.importDateVerified===true?{importDateVerified:true}:{}),head:r.head,codeSha256:r.codeSha256,driverSha256:r.driverSha256};
}
function safeReference(line, mode) {
  line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();
  if(!line.startsWith('DOC111_REC_REFERENCE='))return null;
  let r;try{r=JSON.parse(line.slice('DOC111_REC_REFERENCE='.length));}catch{return null;}
  const id=value=>typeof value==='string'&&/^[1-9][0-9]{0,9}$/.test(value)&&BigInt(value)<=4294967295n;
  if(r.mode!==mode||!id(r.planId)||(r.loteId!==undefined&&!id(r.loteId)))return null;
  return {mode,planId:r.planId,...(r.loteId?{loteId:r.loteId}:{})};
}
function safeFailure(line, mode) {
  line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();
  if(!line.startsWith('DOC111_REC_FAILURE='))return null;
  let r;try{r=JSON.parse(line.slice('DOC111_REC_FAILURE='.length));}catch{return null;}
  if(r.mode!==mode||!['PRECHECK','READONLY_RA','READONLY_DA','LOGIN','LOGIN_PEER','PROFILE','SCHEMA','REC','VERIFY'].includes(r.stage)||!/^DOC111_[A-Z_]{3,70}$/.test(r.code))return null;
  const result={mode,stage:r.stage,code:r.code};
  const observed=loginObservation(r.loginObservation);if(['LOGIN','LOGIN_PEER'].includes(r.stage)&&observed)result.loginObservation=observed;
  const race=require('../tests/support/doc130-name-race.cjs').safeRaceDiagnostics(r.race);
  if(r.stage==='REC'&&r.code.startsWith('DOC111_NAME_')&&race)result.race=race;
  const namePhase=require('../tests/support/doc130-name-continuation.cjs').safeNamePhase(r.namePhase);
  if(r.stage==='REC'&&r.code.startsWith('DOC111_NAME_')&&namePhase)result.namePhase=namePhase;
  const operations=['AbrirImportacion','ListarPerfilesImportacion','PrepararPlan','ConfirmarPlan','ConsultarLote','ConsultarRecursosLote','AvanzarLote','CerrarReservaSinInicio','ReconciliarRecurso','ConsultarCorreccionNombre','CorregirNombreArchivo','ConsultarCorreccionIndices','CorregirIndicesArchivo'];
  const codes=['CAPACIDAD_NO_DISPONIBLE','ACCESO_DENEGADO','SOLICITUD_INVALIDA','SESION_REQUERIDA','CSRF_INVALIDO','ORIGEN_INVALIDO','ERROR_INTERNO','CONFIGURACION_INVALIDA','OPERACION_EN_CURSO','CONFLICTO_REVISION','ARCHIVO_RECHAZADO','RESULTADO_INCIERTO','NO_CLASIFICADO','CORRECCION_NO_PERMITIDA','OPERACION_REUTILIZADA','ESQUEMA_NO_DISPONIBLE','NOMBRE_ARCHIVO_INVALIDO','ORIGINAL_NO_COMPROBADO'];
  if(r.code==='DOC111_OPERATION_NOT_CONFIRMED'&&operations.includes(r.operation)&&Number.isInteger(r.httpStatus)&&r.httpStatus>=100&&r.httpStatus<=599&&codes.includes(r.serverCode))Object.assign(result,{operation:r.operation,httpStatus:r.httpStatus,serverCode:r.serverCode});
  return result;
}
async function main(args=process.argv.slice(2),runtime={}) {
  const options=parseArgs(args),profile=validateProfile(JSON.parse(fs.readFileSync(path.resolve(options.profile),'utf8').replace(/^\uFEFF/,'')));
  if(profile.mode!==options.scenario)throw new Error('DOC111_MODE_MISMATCH');
  const preparedProfile=options['prepared-recovery-window']?require('../tests/support/doc133-preparado.cjs').validateWindow(JSON.parse(fs.readFileSync(path.resolve(options['prepared-recovery-window']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  const listingProfile=options['listing-profile']?require('../tests/support/doc132-nombre-listado.cjs').validateWindow(JSON.parse(fs.readFileSync(path.resolve(options['listing-profile']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  if(options['listing-diagnostic']&&listingProfile?.version!==1)throw Error('DOC111_LISTING_ARGUMENT_INVALID');
  const egresosProfile=options['egresos-profile']?require('../tests/support/doc131-egresos.cjs').validateWindow(JSON.parse(fs.readFileSync(path.resolve(options['egresos-profile']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  const historyProfile=options['diagnostic-profile']?require('../tests/support/doc131-diagnostico.cjs').validateWindow(JSON.parse(fs.readFileSync(path.resolve(options['diagnostic-profile']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  const nameProfile=options['name-profile']?require('../tests/support/doc130-correccion-nombre.cjs').validateWindow(JSON.parse(fs.readFileSync(path.resolve(options['name-profile']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  if(nameProfile&&nameProfile.issueKey!=='DOC-130')throw Error('DOC111_NAME_ARGUMENT_INVALID');
  const partialProposal=options['partial-profile']?require('../tests/support/doc111-partial-profile.cjs').validatePartialProposal(JSON.parse(fs.readFileSync(path.resolve(options['partial-profile']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  const degradationProfile=options['degradation-profile']?require('../tests/support/doc111-degradation.cjs').validateDegradationProfile(JSON.parse(fs.readFileSync(path.resolve(options['degradation-profile']),'utf8').replace(/^\uFEFF/,'')),profile):null;
  if(egresosProfile)require('../tests/support/doc131-egresos.cjs').readMaterial(egresosProfile,profile);else if(!preparedProfile)readFixture(profile);
  if(options.check){console.log('DOC111_CHECK=PASS; REAL_EXECUTION=false');return;}
  // Consola y proceso hijo compartidos. No se crea .env ni configuracion Playwright.
  const tty=runtime.requireInteractiveConsole||requireInteractiveConsole;tty();
  const confirm=runtime.collectConfirmation||collectConfirmation,collect=runtime.collectValue||collectValue,run=runtime.runChild||runChild;
  const authorization={},secrets={};let environment;
  try{
    const effectsLabel=options['reconcile-attempt']?'Autoriza verificar/reconciliar el intento '+options['reconcile-attempt']+' del lote '+options['resume-lot']+' por sus IDs persistidos y almacenar solo el segundo PDF pendiente, conservando el primero y ambos expedientes':options['resume-lot']?'Autoriza cerrar exclusivamente la reserva sin inicio '+options['close-attempt']+' del lote '+options['resume-lot']+' y almacenar/incorporar sus dos documentos en los expedientes existentes, sin crear otro lote ni expedientes':'Autoriza confirmar un lote, recibir PDFs, crear dos expedientes y almacenar/incorporar dos documentos; probar una barrera y repetir comandos idempotentes';
    const confirmations=[['environment','Autoriza este ambiente de pruebas para DOC-111'],['account','Autoriza la cuenta operativa DOC-111'],...options.diagnose?[]:(options['verify-lot']||historyProfile)?[['select','Autoriza los controles RA/DA exclusivamente SELECT para verificar el lote completado']]:[['effects',effectsLabel],['discardable','Confirma que nivel, perfil publicado, dos nombres y documentos del perfil son recursos descartables autorizados; se conservaran al terminar'],['select','Autoriza los controles RA/DA con cuentas exclusivamente de lectura']]];
    if(preparedProfile){
      confirmations.splice(0,confirmations.length,['environment','Autoriza DOC-133 en '+profile.baseUrl],['account','Autoriza cuenta '+preparedProfile.actorRef+'/empresa '+preparedProfile.ambitoRef],['select','Autoriza controles SELECT focales y paginados; máximo'+(preparedProfile.version===2?23:180)+'SELECT/600HTTP/una sesión/15min'],['existingPrepared','Autoriza ventana EXISTING_PREPARED '+preparedProfile.windowId+' exclusivamente lote '+preparedProfile.loteId+'/archivo '+preparedProfile.archivoId+'/intento '+preparedProfile.intentoId+'; conservar recursos existentes, cero productores/recepciones/documentos/reanudación']);
      if(preparedProfile.action==='CLOSE')confirmations.push(['effects','Autoriza como máximo un cierre PREPARADO sin invocación. Conservar pausa y documentos ajenos; sin retry. Una respuesta ambigua exige otra ventana de lectura.']);
    }
    if(historyProfile){confirmations.find(([k])=>k==='environment')[1]='Autoriza la consulta '+historyProfile.issueKey+' en '+profile.baseUrl;confirmations.find(([k])=>k==='account')[1]='Autoriza cuenta '+historyProfile.actorRef+' / empresa '+historyProfile.ambitoRef+' para leer solo lote '+historyProfile.loteId+'/archivo '+historyProfile.archivoId;}
    if(egresosProfile){
      confirmations.find(([k])=>k==='environment')[1]='Autoriza DOC-131 Egresos en '+profile.baseUrl+'; ventana '+egresosProfile.windowId;
      confirmations.find(([k])=>k==='account')[1]='Autoriza cuenta141/empresa2, destino7/gabinete10, perfil Egresos28/publicación45';
      confirmations.find(([k])=>k==='effects')[1]='Autoriza un plan/lote/PDF/expediente/documento nuevos; una recepción, creación y materialización; dos correcciones (un conflicto409 previsto y una confirmada), un almacenamiento y dos sesiones de la misma cuenta. Máximos600HTTP/180SELECT/15min; primer fallo inesperado detiene, sin retry';
      confirmations.find(([k])=>k==='discardable')[1]='Confirma conservar el PDF Egresos1846 y todos los recursos nuevos; cero modificaciones de lotes antiguos, perfiles o DDL';
      if(egresosProfile.version===2){
        confirmations.find(([k])=>k==='effects')[1]='Autoriza continuar exclusivamente lote '+egresosProfile.existing.loteId+'/archivo '+egresosProfile.existing.archivoId+': controles SELECT, una sesión y un único almacenamiento si no existe intento previo. Cero planes/lotes/expedientes/PDF/correcciones nuevos, sin repetir rechazo. Máximos600HTTP/180SELECT/15min; primer fallo inesperado detiene, sin retry';
        confirmations.find(([k])=>k==='discardable')[1]='Confirma conservar el original y la corrección vigente del archivo existente; sin recuperación, borrado, nueva creación o replay de la ventana consumida';
      }
    }
    if(nameProfile){
      confirmations.find(([k])=>k==='environment')[1]='Autoriza DOC-130 en '+profile.baseUrl;
      confirmations.find(([k])=>k==='account')[1]='Autoriza cuenta de pruebas '+nameProfile.actorRef+' / empresa '+nameProfile.ambitoRef;
      confirmations.find(([k])=>k==='effects')[1]='Autoriza un plan, lote, expediente y PDF nuevos; una corrección y un almacenamiento; primer fallo detiene sin retry';
      if(nameProfile.version===2)confirmations.find(([k])=>k==='effects')[1]='Autoriza un plan, lote, expediente y PDF nuevos; dos sesiones de la misma cuenta; cuatro solicitudes de corrección (tres versiones y un conflicto previsto), supresión de un acuse al cliente y un almacenamiento; primer fallo inesperado detiene sin retry';
      if(nameProfile.version===3){
        confirmations.find(([k])=>k==='effects')[1]='Autoriza continuar exclusivamente lote '+nameProfile.existing.loteId+'/archivo '+nameProfile.existing.archivoId+': una corrección con acuse perdido por entrega al cliente, consulta de su clave y un almacenamiento; cero nuevos planes/lotes/expedientes/PDF, sin repetir carrera ni retry';
        confirmations.find(([k])=>k==='discardable')[1]='Confirma conservar el lote existente y sus dos correcciones; esta ventana solo consume la corrección y almacenamiento pendientes';
      }
      if(nameProfile.version!==3)confirmations.find(([k])=>k==='discardable')[1]='Confirma que la raíz DOC130 y el PDF del perfil son descartables autorizados; se conservarán al terminar';
    }
    if(degradationProfile){const entry=confirmations.find(([key])=>key==='effects');entry[1]='Autoriza ocultar/restaurar exclusivamente ra_integracion_evento y almacenar/incorporar un PDF en el expediente 467, conservando recursos y lotes 2 a 5';confirmations.find(([key])=>key==='discardable')[1]='Confirma que el expediente de pruebas 467 y el PDF son recursos autorizados; se conservaran al terminar';}
    if(listingProfile){confirmations.find(([k])=>k==='effects')[1]='Autoriza un perfil/publicación DOC132 nuevos, un plan/lote/PDF/expediente/documento, una corrección técnica y recuperación del acuse retenido sin repetir almacenamiento';confirmations.find(([k])=>k==='discardable')[1]='Confirma los recursos DOC132 nuevos de esta ventana; se conservarán sin limpieza';}
    if(options['listing-diagnostic'])confirmations.find(([k])=>k==='effects')[1]+='; un rechazo409 esperado por revisión antigua e historia de causa/cursor/reapertura; máximo600HTTP/160SELECT/una sesión, primer fallo inesperado detiene sin retry';
    if(listingProfile?.version===2){confirmations.find(([k])=>k==='effects')[1]='Autoriza continuar con el perfil/publicación existente: reutilizar el plan si conserva vigencia suficiente o preparar uno solo si no tiene vigencia suficiente; un lote/PDF/documento, una corrección y reconciliación. Cero perfiles/publicaciones nuevos.';}
    if(listingProfile?.version===5){confirmations.find(([k])=>k==='environment')[1]='Autoriza DOC132 índices en '+profile.baseUrl;confirmations.find(([k])=>k==='account')[1]='Autoriza cuenta141/empresa2, nivel7/gabinete43';confirmations.find(([k])=>k==='effects')[1]='Autoriza un perfil/publicación descartable derivado del29/54 sin proveedores, un plan/lote/expediente/PDF/documento nuevo; una corrección conjunta MODELO/nombre, un almacenamiento y lectura de historial. IIS local, cuenta141/empresa2; máximo600HTTP/180SELECT/una sesión/15min; primer fallo inesperado detiene, sin retry';}
    if(listingProfile?.version===6){confirmations.find(([k])=>k==='environment')[1]='Autoriza continuación DOC132 índices en '+profile.baseUrl;confirmations.find(([k])=>k==='account')[1]='Autoriza cuenta141/empresa2, nivel7/gabinete43';confirmations.find(([k])=>k==='effects')[1]='Autoriza continuar exclusivamente lote70/archivo5156: una corrección conjunta MODELO/nombre y un almacenamiento, con historial. Cero perfiles/publicaciones/planes/lotes/expedientes/PDF/recepciones nuevos; máximo600HTTP/180SELECT/una sesión/15min; primer fallo inesperado detiene, sin retry';confirmations.find(([k])=>k==='discardable')[1]='Confirma conservar el original y todos los recursos existentes70/5156; sin limpieza ni repetición del productor';}
    for(const [key,label] of confirmations)await confirm(authorization,key,label);
    if(profile.ignoreHttpsErrors)await confirm(authorization,'tls','Autoriza el certificado de pruebas de este ambiente');
    await collect(secrets,'user','Cuenta autorizada (visible solo en esta consola)',{secret:false});
    await collect(secrets,'password','Contraseña',{secret:true});
    if(!options.diagnose){
      await collect(secrets,'dbUser','Cuenta MySQL de solo lectura para los DSN registrados RA/DA',{secret:true});
      await collect(secrets,'dbPassword','Contraseña de la cuenta MySQL de solo lectura',{secret:true});
    }
    environment={...process.env,PLAYWRIGHT_NO_COPY_PROMPT:'1',DOC111_E2E_AUTHORIZED:'true',DOC111_E2E_DIAGNOSE:String(options.diagnose),DOC111_E2E_SCENARIO:options.scenario,DOC111_E2E_PROFILE:JSON.stringify(profile),DOC111_E2E_MODULE:profile.module,DOC111_AUTH_TLS:authorization.tls||'false',
      DOC111_E2E_RESUME_LOT:options['resume-lot']||'',DOC111_E2E_CLOSE_ATTEMPT:options['close-attempt']||'',DOC111_E2E_RECONCILE_ATTEMPT:options['reconcile-attempt']||'',
      DOC111_E2E_VERIFY_LOT:options['verify-lot']||'',
      DOC111_E2E_PREPARED_WINDOW:preparedProfile?JSON.stringify(preparedProfile):'',
      DOC111_AUTH_EXISTING_PREPARED:preparedProfile&&authorization.existingPrepared==='true'?preparedProfile.windowId:'',
      DOC111_PREPARED_STARTED:String(Date.now()),
      DOC111_E2E_PARTIAL_PROPOSAL:partialProposal?JSON.stringify(partialProposal):'',
      DOC111_E2E_DEGRADATION_PROFILE:degradationProfile?JSON.stringify(degradationProfile):'',
      DOC111_E2E_HISTORY_PROFILE:historyProfile?JSON.stringify(historyProfile):'',
      DOC111_E2E_EGRESOS_PROFILE:egresosProfile?JSON.stringify(egresosProfile):'',
      DOC111_E2E_LISTING_PROFILE:listingProfile?JSON.stringify(listingProfile):'',
      DOC111_AUTH_LISTING:String(!!listingProfile&&authorization.effects==='true'),
      DOC111_AUTH_INDICES:String([5,6].includes(listingProfile?.version)&&authorization.effects==='true'),
      DOC111_AUTH_INDICES_EXISTING:String(listingProfile?.version===6&&authorization.effects==='true'),
      DOC111_LISTING_DIAGNOSTIC_WINDOW:options['listing-diagnostic']?listingProfile.windowId:'',
      DOC111_LISTING_STARTED:String(Date.now()),
      DOC111_AUTH_EGRESOS:String(!!egresosProfile&&authorization.effects==='true'),
      DOC111_AUTH_EGRESOS_EXISTING:String(egresosProfile?.version===2&&authorization.effects==='true'),
      DOC111_EGRESOS_STARTED:String(Date.now()),
      DOC111_E2E_NAME_PROFILE:nameProfile?JSON.stringify(nameProfile):'',
      DOC111_AUTH_NAME_EXTENDED:String([2,3].includes(nameProfile?.version)&&authorization.effects==='true'),
      DOC111_AUTH_NAME_EXISTING:String(nameProfile?.version===3&&authorization.effects==='true'),
      DOC111_E2E_USER:secrets.user,DOC111_E2E_PASSWORD:secrets.password,
      DOC111_E2E_ODBC_DSN:profile.odbcDsn,DOC111_DA_E2E_ODBC_DSN:profile.docuarchiOdbcDsn,
      DOC111_E2E_MYSQL_USER:secrets.dbUser,DOC111_E2E_MYSQL_PASSWORD:secrets.dbPassword,
      DOC111_DA_E2E_MYSQL_USER:secrets.dbUser,DOC111_DA_E2E_MYSQL_PASSWORD:secrets.dbPassword};
    for(const k of ['effects','discardable','select'])environment['DOC111_AUTH_'+k.toUpperCase()]='false';
    for(const [k] of confirmations){
      if(authorization[k]!=='true')throw new Error('DOC111_AUTHORIZATION_REQUIRED');
      environment['DOC111_AUTH_'+k.toUpperCase()]='true';
    }
    const results=[],nameControls=[],listingControls=[];
    const child=await run(process.execPath,[path.resolve(__dirname,'../node_modules/@playwright/test/cli.js'),'test','tests/doc111-importacion-carpetas.spec.cjs','--grep',options.scenario,'--retries=0','--workers=1',...(nameProfile||historyProfile||egresosProfile||listingProfile||preparedProfile?['--max-failures=1']:[]),'--reporter=list'],path.resolve(__dirname,'..'),environment,
      {nonInteractiveChild:true,redactOutput:value=>String(value).split(/\r?\n/).map(line=>{
        const preparedResult=require('../tests/support/doc133-preparado.cjs').safeResult(line,preparedProfile);if(preparedResult){results.push(preparedResult);return 'DOC111_PREPARED_RESULT='+JSON.stringify(preparedResult)+'\n';}
        const preparedControl=require('../tests/support/doc133-preparado.cjs').safeControl(line,preparedProfile);if(preparedControl)return 'DOC111_PREPARED_CONTROL='+JSON.stringify(preparedControl)+'\n';
        const r=safeResult(line,options.scenario,profile.fechaInicialImportacion!==undefined),reference=safeReference(line,options.scenario),failure=safeFailure(line,options.scenario);
        const diagnostic=safeDiagnostic(line,options.scenario);
        const degradation=safeDegradationResult(line,options.scenario);
        const listing=require('../tests/support/doc132-nombre-listado.cjs');
        const listingResult=listing.safeResult(line,listingProfile,options['listing-diagnostic']===true);if(listingResult){results.push(listingResult);return 'DOC111_LISTING_RESULT='+JSON.stringify(listingResult)+'\n';}
        const listingMarker=listing.safeMarker(line,listingProfile);if(listingMarker){if(listingMarker.kind==='CONTROL')listingControls.push(listingMarker.value);return listingMarker.prefix+'='+JSON.stringify(listingMarker.value)+'\n';}
        const historyResult=require('../tests/support/doc131-diagnostico.cjs').safeResult(line,historyProfile);
        const egresosResult=require('../tests/support/doc131-egresos.cjs').safeResult(line,egresosProfile);
        if(egresosResult){results.push(egresosResult);return 'DOC111_EGRESOS_RESULT='+JSON.stringify(egresosResult)+'\n';}
        if(egresosProfile){
          const budget=require('../tests/support/doc131-egresos.cjs').safeBudget(line,egresosProfile);
          if(budget)return 'DOC111_EGRESOS_BUDGET='+JSON.stringify(budget)+'\n';
          const reference=safeNameReference(line.replace('DOC111_EGRESOS_REFERENCE=','DOC111_NAME_REFERENCE='),options.scenario,egresosProfile);
          if(reference)return 'DOC111_EGRESOS_REFERENCE='+JSON.stringify(reference)+'\n';
          const control=safeNameControl(line.replace('DOC111_EGRESOS_CONTROL=','DOC111_NAME_CONTROL='),egresosProfile);
          if(control){nameControls.push(control);return 'DOC111_EGRESOS_CONTROL='+JSON.stringify(control)+'\n';}
        }
        if(historyResult){results.push(historyResult);return 'DOC111_HISTORY_RESULT='+JSON.stringify(historyResult)+'\n';}
        const nameResult=safeNameResult(line,options.scenario,nameProfile);
        if(nameResult){results.push(nameResult);return 'DOC111_NAME_RESULT='+JSON.stringify(nameResult)+'\n';}
        const nameReference=safeNameReference(line,options.scenario,nameProfile);
        if(nameReference)return 'DOC111_NAME_REFERENCE='+JSON.stringify(nameReference)+'\n';
        const nameControl=safeNameControl(line,nameProfile);
        if(nameControl){nameControls.push(nameControl);return 'DOC111_NAME_CONTROL='+JSON.stringify(nameControl)+'\n';}
        if(degradation&&degradationProfile){results.push(degradation);return 'DOC111_DEGRADATION_RESULT='+JSON.stringify(degradation)+'\n';}
        const profileReference=safeProfileReference(line,options.scenario);
        if(profileReference&&partialProposal)return 'DOC111_PROFILE_REFERENCE='+JSON.stringify(profileReference)+'\n';
        const resumed=safeResumeResult(line,options.scenario);
        const reconciled=safeReconcileResumeResult(line,options.scenario);
        const verified=safeCompletedVerification(line,options.scenario,profile.fechaInicialImportacion!==undefined);
        if(verified&&verified.loteId===options['verify-lot']){results.push(verified);return 'DOC111_COMPLETED_VERIFICATION_RESULT='+JSON.stringify(verified)+'\n';}
        if(reconciled&&options['resume-lot']&&reconciled.loteId===options['resume-lot']&&reconciled.intentoId===options['reconcile-attempt']){results.push(reconciled);return 'DOC111_RECONCILE_RESUME_RESULT='+JSON.stringify(reconciled)+'\n';}
        if(resumed&&options['resume-lot']&&!options['reconcile-attempt']&&resumed.loteId===options['resume-lot']&&resumed.intentoId===options['close-attempt']){results.push(resumed);return 'DOC111_RESUME_RESULT='+JSON.stringify(resumed)+'\n';}
        if(diagnostic&&options.diagnose){results.push(diagnostic);return 'DOC111_DIAGNOSTIC_RESULT='+JSON.stringify(diagnostic)+'\n';}
        if(r&&!options.diagnose&&!options['resume-lot']&&!options['verify-lot']&&!degradationProfile&&!nameProfile&&!historyProfile&&!egresosProfile&&!listingProfile){results.push(r);return 'DOC111_REC_RESULT='+JSON.stringify(r)+'\n';}
        if(failure)return 'DOC111_REC_FAILURE='+JSON.stringify(failure)+'\n';
        return reference?'DOC111_REC_REFERENCE='+JSON.stringify(reference)+'\n':'';
      }).join('')});
    if(child.code!==0||results.length!==1||(nameProfile||egresosProfile)&&(nameControls.length!==1||nameControls[0].status!=='COMPLETE')||listingProfile&&(listingControls.length!==2||listingControls.some(c=>c.status!=='COMPLETE')))throw new Error(options.diagnose?'DOC111_DIAGNOSTIC_FAILED':'DOC111_REC_FAILED');
  }finally{
    for(const k of Object.keys(secrets))delete secrets[k];
    if(environment)for(const k of Object.keys(environment))if(k.startsWith('DOC111_'))delete environment[k];
  }
}
if(require.main===module)main().catch(()=>{console.error('DOC111_RUN_STOPPED: sin detalle privado; consulte el estado antes de repetir.');process.exitCode=2;});
function safeDiagnostic(line,mode){
  line=String(line).trim();if(!line.startsWith('DOC111_DIAGNOSTIC_RESULT='))return null;
  let value;try{value=JSON.parse(line.slice('DOC111_DIAGNOSTIC_RESULT='.length));}catch{return null;}
  const observed=loginObservation(value.loginObservation);
  return value.status==='PASS'&&value.mode===mode&&value.pageReady===true?{status:'PASS',mode,pageReady:true,...(observed?{loginObservation:observed}:{})}:null;
}
function safeResumeResult(line,mode){
  return safeContinuationResult(line,mode,'DOC111_RESUME_RESULT=','closedWithoutStart');
}
function safeReconcileResumeResult(line,mode){
  return safeContinuationResult(line,mode,'DOC111_RECONCILE_RESUME_RESULT=','existingDocumentReconciled');
}
function safeCompletedVerification(line,mode,requireImportDate=false){
  const prefix='DOC111_COMPLETED_VERIFICATION_RESULT=';
  line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!line.startsWith(prefix))return null;
  let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
  if(!['LOTE','EXPEDIENTE'].includes(mode)||r.mode!==mode||r.status!=='PASS'||r.roots!==2||r.documents!==2||r.completedVerified!==true||r.reopenUnchanged!==true||requireImportDate&&r.importDateVerified!==true||!/^[1-9][0-9]{0,9}$/.test(r.loteId||'')||BigInt(r.loteId)>4294967295n||!/^[a-f0-9]{40}$/.test(r.head)||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(r[k])))return null;
  return {status:'PASS',mode,loteId:r.loteId,roots:2,documents:2,completedVerified:true,reopenUnchanged:true,...(r.importDateVerified===true?{importDateVerified:true}:{}),head:r.head,codeSha256:r.codeSha256,driverSha256:r.driverSha256};
}
function safeContinuationResult(line,mode,prefix,firstFlag){
  line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!line.startsWith(prefix))return null;
  let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
  const flags=[firstFlag,'existingExpeditionsPreserved','idsAndIndicesVerified','replayAndReopenUnchanged'];
  if(mode!=='LOTE'||r.mode!==mode||r.status!=='PASS'||r.roots!==2||r.documents!==2||!flags.every(k=>r[k]===true)||!['loteId','intentoId'].every(k=>/^[1-9][0-9]{0,9}$/.test(r[k]||'')&&BigInt(r[k])<=4294967295n)||!/^[a-f0-9]{40}$/.test(r.head)||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(r[k])))return null;
  return {status:'PASS',mode,loteId:r.loteId,intentoId:r.intentoId,roots:2,documents:2,...Object.fromEntries(flags.map(k=>[k,true])),head:r.head,codeSha256:r.codeSha256,driverSha256:r.driverSha256};
}
function safeProfileReference(line,mode){
  const prefix='DOC111_PROFILE_REFERENCE=';
  line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!line.startsWith(prefix))return null;
  let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
  const valid=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&BigInt(x)<=4294967295n;
  return mode==='PARCIAL'&&r.mode===mode&&valid(r.perfilId)&&valid(r.versionId)?{mode,perfilId:r.perfilId,versionId:r.versionId}:null;
}
function safeDegradationResult(line,mode){
  const prefix='DOC111_DEGRADATION_RESULT=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!line.startsWith(prefix))return null;
  let r;try{r=JSON.parse(line.slice(prefix.length));}catch{return null;}
  const flags=['unavailableVerified','individualUploadVerified','schemaRestored','lotsUnchanged'];
  const id=x=>typeof x==='string'&&/^[1-9][0-9]{0,9}$/.test(x)&&BigInt(x)<=4294967295n;
  if(mode!=='LOTE'||r.mode!==mode||r.status!=='PASS'||r.documents!==1||r.expedienteId!=='467'||!id(r.documentoId)||!id(r.inventarioId)||!flags.every(k=>r[k]===true)||!/^[a-f0-9]{40}$/.test(r.head)||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(r[k])))return null;
  return {status:'PASS',mode,expedienteId:'467',documentoId:r.documentoId,inventarioId:r.inventarioId,documents:1,...Object.fromEntries(flags.map(k=>[k,true])),head:r.head,codeSha256:r.codeSha256,driverSha256:r.driverSha256};
}
function safeNameReference(line,mode,manifest){
 const prefix='DOC111_NAME_REFERENCE=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!manifest||!['LOTE','EXPEDIENTE'].includes(mode)||!line.startsWith(prefix))return null;
 let value;try{value=JSON.parse(line.slice(prefix.length));}catch{return null;}
 const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
 if(manifest.version===3&&(['loteId','archivoId','raizId'].some(k=>value[k]!==undefined&&value[k]!==manifest.existing[k])||value.planId!==undefined))return null;
 if(value.windowId!==manifest.windowId||!['planId','loteId','archivoId','raizId'].some(k=>id(value[k])))return null;
 return {windowId:manifest.windowId,...Object.fromEntries(['planId','loteId','archivoId','raizId'].filter(k=>id(value[k])).map(k=>[k,value[k]]))};
}
function safeNameResult(line,mode,manifest){
 const prefix='DOC111_NAME_RESULT=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!manifest||!['LOTE','EXPEDIENTE'].includes(mode)||!line.startsWith(prefix))return null;
 let value;try{value=JSON.parse(line.slice(prefix.length));}catch{return null;}
 if(manifest.version===3){
  const e=manifest.existing,trueFlags=['continuation','ownerRead','storageByIds','originalPreserved','lostAck'],falseFlags=['roundTrip','concurrency','otherAccount','recovery'];
  if(value.status!=='PASS'||value.mode!==mode||value.windowId!==manifest.windowId||value.loteId!==e?.loteId||value.archivoId!==e?.archivoId||value.roots!==0||value.documents!==1||value.corrections!==1||value.totalCorrections!==3||!trueFlags.every(k=>value[k]===true)||!falseFlags.every(k=>value[k]===false)||!/^[a-f0-9]{40}$/.test(value.head)||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(value[k])))return null;
  return {status:'PASS',mode,windowId:manifest.windowId,loteId:e.loteId,archivoId:e.archivoId,roots:0,documents:1,corrections:1,totalCorrections:3,...Object.fromEntries(trueFlags.map(k=>[k,true])),...Object.fromEntries(falseFlags.map(k=>[k,false])),head:value.head,codeSha256:value.codeSha256,driverSha256:value.driverSha256};
 }
 const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v)&&BigInt(v)<=4294967295n;
 const flags=['ownerRead','roundTrip','storageByIds','originalPreserved'];
 const extended=manifest.version===2,corrections=extended?3:1;
 if(value.status!=='PASS'||value.mode!==mode||value.windowId!==manifest.windowId||!id(value.loteId)||!id(value.archivoId)||value.roots!==1||value.documents!==1||value.corrections!==corrections||!flags.every(k=>value[k]===true)||value.concurrency!==extended||(extended?value.lostAck!==true:value.lostAck!=null&&value.lostAck!==false)||!['otherAccount','recovery'].every(k=>value[k]===false)||!/^[a-f0-9]{40}$/.test(value.head)||!['codeSha256','driverSha256'].every(k=>/^[a-f0-9]{64}$/.test(value[k])))return null;
 return {status:'PASS',mode,windowId:manifest.windowId,loteId:value.loteId,archivoId:value.archivoId,roots:1,documents:1,corrections,...Object.fromEntries(flags.map(k=>[k,true])),concurrency:extended,lostAck:extended,otherAccount:false,recovery:false,head:value.head,codeSha256:value.codeSha256,driverSha256:value.driverSha256};
}
function safeNameControl(line,manifest){
 const prefix='DOC111_NAME_CONTROL=';line=String(line).replace(/\x1b\[[0-9;]*m/g,'').trim();if(!manifest||!line.startsWith(prefix))return null;
 let value;try{value=JSON.parse(line.slice(prefix.length));}catch{return null;}
 const phase=manifest.issueKey==='DOC-131'&&manifest.version===2&&['EXISTING_PREFLIGHT','HISTORY_LOOKUP','STORAGE_LOOKUP','STORAGE_COMMAND','STORAGE_PROOF','HISTORY_PROOF'].includes(value.phase)?value.phase:null;
 return value.windowId===manifest.windowId&&['COMPLETE','FAILED'].includes(value.status)?{windowId:manifest.windowId,status:value.status,...(phase?{phase}:{})}:null;
}
module.exports={parseArgs,safeResult,safeReference,safeProfileReference,safeDegradationResult,safeFailure,safeDiagnostic,safeResumeResult,safeReconcileResumeResult,safeCompletedVerification,safeNameResult,safeNameReference,safeNameControl,main};
