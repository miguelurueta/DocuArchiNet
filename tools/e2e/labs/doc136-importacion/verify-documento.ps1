<#
.SYNOPSIS
DOC-136: recuperación V2 y regresión de preparado/restauración.
.DESCRIPTION
Usa servicios reales con dobles de SQL, temporales y navegador sintético.
No conecta bases reales, no invoca el escritor compartido ni autentica usuarios.
#>
param([switch]$IncludeRegression)
$ErrorActionPreference='Stop'
$repoDoc136=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$testsDoc136=@('tests/doc136-retorno.test.cjs','tests/doc136-retorno.browser.test.cjs','tests/doc133-recuperacion-browser.test.cjs','tests/doc133-restauracion-browser.test.cjs')
if($IncludeRegression){$testsDoc136+='tests/doc110-perfil-importacion-behavior.test.cjs'}
Push-Location -LiteralPath $repoDoc136
try { & node --test --test-concurrency=1 @testsDoc136; $resultDoc136=$LASTEXITCODE } finally { Pop-Location }
exit $resultDoc136
