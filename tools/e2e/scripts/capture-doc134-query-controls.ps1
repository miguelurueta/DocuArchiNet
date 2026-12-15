[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Manifest)
$ErrorActionPreference='Stop'
$lab=Get-Content -LiteralPath $Manifest -Raw|ConvertFrom-Json
if($lab.status -ne 'INSTALLED_CONTROLLED_LAB' -or $lab.runId -notmatch '^[a-f0-9]{32}$'){throw 'DOC134_CONTROL_SCOPE_REQUIRED'}
$expected=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot ('../../../.tmp/doc134-controlled-'+$lab.runId)))
if([IO.Path]::GetFullPath($lab.control) -ne (Join-Path $expected 'control')){throw 'DOC134_CONTROL_PATH_INVALID'}
$controls=Get-Content -LiteralPath (Join-Path $lab.control 'queries.json') -Raw|ConvertFrom-Json
if(@($controls).Count -ne 9){throw 'DOC134_CONTROL_COUNT_INVALID'}
$taskIds=if($null -ne $lab.controlTaskIds){@($lab.controlTaskIds)}else{@($lab.tasks.ready,$lab.tasks.empty)}
if($taskIds.Count -lt 1 -or $taskIds.Count -gt 3 -or @($taskIds|Select-Object -Unique).Count -ne $taskIds.Count){throw 'DOC134_CONTROL_TASK_SCOPE_INVALID'}
foreach($scopedTask in $taskIds){$parsedTask=0L;if(-not [long]::TryParse([string]$scopedTask,[ref]$parsedTask) -or $parsedTask -le 0 -or $parsedTask -notin @($lab.tasks.ready,$lab.tasks.empty,$lab.tasks.enlase)){throw 'DOC134_CONTROL_TASK_INVALID'}}
$connection=[Data.Odbc.OdbcConnection]::new('DSN=workflowdocument;Connection Timeout=5;')
$results=@()
try {
    $connection.Open()
    foreach($taskId in $taskIds) {
        foreach($control in $controls) {
            $sql=[string]$control.sql
            if($sql -notmatch '^SELECT\s' -or $sql -match ';|\b(INSERT|UPDATE|DELETE|ALTER|DROP|CREATE|CALL|EXEC|GRANT|REVOKE|TRUNCATE|SET|USE|LOAD|OUTFILE|INTO)\b' -or ([regex]::Matches($sql,'\?')).Count -ne 1){throw 'DOC134_SQL_OUTSIDE_READONLY_SCOPE'}
            $command=$connection.CreateCommand();$command.CommandTimeout=5;$command.CommandText=$sql
            [void]$command.Parameters.Add('taskId',[Data.Odbc.OdbcType]::BigInt);$command.Parameters[0].Value=$taskId
            $reader=$null
            try {
                $reader=$command.ExecuteReader();$rows=[Collections.Generic.List[object]]::new()
                while($reader.Read()) {
                    $cells=[Collections.Generic.List[object]]::new()
                    for($index=0;$index -lt $reader.FieldCount;$index++) {
                        $cell=$reader.GetValue($index)
                        if($cell -is [DBNull]){$cells.Add($null)}elseif($cell -is [DateTime]){$cells.Add($cell.ToString('o'))}elseif($cell -is [IFormattable]){$cells.Add($cell.ToString($null,[Globalization.CultureInfo]::InvariantCulture))}else{$cells.Add([string]$cell)}
                    }
                    $rows.Add($cells.ToArray())
                }
                $json=ConvertTo-Json -InputObject $rows.ToArray() -Depth 8 -Compress
                $sha=[Security.Cryptography.SHA256]::Create()
                try{$digest=([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($json)))).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose()}
                $results += [pscustomobject]@{TaskId=$taskId;Control=$control.id;Rows=$rows.Count;Sha256=$digest}
            }finally{if($null -ne $reader){$reader.Dispose()};$command.Dispose()}
        }
    }
}catch{throw 'DOC134_READONLY_CONTROL_FAILED'}finally{$connection.Close();$connection.Dispose()}
ConvertTo-Json -InputObject $results -Depth 5 -Compress
