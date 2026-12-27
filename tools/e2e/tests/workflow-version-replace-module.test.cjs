'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'tools/e2e/node_modules/playwright'));
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const workflow = read('js/workflow/Webworkflow.js');

function workflowAction(event) {
  const start = workflow.indexOf(`if (tip_event == "${event}")`);
  assert.ok(start >= 0);
  const call = 'ShowActivaOpcionRemplazo(option);';
  const end = workflow.indexOf(call, start);
  assert.ok(end > start);
  return workflow.slice(start, end + call.length) + '\n}';
}

const cases = [
  { event: 'remplaza_ver_doc_selecion_wf', source: workflowAction('remplaza_ver_doc_selecion_wf'), module: 'WORKFLOW' },
  { event: 'remplaza_ver_doc_selecion_rad', source: workflowAction('remplaza_ver_doc_selecion_rad'), module: 'WORKFLOW' },
  ...['MIGRACION', 'PRODUCCION', 'DOCUARCHI', 'RADICACION', 'CORRESPO'].map(module => ({ module }))
];

for (const scenario of cases) {
  test(`reemplazo conserva contexto ${scenario.event || scenario.module}`, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      let serverRequests = 0;
      await page.route('**/*', route => { serverRequests++; return route.abort(); });
      await page.setContent('<div id="div_content_general_wf"></div>');
      for (const script of ['js/ui/jquery-3.4.1.min.js', 'generic_control/FileUploadHandler.js', 'js/versiondocumento/gestion_version_documento.js', 'js/java_general/JSReplaceScanFile.js']) {
        await page.addScriptTag({ content: read(script) });
      }
      const result = await page.evaluate(async scenario => {
        let options = { IdImagen: 12345, Gabinete: 'ESAL', NameControlParent: 'div_content_general_wf', NameModulo: scenario.module };
        if (scenario.source) {
          const trigger = document.createElement('button');
          trigger.setAttribute('idd_wf', 'ESAL|12345|RECIBO|0|Prueba|0|0|0|icono');
          trigger.setAttribute('idd_rad', trigger.getAttribute('idd_wf'));
          new Function('tip_event', 'element', 'ShowActivaOpcionRemplazo', scenario.source)(scenario.event, trigger, value => { options = value; });
        }
        const errors = [];
        window.alert_bot = text => errors.push(text);
        // Sólo se sustituye la obtención de configuración y la apertura del dispositivo.
        // El formulario, el archivo y el FormData se construyen con el código real.
        LoadFilePERSON.prototype.LoadPersonFile = async function () { return this._CreaModalFile(); };
        JSReplaceScanFile.prototype.LoadJSReplaceScanFile = async function () { return 'YES'; };
        _JSVesrionDocumento = new JSVesrionDocumento(options);
        _JSVesrionDocumento._OptionChekSelectionAdjunta = { checked: true };
        _JSVesrionDocumento._OptionChekSelectionScan = { checked: false };
        _JSVesrionDocumento._ModalSelectionReplace = { modal() {} };
        await _JSVesrionDocumento._SelectionRemplaceDocumento();
        CONTENT_MAXIMO_TAMANO_FILE_BYTE_UPLOAD = 1048576;
        const transfer = new DataTransfer();
        transfer.items.add(new File(['%PDF-1.4\n'], 'prueba.pdf', { type: 'application/pdf' }));
        document.getElementById(FilePerson._NameElementFile).files = transfer.files;
        const rows = await FilePerson._AdjuntaArchivosDesdeDispostivo();
        const prepare = await FilePerson._SolicitaEstructuraTablaUpload(FilePerson._NameElementTable, '0');
        const packet = FilePerson.ContenUploadArray[0].FormData;
        _JSVesrionDocumento._OptionChekSelectionAdjunta.checked = false;
        _JSVesrionDocumento._OptionChekSelectionScan.checked = true;
        await _JSVesrionDocumento._SelectionRemplaceDocumento();
        return { rows, prepare, module: packet.get('name_modulo'), action: packet.get('evento_adjunta'), cabinet: packet.get('gabinete'), image: packet.get('id_image'), scanAction: _JSReplaceScanFile.settings.NameModulo, scanUrl: _JSReplaceScanFile.settings.UrlSacan, errors };
      }, scenario);
      assert.equal(result.rows, 'YES');
      assert.equal(result.prepare, 'YES');
      assert.equal(result.module, scenario.module);
      assert.equal(result.action, 'REMPLAZAVERSION');
      assert.equal(result.cabinet, 'ESAL');
      assert.equal(result.image, '12345');
      assert.equal(result.scanAction, 'REMPLAZAVERSION');
      assert.equal(result.scanUrl, '../workflow/WebFormEscan.aspx');
      assert.deepEqual(result.errors, []);
      assert.equal(serverRequests, 0, 'La prueba no guarda ni reemplaza documentos');
    } finally {
      await browser.close();
    }
  });
}
