param([int]$Phase)
$env:NEXT_PUBLIC_DEMO='true'
$env:NEXT_TELEMETRY_DISABLED='1'
New-Item -ItemType Directory -Force reports | Out-Null
$log="reports/v2-phase$Phase.log"
"Phase $Phase"|Set-Content $log
foreach($task in 'typecheck','lint','test','build'){
 npm.cmd run $task 2>&1 | Tee-Object -Append $log
 if($LASTEXITCODE){exit $LASTEXITCODE}
}
