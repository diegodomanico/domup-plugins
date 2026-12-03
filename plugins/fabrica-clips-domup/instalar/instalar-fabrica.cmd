@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

set "AUTO_MODE=0"
if /i "%~1"=="--auto" set "AUTO_MODE=1"

echo ============================================================
echo   Instalador sin terminal - Fabrica de Clips DomUP
echo ============================================================
echo.

set "NEED_WINGET=0"
set "UAC_AVISO="

where ffmpeg >nul 2>&1
if errorlevel 1 (
  echo [..] Instalando ffmpeg (Gyan.FFmpeg^)...
  winget install --id Gyan.FFmpeg -e --scope user --accept-package-agreements --accept-source-agreements
  if errorlevel 1 set "UAC_AVISO=!UAC_AVISO! ffmpeg"
  set "NEED_WINGET=1"
)

call :find_python
if not defined PY_BIN (
  echo [..] Instalando Python 3.12 (Python.Python.3.12^)...
  winget install --id Python.Python.3.12 -e --scope user --accept-package-agreements --accept-source-agreements
  if errorlevel 1 set "UAC_AVISO=!UAC_AVISO! Python3.12"
  set "NEED_WINGET=1"
)

where node >nul 2>&1
if errorlevel 1 (
  echo [..] Instalando Node.js LTS (OpenJS.NodeJS.LTS^)...
  winget install --id OpenJS.NodeJS.LTS -e --scope user --accept-package-agreements --accept-source-agreements
  if errorlevel 1 set "UAC_AVISO=!UAC_AVISO! NodeJS"
  set "NEED_WINGET=1"
)

call :find_chrome
if not defined CHROME_BIN (
  echo [..] Instalando Google Chrome (Google.Chrome^)...
  winget install --id Google.Chrome -e --scope user --accept-package-agreements --accept-source-agreements
  if errorlevel 1 set "UAC_AVISO=!UAC_AVISO! GoogleChrome"
  set "NEED_WINGET=1"
)

:: T6.d: recargar PATH desde el registro (HKLM + HKCU) despues de winget
if "!NEED_WINGET!"=="1" (
  for /f "tokens=2*" %%A in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "SYS_PATH=%%B"
  for /f "tokens=2*" %%A in ('reg query "HKCU\Environment" /v Path 2^>nul') do set "USR_PATH=%%B"
  if defined SYS_PATH call set "SYS_PATH=!SYS_PATH!"
  if defined USR_PATH call set "USR_PATH=!USR_PATH!"
  if defined SYS_PATH set "PATH=!SYS_PATH!;!USR_PATH!;!PATH!"
)

call :find_python
call :find_chrome

:: O1 / T7: instalar HyperFrames global con npm si falta
where hyperframes >nul 2>&1
if errorlevel 1 (
  where npm >nul 2>&1
  if not errorlevel 1 (
    echo [..] Instalando HyperFrames...
    call npm install -g hyperframes --no-audit --no-fund
  )
)

:: T6.e: leer Documentos desde User Shell Folders (Personal) con fallback a %USERPROFILE%\Documents
set "DOCS_DIR="
if defined CLIPS_DOCS_DIR set "DOCS_DIR=%CLIPS_DOCS_DIR%"
if not defined DOCS_DIR if not "%DOMUP_SANDBOX%"=="1" (
  for /f "tokens=2*" %%A in ('reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders" /v Personal 2^>nul') do set "DOCS_RAW=%%B"
  if defined DOCS_RAW (
    call set "DOCS_DIR=!DOCS_RAW!"
  )
)
if not defined DOCS_DIR set "DOCS_DIR=%USERPROFILE%\Documents"
if not exist "!DOCS_DIR!" mkdir "!DOCS_DIR!" >nul 2>&1

set "WORK_DIR=!DOCS_DIR!\Fabrica DomUP"
set "CLIPS_DIR=!WORK_DIR!\clips"
set "VENV_DIR=!WORK_DIR!\.venv"
set "VENV_PY=!VENV_DIR!\Scripts\python.exe"
set "ENV_FILE=!WORK_DIR!\.env.local"
if not exist "!CLIPS_DIR!" mkdir "!CLIPS_DIR!" >nul 2>&1

:: M1 / T13: Python de Windows en Documentos\Fabrica DomUP\.venv igual que Mac
if not exist "!VENV_PY!" if defined PY_BIN (
  echo [..] Creando entorno Python en !VENV_DIR!...
  "!PY_BIN!" !PY_ARGS! -m venv "!VENV_DIR!"
)

if exist "!VENV_PY!" (
  echo [..] Verificando librerias Python (opencv-python, pillow, numpy^)...
  "!VENV_PY!" -c "import cv2, PIL, numpy" >nul 2>&1
  if errorlevel 1 (
    echo [..] Instalando opencv-python pillow numpy...
    "!VENV_PY!" -m pip install --upgrade pip >nul 2>&1
    "!VENV_PY!" -m pip install --upgrade opencv-python pillow numpy
  )
)

set "CLIPS_RAIZ_FWD=!CLIPS_DIR:\=/!"
set "CLIPS_ENV_FWD=!ENV_FILE:\=/!"

:: T6.f: .env.local solo con CLIPS_RAIZ, CLIPS_ENV_LOCAL y ELEVENLABS_API_KEY
set "K_ELEVEN=ELEVENLABS_API_KEY"
set "EXISTING_ELEVEN="
if exist "!ENV_FILE!" (
  for /f "usebackq tokens=1,* delims==" %%A in ("!ENV_FILE!") do (
    if /i "%%A"=="!K_ELEVEN!" set "EXISTING_ELEVEN=%%B"
  )
)
(
  echo CLIPS_RAIZ=!CLIPS_RAIZ_FWD!
  echo CLIPS_ENV_LOCAL=!CLIPS_ENV_FWD!
  echo !K_ELEVEN!=!EXISTING_ELEVEN!
) > "!ENV_FILE!"

