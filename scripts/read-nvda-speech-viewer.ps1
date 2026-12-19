$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

# Native text fallback for RichEdit controls. NVDA's Speech Viewer exposes a
# RichEdit child on some Windows runners without implementing UIA TextPattern.
$interopSource = @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class HalDoWin32TextReader
{
    private const uint WM_GETTEXT = 0x000D;
    private const uint WM_GETTEXTLENGTH = 0x000E;
    private const int MaxTextLength = 1048576;

    private delegate bool EnumChildProc(IntPtr hwnd, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool EnumChildWindows(IntPtr parent, EnumChildProc callback, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern int GetClassName(IntPtr hwnd, StringBuilder className, int maxCount);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern int GetWindowText(IntPtr hwnd, StringBuilder text, int maxCount);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr SendMessage(IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr SendMessage(IntPtr hwnd, uint message, IntPtr wParam, StringBuilder lParam);

    public sealed class ChildText
    {
        public IntPtr Handle { get; set; }
        public string ClassName { get; set; }
        public string Caption { get; set; }
        public string Text { get; set; }
        public int TextLength { get; set; }
    }

    private static string ReadText(IntPtr hwnd, out int length)
    {
        length = 0;
        if (hwnd == IntPtr.Zero) return String.Empty;

        long reportedLength = SendMessage(hwnd, WM_GETTEXTLENGTH, IntPtr.Zero, IntPtr.Zero).ToInt64();
        if (reportedLength > 0)
        {
            length = (int)Math.Min(reportedLength, MaxTextLength);
            var buffer = new StringBuilder(length + 1);
            SendMessage(hwnd, WM_GETTEXT, new IntPtr(buffer.Capacity), buffer);
            string value = buffer.ToString();
            if (!String.IsNullOrWhiteSpace(value)) return value;
        }

        var caption = new StringBuilder(4096);
        GetWindowText(hwnd, caption, caption.Capacity);
        string fallback = caption.ToString();
        if (!String.IsNullOrWhiteSpace(fallback)) length = fallback.Length;
        return fallback;
    }

    private static ChildText Describe(IntPtr hwnd)
    {
        var className = new StringBuilder(256);
        GetClassName(hwnd, className, className.Capacity);
        int length;
        string text = ReadText(hwnd, out length);

        var caption = new StringBuilder(1024);
        GetWindowText(hwnd, caption, caption.Capacity);

        return new ChildText {
            Handle = hwnd,
            ClassName = className.ToString(),
            Caption = caption.ToString(),
            Text = text,
            TextLength = length
        };
    }

    public static ChildText[] ReadChildren(IntPtr parent)
    {
        var children = new List<ChildText>();
        if (parent == IntPtr.Zero) return children.ToArray();

        EnumChildProc callback = delegate(IntPtr hwnd, IntPtr lParam) {
            children.Add(Describe(hwnd));
            return true;
        };
        EnumChildWindows(parent, callback, IntPtr.Zero);
        GC.KeepAlive(callback);
        return children.ToArray();
    }
}
'@
Add-Type -TypeDefinition $interopSource -Language CSharp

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

# First read through UI Automation patterns.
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
  $nativeHandle = [IntPtr]::Zero
  try { $controlType = $element.Current.ControlType.ProgrammaticName } catch { }
  try { $name = $element.Current.Name } catch { }
  try { $className = $element.Current.ClassName } catch { }
  try { $automationId = $element.Current.AutomationId } catch { }
  try { $nativeHandle = [IntPtr]$element.Current.NativeWindowHandle } catch { }

  $elementText = ''
  $textSource = ''
  try {
    $pattern = $element.GetCurrentPattern([System.Windows.Automation.TextPattern]::Pattern)
    $elementText = $pattern.DocumentRange.GetText(-1)
    if (-not [string]::IsNullOrWhiteSpace($elementText)) { $textSource = 'TextPattern' }
  } catch { }

  if ([string]::IsNullOrWhiteSpace($elementText)) {
    try {
      $pattern = $element.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
      $elementText = $pattern.Current.Value
      if (-not [string]::IsNullOrWhiteSpace($elementText)) { $textSource = 'ValuePattern' }
    } catch { }
  }

  if ([string]::IsNullOrWhiteSpace($elementText)) {
    try {
      $pattern = $element.GetCurrentPattern([System.Windows.Automation.LegacyIAccessiblePattern]::Pattern)
      $elementText = $pattern.Current.Value
      if ([string]::IsNullOrWhiteSpace($elementText)) { $elementText = $pattern.Current.Name }
      if (-not [string]::IsNullOrWhiteSpace($elementText)) { $textSource = 'LegacyIAccessiblePattern' }
    } catch { }
  }

  # Ignore generic UIA labels such as "RichEdit Control"; they are not speech.
  $genericName = [string]::IsNullOrWhiteSpace($name) -or
    ($name -match '^(?i)(RichEdit Control|Edit|Text|Document|NVDA Speech Viewer)$') -or
    ($name -eq $className)
  if ([string]::IsNullOrWhiteSpace($elementText) -and -not $genericName) {
    $elementText = $name
    $textSource = 'ControlName'
  }

  if (-not [string]::IsNullOrWhiteSpace($elementText)) {
    $cleanText = $elementText.Trim()
    if ($seen.Add($cleanText)) { $parts.Add($cleanText) }
  } elseif ($diagnostics.Count -lt 30) {
    $diagnostics.Add(
      'type=' + $controlType + '; class=' + $className +
      '; automationId=' + $automationId + '; nativeHandle=' + $nativeHandle +
      '; name=' + $name + '; textSource=unavailable'
    )
  }
}

# RichEdit may not expose TextPattern at all; read its actual HWND text via WM_GETTEXT.
$windowHandle = [IntPtr]::Zero
try { $windowHandle = [IntPtr]$window.Current.NativeWindowHandle } catch { }
$nativeChildren = [HalDoWin32TextReader]::ReadChildren($windowHandle)
foreach ($child in $nativeChildren) {
  if (-not [string]::IsNullOrWhiteSpace($child.Text)) {
    $cleanText = $child.Text.Trim()
    if ($seen.Add($cleanText)) { $parts.Add($cleanText) }
  } elseif ($diagnostics.Count -lt 60) {
    $diagnostics.Add(
      'nativeClass=' + $child.ClassName + '; nativeHandle=' + $child.Handle +
      '; caption=' + $child.Caption + '; wmGetTextLength=' + $child.TextLength +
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
    [Console]::Write([Environment]::NewLine + 'The Speech Viewer window had no UIA or Win32 text descendants.')
  }
}
