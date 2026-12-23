<#
.SYNOPSIS
DOC-136: diagnóstico en staging sintético; no inicia sesión ni usa MySQL/IIS.
.DESCRIPTION
Reutiliza el compilador y las fixtures nativas del módulo. Los temporales se
crean y eliminan bajo el directorio temporal del usuario. La regresión completa
se agrega con -IncludeRegression. No es evidencia E2E real.
#>
param([switch]$IncludeRegression)
$ErrorActionPreference = 'Stop'
$repoDoc136 = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136 = @('tests/doc136-diagnostico-tecnico.test.cjs','tests/doc131-diagnostico-persistente.test.cjs','tests/doc136-exclusion-recepcion.test.cjs','tests/doc136-recepcion-cooperante.test.cjs','tests/doc136-recuperacion-recepcion-contratos.test.cjs','tests/doc136-recuperacion-recepcion.test.cjs','tests/doc136-recuperacion-recepcion-http.test.cjs')
if ($IncludeRegression) { $testsDoc136 += 'tests/doc110-perfil-importacion-behavior.test.cjs' }
Push-Location -LiteralPath $repoDoc136
try {
    & node --test @testsDoc136
    $resultDoc136 = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $resultDoc136
