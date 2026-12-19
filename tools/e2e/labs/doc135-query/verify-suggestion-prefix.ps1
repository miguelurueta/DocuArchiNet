param([string]$BinaryDirectory)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
if(-not $BinaryDirectory){$pointer=Get-Content (Join-Path $root '.tmp\doc135-implementation\latest-evidence.json') -Raw|ConvertFrom-Json;$BinaryDirectory=Split-Path (Join-Path $root $pointer.evidence)}
$binaryPath=(Resolve-Path -LiteralPath $BinaryDirectory).Path
if(-not $binaryPath.StartsWith((Join-Path $root '.tmp\'),[StringComparison]::OrdinalIgnoreCase)){throw 'PREFIX_PRIVATE_BUILD_REQUIRED'}
$labels=docker inspect --format '{{json .Config.Labels}}' doc135-query-lab-mysql-1
if($LASTEXITCODE -ne 0 -or ($labels|ConvertFrom-Json).'com.docuarchi.lab' -ne 'doc135'){throw 'PREFIX_LAB_REQUIRED'}
$privatePath=Join-Path $root '.tmp\doc135-query-lab'
$reader=Join-Path $privatePath 'reader.json'
$config=Get-Content -LiteralPath $reader -Raw|ConvertFrom-Json
if($config.host -ne '127.0.0.1' -or $config.port -ne 33135 -or $config.database -ne 'doc135_lab' -or $config.user -ne 'doc135_reader'){throw 'PREFIX_READER_REQUIRED'}
$source=Join-Path $PSScriptRoot 'SuggestionPrefixMeasurement.cs'
$exe=Join-Path $binaryPath ('SuggestionPrefix-'+[guid]::NewGuid().ToString('N')+'.exe')
$csc=(Get-Command csc.exe -ErrorAction Stop).Source
& $csc /nologo /target:exe ('/out:'+$exe) /reference:System.dll /reference:System.Core.dll /reference:System.Data.dll /reference:System.Web.dll ('/reference:'+(Join-Path $binaryPath 'GestionDocumental-Docuarchi.net.dll')) ('/reference:'+(Join-Path $binaryPath 'MySql.Data.dll')) ('/reference:'+(Join-Path $binaryPath 'Newtonsoft.Json.dll')) $source
if($LASTEXITCODE -ne 0){throw 'PREFIX_COMPILE_FAILED'}
$output=Join-Path $privatePath ('suggestion-prefix-'+[guid]::NewGuid().ToString('N')+'.json')
& $exe $reader $output
if($LASTEXITCODE -ne 0){throw 'PREFIX_MEASUREMENT_FAILED'}
$proof=Get-Content -LiteralPath $output -Raw|ConvertFrom-Json
if($proof.status -ne 'PASS' -or $proof.oracles -ne 216 -or $proof.samples.Count -ne 24){throw 'PREFIX_PROOF_INCOMPLETE'}
$hash=(Get-FileHash -LiteralPath (Join-Path $binaryPath 'GestionDocumental-Docuarchi.net.dll') -Algorithm SHA256).Hash
if($proof.assemblySha256 -ne $hash){throw 'PREFIX_ASSEMBLY_MISMATCH'}
$manifest=[ordered]@{status='PASS';evidence=$output;evidenceSha256=(Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash;assemblySha256=$hash;sourceSha256=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash;runnerSha256=(Get-FileHash -LiteralPath $PSCommandPath -Algorithm SHA256).Hash;oracles=$proof.oracles;samples=$proof.samples.Count}
$manifest|ConvertTo-Json|Set-Content (Join-Path $privatePath 'suggestion-prefix-latest.json') -Encoding UTF8
