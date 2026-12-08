param([Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{32}$')][string]$WindowId)
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../..'))
$directory=Join-Path $workspace ('.tmp/doc133-lab-'+$WindowId)
$m=Get-Content -LiteralPath (Join-Path $directory 'laboratory.json') -Raw | ConvertFrom-Json
$name='DOC133Lab-'+$WindowId
$port=([uri]$m.baseUrl).Port
if($port -lt 8133 -or $port -gt 8199 -or $m.windowId -cne $WindowId -or $m.siteName -cne $name -or $m.poolName -cne $name -or $m.runtimeRoot -cne (Join-Path $directory 'site') -or $m.binding -cne ('127.0.0.1:'+$port+':localhost') -or $m.baseUrl -cne ('http://localhost:'+$port+'/GestionDocumental-Docuarchi.net/')){throw 'DOC133_LAB_SCOPE_CHANGED'}
$appcmd=Join-Path $env:windir 'system32/inetsrv/appcmd.exe'
function Run-Iis([string[]]$Arguments){$output=& $appcmd @Arguments;if($LASTEXITCODE -ne 0){throw 'DOC133_LAB_IIS_COMMAND_FAILED'};return $output}
$existing=Run-Iis @('list','site','/text:name')
if($existing -contains $name){throw 'DOC133_LAB_SITE_ALREADY_EXISTS'}
$bindings=Run-Iis @('list','site','/text:bindings')
if($bindings -match (':'+$port+':')){throw 'DOC133_LAB_BINDING_ALREADY_USED'}
$null=New-Item -ItemType Directory -Path (Join-Path $directory 'landing')
$null=Run-Iis @('add','apppool',('/name:'+$name),'/managedRuntimeVersion:v4.0','/managedPipelineMode:Integrated')
$null=Run-Iis @('set','apppool',$name,'/enable32BitAppOnWin64:false','/processModel.identityType:ApplicationPoolIdentity')
$null=Run-Iis @('add','site',('/name:'+$name),('/bindings:http/'+$m.binding+',http/[::1]:'+$port+':localhost'),('/physicalPath:'+(Join-Path $directory 'landing')),'/serverAutoStart:false')
$null=Run-Iis @('set','app',($name+'/'),('/applicationPool:'+$name))
$null=Run-Iis @('add','app',('/site.name:'+$name),'/path:/GestionDocumental-Docuarchi.net',('/physicalPath:'+$m.runtimeRoot),('/applicationPool:'+$name))
& icacls.exe $m.runtimeRoot /grant ('IIS AppPool\'+$name+':(OI)(CI)(RX)') /Q | Out-Null
if($LASTEXITCODE -ne 0){throw 'DOC133_LAB_ACL_FAILED'}
& icacls.exe (Join-Path $m.runtimeRoot 'App_Data') /grant ('IIS AppPool\'+$name+':(OI)(CI)(M)') /Q | Out-Null
if($LASTEXITCODE -ne 0){throw 'DOC133_LAB_STAGING_ACL_FAILED'}
$null=Run-Iis @('start','site',$name)
$result=[ordered]@{status='INSTALLED_COMPATIBLE_BASELINE';windowId=$WindowId;siteName=$name;poolName=$name;baseUrl=$m.baseUrl;mainPoolChanged=$false;sql=$false;startedUtc=[DateTime]::UtcNow.ToString('o')}
[IO.File]::WriteAllText((Join-Path $directory 'installation.json'),($result | ConvertTo-Json), (New-Object Text.UTF8Encoding($false)))
$result | ConvertTo-Json -Compress
