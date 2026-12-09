function Get-Doc133PendingRequestCount([xml]$Document){
 if($Document.DocumentElement.Name -cne 'appcmd'){throw 'DOC133_DEPLOY_REQUEST_STATE_UNKNOWN'}
 if($Document.SelectNodes('/appcmd/*[not(self::REQUEST)]').Count -gt 0){throw 'DOC133_DEPLOY_REQUEST_STATE_UNKNOWN'}
 $count=0
 foreach($request in @($Document.SelectNodes('/appcmd/REQUEST'))){
  $requestPool=$request.GetAttribute('APPPOOL.NAME');$url=$request.GetAttribute('url');if(-not $url){$url=$request.GetAttribute('URL')}
  if($requestPool -cne 'DefaultAppPool' -or -not $url){throw 'DOC133_DEPLOY_REQUEST_STATE_UNKNOWN'}
  $requestPath=($url -replace '^[A-Z]+\s+','').Split('?')[0]
  if(-not $requestPath.StartsWith('/')){throw 'DOC133_DEPLOY_REQUEST_STATE_UNKNOWN'}
  if($requestPath -match '^/GestionDocumental-Docuarchi\.net(?:/|$)'){$count++}
 }
 return $count
}
function Get-Doc133RequestObservation([xml]$Document,[int]$ExitCode,[int]$WorkerProcessCount){
 $count=Get-Doc133PendingRequestCount $Document
 if($ExitCode -eq 0){return [pscustomobject]@{count=$count;source='IIS_APPCMD_REQUESTS'}}
 if($ExitCode -eq 1 -and $Document.DocumentElement.ChildNodes.Count -eq 0 -and $Document.DocumentElement.Attributes.Count -eq 0 -and $WorkerProcessCount -eq 0){return [pscustomobject]@{count=0;source='OS_CONFIRMED_NO_W3WP'}}
 throw 'DOC133_DEPLOY_REQUEST_STATE_UNKNOWN'
}
function Get-Doc133DomainObservation([object[]]$Domains,[string]$ExpectedRoot,[bool]$ProviderAvailable,[int]$WorkerProcessCount){
 if(-not $ProviderAvailable){if($WorkerProcessCount -eq 0){return [pscustomobject]@{count=0;source='OS_CONFIRMED_NO_W3WP'}};throw 'DOC133_DEPLOY_APPDOMAIN_STATE_UNKNOWN'}
 $count=0
 foreach($domain in $Domains){
  if(-not $domain.SiteName -or -not $domain.ApplicationPath -or -not $domain.PhysicalPath){throw 'DOC133_DEPLOY_APPDOMAIN_STATE_UNKNOWN'}
  if($domain.SiteName -ceq 'Default Web Site' -and $domain.ApplicationPath.TrimEnd('/') -ceq '/GestionDocumental-Docuarchi.net'){
   if([IO.Path]::GetFullPath($domain.PhysicalPath).TrimEnd('\') -cne $ExpectedRoot){throw 'DOC133_DEPLOY_APPDOMAIN_MAPPING_CHANGED'}
   $count++
  }
 }
 return [pscustomobject]@{count=$count;source='IIS_WMI_APPDOMAIN'}
}
