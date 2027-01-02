# Parse every inline PowerShell block in the Local Agent workflow without executing it.
$ErrorActionPreference = 'Stop'

$workflowPath = Join-Path (Get-Location) '.github/workflows/haldo-local-agent.yml'
if (-not (Test-Path -LiteralPath $workflowPath -PathType Leaf)) {
    throw "Workflow file not found: $workflowPath"
}

$lines = [System.IO.File]::ReadAllLines($workflowPath)
$declaredPowerShellSteps = @(
    $lines | Where-Object { $_ -match '^\s+shell:\s*powershell\s*$' }
).Count

$blockCount = 0
for ($index = 0; $index -lt $lines.Length; $index++) {
    if ($lines[$index] -notmatch '^(?<indent> *)run:\s*\|\s*$') {
        continue
    }

    $parentIndent = $Matches.indent.Length

    # Resolve the shell for this exact step. Bash blocks are validated by the
    # workflow's Linux job and must never be parsed as PowerShell.
    $stepShell = $null
    for ($previousIndex = $index - 1; $previousIndex -ge 0; $previousIndex--) {
        $previousLine = $lines[$previousIndex]
        $previousIndent = [regex]::Match($previousLine, '^ *').Length
        if ($previousIndent -eq $parentIndent -and $previousLine -match '^ *shell:\s*(?<shell>\S+)\s*$') {
            $stepShell = $Matches.shell
            break
        }
        if ($previousLine -match '^ *-\s+name:') {
            break
        }
    }

    if ($stepShell -eq 'bash') {
        # Skip the Bash block without interpreting or executing it.
        $blockIndentForSkip = $null
        $skipIndex = $index + 1
        while ($skipIndex -lt $lines.Length) {
            $skipLine = $lines[$skipIndex]
            if ([string]::IsNullOrWhiteSpace($skipLine)) {
                $skipIndex++
                continue
            }
            $skipIndent = [regex]::Match($skipLine, '^ *').Length
            if ($null -eq $blockIndentForSkip) {
                if ($skipIndent -le $parentIndent) { break }
                $blockIndentForSkip = $skipIndent
            }
            elseif ($skipIndent -lt $blockIndentForSkip) {
                break
            }
            $skipIndex++
        }
        $index = $skipIndex - 1
        continue
    }

    if ($stepShell -ne 'powershell') {
        throw "Unsupported or missing explicit shell for run block at workflow line $($index + 1): $stepShell"
    }

    $blockIndent = $null
    $scriptLines = [System.Collections.Generic.List[string]]::new()
    $lineIndex = $index + 1

    while ($lineIndex -lt $lines.Length) {
        $currentLine = $lines[$lineIndex]
        if ([string]::IsNullOrWhiteSpace($currentLine)) {
            $scriptLines.Add('')
            $lineIndex++
            continue
        }

        $currentIndent = [regex]::Match($currentLine, '^ *').Length
        if ($null -eq $blockIndent) {
            if ($currentIndent -le $parentIndent) {
                break
            }
            $blockIndent = $currentIndent
        }
        elseif ($currentIndent -lt $blockIndent) {
            break
        }

        $scriptLines.Add($currentLine.Substring($blockIndent))
        $lineIndex++
    }

    if ($null -eq $blockIndent -or $scriptLines.Count -eq 0) {
        throw "Empty PowerShell block following workflow line $($index + 1)."
    }

    $source = [string]::Join([Environment]::NewLine, $scriptLines)
    $tokens = $null
    $parseErrors = $null
    $null = [System.Management.Automation.Language.Parser]::ParseInput(
        $source,
        [ref]$tokens,
        [ref]$parseErrors
    )

    if ($parseErrors.Count -gt 0) {
        $details = ($parseErrors | ForEach-Object {
            "line $($_.Extent.StartLineNumber): $($_.Message)"
        }) -join [Environment]::NewLine
        throw "PowerShell syntax error in inline workflow block beginning at line $($index + 1):$([Environment]::NewLine)$details"
    }

    $blockCount++
    $index = $lineIndex - 1
}

if ($blockCount -ne $declaredPowerShellSteps) {
    throw "Found $blockCount PowerShell run blocks, but $declaredPowerShellSteps shell: powershell steps are declared."
}
if ($blockCount -ne 3) {
    throw "Expected exactly three reviewed inline PowerShell blocks; found $blockCount."
}

Write-Host "PASS: Parsed all $blockCount inline PowerShell workflow blocks with the Windows PowerShell parser. No block was executed."
