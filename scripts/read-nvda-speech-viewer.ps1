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

# Search only direct desktop children for one Speech Viewer window.
$desktopCondition = [System.Windows.Automation.Condition]::TrueCondition
$topLevel = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $desktopCondition)
$window = $null
$names = New-Object System.Collections.Generic.List[string]
foreach ($item in $topLevel) {
  try { $name = $item.Current.Name } catch { continue }
  if ([string]::IsNullOrWhiteSpace($name)) { continue }
  $names.Add($name)
  if (($windowNames -contains $name) -or
      ($name -match '(?i)(speech viewer|sprachbetrachter|sprachausgaben-betrachter)')) {
    $window = $item
    break
  }
}

[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
if ($null -eq $window) {
  [Console]::Write('__WINDOW_NOT_FOUND__ ' + ($names -join ' | '))
  exit 0
}

# Speech text may be exposed through different UI Automation controls.
# Inspect the window and descendants; do not treat the NVDA debug log as UI evidence.
$elements = New-Object 'System.Collections.Generic.List[System.Windows.Automation.AutomationElement]'
$elements.Add($window) | Out-Null
$descendants = $window.FindAll([System.Windows.Automation.TreeScope]::Descendants, $desktopCondition)
foreach ($element in $descendants) { $elements.Add($element) | Out-Null }

$parts = New-Object System.Collections.Generic.List[string]
$diagnostics = New-Object System.Collections.Generic.List[string]
$seen = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::Ordinal)
foreach ($element in $elements) {
  $controlType = ''
  $name = ''
  $className = ''
  $automationId = ''
  try { $controlType = $element.Current.ControlType.ProgrammaticName } catch { }
  try { $name = $element.Current.Name } catch { }
  try { $className = $element.Current.ClassName } catch { }
  try { $automationId = $element.Current.AutomationId } catch { }

  $elementText = ''
  try {
    $pattern = $element.GetCurrentPattern([System.Windows.Automation.TextPattern]::Pattern)
    $elementText = $pattern.DocumentRange.GetText(-1)
  } catch { }

  if ([string]::IsNullOrWhiteSpace($elementText)) {
    try {
      $pattern = $element.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
      $elementText = $pattern.Current.Value
    } catch { }
  }

  if ([string]::IsNullOrWhiteSpace($elementText)) {
    try {
      $pattern = $element.GetCurrentPattern([System.Windows.Automation.LegacyIAccessiblePattern]::Pattern)
      $elementText = $pattern.Current.Value
      if ([string]::IsNullOrWhiteSpace($elementText)) { $elementText = $pattern.Current.Name }
    } catch { }
  }

  if ([string]::IsNullOrWhiteSpace($elementText) -and
      $controlType -match 'ControlType\.(Text|Document|Edit)' -and
      -not [string]::IsNullOrWhiteSpace($name)) {
    $elementText = $name
  }

  if (-not [string]::IsNullOrWhiteSpace($elementText)) {
    $cleanText = $elementText.Trim()
    if ($seen.Add($cleanText)) { $parts.Add($cleanText) }
  } elseif ($diagnostics.Count -lt 30) {
    $diagnostics.Add(
      'type=' + $controlType + '; class=' + $className +
      '; automationId=' + $automationId + '; name=' + $name +
      '; textSource=unavailable'
    )
  }
}

[Console]::Write('__WINDOW_FOUND__')
if ($parts.Count -gt 0) {
  [Console]::Write([Environment]::NewLine + ($parts -join [Environment]::NewLine))
} else {
  [Console]::Write([Environment]::NewLine + '__UIA_DIAGNOSTICS__')
  if ($diagnostics.Count -gt 0) {
    [Console]::Write([Environment]::NewLine + ($diagnostics -join [Environment]::NewLine))
  } else {
    [Console]::Write([Environment]::NewLine + 'The Speech Viewer window had no UIA descendants.')
  }
}
