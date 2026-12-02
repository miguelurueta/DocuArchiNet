const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const vbSources = [
  'Infrastructure/Documentos/Streaming/DocumentoStreamingReferencia.vb',
  'Infrastructure/Documentos/Streaming/RangoHttpDocumento.vb',
  'Infrastructure/Documentos/Streaming/CondicionesHttpDocumento.vb',
  'Infrastructure/Documentos/Streaming/EscritorStreamingDocumento.vb',
  'Infrastructure/Documentos/Streaming/EstrategiaCargaPdf.vb',
  'Infrastructure/Documentos/Streaming/PreparadorVisualizacionPdf.vb'
].map(value => path.join(root, value));
const csSources = [
  'DocumentStreamingReferenceBehaviorTests.cs',
  'DocumentStreamingRangeBehaviorTests.cs',
  'DocumentStreamingConditionalBehaviorTests.cs',
  'DocumentStreamingWriterBehaviorTests.cs',
  'DocumentStreamingStrategyBehaviorTests.cs',
  'DocumentStreamingBehaviorTestRunner.cs'
].map(value => path.join(__dirname, value));

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options
  });
}

function compiler(name) {
  return run('powershell.exe', ['-NoProfile', '-Command', `(Get-Command ${name} -ErrorAction Stop).Source`]).trim();
}

test('DOC-102: referencia, rangos, condiciones y escritor cumplen contrato net461', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'doc102-streaming-'));
  try {
    const assembly = path.join(directory, 'DocumentStreaming.dll');
    const executable = path.join(directory, 'DocumentStreamingBehaviorTests.exe');
    run(compiler('vbc.exe'), [
      '/nologo', '/target:library', `/out:${assembly}`,
      '/reference:System.dll', '/reference:System.Core.dll', '/reference:System.Web.dll', '/reference:System.Configuration.dll',
      ...vbSources
    ]);
    run(compiler('csc.exe'), [
      '/nologo', '/target:exe', `/out:${executable}`,
      `/reference:${assembly}`, '/reference:System.dll', '/reference:System.Core.dll', '/reference:System.Web.dll',
      ...csSources
    ]);
    assert.match(run(executable, [], { cwd: directory }), /document streaming behavior tests: passed/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('DOC-102: proyecto registra cada componente streaming exactamente una vez', () => {
  const project = fs.readFileSync(path.join(root, 'GestionDocumental-Docuarchi.net.vbproj'), 'utf8');
  for (const relative of [
    'Infrastructure\\Documentos\\Streaming\\DocumentoStreamingReferencia.vb',
    'Infrastructure\\Documentos\\Streaming\\RangoHttpDocumento.vb',
    'Infrastructure\\Documentos\\Streaming\\CondicionesHttpDocumento.vb',
    'Infrastructure\\Documentos\\Streaming\\EscritorStreamingDocumento.vb',
    'Infrastructure\\Documentos\\Streaming\\EstrategiaCargaPdf.vb',
    'Infrastructure\\Documentos\\Streaming\\PreparadorVisualizacionPdf.vb'
  ]) {
    assert.equal(project.split(`Include="${relative}"`).length - 1, 1, relative);
  }
});

test('DOC132: listado y descarga reales preservan IDs y nombre técnico con título sin extensión', () => {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'doc132-consumers-'));
  try {
    const source=fs.readFileSync(path.join(root,'Gestion/ClassGaProducionDocumental.vb'),'utf8');
    const start=source.indexOf('    Function Lista_documentos_relacionados_expediente_producion(');
    assert.ok(start>=0);const end=source.indexOf('    End Function',start);assert.ok(end>start);
    // El cuerpo se toma del repo en cada ejecución; no se mantiene otra copia.
    const harness=path.join(directory,'ConsumerBoundary.vb');
    fs.writeFileSync(harness,`Imports System\nImports System.Data\nImports System.Web\nImports System.Web.UI\nImports System.Web.UI.WebControls\nImports Microsoft.VisualBasic\nPublic Class Doc132ListadoReal\n${source.slice(start,end+'    End Function'.length)}\nEnd Class\nNamespace conect\nPublic Class Dbase_Conction_Mysql_RA\nPublic Shared Data As DataTable\nPublic Shared LastSql As String\nPublic Function SELECTION_SELECT_FIELD(sql As String, ByRef output As DataSet) As String\nLastSql=sql\noutput.Tables.Add(Data.Copy())\nReturn "YES"\nEnd Function\nEnd Class\nEnd Namespace\nPublic Class ClassDaGabinete\nPublic Sub Agrega_icono_image_fownt_extension(extension As String, ByRef icon As String)\nicon="fal fa-file-pdf"\nEnd Sub\nEnd Class\nPublic Class ClassGredview\nPublic Function add_clase_acender_decender(column As String, columns As Object, direction As String, grid As GridView) As String\nReturn "YES"\nEnd Function\nEnd Class\nPartial Public Class WebFormDaDescarga\nPublic WithEvents Button_descarga As New Button\nPublic Hidden_ruta_archivo As New HiddenField\nEnd Class\n`);
    const zip=path.join(root,'packages/DotNetZip.1.9.1.8/lib/net20/Ionic.Zip.dll'),dll=path.join(directory,'ConsumerBoundary.dll'),exe=path.join(directory,'ConsumerTests.exe');
    run(compiler('vbc.exe'),['/nologo','/target:library',`/out:${dll}`,'/imports:System,System.Web,System.Web.UI,System.Web.UI.WebControls','/reference:System.dll','/reference:System.Core.dll','/reference:System.Data.dll','/reference:System.Web.dll','/reference:System.Web.Extensions.dll',`/reference:${zip}`,harness,path.join(root,'Docuarchi/WebFormDaDescarga.aspx.vb')]);
    run(compiler('csc.exe'),['/nologo','/target:exe',`/out:${exe}`,`/reference:${dll}`,'/reference:System.dll','/reference:System.Core.dll','/reference:System.Data.dll','/reference:System.Web.dll','/reference:System.Web.Extensions.dll',path.join(root,'tests/ImportacionCarpetasNombreListadoConsumerTests.cs')]);
    fs.copyFileSync(zip,path.join(directory,'Ionic.Zip.dll'));
    assert.match(run(exe,[],{cwd:directory}),/DOC132 real list binding and download handler: passed/);
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
});
