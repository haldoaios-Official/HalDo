@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [HalDo] Node.js wurde nicht im PATH gefunden.
  echo Bitte Node.js 22 oder neuer installieren oder zum PATH hinzufuegen.
  exit /b 1
)

echo.
echo HalDo Music AI Bridge
echo Bind-Adresse: 127.0.0.1
echo Bridge-Port: 8787
if defined ACE_STEP_API_URL (echo ACE-Step: %ACE_STEP_API_URL%) else (echo ACE-Step: %HALDO_ACESTEP_BASE_URL%)
echo.
echo Hinweis: ACE-Step muss separat laufen. API-Schluessel bleiben als lokale
echo Umgebungsvariablen in diesem Rechner und gehoeren nicht ins Repository.
echo.

node tools\haldo-music-ai-bridge\server.mjs
set "RESULT=%ERRORLEVEL%"
echo.
echo HalDo Music AI Bridge beendet (Code %RESULT%).
pause
exit /b %RESULT%
