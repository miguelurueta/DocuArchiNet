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
if(process.env.DOC134_CONTROLLED_MANIFEST)require('./support/doc134-controlled-tests.cjs').register();

// Nivel B: DOM real y módulos productivos, transporte ASMX controlado en memoria.
// No acredita por sí solo WebForms/ASMX/IIS, SQL ni renovación backend E2E.
test.describe('DOC-134 @doc134-browser-local',()=>{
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
        }else throw new Error('UNEXPECTED_OPERATION_'+operation);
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

  test('01 muestra filas nuevas y el recibo confirmado por servidor',async({page})=>{await open(page,success(3));await expect(rows(page)).toHaveCount(3);await expect(page.locator('#importar-servicio-web-context-record')).toHaveText('S-FIXTURE-A');await noMutations(page);});
  for(const variant of ['9999-conocido','0000-vacio'])test('02/03 vacío '+variant+' informa sin conservar filas ni habilitar importación',async({page})=>{await open(page,empty());await expect(status(page)).toHaveText(/SII no encontró.*12345678/);await expect(page.locator('#importar-servicio-web-modal')).toHaveAttribute('data-import-state','vacio');await expect(rows(page)).toHaveCount(0);await expect(page.locator('#importar-servicio-web-preparation-confirm')).toBeDisabled();await noMutations(page);});
  test('04 el resultado recuperado se presenta sin un error residual',async({page})=>{await open(page,success());await expect(rows(page)).toHaveCount(1);await expect(status(page)).toHaveAttribute('data-status-kind','information');await noMutations(page);});
  test('05 token no renovado conserva mensaje, referencia y acción',async({page})=>{await open(page,failure('SII_TOKEN_RENEWAL_FAILED','No fue posible renovar el acceso a SII. Intente nuevamente.',true));await expect(status(page)).toHaveText(/renovar.*fixture-ref-B/);await expect(status(page)).toHaveAttribute('data-retry-allowed','true');await expect(rows(page)).toHaveCount(0);await noMutations(page);});
  for(const [code,message,retry] of [['SII_QUERY_PROVIDER_ERROR','SII rechazó la consulta de inscripciones.',false],['EXTERNAL_TIMEOUT','SII tardó demasiado en responder.',true],['SII_QUERY_INVALID_RESPONSE','SII devolvió una respuesta que no se puede interpretar.',false]])test('06 '+code+' presenta diagnóstico humano y seguro',async({page})=>{await open(page,failure(code,message,retry));await expect(status(page)).toContainText(message);await expect(status(page)).toHaveAttribute('data-error-code',code);await expect(status(page)).toHaveAttribute('data-retry-allowed',String(retry));await expect(rows(page)).toHaveCount(0);await noMutations(page);});
  for(const code of ['SII_INSCRIPTION_SEAL_MISSING','SII_INSCRIPTION_SEAL_AMBIGUOUS'])test('07 '+code+' bloquea preparación',async({page})=>{await open(page,failure(code,'Es necesario verificar los sellos de origen.'));await expect(status(page)).toContainText('verificar los sellos');await expect(page.locator('#importar-servicio-web-preparation-confirm')).toBeDisabled();await noMutations(page);});
  test('08 A con tres filas → B con error elimina contexto y rechaza handlers conservados',async({page})=>{
    await open(page,success(3));await expect(rows(page)).toHaveCount(3);
    await page.evaluate(()=>{window.__oldPreview=document.querySelector('[data-import-preview]');window.__oldPrepare=document.querySelector('[data-import-prepare]');});
    await close(page);await page.locator('#fixture-task').fill('202');await open(page,failure('SII_QUERY_PROVIDER_ERROR','SII rechazó la consulta.'));
    await expect(rows(page)).toHaveCount(0);await expect(page.locator('#importar-servicio-web-context-record')).toHaveText('S-FIXTURE-B');
    await page.evaluate(()=>{const control=window.ImportarServicioWebUi.getActiveControl();window.ImportarServicioWebUi.openPreview(control,window.__oldPreview);window.ImportarServicioWebUi.openPreparation(control,['fixture-0'],window.__oldPrepare);});
    await expect(page.locator('#importar-servicio-web-preview')).toBeHidden();await expect(page.locator('#importar-servicio-web-preparation')).toBeHidden();await noMutations(page);
  });
  test('08b respuesta tardía de la misma tarea y cierre/reapertura no reemplaza el vacío vigente',async({page})=>{
    await open(page,success(3),350);await close(page);await open(page,empty());await expect(status(page)).toContainText('SII no encontró');
    await page.waitForTimeout(400);await expect(rows(page)).toHaveCount(0);await expect(status(page)).toContainText('SII no encontró');await noMutations(page);
  });
  test('09 éxito de consulta mantiene el modal operable sin datos de diagnóstico sensibles',async({page})=>{await open(page,success());await expect(rows(page)).toHaveCount(1);await expect(status(page)).not.toContainText(/password|connection|synthetic-access/);await noMutations(page);});
  test('10 ENLASE usa el modal compartido y limpia el recibo anterior',async({page})=>{
    await open(page,success());await expect(rows(page)).toHaveCount(1);await close(page);
    await page.evaluate(()=>{document.querySelector('#fixture-open').setAttribute('data-import-capability','ANEXOS_RADICADO_ENLASE');document.querySelector('#fixture-task').value='202|fixture|route|ENLASE';});
    await open(page,empty());await expect(status(page)).toContainText('SII no encontró');await expect(page.locator('#importar-servicio-web-modal')).toHaveAttribute('data-import-capability','ANEXOS_RADICADO_ENLASE');await expect(rows(page)).toHaveCount(0);await expect(page.locator('#importar-servicio-web-context-record')).toHaveText('S-FIXTURE-B');await noMutations(page);
  });
  test('texto con HTML se representa como texto sin ejecutar código',async({page})=>{await open(page,failure('SII_QUERY_REJECTED','<img src=x onerror="window.__injected=true">'));await expect(status(page)).toContainText('<img');expect(await page.evaluate(()=>window.__injected)).toBeUndefined();await expect(status(page).locator('img')).toHaveCount(0);});
  test('un servidor anterior conserva un mensaje humano mediante fallback',async({page})=>{await open(page,{Items:[],Error:{Codigo:'SII_QUERY_PROVIDER_ERROR'}});await expect(status(page)).toContainText('SII rechazó la consulta');await expect(status(page)).not.toHaveText('SII_QUERY_PROVIDER_ERROR');await noMutations(page);});
  test('cambiar la tarea por señal invalida resultados aun sin preparación previa',async({page})=>{await open(page,success(3));await expect(rows(page)).toHaveCount(3);await page.evaluate(()=>{document.querySelector('#fixture-task').value='202';window.dispatchEvent(new CustomEvent('workflow:task-context-changed',{detail:{TaskId:202}}));});await expect(rows(page)).toHaveCount(0);await expect(page.locator('#importar-servicio-web-context-record')).toHaveText('—');await noMutations(page);});
  test('un preflight fallido de una fila vigente informa y no crea ni ejecuta intención',async({page})=>{await open(page,success());await expect(rows(page)).toHaveCount(1);await page.locator('[data-import-prepare="true"]').click();await expect(page.locator('#importar-servicio-web-preparation-status')).toContainText('No fue posible validar la preparación');await expect(page.locator('#importar-servicio-web-preparation-confirm')).toBeDisabled();const calls=await page.evaluate(()=>window.__doc134.calls.map(call=>call.operation));expect(calls).toContain('PreflightImport');expect(calls).not.toContain('CreateImportIntent');expect(calls).not.toContain('ExecuteImportIntent');});
});
