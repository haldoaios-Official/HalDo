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
    private delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool EnumChildWindows(IntPtr parent, EnumChildProc callback, IntPtr lParam);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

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

    // Resolve the actual top-level NVDA Speech Viewer HWND independently of
    // UI Automation's NativeWindowHandle, then inspect its native child controls.
    public static ChildText[] ReadSpeechViewerWindows()
    {
        var controls = new List<ChildText>();
        EnumWindowsProc callback = delegate(IntPtr hwnd, IntPtr lParam) {
            var title = new StringBuilder(512);
            GetWindowText(hwnd, title, title.Capacity);
            string windowTitle = title.ToString();
            if (windowTitle.IndexOf("NVDA Speech Viewer", StringComparison.OrdinalIgnoreCase) < 0 &&
                windowTitle.IndexOf("NVDA-Sprachbetrachter", StringComparison.OrdinalIgnoreCase) < 0 &&
                windowTitle.IndexOf("NVDA Sprachausgaben-Betrachter", StringComparison.OrdinalIgnoreCase) < 0)
                return true;

            controls.Add(Describe(hwnd));
            foreach (var child in ReadChildren(hwnd))
                controls.Add(child);
            return true;
        };
        EnumWindows(callback, IntPtr.Zero);
        GC.KeepAlive(callback);
        return controls.ToArray();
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

# Only read text-bearing UIA patterns. A panel name or the startup checkbox is
# metadata, not evidence that the actual Speech Viewer transcript is visible.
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
  $canContainText = $controlType -match '(?i)(Edit|Document|Text|Custom)'
  if ($canContainText) {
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
  }

  if (-not [string]::IsNullOrWhiteSpace($elementText)) {
    $cleanText = $elementText.Trim()
    if ($seen.Add($cleanText)) { $parts.Add($cleanText) }
  } elseif ($diagnostics.Count -lt 30) {
    $diagnostics.Add(
      'uiaType=' + $controlType + '; class=' + $className +
      '; automationId=' + $automationId + '; nativeHandle=' + $nativeHandle +
      '; name=' + $name + '; textSource=unavailable'
    )
  }
}

# The NVDA Speech Viewer uses a wx.TextCtrl with TE_RICH2. On Windows this is
# a native RichEdit child; enumerate the real top-level HWND and read that
# control directly instead of trusting a UIA label or checkbox name.
$nativeChildren = [HalDoWin32TextReader]::ReadSpeechViewerWindows()
foreach ($child in $nativeChildren) {
  $isRichEdit = $child.ClassName -match '(?i)(RichEdit|^Edit$)'
  if ($isRichEdit -and -not [string]::IsNullOrWhiteSpace($child.Text)) {
    $cleanText = $child.Text.Trim()
    if ($seen.Add($cleanText)) { $parts.Add($cleanText) }
  }

  if ($diagnostics.Count -lt 80) {
    $diagnostics.Add(
      'nativeClass=' + $child.ClassName + '; nativeHandle=' + $child.Handle +
      '; caption=' + $child.Caption + '; wmGetTextLength=' + $child.TextLength +
      '; richEdit=' + $isRichEdit
    )
  }
}

[Console]::Write('__WINDOW_FOUND__')
[Console]::Write([Environment]::NewLine + '__SPEECH_TEXT__')
if ($parts.Count -gt 0) {
  [Console]::Write([Environment]::NewLine + ($parts -join [Environment]::NewLine))
}
[Console]::Write([Environment]::NewLine + '__READER_DIAGNOSTICS__')
if ($diagnostics.Count -gt 0) {
  [Console]::Write([Environment]::NewLine + ($diagnostics -join [Environment]::NewLine))
} else {
  [Console]::Write([Environment]::NewLine + 'No text-bearing UIA patterns or native Speech Viewer child controls were found.')
}
