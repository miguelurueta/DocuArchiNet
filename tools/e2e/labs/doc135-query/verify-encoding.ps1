param([string]$BinaryDirectory,[string]$OutputRoot)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
if(-not $BinaryDirectory){$pointer=Get-Content (Join-Path $root '.tmp\doc135-implementation\latest-evidence.json') -Raw|ConvertFrom-Json;$BinaryDirectory=Split-Path (Join-Path $root $pointer.evidence)}
$binary=(Resolve-Path -LiteralPath $BinaryDirectory).Path
if(-not $binary.StartsWith((Join-Path $root '.tmp\'),[StringComparison]::OrdinalIgnoreCase)){throw 'ENCODING_PRIVATE_BUILD_REQUIRED'}
if(-not $OutputRoot){$OutputRoot=Join-Path $root ('.tmp\doc135-encoding-'+[guid]::NewGuid().ToString('N'))}
$fixture=[IO.Path]::GetFullPath($OutputRoot)
if(-not $fixture.StartsWith((Join-Path $root '.tmp\doc135-encoding-'),[StringComparison]::OrdinalIgnoreCase) -or (Test-Path -LiteralPath $fixture)){throw 'ENCODING_NEW_PRIVATE_OUTPUT_REQUIRED'}
$siteRoot=Join-Path $fixture 'site';$bin=Join-Path $siteRoot 'bin';$temp=Join-Path $fixture 'temp'
New-Item -ItemType Directory -Path $bin,$temp -Force|Out-Null
Get-ChildItem -LiteralPath $binary -Filter '*.dll'|Copy-Item -Destination $bin
$source=Join-Path $root 'Docuarchi\WebFormDaPrincipal.aspx'
$bytes=[IO.File]::ReadAllBytes($source)
$text=[Text.Encoding]::UTF8.GetString($bytes).TrimStart([char]0xfeff)
$original=$text.Replace(' ResponseEncoding="utf-8"','')
[IO.File]::WriteAllText((Join-Path $siteRoot 'baseline.aspx'),$original,(New-Object Text.UTF8Encoding($false)))
$headerOnly=$original.Replace('<%@ Page ','<%@ Page ResponseEncoding="utf-8" ')
[IO.File]::WriteAllText((Join-Path $siteRoot 'header-only.aspx'),$headerOnly,(New-Object Text.UTF8Encoding($false)))
[IO.File]::WriteAllBytes((Join-Path $siteRoot 'candidate.aspx'),$bytes)
# Only this isolated host models inherited ANSI. Product Web.config is never copied or edited.
[IO.File]::WriteAllText((Join-Path $siteRoot 'web.config'),('<configuration><system.web><compilation targetFramework="4.8" tempDirectory="'+$temp+'"/><httpRuntime targetFramework="4.8"/><globalization fileEncoding="windows-1252" responseEncoding="windows-1252"/><customErrors mode="Off"/></system.web></configuration>'))
$listener=New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback,0);$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$configPath=Join-Path $fixture 'applicationhost.config'
[xml]$config=Get-Content -LiteralPath 'C:\Program Files\IIS Express\config\templates\PersonalWebServer\applicationhost.config'
$sites=$config.configuration.'system.applicationHost'.sites
foreach($old in @($sites.site)){[void]$sites.RemoveChild($old)}
$site=$config.CreateElement('site');$site.SetAttribute('name','Doc135Encoding');$site.SetAttribute('id','135')
$app=$config.CreateElement('application');$app.SetAttribute('path','/');$app.SetAttribute('applicationPool','Clr4IntegratedAppPool')
$directory=$config.CreateElement('virtualDirectory');$directory.SetAttribute('path','/');$directory.SetAttribute('physicalPath',$siteRoot)
[void]$app.AppendChild($directory);[void]$site.AppendChild($app)
$bindings=$config.CreateElement('bindings');$binding=$config.CreateElement('binding');$binding.SetAttribute('protocol','http');$binding.SetAttribute('bindingInformation',('127.0.0.1:'+$port+':'))
[void]$bindings.AppendChild($binding);[void]$site.AppendChild($bindings);[void]$sites.AppendChild($site);$config.Save($configPath)
$prior=$env:IIS_USER_HOME;$process=$null
try{
 $env:IIS_USER_HOME=$fixture
 $process=Start-Process -FilePath 'C:\Program Files\IIS Express\iisexpress.exe' -ArgumentList @('/config:'+$configPath,'/site:Doc135Encoding','/systray:false') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $fixture 'iis.stdout.log') -RedirectStandardError (Join-Path $fixture 'iis.stderr.log')
 $ready=$false
 for($attempt=0;$attempt -lt 30;$attempt++){if($process.HasExited){throw 'ENCODING_OWNED_IIS_EXITED'};try{$socket=New-Object Net.Sockets.TcpClient;$socket.Connect('127.0.0.1',$port);$socket.Close();$ready=$true;break}catch{Start-Sleep -Milliseconds 250}}
 if(-not $ready){throw 'ENCODING_OWNED_IIS_UNAVAILABLE'}
 & node (Join-Path $PSScriptRoot 'verify-encoding.cjs') ('http://127.0.0.1:'+$port) $fixture $root
 if($LASTEXITCODE -ne 0){throw 'ENCODING_HTTP_VERIFICATION_FAILED'}
 Copy-Item -LiteralPath (Join-Path $fixture 'result.json') -Destination (Join-Path $root '.tmp\doc135-encoding-latest.json')
}finally{$env:IIS_USER_HOME=$prior;if($process -and -not $process.HasExited){Stop-Process -InputObject $process -Force}}
