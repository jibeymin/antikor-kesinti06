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
  $settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
  Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
  Write-Host "[sync:push] Windows zamanlanmış görev kuruldu: $taskName (her $IntervalMinutes dakikada bir)"
  exit 0
}

$logDir = Join-Path $RepoRoot "logs"
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$logFile = Join-Path $logDir "sync-task.log"

function Write-Log([string]$msg) {
  $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $msg"
  Write-Host $line
  Add-Content -Path $logFile -Value $line -Encoding utf8
}

Write-Log "Senkronizasyon başlatılıyor..."

# Beyza veya GitHub üzerinden gelen son değişiklikleri al (çakışmasız çalışma için)
cmd /c "git pull --rebase --autostash origin main 2>&1" | ForEach-Object { Add-Content -Path $logFile -Value $_ -Encoding utf8 }
if ($LASTEXITCODE -ne 0) {
  Write-Log "Uyarı: git pull --rebase başarısız oldu (kod: $LASTEXITCODE), yine de devam ediliyor."
}

cmd /c "npm run sync 2>&1" | ForEach-Object {
  Write-Host $_
  Add-Content -Path $logFile -Value $_ -Encoding utf8
}
if ($LASTEXITCODE -ne 0) {
  Write-Log "Hata: npm run sync başarısız oldu (kod: $LASTEXITCODE)."
  exit $LASTEXITCODE
}

git add data/
git diff --staged --quiet
if ($LASTEXITCODE -eq 0) {
  Write-Log "Veride değişiklik yok, push atlandı."
  exit 0
}

$stamp = (Get-Date).ToString("yyyy-MM-dd HH:mm")
cmd /c "git commit -m `"chore(data): ankara ve adiyaman kesintileri güncellendi ($stamp)`" 2>&1" | ForEach-Object { Add-Content -Path $logFile -Value $_ -Encoding utf8 }
if ($LASTEXITCODE -ne 0) {
  Write-Log "Hata: git commit başarısız oldu."
  exit $LASTEXITCODE
}

cmd /c "git pull --rebase origin main 2>&1" | ForEach-Object { Add-Content -Path $logFile -Value $_ -Encoding utf8 }
cmd /c "git push origin main 2>&1" | ForEach-Object {
  Write-Host $_
  Add-Content -Path $logFile -Value $_ -Encoding utf8
}
if ($LASTEXITCODE -ne 0) {
  Write-Log "Hata: git push origin main başarısız oldu (kod: $LASTEXITCODE)."
  exit $LASTEXITCODE
}

Write-Log "Güncel veri başarıyla GitHub'a gönderildi."
