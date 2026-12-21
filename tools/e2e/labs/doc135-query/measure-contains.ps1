param(
  [Parameter(Mandatory=$true)][ValidateSet('baseline','candidate')][string]$Role,
  [Parameter(Mandatory=$true)][string]$BinaryDirectory,
  [ValidateSet('measure','oracles','references-only','plans-only','numeric-only')][string]$Mode='measure'
)
$ErrorActionPreference='Stop'
$repoPath=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..\..'))
$privatePath=Join-Path $repoPath '.tmp\doc135-query-lab'
$binaryPath=[IO.Path]::GetFullPath($BinaryDirectory)
if(-not $binaryPath.StartsWith($privatePath+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Use a private lab build under .tmp/doc135-query-lab'}
foreach($name in @('GestionDocumental-Docuarchi.net.dll','MySql.Data.dll','Newtonsoft.Json.dll')){
 if(-not(Test-Path -LiteralPath (Join-Path $binaryPath $name))){throw 'Private build dependency missing'}
}
$compiler='C:\Program Files\Microsoft Visual Studio\18\Enterprise\MSBuild\Current\Bin\Roslyn\csc.exe'
if(-not(Test-Path -LiteralPath $compiler)){throw 'A C# compiler supporting this fixture is required; configure its path locally'}
$refs=@('System.dll','System.Core.dll','System.Data.dll','System.Web.dll',(Join-Path $binaryPath 'GestionDocumental-Docuarchi.net.dll'),(Join-Path $binaryPath 'MySql.Data.dll'),(Join-Path $binaryPath 'Newtonsoft.Json.dll'))|ForEach-Object{'/r:'+$_}
$exe=Join-Path $binaryPath 'ContainsMeasurement.exe'
& $compiler /nologo /target:exe ('/out:'+$exe) @refs (Join-Path $PSScriptRoot 'ContainsMeasurement.cs')
if($LASTEXITCODE -ne 0){throw 'Fixture compilation failed'}
$argsList=@((Join-Path $privatePath 'reader.json'),$Role,(Join-Path $privatePath ('contains-'+$Role+'-'+$Mode+'.json')))
if($Mode -ne 'measure'){$argsList+=$Mode}
& $exe @argsList
if($LASTEXITCODE -ne 0){throw 'Fixture execution failed'}
# Error/timeout scenarios remain in JSON; process exit 0 is not an acceptance gate.
