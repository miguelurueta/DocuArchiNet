<#
.SYNOPSIS
DOC-136: matriz local y tres grupos SQL aislados de siete fases.
.DESCRIPTION
Recepción/confirmación e índices usan los repositorios reales; el tercer grupo
ejercita preparación y núcleos de persistencia con InnoDB/staging reales y vistas,
catálogo/escritor simulados. No acredita E2E autenticada ni ejecución en MySQL 5.1.
SqlOnly requiere los tres laboratorios propios distintos; SkipNative reutiliza
una regresión nativa previa y no ejecuta servicios autenticados.
#>
param([switch]$SkipNative,[switch]$SqlOnly,[string]$ReceptionSqlManifest,[string]$ValuesSqlManifest,[string]$CoreSqlManifest)
$ErrorActionPreference='Stop'
$repoDoc136=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136=@('tests/doc136-recuperacion.browser.test.cjs','tests/doc136-confirmacion.browser.test.cjs','tests/doc136-creacion.browser.test.cjs','tests/doc136-indices.browser.test.cjs','tests/doc136-retorno.browser.test.cjs','tests/doc133-recuperacion-browser.test.cjs','tests/doc133-restauracion-browser.test.cjs','tests/doc133-cierre-lote-browser.test.cjs','tests/doc133-continuidad-browser.test.cjs')
if(-not $SkipNative){$testsDoc136+='tests/doc110-perfil-importacion-behavior.test.cjs'}
Push-Location -LiteralPath $repoDoc136
try {
    $manifestsDoc136=@($ReceptionSqlManifest,$ValuesSqlManifest,$CoreSqlManifest) | Where-Object { $_ }
    if($SqlOnly -and $manifestsDoc136.Count -ne 3){throw 'SqlOnly requiere los tres manifiestos de laboratorio.'}
    $ownersDoc136=@($manifestsDoc136 | ForEach-Object { $scopeDoc136=Get-Content -LiteralPath $_ -Raw | ConvertFrom-Json; $scopeDoc136.owner })
    if(@($ownersDoc136 | Select-Object -Unique).Count -ne $ownersDoc136.Count){throw 'Se requieren laboratorios independientes para cada perfil SQL.'}
    if($ReceptionSqlManifest){& node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $ReceptionSqlManifest; if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}}
    if($ValuesSqlManifest){& node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $ValuesSqlManifest --values; if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}}
    if($CoreSqlManifest){& node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $CoreSqlManifest --matrix; if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}}
    if($SqlOnly){Write-Output 'DOC136_SQL_CASES_TOTAL=40';Write-Output 'DOC136_SQL_PHASE_GROUPS=7';$resultDoc136=0}
    else{& node --test --test-concurrency=1 @testsDoc136;$resultDoc136=$LASTEXITCODE}
} finally { Pop-Location }
exit $resultDoc136
