'use strict';
// Baseline revisada DOC-134: DOC-85/88/90 y DOC-132 (d6fe8b46).
// Procedencia y diff completos: Doc/Tecnica/Opsxj/doc-134-importar-sellos-actualiza-errorres/05-PruebasEvidencia.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');

const hash = (content) => {
  const normalized = Buffer.from(content.replace(/\r\n/g, '\n'));
  return crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${normalized.length}\0`), normalized])).digest('hex');
};

test('ClassAlmacenamiento y JSProgresBar conservan sus huellas aprobadas', () => {
  assert.equal(hash(fs.readFileSync('workflow/ClassAlmacenamiento.vb', 'utf8')), 'c1cbbd757afc5a0d67cc22f24022aa4e13cf0510');
  const progress = fs.readFileSync('js/java_general/JSProgresBar.js', 'utf8');
  assert.doesNotMatch(progress, /WebServiceImportarServicioWebModern|ExecuteImportIntent|CreateImportIntent/);
});

test('la escritura moderna sigue centralizada en un único adaptador', () => {
  const adapter = fs.readFileSync('Infrastructure/Workflow/ImportarServicioWeb/Storage/LegacyImportDocumentStorageAdapter.vb', 'utf8');
  const steps = fs.readFileSync('Services/Workflow/ImportarServicioWeb/ImportExecutionSteps.vb', 'utf8');
  assert.equal((adapter.match(/\.AlmacenaDocumentoTareaWorkflow\(/g) || []).length, 1);
  assert.equal((steps.match(/_storage\.Almacenar\(command\)/g) || []).length, 1);
});

test('la proyección documental deduplica por DocumentId y restringe la tarea', () => {
  const list = fs.readFileSync('js/workflow/importar-servicio-web/importar-servicio-web-document-list-adapter.js', 'utf8');
  assert.match(list, /itemTask !== task \|\| seen\[documentId\]/);
  assert.match(list, /seen\[documentId\] = true/);
});
