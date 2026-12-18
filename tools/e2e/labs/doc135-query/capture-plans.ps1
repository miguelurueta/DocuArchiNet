param(
  [Parameter(Mandatory=$true)][ValidateSet('baseline','candidate')][string]$Role,
  [Parameter(Mandatory=$true)][string]$BinaryDirectory
)
$ErrorActionPreference='Stop'
$repoPath=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..\..'))
$privatePath=Join-Path $repoPath '.tmp\doc135-query-lab'
$binaryPath=[IO.Path]::GetFullPath($BinaryDirectory)
if(-not $binaryPath.StartsWith($privatePath+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Use a dedicated lab build directory under .tmp/doc135-query-lab'}
foreach($name in @('GestionDocumental-Docuarchi.net.dll','MySql.Data.dll','Newtonsoft.Json.dll')){
  if(-not(Test-Path -LiteralPath (Join-Path $binaryPath $name))){throw 'Required private build dependency missing'}
}
$compiler='C:\Program Files\Microsoft Visual Studio\18\Enterprise\MSBuild\Current\Bin\Roslyn\csc.exe'
if(-not(Test-Path -LiteralPath $compiler)){$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'}
$refs=@('System.dll','System.Core.dll','System.Data.dll','System.Web.dll',(Join-Path $binaryPath 'GestionDocumental-Docuarchi.net.dll'),(Join-Path $binaryPath 'MySql.Data.dll'),(Join-Path $binaryPath 'Newtonsoft.Json.dll')) | ForEach-Object {'/r:'+$_}
$exe=Join-Path $binaryPath 'DumpQueryPlans.exe'
& $compiler /nologo /target:exe ('/out:'+$exe) @refs (Join-Path $PSScriptRoot 'DumpQueryPlans.cs')
if($LASTEXITCODE -ne 0){throw 'Query plan fixture compilation failed'}
& $exe (Join-Path $privatePath 'reader.json') $Role (Join-Path $privatePath ($Role+'-plans.json'))
if($LASTEXITCODE -ne 0){throw 'Query plan fixture capture failed'}
