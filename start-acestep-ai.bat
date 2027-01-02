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

if not defined ACE_STEP_BACKEND (
  echo.
  echo Select the backend used by your ACE-Step installation:
  echo   cuda = NVIDIA CUDA (default)
  echo   rocm = AMD ROCm
  echo   cpu  = CPU-only inference (DiT only, slower)
  set "ACE_STEP_BACKEND=cuda"
  set /p "ACE_STEP_BACKEND=Backend [cuda/rocm/cpu]: "
)

if /i "%ACE_STEP_BACKEND%"=="cpu" goto :run_cpu
if /i "%ACE_STEP_BACKEND%"=="rocm" goto :run_rocm
if /i not "%ACE_STEP_BACKEND%"=="cuda" goto :invalid_backend

:run_cuda
if exist "start_api_server.bat" goto :run_official_cuda

where uv >nul 2>nul
if errorlevel 1 goto :check_python
if exist "pyproject.toml" goto :run_uv

:check_python
where python >nul 2>nul
if errorlevel 1 goto :not_found
if exist "acestep\api_server.py" goto :run_python

:not_found
echo [HalDo] No supported CUDA ACE-Step API launcher was found.
echo Expected start_api_server.bat, pyproject.toml with uv, or acestep\api_server.py.
set "RESULT=3"
goto :finish

:run_cpu
set "ACESTEP_DEVICE=cpu"
set "ACESTEP_LM_BACKEND=pt"
set "ACESTEP_INIT_LLM=false"
if not defined ACE_STEP_PYTHON if exist ".venv\Scripts\python.exe" set "ACE_STEP_PYTHON=%CD%\.venv\Scripts\python.exe"
if defined ACE_STEP_PYTHON (
  if not exist "%ACE_STEP_PYTHON%" goto :cpu_python_missing
  goto :run_cpu_python
)
where python >nul 2>nul
if errorlevel 1 goto :cpu_python_missing
set "ACE_STEP_PYTHON=python"

:run_cpu_python
if not exist "acestep\api_server.py" goto :cpu_api_not_found
if not exist "%~dp0tools\haldo-music-ai-bridge\haldo-acestep-cpu-dionly-api.py" goto :cpu_bootstrap_not_found
echo.
echo Starting the ACE-Step REST API in CPU-only DiT mode...
echo HalDo verifies DiT, VAE and text-encoder weights before the API is started.
echo The optional 5Hz language model is excluded from the model-completeness check.
echo This path performs no automatic model download.
"%ACE_STEP_PYTHON%" "%~dp0tools\haldo-music-ai-bridge\haldo-acestep-cpu-dionly-api.py"
set "RESULT=%ERRORLEVEL%"
goto :finish

:cpu_python_missing
echo [HalDo] CPU mode requires a working Python interpreter.
echo Set ACE_STEP_PYTHON to the ACE-Step virtual-environment python.exe.
set "RESULT=6"
goto :finish

:cpu_api_not_found
echo [HalDo] CPU mode requires acestep\api_server.py in the ACE-Step source folder.
set "RESULT=7"
goto :finish

:cpu_bootstrap_not_found
echo [HalDo] The safe CPU/DiT-only API bootstrap is missing from the HalDo repository.
echo Update the HalDo workspace before starting local CPU inference.
set "RESULT=8"
goto :finish

:run_rocm
if exist "start_api_server_rocm.bat" goto :run_official_rocm
echo [HalDo] AMD ROCm was selected, but start_api_server_rocm.bat is missing.
echo Install the official ACE-Step Windows AMD ROCm package.
set "RESULT=4"
goto :finish

:invalid_backend
echo [HalDo] Unsupported ACE_STEP_BACKEND: "%ACE_STEP_BACKEND%"
echo Use cuda, rocm or cpu.
set "RESULT=5"
goto :finish

:run_official_cuda
echo.
echo Starting the official ACE-Step Windows CUDA API launcher...
call "start_api_server.bat"
set "RESULT=%ERRORLEVEL%"
goto :finish

:run_official_rocm
echo.
echo Starting the official ACE-Step Windows AMD ROCm API launcher...
call "start_api_server_rocm.bat"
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
