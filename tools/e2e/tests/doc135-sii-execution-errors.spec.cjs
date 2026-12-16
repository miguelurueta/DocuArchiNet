'use strict';
const fs=require('node:fs'),path=require('node:path');
const {test,expect}=require('@playwright/test');
test.use({trace:'off',screenshot:'off',video:'off'});
const root=path.resolve(__dirname,'../../..');
const markup=fs.readFileSync(path.join(root,'workflow/Webworkflow.aspx'),'utf8');
const modal=markup.slice(markup.indexOf('<div id="importar-servicio-web-modal"'),markup.indexOf('<div id="workflow-return-user-previous-modern-modal"'));
const registration=fs.readFileSync(path.join(root,'workflow/Webworkflow.aspx.vb'),'utf8');
const scripts=[...registration.matchAll(/RegisterImportarServicioWebScript\("[^"]+", "\.\.\/([^?]+)\?v=/g)].map(match=>path.join(root,match[1]));
const row=i=>({ExternalKey:'fixture-'+i,DisplayName:'Sello '+i,PreviewAvailable:true,ContentType:'application/pdf',AllowedActions:['IMPORT'],ImportStatus:'Disponible',Metadata:[{Code:'BOOK',Value:'RM01'},{Code:'REGISTRATION',Value:String(900000+i)}]});
const success=(count=1)=>({Items:Array.from({length:count},(_,i)=>row(i)),ProviderResultCode:'SII_ITEMS_READY',Radicado:'S-FIXTURE-A',CorrelationId:'fixture-correlation'});
const empty=()=>({Items:[],ProviderResultCode:'SII_INSCRIPTIONS_EMPTY',MensajeVisible:'SII no encontró inscripciones disponibles para el código de barras 12345678.',Radicado:'S-FIXTURE-B'});
const failure=(code,message,retry=false)=>({Items:[],Radicado:'S-FIXTURE-B',Error:{Codigo:code,MensajeVisible:message,ReferenciaTrazabilidad:'fixture-ref-B',EsReintentable:retry}});


// Nivel B: DOM real y módulos productivos, transporte ASMX controlado en memoria.
// No acredita por sí solo WebForms/ASMX/IIS, SQL ni renovación backend E2E.
test.describe('DOC-135 @doc135-sii-browser-local',()=>{
  test.afterEach(async({page},info)=>{await page.screenshot({path:info.outputPath('modal-local-sintetico.png'),fullPage:true});});
  test.beforeEach(async({page})=>{
    await page.setContent('<html lang="es"><body><input id="fixture-task" value="101"><input id="fixture-receipt" value="UNTRUSTED-OLD"><button id="fixture-open" data-import-modern-active="true" data-import-provider-id="INTEGRACIONSII" data-import-capability="CONSTANCIAS_INSCRIPCION" data-import-task-input-id="fixture-task" data-import-radicado-input-id="fixture-receipt">Importar</button><div id="fixture-stored-documents">Documento almacenado existente</div>'+modal+'</body></html>');
    await page.evaluate(()=>{
      window.__doc134={queue:[],calls:[],next:null};
      window.fetch=async(url,options)=>{
        const operation=url.split('/').pop(),payload=JSON.parse(options.body).request;
        window.__doc134.calls.push({operation,task:payload.TaskId,capability:payload.Capability});
        let dto;
        if(operation==='ResolveCapabilities')dto={ContextAllowed:true,DocumentTypes:[{Id:1,Name:'Sello'}],DocumentTypeRequired:false};
        else if(operation==='QueryItems'){
          const next=window.__doc134.queue.shift();if(!next)throw new Error('FIXTURE_QUEUE_EMPTY');
          if(next.delay)await new Promise(resolve=>setTimeout(resolve,next.delay));
          dto=next.dto;
        }
        else if(window.__doc135Execution && operation==='PreflightImport')dto={Executable:true,ContextFingerprint:'fixture-fingerprint',Requirements:[],EffectPlans:[]};
        else if(window.__doc135Execution && operation==='CreateImportIntent')dto={IntentId:'fixture-intent',VersionToken:'fixture-version'};
        else if(window.__doc135Execution && operation==='ExecuteImportIntent')dto=window.__doc135Execution;
        else throw new Error('UNEXPECTED_OPERATION_'+operation);
        return {ok:true,json:async()=>({d:dto})};
      };
    });
    for(const script of scripts)await page.addScriptTag({path:script});
    await expect.poll(()=>page.evaluate(()=>!!window.ImportarServicioWebUi.getActiveControl())).toBe(true);
  });
  async function open(page,dto,delay=0){await page.evaluate(({dto,delay})=>window.__doc134.queue.push({dto,delay}),{dto,delay});await page.locator('#fixture-open').click();}
  const status=page=>page.locator('#importar-servicio-web-status');
  const rows=page=>page.locator('#importar-servicio-web-results tbody tr');
  async function close(page){await page.locator('#importar-servicio-web-close').click();}
  async function noMutations(page){expect(await page.evaluate(()=>window.__doc134.calls.filter(x=>!['ResolveCapabilities','QueryItems'].includes(x.operation)))).toEqual([]);await expect(page.locator('#fixture-stored-documents')).toHaveText('Documento almacenado existente');}

  for(const code of ['SII_SUBJECT_INCOMPLETE','EXPEDIENT_REQUIRED_FIELDS_MISSING'])test('DOC135 ejecución muestra error completo '+code,async({page})=>{
    const message='Falta el campo obligatorio OTRO_CAMPO. '+ 'Detalle funcional completo. '.repeat(60)+'<img src=x onerror="window.__injected=true">';
    const meaning='Complete los datos de origen o revise los criterios de obligatorio y único del autorregistro.';
    await page.evaluate(({code,message,meaning})=>{window.__doc135Execution={Accepted:false,IntentId:'fixture-intent',VersionToken:'fixture-version',OperationId:'fixture-operation',CorrelationId:'fixture-correlation',Items:[],Error:{Codigo:code,MensajeVisible:message,Significado:meaning,ReferenciaTrazabilidad:'fixture-trace',EsReintentable:false}};},{code,message,meaning});
    await open(page,success());await expect(rows(page)).toHaveCount(1);await page.locator('[data-import-prepare="true"]').click();
    await expect(page.locator('#importar-servicio-web-preparation-confirm')).toBeEnabled();await page.locator('#importar-servicio-web-preparation-confirm').click();
    const progress=page.locator('#importar-servicio-web-progress-status');
    await expect(progress).toContainText(code);await expect(progress).toContainText(message);await expect(progress).toContainText(meaning);await expect(progress).toContainText('fixture-trace');await expect(progress).toContainText('fixture-intent');await expect(progress).toHaveAttribute('role','alert');
    await expect(progress.locator('img')).toHaveCount(0);expect(await page.evaluate(()=>window.__injected)).toBeUndefined();
    const calls=await page.evaluate(()=>window.__doc134.calls.map(x=>x.operation));expect(calls.filter(x=>x==='ExecuteImportIntent')).toHaveLength(1);expect(calls.filter(x=>x==='GetImportIntent'||x==='ReconcileImportIntent')).toHaveLength(0);
  });
});
