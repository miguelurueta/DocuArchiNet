'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.DOC135_REPO_ROOT || path.resolve(__dirname, '..');
const { JSDOM } = require(path.join(root, 'tools/opsxj/node_modules/jsdom'));
const acorn = require(path.join(root, 'tools/opsxj/node_modules/acorn'));
const { chromium } = require(path.join(root, 'tools/e2e/node_modules/@playwright/test'));

test('Chromium: resize con dependencia de tabla ausente no muestra una alerta tecnica', async () => {
    const browser = await chromium.launch({ headless: true });
    try {
        const page = await browser.newPage(); const alerts = [];
        page.on('dialog', async dialog => { alerts.push({ resize: /auto_zise_consulta/.test(dialog.message()), table: /bootstrapTable/.test(dialog.message()) }); await dialog.dismiss(); });
        await page.route('**/*', route => route.abort());
        const parsed = new JSDOM(fs.readFileSync(path.join(root, 'Docuarchi/WebFormDaPrincipal.aspx'), 'utf8'));
        await page.setContent(parsed.window.document.getElementById('consulta_gabinete').outerHTML); parsed.window.close();
        await page.addScriptTag({ path: path.join(root, 'js/ui/jquery-3.4.1.min.js') });
        for (const [file, name] of [['js/java_general/BootstrapTable.js', 'table_reize_heigth'], ['js/Docuarchi/WebFormDaPrincipal.js', 'AutoZiseConsultaModal']]) {
            const source = fs.readFileSync(path.join(root, file), 'utf8');
            const declaration = acorn.parse(source, { ecmaVersion: 'latest' }).body.find(node => node.type === 'FunctionDeclaration' ? node.id.name === name : node.type === 'VariableDeclaration' && node.declarations.some(item => item.id.name === name));
            await page.addScriptTag({ content: source.slice(declaration.start, declaration.end) });
        }
        await page.evaluate(() => AutoZiseConsultaModal());
        assert.deepEqual(alerts, [], 'missing table plugin must use the public query error, without a technical resize alert');
    } finally { await browser.close(); }
});

test('Chromium: avanzada recibe foco y lo devuelve a consulta al cerrar repetidamente', async () => {
    const browser = await chromium.launch({ headless: true });
    try {
        const page = await browser.newPage();
        const errors = []; page.on('pageerror', error => errors.push(error.name));
        await page.route('**/*', route => route.abort());
        const parsed = new JSDOM(fs.readFileSync(path.join(root, 'Docuarchi/WebFormDaPrincipal.aspx'), 'utf8'));
        const markup = ['consulta_gabinete', 'modal_option_search_gabinete'].map(id => parsed.window.document.getElementById(id).outerHTML).join('');
        const styles = Array.from(parsed.window.document.querySelectorAll('link[rel="stylesheet"]')).map(node => node.getAttribute('href')).filter(href => href && !/^https?:/.test(href)).map(href => path.resolve(root, 'Docuarchi', href)); parsed.window.close();
        await page.setContent('<div id="parent_workflow">' + markup + '</div>');
        for (const file of styles) await page.addStyleTag({ path: file });
        for (const file of ['js/ui/jquery-3.4.1.min.js', 'bootstrap/js/bootstrap.min.js', 'js/Docuarchi/consulta-gabinete-state.js', 'js/Docuarchi/consulta-gabinete-client.js', 'js/Docuarchi/consulta-gabinete-table.js']) await page.addScriptTag({ path: path.join(root, file) });
        const source = fs.readFileSync(path.join(root, 'js/Docuarchi/WebFormDaPrincipal.js'), 'utf8');
        const names = ['Doc135EnsureApp', 'Doc135CloseRelatedViews', 'Doc135BindModalFocus'];
        const functions = acorn.parse(source, { ecmaVersion: 'latest' }).body.filter(node => node.type === 'FunctionDeclaration' && names.includes(node.id.name));
        await page.addScriptTag({ content: 'const AsmxServicesConfig={Docuarchi:"/asmx/"};\n' + functions.map(node => source.slice(node.start, node.end)).join('\n') });
        await page.evaluate(() => {
            for (let i = 0; i < 10; i++) Doc135EnsureApp();
            // Bootstrap itself supplies modal lifecycle/focus handling; no focus or transport double.
            $('#consulta_gabinete').modal('show');
            document.getElementById('b_opcion_busqueda').onclick = () => $('#modal_option_search_gabinete').modal('show');
        });
        await page.waitForFunction(() => document.getElementById('consulta_gabinete').classList.contains('show'));
        for (let count = 0; count < 3; count++) {
            await page.locator('#b_opcion_busqueda').click();
            await page.waitForTimeout(400);
            assert.equal(await page.evaluate(() => document.getElementById('modal_option_search_gabinete').contains(document.activeElement)), true, 'shown advanced modal owns keyboard focus');
            await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click();
            await page.waitForTimeout(400);
            assert.equal(await page.evaluate(() => document.getElementById('consulta_gabinete').contains(document.activeElement)), true, 'closing advanced restores focus inside query');
            assert.equal(await page.evaluate(() => document.body.classList.contains('modal-open')), true, 'parent modal keeps scroll protection');
        }
        await page.locator('#b_opcion_busqueda').click(); await page.waitForTimeout(400);
        await page.evaluate(() => $('#consulta_gabinete').modal('hide')); await page.waitForTimeout(400);
        await page.locator('#modal_option_search_gabinete .modal-footer input[value="Cerrar"]').click(); await page.waitForTimeout(400);
        assert.equal(await page.evaluate(() => document.getElementById('b_opcion_busqueda') === document.activeElement), false, 'closed parent must not receive a late focus restoration');
        assert.deepEqual(errors, []);
    } finally { await browser.close(); }
});
