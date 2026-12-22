<#
.SYNOPSIS
DOC-136: matriz local de recuperación, con SQL aislado opcional y parcial.
.DESCRIPTION
Por defecto ejecuta servicio nativo/dobles y navegador sintético. Los dos
manifiestos SQL deben pertenecer a laboratorios propios distintos. Esos casos
SQL cubren recepción/confirmación e índices; NO acreditan SQL en las siete fases
ni E2E autenticada. SkipNative permite reutilizar una regresión nativa ya aprobada.
#>
param([switch]$SkipNative,[string]$ReceptionSqlManifest,[string]$ValuesSqlManifest)
$ErrorActionPreference='Stop'
$repoDoc136=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136=@('tests/doc136-recuperacion.browser.test.cjs','tests/doc136-confirmacion.browser.test.cjs','tests/doc136-creacion.browser.test.cjs','tests/doc136-indices.browser.test.cjs','tests/doc136-retorno.browser.test.cjs','tests/doc133-recuperacion-browser.test.cjs','tests/doc133-restauracion-browser.test.cjs','tests/doc133-cierre-lote-browser.test.cjs','tests/doc133-continuidad-browser.test.cjs')
if(-not $SkipNative){$testsDoc136+='tests/doc110-perfil-importacion-behavior.test.cjs'}
Push-Location -LiteralPath $repoDoc136
try {
    if($ReceptionSqlManifest -and $ValuesSqlManifest -and [IO.Path]::GetFullPath($ReceptionSqlManifest) -eq [IO.Path]::GetFullPath($ValuesSqlManifest)){throw 'Se requieren laboratorios independientes para cada perfil SQL.'}
    if($ReceptionSqlManifest){& node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $ReceptionSqlManifest; if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}}
    if($ValuesSqlManifest){& node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $ValuesSqlManifest --values; if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}}
    & node --test --test-concurrency=1 @testsDoc136
    $resultDoc136=$LASTEXITCODE
} finally { Pop-Location }
exit $resultDoc136
