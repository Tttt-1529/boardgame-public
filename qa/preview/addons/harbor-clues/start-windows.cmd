@echo off
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Please install Node.js 22.13 or higher.
  pause
  exit /b 1
)
node server.mjs 4299 --open
pause
