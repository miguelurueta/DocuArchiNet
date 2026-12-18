$ErrorActionPreference='Stop'
$repoPath=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..\..'))
$private=Join-Path $repoPath '.tmp\doc135-query-lab'
$fixture=Join-Path $private ('iis-session-'+[guid]::NewGuid().ToString('N'))
$webroot=Join-Path $fixture 'www'
$bin=Join-Path $webroot 'bin'
$code=Join-Path $webroot 'App_Code'
New-Item -ItemType Directory -Path $bin,$code -Force|Out-Null
foreach($name in @('GestionDocumental-Docuarchi.net.dll','MySql.Data.dll','Newtonsoft.Json.dll')){Copy-Item -LiteralPath (Join-Path $private ('contains-closed-bin\'+$name)) -Destination (Join-Path $bin $name)}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'IisSessionFixture.cs') -Destination (Join-Path $code 'IisSessionFixture.cs')
[IO.File]::WriteAllText((Join-Path $webroot 'Lab.asmx'),'<%@ WebService Language="C#" Class="LabService" %>')
$reader=Join-Path $private 'reader.json'
[IO.File]::WriteAllText((Join-Path $webroot 'web.config'),('<configuration><appSettings><add key="Doc135LabReader" value="'+$reader+'" /></appSettings><system.web><compilation targetFramework="4.8"/><httpRuntime targetFramework="4.8"/><sessionState mode="InProc"/><customErrors mode="On"/></system.web></configuration>'))
$listener=New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback,0)
$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$configPath=Join-Path $fixture 'applicationhost.config'
[xml]$config=Get-Content -LiteralPath 'C:\Program Files\IIS Express\config\templates\PersonalWebServer\applicationhost.config'
$sites=$config.configuration.'system.applicationHost'.sites
foreach($old in @($sites.site)){[void]$sites.RemoveChild($old)}
$site=$config.CreateElement('site');$site.SetAttribute('name','Doc135SyntheticSession');$site.SetAttribute('id','135')
$application=$config.CreateElement('application');$application.SetAttribute('path','/');$application.SetAttribute('applicationPool','Clr4IntegratedAppPool')
$directory=$config.CreateElement('virtualDirectory');$directory.SetAttribute('path','/');$directory.SetAttribute('physicalPath',$webroot);[void]$application.AppendChild($directory);[void]$site.AppendChild($application)
$bindings=$config.CreateElement('bindings');$binding=$config.CreateElement('binding');$binding.SetAttribute('protocol','http');$binding.SetAttribute('bindingInformation',('127.0.0.1:'+ $port+':'));[void]$bindings.AppendChild($binding);[void]$site.AppendChild($bindings);[void]$sites.AppendChild($site)
$config.Save($configPath)
$priorHome=$env:IIS_USER_HOME
$process=$null
try{
 $env:IIS_USER_HOME=$fixture
 $process=Start-Process -FilePath 'C:\Program Files\IIS Express\iisexpress.exe' -ArgumentList @('/config:'+$configPath,'/site:Doc135SyntheticSession','/systray:false') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $fixture 'iis.stdout.log') -RedirectStandardError (Join-Path $fixture 'iis.stderr.log')
 $ready=$false
 for($attempt=0;$attempt -lt 30;$attempt++){
  if($process.HasExited){throw 'Dedicated IIS Express exited'}
  try{$socket=New-Object Net.Sockets.TcpClient;$socket.Connect('127.0.0.1',$port);$socket.Close();$ready=$true;break}catch{Start-Sleep -Milliseconds 300}
 }
 if(-not $ready){throw 'Dedicated IIS did not become ready'}
 & node (Join-Path $PSScriptRoot 'measure-session.cjs') ('http://127.0.0.1:'+$port) (Join-Path $fixture 'measurement.json')
 if($LASTEXITCODE -ne 0){throw 'IIS measurement failed'}
 [IO.File]::WriteAllText((Join-Path $private 'iis-session-last.json'),(' {"fixture":"'+$fixture.Replace('\','\\')+'"}'))
 'ISOLATED_IIS_MEASUREMENT_COMPLETE'
}finally{
 $env:IIS_USER_HOME=$priorHome
 if($process -and -not $process.HasExited){Stop-Process -InputObject $process -Force}
}
