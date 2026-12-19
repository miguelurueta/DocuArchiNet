param([string]$BinaryDirectory)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$privatePath=Join-Path $root '.tmp\doc135-query-lab'
if(-not $BinaryDirectory){$pointer=Get-Content (Join-Path $root '.tmp\doc135-implementation\latest-evidence.json') -Raw|ConvertFrom-Json;$BinaryDirectory=Split-Path (Join-Path $root $pointer.evidence)}
$binaryPath=(Resolve-Path -LiteralPath $BinaryDirectory).Path
if(-not $binaryPath.StartsWith((Join-Path $root '.tmp\'),[StringComparison]::OrdinalIgnoreCase)){throw 'DIAGNOSTIC_PRIVATE_BUILD_REQUIRED'}
$labelJson=docker inspect --format '{{json .Config.Labels}}' doc135-query-lab-mysql-1
if($LASTEXITCODE -ne 0){throw 'DIAGNOSTIC_LAB_REQUIRED'}
$labels=$labelJson|ConvertFrom-Json
if($labels.'com.docuarchi.lab' -ne 'doc135'){throw 'DIAGNOSTIC_LAB_REQUIRED'}
$reader=Join-Path $privatePath 'reader.json'
$config=Get-Content -LiteralPath $reader -Raw|ConvertFrom-Json
if($config.host -ne '127.0.0.1' -or $config.port -ne 33135 -or $config.database -ne 'doc135_lab'){throw 'DIAGNOSTIC_LAB_SCOPE'}
$source=Join-Path $PSScriptRoot 'DiagnosticProviderTests.cs'
$exe=Join-Path $binaryPath ('GabDiagnosticProvider-'+[guid]::NewGuid().ToString('N')+'.exe')
$csc=(Get-Command csc.exe -ErrorAction Stop).Source
& $csc /nologo /target:exe ('/out:'+$exe) /reference:System.dll /reference:System.Core.dll /reference:System.Data.dll /reference:System.Web.dll ('/reference:'+(Join-Path $binaryPath 'GestionDocumental-Docuarchi.net.dll')) ('/reference:'+(Join-Path $binaryPath 'MySql.Data.dll')) ('/reference:'+(Join-Path $binaryPath 'Newtonsoft.Json.dll')) $source
if($LASTEXITCODE -ne 0){throw 'DIAGNOSTIC_FIXTURE_COMPILE_FAILED'}
$output=Join-Path $privatePath ('gab-diagnostic-provider-'+[guid]::NewGuid().ToString('N')+'.json')
& $exe $reader $output
if($LASTEXITCODE -ne 0){throw 'DIAGNOSTIC_FIXTURE_FAILED'}
$result=Get-Content -LiteralPath $output -Raw|ConvertFrom-Json
if($result.status -ne 'PASS' -or $result.connections -ne $result.disposed){throw 'DIAGNOSTIC_PROOF_FAILED'}
& node (Join-Path $PSScriptRoot 'validate-diagnostics.cjs') $output
if($LASTEXITCODE -ne 0){throw 'DIAGNOSTIC_COVERAGE_FAILED'}
$manifest=[ordered]@{status='PASS';evidence=$output;sourceSha256=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash;runnerSha256=(Get-FileHash -LiteralPath $PSCommandPath -Algorithm SHA256).Hash;assemblySha256=(Get-FileHash -LiteralPath (Join-Path $binaryPath 'GestionDocumental-Docuarchi.net.dll') -Algorithm SHA256).Hash;providerSha256=(Get-FileHash -LiteralPath (Join-Path $binaryPath 'MySql.Data.dll') -Algorithm SHA256).Hash;evidenceSha256=(Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash;assertions=$result.assertions;cases=$result.cases.Count}
$manifest|ConvertTo-Json -Depth 4|Set-Content (Join-Path $privatePath 'gab-diagnostic-provider-latest.json') -Encoding UTF8
