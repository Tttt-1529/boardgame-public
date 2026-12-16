@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.13 or newer first. & pause & exit /b 1)
echo Open http://127.0.0.1:4307/gearstamp-dispatch/
node server/gearstamp-dispatch-local.mjs 4307
pause
