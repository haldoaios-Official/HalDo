@echo off
setlocal
cd /d "%~dp0"

set "NODE_EXE="
if defined HALDO_NODE_EXE goto :use_portable_node

for /f "delims=" %%P in ('where node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%P"
goto :validate_node

:use_portable_node
if not exist "%HALDO_NODE_EXE%" (
  echo [HalDo] Die angegebene portable Node.js-Datei wurde nicht gefunden. 1>&2
  exit /b 1
)
for %%I in ("%HALDO_NODE_EXE%") do (
  set "HALDO_NODE_NAME=%%~nxI"
)
if /i not "%HALDO_NODE_NAME%"=="node.exe" (
  echo [HalDo] HALDO_NODE_EXE muss auf eine node.exe-Datei zeigen. 1>&2
  exit /b 1
)
set "NODE_EXE=%HALDO_NODE_EXE%"

:validate_node
if not defined NODE_EXE (
  echo [HalDo] Node.js wurde nicht gefunden. HALDO_NODE_EXE setzen oder Node.js zum PATH hinzufuegen. 1>&2
  exit /b 1
)

"%NODE_EXE%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo [HalDo] Node.js 22 oder neuer wird benoetigt. 1>&2
  exit /b 1
)

echo [HalDo] Verwende Node.js: "%NODE_EXE%"
"%NODE_EXE%" scripts\check-haldo-music-ai-readiness.mjs %*
set "RESULT=%ERRORLEVEL%"
exit /b %RESULT%
