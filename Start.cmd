@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer and reopen Start.cmd.
  pause
  exit /b 1
)
if not defined GAME_PS if exist "pwsh.local" set /p "GAME_PS="<pwsh.local
if not defined GAME_PS set "GAME_PS=pwsh.exe"
node server.mjs --open
pause
