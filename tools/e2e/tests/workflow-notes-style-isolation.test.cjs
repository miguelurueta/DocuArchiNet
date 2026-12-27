'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'tools/e2e/node_modules/playwright'));
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const workflow = read('workflow/Webworkflow.aspx');
const notes = workflow.match(/<asp:Panel ID="Panel_notas_modernas"[\s\S]*?<\/asp:Panel>/)[0]
  .replace(/asp:Panel/g, 'div').replace(/CssClass=/g, 'class=');
const styles = [...workflow.matchAll(/<link\b[^>]*href="(\.\.\/[^"?]+\.css)(?:\?[^"]*)?"[^>]*>/g)]
  .map(match => read(match[1].slice(3))).join('\n');
const notesStyles = read('Styles/workflow-notes-modern.css');

async function snapshot(page, selector) {
  return page.locator(selector).evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element);
    return Object.fromEntries(['backgroundColor', 'color', 'borderColor', 'padding', 'minHeight', 'width', 'display', 'fontSize', 'outlineStyle', 'outlineWidth'].map(name => [name, style[name]]));
  }));
}

for (const width of [1440, 390]) {
  test(`estilos de notas aislados y cargador real visible a ${width}px`, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const operations = [];
      await page.route('**/*', route => {
        if (route.request().method() !== 'GET') operations.push(route.request().method());
        return route.abort();
      });
      await page.setContent(`<style>${styles}</style><div id="div_content_general_wf" class="workflow-centro-trabajo-moderno ctw-layer-layout"><div id="outside"><button class="btn btn-success">Aceptar</button><button class="btn btn-danger">Cancelar</button><span class="badge">Estado</span><textarea>Formulario existente</textarea><time>12:00</time><div role="status" data-state="error">Mensaje existente</div><span class="ctw-notes-count">3</span></div></div>${notes}`);
      await page.addScriptTag({ content: read('js/ui/jquery-3.4.1.min.js') });
      await page.addScriptTag({ content: read('generic_control/FileUploadHandler.js') });
      const draw = await page.evaluate(async () => {
        FilePerson = new LoadFilePERSON({ NameContendorLoadDocumento: 'div_content_general_wf', CargaTipologia: 0, CargaPreview: 1, evento_adjunta: 'REMPLAZAVERSION' });
        const result = await FilePerson._CreaModalFile();
        document.getElementById('modal_adjunta_documeto_load_documento_006').classList.add('show');
        document.getElementById('modal_adjunta_documeto_load_documento_006').style.display = 'block';
        CONTENT_MAXIMO_TAMANO_FILE_BYTE_UPLOAD = 1048576;
        const data = new DataTransfer();
        data.items.add(new File(['%PDF-1.4\n'], 'prueba-remplazo.pdf', { type: 'application/pdf' }));
        document.getElementById(FilePerson._NameElementFile).files = data.files;
        return { modal: result, rows: await FilePerson._AdjuntaArchivosDesdeDispostivo() };
      });
      assert.deepEqual(draw, { modal: 'YES', rows: 'YES' });
      const outsideBefore = await snapshot(page, '#outside > :not(.ctw-notes-count)');
      const loaderBefore = await snapshot(page, '#modal_adjunta_documeto_load_documento_006 a.btn');
      await page.addStyleTag({ content: notesStyles });
      assert.deepEqual(await snapshot(page, '#outside > :not(.ctw-notes-count)'), outsideBefore, 'Los controles ajenos a notas conservan todos sus estilos');
      assert.equal(await page.locator('.ctw-notes-count').evaluate(el => getComputedStyle(el).minHeight), '20px', 'El contador de acceso a notas conserva su presentación fuera del panel');
      assert.deepEqual(await snapshot(page, '#modal_adjunta_documeto_load_documento_006 a.btn'), loaderBefore, 'Los cinco botones reales de carga conservan sus colores y dimensiones');
      assert.equal(loaderBefore.length, 5);
      assert.equal(await page.locator('#save_file_element_adjunta_documeto_load_documento_006').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(40, 167, 69)');
      assert.equal(await page.locator('#save_file_element_adjunta_documeto_load_documento_006').evaluate(el => getComputedStyle(el).opacity), '1');
      await page.locator('#modal_adjunta_documeto_load_documento_006').evaluate(el => el.remove());
      const panel = page.locator('[data-workflow-notes-modern="true"]');
      await panel.evaluate(el => { el.hidden = false; });
      assert.equal(await panel.evaluate(el => getComputedStyle(el).display), 'flex');
      assert.equal(await panel.locator('.notes-shell').evaluate(el => el.getBoundingClientRect().right <= innerWidth), true);
      const add = panel.locator('#workflow-notes-modern-new');
      assert.equal(await add.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(53, 71, 127)');
      assert.equal(await add.evaluate(el => getComputedStyle(el).minHeight), '40px');
      await add.hover();
      await page.waitForFunction(() => getComputedStyle(document.getElementById('workflow-notes-modern-new')).backgroundColor === 'rgb(43, 59, 109)');
      assert.equal(await add.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(43, 59, 109)');
      await panel.locator('#workflow-notes-modern-editor').evaluate(el => { el.hidden = false; });
      const editor = panel.locator('#workflow-notes-modern-text');
      assert.equal(await editor.evaluate(el => getComputedStyle(el).minHeight), '156px');
      await editor.focus();
      assert.equal(await editor.evaluate(el => getComputedStyle(el).outlineWidth), '3px');
      await panel.locator('#workflow-notes-modern-editor').evaluate(el => { el.hidden = true; });
      await panel.locator('#workflow-notes-modern-delete-confirm').evaluate(el => { el.hidden = false; });
      assert.equal(await panel.locator('#workflow-notes-modern-delete-accept').evaluate(el => getComputedStyle(el).color), 'rgb(169, 37, 54)');
      assert.deepEqual(operations, [], 'La prueba no ejecuta operaciones del servidor ni reemplaza documentos');
    } finally {
      await browser.close();
    }
  });
}