:: CLIPS-C84 T2(a): marketplace domup con actualizacion automatica en ~/.claude/settings.json
set "OK_AUTOUPDATE=❌"
where node >nul 2>&1 && node "%~dp0activar-autoupdate.mjs" && set "OK_AUTOUPDATE=✅"

:: Actualizar cache del doctor si Node esta disponible
where node >nul 2>&1 && node "%~dp0doctor.mjs" --solo-chequeo >nul 2>&1

echo.
echo ============================================================
echo   Resumen de verificacion
echo ============================================================

set "OK_FFMPEG=❌"
where ffmpeg >nul 2>&1 && where ffprobe >nul 2>&1 && set "OK_FFMPEG=✅"
echo   !OK_FFMPEG! ffmpeg y ffprobe

set "OK_PYTHON=❌"
if exist "!VENV_PY!" (
  "!VENV_PY!" --version >nul 2>&1 && set "OK_PYTHON=✅"
) else if defined PY_BIN (
  "!PY_BIN!" !PY_ARGS! --version >nul 2>&1 && set "OK_PYTHON=✅"
)
echo   !OK_PYTHON! Python 3.12 (.venv)

set "OK_PYLIBS=❌"
if exist "!VENV_PY!" (
  "!VENV_PY!" -c "import cv2, PIL, numpy" >nul 2>&1 && set "OK_PYLIBS=✅"
)
echo   !OK_PYLIBS! Librerias Python (opencv-python, pillow, numpy^)

set "OK_NODE=❌"
where node >nul 2>&1 && set "OK_NODE=✅"
echo   !OK_NODE! Node.js LTS

set "OK_HYPER=❌"
where hyperframes >nul 2>&1 && set "OK_HYPER=✅"
echo   !OK_HYPER! HyperFrames

set "OK_CHROME=❌"
if defined CHROME_BIN set "OK_CHROME=✅"
echo   !OK_CHROME! Google Chrome

set "OK_CURL=❌"
where curl.exe >nul 2>&1 && set "OK_CURL=✅"
echo   !OK_CURL! curl.exe

set "OK_CARPETA=❌"
if exist "!CLIPS_DIR!" set "OK_CARPETA=✅"
echo   !OK_CARPETA! Carpeta de trabajo: !CLIPS_DIR!

set "OK_ENV=❌"
if exist "!ENV_FILE!" set "OK_ENV=✅"
echo   !OK_ENV! Archivo .env.local: !ENV_FILE!

set "OK_ELEVEN=❌"
if defined EXISTING_ELEVEN if not "!EXISTING_ELEVEN!"=="" set "OK_ELEVEN=✅"
echo   !OK_ELEVEN! ELEVENLABS_API_KEY en .env.local
echo   !OK_AUTOUPDATE! Actualizacion automatica de la fabrica (marketplace domup^)

if defined UAC_AVISO (
  echo.
  echo [AVISO] Si Windows pidio permiso de administrador (UAC^) para:!UAC_AVISO!
  echo         Acepta la ventana de permiso o instala ese programa desde su instalador oficial.
)

echo.
if "!AUTO_MODE!"=="0" if "!OK_ELEVEN!"=="❌" (
  echo Se va a abrir .env.local en el Bloc de notas para que pegues tu ELEVENLABS_API_KEY
  echo despues del signo =, guardes el archivo ^(Ctrl+G / Guardar^) y lo cierres.
  echo Nunca pegues tu clave en el chat.
  start "" notepad.exe "!ENV_FILE!"
  echo.
)
echo ============================================================
echo   Listo. Cerra y volve a abrir Claude para tomar los cambios.
echo ============================================================
if "!AUTO_MODE!"=="0" pause
endlocal
goto :eof

:find_python
set "PY_BIN="
set "PY_ARGS="
for %%P in (
  "%LocalAppData%\Programs\Python\Python312\python.exe"
  "%ProgramFiles%\Python312\python.exe"
) do (
  if not defined PY_BIN if exist %%P (
    %%P -c "import sys; sys.exit(0 if 'WindowsApps' not in sys.executable and sys.version_info >= (3,12) else 1)" >nul 2>&1 && set "PY_BIN=%%~P"
  )
)
if not defined PY_BIN (
  py -3.12 -c "import sys; sys.exit(0 if 'WindowsApps' not in sys.executable and sys.version_info >= (3,12) else 1)" >nul 2>&1 && (
    set "PY_BIN=py"
    set "PY_ARGS=-3.12"
  )
)
if not defined PY_BIN (
  py -3 -c "import sys; sys.exit(0 if 'WindowsApps' not in sys.executable and sys.version_info >= (3,12) else 1)" >nul 2>&1 && (
    set "PY_BIN=py"
    set "PY_ARGS=-3"
  )
)
if not defined PY_BIN (
  python -c "import sys; sys.exit(0 if 'WindowsApps' not in sys.executable and sys.version_info >= (3,12) else 1)" >nul 2>&1 && set "PY_BIN=python"
)
goto :eof

:find_chrome
set "CHROME_BIN="
if defined FLOW_CHROME_PATH if exist "%FLOW_CHROME_PATH%" set "CHROME_BIN=%FLOW_CHROME_PATH%"
if not defined CHROME_BIN if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_BIN=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_BIN if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_BIN=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_BIN if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_BIN=%LocalAppData%\Google\Chrome\Application\chrome.exe"
goto :eof
