param([string]$BinaryDirectory)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..\..'))
$private=Join-Path $root '.tmp\doc135-query-lab'
if(-not $BinaryDirectory){$BinaryDirectory=Join-Path $private 'readonly-bin'}
$candidate=[IO.Path]::GetFullPath($BinaryDirectory)
$temporary=Join-Path $root '.tmp'
if(-not $candidate.StartsWith($temporary+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Use a private DOC135 build'}
foreach($name in @('GestionDocumental-Docuarchi.net.dll','MySql.Data.dll','Newtonsoft.Json.dll')){if(-not(Test-Path -LiteralPath (Join-Path $candidate $name))){throw 'Private build dependency missing'}}
$fixture=Join-Path $private ('functional-iis-'+[guid]::NewGuid().ToString('N'))
$webroot=Join-Path $fixture 'www'
$bin=Join-Path $webroot 'bin'
$code=Join-Path $webroot 'App_Code'
$temp=Join-Path $fixture 'temp'
New-Item -ItemType Directory -Path $bin,$code,$temp -Force|Out-Null
foreach($name in @('GestionDocumental-Docuarchi.net.dll','MySql.Data.dll','Newtonsoft.Json.dll')){Copy-Item -LiteralPath (Join-Path $candidate $name) -Destination (Join-Path $bin $name)}
Copy-Item -LiteralPath (Join-Path $root 'webservice/GabineteQueryRead.ashx') -Destination (Join-Path $webroot 'Read.ashx')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'AcceptanceFixture.cs') -Destination (Join-Path $code 'AcceptanceFixture.cs')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'ReadOnlyFixture.global.asax') -Destination (Join-Path $webroot 'Global.asax')
[IO.File]::WriteAllText((Join-Path $webroot 'Fixture.asmx'),'<%@ WebService Language="C#" Class="ReadFixture" %>')
[IO.File]::WriteAllText((Join-Path $webroot 'Legacy.asmx'),'<%@ WebService Language="C#" Class="LegacyReadFixture" %>')
$reader=Join-Path $private 'reader.json'
[IO.File]::WriteAllText((Join-Path $webroot 'web.config'),('<configuration><appSettings><add key="Doc135LabReader" value="'+$reader+'" /><add key="Doc135LabOutput" value="'+$fixture+'" /></appSettings><system.web.extensions><scripting><webServices><jsonSerialization maxJsonLength="5242880" /></webServices></scripting></system.web.extensions><system.web><compilation targetFramework="4.8" tempDirectory="'+$temp+'"/><httpRuntime targetFramework="4.8"/><sessionState mode="InProc"/><customErrors mode="On"/></system.web></configuration>'))
$listener=New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback,0);$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$configPath=Join-Path $fixture 'applicationhost.config'
[xml]$config=Get-Content -LiteralPath 'C:\Program Files\IIS Express\config\templates\PersonalWebServer\applicationhost.config'
$sites=$config.configuration.'system.applicationHost'.sites
foreach($old in @($sites.site)){[void]$sites.RemoveChild($old)}
$site=$config.CreateElement('site');$site.SetAttribute('name','Doc135ReadOnly');$site.SetAttribute('id','135')
$application=$config.CreateElement('application');$application.SetAttribute('path','/');$application.SetAttribute('applicationPool','Clr4IntegratedAppPool')
$directory=$config.CreateElement('virtualDirectory');$directory.SetAttribute('path','/');$directory.SetAttribute('physicalPath',$webroot);[void]$application.AppendChild($directory);[void]$site.AppendChild($application)
$bindings=$config.CreateElement('bindings');$binding=$config.CreateElement('binding');$binding.SetAttribute('protocol','http');$binding.SetAttribute('bindingInformation',('127.0.0.1:'+ $port+':'));[void]$bindings.AppendChild($binding);[void]$site.AppendChild($bindings);[void]$sites.AppendChild($site);$config.Save($configPath)
$prior=$env:IIS_USER_HOME;$process=$null
try{
 $env:IIS_USER_HOME=$fixture
 $process=Start-Process -FilePath 'C:\Program Files\IIS Express\iisexpress.exe' -ArgumentList @('/config:'+$configPath,'/site:Doc135ReadOnly','/systray:false') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $fixture 'iis.stdout.log') -RedirectStandardError (Join-Path $fixture 'iis.stderr.log')
 $ready=$false
 for($attempt=0;$attempt -lt 30;$attempt++){if($process.HasExited){throw 'Owned IIS exited'};try{$socket=New-Object Net.Sockets.TcpClient;$socket.Connect('127.0.0.1',$port);$socket.Close();$ready=$true;break}catch{Start-Sleep -Milliseconds 300}}
 if(-not $ready){throw 'Owned IIS unavailable'}
 [IO.File]::WriteAllText((Join-Path $private 'functional-iis-last.json'),('{"fixture":"'+$fixture.Replace('\','\\')+'"}'))
 & node (Join-Path $PSScriptRoot 'verify-functional.cjs') ('http://127.0.0.1:'+$port) (Join-Path $fixture 'functional.json') $root
 if($LASTEXITCODE -ne 0){throw 'Readonly IIS verification failed'}
}finally{$env:IIS_USER_HOME=$prior;if($process -and -not $process.HasExited){Stop-Process -InputObject $process -Force}}
