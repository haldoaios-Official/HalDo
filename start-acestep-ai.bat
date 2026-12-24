@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo [HalDo] Python wurde nicht im PATH gefunden.
  echo Bitte die Python-Umgebung verwenden, in der ACE-Step 1.5 installiert ist.
  exit /b 1
)

echo.
echo Starte den lokalen ACE-Step API-Server.
echo Falls ACESTEP_API_KEY gesetzt ist, wird der Server damit geschuetzt.
echo Der Standard-Port ist 8001.
echo.

python -m acestep.api_server
set "RESULT=%ERRORLEVEL%"
echo.
echo ACE-Step beendet (Code %RESULT%).
pause
exit /b %RESULT%
