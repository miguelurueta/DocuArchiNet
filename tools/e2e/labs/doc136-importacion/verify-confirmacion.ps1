<#
.SYNOPSIS
DOC-136: decisiones de confirmación con repositorio en memoria y XHR sintético.
.DESCRIPTION
No ejecuta SQL ni acredita concurrencia MySQL. No inicia sesión ni crea lotes reales.
#>
param([switch]$IncludeRegression)
$ErrorActionPreference = 'Stop'
$repoDoc136 = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136 = @('tests/doc136-confirmacion-decision.test.cjs','tests/doc136-confirmacion.browser.test.cjs')
if ($IncludeRegression) { $testsDoc136 += @('tests/doc120-segmentada-browser.test.cjs','tests/doc120-preparacion-segmentada.test.cjs','tests/doc111-importacion-carpetas-client.test.cjs','tests/doc110-perfil-importacion-behavior.test.cjs') }
Push-Location -LiteralPath $repoDoc136
try {
    & node --test --test-concurrency=1 @testsDoc136
    $resultDoc136 = $LASTEXITCODE
} finally { Pop-Location }
exit $resultDoc136
