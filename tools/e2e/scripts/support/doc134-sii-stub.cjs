'use strict';
const http = require('node:http');
const fixtures = require('../../../../tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/cases.json');
const cases = new Map(fixtures.map(value => [value.id, value.payload]));
const safeCode = payload => { try { const code = JSON.parse(payload).codigoerror; return /^\d{4}$/.test(code) ? code : 'INVALID'; } catch { return 'INVALID'; } };

// Solo loopback y control desde el proceso propietario. No endpoints de administración,
// impresión de cuerpos o almacenamiento de credenciales/tokens recibidos.
async function startSiiStub({ sequence = ['success-empty'], tokenFailureAt = 0, delayMs = 0 } = {}) {
  if (!sequence.length || sequence.some(id => !cases.has(id))) throw new Error('DOC134_STUB_SEQUENCE_INVALID');
  const events = [];
  let tokenCount = 0, queryCount = 0;
  const sockets = new Set();
  const server = http.createServer((request, response) => {
    if (request.method !== 'POST' || !['/solicitarToken', '/consultarInformacionSello'].includes(request.url)) { response.writeHead(404).end(); return; }
    let received = 0;
    request.on('data', chunk => { received += chunk.length; if (received > 16384) request.destroy(); });
    request.on('end', () => {
      const token = request.url === '/solicitarToken';
      let payload;
      if (token) { tokenCount++; payload = JSON.stringify(tokenCount === tokenFailureAt ? { codigoerror: '9999', mensajeerror: 'synthetic rejection' } : { codigoerror: '0000', mensajeerror: '', token: 'synthetic-access' }); }
      else { payload = cases.get(sequence[Math.min(queryCount++, sequence.length - 1)]); }
      events.push(Object.freeze({ operation: token ? 'TOKEN' : 'QUERY', code: safeCode(payload) }));
      const send = () => { if (!response.destroyed) { response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(payload); } };
      if (delayMs) { const timer=setTimeout(send,delayMs); response.on('close',()=>clearTimeout(timer)); } else send();
    });
  });
  server.on('connection', socket => { sockets.add(socket); socket.on('close',()=>sockets.delete(socket)); });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  return Object.freeze({
    baseUrl: 'http://127.0.0.1:' + server.address().port + '/',
    counts: () => Object.freeze({ tokens: tokenCount, queries: queryCount, events: events.slice() }),
    close: () => new Promise(resolve=>{server.close(resolve);for(const socket of sockets)socket.destroy();})
  });
}
module.exports={ startSiiStub };
