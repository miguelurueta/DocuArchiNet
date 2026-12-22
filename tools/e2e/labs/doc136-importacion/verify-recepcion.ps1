<#
.SYNOPSIS
DOC-136: pruebas aisladas de contratos/recepción con archivos sintéticos.
.DESCRIPTION
No conecta MySQL ni inicia sesión real. El HTTP y las transacciones son simulados;
los handles NTFS y el servicio/validadores son reales. No acredita una E2E real.
#>
param([switch]$IncludeRegression)
$ErrorActionPreference = 'Stop'
$repoDoc136 = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136 = @('tests/doc136-exclusion-recepcion.test.cjs','tests/doc136-recepcion-cooperante.test.cjs','tests/doc136-recuperacion-recepcion.test.cjs','tests/doc136-recuperacion-recepcion-http.test.cjs')
if ($IncludeRegression) { $testsDoc136 += 'tests/doc110-perfil-importacion-behavior.test.cjs' }
Push-Location -LiteralPath $repoDoc136
try {
    & node --test @testsDoc136
    $resultDoc136 = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $resultDoc136
