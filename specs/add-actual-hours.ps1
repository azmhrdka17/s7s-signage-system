# Add "- **Actual:** ___ hours" after every "- **Estimated:** X hours" line in 03-tasks.md

$file = "C:\s7s-signage-system\specs\03-tasks.md"
$content = Get-Content $file -Raw

# Replace pattern: "- **Estimated:** X hours\n" with "- **Estimated:** X hours\n- **Actual:** ___ hours\n"
$content = $content -replace '(\-\s\*\*Estimated:\*\*\s+[\d\.]+ hours?)\r?\n(?!\-\s\*\*Actual:\*\*)', "`$1`n- **Actual:** ___ hours`n"

Set-Content $file -Value $content -NoNewline

Write-Host "✅ Added 'Actual' field to all tasks in 03-tasks.md"
