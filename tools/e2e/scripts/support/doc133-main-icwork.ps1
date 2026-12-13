function Assert-Doc133ICWorkSnapshot($Expected,$Actual){
 if($Expected.mode -cne 'PRESERVE_EXISTING' -or $Actual.status -cne 'EXISTING_VERIFIED' -or $Actual.modifyRule -ne $true -or $Actual.noDenyRules -ne $true -or $Actual.createdDirectory -ne $false -or $Actual.aclChanged -ne $false){throw 'DOC133_DEPLOY_ICWORK_NOT_CONFIRMED'}
 foreach($key in @('volume','fileIndex','creationTime','sddlSha256','principalSid')){if(-not $Expected.snapshot.$key -or $Expected.snapshot.$key -cne $Actual.$key){throw 'DOC133_DEPLOY_ICWORK_CHANGED'}}
}

function Get-Doc133ICWorkSnapshot([string]$Root){
 $target=Join-Path $Root 'App_Data/ICWork'
 foreach($item in @($Root,(Join-Path $Root 'App_Data'),$target)){
  $info=Get-Item -LiteralPath $item -Force -ErrorAction Stop
  if(-not $info.PSIsContainer -or ($info.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'DOC133_DEPLOY_ICWORK_REPARSE_OR_TYPE'}
 }
 if(-not ('Doc133ICWorkNative' -as [type])){
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class Doc133ICWorkNative {
 [StructLayout(LayoutKind.Sequential)] public struct Info {
  public uint Attributes; public System.Runtime.InteropServices.ComTypes.FILETIME Created,Accessed,Written;
  public uint Volume,SizeHigh,SizeLow,Links,IndexHigh,IndexLow;
 }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] public static extern SafeFileHandle CreateFile(string name,uint access,uint share,IntPtr security,uint disposition,uint flags,IntPtr template);
 [DllImport("kernel32.dll",SetLastError=true)] public static extern bool GetFileInformationByHandle(SafeFileHandle handle,out Info info);
}
'@
 }
 # Metadata-only handle: fixes this directory against deletion/replacement while read.
 $handle=[Doc133ICWorkNative]::CreateFile($target,0,3,[IntPtr]::Zero,3,0x02200000,[IntPtr]::Zero)
 if($handle.IsInvalid){$handle.Dispose();throw 'DOC133_DEPLOY_ICWORK_IDENTITY_UNAVAILABLE'}
 try{
  $native=New-Object Doc133ICWorkNative+Info
  if(-not [Doc133ICWorkNative]::GetFileInformationByHandle($handle,[ref]$native) -or ($native.Attributes -band 0x400) -ne 0 -or ($native.Attributes -band 0x10) -eq 0){throw 'DOC133_DEPLOY_ICWORK_IDENTITY_UNAVAILABLE'}
  $principal=New-Object Security.Principal.NTAccount('IIS APPPOOL','DefaultAppPool')
  $sid=$principal.Translate([Security.Principal.SecurityIdentifier])
  $acl=Get-Acl -LiteralPath $target
  $rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
  $inherit=[Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [Security.AccessControl.InheritanceFlags]::ObjectInherit
  $allowed=@($rules | Where-Object {$_.IdentityReference.Value -ceq $sid.Value -and $_.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and ($_.FileSystemRights -band [Security.AccessControl.FileSystemRights]::Modify) -eq [Security.AccessControl.FileSystemRights]::Modify -and ($_.InheritanceFlags -band $inherit) -eq $inherit -and $_.PropagationFlags -eq [Security.AccessControl.PropagationFlags]::None})
  if($allowed.Count -lt 1 -or @($rules | Where-Object {$_.AccessControlType -eq [Security.AccessControl.AccessControlType]::Deny}).Count){throw 'DOC133_DEPLOY_ICWORK_ACL_NOT_CONFIRMED'}
  $sections=[Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Group -bor [Security.AccessControl.AccessControlSections]::Access
  $sddl=$acl.GetSecurityDescriptorSddlForm($sections)
  $hash=[Security.Cryptography.SHA256]::Create()
  try{$digest=([BitConverter]::ToString($hash.ComputeHash([Text.Encoding]::UTF8.GetBytes($sddl)))).Replace('-','').ToLowerInvariant()}finally{$hash.Dispose()}
  return [pscustomobject]@{status='EXISTING_VERIFIED';volume=('{0:x8}' -f $native.Volume);fileIndex=('{0:x8}{1:x8}' -f $native.IndexHigh,$native.IndexLow);creationTime=('{0:x8}{1:x8}' -f $native.Created.dwHighDateTime,$native.Created.dwLowDateTime);sddlSha256=$digest;principalSid=$sid.Value;modifyRule=$true;noDenyRules=$true;createdDirectory=$false;aclChanged=$false;runtimeWriteProbe=$false}
 }finally{$handle.Dispose()}
}
