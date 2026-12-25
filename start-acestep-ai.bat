@echo off
setlocal
cd /d "%~dp0"

if not defined ACE_STEP_HOME (
  echo.
  echo HalDo needs the folder where ACE-Step 1.5 is installed.
  echo Example: C:\AI\ACE-Step-1.5
  set /p "ACE_STEP_HOME=ACE-Step installation folder: "
)

if not defined ACE_STEP_HOME (
  echo [HalDo] ACE_STEP_HOME was not supplied.
  exit /b 2
)

if not exist "%ACE_STEP_HOME%\." (
  echo [HalDo] ACE-Step folder not found: "%ACE_STEP_HOME%"
  exit /b 2
)

pushd "%ACE_STEP_HOME%" || exit /b 2

if exist "start_api_server.bat" goto :run_official

where uv >nul 2>nul
if errorlevel 1 goto :check_python
if exist "pyproject.toml" goto :run_uv

:check_python
where python >nul 2>nul
if errorlevel 1 goto :not_found
if exist "acestep\api_server.py" goto :run_python

:not_found
echo [HalDo] No supported ACE-Step API launcher was found.
echo Expected start_api_server.bat, pyproject.toml with uv, or acestep\api_server.py.
set "RESULT=3"
goto :finish

:run_official
echo.
echo Starting the official ACE-Step Windows API launcher...
call "start_api_server.bat"
set "RESULT=%ERRORLEVEL%"
goto :finish

:run_uv
echo.
echo Starting ACE-Step with the official uv command...
uv run acestep-api
set "RESULT=%ERRORLEVEL%"
goto :finish

:run_python
echo.
echo Starting the ACE-Step REST API in the active Python environment...
python "acestep\api_server.py"
set "RESULT=%ERRORLEVEL%"

:finish
popd
echo.
echo ACE-Step API launcher finished with code %RESULT%.
exit /b %RESULT%
