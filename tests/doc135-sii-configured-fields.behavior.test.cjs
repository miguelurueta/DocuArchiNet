'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {run}=require('./importar-servicio-web-query-diagnostics.behavior.test.cjs');
const root=path.resolve(__dirname,'..');
function runConfiguredFields(directory=process.env.DOC135_SII_TEST_BIN){
  if(!directory){
    directory=fs.mkdtempSync(path.join(root,'.tmp','doc135-sii-behavior-'));
    run('C:/Program Files/Microsoft Visual Studio/18/Enterprise/MSBuild/Current/Bin/amd64/MSBuild.exe',['GestionDocumental-Docuarchi.net.vbproj','/t:Build','/p:Configuration=Debug','/p:OutputPath='+directory+path.sep,'/v:quiet','/nologo']);
  }
  const exe=path.join(directory,'Doc135SiiTests.exe');
  const refs=['System.dll','System.Core.dll','System.Data.dll','System.Net.Http.dll','System.Web.dll','System.Web.Services.dll',...['GestionDocumental-Docuarchi.net.dll','Newtonsoft.Json.dll','MySql.Data.dll'].map(x=>path.join(directory,x))];
  run('C:/Program Files/Microsoft Visual Studio/18/Enterprise/MSBuild/Current/bin/Roslyn/csc.exe',['/nologo','/target:exe','/out:'+exe,...refs.map(x=>'/reference:'+x),path.join(__dirname,'ImportarServicioWebConfiguredFieldsBehaviorTests.cs'),path.join(__dirname,'ImportarServicioWebDiagnosticBehaviorTests.cs')]);
  const output=run(exe,[],directory);assert.match(output,/DOC135_SII_BEHAVIOR_PASS assertions=\d+/);return output;
}
module.exports={runConfiguredFields};
if(require.main===module)test('DOC135 criterios configurados y errores contra componentes VB compilados',()=>{process.stdout.write(runConfiguredFields());});
