param([Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{32}$')][string]$WindowId,[ValidateSet('PREPARE','PREPARE2','INTEGRATE','RESTORE')][string]$Step)
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$directory=Join-Path $workspace ('.tmp/doc133-lab-'+$WindowId)
. (Join-Path $PSScriptRoot 'support/doc133-native-invocation.ps1')
$catalog=$null;$builder=$null
try {
    $manifest=Get-Content -LiteralPath (Join-Path $directory 'laboratory.json') -Raw | ConvertFrom-Json
    $existingRestoration=$Step -eq 'RESTORE' -and $manifest.version -eq 2 -and $manifest.purpose -ceq 'RESTORATION_EXISTING_FIXTURE'
    $runtimeOwner=if($manifest.version -eq 2){[string]$manifest.runtimeWindowId}else{$WindowId}
    if($runtimeOwner -cnotmatch '^[a-f0-9]{32}$' -or $manifest.windowId -cne $WindowId -or $manifest.runtimeRoot -cne (Join-Path $workspace ('.tmp/doc133-lab-'+$runtimeOwner+'/site')) -or -not (Test-Path -LiteralPath (Join-Path $directory 'window.claim.json'))){throw 'DOC133_NATIVE_WINDOW_INVALID'}
    $scopeFile=if($Step -eq 'RESTORE'){'native-restoration-scope.json'}else{'native-scope.json'}
    if($Step -eq 'RESTORE'){
        $authorization=Get-Content -LiteralPath (Join-Path $directory 'restoration-authorization.json') -Raw | ConvertFrom-Json
        $manifestHash=(Get-FileHash -LiteralPath (Join-Path $directory 'laboratory.json') -Algorithm SHA256).Hash.ToLowerInvariant()
        if((-not $existingRestoration -and ($manifest.purpose -cne 'RESTORATION_INTEGRATION' -or $manifest.version -ne 1)) -or $authorization.authorized -ne $true -or $authorization.windowId -cne $WindowId -or $authorization.environment -cne 'LOCAL' -or $authorization.actorRef -cne '141' -or $authorization.ambitoRef -cne '2' -or $authorization.nivelRef -cne '7' -or $authorization.scope -cne 'RESTORE_NATIVE_OWN_FIXTURE' -or $authorization.manifestSha256 -cne $manifestHash){throw 'DOC133_REPAIR_AUTHORIZATION_REQUIRED'}
    }
    [string]$scopeText=Get-Content -LiteralPath (Join-Path $directory $scopeFile) -Raw
    $scope=$scopeText | ConvertFrom-Json
    if($scope.WindowId -cne $WindowId -or $scope.RuntimeRoot -cne $manifest.runtimeRoot -or $scope.Version -ne $manifest.version){throw 'DOC133_NATIVE_SCOPE_CHANGED'}
    if($Step -eq 'RESTORE'){
        $scopeHash=(Get-FileHash -LiteralPath (Join-Path $directory $scopeFile) -Algorithm SHA256).Hash.ToLowerInvariant()
        if($authorization.scopeSha256 -cne $scopeHash -or $scope.FixtureRunId -cne $manifest.fixtureRunId){throw 'DOC133_REPAIR_SCOPE_INVALID'}
        foreach($field in @('PlanId','LoteId','RaizId','ArchivoId','IntentoId','DocumentoId','InventarioId')){
            if([string]$scope.$field -cnotmatch '^[1-9][0-9]{0,9}$'){throw 'DOC133_REPAIR_SCOPE_INVALID'}
        }
        $preflightScript=if($existingRestoration){Join-Path $PSScriptRoot 'run-doc133-existing-restoration.cjs'}else{Join-Path $PSScriptRoot '../tests/support/doc133-restoration-laboratory.cjs'}
        $preflight=& node.exe $preflightScript --check-native (Join-Path $directory 'laboratory.json') 2>$null
        if($LASTEXITCODE -ne 0){throw 'DOC133_REPAIR_CAPSULE_INVALID'}
        $checked=$preflight | ConvertFrom-Json
        if($checked.status -cne 'NATIVE_RESTORATION_PREFLIGHT_PASS' -or $checked.windowId -cne $WindowId){throw 'DOC133_REPAIR_CAPSULE_INVALID'}
    }
    if($manifest.version -eq 2 -and ($runtimeOwner -ceq $WindowId -or $scope.RuntimeWindowId -cne $runtimeOwner -or $scope.LoteId -cne $manifest.continuation.lotId -or $scope.RaizId -cne $manifest.continuation.rootId -or $scope.ArchivoId -cne $manifest.continuation.files[0])){throw 'DOC133_NATIVE_CONTINUATION_CHANGED'}
    if($Step -eq 'PREPARE2'){
        $integration=Get-Content -LiteralPath (Join-Path $directory 'native-integrate-result.json') -Raw | ConvertFrom-Json
        if($integration.status -cne 'PASS' -or $integration.windowId -cne $WindowId){throw 'DOC133_NATIVE_PREVIOUS_PHASE_REQUIRED'}
    }
    $null=New-Item -ItemType File -Path (Join-Path $directory ('native-'+$Step.ToLowerInvariant()+'.claim'))
    $harness=Get-Content -LiteralPath (Join-Path $directory 'native/harness.json') -Raw | ConvertFrom-Json
    $assembly=[Reflection.Assembly]::LoadFrom($harness.exe)
    $null=[Reflection.Assembly]::LoadFrom((Join-Path $directory 'native/PerfilImportacion.dll'))
    $type=$assembly.GetType('ImportacionCarpetasBehaviorTests',$true)
    $null=[Reflection.Assembly]::LoadFrom((Join-Path $directory 'native/MySql.Data.dll'))
    $config=[xml](Get-Content -LiteralPath (Join-Path $manifest.runtimeRoot 'Web.config') -Raw)
    $catalog=New-Object Data.Odbc.OdbcConnection
    $catalog.ConnectionString=($config.configuration.connectionStrings.add | Where-Object name -eq 'OdbcServicesGestor').connectionString
    $catalog.Open();$cmd=$catalog.CreateCommand();$cmd.CommandTimeout=10
    $cmd.CommandText="SELECT IP_SERVER_MODULO,DB_NAME_MODULO,USER_DBMS_MODULO,PASW_DBMS_MODULO FROM gestor_modulos WHERE ESTADO_MODULO=1 AND TIPO_MODULO='GESTOR DOCUMENTAL'"
    $reader=$cmd.ExecuteReader()
    try {
        if(-not $reader.Read()){throw 'DOC133_NATIVE_MODULE_REQUIRED'}
        $builder=New-Object MySql.Data.MySqlClient.MySqlConnectionStringBuilder
        $builder.Server=[string]$reader[0];$builder.Database=[string]$reader[1];$builder.UserID=[string]$reader[2];$builder.Password=[string]$reader[3]
        if($reader.Read()){throw 'DOC133_NATIVE_MODULE_AMBIGUOUS'}
    } finally {$reader.Dispose();$cmd.Dispose();$catalog.Dispose();$catalog=$null}
    $sha=[Security.Cryptography.SHA256]::Create()
    try {$target=([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($builder.Server+'|'+$builder.Database)))).Replace('-','').ToLowerInvariant()} finally {$sha.Dispose()}
    if($target -cne '24cce9f4ae03e1b92b7f0cba1e89f395e9b4434f4c108f5ee571ae9515387b91'){throw 'DOC133_NATIVE_ENVIRONMENT_CHANGED'}
    Set-Location -LiteralPath $workspace
    if($Step -in @('PREPARE','PREPARE2')) {
        $result=Invoke-Doc133NativeEntry -HarnessType $type -Entry PrepareDoc133Laboratory -Authorized $true -Connection $builder.ConnectionString -ScopeJson $scopeText
    } else {
        $scope=$scopeText | ConvertFrom-Json
        $repo=New-Object MySqlImportacionCarpetasRepository($builder.ConnectionString)
        $identity=New-Object ContextoImportacionCarpetas
        $identity.UsuarioRef='141';$identity.AmbitoRef='2';$identity.PuedeImportar=$true
        $context=$repo.ObtenerContextoLote($identity,$scope.LoteId)
        $entry=if($Step -eq 'RESTORE'){'RunDoc133RestorationRepositoryIntegration'}else{'RunDoc133PreparedRepositoryIntegration'}
        $result=Invoke-Doc133NativeEntry -HarnessType $type -Entry $entry -Authorized $true -Connection $builder.ConnectionString -Context $context -ScopeJson $scopeText
    }
    $safe=$result | ConvertTo-Json -Depth 12 -Compress
    [IO.File]::WriteAllText((Join-Path $directory ('native-'+$Step.ToLowerInvariant()+'-result.json')),$safe,(New-Object Text.UTF8Encoding($false)))
    Write-Output $safe
} catch {
    # Never serialize exception/connection text or a partially completed result.
    $cause=$_.Exception.GetBaseException()
    $safeCode=if($cause.Message -cmatch '^DOC133_[A-Z_]+$'){$cause.Message}else{'DOC133_NATIVE_FAILED'}
    $safeError=[ordered]@{status='STOPPED';step=$Step;code=$safeCode;type=$cause.GetType().Name}
    if($cause.GetType().Name -eq 'MySqlException'){$safeError.sqlErrorNumber=[int]$cause.Number}
    [IO.File]::WriteAllText((Join-Path $directory ('native-'+$Step.ToLowerInvariant()+'-error.json')),($safeError | ConvertTo-Json -Compress),(New-Object Text.UTF8Encoding($false)))
    [Console]::Error.WriteLine('DOC133_NATIVE_STOPPED_RESULT_UNCERTAIN')
    exit 2
} finally {if($catalog){$catalog.Dispose()};if($builder){$builder.Clear()};$config=$null}
