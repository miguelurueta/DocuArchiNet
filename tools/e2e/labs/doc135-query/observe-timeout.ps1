param(
 [Parameter(Mandatory=$true)][string]$BinaryDirectory,
 [switch]$StatusOnly
)
$ErrorActionPreference='Stop'
$repoPath=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..\..'))
$private=Join-Path $repoPath '.tmp\doc135-query-lab'
$bin=[IO.Path]::GetFullPath($BinaryDirectory)
if(-not $bin.StartsWith($private+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Use a private lab build'}
$compiler='C:\Program Files\Microsoft Visual Studio\18\Enterprise\MSBuild\Current\Bin\Roslyn\csc.exe'
$refs=@('System.dll','System.Core.dll','System.Data.dll','System.Web.dll',(Join-Path $bin 'GestionDocumental-Docuarchi.net.dll'),(Join-Path $bin 'MySql.Data.dll'),(Join-Path $bin 'Newtonsoft.Json.dll'))|ForEach-Object{'/r:'+$_}
$exe=Join-Path $bin 'TimeoutSequence.exe'
& $compiler /nologo /target:exe ('/out:'+$exe) @refs (Join-Path $PSScriptRoot 'TimeoutSequence.cs')
if($LASTEXITCODE -ne 0){throw 'Diagnostic fixture compilation failed'}
$argsList=@((Join-Path $private 'reader.json'),(Join-Path $private ('timeout-observe-'+[guid]::NewGuid().ToString('N')+'.json')))
if($StatusOnly){$argsList+='status-only'}
& $exe @argsList
if($LASTEXITCODE -ne 0){throw 'Diagnostic fixture execution failed'}
