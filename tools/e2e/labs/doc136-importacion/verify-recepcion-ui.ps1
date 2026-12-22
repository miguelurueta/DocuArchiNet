<#
.SYNOPSIS
DOC-136: recepción y recuperación en Chrome con XHR y datos sintéticos.
.DESCRIPTION
No inicia sesión, no conecta MySQL ni llama IIS. La ejecución secuencial
evita que el caso de tiempo de mil archivos compita con otros navegadores.
#>
param([switch]$IncludeRegression)
$ErrorActionPreference = 'Stop'
$repoDoc136 = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136 = @('tests/doc136-recuperacion.browser.test.cjs')
if ($IncludeRegression) {
    $testsDoc136 += @('tests/doc133-recuperacion-browser.test.cjs', 'tests/doc111-importacion-carpetas-client.test.cjs', 'tests/doc120-preparacion-segmentada.test.cjs', 'tests/doc120-coordinacion-browser.test.cjs', 'tests/doc120-importacion-fidelidad.test.cjs')
}
Push-Location -LiteralPath $repoDoc136
try {
    & node --test --test-concurrency=1 @testsDoc136
    $resultDoc136 = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $resultDoc136
