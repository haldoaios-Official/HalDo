$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$root = [System.Windows.Automation.AutomationElement]::RootElement
$condition = New-Object System.Windows.Automation.PropertyCondition(
  [System.Windows.Automation.AutomationElement]::NameProperty,
  'NVDA Speech Viewer'
)
$window = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, $condition)
if ($null -eq $window) {
  [Console]::Error.WriteLine('NVDA Speech Viewer window is not available in the Windows accessibility tree.')
  exit 3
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
[Console]::Write(($parts -join [Environment]::NewLine))
