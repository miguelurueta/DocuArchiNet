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

const { readActionAllowed } = require('../scripts/run-doc135-consulta-gabinete.cjs');
const scope = { phase:'ready',serviceRoot:'/GestionDocumental-Docuarchi.net/webservice/',cabinetId:37,cabinetName:'MERCANTIL',rowIds:[101,102] };
const readRequest = (method, body, service='WebServiceDocuarchi') => ({method:'POST',pathname:scope.serviceRoot+service+'.asmx/'+method,body:typeof body==='string'?body:JSON.stringify(body)});
const viewBody = {Parameter:[{IdGabinete:37,NombreGabinete:'MERCANTIL',IdImagen:101}]};
test('la capacidad de acciones de lectura es opt-in y solo alcanza filas del contexto vigente',()=>{
 const req=readRequest('ServiceSolicitaUrlVisorConsulta',viewBody);
 assert.equal(readActionAllowed(req,scope),false);assert.equal(readActionAllowed(req,scope,true),true);
 for(const change of [{cabinetName:null},{cabinetId:null},{serviceRoot:null},{phase:'loading'},{phase:'closed'},{cabinetId:38},{cabinetName:'OTRO'},{rowIds:[999]},{rowIds:[]},{serviceRoot:'/OtraAplicacion/webservice/'}])assert.equal(readActionAllowed(req,{...scope,...change},true),false);
 for(const parameter of [{...viewBody.Parameter[0],IdImagen:999},{...viewBody.Parameter[0],IdImagen:1.5},{...viewBody.Parameter[0],IdImagen:[101]},{...viewBody.Parameter[0],IdImagen:true},{...viewBody.Parameter[0],IdImagen:'1.01e2'},{...viewBody.Parameter[0],IdImagen:'9007199254740993'},{...viewBody.Parameter[0],NombreGabinete:'OTRO'},{...viewBody.Parameter[0],IdGabinete:38},{...viewBody.Parameter[0],Operacion:'Guardar'}])assert.equal(readActionAllowed(readRequest('ServiceSolicitaUrlVisorConsulta',{Parameter:[parameter]}),scope,true),false);
 assert.equal(readActionAllowed({...req,method:'GET'},scope,true),false);
 assert.equal(readActionAllowed({...req,body:'x'.repeat(4097)},scope,true),false);
 assert.equal(readActionAllowed(readRequest('ServiceSolicitaUrlVisorConsulta',{Parameter:[viewBody.Parameter[0],viewBody.Parameter[0]]}),scope,true),false);
});
test('la capacidad admite solo los sobres de lectura reales de versiones e indices',()=>{
 assert.equal(readActionAllowed(readRequest('ServiceCreaInterfazindiceGabinete',{Parameter:[{...viewBody.Parameter[0],NameEspaceControl:'class_indice_batch_gabinete_001'}]}),scope,true),true);
 assert.equal(readActionAllowed(readRequest('ServiceCreaInterfazindiceGabinete',viewBody),scope,true),false);
 assert.equal(readActionAllowed(readRequest('Service_solicita_estructura_configuracion_gabinete',"{'gabinete':'MERCANTIL'}"),scope,true),true);
 assert.equal(readActionAllowed(readRequest('Service_lista_versiones_de_documentos',"{'id_imagen':'101','id_gabinete':'37'}",'WebServiceVersionDocumento'),scope,true),true);
 for(const raw of ["{'id_imagen':'999','id_gabinete':'37'}","{'id_imagen':'101','id_gabinete':'38'}","{'id_imagen':'101','id_gabinete':'37','extra':1}","{'id_imagen':(globalThis.bad=1),'id_gabinete':'37'}"])assert.equal(readActionAllowed(readRequest('Service_lista_versiones_de_documentos',raw,'WebServiceVersionDocumento'),scope,true),false);
 assert.equal(globalThis.bad,undefined);
 for(const method of ['ServiceActualizaIndiceBatchGabinete','ServiceEliminaDocumentoGabinete','ServicePreparaExportacionGabinete','Service_Restaura_version_documento_gabinete','Service_elimina_version_documento'])assert.equal(readActionAllowed(readRequest(method,viewBody),scope,true),false);
});

test('el arnes permite solo consultas y sugerencias del handler de lectura de la misma aplicacion', () => {
 const { cabinetReadAllowed } = require('../scripts/run-doc135-consulta-gabinete.cjs');
 const root='https://localhost/GestionDocumental-Docuarchi.net/webservice/';
 const call=(suffix,method='POST')=>cabinetReadAllowed({method,url:root+suffix},root);
 assert.equal(call('GabineteQueryRead.ashx?operation=query'),true);
 assert.equal(call('GabineteQueryRead.ashx?operation=suggestions'),true);
 for(const suffix of ['GabineteQueryRead.ashx','GabineteQueryRead.ashx?operation=execute','GabineteQueryRead.ashx?operation=query&operation=suggestions','GabineteQueryRead.ashx?operation=query&extra=1','Other.ashx?operation=query']) assert.equal(call(suffix),false);
 assert.equal(call('GabineteQueryRead.ashx?operation=query','GET'),false);
 assert.equal(cabinetReadAllowed({method:'POST',url:'https://other.local/GestionDocumental-Docuarchi.net/webservice/GabineteQueryRead.ashx?operation=query'},root),false);
 assert.equal(cabinetReadAllowed({method:'POST',url:'https://localhost/Other/webservice/GabineteQueryRead.ashx?operation=query'},root),false);
});

test('el observador E2E de autocomplete cuenta ASMX y ASHX sin contar consultas u otros destinos',()=>{
 const {isSuggestionRequest}=require('./support/doc135-cabinet-readonly.cjs');
 const root='https://localhost/GestionDocumental-Docuarchi.net/webservice/';
 const check=(url,method='POST')=>isSuggestionRequest({method,url},root);
 assert.equal(check(root+'WebServiceDocuarchi.asmx/ServiceAutoCompleteGabinetePaginado'),true);
 assert.equal(check(root+'GabineteQueryRead.ashx?operation=suggestions'),true);
 for(const url of [root+'GabineteQueryRead.ashx?operation=query',root+'GabineteQueryRead.ashx?operation=suggestions&extra=1','https://other.local/GestionDocumental-Docuarchi.net/webservice/GabineteQueryRead.ashx?operation=suggestions','https://localhost/Other/webservice/GabineteQueryRead.ashx?operation=suggestions'])assert.equal(check(url),false);
 assert.equal(check(root+'GabineteQueryRead.ashx?operation=suggestions','GET'),false);
});
