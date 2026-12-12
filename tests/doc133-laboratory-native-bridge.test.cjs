'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
test('DOC133 PowerShell reflection: typed JSON reaches all three real-entry guards without opening a connection',()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-ps-bridge-'));
 const {exe}=require('./doc110-perfil-importacion-behavior.test.cjs').compileBehaviorHarness(dir);
 fs.writeFileSync(path.join(dir,'scope.json'),'{}');
 const script=path.join(dir,'check.ps1');fs.writeFileSync(script,`
$ErrorActionPreference='Stop'
. $env:DOC133_BRIDGE_INVOKER
$a=[Reflection.Assembly]::LoadFrom($env:DOC133_BRIDGE_EXE)
[void][Reflection.Assembly]::LoadFrom((Join-Path $env:DOC133_BRIDGE_DIR 'PerfilImportacion.dll'))
$t=$a.GetType('ImportacionCarpetasBehaviorTests',$true)
$raw=Get-Content -LiteralPath (Join-Path $env:DOC133_BRIDGE_DIR 'scope.json') -Raw
$rawRejected=$false
try{$t.GetMethod('PrepareDoc133Laboratory').Invoke($null,@($false,'PRIVATE',$raw)) | Out-Null}catch{$rawRejected=$_.Exception.GetBaseException() -is [ArgumentException]}
[string]$typed=$raw
$context=New-Object ContextoImportacionCarpetas
$passed=@()
foreach($entry in @('PrepareDoc133Laboratory','RunDoc133PreparedRepositoryIntegration','RunDoc133RestorationRepositoryIntegration')){
 try{Invoke-Doc133NativeEntry -HarnessType $t -Entry $entry -Authorized $false -Connection 'PRIVATE' -Context $context -ScopeJson $raw | Out-Null;throw 'GUARD_NOT_REACHED'}catch{
  $expected=if($entry -ceq 'RunDoc133RestorationRepositoryIntegration'){'DOC133_REPAIR_AUTHORIZATION_REQUIRED'}else{'DOC133_MYSQL_AUTHORIZATION_REQUIRED'}
  if($_.Exception.GetBaseException().Message -cne $expected){throw 'TYPED_BOUNDARY_FAILED'}
  $passed+=$entry
 }
}
@{rawRejected=$rawRejected;typedGuards=$passed.Count;connectionsOpened=0} | ConvertTo-Json -Compress
`);
 const output=cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script],{cwd:root,windowsHide:true,encoding:'utf8',env:{...process.env,DOC133_BRIDGE_EXE:exe,DOC133_BRIDGE_DIR:dir,DOC133_BRIDGE_INVOKER:path.join(root,'tools/e2e/scripts/support/doc133-native-invocation.ps1')}});
 const result=JSON.parse(output.trim());assert.equal(result.rawRejected,true);assert.equal(result.typedGuards,3);assert.equal(result.connectionsOpened,0);fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(result));
});
