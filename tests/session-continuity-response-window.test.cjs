'use strict';
// Controlled DOM regression of the existing response-window guard; no IIS or task writes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('../tools/opsxj/node_modules/jsdom');
const source = fs.readFileSync(path.join(__dirname, '../js/radicacion/WebFormContendorPage.js'), 'utf8');

function fixture(t, selected) {
    const dom = new JSDOM('<input id="ContentPlacenter_Hidden_id_tarea_selecionada" value="101">' +
        '<iframe id="ContentPlacenter_ifrm_ds_" src="about:blank"></iframe>', {
        url: 'http://fixture.invalid/Gestor/radicador/WebFormContendorPage.aspx', runScripts: 'outside-only'
    });
    const parent = new JSDOM('<input id="Hidden_id_tarea_selecionada">');
    parent.window.document.getElementById('Hidden_id_tarea_selecionada').value = selected;
    const win = dom.window;
    win.$ = () => ({ ready() {} });
    win.$.fn = {};
    const disposeWindow = win.close.bind(win);
    let closes = 0, requests = 0;
    win.close = () => { closes++; };
    win.fetch = () => { requests++; throw Error('Unexpected request'); };
    Object.defineProperty(win, 'opener', { value: { document: parent.window.document }, writable: true });
    win.eval(source);
    t.after(() => { disposeWindow(); parent.window.close(); });
    return { win, parent, counts: () => ({ closes, requests }),
        selected: () => win.document.getElementById('ContentPlacenter_Hidden_id_tarea_selecionada').value,
        iframe: () => win.document.getElementById('ContentPlacenter_ifrm_ds_').getAttribute('src') };
}

test('respuesta: misma tarea conserva el documento y no crea tráfico de sesión', t => {
    const f = fixture(t, '101');
    f.win.determina_cambio_tarea_seleccionada();
    assert.equal(f.selected(), '101');
    assert.equal(f.iframe(), 'about:blank');
    assert.deepEqual(f.counts(), { closes: 0, requests: 0 });
});

test('respuesta: selección cero dirige a contenido caducado sin hacer logout', t => {
    const f = fixture(t, '0');
    f.win.determina_cambio_tarea_seleccionada();
    assert.equal(f.selected(), '0');
    assert.equal(f.iframe(), '../Gestion/WebFormContenidoCaducado.aspx');
    assert.match(f.win.document.title, /Caduco/);
    assert.deepEqual(f.counts(), { closes: 0, requests: 0 });
});

test('respuesta: otra selección no nula conserva el comportamiento legacy sin recarga inventada', t => {
    const f = fixture(t, '202');
    f.win.determina_cambio_tarea_seleccionada();
    assert.equal(f.selected(), '202');
    assert.equal(f.iframe(), 'about:blank');
    assert.deepEqual(f.counts(), { closes: 0, requests: 0 });
});

test('respuesta: perder el opener cierra sólo la ventana dependiente', t => {
    const f = fixture(t, '101');
    f.win.opener = null;
    f.win.determina_cambio_tarea_seleccionada();
    assert.equal(f.iframe(), 'about:blank');
    assert.deepEqual(f.counts(), { closes: 1, requests: 0 });
});
