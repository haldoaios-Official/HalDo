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
    private const uint EM_GETTEXTEX = 0x045E;
    private const uint EM_GETTEXTLENGTHEX = 0x045F;
    private const uint GTL_PRECISE_NUMCHARS = 0x000A;
    private const uint PROCESS_VM_OPERATION = 0x0008;
    private const uint PROCESS_VM_READ = 0x0010;
    private const uint PROCESS_VM_WRITE = 0x0020;
    private const uint PROCESS_QUERY_INFORMATION = 0x0400;
    private const uint MEM_COMMIT_RESERVE = 0x3000;
    private const uint MEM_RELEASE = 0x8000;
    private const uint PAGE_READWRITE = 0x04;
    private const int MaxTextLength = 1048576;

    [StructLayout(LayoutKind.Sequential)]
    private struct GETTEXTLENGTHEX
    {
        public uint Flags;
        public uint CodePage;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct NativeRect
    {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct GETTEXTEX
    {
        public uint ByteCapacity;
        public uint Flags;
        public uint CodePage;
        public IntPtr DefaultCharacter;
        public IntPtr UsedDefaultCharacter;
    }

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

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool GetWindowRect(IntPtr hwnd, out NativeRect rect);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetCursorPos(int x, int y);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint processId);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr OpenProcess(uint desiredAccess, bool inheritHandle, uint processId);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr handle);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr VirtualAllocEx(IntPtr process, IntPtr address, UIntPtr size, uint allocationType, uint protect);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool VirtualFreeEx(IntPtr process, IntPtr address, UIntPtr size, uint freeType);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool WriteProcessMemory(IntPtr process, IntPtr address, IntPtr buffer, UIntPtr size, out UIntPtr written);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool ReadProcessMemory(IntPtr process, IntPtr address, [Out] byte[] buffer, UIntPtr size, out UIntPtr read);

    private const uint SMTO_ABORTIFHUNG = 0x0002;
    private const uint SMTO_ERRORONEXIT = 0x0020;
    private const uint WindowMessageTimeoutMs = 1500;

    // Cross-process window messages must never wait indefinitely for the
    // Speech Viewer UI thread. A stalled RichEdit reader is a transient
    // diagnostic failure, not a reason to block the NVDA test process.
    [DllImport("user32.dll", EntryPoint = "SendMessageTimeoutW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr SendMessageTimeout(
        IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam,
        uint flags, uint timeout, out UIntPtr result);

    [DllImport("user32.dll", EntryPoint = "SendMessageTimeoutW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr SendMessageTimeoutText(
        IntPtr hwnd, uint message, IntPtr wParam, StringBuilder lParam,
        uint flags, uint timeout, out UIntPtr result);

    private static long SendMessageWithTimeout(
        IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam, out string error)
    {
        UIntPtr result;
        IntPtr completed = SendMessageTimeout(
            hwnd, message, wParam, lParam,
            SMTO_ABORTIFHUNG | SMTO_ERRORONEXIT, WindowMessageTimeoutMs, out result);
        if (completed == IntPtr.Zero)
        {
            error = "SendMessageTimeout for message 0x" + message.ToString("X4") +
                " failed or timed out (Win32 " + Marshal.GetLastWin32Error() + ").";
            return -1;
        }
        error = String.Empty;
        return unchecked((long)result.ToUInt64());
    }

    private static long SendMessageTextWithTimeout(
        IntPtr hwnd, uint message, IntPtr wParam, StringBuilder lParam, out string error)
    {
        UIntPtr result;
        IntPtr completed = SendMessageTimeoutText(
            hwnd, message, wParam, lParam,
            SMTO_ABORTIFHUNG | SMTO_ERRORONEXIT, WindowMessageTimeoutMs, out result);
        if (completed == IntPtr.Zero)
        {
            error = "SendMessageTimeout for message 0x" + message.ToString("X4") +
                " failed or timed out (Win32 " + Marshal.GetLastWin32Error() + ").";
            return -1;
        }
        error = String.Empty;
        return unchecked((long)result.ToUInt64());
    }

    public sealed class ChildText
    {
        public IntPtr Handle { get; set; }
        public string ClassName { get; set; }
        public string Caption { get; set; }
        public string Text { get; set; }
        public int TextLength { get; set; }
        public string ReadError { get; set; }
    }

    private static bool WriteRemoteStructure(IntPtr process, IntPtr remoteAddress, object value, out string error)
    {
        error = String.Empty;
        int size = Marshal.SizeOf(value);
        IntPtr local = Marshal.AllocHGlobal(size);
        try
        {
            Marshal.StructureToPtr(value, local, false);
            UIntPtr written;
            if (!WriteProcessMemory(process, remoteAddress, local, new UIntPtr((uint)size), out written) ||
                written.ToUInt64() != (ulong)size)
            {
                error = "WriteProcessMemory failed (Win32 " + Marshal.GetLastWin32Error() + ").";
                return false;
            }
            return true;
        }
        finally
        {
            Marshal.FreeHGlobal(local);
        }
    }

    // EM_GETTEXTEX uses pointers in messages above WM_USER. Those pointers
    // must refer to the target RichEdit process, so marshal the structures and
    // output buffer into that process and copy the Unicode result back.
    private static string ReadRichEditText(IntPtr hwnd, out int length, out string error)
    {
        length = 0;
        error = String.Empty;
        uint processId;
        if (GetWindowThreadProcessId(hwnd, out processId) == 0 || processId == 0)
        {
            error = "Cannot resolve RichEdit process ID (Win32 " + Marshal.GetLastWin32Error() + ").";
            return String.Empty;
        }

        uint access = PROCESS_VM_OPERATION | PROCESS_VM_READ | PROCESS_VM_WRITE | PROCESS_QUERY_INFORMATION;
        IntPtr process = OpenProcess(access, false, processId);
        if (process == IntPtr.Zero)
        {
            error = "OpenProcess failed (Win32 " + Marshal.GetLastWin32Error() + ").";
            return String.Empty;
        }

        IntPtr remoteLengthInfo = IntPtr.Zero;
        IntPtr remoteTextInfo = IntPtr.Zero;
        IntPtr remoteBuffer = IntPtr.Zero;
        try
        {
            var lengthInfo = new GETTEXTLENGTHEX {
                Flags = GTL_PRECISE_NUMCHARS,
                CodePage = 1200
            };
            int lengthInfoSize = Marshal.SizeOf(typeof(GETTEXTLENGTHEX));
            remoteLengthInfo = VirtualAllocEx(process, IntPtr.Zero, new UIntPtr((uint)lengthInfoSize), MEM_COMMIT_RESERVE, PAGE_READWRITE);
            if (remoteLengthInfo == IntPtr.Zero)
            {
                error = "VirtualAllocEx for GETTEXTLENGTHEX failed (Win32 " + Marshal.GetLastWin32Error() + ").";
                return String.Empty;
            }
            if (!WriteRemoteStructure(process, remoteLengthInfo, lengthInfo, out error)) return String.Empty;

            long reported = SendMessageWithTimeout(hwnd, EM_GETTEXTLENGTHEX, remoteLengthInfo, IntPtr.Zero, out error);
            if (reported < 0)
            {
                if (String.IsNullOrEmpty(error)) error = "EM_GETTEXTLENGTHEX returned " + reported + ".";
                return String.Empty;
            }
            length = (int)Math.Min(reported, MaxTextLength);
            int capacityChars = Math.Max(2, length + 1);
            int capacityBytes = checked(capacityChars * 2);

            var textInfo = new GETTEXTEX {
                ByteCapacity = (uint)capacityBytes,
                Flags = 0,
                CodePage = 1200,
                DefaultCharacter = IntPtr.Zero,
                UsedDefaultCharacter = IntPtr.Zero
            };
            int textInfoSize = Marshal.SizeOf(typeof(GETTEXTEX));
            remoteTextInfo = VirtualAllocEx(process, IntPtr.Zero, new UIntPtr((uint)textInfoSize), MEM_COMMIT_RESERVE, PAGE_READWRITE);
            remoteBuffer = VirtualAllocEx(process, IntPtr.Zero, new UIntPtr((uint)capacityBytes), MEM_COMMIT_RESERVE, PAGE_READWRITE);
            if (remoteTextInfo == IntPtr.Zero || remoteBuffer == IntPtr.Zero)
            {
                error = "VirtualAllocEx for GETTEXTEX/buffer failed (Win32 " + Marshal.GetLastWin32Error() + ").";
                return String.Empty;
            }
            if (!WriteRemoteStructure(process, remoteTextInfo, textInfo, out error)) return String.Empty;

            long copied = SendMessageWithTimeout(hwnd, EM_GETTEXTEX, remoteTextInfo, remoteBuffer, out error);
            if (copied < 0)
            {
                if (String.IsNullOrEmpty(error)) error = "EM_GETTEXTEX returned " + copied + ".";
                return String.Empty;
            }
            if (copied == 0)
            {
                error = "EM_GETTEXTEX returned no text (reported chars " + length + ").";
                return String.Empty;
            }

            int bytesToRead = checked((int)Math.Min((copied + 1) * 2, capacityBytes));
            byte[] bytes = new byte[bytesToRead];
            UIntPtr bytesRead;
            if (!ReadProcessMemory(process, remoteBuffer, bytes, new UIntPtr((uint)bytesToRead), out bytesRead))
            {
                error = "ReadProcessMemory for RichEdit text failed (Win32 " + Marshal.GetLastWin32Error() + ").";
                return String.Empty;
            }

            int actualBytes = (int)Math.Min(bytesRead.ToUInt64(), (ulong)bytes.Length);
            if ((actualBytes & 1) != 0) actualBytes--;
            string value = Encoding.Unicode.GetString(bytes, 0, actualBytes).TrimEnd('\0');
            length = value.Length;
            if (String.IsNullOrWhiteSpace(value))
            {
                error = "EM_GETTEXTEX returned an empty Unicode buffer.";
                return String.Empty;
            }
            return value;
        }
        finally
        {
            if (remoteBuffer != IntPtr.Zero) VirtualFreeEx(process, remoteBuffer, UIntPtr.Zero, MEM_RELEASE);
            if (remoteTextInfo != IntPtr.Zero) VirtualFreeEx(process, remoteTextInfo, UIntPtr.Zero, MEM_RELEASE);
            if (remoteLengthInfo != IntPtr.Zero) VirtualFreeEx(process, remoteLengthInfo, UIntPtr.Zero, MEM_RELEASE);
            CloseHandle(process);
        }
    }

    private static string ReadText(IntPtr hwnd, out int length, out string error)
    {
        length = 0;
        error = String.Empty;
        if (hwnd == IntPtr.Zero) return String.Empty;

        long reportedLength = SendMessageWithTimeout(
            hwnd, WM_GETTEXTLENGTH, IntPtr.Zero, IntPtr.Zero, out error);
        if (reportedLength > 0)
        {
            length = (int)Math.Min(reportedLength, MaxTextLength);
            var buffer = new StringBuilder(length + 1);
            string textError;
            long copied = SendMessageTextWithTimeout(
                hwnd, WM_GETTEXT, new IntPtr(buffer.Capacity), buffer, out textError);
            if (copied >= 0)
            {
                string value = buffer.ToString();
                if (!String.IsNullOrWhiteSpace(value))
                {
                    error = String.Empty;
                    return value;
                }
            }
            else if (String.IsNullOrEmpty(error))
            {
                error = textError;
            }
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
        string readError;
        string text = ReadText(hwnd, out length, out readError);

        var caption = new StringBuilder(1024);
        GetWindowText(hwnd, caption, caption.Capacity);

        if (String.IsNullOrWhiteSpace(text) &&
            className.ToString().IndexOf("RICHEDIT", StringComparison.OrdinalIgnoreCase) >= 0)
        {
            string richEditError;
            text = ReadRichEditText(hwnd, out length, out richEditError);
            if (!String.IsNullOrEmpty(richEditError)) readError = richEditError;
        }

        return new ChildText {
            Handle = hwnd,
            ClassName = className.ToString(),
            Caption = caption.ToString(),
            Text = text,
            TextLength = length,
            ReadError = readError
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

    // NVDA intentionally stops appending Speech Viewer text while the mouse
    // pointer is over the RichEdit transcript. Park the system pointer on the
    // title bar before the browser test starts using keyboard-only activation.
    public static string ParkPointerOnSpeechViewerTitleBar()
    {
        IntPtr viewer = IntPtr.Zero;
        EnumWindowsProc callback = delegate(IntPtr hwnd, IntPtr lParam) {
            var title = new StringBuilder(512);
            GetWindowText(hwnd, title, title.Capacity);
            string windowTitle = title.ToString();
            if (windowTitle.IndexOf("NVDA Speech Viewer", StringComparison.OrdinalIgnoreCase) >= 0 ||
                windowTitle.IndexOf("NVDA-Sprachbetrachter", StringComparison.OrdinalIgnoreCase) >= 0 ||
                windowTitle.IndexOf("NVDA Sprachausgaben-Betrachter", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                viewer = hwnd;
                return false;
            }
            return true;
        };
        EnumWindows(callback, IntPtr.Zero);
        GC.KeepAlive(callback);
        if (viewer == IntPtr.Zero) return "Speech Viewer HWND not found; cursor position unchanged.";

        NativeRect rect;
        if (!GetWindowRect(viewer, out rect))
            return "GetWindowRect failed (Win32 " + Marshal.GetLastWin32Error() + ").";
        int width = rect.Right - rect.Left;
        int height = rect.Bottom - rect.Top;
        if (width < 100 || height < 50)
            return "Speech Viewer title-bar geometry is invalid; cursor position unchanged.";
        int x = rect.Left + Math.Min(40, Math.Max(12, width / 4));
        int y = rect.Top + 10;
        if (!SetCursorPos(x, y))
            return "SetCursorPos failed (Win32 " + Marshal.GetLastWin32Error() + ").";
        return "parked on Speech Viewer title bar at (" + x + "," + y +
            "); window bounds=(" + rect.Left + "," + rect.Top + "," + rect.Right + "," + rect.Bottom + ").";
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

[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$parts = New-Object System.Collections.Generic.List[string]
$diagnostics = New-Object System.Collections.Generic.List[string]
$seen = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::Ordinal)

# Prefer the native Speech Viewer/RichEdit route. UI Automation providers on
# hosted Windows desktops can occasionally stall, while the actual transcript
# is available directly from the known wx/RichEdit child window.
$pointerParking = [HalDoWin32TextReader]::ParkPointerOnSpeechViewerTitleBar()
$diagnostics.Add('pointerParking=' + $pointerParking)
$nativeChildren = @([HalDoWin32TextReader]::ReadSpeechViewerWindows())
$windowFound = $false
foreach ($child in $nativeChildren) {
  if ($child.Caption -match '(?i)(speech viewer|sprachbetrachter|sprachausgaben-betrachter)') {
    $windowFound = $true
  }
  $isRichEdit = $child.ClassName -match '(?i)(RichEdit|^Edit$)'
  if ($isRichEdit -and -not [string]::IsNullOrWhiteSpace($child.Text)) {
    $cleanText = $child.Text.Trim()
    if ($seen.Add($cleanText)) { $parts.Add($cleanText) }
  }
  if ($diagnostics.Count -lt 80) {
    $diagnostics.Add(
      'nativeClass=' + $child.ClassName + '; nativeHandle=' + $child.Handle +
      '; caption=' + $child.Caption + '; richEditTextLength=' + $child.TextLength +
      '; richEdit=' + $isRichEdit + '; readError=' + $child.ReadError
    )
  }
}

# UI Automation is a fallback only when native enumeration cannot find the viewer window.
# Once the native window is known, keep polling its RichEdit transcript directly; a
# briefly empty transcript is normal between NVDA utterances and must not trigger
# an expensive UIA desktop scan on every poll.
if (-not $windowFound) {
  $root = [System.Windows.Automation.AutomationElement]::RootElement
  $windowNames = @(
    'NVDA Speech Viewer',
    'NVDA Sprachbetrachter',
    'NVDA-Sprachbetrachter',
    'NVDA Sprachausgaben-Betrachter',
    'NVDA-Sprachausgaben-Betrachter'
  )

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

  if ($null -ne $window) {
    $windowFound = $true
    $elements = New-Object 'System.Collections.Generic.List[System.Windows.Automation.AutomationElement]'
    $elements.Add($window) | Out-Null
    $descendants = $window.FindAll([System.Windows.Automation.TreeScope]::Descendants, $desktopCondition)
    foreach ($element in $descendants) { $elements.Add($element) | Out-Null }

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
      } elseif ($diagnostics.Count -lt 80) {
        $diagnostics.Add(
          'uiaType=' + $controlType + '; class=' + $className +
          '; automationId=' + $automationId + '; nativeHandle=' + $nativeHandle +
          '; name=' + $name + '; textSource=unavailable'
        )
      }
    }
  } elseif (-not $windowFound) {
    [Console]::Write('__WINDOW_NOT_FOUND__ ' + ($names -join ' | '))
    exit 0
  }
}

if (-not $windowFound) {
  [Console]::Write('__WINDOW_NOT_FOUND__')
  exit 0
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
