[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Manifest,[ValidateSet('Check','Install','Remove')][string]$Action='Check')
$ErrorActionPreference='Stop'
$lab=Get-Content -LiteralPath $Manifest -Raw|ConvertFrom-Json
$workspace=[IO.Path]::GetFullPath('D:\imagenesda\DocuachiNet\DocuArchiNet')
if($lab.runId -notmatch '^[a-f0-9]{32}$'){throw 'DOC134_LAB_ID_INVALID'}
$expected=[IO.Path]::GetFullPath((Join-Path $workspace ('.tmp\doc134-controlled-'+$lab.runId)))
if([IO.Path]::GetFullPath($lab.directory) -ne $expected -or [IO.Path]::GetFullPath($lab.application) -ne (Join-Path $expected 'app') -or [IO.Path]::GetFullPath($lab.control) -ne (Join-Path $expected 'control')){throw 'DOC134_LAB_PATH_INVALID'}
$leaf='doc134-'+$lab.runId.Substring(0,8)
if($lab.site -ne 'Default Web Site' -or $lab.applicationName -ne ('GestorIA/'+$leaf) -or $lab.pool -ne ('Doc134Lab-'+$lab.runId.Substring(0,8))){throw 'DOC134_LAB_IIS_SCOPE_INVALID'}
foreach($entry in @(@('bin\GestionDocumental-Docuarchi.net.dll',$lab.assemblySha256),@('bin\Doc134LabFixture.dll',$lab.fixtureSha256))){if((Get-FileHash -LiteralPath (Join-Path $lab.application $entry[0]) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry[1]){throw 'DOC134_LAB_BINARY_CHANGED'}}
$config=[xml](Get-Content -LiteralPath (Join-Path $lab.application 'Web.config') -Raw)
if($null -ne $config.configuration.connectionStrings -or $null -ne $config.configuration.'system.web'.membership){throw 'DOC134_LAB_SECRET_SECTION_FORBIDDEN'}
if($Action -eq 'Check'){[pscustomobject]@{Status='DOC134_LAB_CHECK_PASS';Installed=$false;CredentialsCopied=$false;MainApplicationChanged=$false}|ConvertTo-Json;exit 0}
Import-Module WebAdministration
$iisPath='IIS:\Sites\Default Web Site\GestorIA\'+$leaf
if($Action -eq 'Install'){
    if($lab.status -ne 'AUTHORIZED_CONTROLLED_LAB'){throw 'DOC134_LAB_AUTHORIZATION_REQUIRED'}
    if((Test-Path -LiteralPath $iisPath) -or (Test-Path -LiteralPath ('IIS:\AppPools\'+$lab.pool))){throw 'DOC134_LAB_ALREADY_EXISTS'}
    New-WebAppPool -Name $lab.pool|Out-Null
    try {
        Set-ItemProperty -LiteralPath ('IIS:\AppPools\'+$lab.pool) -Name managedRuntimeVersion -Value 'v4.0'
        Set-ItemProperty -LiteralPath ('IIS:\AppPools\'+$lab.pool) -Name managedPipelineMode -Value 'Integrated'
        $identity='IIS AppPool\'+$lab.pool
        & icacls.exe $lab.application /grant ($identity+':(OI)(CI)(RX)') /T /Q|Out-Null
        if($LASTEXITCODE -ne 0){throw 'DOC134_LAB_READ_ACL_FAILED'}
        & icacls.exe (Join-Path $lab.application 'Temp_Image') /grant ($identity+':(OI)(CI)(M)') /T /Q|Out-Null
        if($LASTEXITCODE -ne 0){throw 'DOC134_LAB_TEMP_ACL_FAILED'}
        & icacls.exe $lab.control /grant ($identity+':(OI)(CI)(RX)') /T /Q|Out-Null
        if($LASTEXITCODE -ne 0){throw 'DOC134_LAB_CONTROL_ACL_FAILED'}
        & icacls.exe (Join-Path $lab.control 'observations.jsonl') /grant ($identity+':(M)') /Q|Out-Null
        if($LASTEXITCODE -ne 0){throw 'DOC134_LAB_OBSERVER_ACL_FAILED'}
        New-WebApplication -Site $lab.site -Name $lab.applicationName -PhysicalPath $lab.application -ApplicationPool $lab.pool|Out-Null
        $lab.status='INSTALLED_CONTROLLED_LAB'
        $lab|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $Manifest -Encoding UTF8
        [pscustomobject]@{Status='DOC134_LAB_INSTALL_PASS';Application=$lab.applicationName;MainApplicationChanged=$false;SqlMutations=0}|ConvertTo-Json
    }catch{
        if(Test-Path -LiteralPath $iisPath){Remove-WebApplication -Site $lab.site -Name $lab.applicationName}
        if(Test-Path -LiteralPath ('IIS:\AppPools\'+$lab.pool)){Remove-WebAppPool -Name $lab.pool}
        throw 'DOC134_LAB_INSTALL_FAILED_OWN_IIS_OBJECTS_REMOVED'
    }
} else {
    if($lab.status -ne 'INSTALLED_CONTROLLED_LAB'){throw 'DOC134_LAB_INSTALLED_OWNERSHIP_REQUIRED'}
    if(Test-Path -LiteralPath $iisPath){$actual=Get-Item -LiteralPath $iisPath;if([IO.Path]::GetFullPath($actual.physicalPath) -ne [IO.Path]::GetFullPath($lab.application)){throw 'DOC134_LAB_IIS_PATH_CHANGED'};Remove-WebApplication -Site $lab.site -Name $lab.applicationName}
    if(Test-Path -LiteralPath ('IIS:\AppPools\'+$lab.pool)){if((Get-WebAppPoolState -Name $lab.pool).Value -ne 'Stopped'){Stop-WebAppPool -Name $lab.pool};Remove-WebAppPool -Name $lab.pool}
    $lab.status='REMOVED_CONTROLLED_LAB_PRESERVED_FILES';$lab|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $Manifest -Encoding UTF8
    [pscustomobject]@{Status='DOC134_LAB_REMOVE_PASS';FilesPreserved=$true;MainApplicationChanged=$false}|ConvertTo-Json
}
