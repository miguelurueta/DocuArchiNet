param([Parameter(Mandatory=$true)][int]$BrowserPid,[Parameter(Mandatory=$true)][string]$Title,[ValidateSet('double','reset')][string]$Action='double')
$ErrorActionPreference='Stop'
if($Title -notmatch '^DOC135-NATIVE-[a-f0-9]{32}$'){throw 'DOC135_ZOOM_TITLE_SCOPE'}
if((Get-Process -Id $BrowserPid -ErrorAction Stop).ProcessName -ne 'chrome'){throw 'DOC135_ZOOM_PROCESS_SCOPE'}
Add-Type @'
using System;using System.Text;using System.Runtime.InteropServices;using System.Collections.Generic;
public static class Doc135ZoomWindow {
 public delegate bool Visitor(IntPtr hwnd,IntPtr arg);
 [DllImport("user32.dll")] public static extern bool EnumWindows(Visitor fn,IntPtr arg);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hwnd,StringBuilder value,int capacity);
 [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hwnd);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);
 public static void ZoomKey(byte key){keybd_event(0x11,0,0,UIntPtr.Zero);try{keybd_event(key,0,0,UIntPtr.Zero);keybd_event(key,0,2,UIntPtr.Zero);}finally{keybd_event(0x11,0,2,UIntPtr.Zero);}}
 public static IntPtr Find(uint pid,string title){var found=new List<IntPtr>();EnumWindows((h,a)=>{uint p;GetWindowThreadProcessId(h,out p);if(p!=pid||!IsWindowVisible(h))return true;var text=new StringBuilder(512);GetWindowText(h,text,text.Capacity);if(p==pid&&IsWindowVisible(h)&&text.ToString().StartsWith(title+" - ",StringComparison.Ordinal))found.Add(h);return true;},IntPtr.Zero);if(found.Count!=1)throw new InvalidOperationException("DOC135_ZOOM_WINDOW_SCOPE");return found[0];}
}
'@
$target=[Doc135ZoomWindow]::Find($BrowserPid,$Title)
$null=[Doc135ZoomWindow]::SetForegroundWindow($target)
Start-Sleep -Milliseconds 120
if([Doc135ZoomWindow]::GetForegroundWindow() -ne $target){throw 'DOC135_ZOOM_FOCUS_REQUIRED'}
[Doc135ZoomWindow]::ZoomKey(0x30)
Start-Sleep -Milliseconds 150
if($Action -eq 'double'){
 for($step=0;$step -lt 5;$step++){
  if([Doc135ZoomWindow]::GetForegroundWindow() -ne $target){throw 'DOC135_ZOOM_FOCUS_LOST'}
  [Doc135ZoomWindow]::ZoomKey(0x6B)
  Start-Sleep -Milliseconds 120
 }
}
Write-Output ('{"windowScoped":true,"action":"'+$Action+'"}')
