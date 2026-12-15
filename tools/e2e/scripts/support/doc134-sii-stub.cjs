'use strict';
const http = require('node:http');
const fixtures = require('../../../../tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/cases.json');
const cases = new Map(fixtures.map(value => [value.id, value.payload]));
const safeCode = payload => { try { const code = JSON.parse(payload).codigoerror; return /^\d{4}$/.test(code) ? code : 'INVALID'; } catch { return 'INVALID'; } };

// Solo loopback y control desde el proceso propietario. No endpoints de administración,
// impresión de cuerpos o almacenamiento de credenciales/tokens recibidos.
async function startSiiStub({ sequence = ['success-empty'], tokenFailureAt = 0, delayMs = 0, scenarioSource, onRecord } = {}) {
  if (!sequence.length || sequence.some(id => !cases.has(id))) throw new Error('DOC134_STUB_SEQUENCE_INVALID');
  const history = [];
  let current = { caseId: 'default', sequence, tokenFailureAt, delayMs, statusCode: 200, contentType: 'application/json', tokens: 0, queries: 0, events: [] };
  history.push(current);
  const sockets = new Set();
  const server = http.createServer((request, response) => {
    if (request.method !== 'POST' || !['/solicitarToken', '/consultarInformacionSello', '/consultarRadicado'].includes(request.url)) { response.writeHead(404).end(); return; }
    let received = 0;
    request.on('data', chunk => { received += chunk.length; if (received > 16384) request.destroy(); });
    request.on('end', () => {
      const token = request.url === '/solicitarToken';
      if (scenarioSource) {
        const input = scenarioSource();
        if (!input || !/^[a-z0-9-]{1,80}$/.test(input.caseId) || !Array.isArray(input.sequence) || !input.sequence.length || input.sequence.some(id => !cases.has(id))) { response.writeHead(500).end(); return; }
        if (input.caseId !== current.caseId) {
          current = { caseId: input.caseId, sequence: input.sequence.slice(), tokenFailureAt: input.tokenFailureAt || 0, delayMs: input.delayMs || 0, statusCode: input.statusCode || 200, contentType: input.contentType || 'application/json', tokens: 0, queries: 0, events: [] };
          history.push(current);
        }
      }
      const active = current;
      let payload;
      if (token) { active.tokens++; payload = JSON.stringify(active.tokens === active.tokenFailureAt ? { codigoerror: '9999', mensajeerror: 'synthetic rejection' } : { codigoerror: '0000', mensajeerror: '', token: 'synthetic-access' }); }
      else { payload = cases.get(active.sequence[Math.min(active.queries++, active.sequence.length - 1)]); }
      if (request.url === '/consultarRadicado') payload = JSON.stringify({ codigoerror: '0000', mensajeerror: '', imagenes: [{ idanexo: 'fixture-annex', formato: 'pdf', tipoanexo: '518', url: 'https://documents.invalid/annex.pdf', observaciones: 'Anexo sintético' }] });
      active.events.push(Object.freeze({ operation: token ? 'TOKEN' : 'QUERY', code: safeCode(payload) }));
      if (onRecord) onRecord(history.map(value => ({ caseId: value.caseId, tokens: value.tokens, queries: value.queries, events: value.events.slice() })));
      const send = () => { if (!response.destroyed) { response.writeHead(token ? 200 : active.statusCode, { 'Content-Type': token ? 'application/json' : active.contentType }); response.end(payload); } };
      const waitMs = token ? 0 : active.delayMs;
      if (waitMs) { const timer=setTimeout(send,waitMs); response.on('close',()=>clearTimeout(timer)); } else send();
    });
  });
  server.on('connection', socket => { sockets.add(socket); socket.on('close',()=>sockets.delete(socket)); });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  return Object.freeze({
    baseUrl: 'http://127.0.0.1:' + server.address().port + '/',
    counts: () => Object.freeze({ tokens: current.tokens, queries: current.queries, events: current.events.slice() }),
    close: () => new Promise(resolve=>{server.close(resolve);for(const socket of sockets)socket.destroy();})
  });
}
module.exports={ startSiiStub };
