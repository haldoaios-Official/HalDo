$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$root = [System.Windows.Automation.AutomationElement]::RootElement
$windowNames = @(
  'NVDA Speech Viewer',
  'NVDA Sprachbetrachter',
  'NVDA-Sprachbetrachter',
  'NVDA Sprachausgaben-Betrachter',
  'NVDA-Sprachausgaben-Betrachter'
)

# NVDA Speech Viewer is a top-level desktop window. Search only direct
# desktop children; a recursive TreeScope.Subtree query against the complete
# Windows UI Automation tree can block unrelated providers on hosted runners.
$desktopCondition = [System.Windows.Automation.Condition]::TrueCondition
$topLevel = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $desktopCondition)
$window = $null
$names = New-Object System.Collections.Generic.List[string]
foreach ($item in $topLevel) {
  try {
    $name = $item.Current.Name
  } catch {
    continue
  }
  if ([string]::IsNullOrWhiteSpace($name)) { continue }
  $names.Add($name)
  if (($windowNames -contains $name) -or
      ($name -match '(?i)(speech viewer|sprachbetrachter|sprachausgaben-betrachter)')) {
    $window = $item
    break
  }
}

if ($null -eq $window) {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
  [Console]::Write('__WINDOW_NOT_FOUND__ ' + ($names -join ' | '))
  exit 0
}

$editCondition = New-Object System.Windows.Automation.PropertyCondition(
  [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
  [System.Windows.Automation.ControlType]::Edit
)
$edits = $window.FindAll([System.Windows.Automation.TreeScope]::Descendants, $editCondition)
$parts = New-Object System.Collections.Generic.List[string]
foreach ($edit in $edits) {
  try {
    $pattern = $edit.GetCurrentPattern([System.Windows.Automation.TextPattern]::Pattern)
    $text = $pattern.DocumentRange.GetText(-1)
    if (-not [string]::IsNullOrWhiteSpace($text)) { $parts.Add($text) }
  } catch {
    try {
      $pattern = $edit.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
      $text = $pattern.Current.Value
      if (-not [string]::IsNullOrWhiteSpace($text)) { $parts.Add($text) }
    } catch { }
  }
}

[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::Write('__WINDOW_FOUND__')
if ($parts.Count -gt 0) {
  [Console]::Write([Environment]::NewLine + ($parts -join [Environment]::NewLine))
}
