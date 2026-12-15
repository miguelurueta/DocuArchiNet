'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { execFile } = require('node:child_process');
const root = path.resolve(__dirname, '..');
function run(file, args, cwd = root) {
  try { return execFileSync(file, args, { cwd, encoding: 'utf8', windowsHide: true, maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (error) { throw new Error((error.stdout || '') + '\n' + (error.stderr || '')); }
}
function compile() {
  const directory = fs.mkdtempSync(path.join(root, '.tmp', 'doc134-behavior-'));
  const msbuild = 'C:\\Program Files\\Microsoft Visual Studio\\18\\Enterprise\\MSBuild\\Current\\Bin\\amd64\\MSBuild.exe';
  run(msbuild, ['GestionDocumental-Docuarchi.net.vbproj', '/t:Build', '/p:Configuration=Debug', '/p:OutputPath=' + directory + path.sep, '/v:quiet', '/nologo']);
  const compiler = run('powershell.exe', ['-NoProfile', '-Command', '(Get-Command csc.exe -ErrorAction Stop).Source']).trim();
  const exe = path.join(directory, 'Doc134Tests.exe');
  const refs = ['System.dll', 'System.Core.dll', 'System.Net.Http.dll', 'System.Web.dll', 'System.Web.Services.dll', 'System.Xml.dll', path.join(directory, 'GestionDocumental-Docuarchi.net.dll'), path.join(directory, 'Newtonsoft.Json.dll')];
  run(compiler, ['/nologo', '/target:exe', '/out:' + exe, ...refs.map(x => '/reference:' + x), 'tests/ImportarServicioWebQueryDiagnosticsBehaviorTests.cs']);
  return { directory, exe };
}
module.exports = { compile, run };
if (require.main === module) test('DOC-134 ejecuta clasificador, mapper, cliente HTTP, telemetría y contrato ASMX compilados', async () => {
  const harness = compile();
  const output = run(harness.exe, [path.join(root, 'tests/Fixtures/Workflow/ImportarServicioWeb/query-diagnostics-v1/cases.json')], harness.directory);
  assert.match(output, /DOC134_BEHAVIOR_PASS assertions=\d+/);
  process.stdout.write(output);
  const stub = await require('../tools/e2e/scripts/support/doc134-sii-stub.cjs').startSiiStub({sequence:['expired','one-seal-filter-supports']});
  try {
    const loopback=await new Promise((resolve,reject)=>execFile(harness.exe,['loopback',stub.baseUrl],{cwd:harness.directory,encoding:'utf8',windowsHide:true},(error,stdout,stderr)=>error?reject(new Error(stderr)):resolve(stdout)));
    assert.match(loopback,/DOC134_LOOPBACK_PASS/);
    assert.deepEqual(stub.counts().events,[{operation:'TOKEN',code:'0000'},{operation:'QUERY',code:'9998'},{operation:'TOKEN',code:'0000'},{operation:'QUERY',code:'0000'}]);
    process.stdout.write(loopback);
  } finally {await stub.close();}
});
