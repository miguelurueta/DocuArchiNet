param([Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{32}$')][string]$WindowId,[ValidateSet('PREPARE','PREPARE2','INTEGRATE')][string]$Step)
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$directory=Join-Path $workspace ('.tmp/doc133-lab-'+$WindowId)
$catalog=$null;$builder=$null
try {
    $manifest=Get-Content -LiteralPath (Join-Path $directory 'laboratory.json') -Raw | ConvertFrom-Json
    if($manifest.windowId -cne $WindowId -or $manifest.runtimeRoot -cne (Join-Path $directory 'site') -or -not (Test-Path -LiteralPath (Join-Path $directory 'window.claim.json'))){throw 'DOC133_NATIVE_WINDOW_INVALID'}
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
    $scopeText=Get-Content -LiteralPath (Join-Path $directory 'native-scope.json') -Raw
    Set-Location -LiteralPath $workspace
    if($Step -in @('PREPARE','PREPARE2')) {
        $result=$type.GetMethod('PrepareDoc133Laboratory').Invoke($null,@($true,$builder.ConnectionString,$scopeText))
    } else {
        $scope=$scopeText | ConvertFrom-Json
        $repo=New-Object MySqlImportacionCarpetasRepository($builder.ConnectionString)
        $identity=New-Object ContextoImportacionCarpetas
        $identity.UsuarioRef='141';$identity.AmbitoRef='2';$identity.PuedeImportar=$true
        $context=$repo.ObtenerContextoLote($identity,$scope.LoteId)
        $result=$type.GetMethod('RunDoc133PreparedRepositoryIntegration').Invoke($null,@($true,$builder.ConnectionString,$context,$scopeText))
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
