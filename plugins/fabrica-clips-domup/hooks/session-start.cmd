@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

set "SCRIPT_DIR=%~dp0"
set "PLUGIN_ROOT=%CLAUDE_PLUGIN_ROOT%"
if not defined PLUGIN_ROOT set "PLUGIN_ROOT=%SCRIPT_DIR%.."

:: Verificar Node 20+ sin requerir Node previamente ni bloquear SessionStart con winget (O1 / O2 / O5)
set "NODE_OK=0"
for /f "delims=" %%V in ('node -v 2^>nul') do (
  set "VER_RAW=%%V"
  set "VER_RAW=!VER_RAW:v=!"
  for /f "tokens=1 delims=." %%M in ("!VER_RAW!") do (
    if %%M GEQ 20 set "NODE_OK=1"
  )
)

if "!NODE_OK!"=="0" (
  for /f "tokens=2*" %%A in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "SYS_PATH=%%B"
  for /f "tokens=2*" %%A in ('reg query "HKCU\Environment" /v Path 2^>nul') do set "USR_PATH=%%B"
  if defined SYS_PATH call set "SYS_PATH=!SYS_PATH!"
  if defined USR_PATH call set "USR_PATH=!USR_PATH!"
  if defined SYS_PATH set "PATH=!SYS_PATH!;!USR_PATH!;!PATH!"
  for /f "delims=" %%V in ('node -v 2^>nul') do (
    set "VER_RAW=%%V"
    set "VER_RAW=!VER_RAW:v=!"
    for /f "tokens=1 delims=." %%M in ("!VER_RAW!") do (
      if %%M GEQ 20 set "NODE_OK=1"
    )
  )
)

if "!NODE_OK!"=="0" (
  echo {"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"[Fabrica de clips DomUP] Falta Node 20+. Pedile al vendedor hacer doble clic en instalar-fabrica.cmd (aceptando permiso si Windows lo pide) y reiniciar Claude."}}
  exit /b 0
)

node "%PLUGIN_ROOT%\instalar\doctor.mjs" --hook
exit /b 0
