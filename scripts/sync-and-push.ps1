param(
  [switch]$InstallSchedule,
  [int]$IntervalMinutes = 30
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

if ($InstallSchedule) {
  $taskName = "AntikorAnkaraKesintiSync"
  $action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`"" `
    -WorkingDirectory $RepoRoot
  $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes)
  $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
  Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
  Write-Host "[sync:push] Windows zamanlanmış görev kuruldu: $taskName (her $IntervalMinutes dakikada bir)"
  exit 0
}

Write-Host "[sync:push] Ankara verisi çekiliyor..."
npm run sync
if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}

git add data/
git diff --staged --quiet
if ($LASTEXITCODE -eq 0) {
  Write-Host "[sync:push] Veride değişiklik yok, push atlandı."
  exit 0
}

$stamp = (Get-Date).ToString("yyyy-MM-dd HH:mm")
git commit -m "chore(data): ankara kesintileri güncellendi ($stamp)"
git push origin main
Write-Host "[sync:push] Güncel veri GitHub'a gönderildi."
