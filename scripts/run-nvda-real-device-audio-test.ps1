[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if ($env:OS -ne 'Windows_NT') { throw 'Dieser Test muss auf einem Windows-PC laufen.' }

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root
$evidence = Join-Path $root 'artifacts\nvda-real-device-audio'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$node = Get-Command node -ErrorAction Stop
$nodeVersion = (& $node.Source --version).Trim()
& $node.Source -e "require.resolve('playwright')" 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Playwright fehlt. Bitte zuerst npm install --no-save --package-lock=false playwright ausführen.'
}

$soundDevices = @(Get-CimInstance Win32_SoundDevice | Where-Object { $_.Status -eq 'OK' -and $_.ConfigManagerErrorCode -eq 0 })
if ($soundDevices.Count -eq 0) { throw 'Windows meldet kein aktives Soundgerät.' }

Write-Host 'HalDo – hörbarer NVDA-Test auf diesem Windows-Gerät' -ForegroundColor Cyan
Write-Host ('Windows: ' + (Get-CimInstance Win32_OperatingSystem).Caption)
Write-Host ('Node.js: ' + $nodeVersion)
Write-Host 'Erkannte Soundgeräte:'
$soundDevices | ForEach-Object { Write-Host (' - ' + $_.Name) }
Write-Host 'Jetzt wird eine kurze WAV-Datei über das Windows-Standard-Wiedergabegerät abgespielt.'
$tonePath = Join-Path $evidence 'system-test-tone.wav'
$sampleRate = 44100
$sampleCount = [int]($sampleRate * 0.7)
$bytesPerSample = 2
$dataBytes = $sampleCount * $bytesPerSample
$waveStream = [System.IO.File]::Open($tonePath, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
$waveWriter = [System.IO.BinaryWriter]::new($waveStream)
try {
  $waveWriter.Write([System.Text.Encoding]::ASCII.GetBytes('RIFF'))
  $waveWriter.Write([int32](36 + $dataBytes))
  $waveWriter.Write([System.Text.Encoding]::ASCII.GetBytes('WAVE'))
  $waveWriter.Write([System.Text.Encoding]::ASCII.GetBytes('fmt '))
  $waveWriter.Write([int32]16)
  $waveWriter.Write([int16]1) # PCM
  $waveWriter.Write([int16]1) # mono
  $waveWriter.Write([int32]$sampleRate)
  $waveWriter.Write([int32]($sampleRate * $bytesPerSample))
  $waveWriter.Write([int16]$bytesPerSample)
  $waveWriter.Write([int16]16)
  $waveWriter.Write([System.Text.Encoding]::ASCII.GetBytes('data'))
  $waveWriter.Write([int32]$dataBytes)
  $fadeSamples = [double]$sampleRate * 0.03
  for ($i = 0; $i -lt $sampleCount; $i++) {
    $time = $i / [double]$sampleRate
    $fadeIn = [Math]::Min(1.0, $i / $fadeSamples)
    $fadeOut = [Math]::Min(1.0, ($sampleCount - 1 - $i) / $fadeSamples)
    $envelope = [Math]::Max(0.0, [Math]::Min($fadeIn, $fadeOut))
    $sample = [int16]([Math]::Round([Math]::Sin(2 * [Math]::PI * 880 * $time) * 0.18 * 32767 * $envelope))
    $waveWriter.Write($sample)
  }
}
finally {
  $waveWriter.Dispose()
}

if (-not ('HalDoAudioPlayback' -as [type])) {
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class HalDoAudioPlayback {
    [DllImport("winmm.dll", EntryPoint = "PlaySoundW", SetLastError = true, CharSet = CharSet.Unicode)]
    public static extern bool PlaySound(string pszSound, IntPtr hmod, uint fdwSound);
}
'@
}
# SND_FILENAME | SND_NODEFAULT; without SND_ASYNC the playback call is synchronous.
$playFlags = [uint32]0x00020002
$played = [HalDoAudioPlayback]::PlaySound($tonePath, [IntPtr]::Zero, $playFlags)
if (-not $played) {
  $audioError = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
  throw "Windows konnte den WAV-Testton nicht über das Standard-Wiedergabegerät abspielen (Win32-Fehler $audioError)."
}
$beep = (Read-Host 'Hast du den Testton klar über dein aktuell ausgewähltes Windows-Ausgabegerät (Lautsprecher/Kopfhörer) gehört? (j/n)').Trim().ToLowerInvariant()
if ($beep -notin @('j','ja','y','yes')) { throw 'Audiotest nicht bestätigt. Kein NVDA-Audio-Nachweis.' }

$version = '2026.3.2'
$expectedHash = 'daf2abfe6f94ba4cb842d39f1a65224a6c6954ad1cb965332d554b70169bd13e'
$cache = Join-Path $env:LOCALAPPDATA 'HalDo\NVDA-Real-Device-Test'
$installer = Join-Path $cache "nvda_$version.exe"
$portable = Join-Path $cache 'nvda-portable'
$config = Join-Path $cache 'nvda-config'
New-Item -ItemType Directory -Force -Path $cache,$config | Out-Null

if (-not (Test-Path $installer)) {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest -Uri "https://download.nvaccess.org/releases/stable/nvda_$version.exe" -OutFile $installer
}
$actualHash = (Get-FileHash $installer -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) { throw 'NVDA SHA-256-Prüfung fehlgeschlagen.' }

$nvda = Join-Path $portable 'nvda.exe'
if (-not (Test-Path $nvda)) {
  if (Test-Path $portable) { Remove-Item -Recurse -Force $portable }
  $created = Start-Process $installer -ArgumentList @('--create-portable-silent', "--portable-path=$portable") -Wait -PassThru
  if ($created.ExitCode -ne 0) { throw 'NVDA Portable konnte nicht erstellt werden.' }
}
if (-not (Test-Path $nvda)) { throw 'NVDA Portable enthält keine nvda.exe.' }

$ini = @('[general]','language = de','showWelcomeDialogAtStartup = False','','[speechViewer]','showSpeechViewerAtStartup = True') -join [Environment]::NewLine
[System.IO.File]::WriteAllText((Join-Path $config 'nvda.ini'),$ini,(New-Object System.Text.UTF8Encoding($false)))

$nvdaLog = Join-Path $evidence 'nvda-runtime.log'
$nodeLog = Join-Path $evidence 'browser-test-output.log'
$speechLog = Join-Path $root 'artifacts\nvda-screenreader-speech.log'
$summaryPath = Join-Path $evidence 'audible-confirmation.json'
$zipPath = Join-Path $root 'artifacts\haldo-nvda-real-device-audio-evidence.zip'
$nvdaProcess = $null
$testCode = 1
$testError = $null
$answers = @()

try {
  $nvdaProcess = Start-Process $nvda -ArgumentList @('-c',$config,'--disable-addons','--debug-logging',"--log-file=$nvdaLog") -PassThru
  Start-Sleep -Seconds 6
  if (-not (Get-Process -Id $nvdaProcess.Id -ErrorAction SilentlyContinue)) { throw 'NVDA wurde unerwartet beendet.' }

  $env:NVDA_PATH = $nvda
  $env:NVDA_CONFIG_PATH = $config
  $env:NVDA_LOG_PATH = $nvdaLog
  $env:HALDO_REAL_DEVICE_AUDIO = '1'
  Write-Host 'NVDA läuft. Bitte jede Ansage über Lautsprecher/Kopfhörer anhören.' -ForegroundColor Cyan
  try {
    & $node.Source '.\scripts\test-nvda-screenreader.mjs' 2>&1 | Tee-Object -FilePath $nodeLog
    $testCode = $LASTEXITCODE
  } catch { $testError = $_.Exception.Message }

  if ($testCode -eq 0 -and -not $testError) {
    $expected = @(
      @{App='Arztbuch';Name='Passphrase (mindestens 12 Zeichen)'},
      @{App='E-Mail';Name='E-Mail-Adresse'},
      @{App='Chat';Name='Nachricht schreiben'},
      @{App='Telefon';Name='Telefonnummer oder SIP-Adresse'},
      @{App='Einstellungen';Name='Anzeigename'},
      @{App='Sprachstudio';Name='Sprache'},
      @{App='Emoji Pro Max';Name='Beschreibe dein Emoji wie in einem Chat'},
      @{App='Musikstudio';Name='Beschreibe deinen Song'}
    )
    foreach ($item in $expected) {
      $reply = (Read-Host "Hast du die NVDA-Ansage für $($item.App) hörbar verstanden ('$($item.Name)')? (j/n)").Trim().ToLowerInvariant()
      $answers += [pscustomobject]@{
        app = $item.App
        expectedAnnouncement = $item.Name
        userConfirmedAudible = ($reply -in @('j','ja','y','yes'))
      }
    }
  } elseif (-not $testError) {
    $testError = "Der Browser-/NVDA-Test endete mit Exitcode $testCode."
  }
}
finally {
  if ($nvdaProcess -and (Get-Process -Id $nvdaProcess.Id -ErrorAction SilentlyContinue)) {
    Stop-Process -Id $nvdaProcess.Id -Force
  }
  Remove-Item Env:HALDO_REAL_DEVICE_AUDIO -ErrorAction SilentlyContinue
}

if (Test-Path $speechLog) { Copy-Item $speechLog (Join-Path $evidence 'nvda-speech-engine-output.log') -Force }
$allAudible = ($answers.Count -eq 8) -and (@($answers | Where-Object { -not $_.userConfirmedAudible }).Count -eq 0)
$result = [ordered]@{
  schemaVersion = 1
  test = 'HalDo real Windows device NVDA audible session'
  timestampLocal = (Get-Date).ToString('o')
  windowsEdition = (Get-CimInstance Win32_OperatingSystem).Caption
  nodeVersion = $nodeVersion
  nvdaVersion = $version
  nvdaInstallerSha256 = $actualHash
  detectedSoundDevices = @($soundDevices | ForEach-Object { $_.Name })
  systemTestToneHeardByUser = $true
  systemTestToneFile = 'system-test-tone.wav'
  systemTestTonePlayback = 'winmm.dll PlaySoundW via Windows default multimedia output'
  automatedTestExitCode = $testCode
  automatedTestError = $testError
  audibleAnnouncements = @($answers)
  allEightAnnouncementsConfirmedAudible = $allAudible
  limitation = 'Audibility is confirmed by the operator on the physical device; runtime logs alone are not treated as proof of sound.'
}
$result | ConvertTo-Json -Depth 6 | Set-Content -Path $summaryPath -Encoding UTF8
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path (Join-Path $evidence '*') -DestinationPath $zipPath -Force
Write-Host ('Nachweispaket: ' + $zipPath) -ForegroundColor Cyan
if ($testCode -ne 0 -or $testError -or -not $allAudible) {
  throw 'Hörbarer NVDA-Test NICHT bestanden. PR #289 bleibt Draft.'
}
Write-Host 'BESTANDEN: Systemton und alle acht NVDA-Ansagen wurden hörbar bestätigt.' -ForegroundColor Green
