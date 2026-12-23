<#
.SYNOPSIS
DOC-136: verificaciones nativas del bloque y regresión opcional.
.DESCRIPTION
Por defecto usa repositorios simulados y temporales privados. IsolatedSqlManifest
ejecuta además los 15 casos SQL sólo en un contenedor propio, con su marca de
propietario comprobada. No inicia sesión ni ejecuta E2E autenticada.
#>
param([switch]$IncludeRegression,[string]$IsolatedSqlManifest)
$ErrorActionPreference = 'Stop'
$repoDoc136 = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136 = @('tests/doc136-exclusion-recepcion.test.cjs','tests/doc136-recepcion-cooperante.test.cjs','tests/doc136-recuperacion-recepcion.test.cjs','tests/doc136-recuperacion-recepcion-http.test.cjs')
if ($IncludeRegression) { $testsDoc136 += 'tests/doc110-perfil-importacion-behavior.test.cjs' }
Push-Location -LiteralPath $repoDoc136
try {
    # Opt-in: sólo contenedor MySQL 5.7 propio, con marca privada comprobada.
    if ($IsolatedSqlManifest) {
        & node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $IsolatedSqlManifest
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
    & node --test @testsDoc136
    $resultDoc136 = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $resultDoc136
