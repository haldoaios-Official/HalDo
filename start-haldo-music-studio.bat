@echo off
setlocal
cd /d "%~dp0"

echo.
echo HalDo Music Studio - lokaler KI-Start
echo Dieses Skript startet zwei getrennte Konsolen: ACE-Step und die HalDo-Bridge.
echo Es installiert keine Modelle und bestaetigt nicht automatisch deren Bereitschaft.
echo.

rem Optional: pin the exact portable Node.js executable for both child consoles.
if not defined HALDO_NODE_EXE goto :node_path_ready
if not exist "%HALDO_NODE_EXE%" (
  echo [HalDo] Die angegebene Node.js-Datei wurde nicht gefunden: "%HALDO_NODE_EXE%"
  exit /b 1
)
for %%I in ("%HALDO_NODE_EXE%") do (
  set "HALDO_NODE_DIR=%%~dpI"
  set "HALDO_NODE_NAME=%%~nxI"
)
if /i not "%HALDO_NODE_NAME%"=="node.exe" (
  echo [HalDo] HALDO_NODE_EXE muss auf eine node.exe-Datei zeigen.
  exit /b 1
)
set "PATH=%HALDO_NODE_DIR%;%PATH%"

:node_path_ready

where node >nul 2>nul
if errorlevel 1 (
  echo [HalDo] Node.js wurde nicht im PATH gefunden.
  echo Bitte Node.js 22 oder neuer installieren oder zum PATH hinzufuegen.
  exit /b 1
)
set "NODE_EXE="
for /f "delims=" %%P in ('node -p "process.execPath" 2^>nul') do set "NODE_EXE=%%P"
if not defined NODE_EXE (
  echo [HalDo] Der Node.js-Pfad konnte nicht ermittelt werden.
  exit /b 1
)
echo [HalDo] Verwende Node.js: "%NODE_EXE%"
set "NODE_MAJOR="
for /f "delims=" %%V in ('node -p "process.versions.node.split('.')[0]" 2^>nul') do set "NODE_MAJOR=%%V"
if not defined NODE_MAJOR (
  echo [HalDo] Die Node.js-Version konnte nicht ermittelt werden.
  exit /b 1
)
if %NODE_MAJOR% LSS 22 (
  echo [HalDo] Node.js 22 oder neuer wird benoetigt. Gefunden: %NODE_MAJOR%.
  exit /b 1
)

if not defined ACE_STEP_HOME (
  echo Beispiel fuer den ACE-Step-Ordner: C:\AI\ACE-Step-1.5
  set /p "ACE_STEP_HOME=ACE-Step-Installationsordner: "
)
if not defined ACE_STEP_HOME (
  echo [HalDo] ACE_STEP_HOME wurde nicht angegeben.
  exit /b 2
)
if not exist "%ACE_STEP_HOME%\." (
  echo [HalDo] ACE-Step-Ordner nicht gefunden: "%ACE_STEP_HOME%"
  exit /b 2
)

if not defined ACE_STEP_BACKEND (
  set "ACE_STEP_BACKEND=cuda"
  set /p "ACE_STEP_BACKEND=Backend [cuda/rocm/cpu] (Enter = cuda): "
)
if /i not "%ACE_STEP_BACKEND%"=="cuda" if /i not "%ACE_STEP_BACKEND%"=="rocm" if /i not "%ACE_STEP_BACKEND%"=="cpu" (
  echo [HalDo] Unbekanntes Backend "%ACE_STEP_BACKEND%". Erlaubt: cuda, rocm oder cpu.
  exit /b 3
)
if /i "%ACE_STEP_BACKEND%"=="cpu" (
  set "ACESTEP_DEVICE=cpu"
  set "ACESTEP_LM_BACKEND=pt"
  set "ACESTEP_INIT_LLM=false"
  echo [HalDo] CPU-only-Inferenz gewaehlt: DiT-only, ohne 5Hz-Language-Model.
  echo [HalDo] CPU-Inferenz ist deutlich langsamer; der Ressourcen-Vorabcheck bleibt verpflichtend.
)

if not defined ACE_STEP_API_URL set "ACE_STEP_API_URL=http://127.0.0.1:8001"
if not defined HALDO_MUSIC_BRIDGE_PORT set "HALDO_MUSIC_BRIDGE_PORT=8787"

rem Keep the official ACE-Step server and HalDo bridge in sync when a key is used.
if not defined ACESTEP_API_KEY if defined ACE_STEP_API_KEY set "ACESTEP_API_KEY=%ACE_STEP_API_KEY%"
if not defined ACE_STEP_API_KEY if defined ACESTEP_API_KEY set "ACE_STEP_API_KEY=%ACESTEP_API_KEY%"

if /i "%HALDO_MUSIC_STARTER_VALIDATE_ONLY%"=="1" (
  echo [HalDo] Windows-Starter-Vorpruefung erfolgreich; es werden keine Dienste gestartet.
  exit /b 0
)

echo.
if not defined ACE_STEP_PYTHON set "ACE_STEP_PYTHON=%ACE_STEP_HOME%\.venv\Scripts\python.exe"
echo.
echo [HalDo] Pruefe lokale Modellvoraussetzungen (Nur-Lese-Pruefung) ...
"%NODE_EXE%" scripts\check-haldo-acestep-local-environment.mjs --ace-home "%ACE_STEP_HOME%" --python "%ACE_STEP_PYTHON%" --local-start-preflight --backend "%ACE_STEP_BACKEND%"
if errorlevel 1 (
  echo.
  echo [HalDo] Lokaler ACE-Step-Start wurde sicherheitshalber blockiert.
  echo Fehlende Checkpoints, ein unpassendes PyTorch-Backend oder zu wenig freier RAM erkannt.
  echo Auch CPU-only-Inferenz bleibt ohne Modellgewichte und ausreichenden freien RAM gesperrt.
  echo Nutze in diesem Fall einen kompatiblen HTTPS-GPU-Endpunkt, statt das lokale Modell auf Verdacht zu starten.
  exit /b 6
)

echo [HalDo] Starte ACE-Step mit Backend %ACE_STEP_BACKEND% ...
start "ACE-Step 1.5 API" "%ComSpec%" /k ""%~dp0start-acestep-ai.bat""
if errorlevel 1 (
  echo [HalDo] Das ACE-Step-Konsolenfenster konnte nicht gestartet werden.
  exit /b 4
)

echo [HalDo] Starte die lokale Musik-KI-Bridge auf 127.0.0.1:%HALDO_MUSIC_BRIDGE_PORT% ...
start "HalDo Music AI Bridge" "%ComSpec%" /k ""%~dp0start-haldo-music-ai.bat""
if errorlevel 1 (
  echo [HalDo] Das Bridge-Konsolenfenster konnte nicht gestartet werden.
  exit /b 5
)

echo.
echo [HalDo] Beide Konsolen wurden gestartet.
echo Warte, bis ACE-Step das DiT-Modell geladen hat.
echo Oeffne danach HalDo Musik Studio und klicke auf "Verbindung pruefen".
echo Nur ein erfolgreicher Healthcheck schaltet die KI-Song-Audiofunktion frei.
echo Dieses Fenster kann geschlossen werden; die beiden Dienst-Konsolen bleiben offen.
echo.
pause
exit /b 0
