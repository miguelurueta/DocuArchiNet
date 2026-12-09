param([Parameter(Mandatory=$true)][ValidateSet('Inspect','Quiescence','PrepareICWork')][string]$Operation,[Parameter(Mandatory=$true)][string]$Manifest)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'doc133-main-request-control.ps1')
. (Join-Path $PSScriptRoot 'doc133-main-icwork.ps1')
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../..'))
$m=Get-Content -LiteralPath $Manifest -Raw | ConvertFrom-Json
$directory=Join-Path $workspace ('.tmp/doc133-main-deploy-'+$m.windowId)
if($m.windowId -cnotmatch '^[a-f0-9]{32}$' -or [IO.Path]::GetFullPath($Manifest) -cne (Join-Path $directory 'deployment.json') -or $m.runtimeRoot -cne $workspace -or $m.application -cne 'Default Web Site/GestionDocumental-Docuarchi.net' -or $m.poolName -cne 'DefaultAppPool'){throw 'DOC133_DEPLOY_IIS_SCOPE_CHANGED'}
$appcmd=Join-Path $env:windir 'system32/inetsrv/appcmd.exe'
function Iis([string[]]$Arguments){$value=& $appcmd @Arguments;if($LASTEXITCODE -ne 0){throw 'DOC133_DEPLOY_IIS_QUERY_FAILED'};return ($value -join "`n")}
$mapping=Iis @('list','vdir',($m.application+'/'),'/text:physicalPath')
$pool=Iis @('list','app',$m.application,'/text:applicationPool')
if([IO.Path]::GetFullPath($mapping.Trim()) -cne $workspace -or $pool.Trim() -cne 'DefaultAppPool'){throw 'DOC133_DEPLOY_IIS_MAPPING_CHANGED'}
$identity=Iis @('list','apppool','DefaultAppPool','/text:processModel.identityType')
if($identity.Trim() -cne 'ApplicationPoolIdentity'){throw 'DOC133_DEPLOY_POOL_IDENTITY_REQUIRES_REVIEW'}
function Observe-AppDomain{
 $available=$true
 try{$domains=@(Get-CimInstance -Namespace root/WebAdministration -ClassName AppDomain -ErrorAction Stop)}catch{$domains=@();$available=$false}
 $workers=if($available){-1}else{@(Get-Process -ErrorAction Stop | Where-Object {$_.ProcessName -ceq 'w3wp'}).Count}
 return Get-Doc133DomainObservation $domains $workspace $available $workers
}
$existing=$null
if($m.version -eq 2){$existing=Get-Doc133ICWorkSnapshot $workspace;Assert-Doc133ICWorkSnapshot $m.icWorkPolicy $existing}
if($Operation -ceq 'Inspect'){$domain=Observe-AppDomain;[pscustomobject]@{status='PASS';application=$m.application;pool=$pool.Trim();identityType=$identity.Trim();runtimeRoot=$workspace;appDomainObservation=$domain;icWork=$existing} | ConvertTo-Json -Depth 3 -Compress;exit}
$offline=Join-Path $workspace 'app_offline.htm'
function Own-Maintenance{if(-not (Test-Path -LiteralPath $offline) -or [IO.File]::ReadAllText($offline) -cne ('DOC133 main deployment '+$m.windowId+"`r`n")){throw 'DOC133_DEPLOY_OWN_MAINTENANCE_REQUIRED'}}
Own-Maintenance
if($Operation -ceq 'Quiescence'){
 $samples=New-Object 'System.Collections.Generic.List[int]'
 $sources=New-Object 'System.Collections.Generic.List[string]'
 for($i=0;$i -lt 60;$i++){
  Own-Maintenance
  $observation=Observe-AppDomain
  if($observation.count -eq 0){$samples.Add(0);$sources.Add($observation.source)}else{$samples.Clear();$sources.Clear()}
  if($samples.Count -eq 3){[pscustomobject]@{application=$m.application;observations=@($samples.ToArray());sources=@($sources.ToArray());ownMaintenance=$true} | ConvertTo-Json -Compress;exit}
  Start-Sleep -Milliseconds 500
 }
 throw 'DOC133_DEPLOY_QUIESCENCE_NOT_PROVEN'
}
$authorization=Get-Content -LiteralPath (Join-Path $directory 'authorization.json') -Raw | ConvertFrom-Json
if($authorization.windowId -cne $m.windowId -or $authorization.authorized -ne $true -or $authorization.allowICWorkPreparation -ne $true){throw 'DOC133_DEPLOY_ICWORK_NOT_AUTHORIZED'}
if($m.version -eq 2){
 if($authorization.icWorkMode -cne 'PRESERVE_EXISTING' -or $authorization.allowICWorkAclChange -ne $false){throw 'DOC133_DEPLOY_ICWORK_NOT_AUTHORIZED'}
 $existing=Get-Doc133ICWorkSnapshot $workspace;Assert-Doc133ICWorkSnapshot $m.icWorkPolicy $existing
 [IO.File]::WriteAllText((Join-Path $directory 'icwork-permissions.json'),($existing | ConvertTo-Json),(New-Object Text.UTF8Encoding($false)))
 $existing | ConvertTo-Json -Compress;exit
}
$icwork=Join-Path $workspace 'App_Data/ICWork'
foreach($target in @($workspace,(Join-Path $workspace 'App_Data'))){if(((Get-Item -LiteralPath $target).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'DOC133_DEPLOY_REPARSE_PATH'}}
if(Test-Path -LiteralPath $icwork){throw 'DOC133_DEPLOY_ICWORK_ALREADY_EXISTS_REVIEW'}
$null=New-Item -ItemType Directory -Path $icwork
$principal=New-Object Security.Principal.NTAccount('IIS APPPOOL','DefaultAppPool')
$sid=$principal.Translate([Security.Principal.SecurityIdentifier])
$acl=Get-Acl -LiteralPath $icwork
if(@($acl.Access | Where-Object {$_.AccessControlType -eq [Security.AccessControl.AccessControlType]::Deny}).Count){throw 'DOC133_DEPLOY_ICWORK_DENY_REQUIRES_REVIEW'}
$inherit=[Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [Security.AccessControl.InheritanceFlags]::ObjectInherit
$rule=[Security.AccessControl.FileSystemAccessRule]::new($sid,[Security.AccessControl.FileSystemRights]::Modify,$inherit,[Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Allow)
$acl.AddAccessRule($rule);Set-Acl -LiteralPath $icwork -AclObject $acl
$verified=Get-Acl -LiteralPath $icwork
$allowed=@($verified.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]) | Where-Object {$_.IdentityReference.Value -ceq $sid.Value -and $_.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and ($_.FileSystemRights -band [Security.AccessControl.FileSystemRights]::Modify) -eq [Security.AccessControl.FileSystemRights]::Modify -and ($_.InheritanceFlags -band $inherit) -eq $inherit})
if($allowed.Count -lt 1 -or @($verified.Access | Where-Object {$_.AccessControlType -eq [Security.AccessControl.AccessControlType]::Deny}).Count){throw 'DOC133_DEPLOY_ICWORK_ACL_NOT_CONFIRMED'}
$result=[ordered]@{status='ACL_ASSIGNED_VERIFIED';identity='IIS APPPOOL\DefaultAppPool';createdDirectory=$true;modifyRule=$true;noDenyRules=$true;runtimeWriteProbe=$false;retainedOnFailure=$true}
[IO.File]::WriteAllText((Join-Path $directory 'icwork-permissions.json'),($result | ConvertTo-Json),(New-Object Text.UTF8Encoding($false)))
$result | ConvertTo-Json -Compress
