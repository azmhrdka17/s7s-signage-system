# Verify task counts for 03-tasks.md v1.2

$file = "C:\s7s-signage-system\specs\03-tasks.md"
$content = Get-Content $file -Raw

# Extract all tasks with priority and estimated hours
$tasks = [regex]::Matches($content, '###\s+\S+\s+\*\*TASK-(\d)-(\d+):\*\*\s+([^\[]+)\[(\w+)\][^\n]*\n(?:[^\n]*\n)*?-\s+\*\*Estimated:\*\*\s+([\d\.]+)\s+hours?')

Write-Host "`n=== TASK COUNTS v1.2 ===`n" -ForegroundColor Cyan

$week1 = @{ MUST = 0; SHOULD = 0; COULD = 0; MustHours = 0.0; ShouldHours = 0.0; CouldHours = 0.0 }
$week2 = @{ MUST = 0; SHOULD = 0; COULD = 0; MustHours = 0.0; ShouldHours = 0.0; CouldHours = 0.0 }
$week3 = @{ MUST = 0; SHOULD = 0; COULD = 0; MustHours = 0.0; ShouldHours = 0.0; CouldHours = 0.0 }
$week4 = @{ MUST = 0; SHOULD = 0; COULD = 0; MustHours = 0.0; ShouldHours = 0.0; CouldHours = 0.0 }

$newTasks = @()

foreach ($match in $tasks) {
    $week = $match.Groups[1].Value
    $taskNum = $match.Groups[2].Value
    $title = $match.Groups[3].Value.Trim()
    $priority = $match.Groups[4].Value
    $hours = [double]$match.Groups[5].Value
    
    $weekHash = switch ($week) {
        "0" { $week1 }
        "1" { $week1 }
        "2" { $week2 }
        "3" { $week3 }
        "4" { $week4 }
    }
    
    $weekHash[$priority]++
    $weekHash["${priority}Hours"] += $hours
    
    # Track new tasks (0-01, 1-23, 1-24, 1-25, 1-26)
    if ($week -eq "0" -or ($week -eq "1" -and $taskNum -in @("23", "24", "25", "26"))) {
        $newTasks += "TASK-$week-$taskNum ($priority, ${hours}h): $title"
    }
}

Write-Host "Week 1 (including TASK-0-01):" -ForegroundColor Yellow
Write-Host "  MUST: $($week1.MUST) tasks, $($week1.MustHours)h"
Write-Host "  SHOULD: $($week1.SHOULD) tasks, $($week1.ShouldHours)h"
Write-Host "  COULD: $($week1.COULD) tasks, $($week1.CouldHours)h"
Write-Host "  TOTAL: $($week1.MUST + $week1.SHOULD + $week1.COULD) tasks, $($week1.MustHours + $week1.ShouldHours + $week1.CouldHours)h`n"

Write-Host "Week 2:" -ForegroundColor Yellow
Write-Host "  MUST: $($week2.MUST) tasks, $($week2.MustHours)h"
Write-Host "  SHOULD: $($week2.SHOULD) tasks, $($week2.ShouldHours)h"
Write-Host "  COULD: $($week2.COULD) tasks, $($week2.CouldHours)h"
Write-Host "  TOTAL: $($week2.MUST + $week2.SHOULD + $week2.COULD) tasks, $($week2.MustHours + $week2.ShouldHours + $week2.CouldHours)h`n"

Write-Host "Week 3:" -ForegroundColor Yellow
Write-Host "  MUST: $($week3.MUST) tasks, $($week3.MustHours)h"
Write-Host "  SHOULD: $($week3.SHOULD) tasks, $($week3.ShouldHours)h"
Write-Host "  COULD: $($week3.COULD) tasks, $($week3.CouldHours)h"
Write-Host "  TOTAL: $($week3.MUST + $week3.SHOULD + $week3.COULD) tasks, $($week3.MustHours + $week3.ShouldHours + $week3.CouldHours)h`n"

Write-Host "Week 4:" -ForegroundColor Yellow
Write-Host "  MUST: $($week4.MUST) tasks, $($week4.MustHours)h"
Write-Host "  SHOULD: $($week4.SHOULD) tasks, $($week4.ShouldHours)h"
Write-Host "  COULD: $($week4.COULD) tasks, $($week4.CouldHours)h"
Write-Host "  TOTAL: $($week4.MUST + $week4.SHOULD + $week4.COULD) tasks, $($week4.MustHours + $week4.ShouldHours + $week4.CouldHours)h`n"

$totalMust = $week1.MUST + $week2.MUST + $week3.MUST + $week4.MUST
$totalShould = $week1.SHOULD + $week2.SHOULD + $week3.SHOULD + $week4.SHOULD
$totalCould = $week1.COULD + $week2.COULD + $week3.COULD + $week4.COULD
$totalMustHours = $week1.MustHours + $week2.MustHours + $week3.MustHours + $week4.MustHours
$totalShouldHours = $week1.ShouldHours + $week2.ShouldHours + $week3.ShouldHours + $week4.ShouldHours
$totalCouldHours = $week1.CouldHours + $week2.CouldHours + $week3.CouldHours + $week4.CouldHours

Write-Host "===== GRAND TOTAL =====" -ForegroundColor Green
Write-Host "MUST: $totalMust tasks, ${totalMustHours}h"
Write-Host "SHOULD: $totalShould tasks, ${totalShouldHours}h"
Write-Host "COULD: $totalCould tasks, ${totalCouldHours}h"
Write-Host "TOTAL: $($totalMust + $totalShould + $totalCould) tasks, $($totalMustHours + $totalShouldHours + $totalCouldHours)h`n"

Write-Host "===== NEW TASKS ADDED IN v1.2 =====" -ForegroundColor Magenta
foreach ($task in $newTasks) {
    Write-Host "  - $task"
}

Write-Host "`n✅ Verification complete" -ForegroundColor Green
