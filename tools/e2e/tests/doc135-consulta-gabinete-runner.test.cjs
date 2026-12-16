'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { panelRefresh } = require('../scripts/run-doc135-consulta-gabinete.cjs');

const formPath = '/GestionDocumental-Docuarchi.net/Docuarchi/WebFormDaPrincipal.aspx';
function request(changes = {}) {
    const data = { __ASYNCPOST: 'true', __EVENTTARGET: '', __EVENTARGUMENT: '', ScriptManager1: 'UpdatePaneliframe_consulta_documento', ...changes };
    return { method: 'POST', pathname: formPath, body: new URLSearchParams(data).toString() };
}
test('el arnes admite solo el refresco asincrono sin evento de negocio del panel existente', () => {
    assert.equal(panelRefresh(request(), formPath), true);
    for (const change of [{ __EVENTTARGET: 'ButtonGuardar' }, { __EVENTARGUMENT: 'Eliminar' }, { __ASYNCPOST: 'false' }, { ScriptManager1: 'OtroPanel|' }, { ScriptManager1: 'UpdatePaneliframe_consulta_documento|ButtonGuardar' }]) assert.equal(panelRefresh(request(change), formPath), false);
    assert.equal(panelRefresh({ ...request(), pathname: '/OtraPagina.aspx' }, formPath), false);
    assert.equal(panelRefresh({ ...request(), method: 'GET' }, formPath), false);
});
