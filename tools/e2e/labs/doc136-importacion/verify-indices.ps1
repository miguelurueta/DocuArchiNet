param([string]$IsolatedSqlManifest,[switch]$IncludeRegression)
$ErrorActionPreference='Stop'
$repoDoc136=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
Push-Location -LiteralPath $repoDoc136
try {
    if($IsolatedSqlManifest){& node (Join-Path $PSScriptRoot 'run-isolated-sql.cjs') --manifest $IsolatedSqlManifest --values;if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}}
    $testsDoc136=@('tests/doc136-valores.test.cjs','tests/doc136-indices.browser.test.cjs')
    if($IncludeRegression){$testsDoc136+='tests/doc110-perfil-importacion-behavior.test.cjs'}
    & node --test --test-concurrency=1 @testsDoc136
    $resultDoc136=$LASTEXITCODE
}finally{Pop-Location}
exit $resultDoc136
