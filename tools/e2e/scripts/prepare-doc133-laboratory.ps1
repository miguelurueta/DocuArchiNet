param([Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{32}$')][string]$WindowId,[ValidateRange(8133,8199)][int]$Port=8133,
    [Parameter(Mandatory=$true)][string]$CandidateRoot,
    [Parameter(Mandatory=$true)][string]$CompatibleRoot,
    [Parameter(Mandatory=$true)][string]$ReaderProof,
    [ValidatePattern('^[a-f0-9]{32}$')][string]$FixtureRunId=([guid]::NewGuid().ToString('N')),
    [ValidateSet('PREPARED_RECOVERY','RESTORATION_INTEGRATION','RECOVERY_THREE_FILE_E2E')][string]$Purpose='PREPARED_RECOVERY')
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$directory=Join-Path $workspace ('.tmp/doc133-lab-'+$WindowId)
$site=Join-Path $directory 'site'
if(Test-Path -LiteralPath $directory){throw 'DOC133_LAB_ALREADY_EXISTS'}
# Validate both explicitly selected builds and all five readers before copying.
# Historical build directories are never an implicit source for a new window.
$support=Join-Path $PSScriptRoot 'support/doc133-laboratory-runtime.cjs'
$inputText=& node $support --check-preparation $CandidateRoot $CompatibleRoot $ReaderProof
if($LASTEXITCODE -ne 0){throw 'DOC133_LAB_PREPARATION_INPUTS_INVALID'}
$inputs=$inputText | ConvertFrom-Json
$CandidateRoot=[string]$inputs.candidateRoot
$CompatibleRoot=[string]$inputs.compatibleRoot
$null=New-Item -ItemType Directory -Path $site
[xml]$project=Get-Content -LiteralPath (Join-Path $workspace 'GestionDocumental-Docuarchi.net.vbproj')
$copied=0
foreach($relative in @($project.Project.ItemGroup.Content.Include | Where-Object {$_})){
    if($relative -eq '..\.editorconfig'){continue}
    if($relative -match '^(App_Data|bin|obj|\.tmp|\.git)[\\/]'){continue}
    $source=[IO.Path]::GetFullPath((Join-Path $workspace $relative))
    $target=[IO.Path]::GetFullPath((Join-Path $site $relative))
    if(-not $source.StartsWith($workspace+'\') -or -not $target.StartsWith($site+'\')){throw 'DOC133_LAB_CONTENT_OUTSIDE_WORKSPACE'}
    if(-not (Test-Path -LiteralPath $source -PathType Leaf)){continue}
    if((Get-Item -LiteralPath $source).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'DOC133_LAB_REPARSE_CONTENT'}
    $null=New-Item -ItemType Directory -Path ([IO.Path]::GetDirectoryName($target)) -Force
    Copy-Item -LiteralPath $source -Destination $target
    $copied++
}
$null=New-Item -ItemType Directory -Path (Join-Path $site 'bin'),(Join-Path $site 'App_Data') -Force
Get-ChildItem -LiteralPath (Join-Path $CandidateRoot 'bin') -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $site 'bin')
}
# Start with the compiled reader-compatible return package, before effects.
foreach($extension in @('dll','pdb')){
    Copy-Item -LiteralPath (Join-Path $CompatibleRoot ('bin/GestionDocumental-Docuarchi.net.'+$extension)) -Destination (Join-Path $site 'bin') -Force
}
if(-not (Test-Path -LiteralPath (Join-Path $site 'Web.config'))){throw 'DOC133_LAB_CONFIG_REQUIRED'}
$profile=Get-Content -LiteralPath (Join-Path $workspace 'tools/e2e/profiles/doc111-importacion-carpetas-lote.runtime.json') -Raw | ConvertFrom-Json
$profile.baseUrl='http://localhost:'+$Port+'/GestionDocumental-Docuarchi.net/'
$profile.mode='EXPEDIENTE'
$manifest=[ordered]@{version=1;issueKey='DOC-133';purpose=$Purpose;windowId=$WindowId;fixtureRunId=$FixtureRunId;runtimeRoot=$site;siteName=('DOC133Lab-'+$WindowId);poolName=('DOC133Lab-'+$WindowId);baseUrl=$profile.baseUrl;binding=('127.0.0.1:'+$Port+':localhost');actorRef='141';ambitoRef='2';maximumPlans=1;maximumLots=1;maximumExpedients=1;maximumDocuments=$(if($Purpose -ceq 'RECOVERY_THREE_FILE_E2E'){3}else{2});preserveResources=$true;contentFiles=$copied;preparedUtc=[DateTime]::UtcNow.ToString('o')}
$utf8=New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $directory 'profile.json'),($profile | ConvertTo-Json -Depth 10),$utf8)
[IO.File]::WriteAllText((Join-Path $directory 'laboratory.json'),($manifest | ConvertTo-Json -Depth 5),$utf8)
[IO.File]::WriteAllText((Join-Path $directory 'preparation-inputs.json'),($inputs | ConvertTo-Json -Depth 5),$utf8)
[pscustomobject]@{status='PREPARED_OFFLINE';windowId=$WindowId;runtimeRoot=$site;contentFiles=$copied;sql=$false;iisChanged=$false} | ConvertTo-Json -Compress
