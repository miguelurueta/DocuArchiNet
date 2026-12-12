function Invoke-Doc133NativeEntry {
    param([Parameter(Mandatory=$true)][Type]$HarnessType,
          [Parameter(Mandatory=$true)][ValidateSet('PrepareDoc133Laboratory','RunDoc133PreparedRepositoryIntegration','RunDoc133RestorationRepositoryIntegration')][string]$Entry,
          [bool]$Authorized=$false,[string]$Connection,[object]$Context,[string]$ScopeJson)
    # Cast at the reflection boundary, including Get-Content's adapted strings.
    $arguments=if($Entry -eq 'PrepareDoc133Laboratory'){
        @($Authorized,[string]$Connection,[string]$ScopeJson)
    }else{
        @($Authorized,[string]$Connection,$Context.PSObject.BaseObject,[string]$ScopeJson)
    }
    return $HarnessType.GetMethod($Entry).Invoke($null,$arguments)
}
