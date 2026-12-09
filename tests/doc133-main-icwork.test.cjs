'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function run(script){
 const dir=fs.mkdtempSync(path.join(root,'.tmp/doc133-icwork-test-')),file=path.join(dir,'test.ps1');
 fs.writeFileSync(file,`$ErrorActionPreference='Stop'\n. '${path.join(root,'tools/e2e/scripts/support/doc133-main-icwork.ps1').replaceAll("'","''")}'\n$testRoot=$PSScriptRoot\n${script}`);
 return cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',file],{windowsHide:true,encoding:'utf8',timeout:20000}).trim();
}
test('DOC133 ICWork rejects changes to native identity, owner/DACL proof or pool principal and refuses mutation claims',()=>{
 const result=run(`
 $snapshot=[pscustomobject]@{status='EXISTING_VERIFIED';volume='00000001';fileIndex='0000000000000002';creationTime='0000000000000003';sddlSha256=('a'*64);principalSid='S-1-5-82-1';modifyRule=$true;noDenyRules=$true;createdDirectory=$false;aclChanged=$false}
 $expected=[pscustomobject]@{mode='PRESERVE_EXISTING';snapshot=$snapshot}
 Assert-Doc133ICWorkSnapshot $expected $snapshot
 $rejected=0
 foreach($key in @('volume','fileIndex','creationTime','sddlSha256','principalSid','status','modifyRule','noDenyRules','createdDirectory','aclChanged')){
  $copy=$snapshot | Select-Object *
  if($key -in @('modifyRule','noDenyRules')){$copy.$key=$false}elseif($key -in @('createdDirectory','aclChanged')){$copy.$key=$true}else{$copy.$key='changed'}
  try{Assert-Doc133ICWorkSnapshot $expected $copy;throw 'EXPECTED_REJECTION'}catch{if($_.Exception.Message -notmatch '^DOC133_DEPLOY_ICWORK_'){throw};$rejected++}
 }
 [pscustomobject]@{rejected=$rejected} | ConvertTo-Json -Compress`);
 assert.equal(JSON.parse(result).rejected,10);
});
test('DOC133 ICWork reads actual NTFS identity/ACL without writing contents and detects directory substitution and ACL drift',()=>{
 const result=run(`
 $target=Join-Path $testRoot 'App_Data/ICWork';$null=New-Item -ItemType Directory -Path $target -Force
 $sid=(New-Object Security.Principal.NTAccount('IIS APPPOOL','DefaultAppPool')).Translate([Security.Principal.SecurityIdentifier])
 $acl=Get-Acl -LiteralPath $target
 $inherit=[Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [Security.AccessControl.InheritanceFlags]::ObjectInherit
 $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,[Security.AccessControl.FileSystemRights]::Modify,$inherit,[Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Allow));Set-Acl -LiteralPath $target -AclObject $acl
 [IO.File]::WriteAllText((Join-Path $target 'preserved.txt'),'unchanged')
 $before=Get-Doc133ICWorkSnapshot $testRoot;$expected=[pscustomobject]@{mode='PRESERVE_EXISTING';snapshot=$before}
 $sddl=(Get-Acl -LiteralPath $target).Sddl
 Assert-Doc133ICWorkSnapshot $expected (Get-Doc133ICWorkSnapshot $testRoot)
 if((Get-Acl -LiteralPath $target).Sddl -cne $sddl -or [IO.File]::ReadAllText((Join-Path $target 'preserved.txt')) -cne 'unchanged'){throw 'READ_MUTATED_STATE'}
 $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,[Security.AccessControl.FileSystemRights]::FullControl,[Security.AccessControl.AccessControlType]::Allow));Set-Acl -LiteralPath $target -AclObject $acl
 try{Assert-Doc133ICWorkSnapshot $expected (Get-Doc133ICWorkSnapshot $testRoot);throw 'EXPECTED_ACL_REJECTION'}catch{if($_.Exception.Message -cne 'DOC133_DEPLOY_ICWORK_CHANGED'){throw}}
 $parent=[IO.Path]::GetFullPath($testRoot)+[IO.Path]::DirectorySeparatorChar
 $moved=Join-Path $testRoot 'preserved-original'
 if(-not ([IO.Path]::GetFullPath($target)).StartsWith($parent) -or -not ([IO.Path]::GetFullPath($moved)).StartsWith($parent)){throw 'TEST_PATH_OUTSIDE_WORKSPACE'}
 Move-Item -LiteralPath $target -Destination $moved
 $null=New-Item -ItemType Directory -Path $target;Set-Acl -LiteralPath $target -AclObject (Get-Acl -LiteralPath $moved)
 $after=Get-Doc133ICWorkSnapshot $testRoot
 if($after.fileIndex -ceq $before.fileIndex){throw 'IDENTITY_NOT_DISTINCT'}
 try{Assert-Doc133ICWorkSnapshot $expected $after;throw 'EXPECTED_IDENTITY_REJECTION'}catch{if($_.Exception.Message -cne 'DOC133_DEPLOY_ICWORK_CHANGED'){throw}}
 [pscustomobject]@{nativeIdentity=$true;readOnly=$true;aclDriftRejected=$true;substitutionRejected=$true;originalPreserved=([IO.File]::ReadAllText((Join-Path $moved 'preserved.txt')) -ceq 'unchanged')} | ConvertTo-Json -Compress`);
 assert.deepEqual(JSON.parse(result),{nativeIdentity:true,readOnly:true,aclDriftRejected:true,substitutionRejected:true,originalPreserved:true});
});
test('DOC133 ICWork denies missing pool Modify, any Deny rule and a junction',()=>{
 const result=run(`
 $target=Join-Path $testRoot 'App_Data/ICWork';$null=New-Item -ItemType Directory -Path $target -Force
 $sid=(New-Object Security.Principal.NTAccount('IIS APPPOOL','DefaultAppPool')).Translate([Security.Principal.SecurityIdentifier])
 $acl=Get-Acl -LiteralPath $target;$acl.SetAccessRuleProtection($true,$true);$acl.PurgeAccessRules($sid);Set-Acl -LiteralPath $target -AclObject $acl
 try{Get-Doc133ICWorkSnapshot $testRoot;throw 'EXPECTED_ACL_REJECTION'}catch{if($_.Exception.Message -cne 'DOC133_DEPLOY_ICWORK_ACL_NOT_CONFIRMED'){throw}}
 $inherit=[Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [Security.AccessControl.InheritanceFlags]::ObjectInherit
 $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,[Security.AccessControl.FileSystemRights]::Modify,$inherit,[Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Allow))
 $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,[Security.AccessControl.FileSystemRights]::Delete,[Security.AccessControl.AccessControlType]::Deny));Set-Acl -LiteralPath $target -AclObject $acl
 try{Get-Doc133ICWorkSnapshot $testRoot;throw 'EXPECTED_DENY_REJECTION'}catch{if($_.Exception.Message -cne 'DOC133_DEPLOY_ICWORK_ACL_NOT_CONFIRMED'){throw}}
 $outside=Join-Path $testRoot 'foreign';$null=New-Item -ItemType Directory -Path $outside
 $linkRoot=Join-Path $testRoot 'linked';$null=New-Item -ItemType Directory -Path (Join-Path $linkRoot 'App_Data')
 $null=New-Item -ItemType Junction -Path (Join-Path $linkRoot 'App_Data/ICWork') -Target $outside
 try{Get-Doc133ICWorkSnapshot $linkRoot;throw 'EXPECTED_REPARSE_REJECTION'}catch{if($_.Exception.Message -cne 'DOC133_DEPLOY_ICWORK_REPARSE_OR_TYPE'){throw}}
 [pscustomobject]@{missingModifyRejected=$true;denyRejected=$true;junctionRejected=$true} | ConvertTo-Json -Compress`);
 assert.deepEqual(JSON.parse(result),{missingModifyRejected:true,denyRejected:true,junctionRejected:true});
});
