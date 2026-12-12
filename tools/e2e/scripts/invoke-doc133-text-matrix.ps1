param([Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{32}$')][string]$WindowId)
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$directory=Join-Path $workspace ('.tmp/doc133-text-matrix-'+$WindowId)
$builder=$null
try {
    $manifestPath=Join-Path $directory 'proposal.json'
    $manifest=Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
    $authorization=Get-Content -LiteralPath (Join-Path $directory 'authorization.json') -Raw | ConvertFrom-Json
    $manifestHash=(Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if($manifest.windowId -cne $WindowId -or $manifest.kind -cne 'MYSQL_TEMPORARY_TEXT_MATRIX' -or $manifest.environment -cne 'LOCAL' -or $manifest.port -ne 3306 -or $manifest.dsn -cne 'MembershipUsers' -or $manifest.targetSha256 -cne '24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91' -or -not (Test-Path -LiteralPath (Join-Path $directory 'claim.json'))){throw 'DOC133_TEXT_MANIFEST_INVALID'}
    if($authorization.authorized -ne $true -or $authorization.windowId -cne $WindowId -or $authorization.kind -cne $manifest.kind -or $authorization.environment -cne 'LOCAL' -or $authorization.targetSha256 -cne $manifest.targetSha256 -or $authorization.manifestSha256 -cne $manifestHash){throw 'DOC133_TEXT_AUTHORIZATION_REQUIRED'}
    # Reuse the complete validator even when this bridge is invoked directly.
    # This checks the fixed budget, exact source/native inventories, reparse
    # ancestors, active runtime, authorization and single-use claim before SQL.
    $preflight=& node.exe (Join-Path $PSScriptRoot 'run-doc133-text-matrix.cjs') --check-native $manifestPath 2>$null
    if($LASTEXITCODE -ne 0){throw 'DOC133_TEXT_NATIVE_PREFLIGHT_FAILED'}
    $checked=$preflight | ConvertFrom-Json
    if($checked.status -cne 'NATIVE_CHECK_PASS_NO_CONNECTION' -or $checked.windowId -cne $WindowId){throw 'DOC133_TEXT_NATIVE_PREFLIGHT_FAILED'}
    foreach($property in $manifest.sources.psobject.Properties){if((Get-FileHash -LiteralPath (Join-Path $workspace $property.Name) -Algorithm SHA256).Hash.ToLowerInvariant() -cne $property.Value){throw 'DOC133_TEXT_SOURCE_CHANGED'}}
    foreach($property in $manifest.native.psobject.Properties){if((Get-FileHash -LiteralPath (Join-Path $directory ('native/'+$property.Name)) -Algorithm SHA256).Hash.ToLowerInvariant() -cne $property.Value){throw 'DOC133_TEXT_NATIVE_CHANGED'}}
    $nativeClaim=[IO.File]::Open((Join-Path $directory 'native.claim'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    $nativeClaim.Dispose()
    . (Join-Path $PSScriptRoot 'support/doc115-readonly-failure.ps1')
    $target=Resolve-Doc115DsnTarget -Dsn $manifest.dsn -ExpectedHash $manifest.targetSha256
    $native=Join-Path $directory 'native'
    $null=[Reflection.Assembly]::LoadFrom((Join-Path $native 'MySql.Data.dll'))
    $null=[Reflection.Assembly]::LoadFrom((Join-Path $native 'Newtonsoft.Json.dll'))
    $null=[Reflection.Assembly]::LoadFrom((Join-Path $native 'PerfilImportacion.dll'))
    $assembly=[Reflection.Assembly]::LoadFrom((Join-Path $native 'PerfilImportacionTests.exe'))
    $builder=New-Object MySql.Data.MySqlClient.MySqlConnectionStringBuilder
    $builder.Server=[string]$target.server;$builder.Database=[string]$target.database;$builder.Port=3306
    $builder.UserID=[Environment]::GetEnvironmentVariable('DOC133_TEXT_SQL_USER');$builder.Password=[Environment]::GetEnvironmentVariable('DOC133_TEXT_SQL_PASSWORD')
    if([string]::IsNullOrWhiteSpace($builder.UserID) -or [string]::IsNullOrWhiteSpace($builder.Password)){throw 'DOC133_TEXT_PRIVATE_INPUT_REQUIRED'}
    $scope=@{Version=1;WindowId=$WindowId;TargetSha256=$manifest.targetSha256;TemporaryTablesOnly=$true;PreserveBusinessResources=$true} | ConvertTo-Json -Compress
    Set-Location -LiteralPath $workspace
    $result=$assembly.GetType('ImportacionCarpetasBehaviorTests',$true).GetMethod('RunDoc133RestorationTextMatrix').Invoke($null,@($true,[string]$builder.ConnectionString,[string]$scope))
    [Console]::Out.WriteLine(($result | ConvertTo-Json -Depth 8 -Compress))
} catch {
    $cause=$_.Exception.GetBaseException()
    $code=if($cause.Message -cmatch '^DOC133_TEXT_[A-Z0-9_]+$'){$cause.Message}else{'DOC133_TEXT_NATIVE_STOPPED'}
    $safe=[ordered]@{status='STOPPED';windowId=$WindowId;code=$code}
    if($cause.GetType().Name -eq 'Doc133TextMatrixFailure'){
        foreach($key in @('phase','charset','field','commands','transactions','registeredTemporaryTables','roundTrips','staleCasRejected','rollbackPoints','preflightRejectedWithoutUpdate','businessTableWrites','http','applicationSessions','writerCalls','sqlErrorNumber')){
            if($cause.Diagnostics.ContainsKey($key)){$safe[$key]=$cause.Diagnostics[$key]}
        }
    }
    if($cause.GetType().Name -eq 'MySqlException'){$safe.sqlErrorNumber=[int]$cause.Number}
    [IO.File]::WriteAllText((Join-Path $directory 'native-error.json'),($safe | ConvertTo-Json -Compress),(New-Object Text.UTF8Encoding($false)))
    [Console]::Error.WriteLine('DOC133_TEXT_NATIVE_STOPPED')
    exit 2
} finally {
    if($builder){$builder.Clear()}
    [Environment]::SetEnvironmentVariable('DOC133_TEXT_SQL_USER',$null)
    [Environment]::SetEnvironmentVariable('DOC133_TEXT_SQL_PASSWORD',$null)
}
